/*
  Warnings:

  - A unique constraint covering the columns `[name]` on the table `BabyName` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX `BabyName_name_key` ON `BabyName`(`name`);
