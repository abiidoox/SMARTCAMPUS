import django_filters

from campus.models import Alert, AlertRule, EducationalResource, Measurement, Room, Sensor, Student


class RoomFilter(django_filters.FilterSet):
    is_active = django_filters.BooleanFilter()
    building = django_filters.CharFilter(lookup_expr="iexact")

    class Meta:
        model = Room
        fields = ("is_active", "building")


class SensorFilter(django_filters.FilterSet):
    room = django_filters.NumberFilter(field_name="room_id")
    sensor_type = django_filters.CharFilter()
    is_active = django_filters.BooleanFilter()

    class Meta:
        model = Sensor
        fields = ("room", "sensor_type", "is_active")


class MeasurementFilter(django_filters.FilterSet):
    sensor = django_filters.NumberFilter(field_name="sensor_id")
    room = django_filters.NumberFilter(field_name="sensor__room_id")
    sensor_type = django_filters.CharFilter(field_name="sensor__sensor_type")
    recorded_after = django_filters.IsoDateTimeFilter(field_name="recorded_at", lookup_expr="gte")
    recorded_before = django_filters.IsoDateTimeFilter(field_name="recorded_at", lookup_expr="lte")

    class Meta:
        model = Measurement
        fields = ("sensor", "room", "sensor_type", "recorded_after", "recorded_before")


class AlertFilter(django_filters.FilterSet):
    sensor = django_filters.NumberFilter(field_name="sensor_id")
    room = django_filters.NumberFilter(field_name="sensor__room_id")
    sensor_type = django_filters.CharFilter(field_name="sensor__sensor_type")
    rule = django_filters.NumberFilter(field_name="rule_id")
    status = django_filters.CharFilter()
    severity = django_filters.CharFilter()
    created_after = django_filters.IsoDateTimeFilter(field_name="created_at", lookup_expr="gte")
    created_before = django_filters.IsoDateTimeFilter(field_name="created_at", lookup_expr="lte")

    class Meta:
        model = Alert
        fields = (
            "sensor",
            "room",
            "sensor_type",
            "rule",
            "status",
            "severity",
            "created_after",
            "created_before",
        )


class EducationalResourceFilter(django_filters.FilterSet):
    room = django_filters.NumberFilter(field_name="room_id")
    category = django_filters.CharFilter()
    is_available = django_filters.BooleanFilter()

    class Meta:
        model = EducationalResource
        fields = ("room", "category", "is_available")


class StudentFilter(django_filters.FilterSet):
    is_active = django_filters.BooleanFilter()

    class Meta:
        model = Student
        fields = ("is_active",)


class AlertRuleFilter(django_filters.FilterSet):
    sensor_type = django_filters.CharFilter()
    severity = django_filters.CharFilter()
    condition_type = django_filters.CharFilter()
    is_active = django_filters.BooleanFilter()

    class Meta:
        model = AlertRule
        fields = ("sensor_type", "severity", "condition_type", "is_active")
