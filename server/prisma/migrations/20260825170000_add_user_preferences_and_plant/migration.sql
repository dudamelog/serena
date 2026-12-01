-- AlterTable
ALTER TABLE `User`
    ADD COLUMN `includeMoodNotesInReports` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `tutorialCompleted` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `highContrast` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `colorVisionMode` VARCHAR(191) NOT NULL DEFAULT 'default',
    ADD COLUMN `largeText` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `termsAcceptedAt` DATETIME(3) NULL,
    ADD COLUMN `plantWater` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `plantFertilizer` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `plantStickers` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `plantGrowth` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `plantBloomed` BOOLEAN NOT NULL DEFAULT false;
