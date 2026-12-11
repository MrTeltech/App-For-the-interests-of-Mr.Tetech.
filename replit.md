# Barber SHOP Piła

Loyalty-card PWA for a barber shop: clients collect stamps (9 paid visits, 10th haircut free), barbers stamp visits by PIN at `/barber`, owner manages settings at `/admin`.

The app lives in `barber-lojalnosc/` (Node.js 22, built-in `node:sqlite`, no npm dependencies; DB file `barber-lojalnosc/data/barber.db`). It is served at `/` by the `artifacts/barber-shop: web` workflow (the React scaffold files in `artifacts/barber-shop/src` are unused; dev and production both run `barber-lojalnosc/src/server.js`). Publishing target: Autoscale (user's choice). Data lives in a SQLite file, so it may be lost when instances restart or on republish. Tests: `cd barber-lojalnosc && SMS_PROVIDER=console node --test test/*.test.js`. With `SMS_PROVIDER=console` the login endpoint returns `demoCode` and the client shows it in a toast. Default barber: Jhon / PIN 1234.

## Run & Operate

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

_Populate as you build — short repo map plus pointers to the source-of-truth file for DB schema, API contracts, theme files, etc._

## Architecture decisions

_Populate as you build — non-obvious choices a reader couldn't infer from the code (3-5 bullets)._

## Product

_Describe the high-level user-facing capabilities of this app once they exist._

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
