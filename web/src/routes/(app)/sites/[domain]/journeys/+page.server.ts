import { sqlClient } from "$lib/server/db";
import type { PageServerLoad } from "./$types";

const RANGES = {
	"24h": "24 hours",
	"7d": "7 days",
	"30d": "30 days",
	"90d": "90 days"
} as const;
type RangeKey = keyof typeof RANGES;

type Row = { label: string; value: number };

export const load: PageServerLoad = async ({ url, parent }) => {
	const { site } = await parent(); // account-scoped by the [domain] layout

	const rp = url.searchParams.get("range") ?? "7d";
	const range: RangeKey = rp in RANGES ? (rp as RangeKey) : "7d";
	const interval = RANGES[range];

	// Top pages in range — the selector options + default focus.
	const topPages = (await sqlClient`
		SELECT pathname AS path, count(*)::int AS views
		FROM events_raw
		WHERE site_id = ${site.id} AND event_type = 'pageview' AND ts >= now() - ${interval}::interval AND pathname <> ''
		GROUP BY pathname ORDER BY views DESC LIMIT 50
	`) as unknown as { path: string; views: number }[];

	const requested = url.searchParams.get("page");
	const focus = requested && topPages.some((p) => p.path === requested) ? requested : (topPages[0]?.path ?? null);

	let incoming: Row[] = [];
	let outgoing: Row[] = [];
	let totals = { pageviews: 0, visitors: 0 };

	if (focus) {
		// Within-visit transitions via window functions: for each pageview, the previous
		// and next page in the same visitor's same-day sequence. One materialized scan.
		const flow = (await sqlClient`
			WITH seq AS MATERIALIZED (
				SELECT pathname,
					LAG(pathname) OVER w AS prv,
					LEAD(pathname) OVER w AS nxt
				FROM events_raw
				WHERE site_id = ${site.id} AND event_type = 'pageview' AND ts >= now() - ${interval}::interval AND pathname <> ''
				WINDOW w AS (PARTITION BY (ts AT TIME ZONE 'UTC')::date, visitor_hash ORDER BY ts)
			)
			SELECT 'in' AS dir, COALESCE(prv, '(entry)') AS label, count(*)::int AS value
			FROM seq WHERE pathname = ${focus} GROUP BY 2
			UNION ALL
			SELECT 'out' AS dir, COALESCE(nxt, '(exit)') AS label, count(*)::int AS value
			FROM seq WHERE pathname = ${focus} GROUP BY 2
		`) as unknown as { dir: "in" | "out"; label: string; value: number }[];

		const pick = (dir: "in" | "out") =>
			flow
				.filter((r) => r.dir === dir)
				.sort((a, b) => b.value - a.value)
				.slice(0, 8)
				.map(({ label, value }) => ({ label, value }));
		incoming = pick("in");
		outgoing = pick("out");

		const [t] = (await sqlClient`
			SELECT count(*)::int AS pageviews, count(DISTINCT visitor_hash)::int AS visitors
			FROM events_raw
			WHERE site_id = ${site.id} AND event_type = 'pageview' AND ts >= now() - ${interval}::interval AND pathname = ${focus}
		`) as unknown as { pageviews: number; visitors: number }[];
		totals = t ?? totals;
	}

	return { range, focus, pages: topPages.map((p) => p.path), incoming, outgoing, totals };
};
