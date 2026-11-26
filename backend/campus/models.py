
from django.db import models


class Room(models.Model):
    code = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=100)
    building = models.CharField(max_length=100)
    floor = models.IntegerField(default=0)
    capacity = models.PositiveIntegerField()
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.code} - {self.name}"


class Student(models.Model):
    student_number = models.CharField(max_length=30, unique=True)
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    email = models.EmailField(blank=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.student_number} - {self.first_name} {self.last_name}"


class EducationalResource(models.Model):

    class Category(models.TextChoices):
        BOOK = "BOOK", "Book"
        EQUIPMENT = "EQUIPMENT", "Equipment"
        DIGITAL = "DIGITAL", "Digital resource"
        OTHER = "OTHER", "Other"

    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    category = models.CharField(
        max_length=20,
        choices=Category.choices,
        default=Category.OTHER,
    )
    location = models.CharField(max_length=200, blank=True)
    url = models.URLField(blank=True)
    is_available = models.BooleanField(default=True)
    room = models.ForeignKey(
        Room,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="resources",
    )

    def __str__(self):
        return self.title

import uuid
from django.db.models import Q


class Sensor(models.Model):

    class SensorType(models.TextChoices):
        TEMPERATURE = "TEMPERATURE", "Temperature"
        HUMIDITY = "HUMIDITY", "Humidity"
        OCCUPANCY = "OCCUPANCY", "Occupancy"

    device_id = models.CharField(max_length=100, unique=True)
    sensor_type = models.CharField(
        max_length=20,
        choices=SensorType.choices,
    )
    room = models.ForeignKey(
        Room,
        on_delete=models.PROTECT,
        related_name="sensors",
    )
    unit = models.CharField(max_length=10)
    is_active = models.BooleanField(default=True)
    last_seen_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.device_id} ({self.sensor_type})"


class Measurement(models.Model):
    sensor = models.ForeignKey(
        Sensor,
        on_delete=models.PROTECT,
        related_name="measurements",
    )
    value = models.DecimalField(max_digits=10, decimal_places=2)
    recorded_at = models.DateTimeField()
    received_at = models.DateTimeField(auto_now_add=True)
    message_id = models.UUIDField(unique=True, default=uuid.uuid4)

    class Meta:
        ordering = ["-recorded_at"]
        indexes = [
            models.Index(fields=["sensor", "recorded_at"]),
        ]

    def __str__(self):
        return f"{self.sensor.device_id}: {self.value}"



class AlertRule(models.Model):

    class Severity(models.TextChoices):
        INFO = "INFO", "Info"
        WARNING = "WARNING", "Warning"
        CRITICAL = "CRITICAL", "Critical"

    class ConditionType(models.TextChoices):
        THRESHOLD = "THRESHOLD", "Configurable threshold"
        ROOM_CAPACITY = "ROOM_CAPACITY", "Room capacity"

    name = models.CharField(max_length=100)

    sensor_type = models.CharField(
        max_length=20,
        choices=Sensor.SensorType.choices,
    )

    condition_type = models.CharField(
        max_length=20,
        choices=ConditionType.choices,
        default=ConditionType.THRESHOLD,
    )

    min_value = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
    )

    max_value = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
    )

    severity = models.CharField(
        max_length=10,
        choices=Severity.choices,
        default=Severity.WARNING,
    )

    is_active = models.BooleanField(default=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=(
                    (
                        Q(condition_type="THRESHOLD")
                        & (
                            Q(min_value__isnull=False)
                            | Q(max_value__isnull=False)
                        )
                    )
                    | (
                        Q(condition_type="ROOM_CAPACITY")
                        & Q(sensor_type="OCCUPANCY")
                        & Q(min_value__isnull=True)
                        & Q(max_value__isnull=True)
                    )
                ),
                name="alert_rule_valid_condition",
            ),
            models.CheckConstraint(
                condition=(
                    Q(min_value__isnull=True)
                    | Q(max_value__isnull=True)
                    | Q(min_value__lte=models.F("max_value"))
                ),
                name="alert_rule_min_lte_max",
            ),
        ]

    def __str__(self):
        return self.name

class Alert(models.Model):

    class Status(models.TextChoices):
        OPEN = "OPEN", "Open"
        ACKNOWLEDGED = "ACKNOWLEDGED", "Acknowledged"
        RESOLVED = "RESOLVED", "Resolved"

    sensor = models.ForeignKey(
        Sensor,
        on_delete=models.PROTECT,
        related_name="alerts",
    )
    rule = models.ForeignKey(
        AlertRule,
        on_delete=models.PROTECT,
        related_name="alerts",
    )
    measurement = models.ForeignKey(
        Measurement,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="triggered_alerts",
    )
    message = models.TextField()
    severity = models.CharField(
        max_length=10,
        choices=AlertRule.Severity.choices,
        default=AlertRule.Severity.WARNING,
    )
    status = models.CharField(
        max_length=15,
        choices=Status.choices,
        default=Status.OPEN,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    acknowledged_at = models.DateTimeField(null=True, blank=True)
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["sensor", "rule"],
                condition=Q(status__in=["OPEN", "ACKNOWLEDGED"]),
                name="unique_active_alert_per_sensor_rule",
            ),
        ]
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.sensor.device_id} - {self.status}"
