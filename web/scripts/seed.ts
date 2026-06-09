// Seed a dev account + site. Run: npm run db:seed
// Uses its own DB client (not src/lib/server/db, which depends on SvelteKit's $env).
import "dotenv/config";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { eq } from "drizzle-orm";
import * as schema from "../src/lib/server/db/schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL not set (see web/.env)");

const domain = process.env.SEED_DOMAIN ?? "localhost";
const client = postgres(url);
const db = drizzle(client, { schema });

const existing = await db.select().from(schema.sites).where(eq(schema.sites.domain, domain)).limit(1);

if (existing.length) {
	console.log(`site "${domain}" already exists (${existing[0].id})`);
} else {
	const [account] = await db.insert(schema.accounts).values({}).returning();
	const [site] = await db
		.insert(schema.sites)
		.values({ accountId: account.id, domain, name: domain })
		.returning();
	console.log(`seeded account ${account.id} + site ${site.id} (${site.domain})`);
}

await client.end();
