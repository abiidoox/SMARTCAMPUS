from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView
from rest_framework.routers import DefaultRouter

from . import schema  # noqa: F401  (registers the session-auth OpenAPI scheme)
from .views import (
    AlertRuleViewSet,
    AlertViewSet,
    CsrfView,
    DashboardView,
    EducationalResourceViewSet,
    LoginView,
    LogoutView,
    MeasurementViewSet,
    MeView,
    MonitoringView,
    RoomViewSet,
    SensorViewSet,
    SimulatorView,
    StudentViewSet,
)

router = DefaultRouter()
router.register("rooms", RoomViewSet, basename="room")
router.register("sensors", SensorViewSet, basename="sensor")
router.register("measurements", MeasurementViewSet, basename="measurement")
router.register("alerts", AlertViewSet, basename="alert")
router.register("resources", EducationalResourceViewSet, basename="resource")
router.register("students", StudentViewSet, basename="student")
router.register("alert-rules", AlertRuleViewSet, basename="alert-rule")

urlpatterns = [
    path("auth/csrf/", CsrfView.as_view(), name="api-auth-csrf"),
    path("auth/login/", LoginView.as_view(), name="api-auth-login"),
    path("auth/logout/", LogoutView.as_view(), name="api-auth-logout"),
    path("auth/me/", MeView.as_view(), name="api-auth-me"),
    path("dashboard/", DashboardView.as_view(), name="api-dashboard"),
    path("monitoring/", MonitoringView.as_view(), name="api-monitoring"),
    path("simulator/", SimulatorView.as_view(), name="api-simulator"),
    path("schema/", SpectacularAPIView.as_view(), name="api-schema"),
    path("docs/", SpectacularSwaggerView.as_view(url_name="api-schema"), name="api-docs"),
    path("redoc/", SpectacularRedocView.as_view(url_name="api-schema"), name="api-redoc"),
    path("", include(router.urls)),
]
