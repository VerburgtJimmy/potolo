import { fail, redirect } from "@sveltejs/kit";
import { eq } from "drizzle-orm";
import { db, schema } from "$lib/server/db";
import { verifyPassword } from "$lib/server/auth/password";
import {
	createSession,
	generateSessionToken,
	setSessionTokenCookie
} from "$lib/server/auth/session";
import { rateLimit, resetLimit } from "$lib/server/rateLimit";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
	if (locals.user) {
		if (!locals.user.twoFactorEnabled) redirect(302, "/setup-2fa");
		if (!locals.session?.twoFactorVerified) redirect(302, "/login/2fa");
		redirect(302, "/sites");
	}
};

export const actions: Actions = {
	default: async (event) => {
		const data = await event.request.formData();
		const email = (data.get("email") ?? "").toString().trim().toLowerCase();
		const password = (data.get("password") ?? "").toString();

		// Throttle per email before any password hashing — blocks online brute force
		// and the argon2id CPU-exhaustion vector. Reset on a successful sign-in.
		if (email && !rateLimit(`login:${email}`, 10, 15 * 60_000)) {
			return fail(429, { email, error: "Too many attempts. Please wait a few minutes and try again." });
		}

		const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email));
		if (!user) return fail(400, { email, error: "Invalid email or password." });

		const ok = await verifyPassword(user.passwordHash, password);
		if (!ok) return fail(400, { email, error: "Invalid email or password." });

		resetLimit(`login:${email}`);
		const token = generateSessionToken();
		const session = await createSession(token, user.id, false);
		setSessionTokenCookie(event, token, session.expiresAt);

		redirect(302, user.twoFactorEnabled ? "/login/2fa" : "/setup-2fa");
	}
};
