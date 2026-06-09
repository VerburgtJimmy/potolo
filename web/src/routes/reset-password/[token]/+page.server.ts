import { fail, redirect } from "@sveltejs/kit";
import { eq } from "drizzle-orm";
import { db, schema } from "$lib/server/db";
import { consumeAuthToken } from "$lib/server/auth/tokens";
import { hashPassword } from "$lib/server/auth/password";
import type { Actions } from "./$types";

export const actions: Actions = {
	default: async ({ request, params }) => {
		const password = ((await request.formData()).get("password") ?? "").toString();
		if (password.length < 8) {
			return fail(400, { error: "Password must be at least 8 characters." });
		}

		const userId = await consumeAuthToken(params.token, "password_reset");
		if (!userId) {
			return fail(400, { error: "This reset link is invalid or has expired." });
		}

		const passwordHash = await hashPassword(password);
		await db.update(schema.users).set({ passwordHash }).where(eq(schema.users.id, userId));
		// Security: invalidate all existing sessions for this user.
		await db.delete(schema.sessions).where(eq(schema.sessions.userId, userId));

		redirect(302, "/login");
	}
};
