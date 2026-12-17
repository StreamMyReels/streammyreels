CREATE TABLE "downloads" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"url" text NOT NULL,
	"title" text,
	"status" text DEFAULT 'queued' NOT NULL,
	"storage_key" text,
	"error" text,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"owner_id" text NOT NULL,
	"key" text NOT NULL,
	"value" text NOT NULL,
	CONSTRAINT "settings_owner_id_key_pk" PRIMARY KEY("owner_id","key")
);
--> statement-breakpoint
CREATE INDEX "downloads_owner_idx" ON "downloads" USING btree ("owner_id","created_at");--> statement-breakpoint
CREATE INDEX "downloads_status_idx" ON "downloads" USING btree ("status","created_at");