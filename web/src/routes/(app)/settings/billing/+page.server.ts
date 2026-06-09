import { eq } from "drizzle-orm";
import { db, schema, sqlClient } from "$lib/server/db";
import { billingEnabled } from "$lib/server/polar";
import type { PageServerLoad } from "./$types";

const ALLOWANCE = 10000;

export const load: PageServerLoad = async ({ locals }) => {
	const [account] = await db
		.select({
			subscriptionStatus: schema.accounts.subscriptionStatus,
			currentPeriodEnd: schema.accounts.currentPeriodEnd
		})
		.from(schema.accounts)
		.where(eq(schema.accounts.id, locals.user!.accountId));

	// Events this calendar month (UTC) across the account's sites.
	const [usage] = await sqlClient<{ events: number }[]>`
		SELECT COALESCE(SUM(sd.pageviews), 0)::int AS events
		FROM stats_daily sd
		JOIN sites s ON s.id = sd.site_id
		WHERE s.account_id = ${locals.user!.accountId}
		  AND sd.day >= date_trunc('month', (now() AT TIME ZONE 'UTC'))::date`;

	return {
		billingEnabled,
		status: account?.subscriptionStatus ?? "none",
		currentPeriodEnd: account?.currentPeriodEnd ?? null,
		usage: usage?.events ?? 0,
		allowance: ALLOWANCE
	};
};
