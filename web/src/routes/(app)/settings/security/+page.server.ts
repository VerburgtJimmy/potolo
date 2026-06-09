import { fail } from "@sveltejs/kit";
import { and, eq, ne } from "drizzle-orm";
import { db, schema } from "$lib/server/db";
import { hashPassword, verifyPassword } from "$lib/server/auth/password";
import { generateRecoveryCodes, hashRecoveryCode } from "$lib/server/auth/recovery";
import type { Actions } from "./$types";

export const actions: Actions = {
	password: async ({ request, locals }) => {
		const data = await request.formData();
		const current = (data.get("current") ?? "").toString();
		const next = (data.get("new") ?? "").toString();
		if (next.length < 8) return fail(400, { pwError: "New password must be at least 8 characters." });

		const ok = await verifyPassword(locals.user!.passwordHash, current);
		if (!ok) return fail(400, { pwError: "Current password is incorrect." });

		await db
			.update(schema.users)
			.set({ passwordHash: await hashPassword(next) })
			.where(eq(schema.users.id, locals.user!.id));
		// Sign out other sessions, keep the current one.
		await db
			.delete(schema.sessions)
			.where(and(eq(schema.sessions.userId, locals.user!.id), ne(schema.sessions.id, locals.session!.id)));
		return { pwSuccess: true };
	},

	recovery: async ({ locals }) => {
		const codes = generateRecoveryCodes();
		await db
			.update(schema.users)
			.set({ recoveryCodes: codes.map(hashRecoveryCode) })
			.where(eq(schema.users.id, locals.user!.id));
		return { recoveryCodes: codes };
	}
};
