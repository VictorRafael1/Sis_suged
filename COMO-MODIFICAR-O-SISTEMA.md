# Como entender e modificar o sistema (guia para quem não programa)

Todo o código desta pasta foi comentado em português. Os comentários começam com `//` (ou ficam entre `{/* ... */}`
dentro das telas) e explicam o que cada arquivo, bloco e função faz. Este guia mostra **por onde começar**.

## 1. Como o sistema é dividido

O sistema tem duas partes que conversam entre si:

| Parte | Pasta | O que faz |
|-------|-------|-----------|
| **Backend** (servidor) | `backend/` | Guarda os dados no banco, valida regras e controla quem pode fazer o quê |
| **Frontend** (o site) | `frontend/` | As telas que as pessoas veem e usam no navegador |

Dentro de cada parte, o sistema é organizado em **módulos** (Kits, Grêmio Estudantil, Pré-Enem, Laboratório de
Redação, UPES, CACE, UAB/Suprimento, Calendário Pré-Enem). Tudo que é compartilhado (login, usuários, escolas,
botões e janelas) fica na pasta `core/`.

```
backend/
  prisma/schema.prisma      <- TABELAS do banco de dados
  src/server.ts             <- liga tudo (endereços /api/...)
  src/core/                 <- login, usuários, escolas, segurança
  src/modules/<modulo>/     <- regras de cada módulo

frontend/
  src/App.tsx               <- mapa das páginas (qual endereço abre qual tela)
  src/core/                 <- telas e peças compartilhadas (botões, janelas, login...)
  src/modules/<modulo>/
      pages/                <- telas do módulo
      components/           <- formulários e janelas do módulo
      api/                  <- chamadas ao servidor
      types.ts              <- "formato" dos dados
      module.config.tsx     <- nome do módulo e itens do menu
```

## 2. Receitas para mudanças comuns

**Mudar um texto da tela** (título, botão, mensagem): procure o texto no arquivo da página
(use a busca do editor: `Ctrl/Cmd + Shift + F`) e troque o que está entre aspas ou entre as tags.

**Mudar o nome de um item do menu**: abra `frontend/src/modules/<modulo>/module.config.tsx` e altere o `label`.

**Mudar a cor de um botão ou etiqueta**: as cores usam classes como `bg-blue-600`.
Botões: `frontend/src/core/components/ui/Button.tsx`. Etiquetas: `.../ui/Badge.tsx`.

**Adicionar uma opção em uma lista** (ex.: um tipo de evento no Calendário):
`frontend/src/modules/calendario-pre-enem/constants/tipos.ts` (copie uma linha e mude os valores).
Para os tipos de ação do Pré-Enem: `frontend/src/modules/pre-enem/constants/tipos.ts`.

**Adicionar um campo novo em um cadastro** (ex.: "e-mail" na escola) — são 5 passos, sempre nesta ordem:
1. `backend/prisma/schema.prisma`: acrescente o campo no `model` e rode `npx prisma migrate dev --name novo_campo` na pasta `backend`.
2. `backend/src/.../routes/...`: acrescente o campo nas regras de validação (`z.object({...})`).
3. `frontend/src/.../types.ts`: acrescente o campo no tipo.
4. O formulário (`components/...Form.tsx`): acrescente um `<Input .../>` para o campo.
5. A tela/tabela (`pages/...Page.tsx`): mostre o campo, se desejar.

**Criar uma nova permissão**: veja o comentário no topo de `backend/src/core/middleware/auth.ts` e de
`frontend/src/core/pages/UsersPage.tsx` — a lista de permissões precisa ser igual nos dois lados.

**Criar uma nova página dentro de um módulo**: crie o arquivo em `pages/`, registre a rota em
`frontend/src/App.tsx` e (se quiser no menu) o item em `module.config.tsx`.

## 3. Como rodar e testar

Dentro da pasta `backend`: `npm run dev` (servidor na porta 3001).
Dentro da pasta `frontend`: `npm run dev` (site em http://localhost:5173).
Ou dê um duplo clique em `Iniciar Teste dos Dois Módulos.command`.

Depois de salvar uma alteração no código, o site atualiza sozinho. Se algo quebrar, o terminal mostra o erro:
leia a primeira linha — ela diz o arquivo e a linha do problema.

## 4. Dicas de segurança

- Faça uma cópia da pasta antes de mudanças grandes.
- Nunca apague a pasta `migrations` nem edite arquivos dentro dela.
- Não mude o arquivo `.env` (senhas e chaves) sem saber o que está fazendo.
- Esta pasta é uma área de **testes**: não faça commit/push daqui.
