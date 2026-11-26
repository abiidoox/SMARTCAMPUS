# Smart Campus as a Service

An academic, containerised campus-operations platform. Simulated environmental and occupancy devices publish readings to MQTT; the collector validates and stores them in PostgreSQL; Django exposes the domain API and Grafana renders time-series monitoring.

## Architecture

`IoT simulator → Mosquitto (smartcampus/measurements) → collector → PostgreSQL → Django REST API → Angular`

The Angular single-page application is the only user interface. Django provides the business logic, permissions, session authentication, CSRF enforcement, file uploads, notifications, and integrations through its API. Nginx serves the Angular build and proxies API, admin, and static requests to Django.

- **Angular 22** standalone components, signals, lazy routes, Reactive Forms, Tailwind CSS v4.
- **Django 5.2 + DRF** session-authenticated API under `/api/`, OpenAPI schema and Swagger UI.
- **PostgreSQL, Mosquitto, Grafana** unchanged from the original platform.

## Start with Docker Compose (Windows + Docker Desktop)

1. Copy `.env.example` to `.env` and replace every placeholder secret.
2. Run `docker compose up --build`.
3. In a second terminal, apply migrations and seed demo infrastructure:
   `docker compose exec backend python manage.py migrate`
   `docker compose exec backend python manage.py seed_smart_campus`
4. Create an administrator without placing credentials in source control:
   `docker compose exec backend python manage.py createsuperuser`
5. Run the simulator from `iot-simulator` after installing its requirements:
   `python simulator.py`

Endpoints: Angular application `http://localhost:4200/`; API docs `http://localhost:4200/api/docs/`; Django admin `http://localhost:4200/admin/`; Grafana `http://localhost:3000/`; MQTT `localhost:1883`; PostgreSQL `localhost:5432`. Django is internal to the Compose network and is not published on port 8000.

## Frontend development

The dev server proxies `/api`, `/admin`, and `/static` to Django on port 8000, so browser requests stay same-origin.

```bash
cd backend
../.venv/Scripts/python.exe manage.py migrate
../.venv/Scripts/python.exe manage.py createsuperuser
../.venv/Scripts/python.exe manage.py runserver 127.0.0.1:8000

cd frontend
npm ci
npm start          # http://localhost:4200
```

Production build: `npm run build` outputs to `frontend/dist/frontend/browser`. The container image in `frontend/Dockerfile` builds with Node 22 and serves the result through Nginx using `frontend/nginx.conf`.

## API and permissions

The API uses Django session cookies (`HttpOnly`) and CSRF tokens. `GET /api/auth/csrf/` primes the cookie and returns the token for the SPA; tokens are kept in memory, never in `localStorage`. Login, logout, current-user, dashboard, monitoring, rooms, sensors, measurements, alerts, resources, students, and alert-rule endpoints live under `/api/`.

All authenticated users can read campus data. Staff can write rooms, sensors, resources, and alert rules, acknowledge alerts, and deactivate sensors. Student records are superuser-only. Sensor deletion is intentionally unsupported; deactivation preserves telemetry and alert history. Protected deletes return `409 Conflict`.

Interactive schema: `/api/schema/swagger-ui/`; raw schema: `/api/schema/`. The former Django template UI has been removed; Angular is the single interface for all campus workflows.

## Alert behaviour

Temperature readings strictly above 28 °C and humidity readings strictly above 70% create alerts. Occupancy alerts are created only when a value is strictly greater than its room capacity. Repeated abnormal readings update one active alert; a normal reading resolves it; a later abnormal reading opens a new historical episode. Acknowledged alerts remain active until recovery.

## Testing

```bash
# Backend
cd backend
../.venv/Scripts/python.exe manage.py check
../.venv/Scripts/python.exe manage.py makemigrations --check --dry-run
../.venv/Scripts/python.exe manage.py test

# Frontend
cd frontend
npm run build
npm test -- --watch=false
```

The backend suite covers authentication, CSRF, permissions, filtering, pagination, validation, and protected deletes. UI workflows were exercised end-to-end against a live Django server: login/logout, dashboard, rooms CRUD, sensors CRUD/deactivation, measurements filters, alert acknowledgement, resources CRUD, students CRUD, alert-rule CRUD, monitoring, and role-based route protection.

## Deployment notes

For a public deployment, set `DJANGO_DEBUG=false`, use a random `DJANGO_SECRET_KEY`, restrict `DJANGO_ALLOWED_HOSTS`, terminate TLS at a reverse proxy, and replace Django's development server with a production WSGI/ASGI server. The Nginx container already forwards `X-Forwarded-Proto` and preserves the original host. Serve Django static files with `collectstatic` and a production static-file strategy (for example WhiteNoise or a shared volume) when debug is disabled. Never delete `postgres_data`, `grafana_data`, or `mosquitto_data` during normal operation.

Grafana provisions a PostgreSQL datasource and the version-controlled **Smart Campus Monitoring** dashboard. Embedding is enabled with anonymous Viewer access on a localhost-bound port; no Grafana credentials are exposed to Django or the browser.

## Demonstration checklist

Capture genuine screenshots of the login screen, authenticated overview with live measurements, an active and an acknowledged alert, room and sensor management, the student directory as a superuser, Django Admin as an authorised administrator, and the Grafana dashboard. Confirm the simulator is publishing before the demonstration and use `docker compose ps` to show the running services.

## Limitations

The simulator is intentionally run as a developer process rather than a Compose service. Django now serves only the API, Django Admin, and static assets; the legacy server-rendered templates and views have been removed, so port 8000 is no longer published by Compose. Use the Angular application at `http://localhost:4200/` for all user workflows.
