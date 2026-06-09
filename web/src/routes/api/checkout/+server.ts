import { error, redirect } from "@sveltejs/kit";
import { billingEnabled, createCheckout } from "$lib/server/polar";
import type { RequestHandler } from "./$types";

// Authed via hooks (locals.user); account id is server-trusted, never from the URL.
export const GET: RequestHandler = async ({ locals, url }) => {
	if (!locals.user) error(401, "Not signed in");
	if (!billingEnabled) error(503, "Billing is not configured");

	const checkout = await createCheckout({
		accountId: locals.user.accountId,
		email: locals.user.email,
		successUrl: `${url.origin}/settings/billing?status=success`
	});
	redirect(303, checkout.url);
};
