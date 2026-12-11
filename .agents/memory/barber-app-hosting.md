---
name: Barber app hosting setup
description: How the zero-dependency Barber SHOP Piła app is wired into the workspace routing and secrets
---
The Barber SHOP Piła app (plain Node 22 + node:sqlite, no npm deps) is served through the repurposed `api-server` artifact service at path "/" on port 3000; the original Express API template is no longer routed.
**Why:** the shared proxy only routes paths owned by artifact services, and the barber app uses root-absolute URLs (/api/..., /sw.js), so it must own "/" and the template's "/api" path would have shadowed it.
**How to apply:** restart via the `artifacts/api-server: API Server` workflow; don't add a separate workflow on port 3000.

Secrets (ADMIN_PASSWORD, SESSION_SECRET) were not injected into the dev workflow env, so the dev command wraps the server in `replit secrets exec --keys ...`.
**Why:** without it the server exits with "Ustaw ADMIN_PASSWORD".
The app requires ADMIN_PASSWORD >= 10 chars and SESSION_SECRET >= 40 chars.
