-- CreateTable
CREATE TABLE "LabRedacao" (
    "id" TEXT NOT NULL,
    "aluno" TEXT NOT NULL,
    "envio" TIMESTAMP(3) NOT NULL,
    "correcao" TEXT NOT NULL,
    "corretor" TEXT,
    "escolaMatricula" TEXT,
    "escolaSede" TEXT,
    "gre" INTEGER,
    "municipio" TEXT,
    "notaProfessor" INTEGER NOT NULL,
    "notaIa" INTEGER NOT NULL,
    "notaFinal" INTEGER NOT NULL,
    "c1Nota" INTEGER NOT NULL,
    "c2Nota" INTEGER NOT NULL,
    "c3Nota" INTEGER NOT NULL,
    "c4Nota" INTEGER NOT NULL,
    "c5Nota" INTEGER NOT NULL,
    "c1Explicacao" TEXT,
    "c2Explicacao" TEXT,
    "c3Explicacao" TEXT,
    "c4Explicacao" TEXT,
    "c5Explicacao" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LabRedacao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LabRedacao_gre_idx" ON "LabRedacao"("gre");

-- CreateIndex
CREATE INDEX "LabRedacao_envio_idx" ON "LabRedacao"("envio");

-- CreateIndex
CREATE INDEX "LabRedacao_correcao_idx" ON "LabRedacao"("correcao");

-- CreateIndex
CREATE INDEX "LabRedacao_corretor_idx" ON "LabRedacao"("corretor");

-- CreateIndex
CREATE INDEX "LabRedacao_escolaSede_idx" ON "LabRedacao"("escolaSede");

-- CreateIndex
CREATE INDEX "LabRedacao_notaFinal_idx" ON "LabRedacao"("notaFinal");
