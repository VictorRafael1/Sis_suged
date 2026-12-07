-- AlterTable
ALTER TABLE "Kit" ADD COLUMN "code" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Kit_code_key" ON "Kit"("code");
