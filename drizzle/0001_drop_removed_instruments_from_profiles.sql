-- Cleanup of removed instruments left in member profiles
DELETE FROM `member_instrument` WHERE `instrument_id` IN (SELECT `id` FROM `instrument` WHERE `active` = 0);
