-- O módulo Gestores Escolar não usa mais o número para automação nem os dados do fiscal: remove as colunas
-- (o índice do fiscal sai junto). A planilha original continua com essas informações.
ALTER TABLE "GestorEscolar" DROP COLUMN "contatoAutomacao",
DROP COLUMN "fiscal",
DROP COLUMN "fiscalContato",
DROP COLUMN "fiscalAutomacao";
