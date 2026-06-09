import { redirect } from "@sveltejs/kit";
import { eq } from "drizzle-orm";
import { db, schema } from "$lib/server/db";
import { billingEnabled } from "$lib/server/polar";
import type { LayoutServerLoad } from "./$types";

// Guard for the whole (app) group + the sites list used by the switcher/dropdown.
export const load: LayoutServerLoad = async ({ locals, url }) => {
	if (!locals.user) redirect(302, "/login");
	if (!locals.user.twoFactorEnabled) redirect(302, "/setup-2fa");
	if (!locals.session?.twoFactorVerified) redirect(302, "/login/2fa");

	// No free plan: require an active subscription to use the app (when billing is
	// configured). Settings stays reachable so they can subscribe.
	if (billingEnabled && !url.pathname.startsWith("/settings")) {
		const [acc] = await db
			.select({ s: schema.accounts.subscriptionStatus })
			.from(schema.accounts)
			.where(eq(schema.accounts.id, locals.user.accountId));
		if (acc?.s !== "active" && acc?.s !== "past_due") redirect(302, "/settings/billing");
	}

	const sites = await db
		.select({ domain: schema.sites.domain, name: schema.sites.name })
		.from(schema.sites)
		.where(eq(schema.sites.accountId, locals.user.accountId))
		.orderBy(schema.sites.createdAt);

	return {
		user: { email: locals.user.email, emailVerified: locals.user.emailVerified },
		sites
	};
};
