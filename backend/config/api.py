import logging

from django.http import HttpRequest
from ninja import NinjaAPI
from ninja.errors import HttpError, ValidationError
from ninja.parser import Parser

from config.errors import APIError

logger = logging.getLogger(__name__)


class JSONBodyParser(Parser):
    """A form post fails to parse before a view's require_json() runs; answer it with 415, not 400."""

    def parse_body(self, request: HttpRequest):
        try:
            return super().parse_body(request)
        except ValueError:
            if request.content_type != "application/json":
                raise APIError(415, "unsupported_media_type", "Send this request as application/json.") from None
            raise


api = NinjaAPI(
    title="KUSA API",
    version="1.0.0",
    description="Merchant applications and payment intents.",
    parser=JSONBodyParser(),
)


@api.exception_handler(APIError)
def handle_api_error(request: HttpRequest, exc: APIError):
    error = {"code": exc.code, "message": exc.message}
    if exc.details:
        error["details"] = exc.details
    return api.create_response(request, {"error": error}, status=exc.status_code)


@api.exception_handler(HttpError)
def handle_http_error(request: HttpRequest, exc: HttpError):
    # Ninja wraps body-parser errors in HttpError(400); keep the parser's own answer.
    if isinstance(exc.__cause__, APIError):
        return handle_api_error(request, exc.__cause__)
    status_code = int(getattr(exc, "status_code", 500))
    message = str(getattr(exc, "message", "Request failed"))
    code = {401: "unauthorized", 403: "forbidden", 404: "not_found", 429: "rate_limited"}.get(status_code, "request_error")
    return api.create_response(request, {"error": {"code": code, "message": message}}, status=status_code)


@api.exception_handler(ValidationError)
def handle_validation_error(request: HttpRequest, exc: ValidationError):
    details = []
    for item in getattr(exc, "errors", []):
        location = tuple(item.get("loc", ()))
        # Body errors arrive as ("body", "<view argument>", "email"); report "email",
        # the name the site and the view's own checks use.
        if location[:1] == ("body",) and len(location) > 2:
            location = location[2:]
        field = ".".join(str(part) for part in location if part not in {"body", "query", "path"})
        details.append({"field": field, "message": str(item.get("msg", "Invalid value"))})
    return api.create_response(
        request,
        {"error": {"code": "validation_error", "message": "Check the request fields.", "details": details}},
        status=422,
    )


@api.exception_handler(Exception)
def handle_unexpected_error(request: HttpRequest, exc: Exception):
    logger.error("Unhandled API exception", exc_info=(type(exc), exc, exc.__traceback__))
    return api.create_response(
        request,
        {"error": {"code": "internal_error", "message": "The request could not be completed."}},
        status=500,
    )


from apps.accounts.api import router as accounts_router
from apps.applications.api import router as applications_router
from apps.payments.api import router as payments_router
from apps.payments.merchant_api import router as merchant_payments_router
from apps.payments.public_api import router as public_router
from apps.support.api import router as support_router

api.add_router("/auth", accounts_router)
api.add_router("/applications", applications_router)
api.add_router("/applications", merchant_payments_router)
api.add_router("/public", public_router)
api.add_router("/contact", support_router)
api.add_router("", payments_router)
