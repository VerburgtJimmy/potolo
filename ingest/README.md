# potolo-ingest

The public event hot path (Go). Hit on every pageview across all Sites.

## Flow

`POST /api/event` → honor DNT/GPC → parse payload → bot filter → resolve Site by
domain (cached) → compute `VisitorHash(dailySalt, ip, ua, domain)` → enrich
(country via MaxMind, device via UA — both discard the source) → push to the
in-memory `Buffer` → `202 Accepted`. The buffer flushes to Postgres in batches via
`COPY` every 250ms or 1000 events, and on graceful shutdown.

Privacy: IP + raw UA are used transiently and never stored (ADR-0001 / 0005).
Visitor hashes rotate daily and can't be linked across days.

## Run

```bash
go mod tidy
DATABASE_URL=postgres://... TRUST_PROXY=true INGEST_ADDR=:8081 go run .
```

Build a static binary for the VPS (run as a Ploi daemon):

```bash
CGO_ENABLED=0 go build -o potolo-ingest .
```

## TODO before production

- Wire MaxMind GeoLite2 (`lookupCountry`) and a UA parser (`parseUA`) in `enrich.go`.
- Real bot list in `isBot`.
- Keep previous-day salt briefly to avoid the rotation-boundary under-count (`salt.go`).
- **Minify `script.js` for prod and serve it cached/at the edge** (CDN, or as a
  static file each site hosts) — it's currently served unminified from this
  service. To discuss: hosting strategy for fast global delivery.
- Rate limiting / payload sanity caps.
