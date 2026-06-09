import { eq } from "drizzle-orm";
import { db, schema } from "$lib/server/db";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async ({ locals }) => {
	const [account] = await db
		.select({ plan: schema.accounts.plan })
		.from(schema.accounts)
		.where(eq(schema.accounts.id, locals.user!.accountId));

	return {
		account: { plan: account?.plan ?? "standard" },
		profile: { email: locals.user!.email, createdAt: locals.user!.createdAt }
	};
};
