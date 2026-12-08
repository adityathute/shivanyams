# File Location: shivanyams/backend/Dockerfile
# References: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2), read-only.
# Repository Commit: fa3dbb342df9a509ecb66583a1a8bee82fc4d66d
# Cleanup Status: Cleanup Pending
# Cleanup Info: Retain patched Trixie base and build-time pip check; uninstall pip from runtime after dependency installation. Scan and runtime verification pending. UI/SDK/custom/CSS: 0.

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
    && python -m pip uninstall --yes pip \
    && python -c "import importlib.util; assert importlib.util.find_spec('pip') is None" \
    && groupadd --gid 10001 portal \
    && useradd --system --uid 10001 --gid 10001 portal

COPY --chown=0:0 . ./
RUN chmod -R go-w /app \
    && mkdir -p /app/staticfiles && chown portal:portal /app/staticfiles
USER portal

EXPOSE 8000
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "--access-logfile", "-", "config.wsgi:application"]
