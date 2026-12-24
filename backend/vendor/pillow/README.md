# Shivanya Pillow Security Backport

Upstream version: 13.0.0
Custom version: 13.0.0+shivanya.1
Security advisory: CVE-2026-137940
Upstream patch: https://github.com/python-pillow/Pillow/pull/10641

Original source SHA256:
cdcd1ba258178f7356d74170c9a81ba4eab6a5d55748bc402a5a2a6fe6be3510

Patch SHA256:
ba721934293725d4637f3e1419d61ff1cde797e4c9168ae213e9b9f29e5c2d12

Wheel ABI: cp312
Wheel SHA256: 84f5dcbc4528e24743e240e41289b94585f2e73d23006a9acdc26f87d17ff744

Build date: 2026-12-24
Platform: Linux AMD64, Debian Trixie

Standalone validation:
- CVE regression: PASS
- JPEG: PASS
- PNG: PASS
- WebP: PASS

Temporary security backport.
Replace with an official patched Pillow release when available.
Production security review remains required.
