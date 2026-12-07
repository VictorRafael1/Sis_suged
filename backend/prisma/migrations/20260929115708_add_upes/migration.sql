-- AlterTable
ALTER TABLE "User" ADD COLUMN     "canManageUpes" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "UpesPolo" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "mantenedor" TEXT NOT NULL DEFAULT '',
    "ordem" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UpesPolo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UpesOferta" (
    "id" TEXT NOT NULL,
    "poloId" TEXT NOT NULL,
    "curso" TEXT NOT NULL,
    "grau" TEXT NOT NULL,
    "ies" TEXT NOT NULL,
    "programa" TEXT NOT NULL,
    "alunos" INTEGER NOT NULL DEFAULT 0,
    "anoEntrada" TEXT NOT NULL,
    "previsaoSaida" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UpesOferta_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UpesPolo_nome_key" ON "UpesPolo"("nome");

-- CreateIndex
CREATE INDEX "UpesOferta_poloId_idx" ON "UpesOferta"("poloId");

-- CreateIndex
CREATE INDEX "UpesOferta_ies_idx" ON "UpesOferta"("ies");

-- CreateIndex
CREATE INDEX "UpesOferta_grau_idx" ON "UpesOferta"("grau");

-- CreateIndex
CREATE UNIQUE INDEX "UpesOferta_poloId_curso_ies_programa_anoEntrada_key" ON "UpesOferta"("poloId", "curso", "ies", "programa", "anoEntrada");

-- AddForeignKey
ALTER TABLE "UpesOferta" ADD CONSTRAINT "UpesOferta_poloId_fkey" FOREIGN KEY ("poloId") REFERENCES "UpesPolo"("id") ON DELETE CASCADE ON UPDATE CASCADE;
