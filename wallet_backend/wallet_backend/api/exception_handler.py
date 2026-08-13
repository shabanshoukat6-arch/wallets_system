"""
Central DRF exception handler. Translates domain/business exceptions into
clean, consistent JSON responses and prevents leaking stack traces or
internal details for unexpected errors.
"""
import logging

from rest_framework import exceptions as drf_exceptions
from rest_framework.response import Response
from rest_framework.views import exception_handler as drf_default_handler

from domain.exceptions import DomainError

logger = logging.getLogger(__name__)


def custom_exception_handler(exc, context):
    if isinstance(exc, DomainError):
        payload = {
            "success": False,
            "error": {
                "code": exc.error_code,
                "message": exc.message,
            },
        }
        if exc.context:
            payload["error"]["details"] = exc.context
        return Response(payload, status=exc.http_status)

    response = drf_default_handler(exc, context)
    if response is not None:
        response.data = {
            "success": False,
            "error": {
                "code": exc.__class__.__name__.upper(),
                "message": _flatten_drf_error(response.data),
            },
        }
        return response

    # Unhandled exception: never leak details to the client.
    logger.exception("Unhandled exception in view: %s", exc)
    return Response(
        {"success": False, "error": {"code": "INTERNAL_ERROR", "message": "An unexpected error occurred."}},
        status=500,
    )


def _flatten_drf_error(data):
    if isinstance(data, dict):
        parts = []
        for field, errors in data.items():
            if isinstance(errors, list):
                parts.append(f"{field}: {'; '.join(str(e) for e in errors)}")
            else:
                parts.append(f"{field}: {errors}")
        return " | ".join(parts) if parts else "Invalid request."
    if isinstance(data, list):
        return "; ".join(str(e) for e in data)
    return str(data)
