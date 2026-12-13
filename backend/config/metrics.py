import hmac

from django.conf import settings
from django.http import Http404, HttpRequest, HttpResponse
from django_prometheus.exports import ExportToDjangoView


def metrics(request: HttpRequest) -> HttpResponse:
    """Prometheus scrape endpoint, closed unless a bearer token matches."""
    token = settings.PROMETHEUS_METRICS_TOKEN
    if not token:
        if not settings.DEBUG:
            raise Http404
        return ExportToDjangoView(request)
    supplied = request.headers.get("Authorization", "").removeprefix("Bearer ").strip()
    if not hmac.compare_digest(supplied.encode(), token.encode()):
        return HttpResponse(status=401, headers={"WWW-Authenticate": "Bearer"})
    return ExportToDjangoView(request)
