# Potolo

Privacy-first, cookieless web analytics. EU-hosted. You see the numbers, not the
people.

## Architecture

Three pieces on one VPS (managed by Ploi: nginx + Let's Encrypt, daemons, cron):

```
web/            SvelteKit 2 + Svelte 5 + Tailwind v4 — dashboard, JSON API,
                auth, billing, scheduled jobs. (Node adapter, supervised daemon.)
ingest/         Go service — public event endpoint. Computes the daily-rotating
                visitor hash, buffers in memory, writes to Postgres in batches.
deploy/         nginx config + env templates + Ploi/cron notes.
```

Storage is **Postgres only** (app data + raw events + rollups). No ClickHouse,
no Redis. Schema is **Drizzle (TypeScript)** in `web/src/lib/server/db/schema.ts`;
generated SQL migrations live in `web/drizzle/`. The Go ingest writes the same
tables via COPY but does not own the schema.

## Privacy model

- Visitor identity = `hash(daily_salt + ip + user-agent + site)`. The salt rotates
  every 24h and is destroyed, so visitors can't be linked across days or reversed
  to a person. No cookies, no consent banner, no PII at rest.
- DNT / GPC honored by default.
- Raw events kept ~12 months; daily rollups kept indefinitely (no PII).

## Develop

```bash
# web (dashboard / API)
cd web
cp .env.example .env            # set DATABASE_URL
npm install
npm run db:generate             # TS schema → SQL migration in ./drizzle
npm run db:migrate              # apply to your Postgres
npm run dev

# ingest (event hot path)
cd ingest
DATABASE_URL=postgres://jimmyverburgt@localhost:5432/potolo go run .
```

The web app + drizzle-kit read `web/.env`. The Go ingest reads env vars (locally:
export `DATABASE_URL`; on the server: set via Ploi — see `deploy/.env.example`).
Ingest also needs a MaxMind GeoLite2 file before production.

## Brand

Accent: clay `#D97757`. Type: Space Grotesk (sans) + Space Mono (numbers/IDs).
Drop the WOFF2 files into `web/static/fonts/` (see the README there).
