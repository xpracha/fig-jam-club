-- A song's id in a music catalog means something only together with the
-- catalog, so deezer_id becomes the pair external_source + external_id.
-- Songs found on Deezer so far keep their id, with "deezer" as the source.
ALTER TABLE `song` ADD `external_source` text;--> statement-breakpoint
ALTER TABLE `song` ADD `external_id` text;--> statement-breakpoint
UPDATE `song` SET `external_source` = 'deezer', `external_id` = CAST(`deezer_id` AS TEXT) WHERE `deezer_id` IS NOT NULL;--> statement-breakpoint
DROP INDEX `song_deezer_id_unique`;--> statement-breakpoint
ALTER TABLE `song` DROP COLUMN `deezer_id`;--> statement-breakpoint
CREATE UNIQUE INDEX `song_external_unique` ON `song` (`external_source`,`external_id`);
