-- Escola-anexo costuma compartilhar o INEP da escola-sede no censo escolar,
-- então o INEP sozinho não identifica uma escola de forma única. A chave de
-- unicidade passa a ser (inep, name).

-- DropIndex
DROP INDEX "School_inep_key";

-- CreateIndex
CREATE UNIQUE INDEX "School_inep_name_key" ON "School"("inep", "name");
