import { error } from "@sveltejs/kit";
import { and, eq } from "drizzle-orm";
import { db, schema } from "$lib/server/db";
import type { LayoutServerLoad } from "./$types";

// Resolve the current site by domain, scoped to the account (404 otherwise).
export const load: LayoutServerLoad = async ({ params, locals }) => {
	const [site] = await db
		.select({ id: schema.sites.id, domain: schema.sites.domain, name: schema.sites.name })
		.from(schema.sites)
		.where(and(eq(schema.sites.domain, params.domain), eq(schema.sites.accountId, locals.user!.accountId)));
	if (!site) error(404, "Site not found");
	return { site };
};
