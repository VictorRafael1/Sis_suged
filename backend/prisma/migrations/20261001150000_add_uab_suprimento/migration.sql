-- AlterTable
ALTER TABLE "User" ADD COLUMN     "canManageUabSuprimento" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "UabSuprimento" (
    "id" TEXT NOT NULL,
    "repasse" INTEGER NOT NULL,
    "gre" INTEGER,
    "polo" TEXT NOT NULL,
    "territorio" TEXT,
    "coordenador" TEXT,
    "processo" TEXT,
    "dataAbertura" TIMESTAMP(3),
    "dataPagamento" TIMESTAMP(3),
    "consumo" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "servico" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "dataLimite" TIMESTAMP(3),
    "prestacaoContas" TIMESTAMP(3),
    "observacao" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UabSuprimento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UabSuprimentoDocumento" (
    "id" TEXT NOT NULL,
    "suprimentoId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UabSuprimentoDocumento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UabSuprimento_repasse_idx" ON "UabSuprimento"("repasse");

-- CreateIndex
CREATE INDEX "UabSuprimento_gre_idx" ON "UabSuprimento"("gre");

-- CreateIndex
CREATE UNIQUE INDEX "UabSuprimento_repasse_polo_key" ON "UabSuprimento"("repasse", "polo");

-- CreateIndex
CREATE INDEX "UabSuprimentoDocumento_suprimentoId_idx" ON "UabSuprimentoDocumento"("suprimentoId");

-- AddForeignKey
ALTER TABLE "UabSuprimentoDocumento" ADD CONSTRAINT "UabSuprimentoDocumento_suprimentoId_fkey" FOREIGN KEY ("suprimentoId") REFERENCES "UabSuprimento"("id") ON DELETE CASCADE ON UPDATE CASCADE;
