// Anti-squatting: release domains added > 7 days ago that have NEVER received an
// event (added but never verified by installing the script). Sites with any data
// are never touched. Run daily via cron, or: npm run reap
import "dotenv/config";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL not set");
const sql = postgres(url);

const reaped = await sql<{ domain: string }[]>`
	DELETE FROM sites s
	WHERE s.created_at < now() - interval '7 days'
	  AND NOT EXISTS (SELECT 1 FROM events_raw e WHERE e.site_id = s.id)
	  AND NOT EXISTS (SELECT 1 FROM stats_daily d WHERE d.site_id = s.id)
	RETURNING s.domain`;

console.log(
	`released ${reaped.length} unverified site(s)` +
		(reaped.length ? ": " + reaped.map((r) => r.domain).join(", ") : "")
);
await sql.end();
