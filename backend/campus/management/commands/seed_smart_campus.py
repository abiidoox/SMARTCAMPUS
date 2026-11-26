from django.core.management.base import BaseCommand
from campus.models import Room, Sensor, AlertRule


class Command(BaseCommand):
    help = "Insert initial Smart Campus demonstration data"

    def handle(self, *args, **options):
        rooms_data = [
            {
                "code": "LAB-101",
                "name": "Computer laboratory",
                "building": "Building A",
                "floor": 1,
                "capacity": 30,
            },
            {
                "code": "AMP-201",
                "name": "Amphitheatre",
                "building": "Building B",
                "floor": 2,
                "capacity": 120,
            },
            {
                "code": "LIB-001",
                "name": "Library",
                "building": "Building C",
                "floor": 0,
                "capacity": 50,
            },
        ]

        rooms = {}

        for data in rooms_data:
            room, _ = Room.objects.update_or_create(
                code=data["code"],
                defaults=data,
            )
            rooms[room.code] = room

        sensors_data = [
            ("TEMP-LAB-101", Sensor.SensorType.TEMPERATURE, rooms["LAB-101"], "C"),
            ("HUM-LAB-101", Sensor.SensorType.HUMIDITY, rooms["LAB-101"], "%"),
            ("OCC-LAB-101", Sensor.SensorType.OCCUPANCY, rooms["LAB-101"], "people"),
            ("TEMP-AMP-201", Sensor.SensorType.TEMPERATURE, rooms["AMP-201"], "C"),
            ("OCC-AMP-201", Sensor.SensorType.OCCUPANCY, rooms["AMP-201"], "people"),
        ]

        for device_id, sensor_type, room, unit in sensors_data:
            Sensor.objects.update_or_create(
                device_id=device_id,
                defaults={
                    "sensor_type": sensor_type,
                    "room": room,
                    "unit": unit,
                    "is_active": True,
                },
            )

        rules_data = [
            {
                "name": "High temperature",
                "sensor_type": Sensor.SensorType.TEMPERATURE,
                "min_value": None,
                "max_value": 28,
                "severity": AlertRule.Severity.WARNING,
                "is_active": True,
            },
            {
                "name": "High humidity",
                "sensor_type": Sensor.SensorType.HUMIDITY,
                "min_value": None,
                "max_value": 70,
                "severity": AlertRule.Severity.WARNING,
                "is_active": True,
            },
            {
                "name": "Room capacity exceeded",
                "sensor_type": Sensor.SensorType.OCCUPANCY,
                "condition_type": AlertRule.ConditionType.ROOM_CAPACITY,
                "min_value": None,
                "max_value": None,
                "severity": AlertRule.Severity.CRITICAL,
                "is_active": True,
            },
        ]

        for data in rules_data:
            AlertRule.objects.update_or_create(
                name=data["name"],
                defaults=data,
            )

        self.stdout.write(
            self.style.SUCCESS(
                "Smart Campus demo data inserted successfully: "
                "3 rooms, 5 sensors, 3 alert rules."
            )
        )
