from django.contrib.auth import authenticate
from rest_framework import serializers

from campus.models import (
    Alert,
    AlertRule,
    EducationalResource,
    Measurement,
    Room,
    Sensor,
    Student,
)

from .exceptions import InvalidCredentials


class FrenchDisplayField(serializers.CharField):
    labels = {
        "Acknowledged": "Acquittée",
        "Resolved": "Résolue",
        "Open": "Ouverte",
        "Warning": "Avertissement",
        "Critical": "Critique",
        "Temperature": "Température",
        "Humidity": "Humidité",
        "Occupancy": "Occupation",
        "Book": "Livre",
        "Equipment": "Équipement",
        "Other": "Autre",
        "Room capacity": "Capacité de la salle",
        "Digital resource": "Ressource numérique",
        "Configurable threshold": "Seuil configurable",
    }

    def to_representation(self, value):
        label = super().to_representation(value)
        return self.labels.get(label, label)


class UserSerializer(serializers.Serializer):
    id = serializers.IntegerField(read_only=True)
    username = serializers.CharField(read_only=True)
    email = serializers.EmailField(read_only=True)
    first_name = serializers.CharField(read_only=True)
    last_name = serializers.CharField(read_only=True)
    is_staff = serializers.BooleanField(read_only=True)
    is_superuser = serializers.BooleanField(read_only=True)
    is_active = serializers.BooleanField(read_only=True)
    last_login = serializers.DateTimeField(read_only=True, allow_null=True)
    date_joined = serializers.DateTimeField(read_only=True)
    display_name = serializers.SerializerMethodField()
    initials = serializers.SerializerMethodField()
    role = serializers.SerializerMethodField()

    def get_display_name(self, obj) -> str:
        return obj.get_full_name() or obj.get_username()

    def get_initials(self, obj) -> str:
        full_name = obj.get_full_name().strip()
        if full_name:
            parts = full_name.split()
            return "".join(part[0] for part in parts[:2]).upper()
        return obj.get_username()[:2].upper()

    def get_role(self, obj) -> str:
        if obj.is_superuser:
            return "superuser"
        if obj.is_staff:
            return "staff"
        return "member"


class RoomSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = Room
        fields = ("id", "code", "name", "building", "floor")


class RoomSerializer(serializers.ModelSerializer):
    sensor_count = serializers.SerializerMethodField()
    resource_count = serializers.SerializerMethodField()

    class Meta:
        model = Room
        fields = (
            "id",
            "code",
            "name",
            "building",
            "floor",
            "capacity",
            "is_active",
            "sensor_count",
            "resource_count",
        )

    def get_sensor_count(self, obj) -> int:
        if hasattr(obj, "sensor_count"):
            return obj.sensor_count
        return obj.sensors.count()

    def get_resource_count(self, obj) -> int:
        if hasattr(obj, "resource_count"):
            return obj.resource_count
        return obj.resources.count()

    def validate_code(self, value):
        return value.strip()

    def validate_name(self, value):
        return value.strip()

    def validate_building(self, value):
        return value.strip()


class SensorSummarySerializer(serializers.ModelSerializer):
    sensor_type_display = FrenchDisplayField(source="get_sensor_type_display", read_only=True)
    room_code = serializers.CharField(source="room.code", read_only=True)
    room_name = serializers.CharField(source="room.name", read_only=True)

    class Meta:
        model = Sensor
        fields = (
            "id",
            "device_id",
            "sensor_type",
            "sensor_type_display",
            "room_code",
            "room_name",
            "unit",
        )


class SensorSerializer(serializers.ModelSerializer):
    sensor_type_display = FrenchDisplayField(source="get_sensor_type_display", read_only=True)
    room_detail = RoomSummarySerializer(source="room", read_only=True)

    class Meta:
        model = Sensor
        fields = (
            "id",
            "device_id",
            "sensor_type",
            "sensor_type_display",
            "room",
            "room_detail",
            "unit",
            "is_active",
            "last_seen_at",
        )
        read_only_fields = ("last_seen_at",)

    def validate_device_id(self, value):
        return value.strip()

    def validate_unit(self, value):
        return value.strip()


class MeasurementSerializer(serializers.ModelSerializer):
    sensor = serializers.IntegerField(source="sensor_id", read_only=True)
    sensor_detail = SensorSummarySerializer(source="sensor", read_only=True)

    class Meta:
        model = Measurement
        fields = (
            "id",
            "sensor",
            "sensor_detail",
            "value",
            "recorded_at",
            "received_at",
            "message_id",
        )


class AlertRuleSummarySerializer(serializers.ModelSerializer):
    sensor_type_display = FrenchDisplayField(source="get_sensor_type_display", read_only=True)
    condition_type_display = FrenchDisplayField(source="get_condition_type_display", read_only=True)
    severity_display = FrenchDisplayField(source="get_severity_display", read_only=True)

    class Meta:
        model = AlertRule
        fields = (
            "id",
            "name",
            "sensor_type",
            "sensor_type_display",
            "condition_type",
            "condition_type_display",
            "severity",
            "severity_display",
        )


