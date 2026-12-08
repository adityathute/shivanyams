# File Location: shivanyams/backend/Dockerfile
# References: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2), read-only.
# Repository Commit: 67a4f9326d1660ef24c8649fe7bd75ee5136a132
# Cleanup Status: Cleanup Pending
# Cleanup Info: Explicit Trixie base and OS package updates; pip check at build; preserve API file permissions. Scan and runtime verification pending. UI/SDK/custom/CSS: 0.

FROM python:3.12-slim-trixie

RUN apt-get update \
    && apt-get upgrade -y \
    && rm -rf /var/lib/apt/lists/*

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt requirements-container.txt ./
RUN python -m pip install --no-cache-dir --upgrade "pip>=26.2,<27" \
    && python -m pip install --no-cache-dir -r requirements-container.txt \
    && python -m pip check \
    && groupadd --gid 10001 portal \
    && useradd --system --uid 10001 --gid 10001 portal

COPY --chown=0:0 . ./
RUN chmod -R go-w /app \
    && mkdir -p /app/staticfiles && chown portal:portal /app/staticfiles
USER portal

EXPOSE 8000
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "--access-logfile", "-", "config.wsgi:application"]
