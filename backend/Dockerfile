# File Location: shivanyams/backend/Dockerfile
# References: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2), read-only.
# Repository Commit: 242c8dc67ae4fe9bee727b883d9a0100b808eed7
# Cleanup Status: Cleanup Pending
# Cleanup Info: Explicit nonroot UID/GID for persistent static files. Runtime validation pending. UI/CSS: 0.

FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt requirements-container.txt ./
RUN pip install --no-cache-dir -r requirements-container.txt \
    && groupadd --gid 10001 portal \
    && useradd --system --uid 10001 --gid 10001 portal

COPY --chown=portal:portal . ./
RUN mkdir -p /app/staticfiles && chown portal:portal /app/staticfiles
USER portal

EXPOSE 8000
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "--access-logfile", "-", "config.wsgi:application"]
