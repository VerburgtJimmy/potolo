import { db, schema, sqlClient } from "$lib/server/db";
import { and, asc, desc, eq } from "drizzle-orm";
import { RANGE_INTERVALS, computeFunnelCounts } from "$lib/server/funnel";
import type { PageServerLoad } from "./$types";

type Recent = { ts: Date; pathname: string; referrerHost: string; country: string; device: string };
type Breakdown = { title: string; items: { label: string; value: number }[] };

// Header metrics are derived from per-bucket "components" (raw counts) so every metric —
// including the derived ones — can be charted, aggregated, and compared to the previous
// period. visits == a visitor's day (sessionization); dur is seconds; bounce is a %.
const METRIC_KEYS = ["pageviews", "visitors", "perVisitor", "duration", "bounce"] as const;
type MetricKey = (typeof METRIC_KEYS)[number];
type Comp = { pv: number; vis: number; visits: number; bounces: number; dur: number };
const ZERO: Comp = { pv: 0, vis: 0, visits: 0, bounces: 0, dur: 0 };
function metricVal(c: Comp, k: MetricKey): number {
	if (k === "pageviews") return c.pv;
	if (k === "visitors") return c.vis;
	if (k === "perVisitor") return c.vis ? c.pv / c.vis : 0;
	if (k === "duration") return c.visits ? c.dur / c.visits : 0;
	return c.visits ? (c.bounces / c.visits) * 100 : 0; // bounce (%)
}

const RANGES = {
	"24h": { unit: "hour" as const, count: 24, label: "last 24h" },
	"7d": { unit: "day" as const, count: 7, label: "last 7 days" },
	"30d": { unit: "day" as const, count: 30, label: "last 30 days" },
	"90d": { unit: "day" as const, count: 90, label: "last 90 days" }
};
type RangeKey = keyof typeof RANGES;

const DIMS = [
	{ key: "pathname", title: "Top pages" },
	{ key: "entry_page", title: "Entry pages", seq: "first" },
	{ key: "exit_page", title: "Exit pages", seq: "last" },
	{ key: "referrer_host", title: "Top referrers" },
	{ key: "utm_source", title: "Links" },
	{ key: "country", title: "Countries" },
	{ key: "browser", title: "Browsers" },
	{ key: "os", title: "Operating systems" },
	{ key: "device", title: "Devices" }
] as const;

const pad = (n: number) => String(n).padStart(2, "0");

