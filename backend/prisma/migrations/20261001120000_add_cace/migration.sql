-- AlterTable
ALTER TABLE "User" ADD COLUMN     "canManageCace" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "CaceConselho" (
    "id" TEXT NOT NULL,
    "inep" TEXT NOT NULL,
    "territorio" TEXT,
    "gre" TEXT,
    "municipio" TEXT,
    "entidade" TEXT NOT NULL,
    "assinatura" TEXT,
    "tesoureiro" TEXT,
    "ata" TEXT,
    "calendario" TEXT,
    "estudantes" INTEGER,
    "conselheiros" INTEGER,
    "adequacao" TEXT,
    "vigenciaFim" TIMESTAMP(3),
    "observacao" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CaceConselho_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CaceConselho_inep_key" ON "CaceConselho"("inep");

-- CreateIndex
CREATE INDEX "CaceConselho_gre_idx" ON "CaceConselho"("gre");

-- CreateIndex
CREATE INDEX "CaceConselho_territorio_idx" ON "CaceConselho"("territorio");

-- CreateIndex
CREATE INDEX "CaceConselho_vigenciaFim_idx" ON "CaceConselho"("vigenciaFim");
