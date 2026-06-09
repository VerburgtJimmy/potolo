// Report each account's events to Polar's meter. Idempotent per day via
// accounts.usage_reported_date. Run daily via cron, or: npm run meter
import "dotenv/config";
import postgres from "postgres";
import { Polar } from "@polar-sh/sdk";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL not set");

const accessToken = process.env.POLAR_ACCESS_TOKEN;
if (!accessToken) {
	console.log("POLAR_ACCESS_TOKEN unset — skipping usage report");
	process.exit(0);
}
const server: "sandbox" | "production" = process.env.POLAR_MODE === "production" ? "production" : "sandbox";

const sql = postgres(url);
const polar = new Polar({ accessToken, server });

const accounts = await sql<{ id: string; usage_reported_date: string | null }[]>`
	SELECT id, usage_reported_date FROM accounts WHERE subscription_status IN ('active', 'past_due')`;

let reported = 0;
for (const a of accounts) {
	// Complete days only (strictly before today, UTC), after the last reported day.
	const rows = await sql<{ events: number }[]>`
		SELECT COALESCE(SUM(sd.pageviews), 0)::int AS events
		FROM stats_daily sd
		JOIN sites s ON s.id = sd.site_id
		WHERE s.account_id = ${a.id}
		  AND sd.day < (now() AT TIME ZONE 'UTC')::date
		  ${a.usage_reported_date ? sql`AND sd.day > ${a.usage_reported_date}::date` : sql``}`;
	const events = rows[0]?.events ?? 0;
	if (events > 0) {
		await polar.events.ingest({
			events: [{ name: "pageview", externalCustomerId: a.id, metadata: { units: events } }]
		});
		reported++;
	}
	await sql`UPDATE accounts SET usage_reported_date = ((now() AT TIME ZONE 'UTC')::date - 1) WHERE id = ${a.id}`;
}

console.log(`usage reported for ${reported} of ${accounts.length} account(s)`);
await sql.end();
