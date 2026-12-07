from django.http import JsonResponse
from django.views.csrf import csrf_failure as django_csrf_failure


def csrf_failure(request, reason=""):
    """Keep the Django admin's HTML failure page while giving the SPA JSON."""

    if request.path.startswith("/api/"):
        return JsonResponse(
            {
                "error": {
                    "code": "csrf_failed",
                    "message": "La vérification CSRF a échoué. Actualisez la page et réessayez.",
                }
            },
            status=403,
        )
    return django_csrf_failure(request, reason=reason)
