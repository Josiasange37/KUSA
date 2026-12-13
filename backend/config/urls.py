from django.contrib import admin
from django.http import JsonResponse
from django.urls import path

from config.api import api
from config.metrics import metrics


def health(request):
    return JsonResponse({"status": "ok"})


urlpatterns = [
    path("health/", health, name="health"),
    path("metrics", metrics, name="prometheus-metrics"),
    path("admin/", admin.site.urls),
    path("api/v1/", api.urls),
]
