-- AlterTable
ALTER TABLE "User" ADD COLUMN     "canManageGestores" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "GestorEscolar" (
    "id" TEXT NOT NULL,
    "inep" TEXT NOT NULL,
    "gre" TEXT NOT NULL,
    "municipio" TEXT NOT NULL,
    "entidade" TEXT NOT NULL,
    "gestor" TEXT NOT NULL,
    "contato" TEXT,
    "endereco" TEXT,
    "email" TEXT,
    "segundoContato" TEXT,
    "segundoContatoTelefone" TEXT,
    "contatoAutomacao" TEXT,
    "tempoGestao" TEXT,
    "situacao" TEXT NOT NULL,
    "fiscal" TEXT NOT NULL,
    "fiscalContato" TEXT,
    "fiscalAutomacao" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "GestorEscolar_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GestorEscolar_gre_idx" ON "GestorEscolar"("gre");

-- CreateIndex
CREATE INDEX "GestorEscolar_municipio_idx" ON "GestorEscolar"("municipio");

-- CreateIndex
CREATE INDEX "GestorEscolar_fiscal_idx" ON "GestorEscolar"("fiscal");

-- CreateIndex
CREATE UNIQUE INDEX "GestorEscolar_inep_entidade_key" ON "GestorEscolar"("inep", "entidade");
