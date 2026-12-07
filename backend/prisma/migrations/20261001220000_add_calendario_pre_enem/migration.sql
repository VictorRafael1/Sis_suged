-- AlterTable
ALTER TABLE "User" ADD COLUMN     "canManageCalendarioPreEnem" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "CalendarioPreEnemEvento" (
    "id" TEXT NOT NULL,
    "data" TIMESTAMP(3) NOT NULL,
    "dataFim" TIMESTAMP(3),
    "tipo" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "gres" TEXT[],
    "municipio" TEXT,
    "local" TEXT,
    "turno" TEXT,
    "status" TEXT NOT NULL DEFAULT 'AGENDADO',
    "observacao" TEXT,
    "finalizadoEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CalendarioPreEnemEvento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CalendarioPreEnemEvento_data_idx" ON "CalendarioPreEnemEvento"("data");

-- CreateIndex
CREATE INDEX "CalendarioPreEnemEvento_tipo_idx" ON "CalendarioPreEnemEvento"("tipo");

-- CreateIndex
CREATE INDEX "CalendarioPreEnemEvento_status_idx" ON "CalendarioPreEnemEvento"("status");
