import json
import os
import sys
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
from uuid import UUID

import django
import paho.mqtt.client as mqtt

DJANGO_PROJECT_PATH = "/app"
DJANGO_SETTINGS_MODULE = "config.settings"

MQTT_HOST = os.getenv("MQTT_HOST", "mqtt")
MQTT_PORT = int(os.getenv("MQTT_PORT", "1883"))
MQTT_TOPIC = "smartcampus/measurements"

sys.path.insert(0, DJANGO_PROJECT_PATH)
os.environ.setdefault("DJANGO_SETTINGS_MODULE", DJANGO_SETTINGS_MODULE)
django.setup()

from django.db import transaction
from django.utils import timezone as django_timezone

from campus.models import Measurement, Sensor
from campus.services import evaluate_alerts


def on_connect(client, userdata, flags, reason_code, properties):
    if reason_code == 0:
        print(f"[MQTT] Connected to {MQTT_HOST}:{MQTT_PORT}", flush=True)
        client.subscribe(MQTT_TOPIC, qos=1)
        print(f"[MQTT] Subscribed to {MQTT_TOPIC}", flush=True)
    else:
        print(f"[MQTT] Connection failed: {reason_code}", flush=True)


def on_message(client, userdata, msg):
    try:
        payload = json.loads(msg.payload.decode("utf-8"))

        device_id = payload["device_id"]
        sensor_type = payload["sensor_type"]
        value = Decimal(str(payload["value"]))
        message_id = UUID(payload["message_id"])
        unit = payload["unit"]

        recorded_at_raw = payload["recorded_at"]
        recorded_at = datetime.fromisoformat(
            recorded_at_raw.replace("Z", "+00:00")
        )

        if recorded_at.tzinfo is None:
            recorded_at = recorded_at.replace(tzinfo=timezone.utc)

        if not value.is_finite():
            raise ValueError("The measurement must be a finite number.")

        sensor = Sensor.objects.select_related("room").get(
            device_id=device_id,
            sensor_type=sensor_type,
            is_active=True,
        )

        if unit != sensor.unit:
            raise ValueError("The received unit does not match the sensor.")

        if Measurement.objects.filter(message_id=message_id).exists():
            print(f"[DUPLICATE] {message_id} ignored", flush=True)
            return

        with transaction.atomic():
            measurement = Measurement.objects.create(
                sensor=sensor,
                value=value,
                recorded_at=recorded_at,
                message_id=message_id,
            )

            Sensor.objects.filter(pk=sensor.pk).update(
                last_seen_at=django_timezone.now()
            )

        print(
            f"[DB] {device_id} | {value} {sensor.unit} stored",
            flush=True,
        )

        evaluate_alerts(sensor, measurement)

    except (KeyError, ValueError, TypeError, InvalidOperation) as exc:
        print(f"[INVALID MESSAGE] {exc}", flush=True)

    except Sensor.DoesNotExist:
        print(
            "[UNKNOWN SENSOR] The device_id or type does not match "
            "any active sensor.",
            flush=True,
        )

    except Exception as exc:
        print(f"[COLLECTOR ERROR] {exc}", flush=True)


def main():
    client = mqtt.Client(
        callback_api_version=mqtt.CallbackAPIVersion.VERSION2,
        client_id="smartcampus-iot-collector",
    )

    client.on_connect = on_connect
    client.on_message = on_message

    print(f"[INIT] Collector started. Broker: {MQTT_HOST}", flush=True)

    client.connect(MQTT_HOST, MQTT_PORT, keepalive=60)
    client.loop_forever()


if __name__ == "__main__":
    main()
