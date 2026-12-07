-- CreateTable
CREATE TABLE "UpesImportacao" (
    "id" TEXT NOT NULL,
    "arquivo" TEXT NOT NULL,
    "curso" TEXT NOT NULL,
    "etapa" TEXT NOT NULL,
    "userId" TEXT,
    "locaisCriados" INTEGER NOT NULL DEFAULT 0,
    "ofertasCriadas" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UpesImportacao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UpesLocal" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "municipio" TEXT NOT NULL,
    "territorio" TEXT NOT NULL DEFAULT '',
    "gre" TEXT NOT NULL DEFAULT '',
    "endereco" TEXT NOT NULL DEFAULT '',
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "schoolId" TEXT,
    "criadoPorImportacaoId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UpesLocal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UpesOfertaPrevista" (
    "id" TEXT NOT NULL,
    "localId" TEXT NOT NULL,
    "curso" TEXT NOT NULL,
    "grau" TEXT NOT NULL,
    "etapa" TEXT NOT NULL,
    "vagas" INTEGER,
    "kitsInformados" INTEGER,
    "observacao" TEXT,
    "importacaoId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UpesOfertaPrevista_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UpesLocal_nome_key" ON "UpesLocal"("nome");

-- CreateIndex
CREATE INDEX "UpesLocal_schoolId_idx" ON "UpesLocal"("schoolId");

-- CreateIndex
CREATE INDEX "UpesOfertaPrevista_curso_idx" ON "UpesOfertaPrevista"("curso");

-- CreateIndex
CREATE UNIQUE INDEX "UpesOfertaPrevista_localId_curso_key" ON "UpesOfertaPrevista"("localId", "curso");

-- AddForeignKey
ALTER TABLE "UpesLocal" ADD CONSTRAINT "UpesLocal_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UpesLocal" ADD CONSTRAINT "UpesLocal_criadoPorImportacaoId_fkey" FOREIGN KEY ("criadoPorImportacaoId") REFERENCES "UpesImportacao"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UpesOfertaPrevista" ADD CONSTRAINT "UpesOfertaPrevista_localId_fkey" FOREIGN KEY ("localId") REFERENCES "UpesLocal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UpesOfertaPrevista" ADD CONSTRAINT "UpesOfertaPrevista_importacaoId_fkey" FOREIGN KEY ("importacaoId") REFERENCES "UpesImportacao"("id") ON DELETE SET NULL ON UPDATE CASCADE;
