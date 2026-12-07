// DEFINIÇÃO DOS TIPOS DE AÇÃO DO PRÉ-ENEM (cada tipo tem seus próprios campos).
// É este arquivo que decide quais campos aparecem no formulário e na tabela de cada tipo de ação.
// COMO MUDAR: para criar um campo novo em um tipo, copie um bloco { "key": ..., "label": ..., "kind": ... }
// dentro da lista "fields" do tipo, escolha um "key" sem espaços/acentos e um "kind"
// (text, textarea, number, money, date, url). O "role" liga o campo a uma coluna especial (data, gre, municipio, alunos).
// COMO CRIAR UM TIPO NOVO: copie um bloco inteiro { "id": ..., "label": ..., "fields": [...] } e ajuste.
//
// Gerado a partir da planilha PRÉ-ENEM.xlsx — uma aba = um tipo de ação.
// Tipos de campo possíveis.
export type FieldKind = 'text' | 'textarea' | 'number' | 'money' | 'date' | 'url';
export type FieldRole = 'data' | 'gre' | 'municipio' | 'alunos';

// Um campo: key (nome interno), label (texto exibido), kind (tipo) e role (papel especial, opcional).
export interface FieldConfig {
  key: string;
  label: string;
  kind: FieldKind;
  role?: FieldRole;
}

// Um tipo de ação: id (usado no endereço), label (nome) e a lista de campos.
export interface TipoConfig {
  id: string;
  label: string;
  fields: FieldConfig[];
}

