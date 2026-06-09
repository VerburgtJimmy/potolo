import { redirect } from "@sveltejs/kit";
import { deleteSessionTokenCookie, invalidateSession } from "$lib/server/auth/session";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
	redirect(302, "/dashboard");
};

export const actions: Actions = {
	default: async (event) => {
		if (event.locals.session) await invalidateSession(event.locals.session.id);
		deleteSessionTokenCookie(event);
		redirect(302, "/login");
	}
};
