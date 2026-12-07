import logging

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError
from django.db.models.deletion import ProtectedError
from rest_framework import status
from rest_framework.exceptions import (
    APIException,
    AuthenticationFailed,
    NotAuthenticated,
    PermissionDenied,
    Throttled,
    ValidationError,
)

logger = logging.getLogger(__name__)


class Conflict(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_code = "conflict"
    default_detail = "L’opération est incompatible avec l’état actuel de la ressource."


class ProtectedConflict(Conflict):
    default_code = "protected"
    default_detail = "Cette fiche est liée à des données protégées et ne peut pas être supprimée."


class InvalidCredentials(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_code = "invalid_credentials"
    default_detail = "Identifiant ou mot de passe incorrect."


class CsrfFailed(PermissionDenied):
    default_code = "csrf_failed"
    default_detail = "La vérification CSRF a échoué. Actualisez la page et réessayez."


def _envelope(code, message, details=None):
    payload = {"error": {"code": code, "message": message}}
    if details not in (None, {}, []):
        payload["error"]["details"] = details
    return payload


def _details_from_response(response):
    data = response.data
    if isinstance(data, dict):
        if set(data.keys()) == {"detail"}:
            return None
        return data
    if isinstance(data, list):
        return {"non_field_errors": data}
    return None


def api_exception_handler(exc, context):
    """Normalise every API error into the SPA's stable error envelope."""

    # Imported lazily: DRF imports configured authentication classes while
    # rest_framework.views is still initialising.
    from rest_framework.response import Response
    from rest_framework.views import exception_handler as drf_exception_handler

    if isinstance(exc, ProtectedError):
        return Response(
            _envelope(
                "protected",
                "Cette fiche est liée à des données protégées et ne peut pas être supprimée.",
            ),
            status=status.HTTP_409_CONFLICT,
        )

    if isinstance(exc, IntegrityError):
        return Response(
            _envelope(
                "integrity_error",
                "Impossible d’enregistrer la fiche en raison d’un conflit avec les données existantes.",
            ),
            status=status.HTTP_409_CONFLICT,
        )

    if isinstance(exc, DjangoValidationError):
        details = getattr(exc, "message_dict", None) or exc.messages
        return Response(
            _envelope("validation_error", "Corrigez les champs signalés.", details),
            status=status.HTTP_400_BAD_REQUEST,
        )

    response = drf_exception_handler(exc, context)
    if response is None:
        logger.exception("Unhandled API exception")
        return Response(
            _envelope("server_error", "Une erreur inattendue est survenue sur le serveur."),
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    code = getattr(exc, "default_code", "error")
    message = "La demande n’a pas pu être traitée."
    details = _details_from_response(response)

    if isinstance(exc, ValidationError):
        code = "validation_error"
        message = "Corrigez les champs signalés."
    elif isinstance(exc, (NotAuthenticated, AuthenticationFailed)):
        code = "not_authenticated" if isinstance(exc, NotAuthenticated) else "authentication_failed"
        message = "Veuillez vous connecter." if isinstance(exc, NotAuthenticated) else "Identifiant ou mot de passe incorrect."
    elif isinstance(exc, PermissionDenied):
        code = getattr(exc, "default_code", "permission_denied")
        message = (
            str(exc.detail)
            if code == "csrf_failed"
            else "Vous n’avez pas l’autorisation d’effectuer cette action."
        )
    elif isinstance(exc, Throttled):
        code = "rate_limited"
        wait = getattr(exc, "wait", None)
        message = (
            f"Trop de requêtes. Réessayez dans {int(wait)} s."
            if wait
            else "Trop de requêtes. Réessayez dans un instant."
        )
    elif isinstance(exc, APIException):
        if isinstance(exc.detail, str):
            message = exc.detail
        elif isinstance(exc.detail, dict) and isinstance(exc.detail.get("detail"), str):
            message = exc.detail["detail"]
    elif response.status_code >= 500:
        code = "server_error"
        message = "Une erreur inattendue est survenue sur le serveur."

    headers = getattr(response, "headers", None)
    return Response(
        _envelope(code, message, details),
        status=response.status_code,
        headers=headers,
    )
