---
name: Barber app hosting setup
description: Where the Barber SHOP Piła app runs
---
The Run button in Replit starts `barber-lojalnosc/src/server.js` on port 3000 (see `.replit`).
Replit is used for development and testing. Production runs on the owner's server with
`barber-lojalnosc/docker-compose.yml`, because SQLite data is not kept reliably on Replit Autoscale.

The app reads ADMIN_PASSWORD (min. 10 characters) and SESSION_SECRET (min. 40 characters)
from the environment (Replit Secrets). The server stops with "Ustaw ADMIN_PASSWORD" when they are missing.

More context: PROJECT_CONTEXT.md and TASKS.md in the repository root.
