-- CreateEnum
CREATE TYPE "TopicPriority" AS ENUM ('CORE', 'NEXT', 'EXAM_SPECIFIC');

-- CreateEnum
CREATE TYPE "TopicLinkType" AS ENUM ('CROSS_REFERENCE', 'RELATED', 'PREREQUISITE');

-- CreateEnum
CREATE TYPE "TestScopeType" AS ENUM ('DOMAIN', 'UNIT', 'TOPIC', 'TOPICS', 'LEGACY_CHAPTER', 'ALL');

-- AlterTable
ALTER TABLE "lessons" ADD COLUMN     "topic_id" TEXT,
ADD COLUMN     "topic_order_index" INTEGER;

-- AlterTable
ALTER TABLE "questions" ADD COLUMN     "topic_id" TEXT;

-- AlterTable
ALTER TABLE "subjects" ADD COLUMN     "curriculum_key" TEXT,
ADD COLUMN     "display_name" TEXT;

-- AlterTable
ALTER TABLE "test_answers" ADD COLUMN     "topic_id" TEXT,
ADD COLUMN     "topic_name_snapshot" TEXT;

-- AlterTable
ALTER TABLE "tests" ADD COLUMN     "scope_name_snapshot" TEXT,
ADD COLUMN     "scope_type" "TestScopeType",
ADD COLUMN     "scope_unit_id" TEXT;

-- CreateTable
CREATE TABLE "curriculum_units" (
    "id" TEXT NOT NULL,
    "subject_id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "order_index" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "curriculum_units_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "topics" (
    "id" TEXT NOT NULL,
    "unit_id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "priority" "TopicPriority" NOT NULL,
    "order_index" INTEGER NOT NULL,
    "is_optional" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "topics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "topic_aliases" (
    "id" TEXT NOT NULL,
    "topic_id" TEXT NOT NULL,
    "alias" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "topic_aliases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "topic_links" (
    "from_topic_id" TEXT NOT NULL,
    "to_topic_id" TEXT NOT NULL,
    "link_type" "TopicLinkType" NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "topic_links_pkey" PRIMARY KEY ("from_topic_id","to_topic_id","link_type")
);

-- CreateTable
CREATE TABLE "chapter_topics" (
    "chapter_id" TEXT NOT NULL,
    "topic_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chapter_topics_pkey" PRIMARY KEY ("chapter_id","topic_id")
);

-- CreateTable
CREATE TABLE "test_scope_topics" (
    "test_id" TEXT NOT NULL,
    "topic_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "test_scope_topics_pkey" PRIMARY KEY ("test_id","topic_id")
);

-- CreateIndex
CREATE INDEX "curriculum_units_subject_id_is_active_order_index_idx" ON "curriculum_units"("subject_id", "is_active", "order_index");

-- CreateIndex
CREATE UNIQUE INDEX "curriculum_units_subject_id_key_key" ON "curriculum_units"("subject_id", "key");

-- CreateIndex
CREATE UNIQUE INDEX "curriculum_units_subject_id_order_index_key" ON "curriculum_units"("subject_id", "order_index");

-- CreateIndex
CREATE INDEX "topics_unit_id_is_active_order_index_idx" ON "topics"("unit_id", "is_active", "order_index");

-- CreateIndex
CREATE UNIQUE INDEX "topics_unit_id_key_key" ON "topics"("unit_id", "key");

-- CreateIndex
CREATE UNIQUE INDEX "topics_unit_id_order_index_key" ON "topics"("unit_id", "order_index");

-- CreateIndex
CREATE INDEX "topic_aliases_alias_idx" ON "topic_aliases"("alias");

-- CreateIndex
CREATE UNIQUE INDEX "topic_aliases_topic_id_alias_key" ON "topic_aliases"("topic_id", "alias");

-- CreateIndex
CREATE INDEX "topic_links_to_topic_id_idx" ON "topic_links"("to_topic_id");

-- CreateIndex
CREATE INDEX "chapter_topics_topic_id_idx" ON "chapter_topics"("topic_id");

-- CreateIndex
CREATE INDEX "test_scope_topics_topic_id_idx" ON "test_scope_topics"("topic_id");

-- CreateIndex
CREATE INDEX "lessons_topic_id_topic_order_index_idx" ON "lessons"("topic_id", "topic_order_index");

-- CreateIndex
CREATE UNIQUE INDEX "lessons_topic_id_topic_order_index_key" ON "lessons"("topic_id", "topic_order_index");

-- CreateIndex
CREATE INDEX "questions_topic_id_idx" ON "questions"("topic_id");

-- CreateIndex
CREATE UNIQUE INDEX "subjects_curriculum_key_key" ON "subjects"("curriculum_key");

-- AddForeignKey
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "topics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "topics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tests" ADD CONSTRAINT "tests_scope_unit_id_fkey" FOREIGN KEY ("scope_unit_id") REFERENCES "curriculum_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_answers" ADD CONSTRAINT "test_answers_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "topics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "curriculum_units" ADD CONSTRAINT "curriculum_units_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "topics" ADD CONSTRAINT "topics_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "curriculum_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "topic_aliases" ADD CONSTRAINT "topic_aliases_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "topics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "topic_links" ADD CONSTRAINT "topic_links_from_topic_id_fkey" FOREIGN KEY ("from_topic_id") REFERENCES "topics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "topic_links" ADD CONSTRAINT "topic_links_to_topic_id_fkey" FOREIGN KEY ("to_topic_id") REFERENCES "topics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chapter_topics" ADD CONSTRAINT "chapter_topics_chapter_id_fkey" FOREIGN KEY ("chapter_id") REFERENCES "chapters"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chapter_topics" ADD CONSTRAINT "chapter_topics_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "topics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_scope_topics" ADD CONSTRAINT "test_scope_topics_test_id_fkey" FOREIGN KEY ("test_id") REFERENCES "tests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_scope_topics" ADD CONSTRAINT "test_scope_topics_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "topics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- Keep lesson Topic assignments and their within-Topic ordering consistent.
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_topic_order_shape_check" CHECK (
  ("topic_id" IS NULL AND "topic_order_index" IS NULL) OR
  ("topic_id" IS NOT NULL AND "topic_order_index" IS NOT NULL)
);

-- Topic links must connect distinct canonical Topics.
ALTER TABLE "topic_links" ADD CONSTRAINT "topic_links_no_self_link_check" CHECK ("from_topic_id" <> "to_topic_id");

-- Enforce the mutually exclusive local fields for each new test scope. Historical rows keep NULL scope_type.
ALTER TABLE "tests" ADD CONSTRAINT "tests_scope_shape_check" CHECK (
  ("scope_type" IS NULL AND "scope_unit_id" IS NULL) OR
  ("scope_type" = 'DOMAIN' AND "subject_id" IS NOT NULL AND "chapter_id" IS NULL AND "scope_unit_id" IS NULL) OR
  ("scope_type" = 'UNIT' AND "subject_id" IS NULL AND "chapter_id" IS NULL AND "scope_unit_id" IS NOT NULL) OR
  ("scope_type" IN ('TOPIC', 'TOPICS') AND "subject_id" IS NULL AND "chapter_id" IS NULL AND "scope_unit_id" IS NULL) OR
  ("scope_type" = 'LEGACY_CHAPTER' AND "subject_id" IS NOT NULL AND "chapter_id" IS NOT NULL AND "scope_unit_id" IS NULL) OR
  ("scope_type" = 'ALL' AND "subject_id" IS NULL AND "chapter_id" IS NULL AND "scope_unit_id" IS NULL)
);
