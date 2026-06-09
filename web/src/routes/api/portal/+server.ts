import { error, redirect } from "@sveltejs/kit";
import { polar } from "$lib/server/polar";
import type { RequestHandler } from "./$types";

// Polar-hosted customer portal (manage/cancel subscription, invoices).
export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.user) error(401, "Not signed in");
	if (!polar) error(503, "Billing is not configured");

	const session = await polar.customerSessions.create({ externalCustomerId: locals.user.accountId });
	redirect(303, session.customerPortalUrl);
};
