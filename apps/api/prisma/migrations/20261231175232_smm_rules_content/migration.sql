-- CreateEnum
CREATE TYPE "ContentType" AS ENUM ('BLOG', 'RESOURCE');

-- CreateEnum
CREATE TYPE "ContentSource" AS ENUM ('WEBHOOK', 'MANUAL');

-- CreateEnum
CREATE TYPE "ContentStatus" AS ENUM ('PENDING', 'PROCESSED', 'SKIPPED', 'FAILED');

-- CreateEnum
CREATE TYPE "RuleMatchMode" AS ENUM ('ANY', 'ALL');

-- CreateEnum
CREATE TYPE "ScheduleStrategy" AS ENUM ('IMMEDIATE', 'DELAY', 'FIXED_TIME');

-- CreateEnum
CREATE TYPE "SmmPostSource" AS ENUM ('MANUAL', 'AUTO_RULE');

-- AlterTable
ALTER TABLE "SmmPost" ADD COLUMN     "contentItemId" UUID,
ADD COLUMN     "idempotencyKey" TEXT,
ADD COLUMN     "ruleId" UUID,
ADD COLUMN     "source" "SmmPostSource" NOT NULL DEFAULT 'MANUAL';

-- CreateTable
CREATE TABLE "ContentItem" (
    "id" UUID NOT NULL,
    "externalId" TEXT,
    "type" "ContentType" NOT NULL DEFAULT 'BLOG',
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "summary" TEXT,
    "bodyText" TEXT,
    "imageUrl" TEXT,
    "author" TEXT,
    "categories" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "source" "ContentSource" NOT NULL DEFAULT 'WEBHOOK',
    "status" "ContentStatus" NOT NULL DEFAULT 'PENDING',
    "skipReason" TEXT,
    "processedAt" TIMESTAMP(3),
    "rawPayload" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "metadata" JSONB,

    CONSTRAINT "ContentItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AutoPostRule" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "priority" INTEGER NOT NULL DEFAULT 100,
    "contentTypes" "ContentType"[] DEFAULT ARRAY[]::"ContentType"[],
    "categories" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "keywordInclude" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "keywordExclude" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "matchMode" "RuleMatchMode" NOT NULL DEFAULT 'ANY',
    "captionTemplate" TEXT NOT NULL DEFAULT '{{title}}',
    "hashtags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "includeLink" BOOLEAN NOT NULL DEFAULT true,
    "useFeaturedImage" BOOLEAN NOT NULL DEFAULT true,
    "scheduleStrategy" "ScheduleStrategy" NOT NULL DEFAULT 'IMMEDIATE',
    "delayMinutes" INTEGER,
    "fixedTimeOfDay" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "requireApproval" BOOLEAN NOT NULL DEFAULT false,
    "lastTriggeredAt" TIMESTAMP(3),
    "triggerCount" INTEGER NOT NULL DEFAULT 0,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "metadata" JSONB,

    CONSTRAINT "AutoPostRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AutoPostRuleTarget" (
    "id" UUID NOT NULL,
    "ruleId" UUID NOT NULL,
    "pageId" UUID NOT NULL,

    CONSTRAINT "AutoPostRuleTarget_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ContentItem_url_key" ON "ContentItem"("url");

-- CreateIndex
CREATE INDEX "ContentItem_status_idx" ON "ContentItem"("status");

-- CreateIndex
CREATE INDEX "ContentItem_type_publishedAt_idx" ON "ContentItem"("type", "publishedAt");

-- CreateIndex
CREATE INDEX "AutoPostRule_enabled_priority_idx" ON "AutoPostRule"("enabled", "priority");

-- CreateIndex
CREATE UNIQUE INDEX "AutoPostRuleTarget_ruleId_pageId_key" ON "AutoPostRuleTarget"("ruleId", "pageId");

-- CreateIndex
CREATE UNIQUE INDEX "SmmPost_idempotencyKey_key" ON "SmmPost"("idempotencyKey");

-- AddForeignKey
ALTER TABLE "AutoPostRule" ADD CONSTRAINT "AutoPostRule_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("userId") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AutoPostRuleTarget" ADD CONSTRAINT "AutoPostRuleTarget_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "AutoPostRule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AutoPostRuleTarget" ADD CONSTRAINT "AutoPostRuleTarget_pageId_fkey" FOREIGN KEY ("pageId") REFERENCES "SocialPage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SmmPost" ADD CONSTRAINT "SmmPost_contentItemId_fkey" FOREIGN KEY ("contentItemId") REFERENCES "ContentItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SmmPost" ADD CONSTRAINT "SmmPost_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "AutoPostRule"("id") ON DELETE SET NULL ON UPDATE CASCADE;

