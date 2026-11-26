
from django.contrib import admin
from .models import (
    Room,
    Student,
    EducationalResource,
    Sensor,
    Measurement,
    AlertRule,
    Alert,
)


@admin.register(Room)
class RoomAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "building", "floor", "capacity", "is_active")
    search_fields = ("code", "name", "building")
    list_filter = ("building", "is_active")



@admin.register(Student)
class StudentAdmin(admin.ModelAdmin):
    list_display = ("student_number", "first_name", "last_name", "email", "is_active")
    search_fields = ("student_number", "first_name", "last_name", "email")
    list_filter = ("is_active",)

    def has_view_permission(self, request, obj=None):
        return request.user.is_superuser

    def has_add_permission(self, request):
        return request.user.is_superuser

    def has_change_permission(self, request, obj=None):
        return request.user.is_superuser

    def has_delete_permission(self, request, obj=None):
        return request.user.is_superuser

@admin.register(EducationalResource)
class EducationalResourceAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "room", "is_available")
    search_fields = ("title", "description")
    list_filter = ("category", "is_available")


@admin.register(Sensor)
class SensorAdmin(admin.ModelAdmin):
    list_display = ("device_id", "sensor_type", "room", "unit", "is_active", "last_seen_at")
    search_fields = ("device_id",)
    list_filter = ("sensor_type", "is_active", "room")


@admin.register(Measurement)
class MeasurementAdmin(admin.ModelAdmin):
    list_display = ("sensor", "value", "recorded_at", "received_at", "message_id")
    search_fields = ("sensor__device_id", "message_id")
    list_filter = ("sensor__sensor_type",)
    date_hierarchy = "recorded_at"
    readonly_fields = ("received_at",)


@admin.register(AlertRule)
class AlertRuleAdmin(admin.ModelAdmin):
    list_display = ("name", "sensor_type", "min_value", "max_value", "severity", "is_active")
    search_fields = ("name",)
    list_filter = ("sensor_type", "severity", "is_active")


@admin.register(Alert)
class AlertAdmin(admin.ModelAdmin):
    list_display = ("sensor", "rule", "severity", "status", "created_at", "resolved_at")
    search_fields = ("sensor__device_id", "message")
    list_filter = ("status", "severity", "rule__sensor_type")
    date_hierarchy = "created_at"
    readonly_fields = ("created_at",)
