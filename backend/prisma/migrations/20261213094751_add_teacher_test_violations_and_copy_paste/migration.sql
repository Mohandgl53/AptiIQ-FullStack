-- AlterEnum
ALTER TYPE "ViolationType" ADD VALUE 'COPY_PASTE';

-- AlterTable
ALTER TABLE "test_submissions" ADD COLUMN     "auto_submitted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "violation_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "violations" JSONB;
