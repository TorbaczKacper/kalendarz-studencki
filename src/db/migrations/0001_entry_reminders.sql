ALTER TABLE `entries` ADD `reminders` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
UPDATE `entries` SET `reminders` = '["d7","d1","d0"]' WHERE `type` = 'egzamin';--> statement-breakpoint
UPDATE `entries` SET `reminders` = '["d3","d1","d0"]' WHERE `type` = 'kolokwium';--> statement-breakpoint
UPDATE `entries` SET `reminders` = '["d3","d1"]' WHERE `type` IN ('oddanie', 'zaliczenie');--> statement-breakpoint
UPDATE `entries` SET `reminders` = '["d0"]' WHERE `type` = 'zadanie';
