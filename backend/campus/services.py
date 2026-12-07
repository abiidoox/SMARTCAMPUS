"""Domain services shared by the MQTT collector and tests."""
from django.db import IntegrityError, transaction
from django.utils import timezone
from .models import Alert, AlertRule


def evaluate_alerts(sensor, measurement):
    """Keep one active alert per sensor/rule; normal readings resolve it."""
    for rule in AlertRule.objects.filter(sensor_type=sensor.sensor_type, is_active=True):
        abnormal, message = _is_abnormal(rule, sensor, measurement)
        with transaction.atomic():
            active = Alert.objects.filter(sensor=sensor, rule=rule, status__in=[Alert.Status.OPEN, Alert.Status.ACKNOWLEDGED]).first()
            if abnormal and active:
                active.measurement, active.message = measurement, message
                active.save(update_fields=["measurement", "message"])
            elif abnormal:
                try:
                    Alert.objects.create(sensor=sensor, rule=rule, measurement=measurement, message=message, severity=rule.severity)
                except IntegrityError:
                    pass
            elif active:
                active.status, active.resolved_at = Alert.Status.RESOLVED, timezone.now()
                active.save(update_fields=["status", "resolved_at"])


def _is_abnormal(rule, sensor, measurement):
    value = measurement.value
    if rule.condition_type == AlertRule.ConditionType.ROOM_CAPACITY:
        return value > sensor.room.capacity, f"{sensor.device_id}: occupancy {value}; capacity {sensor.room.capacity}."
    if rule.min_value is not None and value < rule.min_value:
        return True, f"{sensor.device_id} : la valeur {value} est inférieure au seuil de {rule.min_value}."
    if rule.max_value is not None and value > rule.max_value:
        return True, f"{sensor.device_id} : la valeur {value} dépasse le seuil de {rule.max_value}."
    return False, ""
