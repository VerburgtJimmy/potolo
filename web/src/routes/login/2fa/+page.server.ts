import { fail, redirect } from "@sveltejs/kit";
import { eq } from "drizzle-orm";
import { db, schema } from "$lib/server/db";
import { decodeTotpSecret, verifyTotpCode } from "$lib/server/auth/totp";
import { hashRecoveryCode } from "$lib/server/auth/recovery";
import { markSessionTwoFactorVerified } from "$lib/server/auth/session";
import { rateLimit, resetLimit } from "$lib/server/rateLimit";
import type { Actions, PageServerLoad } from "./$types";

// A 6-digit TOTP is only 1,000,000 combinations, so the verify step MUST be
// throttled or 2FA is brute-forceable once a password is known. One shared budget
// covers both the code and recovery actions, per user.
const TFA_LIMIT = 5;
const TFA_WINDOW = 10 * 60_000;

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(302, "/login");
	if (!locals.user.twoFactorEnabled) redirect(302, "/setup-2fa");
	if (locals.session?.twoFactorVerified) redirect(302, "/sites");
};

export const actions: Actions = {
	totp: async ({ request, locals }) => {
		if (!locals.user || !locals.session) redirect(302, "/login");
		if (!locals.user.totpKey) redirect(302, "/setup-2fa");
		if (!rateLimit(`2fa:${locals.user.id}`, TFA_LIMIT, TFA_WINDOW)) {
			return fail(429, { error: "Too many attempts. Please wait a few minutes and try again." });
		}
		const code = (await request.formData()).get("code")?.toString() ?? "";
		if (!verifyTotpCode(decodeTotpSecret(locals.user.totpKey), code)) {
			return fail(400, { error: "Invalid code. Try again." });
		}
		resetLimit(`2fa:${locals.user.id}`);
		await markSessionTwoFactorVerified(locals.session.id);
		redirect(302, "/sites");
	},
	recovery: async ({ request, locals }) => {
		if (!locals.user || !locals.session) redirect(302, "/login");
		if (!rateLimit(`2fa:${locals.user.id}`, TFA_LIMIT, TFA_WINDOW)) {
			return fail(429, { recoveryError: "Too many attempts. Please wait a few minutes and try again." });
		}
		const input = (await request.formData()).get("code")?.toString() ?? "";
		const codes = locals.user.recoveryCodes ?? [];
		const idx = codes.indexOf(hashRecoveryCode(input));
		if (idx === -1) return fail(400, { recoveryError: "Invalid recovery code." });

		const remaining = codes.filter((_, i) => i !== idx); // consume it
		await db
			.update(schema.users)
			.set({ recoveryCodes: remaining })
			.where(eq(schema.users.id, locals.user.id));
		resetLimit(`2fa:${locals.user.id}`);
		await markSessionTwoFactorVerified(locals.session.id);
		redirect(302, "/sites");
	}
};
