CREATE TABLE `account` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`user_id` text NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` integer,
	`refresh_token_expires_at` integer,
	`scope` text,
	`password` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `account_userId_idx` ON `account` (`user_id`);--> statement-breakpoint
CREATE TABLE `session` (
	`id` text PRIMARY KEY NOT NULL,
	`expires_at` integer NOT NULL,
	`token` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`user_id` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_token_unique` ON `session` (`token`);--> statement-breakpoint
CREATE INDEX `session_userId_idx` ON `session` (`user_id`);--> statement-breakpoint
CREATE TABLE `user` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`email_verified` integer DEFAULT false NOT NULL,
	`image` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`surname` text DEFAULT '' NOT NULL,
	`role` text DEFAULT 'member' NOT NULL,
	`account_status` text DEFAULT 'PENDING' NOT NULL,
	`approved_at` integer,
	`approved_by` text,
	`terms_accepted_at` integer,
	`photo_consent` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`approved_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_email_unique` ON `user` (`email`);--> statement-breakpoint
CREATE TABLE `verification` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `verification_identifier_idx` ON `verification` (`identifier`);--> statement-breakpoint
CREATE TABLE `club_instrument` (
	`id` text PRIMARY KEY NOT NULL,
	`category_id` text NOT NULL,
	`quantity` integer NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `instrument_category`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "club_instrument_quantity_min" CHECK("club_instrument"."quantity" >= 1)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `club_instrument_category_unique` ON `club_instrument` (`category_id`);--> statement-breakpoint
CREATE TABLE `instrument_category` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`active` integer DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `instrument_category_name_unique` ON `instrument_category` (lower("name"));--> statement-breakpoint
CREATE TABLE `member_instrument` (
	`user_id` text NOT NULL,
	`category_id` text NOT NULL,
	PRIMARY KEY(`user_id`, `category_id`),
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `instrument_category`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `song` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`artist` text NOT NULL,
	`album` text,
	`genre` text,
	`cover_url` text,
	`external_source` text,
	`external_id` text,
	`link` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `song_external_unique` ON `song` (`external_source`,`external_id`);--> statement-breakpoint
CREATE TABLE `song_suggestion` (
	`id` text PRIMARY KEY NOT NULL,
	`song_id` text NOT NULL,
	`suggested_by` text,
	`suggested_at` integer NOT NULL,
	FOREIGN KEY (`song_id`) REFERENCES `song`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`suggested_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `song_suggestion_song_unique` ON `song_suggestion` (`song_id`);--> statement-breakpoint
CREATE TABLE `song_vote` (
	`user_id` text NOT NULL,
	`suggestion_id` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`user_id`, `suggestion_id`),
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`suggestion_id`) REFERENCES `song_suggestion`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `jam_session` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`theme` text,
	`description` text,
	`starts_at` integer NOT NULL,
	`venue` text NOT NULL,
	`venue_short` text NOT NULL,
	`listener_capacity` integer NOT NULL,
	`status` text DEFAULT 'DRAFT' NOT NULL,
	`manager_id` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`manager_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `setlist_item` (
	`id` text PRIMARY KEY NOT NULL,
	`session_id` text NOT NULL,
	`song_id` text NOT NULL,
	`position` integer NOT NULL,
	`song_key` text,
	`tempo` integer,
	`note` text,
	FOREIGN KEY (`session_id`) REFERENCES `jam_session`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`song_id`) REFERENCES `song`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `setlist_item_session_song_unique` ON `setlist_item` (`session_id`,`song_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `setlist_item_session_position_unique` ON `setlist_item` (`session_id`,`position`);--> statement-breakpoint
CREATE TABLE `slot` (
	`id` text PRIMARY KEY NOT NULL,
	`setlist_item_id` text NOT NULL,
	`category_id` text NOT NULL,
	`capacity` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`setlist_item_id`) REFERENCES `setlist_item`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `instrument_category`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "slot_capacity_min" CHECK("slot"."capacity" >= 1)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `slot_setlist_item_category_unique` ON `slot` (`setlist_item_id`,`category_id`);--> statement-breakpoint
CREATE TABLE `performer_signup` (
	`id` text PRIMARY KEY NOT NULL,
	`slot_id` text NOT NULL,
	`user_id` text NOT NULL,
	`position` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`slot_id`) REFERENCES `slot`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `performer_signup_slot_user_unique` ON `performer_signup` (`slot_id`,`user_id`);--> statement-breakpoint
CREATE TABLE `listener_registration` (
	`session_id` text NOT NULL,
	`user_id` text NOT NULL,
	`position` integer NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`session_id`, `user_id`),
	FOREIGN KEY (`session_id`) REFERENCES `jam_session`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
