from PIL import Image, ImageMath, features
from io import BytesIO
import PIL

assert PIL.__version__ == "13.0.0+shivanya.1"

m = Image.new("I", (1, 1), -(2**31))
n = Image.new("I", (1, 1), -1)

result = ImageMath.lambda_eval(
    lambda args: args["M"] / args["N"], M=m, N=n
)
assert result.getpixel((0, 0)) == -(2**31)

result = ImageMath.lambda_eval(
    lambda args: args["M"] % args["N"], M=m, N=n
)
assert result.getpixel((0, 0)) == 0

print("CVE-2026-137940 regression: PASS")

for fmt in ("JPEG", "PNG", "WEBP"):
    buffer = BytesIO()
    Image.new("RGB", (100, 100), "blue").save(buffer, format=fmt)
    buffer.seek(0)
    with Image.open(buffer) as image:
        image.load()
        assert image.size == (100, 100)
    print(f"{fmt}: PASS")

print("Pillow version:", PIL.__version__)
print("ALL SECURITY AND IMAGE CHECKS PASSED")
