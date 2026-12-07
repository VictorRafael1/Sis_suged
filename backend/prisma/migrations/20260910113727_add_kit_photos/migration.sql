-- CreateTable
CREATE TABLE "KitPhoto" (
    "id" TEXT NOT NULL,
    "kitId" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "uploadedBy" TEXT,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KitPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "KitPhoto_kitId_idx" ON "KitPhoto"("kitId");

-- CreateIndex
CREATE INDEX "Equipment_kitId_idx" ON "Equipment"("kitId");

-- CreateIndex
CREATE INDEX "Equipment_kitModelId_idx" ON "Equipment"("kitModelId");

-- CreateIndex
CREATE INDEX "Kit_schoolId_idx" ON "Kit"("schoolId");

-- CreateIndex
CREATE INDEX "Kit_kitModelId_idx" ON "Kit"("kitModelId");

-- CreateIndex
CREATE INDEX "TransferRecord_kitId_idx" ON "TransferRecord"("kitId");

-- CreateIndex
CREATE INDEX "TransferRecord_fromSchoolId_idx" ON "TransferRecord"("fromSchoolId");

-- CreateIndex
CREATE INDEX "TransferRecord_toSchoolId_idx" ON "TransferRecord"("toSchoolId");

-- CreateIndex
CREATE INDEX "TransferRecord_transferDate_idx" ON "TransferRecord"("transferDate");

-- AddForeignKey
ALTER TABLE "KitPhoto" ADD CONSTRAINT "KitPhoto_kitId_fkey" FOREIGN KEY ("kitId") REFERENCES "Kit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
