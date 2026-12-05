-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "CriteriaType" ADD VALUE 'STREAK_30';
ALTER TYPE "CriteriaType" ADD VALUE 'TESTS_10';
ALTER TYPE "CriteriaType" ADD VALUE 'TESTS_50';
ALTER TYPE "CriteriaType" ADD VALUE 'HIGH_SCORER';
ALTER TYPE "CriteriaType" ADD VALUE 'FAST_LEARNER';
