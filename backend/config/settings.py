# File Location: shivanyams/backend/config/settings.py
# References: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2), read-only.
# Repository Commit: 09c6b93761a7c12e96e9ca7ae90df7b6b1e78e48
# Cleanup Status: Cleanup Pending
# Cleanup Info: Validate HSTS duration and preload prerequisites; normalize empty CSRF cookie domain to host-only. Preserve local and production defaults. Runtime verification pending. UI/SDK/custom/CSS: 0.

from pathlib import Path

from corsheaders.defaults import default_headers
from decouple import Csv, config
from django.core.exceptions import ImproperlyConfigured

BASE_DIR = Path(__file__).resolve().parent.parent
SECRET_KEY = config("DJANGO_SECRET_KEY")
DEBUG = config("DJANGO_DEBUG", default=False, cast=bool)
ALLOWED_HOSTS = config(
    "DJANGO_ALLOWED_HOSTS", default="localhost,127.0.0.1", cast=Csv()
)

PORTAL_TRUSTED_PROXY_NETWORKS = config("PORTAL_TRUSTED_PROXY_NETWORKS", default="", cast=Csv())
PORTAL_GEOIP_CITY_PATH = config(
    "PORTAL_GEOIP_CITY_PATH", default=str(BASE_DIR / "geoip" / "GeoLite2-City.mmdb")
)
# Optional locally licensed Anonymous IP database. Never transmit visitor IPs.
PORTAL_GEOIP_ANONYMOUS_PATH = config(
    "PORTAL_GEOIP_ANONYMOUS_PATH", default=str(BASE_DIR / "geoip" / "GeoIP2-Anonymous-IP.mmdb")
)

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "corsheaders",
    "rest_framework",
    "django_filters",
    "apps.portal",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "apps.portal.admin_traffic.AdminPanelTrafficMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

PORTAL_DB_CONN_MAX_AGE = config("PORTAL_DB_CONN_MAX_AGE", default=0, cast=int)
if not 0 <= PORTAL_DB_CONN_MAX_AGE <= 600:
    raise ImproperlyConfigured("PORTAL_DB_CONN_MAX_AGE must be between 0 and 600 seconds.")

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": config("DB_NAME"),
        "USER": config("DB_USER"),
        "PASSWORD": config("DB_PASSWORD"),
        "HOST": config("DB_HOST", default="localhost"),
        "PORT": config("DB_PORT", default=5432, cast=int),
        # Opt-in persistent connections for the synchronous Gunicorn deployment.
        "CONN_MAX_AGE": PORTAL_DB_CONN_MAX_AGE,
        "CONN_HEALTH_CHECKS": PORTAL_DB_CONN_MAX_AGE > 0,
        # Avoid LLVM compilation overhead for latency-sensitive Portal queries.
        "OPTIONS": {
            "options": "-c jit=" + ("on" if config("PORTAL_DB_JIT_ENABLED", default=False, cast=bool) else "off"),
        },
    }
}

LANGUAGE_CODE = "en-us"
TIME_ZONE = "Asia/Kolkata"
USE_I18N = True
USE_TZ = True
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# SMTP configuration used for post-update subscriber notifications.
EMAIL_BACKEND = config(
    "EMAIL_BACKEND",
    default="django.core.mail.backends.smtp.EmailBackend",
)
EMAIL_HOST = config("EMAIL_HOST", default="")
EMAIL_PORT = config("EMAIL_PORT", default=587, cast=int)
EMAIL_USE_TLS = config("EMAIL_USE_TLS", default=True, cast=bool)
EMAIL_HOST_USER = config("EMAIL_HOST_USER", default="")
EMAIL_HOST_PASSWORD = config("EMAIL_HOST_PASSWORD", default="")
DEFAULT_FROM_EMAIL = config("DEFAULT_FROM_EMAIL", default=EMAIL_HOST_USER)
STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
# Outside the source tree; mount a persistent writable volume in production.
PORTAL_ARTICLE_IMAGE_DIR = config("PORTAL_ARTICLE_IMAGE_DIR", default="")
# Optional read-only host monitoring snapshot; no polling from the API.
PORTAL_VPS_HEALTH_FILE = config("PORTAL_VPS_HEALTH_FILE", default="")
if not PORTAL_ARTICLE_IMAGE_DIR:
    try:
        home = Path.home()
    except RuntimeError as exc:
        raise ImproperlyConfigured(
            "Set PORTAL_ARTICLE_IMAGE_DIR when the home directory is unavailable."
        ) from exc
    PORTAL_ARTICLE_IMAGE_DIR = str(home / ".local" / "share" / "shivanyams" / "article-images")
