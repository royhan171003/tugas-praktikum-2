/*
  Warnings:

  - Added the required column `discount` to the `vouchers` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `orders` ADD COLUMN `total` DOUBLE NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `vouchers` ADD COLUMN `discount` DOUBLE NOT NULL;
