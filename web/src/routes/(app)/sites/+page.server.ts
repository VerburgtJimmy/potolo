import { fail } from "@sveltejs/kit";
import { asc, eq } from "drizzle-orm";
import { db, schema, sqlClient } from "$lib/server/db";
import type { Actions, PageServerLoad } from "./$types";

// Sites overview with light per-site stats (today's visitors, live online, 14-day
// sparkline, trend vs yesterday). Days are UTC to match the rollup (ADR-0001).
export const load: PageServerLoad = async ({ locals }) => {
	const accountId = locals.user!.accountId;
	const rows = await db
		.select({ id: schema.sites.id, domain: schema.sites.domain, name: schema.sites.name })
		.from(schema.sites)
		.where(eq(schema.sites.accountId, accountId))
		.orderBy(asc(schema.sites.createdAt));

	const ids = rows.map((r) => r.id);
	const today = new Map<string, number>();
	const yest = new Map<string, number>();
	const online = new Map<string, number>();
	const daily = new Map<string, Map<string, number>>();

	if (ids.length) {
		const tv = (await sqlClient`
			SELECT site_id::text AS site_id,
				count(DISTINCT visitor_hash) FILTER (WHERE (ts AT TIME ZONE 'UTC')::date = (now() AT TIME ZONE 'UTC')::date)::int AS today,
				count(DISTINCT visitor_hash) FILTER (WHERE (ts AT TIME ZONE 'UTC')::date = (now() AT TIME ZONE 'UTC')::date - 1)::int AS yest
			FROM events_raw
			WHERE event_type = 'pageview' AND ts >= now() - interval '2 days' AND site_id::text = ANY(${ids})
			GROUP BY site_id
		`) as unknown as { site_id: string; today: number; yest: number }[];
		for (const r of tv) {
			today.set(r.site_id, r.today);
			yest.set(r.site_id, r.yest);
		}

		const on = (await sqlClient`
			SELECT site_id::text AS site_id, count(DISTINCT visitor_hash)::int AS online
			FROM events_raw
			WHERE event_type = 'pageview' AND ts >= now() - interval '5 minutes' AND site_id::text = ANY(${ids})
			GROUP BY site_id
		`) as unknown as { site_id: string; online: number }[];
		for (const r of on) online.set(r.site_id, r.online);

		const sd = (await sqlClient`
			SELECT site_id::text AS site_id, day::text AS day, visitors::int AS visitors
			FROM stats_daily
			WHERE day >= (now() AT TIME ZONE 'UTC')::date - 13 AND site_id::text = ANY(${ids})
		`) as unknown as { site_id: string; day: string; visitors: number }[];
		for (const r of sd) {
			if (!daily.has(r.site_id)) daily.set(r.site_id, new Map());
			daily.get(r.site_id)!.set(r.day, r.visitors);
		}
	}

	// 14 UTC days ending today; today's point comes from the live count (not yet rolled up).
	const d0 = new Date();
	d0.setUTCHours(0, 0, 0, 0);
	const days: string[] = [];
	for (let i = 13; i >= 0; i--) {
		const d = new Date(d0);
		d.setUTCDate(d0.getUTCDate() - i);
		days.push(d.toISOString().slice(0, 10));
	}
	const todayStr = days[days.length - 1];

	const sites = rows.map((r) => {
		const t = today.get(r.id) ?? 0;
		const y = yest.get(r.id) ?? 0;
		const dm = daily.get(r.id);
		return {
			domain: r.domain,
			name: r.name,
			today: t,
			online: online.get(r.id) ?? 0,
			delta: y > 0 ? Math.round(((t - y) / y) * 1000) / 10 : 0,
			spark: days.map((day) => (day === todayStr ? t : (dm?.get(day) ?? 0)))
		};
	});

	return { sites };
};

export const actions: Actions = {
	addSite: async ({ request, locals }) => {
		const domain = ((await request.formData()).get("domain") ?? "")
			.toString()
			.trim()
			.toLowerCase();

		if (!(domain === "localhost" || /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain))) {
			return fail(400, { error: "Enter a valid domain (e.g. example.com)." });
		}

		const existing = await db
			.select({ id: schema.sites.id })
			.from(schema.sites)
			.where(eq(schema.sites.domain, domain));
		if (existing.length) return fail(400, { error: "That domain is already registered." });

		await db.insert(schema.sites).values({ accountId: locals.user!.accountId, domain, name: domain });
		return { added: true };
	}
};