CORS_ALLOWED_ORIGINS = config("CORS_ALLOWED_ORIGINS", default="", cast=Csv())
CORS_ALLOW_CREDENTIALS = True
# Preserve optimistic revision checks and staff import validation across allowed origins.
CORS_ALLOW_HEADERS = (*default_headers, "if-revision", "x-validate-import", "x-import-run")
CSRF_COOKIE_DOMAIN = config("CSRF_COOKIE_DOMAIN", default=None) or None
CSRF_TRUSTED_ORIGINS = config(
    "CSRF_TRUSTED_ORIGINS",
    default=",".join(CORS_ALLOWED_ORIGINS),
    cast=Csv(),
)

# Production transport and cookie security. If TLS terminates at a trusted
# reverse proxy, explicitly enable DJANGO_USE_X_FORWARDED_PROTO only when
# the API is private and the proxy overwrites incoming X-Forwarded-Proto.
SECURE_SSL_REDIRECT = config(
    "DJANGO_SECURE_SSL_REDIRECT", default=not DEBUG, cast=bool
)
SECURE_HSTS_SECONDS = config(
    "DJANGO_SECURE_HSTS_SECONDS", default=0, cast=int
)
SECURE_HSTS_INCLUDE_SUBDOMAINS = config(
    "DJANGO_SECURE_HSTS_INCLUDE_SUBDOMAINS", default=False, cast=bool
)
SECURE_HSTS_PRELOAD = config(
    "DJANGO_SECURE_HSTS_PRELOAD", default=False, cast=bool
)
if SECURE_HSTS_SECONDS < 0:
    raise ImproperlyConfigured("DJANGO_SECURE_HSTS_SECONDS must be nonnegative.")
if SECURE_HSTS_PRELOAD and (
    SECURE_HSTS_SECONDS < 31536000 or not SECURE_HSTS_INCLUDE_SUBDOMAINS
):
    raise ImproperlyConfigured(
        "HSTS preload requires at least one year of HSTS and subdomain coverage."
    )

SESSION_COOKIE_SECURE = config(
    "DJANGO_SESSION_COOKIE_SECURE", default=not DEBUG, cast=bool
)
CSRF_COOKIE_SECURE = config(
    "DJANGO_CSRF_COOKIE_SECURE", default=not DEBUG, cast=bool
)
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = "strict-origin-when-cross-origin"
X_FRAME_OPTIONS = "DENY"
SECURE_PROXY_SSL_HEADER = (
    ("HTTP_X_FORWARDED_PROTO", "https")
    if config("DJANGO_USE_X_FORWARDED_PROTO", default=False, cast=bool)
    else None
)

AUTH_ME_URL = config(
    "AUTH_ME_URL",
    default="http://127.0.0.1:8000/api/v1/auth/me/",
)
AUTH_REQUEST_TIMEOUT = config("AUTH_REQUEST_TIMEOUT", default=4, cast=int)
AUTH_ACCESS_COOKIE_NAME = config(
    "AUTH_ACCESS_COOKIE_NAME", default="shivanya_access"
)

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "apps.portal.authentication.ShivanyaAuthAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.AllowAny"],
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_FILTER_BACKENDS": [
        "django_filters.rest_framework.DjangoFilterBackend",
        "rest_framework.filters.SearchFilter",
        "rest_framework.filters.OrderingFilter",
    ],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 20,
}

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

# External notification collection is opt-in; no timer is started by Django.
CONTENT_NOTIFICATION_SCHEDULE_ENABLED = config("CONTENT_NOTIFICATION_SCHEDULE_ENABLED", default=False, cast=bool)
