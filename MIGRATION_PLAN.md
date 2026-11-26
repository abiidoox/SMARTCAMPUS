# Smart Campus — Angular + Tailwind Migration Plan

> Status: migration complete. The legacy server-rendered Django UI has been removed; Django now serves the API, Django Admin, and static assets only. The Angular application at `http://localhost:4200/` is the sole user interface.

## 1. Audit of the existing platform

### Runtime architecture

`IoT simulator → Mosquitto → collector → PostgreSQL → Django / Grafana`

- Django 5.2 serves server-rendered pages and Django Admin.
- PostgreSQL is the production database (Compose volume); SQLite is the local fallback.
- The MQTT collector writes `Measurement` rows and evaluates `AlertRule`s through `campus.services.evaluate_alerts`.
- Grafana is embedded in the Django monitoring page and reads the same PostgreSQL tables.

### Django apps and files

| Area | Files | Responsibility |
| --- | --- | --- |
| Project config | `backend/config/settings.py`, `urls.py`, `wsgi.py`, `asgi.py` | Settings, routing, WSGI/ASGI |
| Campus domain | `backend/campus/models.py`, `services.py`, `admin.py` | Rooms, students, resources, sensors, measurements, alert rules, alerts; alert lifecycle |
| Web UI | `backend/campus/views.py`, `auth_views.py`, `forms.py` | Server-rendered pages, CRUD, login/logout |
| Templates/static | `backend/campus/templates/campus/*`, `backend/static/campus/*` | Existing UI |
| Data ingestion | `iot-collector/collector.py` | MQTT ingestion, idempotency, alert evaluation |
| Operations | `compose.yaml`, `grafana/*`, `mosquitto/*` | Infrastructure |

### Existing pages and workflows

| Page | Access | Read | Write |
| --- | --- | --- | --- |
| `/` Overview | Authenticated | Counts, recent alerts, recent measurements | — |
| `/rooms/` | Authenticated | List/search/paginate | Staff: create, edit, delete (protected if sensors exist) |
| `/sensors/` | Authenticated | List/paginate | Staff: create, edit, deactivate (history preserved) |
| `/measurements/` | Authenticated | List/paginate | — |
| `/alerts/` | Authenticated | List/paginate | Staff: acknowledge open alert |
| `/resources/` | Authenticated | List/paginate | Staff: create, edit, delete |
| `/students/` | Superuser only | List/paginate | Superuser: create, edit, delete |
| `/monitoring/` | Authenticated | Embedded Grafana dashboard | — |
| `/accounts/login/` | Anonymous | Session login | — |
| `/accounts/logout/` | Authenticated | POST-only logout | — |
| `/admin/` | Staff | Django Admin | Django Admin |

### Business rules that must be preserved

- Alert rules are evaluated by the collector, not by the web UI.
- One active alert per `(sensor, rule)`; normal readings resolve it; later abnormal readings open a new episode.
- Temperature/humidity thresholds and room-capacity conditions use strict comparisons.
- Sensor deactivation never deletes measurements.
- Rooms with sensors cannot be deleted (`PROTECT`).
- Students are visible and manageable only by superusers.
- Staff manage rooms, sensors, resources, and alert acknowledgement.
- Login is session-based; logout is POST-only.
- Grafana URL comes from server configuration, never hard-coded in the frontend.

### Data state

The operational data is in the Compose PostgreSQL volume and was not altered. A local SQLite database is used for development, is migrated and seeded with demo rooms, sensors, and alert rules, and is excluded from version control. Existing migrations and model definitions were not changed.

## 2. Target architecture

### Backend (preserved)

- Keep Django models, migrations, business logic, admin, collector, and Grafana integration.
- Add Django REST Framework, `django-filter`, `django-cors-headers`, and `drf-spectacular`.
- Add a versioned, documented `/api/` surface under `campus/api/`.
- Keep session authentication and CSRF protection. The session cookie remains `HttpOnly`.
- Provide a CSRF bootstrap endpoint so the SPA can send `X-CSRFToken` without reading the `HttpOnly` cookie.
- Return a consistent error envelope: `{ "error": { "code", "message", "details" } }`.
- Add pagination, search, ordering, and filters to list endpoints.
- Preserve permission boundaries: authenticated read, staff write, superuser students.

