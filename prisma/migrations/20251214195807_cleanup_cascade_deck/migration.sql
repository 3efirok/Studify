-- AlterEnum
ALTER TYPE "StudySessionType" ADD VALUE 'TEST_FLASH';

-- CreateTable
CREATE TABLE "SessionFlashQuestion" (
    "id" SERIAL NOT NULL,
    "sessionId" INTEGER NOT NULL,
    "cardId" INTEGER NOT NULL,
    "prompt" TEXT NOT NULL,
    "options" JSONB NOT NULL,
    "correctIndex" INTEGER NOT NULL,
    "order" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SessionFlashQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlashTestAnswer" (
    "id" SERIAL NOT NULL,
    "sessionId" INTEGER NOT NULL,
    "cardId" INTEGER NOT NULL,
    "selectedIndex" INTEGER NOT NULL,
    "isCorrect" BOOLEAN NOT NULL,
    "answeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FlashTestAnswer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SessionFlashQuestion_sessionId_order_idx" ON "SessionFlashQuestion"("sessionId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "SessionFlashQuestion_sessionId_cardId_key" ON "SessionFlashQuestion"("sessionId", "cardId");

-- CreateIndex
CREATE UNIQUE INDEX "FlashTestAnswer_sessionId_cardId_key" ON "FlashTestAnswer"("sessionId", "cardId");

-- AddForeignKey
ALTER TABLE "SessionFlashQuestion" ADD CONSTRAINT "SessionFlashQuestion_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "StudySession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionFlashQuestion" ADD CONSTRAINT "SessionFlashQuestion_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlashTestAnswer" ADD CONSTRAINT "FlashTestAnswer_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "StudySession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlashTestAnswer" ADD CONSTRAINT "FlashTestAnswer_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlashTestAnswer" ADD CONSTRAINT "FlashTestAnswer_sessionId_cardId_fkey" FOREIGN KEY ("sessionId", "cardId") REFERENCES "SessionFlashQuestion"("sessionId", "cardId") ON DELETE CASCADE ON UPDATE CASCADE;
