from datetime import timedelta, timezone as datetime_timezone

from django.conf import settings
from django.contrib.auth import login as django_login
from django.contrib.auth import logout as django_logout
from django.db import transaction
from django.db.models import Count, DateTimeField, DecimalField, OuterRef, Subquery
from django.db.models.deletion import ProtectedError
from django.db.models.functions import TruncHour
from django.middleware.csrf import get_token
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from drf_spectacular.utils import extend_schema
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from campus.models import Alert, AlertRule, EducationalResource, Measurement, Room, Sensor, Student

from .exceptions import Conflict, ProtectedConflict
from .filters import (
    AlertFilter,
    AlertRuleFilter,
    EducationalResourceFilter,
    MeasurementFilter,
    RoomFilter,
    SensorFilter,
    StudentFilter,
)
from .pagination import StandardPagination
from .permissions import IsStaff, IsStaffOrReadOnly, IsSuperuser
from .serializers import (
    ActiveAlertsSerializer,
    AlertRuleSerializer,
    AlertSerializer,
    CsrfSerializer,
    DashboardSerializer,
    EducationalResourceSerializer,
    LoginResponseSerializer,
    LoginSerializer,
    MeasurementSerializer,
    MonitoringSerializer,
    RoomSerializer,
    SensorSerializer,
    StudentSerializer,
    UserSerializer,
)
from campus import simulator_runtime


@method_decorator(ensure_csrf_cookie, name="dispatch")
class CsrfView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    @extend_schema(responses=CsrfSerializer)
    def get(self, request):
        return Response({"csrf_token": get_token(request._request)})


@method_decorator(csrf_protect, name="dispatch")
class LoginView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    @extend_schema(request=LoginSerializer, responses=LoginResponseSerializer)
    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        django_login(request._request, user)
        return Response(
            {
                "user": UserSerializer(user).data,
                "csrf_token": get_token(request._request),
            }
        )


