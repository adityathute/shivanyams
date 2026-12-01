"""On-demand PDF exports. Uploaded documents are never saved to portal models."""
from io import BytesIO

from django.http import HttpResponse
from pypdf import PdfReader, PdfWriter
from pypdf.errors import PyPdfError
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


def selected_pages(value, count):
    pages = []
    for part in value.split(","):
        bounds = part.strip().split("-")
        if len(bounds) > 2 or not all(n.isascii() and n.isdecimal() for n in bounds):
            raise ValueError
        first, last = int(bounds[0]), int(bounds[-1])
        if not 1 <= first <= last <= count or len(pages) + last - first + 1 > 300:
            raise ValueError
        pages.extend(range(first - 1, last))
    return pages


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def pdf_export(request, operation):
    if operation not in {"pdf-split", "pdf-merge", "pdf-rotate"}:
        return Response(status=404)
    files = request.FILES.getlist("files")
    minimum, maximum = (2, 10) if operation == "pdf-merge" else (1, 1)
    if not minimum <= len(files) <= maximum or sum(f.size for f in files) > 20 * 1024**2:
        return Response({"code": "files"}, status=400)
    writer = PdfWriter()
    try:
        for upload in files:
            reader = PdfReader(upload)
            if reader.is_encrypted or not 1 <= len(reader.pages) <= 300:
                raise ValueError
            indexes = selected_pages(request.data.get("pages", ""), len(reader.pages)) if operation == "pdf-split" else range(len(reader.pages))
            if len(writer.pages) + len(indexes) > 300:
                raise ValueError
            for index in indexes:
                page = writer.add_page(reader.pages[index])
                if operation == "pdf-rotate":
                    angle = int(request.data.get("angle", 90))
                    if angle not in (90, 180, 270):
                        raise ValueError
                    page.rotate(angle)
        output = BytesIO()
        writer.write(output)
    except (PyPdfError, ValueError, TypeError, OSError, RecursionError, KeyError, IndexError):
        return Response({"code": "invalid_pdf_or_options"}, status=400)
    return HttpResponse(output.getvalue(), content_type="application/pdf", headers={
        "Content-Disposition": f'attachment; filename="{operation}.pdf"', "Cache-Control": "no-store",
    })
