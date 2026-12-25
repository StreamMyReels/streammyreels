CREATE TABLE `downloads` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`url` text NOT NULL,
	`title` text,
	`status` text DEFAULT 'queued' NOT NULL,
	`progress` integer DEFAULT 0 NOT NULL,
	`total_bytes` integer,
	`seconds_left` integer,
	`channel` text,
	`duration` integer,
	`subscription_id` text,
	`watched_at` integer,
	`position` integer DEFAULT 0 NOT NULL,
	`version` integer,
	`replaces_id` text,
	`attempt` text,
	`chosen` integer DEFAULT false NOT NULL,
	`source_checked_at` integer,
	`gone_at` integer,
	`storage_key` text,
	`error` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `downloads_owner_idx` ON `downloads` (`owner_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `downloads_url_idx` ON `downloads` (`owner_id`,`url`);--> statement-breakpoint
CREATE INDEX `downloads_status_idx` ON `downloads` (`status`,`created_at`);--> statement-breakpoint
CREATE TABLE `list_items` (
	`list_id` text NOT NULL,
	`download_id` text NOT NULL,
	`position` integer NOT NULL,
	PRIMARY KEY(`list_id`, `download_id`),
	FOREIGN KEY (`list_id`) REFERENCES `lists`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`download_id`) REFERENCES `downloads`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `list_items_download_idx` ON `list_items` (`download_id`);--> statement-breakpoint
CREATE TABLE `lists` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`name` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `lists_owner_idx` ON `lists` (`owner_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `settings` (
	`owner_id` text NOT NULL,
	`key` text NOT NULL,
	`value` text NOT NULL,
	PRIMARY KEY(`owner_id`, `key`)
);
--> statement-breakpoint
CREATE TABLE `subscription_videos` (
	`subscription_id` text NOT NULL,
	`url` text NOT NULL,
	PRIMARY KEY(`subscription_id`, `url`),
	FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `subscriptions` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`url` text NOT NULL,
	`kind` text NOT NULL,
	`title` text NOT NULL,
	`keep` integer,
	`followed` integer NOT NULL,
	`paused` integer DEFAULT false NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	`error` text,
	`checked_at` integer,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `subscriptions_url_idx` ON `subscriptions` (`owner_id`,`url`);--> statement-breakpoint
CREATE TABLE `transcripts` (
	`download_id` text PRIMARY KEY NOT NULL,
	`lines` text NOT NULL,
	`words` text NOT NULL,
	FOREIGN KEY (`download_id`) REFERENCES `downloads`(`id`) ON UPDATE no action ON DELETE cascade
);
