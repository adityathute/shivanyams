# File Location: shivanyams/backend/Dockerfile
# References: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2), read-only.
# Repository Commit: 883a0c41b258e96f6c0661a24e9aa7e1bc9d4ea4
# Cleanup Status: Cleanup Pending
# Cleanup Info: Upgrade pip to address installed-version audit findings; preserve nonroot UID/GID and static files. Image rebuild and re-audit pending. UI components: 0; SDK/custom components: 0; CSS selectors: 0; duplicate UI/CSS: 0.

FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt requirements-container.txt ./
RUN python -m pip install --no-cache-dir --upgrade "pip>=26.2,<27" \
    && python -m pip install --no-cache-dir -r requirements-container.txt \
    && groupadd --gid 10001 portal \
    && useradd --system --uid 10001 --gid 10001 portal

COPY --chown=portal:portal . ./
RUN mkdir -p /app/staticfiles && chown portal:portal /app/staticfiles
USER portal

EXPOSE 8000
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "--access-logfile", "-", "config.wsgi:application"]
