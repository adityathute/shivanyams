# File Location: shivanyams/backend/apps/portal/authentication.py
# References:
#   shivanya-sdk v1.0.0 (branch sdk-v2)
#   shivanya-auth v1.0.0 (branch auth-v2)
#
# Repository Commit: dc1f8070435047b676139181ef321cff445da7b3
# Both repositories are read-only references.
#
# Cleanup Status: Clean
# Cleanup Info: Reject Auth redirects and malformed success/identity values; preserve bearer, cookie and CSRF behavior. Runtime verification pending. UI/SDK/custom/CSS: 0.

import json
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

from django.conf import settings
from django.middleware.csrf import CsrfViewMiddleware
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import (
    APIException,
    AuthenticationFailed,
    PermissionDenied,
)

SAFE_HTTP_METHODS = frozenset({"GET", "HEAD", "OPTIONS", "TRACE"})


class RejectAuthRedirects(HTTPRedirectHandler):
    """Never follow redirects when sending credentials to the Auth service."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def urlopen(request, *, timeout):
    return build_opener(RejectAuthRedirects()).open(request, timeout=timeout)


class AuthServiceUnavailable(APIException):
    status_code = 503
    default_detail = "Authentication service is unavailable."
    default_code = "auth_service_unavailable"


class CSRFCheck(CsrfViewMiddleware):
    def _reject(self, request, reason):
        return reason


def enforce_csrf(request):
    """Apply Django CSRF checks to cookie-authenticated API writes."""
    check = CSRFCheck(lambda _request: None)
    check.process_request(request)
    reason = check.process_view(request, lambda _request: None, (), {})
    if reason:
        raise PermissionDenied(f"CSRF validation failed: {reason}")


class ExternalAuthUser:
    def __init__(self, user_id, user_data=None):
        self.id = user_id
        self.pk = user_id
        self.auth_user_id = str(user_id)
        self.auth_data = user_data or {}
        self.is_authenticated = True
        self.is_anonymous = False


class ShivanyaAuthAuthentication(BaseAuthentication):
    """Validate access tokens through Shivanya Auth itself.

    Accepts an Authorization Bearer token or the HttpOnly access cookie.
    Auth remains responsible for JWT signature, expiry and session revocation.
    """

    enforce_cookie_csrf = True

    def authenticate(self, request):
        authorization = request.headers.get("Authorization", "")
        used_cookie = False

        if authorization:
            parts = authorization.split()
            if len(parts) != 2 or parts[0].lower() != "bearer":
                raise AuthenticationFailed("Invalid authorization header.")
            access_token = parts[1]
        else:
            access_token = request.COOKIES.get(settings.AUTH_ACCESS_COOKIE_NAME)
            used_cookie = bool(access_token)
            if not access_token:
                return None

        is_write_request = request.method not in SAFE_HTTP_METHODS
        if self.enforce_cookie_csrf and used_cookie and is_write_request:
            enforce_csrf(request._request)

        auth_request = Request(
            settings.AUTH_ME_URL,
            headers={
                "Authorization": f"Bearer {access_token}",
                "Accept": "application/json",
            },
        )

        try:
            with urlopen(auth_request, timeout=settings.AUTH_REQUEST_TIMEOUT) as response:
                payload = json.loads(response.read().decode("utf-8"))
        except HTTPError as exc:
            if exc.code in (401, 403):
                raise AuthenticationFailed("Invalid or expired access token.")
            if 300 <= exc.code < 400 or exc.code >= 500:
                raise AuthServiceUnavailable()
            raise AuthenticationFailed("Authentication could not be verified.")
        except (URLError, TimeoutError, OSError):
            raise AuthServiceUnavailable()
        except (json.JSONDecodeError, UnicodeDecodeError):
            raise AuthServiceUnavailable(
                "Authentication service returned an invalid response."
            )

        if not isinstance(payload, dict) or payload.get("success") is not True:
            raise AuthenticationFailed("Invalid or expired access token.")

        user_data = payload.get("data")
        if not isinstance(user_data, dict):
            raise AuthServiceUnavailable(
                "Authentication service returned invalid identity data."
            )

        user_id = user_data.get("id", user_data.get("user_id"))
        # Keep legacy scalar IDs compatible, but reject ambiguous or oversized
        # values before they can reach identity snapshots or ownership queries.
        if isinstance(user_id, int) and not isinstance(user_id, bool) and user_id > 0:
            user_id = str(user_id)
        if (
            not isinstance(user_id, str)
            or not user_id
            or user_id != user_id.strip()
            or not user_id.isprintable()
            or len(user_id) > 128
        ):
            raise AuthServiceUnavailable(
                "Authentication response does not contain a valid user ID."
            )

        user = ExternalAuthUser(user_id, user_data)
        # Keep the identity cache private to the portal, not the public health endpoint.
        if request.path.startswith("/api/v1/portal/"):
            from .admin_identity import capture_admin_identity
            capture_admin_identity(user)
        return user, access_token

    def authenticate_header(self, request):
        return "Bearer"


class ShivanyaAuthNoCSRFAuthentication(ShivanyaAuthAuthentication):
    """Skip cookie CSRF only for the public FAQ helpful vote endpoint.

    That endpoint uses visitor/account uniqueness constraints. Other API
    writes retain normal cookie-authenticated CSRF validation.
    """
    enforce_cookie_csrf = False
