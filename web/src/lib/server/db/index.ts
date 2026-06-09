import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "$env/dynamic/private";
import * as schema from "./schema";

// Single Postgres connection for app data AND analytics rollups (ADR-0002).
// The Go ingest service writes raw events; the dashboard reads (typed) here.
const url = env.DATABASE_URL;
if (!url) {
	throw new Error("DATABASE_URL is not set (see web/.env.example)");
}

const client = postgres(url, { max: 10, idle_timeout: 20, connect_timeout: 10 });

export const db = drizzle(client, { schema });
export const sqlClient = client; // raw postgres-js, for analytical/bucketed queries
export { schema };
