import { error, fail } from "@sveltejs/kit";
import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "$lib/server/db";
import { RANGE_INTERVALS, type RangeKey, computeFunnelCounts } from "$lib/server/funnel";
import type { Actions, PageServerLoad } from "./$types";

const RANGES = RANGE_INTERVALS;

const MAX_STEPS = 8;

async function resolveSite(domain: string, accountId: string) {
	const [site] = await db
		.select({ id: schema.sites.id })
		.from(schema.sites)
		.where(and(eq(schema.sites.domain, domain), eq(schema.sites.accountId, accountId)));
	return site;
}

export const load: PageServerLoad = async ({ url, parent }) => {
	const { site } = await parent(); // account-scoped by the [domain] layout
	const rp = url.searchParams.get("range") ?? "7d";
	const range: RangeKey = rp in RANGES ? (rp as RangeKey) : "7d";

	const rows = await db
		.select()
		.from(schema.funnels)
		.where(eq(schema.funnels.siteId, site.id))
		.orderBy(asc(schema.funnels.createdAt));

	const funnels = await Promise.all(
		rows.map(async (f) => {
			const counts = await computeFunnelCounts(site.id, f.steps, RANGES[range]);
			return {
				id: f.id,
				name: f.name,
				steps: f.steps.map((label, i) => ({ label, count: counts[i] ?? 0 }))
			};
		})
	);

	return { range, funnels };
};

export const actions: Actions = {
	create: async ({ request, params, locals }) => {
		const site = await resolveSite(params.domain, locals.user!.accountId);
		if (!site) error(404, "Site not found");

		const fd = await request.formData();
		const name = (fd.get("name") ?? "").toString().trim();
		const steps = fd
			.getAll("step")
			.map((s) => s.toString().trim())
			.filter(Boolean);

		if (!name) return fail(400, { error: "Give the funnel a name." });
		if (steps.length < 2) return fail(400, { error: "A funnel needs at least 2 steps." });
		if (steps.length > MAX_STEPS) return fail(400, { error: `Funnels are capped at ${MAX_STEPS} steps.` });
		if (steps.some((s) => !s.startsWith("/"))) {
			return fail(400, { error: "Each step is a path and must start with “/” (e.g. /pricing)." });
		}

		await db.insert(schema.funnels).values({ siteId: site.id, name, steps });
		return { created: true };
	},

	delete: async ({ request, params, locals }) => {
		const site = await resolveSite(params.domain, locals.user!.accountId);
		if (!site) error(404, "Site not found");
		const id = (await request.formData()).get("id")?.toString();
		if (id) {
			await db
				.delete(schema.funnels)
				.where(and(eq(schema.funnels.id, id), eq(schema.funnels.siteId, site.id)));
		}
		return { deleted: true };
	}
};
