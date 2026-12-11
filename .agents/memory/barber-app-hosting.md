---
name: Barber app hosting setup
description: How the zero-dependency Barber SHOP Piła app is wired into the workspace routing, secrets and publishing
---
The Barber SHOP Piła app (plain Node 22 + node:sqlite, no npm deps) is served through the web artifact `artifacts/barber-shop` at path "/"; its dev and production run commands start barber-lojalnosc/src/server.js directly. The React scaffold files in that artifact are unused.
**Why:** an api-kind artifact made the project "not deployable"; only web-kind artifacts can be published. The app uses root-absolute URLs (/api/..., /sw.js), so it must own "/".
**How to apply:** restart via the `artifacts/barber-shop: web` workflow; don't add a separate workflow or recreate an api artifact.

Secrets (ADMIN_PASSWORD, SESSION_SECRET) are not injected into the dev workflow env, so the dev command wraps the server in `replit secrets exec --keys ...`.
**Why:** without it the server exits with "Ustaw ADMIN_PASSWORD".
The app requires ADMIN_PASSWORD >= 10 chars and SESSION_SECRET >= 40 chars.

Deployment target is Reserved VM because data is a SQLite file; the published filesystem is not guaranteed to persist across republishes. Migrating to Postgres needs the user's consent.
