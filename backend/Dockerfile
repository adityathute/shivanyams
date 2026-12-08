# File Location: shivanyams/backend/Dockerfile
# References: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2), read-only.
# Repository Commit: 53df98afeeca8a846f5bfca2bb74719c0f2f1d6b
# Cleanup Status: Cleanup Pending
# Cleanup Info: Normalize copied source permissions and verify non-root readability and write protection at build time. Preserve build-only pip and writable staticfiles; Linux image verification pending. UI/SDK/custom/CSS: 0.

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
RUN chmod -R a+rX,go-w /app \
    && mkdir -p /app/staticfiles && chown portal:portal /app/staticfiles
USER portal
RUN python -c "import os; from pathlib import Path; root = Path('/app'); paths = [root, *root.rglob('*')]; bad = [str(p) for p in paths if p != root / 'staticfiles' and (not os.access(p, os.R_OK | (os.X_OK if p.is_dir() else 0)) or os.access(p, os.W_OK))]; assert not bad, f'Invalid source permissions: {bad}'; assert os.getuid() == 10001 and os.access(root / 'staticfiles', os.W_OK | os.X_OK)"

EXPOSE 8000
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "--access-logfile", "-", "config.wsgi:application"]
