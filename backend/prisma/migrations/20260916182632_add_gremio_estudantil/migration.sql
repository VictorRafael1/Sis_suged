-- CreateEnum
CREATE TYPE "GremioStatus" AS ENUM ('ATIVO', 'EM_ATUALIZACAO', 'INATIVO');

-- CreateEnum
CREATE TYPE "CargoDiretoria" AS ENUM ('PRESIDENTE', 'VICE_PRESIDENTE', 'SECRETARIO', 'TESOUREIRO', 'OUTRO');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "canManageGremios" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "Gremio" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "estatutoUrl" TEXT,
    "status" "GremioStatus" NOT NULL DEFAULT 'EM_ATUALIZACAO',
    "observacao" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Gremio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Mandato" (
    "id" TEXT NOT NULL,
    "gremioId" TEXT NOT NULL,
    "dataPosse" TIMESTAMP(3) NOT NULL,
    "dataVigencia" TIMESTAMP(3) NOT NULL,
    "ataPosseUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Mandato_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Membro" (
    "id" TEXT NOT NULL,
    "mandatoId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "cargo" "CargoDiretoria" NOT NULL,
    "contato" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Membro_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Atividade" (
    "id" TEXT NOT NULL,
    "gremioId" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT,
    "data" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Atividade_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Gremio_schoolId_key" ON "Gremio"("schoolId");

-- CreateIndex
CREATE INDEX "Mandato_gremioId_idx" ON "Mandato"("gremioId");

-- CreateIndex
CREATE INDEX "Membro_mandatoId_idx" ON "Membro"("mandatoId");

-- CreateIndex
CREATE INDEX "Atividade_gremioId_idx" ON "Atividade"("gremioId");

-- AddForeignKey
ALTER TABLE "Gremio" ADD CONSTRAINT "Gremio_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mandato" ADD CONSTRAINT "Mandato_gremioId_fkey" FOREIGN KEY ("gremioId") REFERENCES "Gremio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Membro" ADD CONSTRAINT "Membro_mandatoId_fkey" FOREIGN KEY ("mandatoId") REFERENCES "Mandato"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Atividade" ADD CONSTRAINT "Atividade_gremioId_fkey" FOREIGN KEY ("gremioId") REFERENCES "Gremio"("id") ON DELETE CASCADE ON UPDATE CASCADE;
