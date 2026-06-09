# Deploy (Ploi, single Hetzner VPS)

No Docker. Ploi is the ops layer: nginx + Let's Encrypt, supervised daemons, cron,
Postgres, git deploy. Ploi installs Node for you; **Go is not part of Ploi's
stack — install it once yourself** (`apt install golang-go` or the official
tarball) so the deploy script can build the ingest binary.

## Sites (Ploi → Sites)

- **`potolo.app`** — connected to this git repo (Ploi → Repository). All code,
  both daemons, and all crons run out of this site's directory.
- **`events.potolo.app`** — *no repository*. It exists only so Ploi manages a
  vhost + Let's Encrypt cert for the ingest hostname; edit its nginx config to
  proxy to `127.0.0.1:8081` (see `nginx.conf.example`).

## Deploy script (Ploi → potolo.app → Deploy script)

Replace Ploi's default (Laravel-flavoured) script with:

```bash
cd {SITE_DIRECTORY}/web
npm ci
npm run build
cd {SITE_DIRECTORY}/ingest
CGO_ENABLED=0 go build -o potolo-ingest .
```

Then restart **both daemons** (Ploi UI, or a Ploi API call appended to the
script) — `node` serves the old build until restarted, and the Go binary is
only re-read on restart. SIGTERM is safe: the ingest flushes its buffer.

## Environment — one file: `web/.env`

There is a single production env file, **`web/.env`** (gitignored; contents per
`.env.example` here). Everything reads it:

- **web daemon** — `npm run start` runs `node -r dotenv/config build`, which
  loads `web/.env`. (Plain `node build` does *not* read `.env` files, and Ploi
  does not inject site env into daemons — don't use it.)
- **cron scripts + drizzle-kit** — run with `cwd web/`, load it via
  `import "dotenv/config"`.
- **ingest daemon** — Go reads plain `os.Getenv`, so the daemon command
  sources the same file (see below).

## Daemons (Ploi → Daemons)

| Process | Directory | Command |
|---|---|---|
| web | `{SITE_DIRECTORY}/web` | `npm run start` — listens on `:3000` |
| ingest | `{SITE_DIRECTORY}/ingest` | `/bin/bash -c 'set -a; . ../web/.env; set +a; exec ./potolo-ingest'` — listens on `:8081` |

Run both as the `ploi` user. nginx proxies `potolo.app`→3000 and
`events.potolo.app`→8081 (see `nginx.conf.example`).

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

1. Ploi: create site `potolo.app` (linked to the repo) + `events.potolo.app`
   (vhost only), install Postgres + Go, create DB/user, enable SSL on both.
2. Create `web/.env` from `deploy/.env.example` — everything below reads it.
3. `cd web && npm ci && npm run db:migrate` (applies the Drizzle migrations in `web/drizzle/`)
4. `web/`: `npm run build`; add the `npm run start` daemon.
5. `ingest/`: `CGO_ENABLED=0 go build -o potolo-ingest .`; add the daemon
   (bash-wrapped command above so it sources `web/.env`).
6. Add the cron jobs above; set the deploy script so future pushes rebuild both.

(Fonts are committed in `web/static/fonts/` — nothing to copy.)
