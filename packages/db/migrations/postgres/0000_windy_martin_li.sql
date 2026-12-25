CREATE TABLE "downloads" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"url" text NOT NULL,
	"title" text,
	"status" text DEFAULT 'queued' NOT NULL,
	"progress" integer DEFAULT 0 NOT NULL,
	"total_bytes" bigint,
	"seconds_left" integer,
	"channel" text,
	"duration" integer,
	"subscription_id" text,
	"watched_at" timestamp with time zone,
	"position" integer DEFAULT 0 NOT NULL,
	"version" integer,
	"replaces_id" text,
	"attempt" text,
	"chosen" boolean DEFAULT false NOT NULL,
	"source_checked_at" timestamp with time zone,
	"gone_at" timestamp with time zone,
	"storage_key" text,
	"error" text,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "list_items" (
	"list_id" text NOT NULL,
	"download_id" text NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "list_items_list_id_download_id_pk" PRIMARY KEY("list_id","download_id")
);
--> statement-breakpoint
CREATE TABLE "lists" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"owner_id" text NOT NULL,
	"key" text NOT NULL,
	"value" text NOT NULL,
	CONSTRAINT "settings_owner_id_key_pk" PRIMARY KEY("owner_id","key")
);
--> statement-breakpoint
CREATE TABLE "subscription_videos" (
	"subscription_id" text NOT NULL,
	"url" text NOT NULL,
	CONSTRAINT "subscription_videos_subscription_id_url_pk" PRIMARY KEY("subscription_id","url")
);
--> statement-breakpoint
CREATE TABLE "subscriptions" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"url" text NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"keep" integer,
	"followed" boolean NOT NULL,
	"paused" boolean DEFAULT false NOT NULL,
	"revision" integer DEFAULT 0 NOT NULL,
	"error" text,
	"checked_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transcripts" (
	"download_id" text PRIMARY KEY NOT NULL,
	"lines" text NOT NULL,
	"words" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "downloads" ADD CONSTRAINT "downloads_subscription_id_subscriptions_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "public"."subscriptions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "list_items" ADD CONSTRAINT "list_items_list_id_lists_id_fk" FOREIGN KEY ("list_id") REFERENCES "public"."lists"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "list_items" ADD CONSTRAINT "list_items_download_id_downloads_id_fk" FOREIGN KEY ("download_id") REFERENCES "public"."downloads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscription_videos" ADD CONSTRAINT "subscription_videos_subscription_id_subscriptions_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "public"."subscriptions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transcripts" ADD CONSTRAINT "transcripts_download_id_downloads_id_fk" FOREIGN KEY ("download_id") REFERENCES "public"."downloads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "downloads_owner_idx" ON "downloads" USING btree ("owner_id","created_at");--> statement-breakpoint
CREATE INDEX "downloads_url_idx" ON "downloads" USING btree ("owner_id","url");--> statement-breakpoint
CREATE INDEX "downloads_status_idx" ON "downloads" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "list_items_download_idx" ON "list_items" USING btree ("download_id");--> statement-breakpoint
CREATE INDEX "lists_owner_idx" ON "lists" USING btree ("owner_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "subscriptions_url_idx" ON "subscriptions" USING btree ("owner_id","url");