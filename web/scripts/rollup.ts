// Fold recent raw events into the permanent rollups. Idempotent (re-aggregates a
// 2-day window so late events and re-runs are safe). Run hourly via cron, or:
//   npm run rollup
import "dotenv/config";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL not set (see web/.env)");
const sql = postgres(url);

// Top-line per Site per (UTC) day, incl. sessionization (within-day per visitor):
// a "visit" = a visitor's day; bounces = single-pageview visits; total_duration =
// Σ(last − first pageview) seconds (bounces contribute 0).
const daily = await sql`
	INSERT INTO stats_daily (site_id, day, pageviews, visitors, bounces, total_duration)
	SELECT site_id, day,
	       sum(pv)::bigint AS pageviews,
	       count(*)::bigint AS visitors,
	       count(*) FILTER (WHERE pv = 1)::bigint AS bounces,
	       sum(dur)::bigint AS total_duration
	FROM (
		SELECT site_id, (ts AT TIME ZONE 'UTC')::date AS day, visitor_hash,
		       count(*) AS pv,
		       EXTRACT(EPOCH FROM (max(ts) - min(ts)))::int AS dur
		FROM events_raw
		WHERE ts >= now() - interval '2 days' AND event_type = 'pageview'
		GROUP BY site_id, (ts AT TIME ZONE 'UTC')::date, visitor_hash
	) v
	GROUP BY site_id, day
	ON CONFLICT (site_id, day)
	DO UPDATE SET pageviews = EXCLUDED.pageviews, visitors = EXCLUDED.visitors,
	              bounces = EXCLUDED.bounces, total_duration = EXCLUDED.total_duration
`;
console.log(`stats_daily upserted: ${daily.count}`);

// Per-dimension breakdowns (fixed, trusted column list).
const dimensions = [
	"pathname",
	"referrer_host",
	"country",
	"browser",
	"os",
	"device",
	"utm_source"
];
for (const dim of dimensions) {
	const res = await sql.unsafe(`
		INSERT INTO stats_daily_dim (site_id, day, dimension, value, pageviews, visitors)
		SELECT site_id, (ts AT TIME ZONE 'UTC')::date, '${dim}', ${dim},
		       count(*), count(DISTINCT visitor_hash)
		FROM events_raw
		WHERE ts >= now() - interval '2 days' AND event_type = 'pageview' AND ${dim} <> ''
		GROUP BY site_id, (ts AT TIME ZONE 'UTC')::date, ${dim}
		ON CONFLICT (site_id, day, dimension, value)
		DO UPDATE SET pageviews = EXCLUDED.pageviews, visitors = EXCLUDED.visitors
	`);
	console.log(`stats_daily_dim[${dim}] upserted: ${res.count}`);
}

// Entry / exit pages: the first / last pageview per visitor per (UTC) day — a
// within-day proxy for session entry/exit (visitor_hash rotates daily, ADR-0001).
// Stored as ordinary dimensions; pageviews == visitors == number of such sessions.
for (const [dim, order] of [
	["entry_page", "ASC"],
	["exit_page", "DESC"]
] as const) {
	const res = await sql.unsafe(`
		INSERT INTO stats_daily_dim (site_id, day, dimension, value, pageviews, visitors)
		SELECT site_id, day, '${dim}', pathname, count(*), count(*)
		FROM (
			SELECT DISTINCT ON (site_id, (ts AT TIME ZONE 'UTC')::date, visitor_hash)
			       site_id, (ts AT TIME ZONE 'UTC')::date AS day, pathname
			FROM events_raw
			WHERE ts >= now() - interval '2 days' AND event_type = 'pageview' AND pathname <> ''
			ORDER BY site_id, (ts AT TIME ZONE 'UTC')::date, visitor_hash, ts ${order}
		) s
		GROUP BY site_id, day, pathname
		ON CONFLICT (site_id, day, dimension, value)
		DO UPDATE SET pageviews = EXCLUDED.pageviews, visitors = EXCLUDED.visitors
	`);
	console.log(`stats_daily_dim[${dim}] upserted: ${res.count}`);
}

await sql.end();
