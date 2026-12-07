-- CreateTable
CREATE TABLE "GestaoEscolar" (
    "id" TEXT NOT NULL,
    "ano" INTEGER NOT NULL,
    "referencia" TEXT,
    "inep" TEXT,
    "gre" TEXT NOT NULL,
    "municipio" TEXT,
    "escola" TEXT NOT NULL,
    "funcao" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "portaria" TEXT,
    "observacao" TEXT,
    "contato" TEXT,
    "email" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GestaoEscolar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GestaoEscolarPessoal" (
    "id" TEXT NOT NULL,
    "gestaoId" TEXT NOT NULL,
    "cpf" TEXT,
    "matricula" TEXT,

    CONSTRAINT "GestaoEscolarPessoal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GestaoEscolar_ano_funcao_idx" ON "GestaoEscolar"("ano", "funcao");

-- CreateIndex
CREATE INDEX "GestaoEscolar_inep_idx" ON "GestaoEscolar"("inep");

-- CreateIndex
CREATE INDEX "GestaoEscolar_gre_idx" ON "GestaoEscolar"("gre");

-- CreateIndex
CREATE UNIQUE INDEX "GestaoEscolarPessoal_gestaoId_key" ON "GestaoEscolarPessoal"("gestaoId");

-- AddForeignKey
ALTER TABLE "GestaoEscolarPessoal" ADD CONSTRAINT "GestaoEscolarPessoal_gestaoId_fkey" FOREIGN KEY ("gestaoId") REFERENCES "GestaoEscolar"("id") ON DELETE CASCADE ON UPDATE CASCADE;
