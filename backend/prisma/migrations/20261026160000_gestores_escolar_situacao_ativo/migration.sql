-- "ATIVO" e "EM ATIVIDADE" são a mesma situação educacional: padroniza em "EM ATIVIDADE".
UPDATE "GestorEscolar" SET "situacao" = 'EM ATIVIDADE', "updatedAt" = CURRENT_TIMESTAMP WHERE "situacao" = 'ATIVO';
