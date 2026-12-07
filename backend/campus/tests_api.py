from decimal import Decimal
from uuid import uuid4

from django.contrib.auth.models import User
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient, APITestCase

from .models import Alert, AlertRule, EducationalResource, Measurement, Room, Sensor, Student


class ApiAuthenticationTests(APITestCase):
    def setUp(self):
        self.member = User.objects.create_user("member", password="safe-password-123")

    def test_anonymous_api_calls_return_a_json_401(self):
        for name in ("api-dashboard", "room-list", "measurement-list", "alert-list"):
            response = self.client.get(reverse(name))
            self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
            self.assertEqual(response.json()["error"]["code"], "not_authenticated")

    def test_csrf_login_me_and_logout_flow(self):
        client = APIClient(enforce_csrf_checks=True)
        token = client.get(reverse("api-auth-csrf")).json()["csrf_token"]

        missing_csrf = client.post(
            reverse("api-auth-login"),
            {"username": "member", "password": "safe-password-123"},
            format="json",
        )
        self.assertEqual(missing_csrf.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(missing_csrf.json()["error"]["code"], "csrf_failed")

        login = client.post(
            reverse("api-auth-login"),
            {"username": "member", "password": "safe-password-123"},
            format="json",
            HTTP_X_CSRFTOKEN=token,
        )
        self.assertEqual(login.status_code, status.HTTP_200_OK)
        self.assertEqual(login.json()["user"]["username"], "member")
        rotated_token = login.json()["csrf_token"]
        self.assertNotEqual(rotated_token, token)

        me = client.get(reverse("api-auth-me"))
        self.assertEqual(me.status_code, status.HTTP_200_OK)
        self.assertEqual(me.json()["role"], "member")

        logout_without_csrf = client.post(reverse("api-auth-logout"))
        self.assertEqual(logout_without_csrf.status_code, status.HTTP_403_FORBIDDEN)

        logout = client.post(reverse("api-auth-logout"), HTTP_X_CSRFTOKEN=rotated_token)
        self.assertEqual(logout.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(client.get(reverse("api-auth-me")).status_code, status.HTTP_401_UNAUTHORIZED)

    def test_invalid_credentials_do_not_leak_which_field_failed(self):
        client = APIClient(enforce_csrf_checks=True)
        token = client.get(reverse("api-auth-csrf")).json()["csrf_token"]
        response = client.post(
            reverse("api-auth-login"),
            {"username": "member", "password": "wrong"},
            format="json",
            HTTP_X_CSRFTOKEN=token,
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.json()["error"]["code"], "invalid_credentials")
        self.assertEqual(response.json()["error"]["message"], "Identifiant ou mot de passe incorrect.")


class ApiPermissionTests(APITestCase):
    def setUp(self):
        self.member = User.objects.create_user("member", password="safe-password-123")
        self.staff = User.objects.create_user(
            "staff", password="safe-password-123", is_staff=True
        )
        self.admin = User.objects.create_superuser(
            "admin", "admin@example.invalid", "safe-password-123"
        )
        self.room = Room.objects.create(
            code="LAB-101", name="Lab", building="A", floor=1, capacity=30
        )
        self.sensor = Sensor.objects.create(
            device_id="TEMP-LAB-101",
            sensor_type=Sensor.SensorType.TEMPERATURE,
            room=self.room,
            unit="C",
        )

    def test_regular_user_can_read_but_cannot_mutate_or_access_students(self):
        self.client.force_authenticate(self.member)
        self.assertEqual(self.client.get(reverse("room-list")).status_code, 200)
        self.assertEqual(
            self.client.post(
                reverse("room-list"),
                {"code": "NEW-1", "name": "New", "building": "A", "floor": 0, "capacity": 10},
                format="json",
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(self.client.get(reverse("student-list")).status_code, 403)
        self.assertEqual(
            self.client.post(reverse("sensor-deactivate", args=[self.sensor.pk])).status_code,
            403,
        )

    def test_staff_can_manage_infrastructure_but_not_students(self):
        self.client.force_authenticate(self.staff)
        created = self.client.post(
            reverse("room-list"),
            {"code": "LIB-001", "name": "Library", "building": "C", "floor": 0, "capacity": 50},
            format="json",
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        self.assertEqual(created.json()["sensor_count"], 0)

        sensor = self.client.post(
            reverse("sensor-list"),
            {
                "device_id": "OCC-LIB-001",
                "sensor_type": "OCCUPANCY",
                "room": created.json()["id"],
                "unit": "people",
            },
            format="json",
        )
        self.assertEqual(sensor.status_code, status.HTTP_201_CREATED)

        resource = self.client.post(
            reverse("resource-list"),
            {"title": "Course reader", "category": "BOOK", "is_available": True},
            format="json",
        )
        self.assertEqual(resource.status_code, status.HTTP_201_CREATED)

        deleted = self.client.delete(reverse("resource-detail", args=[resource.json()["id"]]))
        self.assertEqual(deleted.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(self.client.get(reverse("student-list")).status_code, 403)
        self.assertEqual(
            self.client.get(reverse("student-list")).json()["error"]["code"],
            "permission_denied",
        )

    def test_superuser_can_manage_students(self):
        self.client.force_authenticate(self.admin)
        created = self.client.post(
            reverse("student-list"),
            {
                "student_number": "S-001",
                "first_name": "Ada",
                "last_name": "Lovelace",
                "email": "ada@example.invalid",
                "is_active": True,
            },
            format="json",
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        self.assertEqual(created.json()["full_name"], "Ada Lovelace")

        updated = self.client.patch(
            reverse("student-detail", args=[created.json()["id"]]),
            {"last_name": "Byron"},
            format="json",
        )
        self.assertEqual(updated.status_code, status.HTTP_200_OK)
        self.assertEqual(updated.json()["last_name"], "Byron")

        deleted = self.client.delete(reverse("student-detail", args=[created.json()["id"]]))
        self.assertEqual(deleted.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Student.objects.filter(student_number="S-001").exists())


class ApiWorkflowTests(APITestCase):
    def setUp(self):
        self.staff = User.objects.create_user(
            "staff", password="safe-password-123", is_staff=True
        )
        self.client.force_authenticate(self.staff)
        self.room = Room.objects.create(
            code="LAB-101", name="Lab", building="A", floor=1, capacity=30
        )
        self.sensor = Sensor.objects.create(
            device_id="TEMP-LAB-101",
            sensor_type=Sensor.SensorType.TEMPERATURE,
            room=self.room,
            unit="C",
        )

    def test_protected_room_delete_and_sensor_deactivation_preserve_history(self):
        measurement = Measurement.objects.create(
            sensor=self.sensor,
            value=Decimal("22.50"),
            recorded_at=timezone.now(),
            message_id=uuid4(),
        )
        response = self.client.delete(reverse("room-detail", args=[self.room.pk]))
        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)
        self.assertEqual(response.json()["error"]["code"], "protected")
        self.assertTrue(Room.objects.filter(pk=self.room.pk).exists())

        deactivated = self.client.post(reverse("sensor-deactivate", args=[self.sensor.pk]))
        self.assertEqual(deactivated.status_code, status.HTTP_200_OK)
        self.assertFalse(deactivated.json()["is_active"])
        self.assertTrue(Measurement.objects.filter(pk=measurement.pk).exists())
        self.assertEqual(
            self.client.delete(reverse("sensor-detail", args=[self.sensor.pk])).status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )

    def test_alert_acknowledgement_is_one_way_until_recovery(self):
        rule = AlertRule.objects.create(
            name="High temperature",
            sensor_type=Sensor.SensorType.TEMPERATURE,
            max_value=Decimal("28"),
        )
        alert = Alert.objects.create(
            sensor=self.sensor,
            rule=rule,
            message="Temperature exceeds 28 C.",
            severity=AlertRule.Severity.WARNING,
        )
        active = self.client.get(reverse("alert-active"))
        self.assertEqual(active.status_code, status.HTTP_200_OK)
        self.assertEqual(active.json()["count"], 1)

        acknowledged = self.client.post(reverse("alert-acknowledge", args=[alert.pk]))
        self.assertEqual(acknowledged.status_code, status.HTTP_200_OK)
        self.assertEqual(acknowledged.json()["status"], Alert.Status.ACKNOWLEDGED)
        self.assertIsNotNone(acknowledged.json()["acknowledged_at"])

        duplicate = self.client.post(reverse("alert-acknowledge", args=[alert.pk]))
        self.assertEqual(duplicate.status_code, status.HTTP_409_CONFLICT)
        self.assertEqual(duplicate.json()["error"]["code"], "conflict")

    def test_alert_rule_validation_matches_database_constraints(self):
        no_bounds = self.client.post(
            reverse("alert-rule-list"),
            {
                "name": "Broken threshold",
                "sensor_type": "TEMPERATURE",
                "condition_type": "THRESHOLD",
                "severity": "WARNING",
            },
            format="json",
        )
        self.assertEqual(no_bounds.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(no_bounds.json()["error"]["code"], "validation_error")

        wrong_type = self.client.post(
            reverse("alert-rule-list"),
            {
                "name": "Wrong capacity rule",
                "sensor_type": "TEMPERATURE",
                "condition_type": "ROOM_CAPACITY",
                "severity": "CRITICAL",
            },
            format="json",
        )
        self.assertEqual(wrong_type.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("sensor_type", wrong_type.json()["error"]["details"])

        valid = self.client.post(
            reverse("alert-rule-list"),
            {
                "name": "Capacity",
                "sensor_type": "OCCUPANCY",
                "condition_type": "ROOM_CAPACITY",
                "severity": "CRITICAL",
            },
            format="json",
        )
        self.assertEqual(valid.status_code, status.HTTP_201_CREATED)

    def test_list_search_filter_ordering_and_pagination(self):
        Room.objects.create(code="LIB-001", name="Library", building="C", floor=0, capacity=50)
        Room.objects.create(code="AMP-201", name="Amphitheatre", building="B", floor=2, capacity=120)

        search = self.client.get(reverse("room-list"), {"search": "LIB"})
        self.assertEqual(search.status_code, 200)
        self.assertEqual(search.json()["count"], 1)
        self.assertEqual(search.json()["results"][0]["code"], "LIB-001")

        filtered = self.client.get(reverse("room-list"), {"building": "B"})
        self.assertEqual(filtered.json()["count"], 1)

        ordered = self.client.get(reverse("room-list"), {"ordering": "-capacity"})
        self.assertEqual(ordered.json()["results"][0]["code"], "AMP-201")

        paged = self.client.get(reverse("room-list"), {"page_size": 1, "page": 2})
        self.assertEqual(paged.json()["page"], 2)
        self.assertEqual(paged.json()["total_pages"], 3)
        self.assertEqual(len(paged.json()["results"]), 1)

    def test_validation_errors_use_the_error_envelope(self):
        response = self.client.post(
            reverse("room-list"),
            {"code": "LAB-101", "name": "Duplicate", "building": "A", "floor": 0, "capacity": 10},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.json()["error"]["code"], "validation_error")
        self.assertIn("code", response.json()["error"]["details"])

    def test_dashboard_returns_live_aggregates_and_monitoring_config(self):
        Measurement.objects.create(
            sensor=self.sensor,
            value=Decimal("22.50"),
            recorded_at=timezone.now(),
            message_id=uuid4(),
        )
        response = self.client.get(reverse("api-dashboard"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        payload = response.json()
        self.assertEqual(payload["stats"]["active_rooms"], 1)
        self.assertEqual(payload["stats"]["active_sensors"], 1)
        self.assertEqual(payload["stats"]["total_measurements"], 1)
        self.assertEqual(len(payload["activity"]), 24)
        self.assertEqual(payload["sensors"][0]["latest_value"], "22.50")
        self.assertEqual(payload["sensors"][0]["room_code"], "LAB-101")

        monitoring = self.client.get(reverse("api-monitoring"))
        self.assertEqual(monitoring.status_code, 200)
        self.assertIn("grafana_url", monitoring.json())

    def test_disabled_interfaces_return_404(self):
        self.client.force_login(self.staff)
        for path in ("/api/schema/", "/api/docs/", "/api/redoc/", "/admin/", "/admin/login/"):
            self.assertEqual(self.client.get(path).status_code, 404)


class ServiceStatusTests(APITestCase):
    def test_root_exposes_only_the_service_status(self):
        response = self.client.get(reverse("service-status"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json(), {"service": "smart-campus-api", "status": "ok"})
