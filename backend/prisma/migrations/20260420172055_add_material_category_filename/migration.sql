-- CreateEnum
CREATE TYPE "MaterialCategory" AS ENUM ('NOTE', 'ANNOUNCEMENT');

-- AlterTable
ALTER TABLE "materials" ADD COLUMN     "category" "MaterialCategory" NOT NULL DEFAULT 'NOTE',
ADD COLUMN     "file_name" TEXT;

-- CreateIndex
CREATE INDEX "materials_category_idx" ON "materials"("category");
