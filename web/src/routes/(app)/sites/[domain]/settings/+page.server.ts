import { error, fail, redirect } from "@sveltejs/kit";
import { and, eq } from "drizzle-orm";
import { db, schema } from "$lib/server/db";
import type { Actions } from "./$types";

async function resolveSite(domain: string, accountId: string) {
	const [site] = await db
		.select({ id: schema.sites.id })
		.from(schema.sites)
		.where(and(eq(schema.sites.domain, domain), eq(schema.sites.accountId, accountId)));
	return site;
}

export const actions: Actions = {
	rename: async ({ request, params, locals }) => {
		const site = await resolveSite(params.domain, locals.user!.accountId);
		if (!site) error(404, "Site not found");
		const name = ((await request.formData()).get("name") ?? "").toString().trim();
		if (!name) return fail(400, { renameError: "Name can't be empty." });
		await db.update(schema.sites).set({ name }).where(eq(schema.sites.id, site.id));
		return { renamed: true };
	},
	delete: async ({ request, params, locals }) => {
		const site = await resolveSite(params.domain, locals.user!.accountId);
		if (!site) error(404, "Site not found");
		const confirm = ((await request.formData()).get("confirm") ?? "").toString().trim();
		if (confirm !== params.domain) {
			return fail(400, { deleteError: "Type the domain exactly to confirm." });
		}
		await db.delete(schema.sites).where(eq(schema.sites.id, site.id)); // cascades events/rollups
		redirect(302, "/sites");
	}
};
