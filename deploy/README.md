# Deploy (Ploi, single Hetzner VPS)

No Docker. Ploi is the ops layer: nginx + Let's Encrypt, supervised daemons, cron,
Postgres, git deploy.

## Daemons (Ploi → Daemons)

| Process | Command | Notes |
|---|---|---|
| web | `node build` (in `web/`, after `npm ci && npm run build`) | listens on `:3000` |
| ingest | `./potolo-ingest` (in `ingest/`, after `go build`) | listens on `:8081`; graceful SIGTERM flushes the buffer |

Both load env from `.env` (see `.env.example`). nginx proxies `potolo.app`→3000
and `events.potolo.app`→8081 (see `nginx.conf.example`).

## Cron (Ploi → Cron Jobs)

**Rollup** — fold raw events into the permanent rollups (run hourly):
`cd web && npm run rollup` — runs `web/scripts/rollup.ts`, which upserts
`stats_daily` + `stats_daily_dim` over a 2-day window (idempotent).

**Retention prune** — drop raw beyond the 12-month window (run daily):
```sql
DELETE FROM events_raw WHERE ts < now() - interval '12 months';
```

**Release unverified domains** — `cd web && npm run reap` (daily). Deletes sites
added >7 days ago that never received an event (anti-squatting); never touches
sites that have data.

**GeoIP update** — `geoipupdate` (weekly) to refresh the MaxMind GeoLite2 file.

**Usage metering** — `cd web && npm run meter` (daily, after the rollup). Reports
each account's events to Polar's meter via `web/scripts/meter.ts`; idempotent via
`accounts.usage_reported_date`. No-ops if `POLAR_ACCESS_TOKEN` is unset.

**Backups** — daily `pg_dump` → Scaleway Object Storage (EU). Ploi has built-in
DB backups; point them at a Scaleway S3 bucket. Retain ~14–30 days.

## Billing (Polar) setup

1. Create a Polar org (sandbox first); create a **Product**: base €5/mo (and €50/yr)
   plus a **metered price** bound to a **Meter** (filter `name = pageview`,
   aggregate = sum of `metadata.units`).
2. Set env: `POLAR_ACCESS_TOKEN`, `POLAR_WEBHOOK_SECRET`, `POLAR_MODE`,
   `POLAR_PRODUCT_ID`.
3. Add a webhook in Polar → `https://potolo.app/api/polar/webhook`.
4. The account id is Polar's external customer id; subscription state syncs via the
   webhook into `accounts.subscription_status`.

## First deploy

1. Ploi: create site `potolo.app` + `events.potolo.app`, install Postgres, create DB/user.
2. `cd web && npm ci && npm run db:migrate` (applies the Drizzle migrations in `web/drizzle/`)
3. `web/`: `npm ci && npm run build`; add the `node build` daemon.
4. `ingest/`: `CGO_ENABLED=0 go build -o potolo-ingest .`; add the daemon.
5. Set env, enable SSL (Ploi/Let's Encrypt), add the cron jobs above.
6. Drop the font WOFF2s into `web/static/fonts/` (see that README).
