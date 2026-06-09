import { eq } from "drizzle-orm";
import { db, schema } from "$lib/server/db";
import { consumeAuthToken } from "$lib/server/auth/tokens";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params }) => {
	const userId = await consumeAuthToken(params.token, "email_verify");
	if (!userId) return { ok: false };
	await db.update(schema.users).set({ emailVerified: true }).where(eq(schema.users.id, userId));
	return { ok: true };
};