@method_decorator(csrf_protect, name="dispatch")
class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(request=None, responses={204: None})
    def post(self, request):
        django_logout(request._request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    @extend_schema(responses=UserSerializer)
    def get(self, request):
        return Response(UserSerializer(request.user).data)


class DashboardView(APIView):
    @extend_schema(responses=DashboardSerializer)
    def get(self, request):
        active_statuses = [Alert.Status.OPEN, Alert.Status.ACKNOWLEDGED]
        active_alerts = Alert.objects.filter(status__in=active_statuses)

        latest_measurement = Measurement.objects.filter(sensor=OuterRef("pk")).order_by(
            "-recorded_at", "-id"
        )
        sensors = (
            Sensor.objects.filter(is_active=True)
            .select_related("room")
            .annotate(
                latest_value=Subquery(
                    latest_measurement.values("value")[:1],
                    output_field=DecimalField(max_digits=10, decimal_places=2),
                ),
                latest_recorded_at=Subquery(
                    latest_measurement.values("recorded_at")[:1],
                    output_field=DateTimeField(),
                ),
            )
            .order_by("device_id")
        )

        end = timezone.now().replace(minute=0, second=0, microsecond=0)
        start = end - timedelta(hours=23)
        bucket_rows = (
            Measurement.objects.filter(
                recorded_at__gte=start,
                recorded_at__lt=end + timedelta(hours=1),
            )
            .annotate(bucket=TruncHour("recorded_at"))
            .values("bucket")
            .annotate(count=Count("id"))
        )
        counts = {}
        for row in bucket_rows:
            bucket = row["bucket"]
            if timezone.is_naive(bucket):
                bucket = timezone.make_aware(bucket, timezone.get_current_timezone())
            counts[
                bucket.astimezone(datetime_timezone.utc).replace(minute=0, second=0, microsecond=0)
            ] = row["count"]
        activity = []
        for index in range(24):
            hour = start + timedelta(hours=index)
            activity.append(
                {
                    "hour": hour.isoformat(),
                    "count": counts.get(hour.astimezone(datetime_timezone.utc), 0),
                }
            )

        payload = {
            "stats": {
                "active_rooms": Room.objects.filter(is_active=True).count(),
                "total_rooms": Room.objects.count(),
                "active_sensors": Sensor.objects.filter(is_active=True).count(),
                "total_sensors": Sensor.objects.count(),
                "total_measurements": Measurement.objects.count(),
                "active_alerts": active_alerts.count(),
                "open_alerts": active_alerts.filter(status=Alert.Status.OPEN).count(),
                "acknowledged_alerts": active_alerts.filter(
                    status=Alert.Status.ACKNOWLEDGED
                ).count(),
            },
            "recent_alerts": Alert.objects.select_related("sensor", "sensor__room", "rule")[:6],
            "recent_measurements": Measurement.objects.select_related(
                "sensor", "sensor__room"
            )[:6],
            "sensors": sensors,
            "activity": activity,
        }
        return Response(DashboardSerializer(payload).data)


class MonitoringView(APIView):
    @extend_schema(responses=MonitoringSerializer)
    def get(self, request):
        return Response({"grafana_url": settings.GRAFANA_DASHBOARD_URL})


@extend_schema(responses={200: dict})
class SimulatorView(APIView):
    permission_classes = [IsAuthenticated, IsStaff]

    def get(self, request):
        return Response(simulator_runtime.status())

    @extend_schema(request=None)
    def post(self, request):
        return Response(simulator_runtime.start())

    @extend_schema(request=None)
    def delete(self, request):
        return Response(simulator_runtime.stop())


class RoomViewSet(viewsets.ModelViewSet):
    serializer_class = RoomSerializer
    permission_classes = [IsAuthenticated, IsStaffOrReadOnly]
    pagination_class = StandardPagination
    filterset_class = RoomFilter
    search_fields = ("code", "name", "building")
    ordering_fields = ("code", "name", "building", "floor", "capacity", "is_active", "sensor_count")
    ordering = ("code",)

    def get_queryset(self):
        return Room.objects.annotate(
            sensor_count=Count("sensors", distinct=True),
            resource_count=Count("resources", distinct=True),
        ).order_by("code")

    def perform_destroy(self, instance):
        try:
            instance.delete()
        except ProtectedError as exc:
            raise ProtectedConflict(
                "Cette salle ne peut pas être supprimée tant que des capteurs y sont associés. "
                "Désactivez ou réaffectez ses capteurs au préalable."
            ) from exc


class SensorViewSet(viewsets.ModelViewSet):
    serializer_class = SensorSerializer
    permission_classes = [IsAuthenticated, IsStaffOrReadOnly]
    pagination_class = StandardPagination
    filterset_class = SensorFilter
    search_fields = ("device_id", "room__code", "room__name")
    ordering_fields = ("device_id", "sensor_type", "room__code", "is_active", "last_seen_at")
    ordering = ("device_id",)
    http_method_names = ["get", "post", "put", "patch", "head", "options"]

    def get_queryset(self):
        return Sensor.objects.select_related("room").order_by("device_id")

    @action(
        detail=True,
        methods=["post"],
        permission_classes=[IsAuthenticated, IsStaff],
    )
    def deactivate(self, request, pk=None):
        sensor = self.get_object()
        if sensor.is_active:
            sensor.is_active = False
            sensor.save(update_fields=["is_active"])
        return Response(SensorSerializer(sensor).data)


class MeasurementViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = MeasurementSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = StandardPagination
    filterset_class = MeasurementFilter
    search_fields = ("sensor__device_id", "sensor__room__code")
    ordering_fields = ("recorded_at", "received_at", "value", "sensor__device_id")
    ordering = ("-recorded_at",)

    def get_queryset(self):
        return Measurement.objects.select_related("sensor", "sensor__room").order_by(
            "-recorded_at", "-id"
        )


class AlertViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AlertSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = StandardPagination
    filterset_class = AlertFilter
    search_fields = ("sensor__device_id", "sensor__room__code", "rule__name", "message")
    ordering_fields = ("created_at", "severity", "status", "sensor__device_id")
    ordering = ("-created_at",)

    def get_queryset(self):
        return Alert.objects.select_related("sensor", "sensor__room", "rule").order_by(
            "-created_at", "-id"
        )

    def get_permissions(self):
        if self.action == "acknowledge":
            return [IsAuthenticated(), IsStaff()]
        return [IsAuthenticated()]

    @extend_schema(responses=ActiveAlertsSerializer)
    @action(detail=False, methods=["get"])
    def active(self, request):
        queryset = self.get_queryset().filter(
            status__in=[Alert.Status.OPEN, Alert.Status.ACKNOWLEDGED]
        )
        return Response(
            {
                "count": queryset.count(),
                "results": AlertSerializer(queryset[:5], many=True).data,
            }
        )

    @action(detail=True, methods=["post"], permission_classes=[IsAuthenticated, IsStaff])
    def acknowledge(self, request, pk=None):
        with transaction.atomic():
            alert = get_object_or_404(
                self.get_queryset().select_for_update(),
                pk=pk,
            )
            self.check_object_permissions(request, alert)
            if alert.status != Alert.Status.OPEN:
                raise Conflict("Seules les alertes ouvertes peuvent être acquittées.")
            alert.status = Alert.Status.ACKNOWLEDGED
            alert.acknowledged_at = timezone.now()
            alert.save(update_fields=["status", "acknowledged_at"])
        return Response(AlertSerializer(alert).data)


class EducationalResourceViewSet(viewsets.ModelViewSet):
    serializer_class = EducationalResourceSerializer
    permission_classes = [IsAuthenticated, IsStaffOrReadOnly]
    pagination_class = StandardPagination
    filterset_class = EducationalResourceFilter
    search_fields = ("title", "description", "location", "room__code", "room__name")
    ordering_fields = ("title", "category", "is_available", "room__code")
    ordering = ("title",)

    def get_queryset(self):
        return EducationalResource.objects.select_related("room").order_by("title")


class StudentViewSet(viewsets.ModelViewSet):
    serializer_class = StudentSerializer
    permission_classes = [IsAuthenticated, IsSuperuser]
    pagination_class = StandardPagination
    filterset_class = StudentFilter
    search_fields = ("student_number", "first_name", "last_name", "email")
    ordering_fields = ("last_name", "first_name", "student_number", "is_active")
    ordering = ("last_name", "first_name")

    def get_queryset(self):
        return Student.objects.order_by("last_name", "first_name")


class AlertRuleViewSet(viewsets.ModelViewSet):
    serializer_class = AlertRuleSerializer
    permission_classes = [IsAuthenticated, IsStaffOrReadOnly]
    pagination_class = StandardPagination
    filterset_class = AlertRuleFilter
    search_fields = ("name",)
    ordering_fields = ("name", "sensor_type", "severity", "is_active")
    ordering = ("name",)

    def get_queryset(self):
        return AlertRule.objects.order_by("name")
