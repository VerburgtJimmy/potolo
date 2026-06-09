// Schema source of truth (TS). `npm run db:generate` diffs this into SQL
// migrations in ./drizzle; `npm run db:migrate` applies them. One Postgres for
// app data AND analytics (ADR-0002). The Go ingest service writes events_raw via
// COPY — it reads these tables but does not own them.

import {
	pgTable,
	uuid,
	text,
	timestamp,
	boolean,
	bigint,
	doublePrecision,
	date,
	index,
	primaryKey
} from "drizzle-orm/pg-core";

// ── Paying side ──────────────────────────────────────────────
export const accounts = pgTable("accounts", {
	id: uuid("id").primaryKey().defaultRandom(),
	plan: text("plan").notNull().default("standard"), // standard | pro
	status: text("status").notNull().default("active"),
	// Billing (Polar). The account id is used as Polar's external customer id.
	subscriptionStatus: text("subscription_status").notNull().default("none"), // none | active | past_due | canceled
	polarSubscriptionId: text("polar_subscription_id"),
	currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
	usageReportedDate: date("usage_reported_date"), // last day reported to Polar's meter
	createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

export const users = pgTable("users", {
	id: uuid("id").primaryKey().defaultRandom(),
	accountId: uuid("account_id")
		.notNull()
		.references(() => accounts.id, { onDelete: "cascade" }),
	email: text("email").notNull().unique(),
	passwordHash: text("password_hash").notNull(), // argon2id
	totpKey: text("totp_key"), // base64 TOTP secret; null until enrolled
	twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
	recoveryCodes: text("recovery_codes").array(), // sha256-hashed
	emailVerified: boolean("email_verified").notNull().default(false),
	createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

// Single-use, hashed tokens for password reset + email verification.
export const authTokens = pgTable(
	"auth_tokens",
	{
		id: text("id").primaryKey(), // sha256(token)
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		purpose: text("purpose").notNull(), // 'password_reset' | 'email_verify'
		expiresAt: timestamp("expires_at", { withTimezone: true }).notNull()
	},
	(t) => [index("auth_tokens_user_idx").on(t.userId)]
);

export const sessions = pgTable(
	"sessions",
	{
		id: text("id").primaryKey(), // opaque session token id
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
		twoFactorVerified: boolean("two_factor_verified").notNull().default(false)
	},
	(t) => [index("sessions_user_idx").on(t.userId)]
);

// ── Tracked side ─────────────────────────────────────────────
export const sites = pgTable(
	"sites",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		accountId: uuid("account_id")
			.notNull()
			.references(() => accounts.id, { onDelete: "cascade" }),
		domain: text("domain").notNull().unique(),
		name: text("name"),
		isPublic: boolean("is_public").notNull().default(false),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
	},
	(t) => [index("sites_account_idx").on(t.accountId)]
);

// User-defined conversion funnels: an ordered list of pathname steps. Results are
// computed on the fly from events_raw, within-day (visitor_hash rotates daily, so
// funnels are inherently within-visit — privacy-safe by design, ADR-0001).
export const funnels = pgTable(
	"funnels",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		siteId: uuid("site_id")
			.notNull()
			.references(() => sites.id, { onDelete: "cascade" }),
		name: text("name").notNull(),
		steps: text("steps").array().notNull(), // ordered pathnames
		createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
	},
	(t) => [index("funnels_site_idx").on(t.siteId)]
);

// Raw events: written by the Go ingest service via COPY (ADR-0003). Pruned after
// the Retention window; the rollups below capture them permanently.
export const eventsRaw = pgTable(
	"events_raw",
	{
		id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity(),
		siteId: uuid("site_id")
			.notNull()
			.references(() => sites.id, { onDelete: "cascade" }),
		ts: timestamp("ts", { withTimezone: true }).notNull().defaultNow(),
		visitorHash: text("visitor_hash").notNull(), // daily-rotating, not reversible
		// Event name: "pageview" (default) or a Web Vital ("lcp" | "cls" | "inp"); the
		// extensible hook for custom events later. `value` carries the metric (ms, or the
		// unitless CLS score) for non-pageview events. Pageview queries filter eventType.
		eventType: text("event_type").notNull().default("pageview"),
		value: doublePrecision("value"), // null for pageviews
		pathname: text("pathname").notNull().default(""),
		referrerHost: text("referrer_host").notNull().default(""),
		country: text("country").notNull().default(""),
		browser: text("browser").notNull().default(""),
		os: text("os").notNull().default(""),
		device: text("device").notNull().default(""),
		utmSource: text("utm_source").notNull().default(""),
		utmMedium: text("utm_medium").notNull().default(""),
		utmCampaign: text("utm_campaign").notNull().default("")
	},
	(t) => [
		index("events_raw_site_ts_idx").on(t.siteId, t.ts), // realtime + drill-down
		index("events_raw_ts_idx").on(t.ts) // retention pruning
	]
);

// ── Rollups (permanent, no PII) ──────────────────────────────
export const statsDaily = pgTable(
	"stats_daily",
	{
		siteId: uuid("site_id")
			.notNull()
			.references(() => sites.id, { onDelete: "cascade" }),
		day: date("day").notNull(),
		pageviews: bigint("pageviews", { mode: "number" }).notNull().default(0),
		visitors: bigint("visitors", { mode: "number" }).notNull().default(0),
		// Sessionization (within-day per visitor): a "visit" == a visitor's day. bounces =
		// visits with a single pageview; totalDuration = Σ(last−first pageview) seconds.
		// Avg visit duration = totalDuration/visitors; bounce rate = bounces/visitors.
		bounces: bigint("bounces", { mode: "number" }).notNull().default(0),
		totalDuration: bigint("total_duration", { mode: "number" }).notNull().default(0)
	},
	(t) => [primaryKey({ columns: [t.siteId, t.day] })]
);

// Daily breakdown per dimension (pathname, referrer_host, country, browser, ...).
export const statsDailyDim = pgTable(
	"stats_daily_dim",
	{
		siteId: uuid("site_id")
			.notNull()
			.references(() => sites.id, { onDelete: "cascade" }),
		day: date("day").notNull(),
		dimension: text("dimension").notNull(),
		value: text("value").notNull(),
		pageviews: bigint("pageviews", { mode: "number" }).notNull().default(0),
		visitors: bigint("visitors", { mode: "number" }).notNull().default(0)
	},
	(t) => [
		primaryKey({ columns: [t.siteId, t.day, t.dimension, t.value] }),
		index("stats_daily_dim_lookup_idx").on(t.siteId, t.dimension, t.day)
	]
);