function buildBuckets(range: RangeKey): { key: string; label: string }[] {
	const { unit, count } = RANGES[range];
	const out: { key: string; label: string }[] = [];
	const now = new Date();
	if (unit === "hour") {
		now.setUTCMinutes(0, 0, 0);
		for (let i = count - 1; i >= 0; i--) {
			const d = new Date(now);
			d.setUTCHours(d.getUTCHours() - i);
			out.push({
				key: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}`,
				label: `${pad(d.getUTCHours())}:00`
			});
		}
	} else {
		now.setUTCHours(0, 0, 0, 0);
		for (let i = count - 1; i >= 0; i--) {
			const d = new Date(now);
			d.setUTCDate(d.getUTCDate() - i);
			out.push({
				key: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
				label: d.toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" })
			});
		}
	}
	return out;
}

export const load: PageServerLoad = async ({ url, parent }) => {
	const { site } = await parent(); // resolved + account-scoped by the [domain] layout

	const rangeParam = url.searchParams.get("range") ?? "7d";
	const range: RangeKey = rangeParam in RANGES ? (rangeParam as RangeKey) : "7d";
	const cfg = RANGES[range];

	const buckets = buildBuckets(range);
	const compByKey = new Map<string, Comp>();
	let curAgg: Comp = { ...ZERO };
	let prevAgg: Comp = { ...ZERO };

	if (cfg.unit === "hour") {
		// pageviews + unique visitors per event-hour
		const pvRows = (await sqlClient`
			SELECT to_char(date_trunc('hour', ts AT TIME ZONE 'UTC'), 'YYYY-MM-DD"T"HH24') AS bucket,
			       count(*)::int AS pv, count(DISTINCT visitor_hash)::int AS vis
			FROM events_raw
			WHERE site_id = ${site.id} AND event_type = 'pageview' AND ts >= now() - interval '24 hours'
			GROUP BY 1`) as unknown as { bucket: string; pv: number; vis: number }[];
		for (const r of pvRows) {
			const c = compByKey.get(r.bucket) ?? { ...ZERO };
			c.pv = r.pv;
			c.vis = r.vis;
			compByKey.set(r.bucket, c);
		}
		// visits / bounces / duration per visit-entry hour
		const vsRows = (await sqlClient`
			WITH visits AS (
				SELECT visitor_hash, min(ts) AS entry, count(*) AS pv, EXTRACT(EPOCH FROM (max(ts) - min(ts)))::int AS dur
				FROM events_raw
				WHERE site_id = ${site.id} AND event_type = 'pageview' AND ts >= now() - interval '24 hours'
				GROUP BY visitor_hash
			)
			SELECT to_char(date_trunc('hour', entry AT TIME ZONE 'UTC'), 'YYYY-MM-DD"T"HH24') AS bucket,
			       count(*)::int AS visits, count(*) FILTER (WHERE pv = 1)::int AS bounces, COALESCE(sum(dur), 0)::int AS dur
			FROM visits GROUP BY 1`) as unknown as { bucket: string; visits: number; bounces: number; dur: number }[];
		for (const r of vsRows) {
			const c = compByKey.get(r.bucket) ?? { ...ZERO };
			c.visits = r.visits;
			c.bounces = r.bounces;
			c.dur = r.dur;
			compByKey.set(r.bucket, c);
		}
		// current + previous 24h aggregates (for the headline value + delta)
		const agg = async (lower: string, upper: string | null): Promise<Comp> => {
			const [a] = (await sqlClient`
				WITH e AS (
					SELECT visitor_hash, ts FROM events_raw
					WHERE site_id = ${site.id} AND event_type = 'pageview' AND ts >= now() - ${lower}::interval
					${upper ? sqlClient`AND ts < now() - ${upper}::interval` : sqlClient``}
				), visits AS (
					SELECT visitor_hash, count(*) AS pv, EXTRACT(EPOCH FROM (max(ts) - min(ts)))::int AS dur FROM e GROUP BY visitor_hash
				)
				SELECT (SELECT count(*) FROM e)::int AS pv,
				       (SELECT count(DISTINCT visitor_hash) FROM e)::int AS vis,
				       count(*)::int AS visits, count(*) FILTER (WHERE pv = 1)::int AS bounces, COALESCE(sum(dur), 0)::int AS dur
				FROM visits`) as unknown as Comp[];
			return a ?? { ...ZERO };
		};
		curAgg = await agg("24 hours", null);
		prevAgg = await agg("48 hours", "24 hours");
	} else {
		// day-range: current N days + previous N days from the rollup
		const rows = (await sqlClient`
			SELECT to_char(day, 'YYYY-MM-DD') AS bucket, pageviews::int AS pv, visitors::int AS vis,
			       bounces::int AS bounces, total_duration::int AS dur,
			       (day < ((now() AT TIME ZONE 'UTC')::date - ${cfg.count - 1}::int)) AS is_prev
			FROM stats_daily
			WHERE site_id = ${site.id} AND day >= ((now() AT TIME ZONE 'UTC')::date - ${2 * cfg.count - 1}::int)`) as unknown as {
			bucket: string;
			pv: number;
			vis: number;
			bounces: number;
			dur: number;
			is_prev: boolean;
		}[];
		for (const r of rows) {
			const c: Comp = { pv: r.pv, vis: r.vis, visits: r.vis, bounces: r.bounces, dur: r.dur };
			const target = r.is_prev ? prevAgg : curAgg;
			target.pv += c.pv;
			target.vis += c.vis;
			target.visits += c.visits;
			target.bounces += c.bounces;
			target.dur += c.dur;
			if (!r.is_prev) compByKey.set(r.bucket, c);
		}
	}

	const labels = buckets.map((b) => b.label);
	const round1 = (x: number) => Math.round(x * 10) / 10;
	const metrics = Object.fromEntries(
		METRIC_KEYS.map((k) => {
			const cur = metricVal(curAgg, k);
			const prev = metricVal(prevAgg, k);
			return [
				k,
				{
					value: cur,
					delta: prev ? round1(((cur - prev) / prev) * 100) : 0,
					series: buckets.map((b) => metricVal(compByKey.get(b.key) ?? ZERO, k))
				}
			];
		})
	) as Record<MetricKey, { value: number; delta: number; series: number[] }>;

	const recent: Recent[] = await db
		.select({
			ts: schema.eventsRaw.ts,
			pathname: schema.eventsRaw.pathname,
			referrerHost: schema.eventsRaw.referrerHost,
			country: schema.eventsRaw.country,
			device: schema.eventsRaw.device
		})
		.from(schema.eventsRaw)
		.where(and(eq(schema.eventsRaw.siteId, site.id), eq(schema.eventsRaw.eventType, "pageview")))
		.orderBy(desc(schema.eventsRaw.ts))
		.limit(10);

	const breakdowns: Breakdown[] = await Promise.all(
		DIMS.map(async (d) => {
			let rows: { label: string; value: number }[];
			if (cfg.unit === "hour" && "seq" in d) {
				// Entry/exit over the last 24h: first/last pageview per visitor, computed live.
				const order = d.seq === "first" ? "ASC" : "DESC";
				rows = (await sqlClient.unsafe(
					`SELECT pathname AS label, count(*)::int AS value
					 FROM (
						SELECT DISTINCT ON (visitor_hash) visitor_hash, pathname
						FROM events_raw
						WHERE site_id = $1 AND event_type = 'pageview' AND ts >= now() - interval '24 hours' AND pathname <> ''
						ORDER BY visitor_hash, ts ${order}
					 ) s
					 GROUP BY pathname ORDER BY value DESC LIMIT 8`,
					[site.id]
				)) as unknown as { label: string; value: number }[];
			} else if (cfg.unit === "hour") {
				rows = (await sqlClient.unsafe(
					`SELECT ${d.key} AS label, count(*)::int AS value
					 FROM events_raw
					 WHERE site_id = $1 AND event_type = 'pageview' AND ts >= now() - interval '24 hours' AND ${d.key} <> ''
					 GROUP BY ${d.key} ORDER BY value DESC LIMIT 8`,
					[site.id]
				)) as unknown as { label: string; value: number }[];
			} else {
				rows = (await sqlClient`
					SELECT value AS label, sum(pageviews)::int AS value
					FROM stats_daily_dim
					WHERE site_id = ${site.id} AND dimension = ${d.key}
					  AND day >= ((now() AT TIME ZONE 'UTC')::date - ${cfg.count - 1}::int)
					GROUP BY value ORDER BY value DESC LIMIT 8`) as unknown as { label: string; value: number }[];
			}
			return {
				title: d.title,
				items: rows.map((r) => ({ label: String(r.label), value: Number(r.value) }))
			};
		})
	);

	// ── Glance summaries for the dashboard insight cards (link to the detail pages) ──
	const interval = RANGE_INTERVALS[range];

	const vrows = (await sqlClient`
		SELECT event_type AS metric, percentile_cont(0.75) WITHIN GROUP (ORDER BY value) AS p75, count(*)::int AS samples
		FROM events_raw
		WHERE site_id = ${site.id} AND ts >= now() - ${interval}::interval
		  AND event_type IN ('lcp', 'cls', 'inp') AND value IS NOT NULL
		GROUP BY event_type`) as unknown as { metric: string; p75: number; samples: number }[];
	const vget = (m: string) => {
		const r = vrows.find((x) => x.metric === m);
		return { p75: r ? Number(r.p75) : null, samples: r?.samples ?? 0 };
	};
	const vitals = { lcp: vget("lcp"), cls: vget("cls"), inp: vget("inp") };

	const funnelDefs = await db
		.select({ name: schema.funnels.name, steps: schema.funnels.steps })
		.from(schema.funnels)
		.where(eq(schema.funnels.siteId, site.id))
		.orderBy(asc(schema.funnels.createdAt))
		.limit(3);
	const funnels = await Promise.all(
		funnelDefs.map(async (f) => {
			const counts = await computeFunnelCounts(site.id, f.steps, interval);
			const entry = counts[0] ?? 0;
			const end = counts[counts.length - 1] ?? 0;
			return { name: f.name, entry, conversion: entry ? Math.round((end / entry) * 100) : 0 };
		})
	);

	const topPage = breakdowns.find((b) => b.title === "Top pages")?.items[0] ?? null;
	let journeys: { focus: string | null; total: number; next: { label: string; value: number }[] } = {
		focus: topPage?.label ?? null,
		total: 0,
		next: []
	};
	if (topPage) {
		const out = (await sqlClient`
			WITH seq AS MATERIALIZED (
				SELECT pathname, LEAD(pathname) OVER (PARTITION BY (ts AT TIME ZONE 'UTC')::date, visitor_hash ORDER BY ts) AS nxt
				FROM events_raw
				WHERE site_id = ${site.id} AND event_type = 'pageview' AND ts >= now() - ${interval}::interval AND pathname <> ''
			)
			SELECT COALESCE(nxt, '(exit)') AS label, count(*)::int AS value
			FROM seq WHERE pathname = ${topPage.label} GROUP BY 1 ORDER BY value DESC`) as unknown as {
			label: string;
			value: number;
		}[];
		journeys = { focus: topPage.label, total: out.reduce((s, r) => s + r.value, 0), next: out.slice(0, 3) };
	}

	return { range, rangeLabel: cfg.label, labels, metrics, recent, breakdowns, vitals, funnels, journeys };
};
