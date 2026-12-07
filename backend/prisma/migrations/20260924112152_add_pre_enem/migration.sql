-- AlterTable
ALTER TABLE "User" ADD COLUMN     "canManagePreEnem" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "PreEnemAcao" (
    "id" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "data" TIMESTAMP(3),
    "gre" TEXT,
    "municipio" TEXT,
    "alunosPresenciais" INTEGER,
    "dados" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PreEnemAcao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PreEnemAcao_tipo_idx" ON "PreEnemAcao"("tipo");

-- CreateIndex
CREATE INDEX "PreEnemAcao_data_idx" ON "PreEnemAcao"("data");
