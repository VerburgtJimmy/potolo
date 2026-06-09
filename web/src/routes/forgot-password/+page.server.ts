import { eq } from "drizzle-orm";
import { db, schema } from "$lib/server/db";
import { createAuthToken } from "$lib/server/auth/tokens";
import { sendEmail } from "$lib/server/email";
import { rateLimit } from "$lib/server/rateLimit";
import type { Actions } from "./$types";

export const actions: Actions = {
	default: async ({ request, url }) => {
		const email = ((await request.formData()).get("email") ?? "").toString().trim().toLowerCase();

		// Cap reset emails per address so the form can't be used to spam an inbox.
		// Stay silent either way (never reveal whether the account exists).
		if (email && !rateLimit(`forgot:${email}`, 3, 60 * 60_000)) {
			return { sent: true };
		}

		const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email));
		if (user) {
			const token = await createAuthToken(user.id, "password_reset", 1);
			try {
				await sendEmail(
					email,
					"Reset your password — Potolo",
					`Reset your Potolo password:\n\n${url.origin}/reset-password/${token}\n\nThis link expires in 1 hour. If you didn't request it, ignore this email.`
				);
			} catch (e) {
				console.error("reset email send failed", e);
			}
		}

		// Always the same response — never reveal whether an account exists.
		return { sent: true };
	}
};
