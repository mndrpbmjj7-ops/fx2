CREATE TABLE `fxLots` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`transactionDate` varchar(10) NOT NULL,
	`usdSent` decimal(14,2) NOT NULL,
	`feeUsd` decimal(14,2) NOT NULL DEFAULT '0',
	`audReceived` decimal(14,2) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `fxLots_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `rateAlerts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`targetRate` decimal(6,4) NOT NULL,
	`direction` enum('above','below') NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`lastObservedRate` decimal(6,4),
	`triggeredAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `rateAlerts_id` PRIMARY KEY(`id`)
);
