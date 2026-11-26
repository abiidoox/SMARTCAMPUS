from django.db import migrations


ROOM_TRANSLATIONS = {
    "LAB-101": {
        "name": "Computer laboratory",
        "building": "Building A",
    },
    "AMP-201": {
        "name": "Amphitheatre",
        "building": "Building B",
    },
    "LIB-001": {
        "name": "Library",
        "building": "Building C",
    },
}

RULE_TRANSLATIONS = {
    "Temperature elevee": "High temperature",
    "Température élevée": "High temperature",
    "Humidite elevee": "High humidity",
    "Humidité élevée": "High humidity",
    "Capacite de salle depassee": "Room capacity exceeded",
    "Capacité de salle dépassée": "Room capacity exceeded",
    "Occupation supérieure à la capacité": "Occupancy above room capacity",
    "Occupation superieure a la capacite": "Occupancy above room capacity",
}


def translate_seed_data(apps, schema_editor):
    Room = apps.get_model("campus", "Room")
    AlertRule = apps.get_model("campus", "AlertRule")

    for code, values in ROOM_TRANSLATIONS.items():
        Room.objects.filter(code=code).update(
            name=values["name"],
            building=values["building"],
        )

    for old_name, new_name in RULE_TRANSLATIONS.items():
        AlertRule.objects.filter(name=old_name).update(name=new_name)


class Migration(migrations.Migration):

    dependencies = [
        ("campus", "0002_remove_alertrule_alert_rule_has_at_least_one_bound_and_more"),
    ]

    operations = [
        migrations.RunPython(translate_seed_data, migrations.RunPython.noop),
    ]