// Lista de todos os tipos de ação (gerada a partir da planilha PRÉ-ENEM.xlsx; cada aba = um tipo).
export const TIPOS_ACAO: TipoConfig[] = [
  {
    "id": "programa-pre-sisu",
    "label": "Programa Pré-Sisu",
    "fields": [
      {
        "key": "data",
        "label": "Data",
        "kind": "date",
        "role": "data"
      },
      {
        "key": "local",
        "label": "Local",
        "kind": "text"
      },
      {
        "key": "apresentadores",
        "label": "Apresentadores",
        "kind": "text"
      },
      {
        "key": "entrevistados1Bloco",
        "label": "Entrevistados 1º Bloco",
        "kind": "text"
      },
      {
        "key": "entrevistados2Bloco",
        "label": "Entrevistados 2º Bloco",
        "kind": "textarea"
      },
      {
        "key": "entrevistados3Bloco",
        "label": "Entrevistados 3º Bloco",
        "kind": "textarea"
      },
      {
        "key": "focoDaAcao",
        "label": "Foco da Ação",
        "kind": "textarea"
      },
      {
        "key": "equipePreEnemApoio",
        "label": "Equipe Pré-enem Apoio",
        "kind": "text"
      },
      {
        "key": "preenchidoPor",
        "label": "Preenchido por",
        "kind": "text"
      }
    ]
  },
  {
    "id": "visita-escolas",
    "label": "Visita às Escolas",
    "fields": [
      {
        "key": "data",
        "label": "Data",
        "kind": "date",
        "role": "data"
      },
      {
        "key": "horario",
        "label": "Horário",
        "kind": "text"
      },
      {
        "key": "local",
        "label": "Local",
        "kind": "text"
      },
      {
        "key": "municipio",
        "label": "Município",
        "kind": "text",
        "role": "municipio"
      },
      {
        "key": "gre",
        "label": "GRE",
        "kind": "text",
        "role": "gre"
      },
      {
        "key": "focoDaAcao",
        "label": "Foco da Ação",
        "kind": "textarea"
      },
      {
        "key": "equipePreEnemApoio",
        "label": "Equipe Pré-enem Apoio",
        "kind": "text"
      },
      {
        "key": "preenchidoPor",
        "label": "Preenchido por",
        "kind": "text"
      }
    ]
  },
  {
    "id": "passe-livre",
    "label": "Passe Livre",
    "fields": [
      {
        "key": "data",
        "label": "Data",
        "kind": "date",
        "role": "data"
      },
      {
        "key": "quantidadeDePasseLivre",
        "label": "Quantidade de Passe Livre",
        "kind": "number"
      },
      {
        "key": "municipio",
        "label": "Município",
        "kind": "text",
        "role": "municipio"
      },
      {
        "key": "gre",
        "label": "GRE",
        "kind": "text",
        "role": "gre"
      },
      {
        "key": "valor",
        "label": "Valor",
        "kind": "money"
      },
      {
        "key": "preenchidoPor",
        "label": "Preenchido por",
        "kind": "text"
      }
    ]
  },
  {
    "id": "dialogo-enem",
    "label": "Diálogo + Enem",
    "fields": [
      {
        "key": "data",
        "label": "Data",
        "kind": "date",
        "role": "data"
      },
      {
        "key": "tipoDeAcao",
        "label": "Tipo de Ação",
        "kind": "text"
      },
      {
        "key": "quantidadeDeProfessores",
        "label": "Quantidade de Professores",
        "kind": "number"
      },
      {
        "key": "escola",
        "label": "Escola",
        "kind": "text"
      },
      {
        "key": "local",
        "label": "Local",
        "kind": "text"
      },
      {
        "key": "municipio",
        "label": "Município",
        "kind": "text",
        "role": "municipio"
      },
      {
        "key": "gre",
        "label": "GRE",
        "kind": "text",
        "role": "gre"
      },
      {
        "key": "valorContratoOros",
        "label": "Valor Contrato (OROS)",
        "kind": "money"
      },
      {
        "key": "preenchidoPor",
        "label": "Preenchido por",
        "kind": "text"
      }
    ]
  },
  {
    "id": "oportunidade-jovem",
    "label": "Oportunidade Jovem",
    "fields": [
      {
        "key": "tipoDeAcao",
        "label": "Tipo de Ação",
        "kind": "text"
      },
      {
        "key": "monitorEgresso",
        "label": "Monitor Egresso",
        "kind": "text"
      },
      {
        "key": "areaDeAtuacao",
        "label": "Área de Atuação",
        "kind": "text"
      },
      {
        "key": "quantidadeDeMonitores",
        "label": "Quantidade de Monitores",
        "kind": "number"
      },
      {
        "key": "escola",
        "label": "Escola",
        "kind": "text"
      },
      {
        "key": "municipio",
        "label": "Município",
        "kind": "text",
        "role": "municipio"
      },
      {
        "key": "gre",
        "label": "GRE",
        "kind": "text",
        "role": "gre"
      },
      {
        "key": "bolsasPagas",
        "label": "Bolsas Pagas",
        "kind": "number"
      },
      {
        "key": "preenchidoPor",
        "label": "Preenchido por",
        "kind": "text"
      }
    ]
  },
  {
    "id": "dia-e",
    "label": "Dia E",
    "fields": [
      {
        "key": "data",
        "label": "Data",
        "kind": "date",
        "role": "data"
      },
      {
        "key": "tipoDeAcao",
        "label": "Tipo de Ação",
        "kind": "text"
      },
      {
        "key": "municipio",
        "label": "Município",
        "kind": "text",
        "role": "municipio"
      },
      {
        "key": "gre",
        "label": "GRE",
        "kind": "text",
        "role": "gre"
      },
      {
        "key": "pontosDeAplicacao",
        "label": "Pontos de Aplicação",
        "kind": "text"
      },
      {
        "key": "quantidadeDeKits",
        "label": "Quantidade de Kits",
        "kind": "number"
      },
      {
        "key": "valorPactue",
        "label": "Valor (PACTUE)",
        "kind": "money"
      },
      {
        "key": "observacao",
        "label": "Observação",
        "kind": "text"
      },
      {
        "key": "localizacao",
        "label": "Localização",
        "kind": "text"
      },
      {
        "key": "preenchidoPor",
        "label": "Preenchido por",
        "kind": "text"
      }
    ]
  },
  {
    "id": "simulado-enem",
    "label": "Simulado Enem+",
    "fields": [
      {
        "key": "serie",
        "label": "Série",
        "kind": "text"
      },
      {
        "key": "tema",
        "label": "Tema",
        "kind": "text"
      },
      {
        "key": "redacoesSubmetidas",
        "label": "Redações Submetidas",
        "kind": "number"
      },
      {
        "key": "redacoesCorrigidasPorIa",
        "label": "Redações Corrigidas por IA",
        "kind": "number"
      },
      {
        "key": "redacoesCorrigidasPorProfessores",
        "label": "Redações Corrigidas por Professores",
        "kind": "number"
      },
      {
        "key": "arquivosInvalidos",
        "label": "Arquivos Inválidos",
        "kind": "number"
      },
      {
        "key": "anulados",
        "label": "Anulados",
        "kind": "number"
      },
      {
        "key": "escolas",
        "label": "Escolas",
        "kind": "text"
      },
      {
        "key": "turmas",
        "label": "Turmas",
        "kind": "number"
      },
      {
        "key": "alunos",
        "label": "Alunos",
        "kind": "number"
      },
      {
        "key": "preenchidoPor",
        "label": "Preenchido por",
        "kind": "text"
      }
    ]
  },
  {
    "id": "pre-enem-ppl",
    "label": "Pré-Enem PPL",
    "fields": [
      {
        "key": "data",
        "label": "Data",
        "kind": "date",
        "role": "data"
      },
      {
        "key": "local",
        "label": "Local",
        "kind": "text"
      },
      {
        "key": "municipio",
        "label": "Município",
        "kind": "text",
        "role": "municipio"
      },
      {
        "key": "gre",
        "label": "GRE",
        "kind": "text",
        "role": "gre"
      },
      {
        "key": "alunosPresenciais",
        "label": "Alunos Presenciais",
        "kind": "number",
        "role": "alunos"
      },
      {
        "key": "areasDeConhecimento",
        "label": "Áreas de Conhecimento",
        "kind": "text"
      },
      {
        "key": "equipeDeProfessores",
        "label": "Equipe de Professores",
        "kind": "textarea"
      },
      {
        "key": "equipeDeApoio",
        "label": "Equipe de Apoio",
        "kind": "text"
      },
      {
        "key": "valorContratoOros",
        "label": "Valor Contrato (OROS)",
        "kind": "money"
      },
      {
        "key": "preenchidoPor",
        "label": "Preenchido por",
        "kind": "text"
      }
    ]
  },
  {
    "id": "pre-enceja-ppl",
    "label": "Pré-Encceja PPL",
    "fields": [
      {
        "key": "data",
        "label": "Data",
        "kind": "date",
        "role": "data"
      },
      {
        "key": "local",
        "label": "Local",
        "kind": "text"
      },
      {
        "key": "municipio",
        "label": "Município",
        "kind": "text",
        "role": "municipio"
      },
      {
        "key": "gre",
        "label": "GRE",
        "kind": "text",
        "role": "gre"
      },
      {
        "key": "alunosPresenciais",
        "label": "Alunos Presenciais",
        "kind": "number",
        "role": "alunos"
      },
      {
        "key": "areaDeConhecimento",
        "label": "Área de Conhecimento",
        "kind": "text"
      },
      {
        "key": "equipeDeProfessores",
        "label": "Equipe de Professores",
        "kind": "textarea"
      },
      {
        "key": "equipeDeApoio",
        "label": "Equipe de Apoio",
        "kind": "text"
      },
      {
        "key": "valorContratoOros",
        "label": "Valor Contrato (OROS)",
        "kind": "money"
      },
      {
        "key": "preenchidoPor",
        "label": "Preenchido por",
        "kind": "text"
      }
    ]
  },
  {
    "id": "quizz-enem",
    "label": "Quizz Enem",
    "fields": [
      {
        "key": "gresParticipantes",
        "label": "GREs Participantes",
        "kind": "text"
      },
      {
        "key": "dataDeGravacao",
        "label": "Data de Gravação",
        "kind": "date",
        "role": "data"
      },
      {
        "key": "dataDeExibicao",
        "label": "Data de Exibição",
        "kind": "date"
      },
      {
        "key": "greVencedora",
        "label": "GRE Vencedora",
        "kind": "text"
      },
      {
        "key": "pontuacao",
        "label": "Pontuação",
        "kind": "text"
      },
      {
        "key": "alunosPresenciais",
        "label": "Alunos Presenciais",
        "kind": "text"
      },
      {
        "key": "escolasParticipantes",
        "label": "Escolas Participantes",
        "kind": "textarea"
      },
      {
        "key": "valorUnad",
        "label": "Valor (UNAD)",
        "kind": "money"
      },
      {
        "key": "valorCarnauba",
        "label": "Valor (CARNAÚBA)",
        "kind": "money"
      },
      {
        "key": "preenchidoPor",
        "label": "Preenchido por",
        "kind": "text"
      }
    ]
  },
  {
    "id": "pre-enem-na-estrada",
    "label": "Pré-Enem na Estrada",
    "fields": [
      {
        "key": "data",
        "label": "Data",
        "kind": "date",
        "role": "data"
      },
      {
        "key": "gre",
        "label": "GRE",
        "kind": "text",
        "role": "gre"
      },
      {
        "key": "municipio",
        "label": "Município",
        "kind": "text",
        "role": "municipio"
      },
      {
        "key": "local",
        "label": "Local",
        "kind": "textarea"
      },
      {
        "key": "alunosPresenciais",
        "label": "Alunos Presenciais",
        "kind": "number",
        "role": "alunos"
      },
      {
        "key": "componenteCurricular",
        "label": "Componente Curricular",
        "kind": "text"
      },
      {
        "key": "equipeDeProfessores",
        "label": "Equipe de Professores",
        "kind": "textarea"
      },
      {
        "key": "linkDoYoutube",
        "label": "Link do Youtube",
        "kind": "url"
      },
      {
        "key": "quantidadeDeVisualizacoes",
        "label": "Quantidade de Visualizações",
        "kind": "number"
      },
      {
        "key": "visualizacaoEmTempoReal",
        "label": "Visualização Em Tempo Real",
        "kind": "number"
      },
      {
        "key": "quantasEscolasEstavamPresentes",
        "label": "Quantas Escolas Estavam Presentes?",
        "kind": "number"
      },
      {
        "key": "quantasCidadesEstavamPresentes",
        "label": "Quantas Cidades Estavam Presentes?",
        "kind": "text"
      },
      {
        "key": "equipePresente",
        "label": "Equipe Presente",
        "kind": "textarea"
      },
      {
        "key": "ocorreuAtivacaoDeMarca",
        "label": "Ocorreu Ativação de Marca",
        "kind": "textarea"
      },
      {
        "key": "diaria",
        "label": "Diária",
        "kind": "number"
      },
      {
        "key": "valorPnae",
        "label": "Valor (PNAE)",
        "kind": "money"
      },
      {
        "key": "valorPactue",
        "label": "Valor (PACTUE)",
        "kind": "money"
      },
      {
        "key": "valorCarnauba",
        "label": "Valor (CARNAÚBA)",
        "kind": "money"
      },
      {
        "key": "valorContratoOros",
        "label": "Valor Contrato (OROS)",
        "kind": "money"
      },
      {
        "key": "preenchidoPor",
        "label": "Preenchido por",
        "kind": "text"
      }
    ]
  },
  {
    "id": "pre-enem-seduc-game",
    "label": "Pré-Enem Seduc Game",
    "fields": [
      {
        "key": "data",
        "label": "Data",
        "kind": "date",
        "role": "data"
      },
      {
        "key": "acao",
        "label": "Ação",
        "kind": "text"
      },
      {
        "key": "local",
        "label": "Local",
        "kind": "text"
      },
      {
        "key": "gresParticipantes",
        "label": "GREs Participantes",
        "kind": "text"
      },
      {
        "key": "alunosPresenciais",
        "label": "Alunos Presenciais",
        "kind": "number",
        "role": "alunos"
      },
      {
        "key": "equipeDeApoio",
        "label": "Equipe de Apoio",
        "kind": "textarea"
      },
      {
        "key": "disciplinas",
        "label": "Disciplinas",
        "kind": "text"
      },
      {
        "key": "equipeDeProfessores",
        "label": "Equipe de Professores",
        "kind": "textarea"
      },
      {
        "key": "linkDaTransmissao",
        "label": "Link da Transmissão",
        "kind": "url"
      },
      {
        "key": "visualizacaoEmTempoReal",
        "label": "Visualização Em Tempo Real",
        "kind": "number"
      },
      {
        "key": "quantidadeDeVisualizacoes",
        "label": "Quantidade de Visualizações",
        "kind": "number"
      },
      {
        "key": "valorContratoOros",
        "label": "Valor Contrato (OROS)",
        "kind": "money"
      },
      {
        "key": "valorUnad",
        "label": "Valor (UNAD)",
        "kind": "money"
      },
      {
        "key": "preenchidoPor",
        "label": "Preenchido por",
        "kind": "text"
      }
    ]
  },
  {
    "id": "esquenta-enem",
    "label": "Esquenta Enem",
    "fields": [
      {
        "key": "data",
        "label": "Data",
        "kind": "date",
        "role": "data"
      },
      {
        "key": "tipoDeAcao",
        "label": "Tipo de Ação",
        "kind": "text"
      },
      {
        "key": "alunosPresenciais",
        "label": "Alunos Presenciais",
        "kind": "number",
        "role": "alunos"
      },
      {
        "key": "local",
        "label": "Local",
        "kind": "textarea"
      },
      {
        "key": "municipio",
        "label": "Município",
        "kind": "text",
        "role": "municipio"
      },
      {
        "key": "gre",
        "label": "GRE",
        "kind": "text",
        "role": "gre"
      },
      {
        "key": "disciplinas",
        "label": "Disciplinas",
        "kind": "textarea"
      },
      {
        "key": "professor",
        "label": "Professor",
        "kind": "textarea"
      },
      {
        "key": "valorCarnauba",
        "label": "Valor (CARNAÚBA)",
        "kind": "money"
      },
      {
        "key": "valorContratoOros",
        "label": "Valor Contrato (OROS)",
        "kind": "money"
      },
      {
        "key": "diaria",
        "label": "Diária",
        "kind": "number"
      },
      {
        "key": "linkDoYoutube",
        "label": "Link do Youtube",
        "kind": "url"
      },
      {
        "key": "quantidadeDeVisualizacoes",
        "label": "Quantidade de Visualizações",
        "kind": "number"
      },
      {
        "key": "preenchidoPor",
        "label": "Preenchido por",
        "kind": "text"
      }
    ]
  },
  {
    "id": "enemcast",
    "label": "Enemcast",
    "fields": [
      {
        "key": "data",
        "label": "Data",
        "kind": "date",
        "role": "data"
      },
      {
        "key": "tema",
        "label": "Tema",
        "kind": "text"
      },
      {
        "key": "tipoDeAcao",
        "label": "Tipo de Ação",
        "kind": "text"
      },
      {
        "key": "execucaoDaAcao",
        "label": "Execução da Ação",
        "kind": "text"
      },
      {
        "key": "convidados",
        "label": "Convidados",
        "kind": "text"
      },
      {
        "key": "quantidadeDeVisualizacoes",
        "label": "Quantidade de Visualizações",
        "kind": "number"
      },
      {
        "key": "municipio",
        "label": "Município",
        "kind": "text",
        "role": "municipio"
      },
      {
        "key": "gre",
        "label": "GRE",
        "kind": "text",
        "role": "gre"
      },
      {
        "key": "valorContratoOros",
        "label": "Valor Contrato (OROS)",
        "kind": "money"
      },
      {
        "key": "preenchidoPor",
        "label": "Preenchido por",
        "kind": "text"
      }
    ]
  },
  {
    "id": "pre-enem-live",
    "label": "Pré-Enem Live",
    "fields": [
      {
        "key": "data",
        "label": "Data",
        "kind": "date",
        "role": "data"
      },
      {
        "key": "local",
        "label": "Local",
        "kind": "text"
      },
      {
        "key": "execucaoDaAcao",
        "label": "Execução da Ação",
        "kind": "text"
      },
      {
        "key": "alunosPresenciais",
        "label": "Alunos Presenciais",
        "kind": "number",
        "role": "alunos"
      },
      {
        "key": "equipeDeProfessores",
        "label": "Equipe de Professores",
        "kind": "text"
      },
      {
        "key": "equipeDeApoio",
        "label": "Equipe de Apoio",
        "kind": "text"
      },
      {
        "key": "municipio",
        "label": "Município",
        "kind": "text",
        "role": "municipio"
      },
      {
        "key": "gre",
        "label": "GRE",
        "kind": "text",
        "role": "gre"
      },
      {
        "key": "valorContratoOros",
        "label": "Valor Contrato (OROS)",
        "kind": "money"
      },
      {
        "key": "preenchidoPor",
        "label": "Preenchido por",
        "kind": "text"
      }
    ]
  }
];

// Procura um tipo pelo id.
export const getTipo = (id?: string) => TIPOS_ACAO.find((t) => t.id === id);
