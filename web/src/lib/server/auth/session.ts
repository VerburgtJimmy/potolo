import { sha256 } from "@oslojs/crypto/sha2";
import { encodeBase32LowerCaseNoPadding, encodeHexLowerCase } from "@oslojs/encoding";
import { eq } from "drizzle-orm";
import type { RequestEvent } from "@sveltejs/kit";
import { db, schema } from "$lib/server/db";

const DAY_MS = 1000 * 60 * 60 * 24;
export const sessionCookieName = "session";

export type SessionUser = typeof schema.users.$inferSelect;
export type Session = typeof schema.sessions.$inferSelect;
export type SessionValidationResult =
	| { session: Session; user: SessionUser }
	| { session: null; user: null };

export function generateSessionToken(): string {
	const bytes = crypto.getRandomValues(new Uint8Array(20));
	return encodeBase32LowerCaseNoPadding(bytes);
}

// Store only the HASH of the token in the DB, so a DB leak can't be used to log in.
function tokenToId(token: string): string {
	return encodeHexLowerCase(sha256(new TextEncoder().encode(token)));
}

export async function createSession(
	token: string,
	userId: string,
	twoFactorVerified: boolean
): Promise<Session> {
	const id = tokenToId(token);
	const expiresAt = new Date(Date.now() + 30 * DAY_MS);
	const [row] = await db
		.insert(schema.sessions)
		.values({ id, userId, expiresAt, twoFactorVerified })
		.returning();
	return row;
}

export async function validateSessionToken(token: string): Promise<SessionValidationResult> {
	const id = tokenToId(token);
	const [row] = await db
		.select({ session: schema.sessions, user: schema.users })
		.from(schema.sessions)
		.innerJoin(schema.users, eq(schema.sessions.userId, schema.users.id))
		.where(eq(schema.sessions.id, id));
	if (!row) return { session: null, user: null };

	const { session, user } = row;
	if (Date.now() >= session.expiresAt.getTime()) {
		await db.delete(schema.sessions).where(eq(schema.sessions.id, session.id));
		return { session: null, user: null };
	}
	// Sliding expiry: extend when within 15 days of expiry.
	if (Date.now() >= session.expiresAt.getTime() - 15 * DAY_MS) {
		session.expiresAt = new Date(Date.now() + 30 * DAY_MS);
		await db
			.update(schema.sessions)
			.set({ expiresAt: session.expiresAt })
			.where(eq(schema.sessions.id, session.id));
	}
	return { session, user };
}

export async function invalidateSession(sessionId: string): Promise<void> {
	await db.delete(schema.sessions).where(eq(schema.sessions.id, sessionId));
}

export async function markSessionTwoFactorVerified(sessionId: string): Promise<void> {
	await db
		.update(schema.sessions)
		.set({ twoFactorVerified: true })
		.where(eq(schema.sessions.id, sessionId));
}

export function setSessionTokenCookie(event: RequestEvent, token: string, expiresAt: Date): void {
	event.cookies.set(sessionCookieName, token, {
		httpOnly: true,
		sameSite: "lax",
		expires: expiresAt,
		path: "/",
		secure: !import.meta.env.DEV
	});
}

export function deleteSessionTokenCookie(event: RequestEvent): void {
	event.cookies.delete(sessionCookieName, { path: "/" });
}
