
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def service_status(request):
    return JsonResponse({"service": "smart-campus-api", "status": "ok"})

urlpatterns = [
    path("", service_status, name="service-status"),
    path("api/", include("campus.api.urls")),
    path("admin/", admin.site.urls),
]
