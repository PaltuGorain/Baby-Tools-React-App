-- CreateTable
CREATE TABLE `BabyName` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nameId` INTEGER NULL,
    `name` VARCHAR(191) NOT NULL,
    `gender` VARCHAR(191) NULL,
    `startingAlphabet` VARCHAR(191) NULL,
    `nameLength` INTEGER NULL,
    `meaning` TEXT NULL,
    `origin` VARCHAR(191) NULL,
    `religion` VARCHAR(191) NULL,
    `modernTraditionalClassification` VARCHAR(191) NULL,
    `numerologyNumber` INTEGER NULL,
    `alternateSpellings` TEXT NULL,
    `sourceMethod` TEXT NULL,
    `dataQuality` VARCHAR(191) NULL,
    `reviewNotes` TEXT NULL,
    `slug` VARCHAR(191) NULL,
    `slug2` VARCHAR(191) NULL,
    `slug3` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `BabyName_nameId_key`(`nameId`),
    UNIQUE INDEX `BabyName_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
