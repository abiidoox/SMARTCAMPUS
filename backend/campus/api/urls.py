from django.urls import include, path
from rest_framework.routers import DefaultRouter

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
    path("", include(router.urls)),
]
