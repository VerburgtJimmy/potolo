import { fail, redirect } from "@sveltejs/kit";
import { eq } from "drizzle-orm";
import { db, schema } from "$lib/server/db";
import { hashPassword } from "$lib/server/auth/password";
import {
	createSession,
	generateSessionToken,
	setSessionTokenCookie
} from "$lib/server/auth/session";
import { createAuthToken } from "$lib/server/auth/tokens";
import { sendEmail } from "$lib/server/email";
import { rateLimit, clientIp } from "$lib/server/rateLimit";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
	if (locals.user) redirect(302, "/dashboard");
};

export const actions: Actions = {
	default: async (event) => {
		const data = await event.request.formData();
		const email = (data.get("email") ?? "").toString().trim().toLowerCase();
		const password = (data.get("password") ?? "").toString();

		// Cap sign-ups per source IP (no-op until ADDRESS_HEADER is set behind nginx).
		const ip = clientIp(() => event.getClientAddress());
		if (ip && !rateLimit(`signup:${ip}`, 5, 60 * 60_000)) {
			return fail(429, { email, error: "Too many sign-ups from your network. Please try again later." });
		}

		if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
			return fail(400, { email, error: "Enter a valid email address." });
		}
		if (password.length < 8) {
			return fail(400, { email, error: "Password must be at least 8 characters." });
		}

		const existing = await db
			.select({ id: schema.users.id })
			.from(schema.users)
			.where(eq(schema.users.email, email));
		if (existing.length) {
			return fail(400, { email, error: "That email is already registered." });
		}

		const passwordHash = await hashPassword(password);
		const [account] = await db.insert(schema.accounts).values({}).returning();
		const [user] = await db
			.insert(schema.users)
			.values({ accountId: account.id, email, passwordHash })
			.returning();

		const token = generateSessionToken();
		const session = await createSession(token, user.id, false);
		setSessionTokenCookie(event, token, session.expiresAt);

		// Send a verification email (non-blocking — don't fail signup if it errors).
		try {
			const verifyToken = await createAuthToken(user.id, "email_verify", 24);
			await sendEmail(
				email,
				"Verify your email — Potolo",
				`Confirm your email for Potolo:\n\n${event.url.origin}/verify-email/${verifyToken}\n\nThis link expires in 24 hours.`
			);
		} catch (e) {
			console.error("verify email send failed", e);
		}

		// Mandatory 2FA enrollment before reaching the app.
		redirect(302, "/setup-2fa");
	}
};
