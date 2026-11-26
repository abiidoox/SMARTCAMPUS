# Smart Campus frontend

Angular 22 standalone application for the Smart Campus platform, styled with Tailwind CSS v4.

## Development

Start Django on `127.0.0.1:8000`, then:

```bash
npm ci
npm start
```

Open `http://localhost:4200/`. `proxy.conf.json` forwards `/api`, `/admin`, and `/static` to Django so session cookies and CSRF remain same-origin.

## Build and test

```bash
npm run build
npm test -- --watch=false
```

The production build is written to `dist/frontend/browser` and served by Nginx in Docker. The image is defined in `Dockerfile`; Nginx configuration is in `nginx.conf`.

## Structure

- `src/app/core` — typed models, API client, session/CSRF handling, guards, interceptors, list state, utilities.
- `src/app/shared/ui` — reusable design-system components (buttons, fields, tables, dialogs, feedback states).
- `src/app/layout` — authenticated shell, sidebar, topbar, notification and user menus.
- `src/app/features` — lazy-loaded pages and CRUD dialogs.
- `src/styles.css` — Tailwind theme tokens and shared component classes.

CSRF tokens are held in memory only. Authentication uses Django's `HttpOnly` session cookie; no credentials or tokens are stored in `localStorage`.
