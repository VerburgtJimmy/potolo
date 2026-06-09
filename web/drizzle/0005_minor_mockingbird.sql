ALTER TABLE "events_raw" ADD COLUMN "event_type" text DEFAULT 'pageview' NOT NULL;--> statement-breakpoint
ALTER TABLE "events_raw" ADD COLUMN "value" double precision;