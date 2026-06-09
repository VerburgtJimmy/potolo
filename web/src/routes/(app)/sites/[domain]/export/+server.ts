import { error } from "@sveltejs/kit";
import { and, asc, desc, eq } from "drizzle-orm";
import { db, schema } from "$lib/server/db";
import type { RequestHandler } from "./$types";

// CSV data export for a single site. Authed via hooks (locals.user) and scoped to
// the owning account. Exports the permanent rollups (no personal data) — never
// events_raw. Allowed regardless of subscription status (data portability).
//
// Note: +server endpoints don't run the (app) layout guard, so auth + ownership
// are checked here explicitly.

function csvCell(v: string | number): string {
	const s = String(v);
	return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(header: string[], rows: (string | number)[][]): string {
	const lines = [header, ...rows].map((r) => r.map(csvCell).join(","));
	return lines.join("\r\n") + "\r\n";
}

export const GET: RequestHandler = async ({ params, locals, url }) => {
	if (!locals.user) error(401, "Not signed in");

	const [site] = await db
		.select({ id: schema.sites.id })
		.from(schema.sites)
		.where(and(eq(schema.sites.domain, params.domain), eq(schema.sites.accountId, locals.user.accountId)));
	if (!site) error(404, "Site not found");

	const dataset = url.searchParams.get("dataset") === "breakdowns" ? "breakdowns" : "summary";
	let csv: string;

	if (dataset === "summary") {
		const rows = await db
			.select({
				day: schema.statsDaily.day,
				pageviews: schema.statsDaily.pageviews,
				visitors: schema.statsDaily.visitors,
				bounces: schema.statsDaily.bounces,
				totalDuration: schema.statsDaily.totalDuration
			})
			.from(schema.statsDaily)
			.where(eq(schema.statsDaily.siteId, site.id))
			.orderBy(asc(schema.statsDaily.day));

		csv = toCsv(
			["date", "pageviews", "visitors", "bounce_rate", "avg_visit_seconds"],
			rows.map((r) => [
				r.day,
				r.pageviews,
				r.visitors,
				r.visitors > 0 ? Math.round((r.bounces / r.visitors) * 1000) / 10 : 0,
				r.visitors > 0 ? Math.round(r.totalDuration / r.visitors) : 0
			])
		);
	} else {
		const rows = await db
			.select({
				day: schema.statsDailyDim.day,
				dimension: schema.statsDailyDim.dimension,
				value: schema.statsDailyDim.value,
				pageviews: schema.statsDailyDim.pageviews,
				visitors: schema.statsDailyDim.visitors
			})
			.from(schema.statsDailyDim)
			.where(eq(schema.statsDailyDim.siteId, site.id))
			.orderBy(
				asc(schema.statsDailyDim.day),
				asc(schema.statsDailyDim.dimension),
				desc(schema.statsDailyDim.pageviews)
			);

		csv = toCsv(
			["date", "dimension", "value", "pageviews", "visitors"],
			rows.map((r) => [r.day, r.dimension, r.value, r.pageviews, r.visitors])
		);
	}

	return new Response(csv, {
		headers: {
			"content-type": "text/csv; charset=utf-8",
			"content-disposition": `attachment; filename="potolo-${params.domain}-${dataset}.csv"`,
			"cache-control": "no-store"
		}
	});
};
