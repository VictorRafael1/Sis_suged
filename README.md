# SUGED — Sistema de Monitoramento (versão de demonstração)

> ## ⚠️ ATENÇÃO: TODOS OS DADOS DESTE PROJETO SÃO FICTÍCIOS
>
> Esta é uma **versão pública de demonstração**. Escolas, nomes de pessoas, e-mails, telefones, números de
> processo, notas, redações, grêmios, conselhos e demais registros foram **inventados por um gerador
> automático** ([`gerar_dados_ficticios.py`](backend/prisma/data/gerar_dados_ficticios.py)).
> **Nada aqui é real**, e qualquer semelhança com pessoas ou instituições reais é mera coincidência.
>
> - Os e-mails usam o domínio reservado `exemplo.test` (que não existe) e os telefones usam o prefixo inexistente `90000`.
> - Os códigos INEP fictícios começam com `9` (os reais não).
> - Só a **geografia** (nomes de municípios do Piauí e coordenadas aproximadas) é informação pública.
> - Este projeto **não** é um sistema oficial, não pertence a nenhum órgão público e não usa marcas, brasões ou logotipos oficiais.
> - A interface exibe uma **faixa amarela de aviso** em todas as telas.

## Índice

1. [Sobre o projeto](#1-sobre-o-projeto)
2. [Módulos](#2-módulos)
3. [Tecnologias](#3-tecnologias)
4. [Estrutura de pastas](#4-estrutura-de-pastas)
5. [Como rodar localmente](#5-como-rodar-localmente)
6. [Variáveis de ambiente](#6-variáveis-de-ambiente)
7. [Dados fictícios](#7-dados-fictícios)
8. [Scripts úteis](#8-scripts-úteis)
9. [Usuários e permissões](#9-usuários-e-permissões)
10. [Publicação (deploy)](#10-publicação-deploy)
11. [Segurança](#11-segurança)
12. [Como adicionar um módulo novo](#12-como-adicionar-um-módulo-novo)
13. [Licença](#13-licença)

---

## 1. Sobre o projeto

O SUGED é uma plataforma web **modular** (monólito modular) para acompanhar programas de uma rede estadual de
ensino: equipamentos distribuídos às escolas, grêmios estudantis, ações de preparação para o Enem, redações,
conselhos escolares, gestores e processos administrativos.

Cada módulo tem a sua própria pasta no backend e no frontend e aparece como um cartão na tela inicial e no menu
lateral. O que é compartilhado (login, usuários, escolas, botões e janelas) fica em `core/`.

## 2. Módulos

| Módulo | O que faz |
|---|---|
| **Kit Monitoramento** | Cadastro de escolas, kits tecnológicos e equipamentos, transferências entre escolas, fotos e mapa do estado |
| **Grêmio Estudantil** | Grêmios por escola, mandatos, membros, documentos e atividades |
| **Pré-Enem** | Registro e painel das ações do programa (visitas, aulões, transmissões etc.) |
| **Laboratório de Redação** | Redações corrigidas por professor ou IA, com notas por competência |
| **UPES** | Polos de ensino superior, cursos ofertados e locais com ofertas previstas |
| **CACE** | Situação dos conselhos escolares (ata, calendário, adequação, vigência) |
| **UAB / Suprimento** | Processos de suprimento de fundos dos polos, prazos e prestação de contas |
| **Gestores Escolar** | Contatos e situação dos gestores de cada unidade |
| **Gestão Escolar** | Histórico de gestores 2023–2026 e mudanças de direção |
| **Calendário Pré-Enem** | Agenda de eventos por tipo, GRE e município |

> O módulo UPES não vem com dados de exemplo: ele é preenchido pela própria interface (cadastro e importação de planilhas).

## 3. Tecnologias

| Camada | Tecnologias |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, React Router, Axios, Leaflet (mapas), SheetJS (leitura de planilhas) |
| Backend | Node.js, Express, TypeScript, Prisma ORM, Zod (validação), JWT (login), bcrypt, helmet, limite de requisições |
| Banco de dados | PostgreSQL |
| Infraestrutura | Docker / Docker Compose (opcional) |

## 4. Estrutura de pastas

```
.
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma         # tabelas do banco
│   │   ├── migrations/           # histórico de migrations (sem dados reais)
│   │   ├── data/                 # dados FICTÍCIOS (.json) + gerador em Python
│   │   └── seed*.ts              # scripts que carregam os dados de exemplo
│   └── src/
│       ├── server.ts             # liga tudo (endereços /api/...)
│       ├── core/                 # login, usuários, escolas, segurança
│       └── modules/<modulo>/     # regras de cada módulo
├── frontend/
│   └── src/
│       ├── App.tsx               # mapa das páginas
│       ├── core/                 # telas e componentes compartilhados
│       └── modules/<modulo>/     # pages/, components/, api/, types.ts, module.config.tsx
├── docker-compose.yml
├── COMO-MODIFICAR-O-SISTEMA.md   # guia em português para quem não programa
└── .env.example
```

## 5. Como rodar localmente

**Pré-requisitos:** Node.js 20 ou superior, PostgreSQL 14 ou superior (ou Docker) e, opcionalmente, Python 3
(só para regenerar os dados fictícios).

### 5.1 Banco de dados

Com Docker:

```bash
cp .env.example .env          # edite POSTGRES_PASSWORD
docker compose up -d db
```

Ou use um PostgreSQL já instalado e crie um banco vazio (por exemplo, `suged_demo`).

### 5.2 Backend

```bash
cd backend
cp .env.example .env          # edite DATABASE_URL e gere um JWT_SECRET aleatório
npm install
npx prisma migrate deploy     # cria as tabelas
npm run db:seed:demo          # carrega os dados FICTÍCIOS e cria o administrador
npm run dev                   # http://localhost:3001  (teste: /api/health)
```

O seed mostra no terminal o e-mail do administrador e, se `ADMIN_PASSWORD` estiver vazia, uma **senha aleatória
gerada na hora**. Anote-a: ela não é exibida novamente. **Não existe senha padrão.**

### 5.3 Frontend

Em outro terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev                   # http://localhost:5173
```

Entre com o e-mail e a senha do administrador criados no passo anterior.

> No macOS, o arquivo `Iniciar Sistema.command` abre o backend e o frontend de uma vez (depois de concluídos os passos acima).

## 6. Variáveis de ambiente

Os modelos estão nos arquivos `.env.example` (nunca versione o `.env` real).

| Variável | Onde | Descrição |
|---|---|---|
| `DATABASE_URL` | backend | Endereço de conexão do PostgreSQL |
| `JWT_SECRET` | backend | Segredo que assina os logins. Use um valor longo e aleatório (`openssl rand -hex 48`) |
| `PORT` | backend | Porta da API (padrão `3001`) |
| `FRONTEND_URL` | backend | Endereço **exato** do frontend, usado na liberação de CORS |
| `MAX_PHOTO_SIZE_MB` | backend | Tamanho máximo das fotos de kit (padrão `5`) |
| `ADMIN_EMAIL` | backend (seed) | E-mail do administrador inicial (padrão `admin@exemplo.test`) |
| `ADMIN_PASSWORD` | backend (seed) | Senha do administrador. Se vazia, o seed gera uma aleatória |
| `VITE_API_URL` | frontend | Endereço da API, incluindo `/api`. É embutido no build pelo Vite |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | docker-compose | Credenciais do banco criado pelo Docker |

## 7. Dados fictícios

Todos os arquivos em [`backend/prisma/data/`](backend/prisma/data) são gerados por
[`gerar_dados_ficticios.py`](backend/prisma/data/gerar_dados_ficticios.py) com uma **semente fixa**: rodar de novo
produz sempre o mesmo resultado.

- Nomes de pessoas: sorteio de nome + sobrenome. Escolas: tipo + nome inventado + número.
- E-mails em `exemplo.test`, telefones com prefixo `90000`, processos `00000.xxxxxx/2026-xx`, links em `exemplo.test`.
- Uma base de 147 escolas (7 por GRE) alimenta todos os módulos, para que os cruzamentos façam sentido.

Para regenerar e recarregar:

```bash
cd backend/prisma/data && python3 gerar_dados_ficticios.py
cd ../.. && npm run db:seed:demo
```

> `db:seed:demo` **apaga e recria** os registros dos módulos que carrega (kits, grêmios, CACE etc.). Use apenas em bancos de demonstração.

## 8. Scripts úteis

**Backend** (`cd backend`)

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor em modo desenvolvimento (recarrega ao salvar) |
| `npm run build` / `npm start` | Compila para `dist/` e executa a versão compilada |
| `npx prisma migrate deploy` | Aplica as migrations existentes |
| `npm run db:migrate` | Cria uma nova migration (desenvolvimento) |
| `npm run db:seed` | Só o administrador e os modelos de kit |
| `npm run db:seed:demo` | Administrador + todos os dados fictícios |
| `npm run db:studio` | Interface visual do banco (Prisma Studio) |

**Frontend** (`cd frontend`)

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Verifica os tipos e gera a versão de produção em `dist/` |
| `npm run lint` | Verifica o estilo do código |

## 9. Usuários e permissões

- **MASTER**: administrador, acessa tudo e gerencia usuários.
- **OPERATOR**: acessa só os módulos liberados pelas permissões do seu cadastro (`canManageKits`, `canManageGremios`, `canManagePreEnem` etc.).
- As permissões são definidas na tela **Usuários**; no código, ficam em `backend/src/core/middleware/auth.ts`.
- Senhas provisórias obrigam a troca no primeiro acesso.

## 10. Publicação (deploy)

O backend tem um `Dockerfile` que aplica as migrations ao iniciar (`entrypoint.sh`) e o frontend tem outro que gera o site estático.
Em plataformas como Railway, crie **três serviços** no mesmo projeto:

1. **PostgreSQL** (banco).
2. **Backend:** pasta raiz `backend`; variáveis `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`, `ADMIN_EMAIL` e `ADMIN_PASSWORD`.
   As fotos enviadas ficam em `backend/uploads`, então monte um **volume persistente** nesse caminho.
3. **Frontend:** pasta raiz `frontend`; defina `VITE_API_URL` (`https://SEU-BACKEND/api`) **antes** do build.

Para uma demonstração pública, rode `npm run db:seed:demo` uma vez no banco e mantenha a faixa de aviso de dados fictícios.

## 11. Segurança

- **Nunca** versione `.env`, chaves, planilhas ou dados reais — o `.gitignore` já bloqueia os casos mais comuns.
- Use um `JWT_SECRET` longo e aleatório e uma senha forte para o administrador.
- Se for usar o sistema com dados reais, mantenha-os **fora** deste repositório (importe por script local ou pela interface) e mantenha o repositório da sua instância **privado**.
- O backend já aplica limite de tentativas de login, cabeçalhos de segurança (helmet), CORS restrito a `FRONTEND_URL` e validação de entrada com Zod.
- Encontrou uma vulnerabilidade? Abra uma *issue* sem detalhes técnicos sensíveis ou entre em contato com o mantenedor.

## 12. Como adicionar um módulo novo

1. **Banco:** adicione o `model` em `backend/prisma/schema.prisma` e crie a migration (`npm run db:migrate`).
2. **Backend:** crie `backend/src/modules/<modulo>/routes/` e registre com `app.use('/api/<modulo>', ...)` em `server.ts`.
3. **Frontend:** crie `frontend/src/modules/<modulo>/` (`pages/`, `api/`, `types.ts`, `module.config.tsx`), registre as rotas em `App.tsx` e o módulo em `core/moduleRegistry.ts`.

Mais receitas, em linguagem simples, em [`COMO-MODIFICAR-O-SISTEMA.md`](COMO-MODIFICAR-O-SISTEMA.md).

## 13. Licença

Distribuído sob a licença [MIT](LICENSE). Os dados de exemplo são fictícios e não representam ninguém.
