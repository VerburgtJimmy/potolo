import { fail, redirect } from "@sveltejs/kit";
import { eq } from "drizzle-orm";
import { db, schema } from "$lib/server/db";
import { deleteSessionTokenCookie } from "$lib/server/auth/session";
import type { Actions } from "./$types";

export const actions: Actions = {
	delete: async (event) => {
		const confirm = ((await event.request.formData()).get("confirm") ?? "")
			.toString()
			.trim()
			.toLowerCase();
		if (confirm !== event.locals.user!.email) {
			return fail(400, { error: "Type your email exactly to confirm." });
		}
		// Cascades users, sessions, sites, events, rollups.
		await db.delete(schema.accounts).where(eq(schema.accounts.id, event.locals.user!.accountId));
		deleteSessionTokenCookie(event);
		redirect(302, "/");
	}
};
