import { Webhooks } from "@polar-sh/sveltekit";
import { env } from "$env/dynamic/private";
import { eq } from "drizzle-orm";
import { db, schema } from "$lib/server/db";

// The subscription's customer.externalId is our account id (set at checkout).
async function apply(sub: {
	id: string;
	status: string;
	currentPeriodEnd?: Date | null;
	customer?: { externalId?: string | null } | null;
}) {
	const accountId = sub.customer?.externalId;
	if (!accountId) return;
	await db
		.update(schema.accounts)
		.set({
			subscriptionStatus: sub.status,
			polarSubscriptionId: sub.id,
			currentPeriodEnd: sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd) : null
		})
		.where(eq(schema.accounts.id, accountId));
}

export const POST = Webhooks({
	webhookSecret: env.POLAR_WEBHOOK_SECRET ?? "",
	onSubscriptionActive: async (p) => apply(p.data),
	onSubscriptionUpdated: async (p) => apply(p.data),
	onSubscriptionCanceled: async (p) => apply(p.data),
	onSubscriptionRevoked: async (p) => apply({ ...p.data, status: "canceled" })
});
