---
name: Barber app hosting setup
description: Where the Barber SHOP Piła app runs (Replit = dev/test only, production = own Docker server)
---
Since 2026-12-11 the Replit monorepo template (artifacts/, lib/, scripts/, pnpm workspace) is removed.
`.replit` runs `barber-lojalnosc/src/server.js` directly with the Run button (port 3000).
Replit is a development/test environment only. Production runs on the owner's own server via
`barber-lojalnosc/docker-compose.yml`. Do not configure a Replit deployment as production.
**Why:** owner's decision; SQLite data is not reliably persisted on Replit Autoscale.

Secrets (ADMIN_PASSWORD >= 10 chars, SESSION_SECRET >= 40 chars) come from Replit Secrets.
If the server exits with "Ustaw ADMIN_PASSWORD", the secrets are missing from the environment.
See AGENTS.md, PROJECT_CONTEXT.md and TASKS.md in the repository root.
