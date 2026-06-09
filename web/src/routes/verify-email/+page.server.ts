import { fail, redirect } from "@sveltejs/kit";
import { createAuthToken } from "$lib/server/auth/tokens";
import { sendEmail } from "$lib/server/email";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(302, "/login");
	if (locals.user.emailVerified) redirect(302, "/sites");
	return { email: locals.user.email };
};

export const actions: Actions = {
	default: async ({ locals, url }) => {
		if (!locals.user) redirect(302, "/login");
		if (locals.user.emailVerified) redirect(302, "/sites");
		const token = await createAuthToken(locals.user.id, "email_verify", 24);
		try {
			await sendEmail(
				locals.user.email,
				"Verify your email — Potolo",
				`Confirm your email for Potolo:\n\n${url.origin}/verify-email/${token}\n\nThis link expires in 24 hours.`
			);
		} catch (e) {
			console.error("verify email resend failed", e);
			return fail(500, { error: "Could not send the email. Please try again later." });
		}
		return { sent: true };
	}
};
