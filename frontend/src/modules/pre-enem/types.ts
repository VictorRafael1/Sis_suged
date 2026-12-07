// TIPOS DO MÓDULO PRÉ-ENEM.
//
// Uma ação. Os campos comuns ficam nas colunas (tipo, data, gre, municipio, alunosPresenciais);
// o resto fica em "dados", que muda conforme o tipo.
export interface PreEnemAcao {
  id: string;
  tipo: string;
  data: string | null;
  gre: string | null;
  municipio: string | null;
  alunosPresenciais: number | null;
  dados: Record<string, string | number>;
  createdAt: string;
  updatedAt: string;
}

// Dados enviados ao criar/editar uma ação.
export type PreEnemAcaoInput = Pick<PreEnemAcao, 'tipo' | 'data' | 'gre' | 'municipio' | 'alunosPresenciais' | 'dados'>;
