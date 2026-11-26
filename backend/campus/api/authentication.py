from rest_framework.authentication import SessionAuthentication as DRFSessionAuthentication
from rest_framework.exceptions import PermissionDenied

from .exceptions import CsrfFailed


class SessionAuthentication(DRFSessionAuthentication):
    """Session auth that advertises a challenge so anonymous calls return 401."""

    def authenticate_header(self, request):
        return "Session"

    def enforce_csrf(self, request):
        try:
            super().enforce_csrf(request)
        except PermissionDenied as exc:
            raise CsrfFailed() from exc
