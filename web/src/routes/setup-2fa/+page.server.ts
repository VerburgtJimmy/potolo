import { fail, redirect } from "@sveltejs/kit";
import { eq } from "drizzle-orm";
import QRCode from "qrcode";
import { db, schema } from "$lib/server/db";
import {
	decodeTotpSecret,
	encodeTotpSecret,
	generateTotpSecret,
	totpKeyURI,
	totpManualKey,
	verifyTotpCode
} from "$lib/server/auth/totp";
import { generateRecoveryCodes, hashRecoveryCode } from "$lib/server/auth/recovery";
import { markSessionTwoFactorVerified } from "$lib/server/auth/session";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(302, "/login");
	if (locals.user.twoFactorEnabled) {
		redirect(302, locals.session?.twoFactorVerified ? "/sites" : "/login/2fa");
	}

	// Persist a pending secret (enabled stays false until confirmed below).
	let secret: Uint8Array;
	if (locals.user.totpKey) {
		secret = decodeTotpSecret(locals.user.totpKey);
	} else {
		secret = generateTotpSecret();
		await db
			.update(schema.users)
			.set({ totpKey: encodeTotpSecret(secret) })
			.where(eq(schema.users.id, locals.user.id));
	}

	const uri = totpKeyURI(locals.user.email, secret);
	const qrSvg = await QRCode.toString(uri, { type: "svg", margin: 1, width: 200 });
	return { qrSvg, manualKey: totpManualKey(secret) };
};

export const actions: Actions = {
	default: async ({ request, locals }) => {
		if (!locals.user || !locals.session) redirect(302, "/login");

		// Re-read: load() may have just written the secret onto the user row.
		const [user] = await db.select().from(schema.users).where(eq(schema.users.id, locals.user.id));
		if (!user?.totpKey) return fail(400, { error: "Setup expired — reload and try again." });

		const code = (await request.formData()).get("code")?.toString() ?? "";
		if (!verifyTotpCode(decodeTotpSecret(user.totpKey), code)) {
			return fail(400, { error: "Invalid code. Try again." });
		}

		const recoveryCodes = generateRecoveryCodes();
		await db
			.update(schema.users)
			.set({ twoFactorEnabled: true, recoveryCodes: recoveryCodes.map(hashRecoveryCode) })
			.where(eq(schema.users.id, user.id));
		await markSessionTwoFactorVerified(locals.session.id);

		return { recoveryCodes }; // shown once
	}
};