### Frontend (new)

- Angular 22 standalone application in `frontend/`.
- Tailwind CSS v4 with CSS-first design tokens (no v3 config file).
- Typed models, typed reactive forms, RxJS services, HTTP interceptors, route guards.
- Signals for local UI state; no global store is needed for this domain.
- Lazy-loaded feature routes.
- Shared component library for buttons, inputs, selects, textareas, toggles, tables, pagination, badges, stats, modals, toasts, skeletons, and empty/error states.
- Responsive app shell: collapsible desktop sidebar, mobile drawer, contextual header, breadcrumbs, notifications, user menu.
- Full redesign of every existing page, plus a staff-only alert-rules settings screen and account settings.
- Real API data only; no mocks or fabricated endpoints.

### Delivery / deployment

- Development: `ng serve` proxies `/api`, `/admin`, and `/static` to Django on port 8000.
- Production: multi-stage Angular build served by nginx, proxying `/api`, `/admin`, `/static`, and `/accounts` to Django.
- Compose gains a `frontend` service; Django remains the API and admin backend.

## 3. Phases

1. **Audit** — complete (this document).
2. **API architecture** — complete. DRF, django-filter, CORS, spectacular, custom session auth, error envelope, schema/docs.
3. **Backend endpoints** — complete. Auth/session, dashboard, rooms, sensors, measurements, alerts, resources, students, alert rules, monitoring config.
4. **API verification** — complete. 22 Django tests pass; schema validates; `makemigrations --check` clean.
5. **Frontend foundation** — complete. Angular 22, Tailwind v4, typed services, interceptors, guards, signals, lazy routes.
6. **Design system** — complete. Shared buttons, fields, tables, pagination, badges, stats, modals, toasts, skeletons, empty/error states.
7. **Application shell** — complete. Sidebar, topbar, mobile drawer, breadcrumbs, notifications, user menu, skip link.
8. **Page migration** — complete. Login, dashboard, rooms, sensors, measurements, alerts, resources, students, monitoring, settings, not found.
9. **Verification** — complete. Production build, 13 unit tests, 25 end-to-end UI workflow checks, responsive and axe WCAG checks at mobile and desktop.
10. **Operations** — complete. Nginx/Docker frontend service, SPA fallback, API/admin/static proxying, README and environment documentation.

## 4. API contract summary

| Method | Endpoint | Permission |
| --- | --- | --- |
| GET | `/api/auth/csrf/` | Public |
| POST | `/api/auth/login/` | Public + CSRF |
| POST | `/api/auth/logout/` | Authenticated + CSRF |
| GET | `/api/auth/me/` | Authenticated |
| GET | `/api/dashboard/` | Authenticated |
| GET/POST | `/api/rooms/` | Read: authenticated; write: staff |
| GET/PATCH/DELETE | `/api/rooms/{id}/` | Read: authenticated; write: staff |
| GET/POST | `/api/sensors/` | Read: authenticated; write: staff |
| GET/PATCH | `/api/sensors/{id}/` | Read: authenticated; write: staff (DELETE intentionally unsupported) |
| POST | `/api/sensors/{id}/deactivate/` | Staff |
| GET | `/api/measurements/` | Authenticated |
| GET | `/api/alerts/` | Authenticated |
| POST | `/api/alerts/{id}/acknowledge/` | Staff |
| GET/POST | `/api/resources/` | Read: authenticated; write: staff |
| GET/PATCH/DELETE | `/api/resources/{id}/` | Read: authenticated; write: staff |
| GET/POST | `/api/students/` | Superuser |
| GET/PATCH/DELETE | `/api/students/{id}/` | Superuser |
| GET/POST | `/api/alert-rules/` | Read: authenticated; write: staff |
| GET/PATCH/DELETE | `/api/alert-rules/{id}/` | Read: authenticated; write: staff |
| GET | `/api/monitoring/` | Authenticated |
| GET | `/api/schema/`, `/api/docs/` | Public documentation |

## 5. Non-negotiable constraints

- Do not modify existing migrations or delete existing data.
- Do not move business logic into Angular.
- Do not store session credentials or tokens in `localStorage`.
- Do not bypass Django permissions or CSRF.
- Do not replace live API data with mock data.
- Do not expose Grafana credentials or server secrets to the browser.
