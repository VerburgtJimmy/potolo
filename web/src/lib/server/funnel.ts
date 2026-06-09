import { sqlClient } from "$lib/server/db";

// Range key → Postgres interval string, shared by the funnels/journeys/vitals views
// and the dashboard glance cards.
export const RANGE_INTERVALS = {
	"24h": "24 hours",
	"7d": "7 days",
	"30d": "30 days",
	"90d": "90 days"
} as const;
export type RangeKey = keyof typeof RANGE_INTERVALS;

// Ordered, within-day funnel: a visitor reaches step k only if they hit step 1, then
// step 2 at a later ts, … then step k — all on the same UTC day (visitor_hash rotates
// daily, ADR-0001). Computed in TS over the pageviews filtered to the funnel's steps.
export async function computeFunnelCounts(siteId: string, steps: string[], interval: string): Promise<number[]> {
	const counts = new Array(steps.length).fill(0);
	if (steps.length === 0) return counts;

	const rows = (await sqlClient`
		SELECT (ts AT TIME ZONE 'UTC')::date::text AS day, visitor_hash AS visitor, pathname
		FROM events_raw
		WHERE site_id = ${siteId}
		  AND event_type = 'pageview'
		  AND ts >= now() - ${interval}::interval
		  AND pathname = ANY(${steps})
		ORDER BY (ts AT TIME ZONE 'UTC')::date, visitor_hash, ts ASC
	`) as unknown as { day: string; visitor: string; pathname: string }[];

	let key = "";
	let reached = 0; // steps completed so far for the current visitor-day
	const finalize = () => {
		for (let i = 0; i < reached; i++) counts[i]++;
	};
	for (const r of rows) {
		const k = `${r.day}|${r.visitor}`;
		if (k !== key) {
			if (key) finalize();
			key = k;
			reached = 0;
		}
		if (reached < steps.length && r.pathname === steps[reached]) reached++;
	}
	if (key) finalize();
	return counts;
}
