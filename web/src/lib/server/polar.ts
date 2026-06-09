import { Polar } from "@polar-sh/sdk";
import { env } from "$env/dynamic/private";

// Billing is optional in dev: with no access token, billing + gating are disabled
// so the app runs without a Polar account. The account id is Polar's external
// customer id, so we never trust a client-supplied customer id.
export const billingEnabled = Boolean(env.POLAR_ACCESS_TOKEN);

const server: "sandbox" | "production" = env.POLAR_MODE === "production" ? "production" : "sandbox";

export const polar = billingEnabled ? new Polar({ accessToken: env.POLAR_ACCESS_TOKEN!, server }) : null;

export const POLAR_PRODUCT_ID = env.POLAR_PRODUCT_ID ?? "";

export async function createCheckout(opts: { accountId: string; email: string; successUrl: string }) {
	if (!polar) throw new Error("Billing is not configured (POLAR_ACCESS_TOKEN unset).");
	return polar.checkouts.create({
		products: [POLAR_PRODUCT_ID],
		externalCustomerId: opts.accountId,
		customerEmail: opts.email,
		successUrl: opts.successUrl
	});
}

// Report aggregated usage to Polar's Events Ingestion API. A meter in the Polar
// dashboard (filter name="pageview", aggregate sum of metadata.units) turns these
// into billable usage.
export async function ingestUsage(
	events: { name: string; externalCustomerId: string; metadata: Record<string, string | number> }[]
) {
	if (!polar || events.length === 0) return;
	await polar.events.ingest({ events });
}
