ALTER TABLE "stats_daily" ADD COLUMN "bounces" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "stats_daily" ADD COLUMN "total_duration" bigint DEFAULT 0 NOT NULL;