class AlertRuleSerializer(serializers.ModelSerializer):
    sensor_type_display = FrenchDisplayField(source="get_sensor_type_display", read_only=True)
    condition_type_display = FrenchDisplayField(source="get_condition_type_display", read_only=True)
    severity_display = FrenchDisplayField(source="get_severity_display", read_only=True)

    class Meta:
        model = AlertRule
        fields = (
            "id",
            "name",
            "sensor_type",
            "sensor_type_display",
            "condition_type",
            "condition_type_display",
            "min_value",
            "max_value",
            "severity",
            "severity_display",
            "is_active",
        )

    def validate_name(self, value):
        return value.strip()

    def _effective(self, attrs, field_name):
        if field_name in attrs:
            return attrs[field_name]
        if self.instance is not None:
            return getattr(self.instance, field_name)
        return None

    def validate(self, attrs):
        condition_type = self._effective(attrs, "condition_type") or AlertRule.ConditionType.THRESHOLD
        sensor_type = self._effective(attrs, "sensor_type")
        min_value = self._effective(attrs, "min_value")
        max_value = self._effective(attrs, "max_value")

        if condition_type == AlertRule.ConditionType.ROOM_CAPACITY:
            if sensor_type != Sensor.SensorType.OCCUPANCY:
                raise serializers.ValidationError(
                    {"sensor_type": "Les règles de capacité s’appliquent uniquement aux capteurs d’occupation."}
                )
            if min_value is not None or max_value is not None:
                raise serializers.ValidationError(
                    {"min_value": "Les règles de capacité ne peuvent pas définir de seuils numériques."}
                )
        else:
            if min_value is None and max_value is None:
                raise serializers.ValidationError(
                    {"non_field_errors": ["Indiquez un seuil minimal ou maximal."]}
                )
            if min_value is not None and max_value is not None and min_value > max_value:
                raise serializers.ValidationError(
                    {"non_field_errors": ["Le seuil minimal ne doit pas dépasser le seuil maximal."]}
                )

        return attrs


class AlertSerializer(serializers.ModelSerializer):
    sensor = serializers.IntegerField(source="sensor_id", read_only=True)
    sensor_detail = SensorSummarySerializer(source="sensor", read_only=True)
    rule = serializers.IntegerField(source="rule_id", read_only=True)
    rule_detail = AlertRuleSummarySerializer(source="rule", read_only=True)
    measurement = serializers.IntegerField(source="measurement_id", read_only=True, allow_null=True)
    severity_display = FrenchDisplayField(source="get_severity_display", read_only=True)
    status_display = FrenchDisplayField(source="get_status_display", read_only=True)

    class Meta:
        model = Alert
        fields = (
            "id",
            "sensor",
            "sensor_detail",
            "rule",
            "rule_detail",
            "measurement",
            "message",
            "severity",
            "severity_display",
            "status",
            "status_display",
            "created_at",
            "acknowledged_at",
            "resolved_at",
        )


class ActiveAlertsSerializer(serializers.Serializer):
    count = serializers.IntegerField()
    results = AlertSerializer(many=True)


class EducationalResourceSerializer(serializers.ModelSerializer):
    room_detail = RoomSummarySerializer(source="room", read_only=True)
    category_display = FrenchDisplayField(source="get_category_display", read_only=True)

    class Meta:
        model = EducationalResource
        fields = (
            "id",
            "title",
            "description",
            "category",
            "category_display",
            "location",
            "url",
            "is_available",
            "room",
            "room_detail",
        )

    def validate_title(self, value):
        return value.strip()


class StudentSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = Student
        fields = (
            "id",
            "student_number",
            "first_name",
            "last_name",
            "email",
            "is_active",
            "full_name",
        )

    def get_full_name(self, obj) -> str:
        return f"{obj.first_name} {obj.last_name}".strip()

    def validate_student_number(self, value):
        return value.strip()

    def validate_first_name(self, value):
        return value.strip()

    def validate_last_name(self, value):
        return value.strip()


class DashboardStatsSerializer(serializers.Serializer):
    active_rooms = serializers.IntegerField()
    total_rooms = serializers.IntegerField()
    active_sensors = serializers.IntegerField()
    total_sensors = serializers.IntegerField()
    total_measurements = serializers.IntegerField()
    active_alerts = serializers.IntegerField()
    open_alerts = serializers.IntegerField()
    acknowledged_alerts = serializers.IntegerField()


class SensorOverviewSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    device_id = serializers.CharField()
    sensor_type = serializers.CharField()
    sensor_type_display = FrenchDisplayField(source="get_sensor_type_display")
    unit = serializers.CharField()
    room_code = serializers.CharField(source="room.code")
    room_name = serializers.CharField(source="room.name")
    is_active = serializers.BooleanField()
    last_seen_at = serializers.DateTimeField(allow_null=True)
    latest_value = serializers.DecimalField(max_digits=10, decimal_places=2, allow_null=True)
    latest_recorded_at = serializers.DateTimeField(allow_null=True)


class ActivityPointSerializer(serializers.Serializer):
    hour = serializers.DateTimeField()
    count = serializers.IntegerField()


class DashboardSerializer(serializers.Serializer):
    stats = DashboardStatsSerializer()
    recent_alerts = AlertSerializer(many=True)
    recent_measurements = MeasurementSerializer(many=True)
    sensors = SensorOverviewSerializer(many=True)
    activity = ActivityPointSerializer(many=True)


class MonitoringSerializer(serializers.Serializer):
    grafana_url = serializers.URLField()


class CsrfSerializer(serializers.Serializer):
    csrf_token = serializers.CharField()


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField(trim_whitespace=False)
    password = serializers.CharField(trim_whitespace=False, style={"input_type": "password"})

    def validate(self, attrs):
        request = self.context.get("request")
        user = authenticate(
            request=request,
            username=attrs.get("username"),
            password=attrs.get("password"),
        )
        if user is None or not user.is_active:
            raise InvalidCredentials()
        attrs["user"] = user
        return attrs


class LoginResponseSerializer(serializers.Serializer):
    user = UserSerializer()
    csrf_token = serializers.CharField()
