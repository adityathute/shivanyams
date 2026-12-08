# File Location: shivanyams/backend/Dockerfile
# References: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2), read-only.
# Repository Commit: 55cf7bc411eeeeaa52591797124884939a49082b
# Cleanup Status: Cleanup Pending
# Cleanup Info: Root-owned application source; retain writable staticfiles and nonroot UID/GID. Runtime verification pending. UI/SDK/custom/CSS: 0.

FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt requirements-container.txt ./
RUN python -m pip install --no-cache-dir --upgrade "pip>=26.2,<27" \
    && python -m pip install --no-cache-dir -r requirements-container.txt \
    && groupadd --gid 10001 portal \
    && useradd --system --uid 10001 --gid 10001 portal

COPY --chown=0:0 . ./
RUN chmod -R go-w /app \
    && mkdir -p /app/staticfiles && chown portal:portal /app/staticfiles
USER portal

EXPOSE 8000
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "--access-logfile", "-", "config.wsgi:application"]
