"""Bounded public editorial images. Originals are never retained."""
import hashlib
import io
import os
import re
import tempfile
from pathlib import Path

from django.conf import settings
from django.http import FileResponse, Http404
from PIL import Image, ImageOps, UnidentifiedImageError
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Category
from .permissions import IsPortalAdmin, IsPortalIdentity
from .staff_dashboard import current_staff

MAX_INPUT_BYTES = 512 * 1024
TARGET_OUTPUT_BYTES = 100 * 1024
MAX_OUTPUT_BYTES = 150 * 1024
MAX_PIXELS = 4_000_000
MAX_EDGE = 1280
MAX_STORAGE_BYTES = 512 * 1024 * 1024
IMAGE_NAME = re.compile(r"^[a-f0-9]{64}\.webp$")
EDIT_GRANTS = {"posts.create", "posts.edit_own", "posts.edit_others", "posts.import"}


def optimize_article_image(upload):
    if not 0 < upload.size <= MAX_INPUT_BYTES:
        raise ValidationError({"image": "Upload an optimized image no larger than 512 KiB."})
    try:
        with Image.open(upload) as original:
            if original.format not in {"JPEG", "PNG", "WEBP"}:
                raise ValueError("Unsupported image format.")
            if original.width * original.height > MAX_PIXELS or getattr(original, "n_frames", 1) != 1:
                raise ValueError("Image is too large or animated.")
            image = ImageOps.exif_transpose(original)
            image.thumbnail((MAX_EDGE, MAX_EDGE), Image.Resampling.LANCZOS)
            image = image.convert("RGBA" if "A" in image.getbands() or "transparency" in image.info else "RGB")
            # Copy pixels into a fresh image: do not retain EXIF, GPS, ICC or other metadata.
            clean = Image.new(image.mode, image.size)
            clean.paste(image)
            for _ in range(4):
                acceptable = None
                for quality in (82, 74, 66, 58):
                    buffer = io.BytesIO()
                    clean.save(buffer, format="WEBP", quality=quality, method=4)
                    data = buffer.getvalue()
                    if len(data) <= TARGET_OUTPUT_BYTES:
                        return data, clean.width, clean.height
                    if acceptable is None and len(data) <= MAX_OUTPUT_BYTES:
                        acceptable = data
                if acceptable is not None:
                    return acceptable, clean.width, clean.height
                clean.thumbnail((max(1, int(clean.width * .8)), max(1, int(clean.height * .8))), Image.Resampling.LANCZOS)
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, ValueError, SyntaxError) as exc:
        raise ValidationError({"image": "Use a valid still JPEG, PNG or WebP image."}) from exc
    raise ValidationError({"image": "Image could not be compressed within 150 KiB."})


def image_directory():
    return Path(settings.PORTAL_ARTICLE_IMAGE_DIR)


def store_article_image(data):
    root = image_directory()
    name = hashlib.sha256(data).hexdigest() + ".webp"
    lock = root / ".upload-lock"
    try:
        root.mkdir(parents=True, exist_ok=True, mode=0o700)
        lock.mkdir(mode=0o700)
    except FileExistsError as exc:
        raise ValidationError({"image": "Image storage is busy. Retry shortly."}) from exc
    except OSError as exc:
        raise ValidationError({"image": "Image storage is unavailable."}) from exc
    temp = None
    try:
        target = root / name
        if target.is_file() and not target.is_symlink():
            return name
        used = sum(path.stat().st_size for path in root.iterdir() if path.is_file())
        if used + len(data) > MAX_STORAGE_BYTES:
            raise ValidationError({"image": "Article image storage limit reached. Contact the administrator."})
        # Publish complete files atomically; never overwrite a referenced image.
        with tempfile.NamedTemporaryFile(dir=root, prefix=".image-", delete=False) as handle:
            temp = Path(handle.name)
            handle.write(data)
        os.replace(temp, target)
        return name
    except OSError as exc:
        raise ValidationError({"image": "Image storage is unavailable."}) from exc
    finally:
        if temp is not None:
            temp.unlink(missing_ok=True)
        lock.rmdir()


class ArticleImageUpload(APIView):
    permission_classes = (IsPortalIdentity,)
    parser_classes = (MultiPartParser,)

    def post(self, request, kind):
        if not Category.objects.filter(slug=kind, is_active=True).exists():
            raise PermissionDenied("Active category access is required.")
        if not IsPortalAdmin().has_permission(request, self):
            staff = current_staff(request)
            if not staff or kind not in staff[2] or not EDIT_GRANTS.intersection(staff[1]):
                raise PermissionDenied("Category editor permission is required.")
        try:
            size = int(request.META.get("CONTENT_LENGTH") or 0)
        except ValueError as exc:
            raise ValidationError({"image": "Invalid upload size."}) from exc
        if size > MAX_INPUT_BYTES + 32 * 1024:
            raise ValidationError({"image": "Image upload is too large."})
        if set(request.data.keys()) - {"image", "rights_confirmed"} or len(request.FILES.getlist("image")) != 1:
            raise ValidationError({"image": "Select one image."})
        if request.data.getlist("rights_confirmed") != ["true"] or "rights_confirmed" in request.FILES:
            raise ValidationError({"image": "Confirm that you have the rights to publish this image."})
        data, width, height = optimize_article_image(request.FILES["image"])
        name = store_article_image(data)
        response = Response({"filename": name, "width": width, "height": height, "bytes": len(data)}, status=201)
        response["Cache-Control"] = "private, no-store"
        return response


class ArticleImageFile(APIView):
    permission_classes = (AllowAny,)
    authentication_classes = ()

    def get(self, request, name):
        if not IMAGE_NAME.fullmatch(name):
            raise Http404
        path = image_directory() / name
        if path.is_symlink():
            raise Http404
        try:
            handle = path.open("rb")
        except OSError as exc:
            raise Http404 from exc
        response = FileResponse(handle, content_type="image/webp")
        response["Cache-Control"] = "public, max-age=31536000, immutable"
        response["X-Content-Type-Options"] = "nosniff"
        return response
