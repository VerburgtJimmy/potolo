// Fill a site with realistic ~90-day demo data so the dashboard renders fully.
// Re-runnable (wipes the site's data first). Run:
//   DEMO_DOMAIN=yourdomain.com npm run seed:demo   (defaults to "localhost")
import "dotenv/config";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL not set (web/.env)");
const domain = process.env.DEMO_DOMAIN ?? "localhost";
const days = Number(process.env.DEMO_DAYS ?? "90");
const sql = postgres(url);

const [site] = await sql<{ id: string }[]>`SELECT id FROM sites WHERE domain = ${domain}`;
if (!site) {
	console.error(`No site "${domain}". Add it in the app first (or set DEMO_DOMAIN=<your domain>), then re-run.`);
	await sql.end();
	process.exit(1);
}

const rnd = (min: number, max: number) => Math.floor(min + Math.random() * (max - min + 1));
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const dayStr = (offset: number) => {
	const d = new Date();
	d.setUTCHours(0, 0, 0, 0);
	d.setUTCDate(d.getUTCDate() - offset);
	return d.toISOString().slice(0, 10);
};

const pages = ["/", "/pricing", "/blog/launch", "/docs", "/features", "/about"];
const referrers = ["google.com", "news.ycombinator.com", "x.com", "github.com", "reddit.com"];
const countries = ["US", "NL", "DE", "GB", "FR", "CA", "AU", "SE"];
const browsers = ["Chrome", "Safari", "Firefox", "Edge"];
const oses = ["macOS", "Windows", "iOS", "Android", "Linux"];
const devices = ["Desktop", "Mobile", "Tablet"];
const utms = ["newsletter", "twitter", "producthunt"];

await sql`DELETE FROM stats_daily WHERE site_id = ${site.id}`;
await sql`DELETE FROM stats_daily_dim WHERE site_id = ${site.id}`;
await sql`DELETE FROM events_raw WHERE site_id = ${site.id}`;

type Daily = { site_id: string; day: string; pageviews: number; visitors: number };
type DailyTop = Daily & { bounces: number; total_duration: number };
type Dim = Daily & { dimension: string; value: string };

const daily: DailyTop[] = [];
const dims: Dim[] = [];

function distribute(day: string, dimension: string, values: string[], total: number) {
	let remaining = total;
	values.forEach((value, k) => {
		const isLast = k === values.length - 1;
		const share = k === 0 ? 0.4 : k === 1 ? 0.22 : 0.38 / Math.max(1, values.length - 2);
		const pv = isLast ? remaining : Math.min(remaining, Math.round(total * share));
		remaining -= pv;
		if (pv > 0) dims.push({ site_id: site.id, day, dimension, value, pageviews: pv, visitors: Math.round(pv * 0.62) });
	});
}

for (let i = days - 1; i >= 0; i--) {
	const day = dayStr(i);
	const wave = 1 + 0.4 * Math.sin(i / 7) + 0.2 * Math.sin(i / 30);
	const pv = Math.max(8, Math.round(120 * wave) + rnd(-25, 25));
	const visitors = Math.max(5, Math.round(pv * 0.62));
	const bounces = Math.round(visitors * (0.45 + Math.random() * 0.2)); // ~45–65% bounce
	const total_duration = (visitors - bounces) * rnd(70, 160); // engaged visits ~70–160s
	daily.push({ site_id: site.id, day, pageviews: pv, visitors, bounces, total_duration });
	distribute(day, "pathname", pages, pv);
	distribute(day, "referrer_host", referrers, Math.round(pv * 0.8)); // ~20% direct
	distribute(day, "country", countries, pv);
	distribute(day, "browser", browsers, pv);
	distribute(day, "os", oses, pv);
	distribute(day, "device", devices, pv);
	distribute(day, "utm_source", utms, Math.round(pv * 0.3));
}

type Ev = {
	site_id: string;
	ts: Date;
	visitor_hash: string;
	event_type: string;
	value: number | null;
	pathname: string;
	referrer_host: string;
	country: string;
	browser: string;
	os: string;
	device: string;
	utm_source: string;
};
const events: Ev[] = [];

// Recent pageviews (drive the Recent table).
for (let k = 0; k < 40; k++) {
	events.push({
		site_id: site.id,
		ts: new Date(Date.now() - rnd(0, 29) * 60000 - rnd(0, 59) * 1000),
		visitor_hash: "demo" + rnd(1, 25),
		event_type: "pageview",
		value: null,
		pathname: pick(pages),
		referrer_host: Math.random() < 0.6 ? pick(referrers) : "",
		country: pick(countries),
		browser: pick(browsers),
		os: pick(oses),
		device: pick(devices),
		utm_source: Math.random() < 0.3 ? pick(utms) : ""
	});
}

// Web Vitals (LCP/CLS/INP) across the window — Mobile runs slower so segment filters differ.
let vitalCount = 0;
for (let i = 0; i < days; i++) {
	const base = new Date();
	base.setUTCHours(0, 0, 0, 0);
	base.setUTCDate(base.getUTCDate() - i);
	for (let j = 0, n = rnd(8, 16); j < n; j++) {
		const device = pick(devices);
		const slow = device === "Mobile" ? 1.7 : 1;
		const common = {
			site_id: site.id,
			ts: new Date(base.getTime() + rnd(0, 86399) * 1000),
			visitor_hash: `vit${i}-${j}`,
			pathname: pick(pages),
			referrer_host: "",
			country: pick(countries),
			browser: pick(browsers),
			os: pick(oses),
			device,
			utm_source: ""
		};
		events.push({ ...common, event_type: "lcp", value: Math.round((1500 + Math.random() * 2200) * slow) });
		events.push({ ...common, event_type: "cls", value: +(Math.random() * 0.22 * slow).toFixed(3) });
		events.push({ ...common, event_type: "inp", value: Math.round((80 + Math.random() * 260) * slow) });
		vitalCount += 3;
	}
}

async function chunked<T>(rows: T[], insert: (chunk: T[]) => Promise<unknown>, size = 1000) {
	for (let i = 0; i < rows.length; i += size) await insert(rows.slice(i, i + size));
}

await chunked(daily, (c) => sql`INSERT INTO stats_daily ${sql(c)}`);
await chunked(dims, (c) => sql`INSERT INTO stats_daily_dim ${sql(c)}`);
await chunked(events, (c) => sql`INSERT INTO events_raw ${sql(c)}`);

console.log(
	`demo data for "${domain}": ${daily.length} days · ${dims.length} dim rows · ${events.length - vitalCount} recent events · ${vitalCount} vital events`
);
await sql.end();
