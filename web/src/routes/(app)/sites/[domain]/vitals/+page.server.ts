import { sqlClient } from "$lib/server/db";
import type { PageServerLoad } from "./$types";

const RANGES = {
	"24h": "24 hours",
	"7d": "7 days",
	"30d": "30 days",
	"90d": "90 days"
} as const;
type RangeKey = keyof typeof RANGES;

const VITALS = sqlClient`('lcp', 'cls', 'inp')`;

export const load: PageServerLoad = async ({ url, parent }) => {
	const { site } = await parent(); // account-scoped by the [domain] layout
	const rp = url.searchParams.get("range") ?? "7d";
	const range: RangeKey = rp in RANGES ? (rp as RangeKey) : "7d";
	const interval = RANGES[range];

	// Optional segment filters — device / OS / browser live on the same event row.
	const device = url.searchParams.get("device") ?? "";
	const os = url.searchParams.get("os") ?? "";
	const browser = url.searchParams.get("browser") ?? "";
	const filt = sqlClient`
		${device ? sqlClient`AND device = ${device}` : sqlClient``}
		${os ? sqlClient`AND os = ${os}` : sqlClient``}
		${browser ? sqlClient`AND browser = ${browser}` : sqlClient``}
	`;

	// p75 (the CWV reporting percentile) + sample count per metric, for the segment.
	const rows = (await sqlClient`
		SELECT event_type AS metric,
		       percentile_cont(0.75) WITHIN GROUP (ORDER BY value) AS p75,
		       count(*)::int AS samples
		FROM events_raw
		WHERE site_id = ${site.id} AND ts >= now() - ${interval}::interval
		  AND event_type IN ${VITALS} AND value IS NOT NULL ${filt}
		GROUP BY event_type
	`) as unknown as { metric: string; p75: number; samples: number }[];

	const by = (m: string) => rows.find((r) => r.metric === m);
	const metric = (m: string) => ({ p75: by(m) ? Number(by(m)!.p75) : null, samples: by(m)?.samples ?? 0 });
	const metrics = { lcp: metric("lcp"), cls: metric("cls"), inp: metric("inp") };

	// Slowest pages by p75 LCP, for the segment.
	const slowPages = (await sqlClient`
		SELECT pathname AS label,
		       percentile_cont(0.75) WITHIN GROUP (ORDER BY value) AS p75,
		       count(*)::int AS samples
		FROM events_raw
		WHERE site_id = ${site.id} AND ts >= now() - ${interval}::interval
		  AND event_type = 'lcp' AND value IS NOT NULL AND pathname <> '' ${filt}
		GROUP BY pathname ORDER BY p75 DESC LIMIT 8
	`) as unknown as { label: string; p75: number; samples: number }[];

	// Filter options: distinct device/os/browser seen among vital events in range.
	const opts = (await sqlClient`
		SELECT DISTINCT 'device' AS kind, device AS v FROM events_raw
		  WHERE site_id = ${site.id} AND ts >= now() - ${interval}::interval AND event_type IN ${VITALS} AND device <> ''
		UNION
		SELECT DISTINCT 'os', os FROM events_raw
		  WHERE site_id = ${site.id} AND ts >= now() - ${interval}::interval AND event_type IN ${VITALS} AND os <> ''
		UNION
		SELECT DISTINCT 'browser', browser FROM events_raw
		  WHERE site_id = ${site.id} AND ts >= now() - ${interval}::interval AND event_type IN ${VITALS} AND browser <> ''
		ORDER BY kind, v
	`) as unknown as { kind: string; v: string }[];
	const filters = {
		devices: opts.filter((o) => o.kind === "device").map((o) => o.v),
		oses: opts.filter((o) => o.kind === "os").map((o) => o.v),
		browsers: opts.filter((o) => o.kind === "browser").map((o) => o.v)
	};

	return {
		range,
		segment: { device, os, browser },
		filters,
		metrics,
		slowPages: slowPages.map((p) => ({ ...p, p75: Number(p.p75) }))
	};
};
