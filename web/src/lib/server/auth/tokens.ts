import { sha256 } from "@oslojs/crypto/sha2";
import { encodeBase32LowerCaseNoPadding, encodeHexLowerCase } from "@oslojs/encoding";
import { and, eq } from "drizzle-orm";
import { db, schema } from "$lib/server/db";

export type TokenPurpose = "password_reset" | "email_verify";

const HOUR_MS = 1000 * 60 * 60;

function tokenToId(token: string): string {
	return encodeHexLowerCase(sha256(new TextEncoder().encode(token)));
}

// Returns the raw token (goes in the emailed link); only its hash is stored.
export async function createAuthToken(
	userId: string,
	purpose: TokenPurpose,
	ttlHours = 1
): Promise<string> {
	const bytes = crypto.getRandomValues(new Uint8Array(32));
	const token = encodeBase32LowerCaseNoPadding(bytes);
	const id = tokenToId(token);
	const expiresAt = new Date(Date.now() + ttlHours * HOUR_MS);
	// One active token per (user, purpose).
	await db
		.delete(schema.authTokens)
		.where(and(eq(schema.authTokens.userId, userId), eq(schema.authTokens.purpose, purpose)));
	await db.insert(schema.authTokens).values({ id, userId, purpose, expiresAt });
	return token;
}

// Validates + consumes (single-use). Returns the userId, or null if invalid/expired.
export async function consumeAuthToken(
	token: string,
	purpose: TokenPurpose
): Promise<string | null> {
	const id = tokenToId(token);
	const [row] = await db.select().from(schema.authTokens).where(eq(schema.authTokens.id, id));
	if (!row || row.purpose !== purpose) return null;
	await db.delete(schema.authTokens).where(eq(schema.authTokens.id, id)); // consume
	if (Date.now() >= row.expiresAt.getTime()) return null;
	return row.userId;
}
