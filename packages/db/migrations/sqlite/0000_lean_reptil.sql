CREATE TABLE `downloads` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`url` text NOT NULL,
	`title` text,
	`status` text DEFAULT 'queued' NOT NULL,
	`storage_key` text,
	`error` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `downloads_owner_idx` ON `downloads` (`owner_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `downloads_status_idx` ON `downloads` (`status`,`created_at`);--> statement-breakpoint
CREATE TABLE `settings` (
	`owner_id` text NOT NULL,
	`key` text NOT NULL,
	`value` text NOT NULL,
	PRIMARY KEY(`owner_id`, `key`)
);
