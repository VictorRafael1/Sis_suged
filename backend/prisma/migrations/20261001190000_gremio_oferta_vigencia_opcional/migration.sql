-- AlterTable
ALTER TABLE "Gremio" ADD COLUMN     "localizacao" TEXT,
ADD COLUMN     "oferta" TEXT;

-- AlterTable
ALTER TABLE "Mandato" ADD COLUMN     "vigenciaTexto" TEXT,
ALTER COLUMN "dataPosse" DROP NOT NULL,
ALTER COLUMN "dataVigencia" DROP NOT NULL;
