import json
import os
import random
import time
import uuid
from datetime import datetime, timezone

import paho.mqtt.client as mqtt


# MQTT configuration
MQTT_HOST = os.environ.get("MQTT_HOST", "localhost")
MQTT_PORT = int(os.environ.get("MQTT_PORT", "1883"))
MQTT_TOPIC = os.environ.get("MQTT_TOPIC", "smartcampus/measurements")

# Delay between measurement cycles, in seconds
INTERVAL = int(os.environ.get("SIMULATOR_INTERVAL", "5"))

# Demo sensors already registered in Django
SENSORS = [
    {
        "device_id": "TEMP-LAB-101",
        "type": "TEMPERATURE",
        "unit": "C",
        "normal_min": 20,
        "normal_max": 26,
        "abnormal_value": 32,
    },
    {
        "device_id": "HUM-LAB-101",
        "type": "HUMIDITY",
        "unit": "%",
        "normal_min": 35,
        "normal_max": 60,
        "abnormal_value": 85,
    },
    {
        "device_id": "OCC-LAB-101",
        "type": "OCCUPANCY",
        "unit": "people",
        "normal_min": 0,
        "normal_max": 25,
        "abnormal_value": 35,
        "room_capacity": 30,
    },
    {
        "device_id": "TEMP-AMP-201",
        "type": "TEMPERATURE",
        "unit": "C",
        "normal_min": 20,
        "normal_max": 26,
        "abnormal_value": 32,
    },
    {
        "device_id": "OCC-AMP-201",
        "type": "OCCUPANCY",
        "unit": "people",
        "normal_min": 0,
        "normal_max": 100,
        "abnormal_value": 130,
        "room_capacity": 120,
    },
]


def generate_value(sensor):
    """Generate a normal measurement, or occasionally an abnormal one."""
    if random.random() < 0.10:
        value = sensor["abnormal_value"]
    elif sensor["type"] == "OCCUPANCY":
        value = random.randint(
            sensor["normal_min"],
            sensor["normal_max"],
        )
    else:
        value = round(
            random.uniform(
                sensor["normal_min"],
                sensor["normal_max"],
            ),
            2,
        )

    return value


def main():
    client = mqtt.Client(
        callback_api_version=mqtt.CallbackAPIVersion.VERSION2,
        client_id="smartcampus-iot-simulator",
    )

    print(f"Connecting to MQTT broker {MQTT_HOST}:{MQTT_PORT}...")

    client.connect(MQTT_HOST, MQTT_PORT, keepalive=60)
    client.loop_start()

    print("Simulator started. Press Ctrl+C to stop.\n")

    try:
        while True:
            for sensor in SENSORS:
                message = {
                    "message_id": str(uuid.uuid4()),
                    "device_id": sensor["device_id"],
                    "sensor_type": sensor["type"],
                    "value": generate_value(sensor),
                    "unit": sensor["unit"],
                    "recorded_at": datetime.now(
                        timezone.utc
                    ).isoformat(),
                }

                payload = json.dumps(message)

                result = client.publish(
                    MQTT_TOPIC,
                    payload=payload,
                    qos=1,
                )

                result.wait_for_publish()

                print(
                    f"[MQTT] {message['device_id']} | "
                    f"{message['value']} {message['unit']} | "
                    f"message sent"
                )

            print("-" * 60)
            time.sleep(INTERVAL)

    except KeyboardInterrupt:
        print("\nStopping simulator.")

    finally:
        client.loop_stop()
        client.disconnect()


if __name__ == "__main__":
    main()
