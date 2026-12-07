// ============================================================================
// ARQUIVO PRINCIPAL DO SERVIDOR (BACKEND)
// ----------------------------------------------------------------------------
// Este é o "ponto de partida" do sistema no lado do servidor. Ele:
//   1. Configura as proteções de segurança (CORS, helmet, limite de login);
//   2. Liga cada "módulo" do sistema a um endereço (ex.: /api/kits);
//   3. Conecta ao banco de dados e liga o servidor na porta 3001.
//
// COMO ADICIONAR UM NOVO MÓDULO: crie o arquivo de rotas dele, importe aqui
// (na seção "IMPORTAÇÕES DAS ROTAS") e registre com app.use('/api/...') na
// seção "REGISTRO DAS ROTAS".
// ============================================================================
//
// Lê o arquivo .env (senhas, porta, chave secreta) para dentro do programa.
import 'dotenv/config';
// Express = a biblioteca que recebe pedidos do navegador e devolve respostas.
import path from 'path';
// Faz erros dentro de funções "async" caírem no tratador de erros lá embaixo.
import express from 'express';
// CORS = regra de quais sites podem conversar com este servidor.
import 'express-async-errors';
// Compacta as respostas para trafegarem mais rápido.
import cors from 'cors';
// Helmet = adiciona cabeçalhos de segurança nas respostas.
import compression from 'compression';
// Limita quantas vezes alguém pode tentar algo (usado contra tentativas de senha).
import helmet from 'helmet';
// Conexão com o banco de dados (Prisma).
import rateLimit from 'express-rate-limit';
// ---------- IMPORTAÇÕES DAS ROTAS (cada arquivo cuida de uma área) ----------
// Rotas da plataforma (valem para todos os módulos): login, usuários, escolas.
import prisma from './core/lib/prisma';
// Módulo Monitoramento de Kits:
import authRoutes from './core/routes/auth';
import userRoutes from './core/routes/users';
import schoolRoutes from './core/routes/schools';
// Módulo Grêmio Estudantil:
import kitModelRoutes from './modules/kit-monitoramento/routes/kitModels';
import kitRoutes from './modules/kit-monitoramento/routes/kits';
import transferRoutes from './modules/kit-monitoramento/routes/transfers';
import statsRoutes from './modules/kit-monitoramento/routes/stats';
// Módulo Pré-Enem:
import gremioRoutes from './modules/gremio-estudantil/routes/gremios';
// Módulo UPES (polos e ofertas) e UAPI:
import preEnemRoutes from './modules/pre-enem/routes/acoes';
// Módulo CACE (conselhos):
import upesRoutes from './modules/upes/routes/upes';
import uapiRoutes from './modules/upes/routes/uapi';
// Módulo UAB / Suprimento:
import caceRoutes from './modules/cace/routes/conselhos';
// Módulo Gestores Escolar:
import gestoresRoutes from './modules/gestores-escolar/routes/gestores';
import gestaoEscolarRoutes from './modules/gestao-escolar/routes/gestao';
// Módulo Calendário Pré-Enem:
import uabSuprimentoRoutes from './modules/uab-suprimento/routes/processos';
// Módulo Laboratório de Redação:
import calendarioPreEnemRoutes from './modules/calendario-pre-enem/routes/eventos';
import laboratorioRedacaoRoutes from './modules/laboratorio-redacao/routes/redacoes';

// Cria a aplicação do servidor.
const app = express();
// Necessário quando o sistema roda atrás de um proxy (Railway, VPS etc.), para
// enxergar o IP real de quem acessa.
app.set('trust proxy', 1);

// Lista de endereços de sites autorizados a usar esta API.
// Em produção, FRONTEND_URL (variável de ambiente) deve ser o endereço EXATO
// do site, sem barra no final; senão o login falha.
const allowedOrigins = [
  'http://localhost:5173',
  process.env.FRONTEND_URL,
].filter(Boolean) as string[];

// ---------- PROTEÇÕES E CONFIGURAÇÕES GERAIS ----------
app.use(helmet());
app.use(compression());
// Só aceita pedidos vindos dos endereços da lista acima.
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS bloqueado: ${origin}`));
    }
  },
  credentials: true,
}));
// Permite receber dados em formato JSON (até 10 MB por pedido).
app.use(express.json({ limit: '10mb' }));
// Pasta "uploads": torna as fotos/arquivos enviados acessíveis pelo endereço /uploads.
app.use(
  '/uploads',
  helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }),
  express.static(path.join(process.cwd(), 'uploads'))
);

// Rate limiting: máx 10 tentativas de login por IP em 15 minutos
// Limitador de login: no máximo 10 tentativas por IP a cada 15 minutos.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas tentativas de login. Tente novamente em 15 minutos.' },
});

// Rota simples para testar se o servidor está vivo: abra /api/health no navegador.
app.get('/api/health', (_req, res) => res.json({ ok: true }));

// ---------- REGISTRO DAS ROTAS ----------
// Cada linha liga um endereço (/api/...) ao arquivo que trata aquele assunto.
// Aplica o limitador de tentativas somente na tela de login.
app.use('/api/auth/login', loginLimiter);
// Login, troca de senha e renovação de sessão.
app.use('/api/auth', authRoutes);
// Escolas (cadastro compartilhado entre todos os módulos).
app.use('/api/schools', schoolRoutes);
// Módulo Kits: modelos de kit, kits, transferências e estatísticas.
app.use('/api/kit-models', kitModelRoutes);
app.use('/api/kits', kitRoutes);
app.use('/api/transfers', transferRoutes);
// Usuários e permissões (só administrador Master).
app.use('/api/users', userRoutes);
app.use('/api/stats', statsRoutes);
// Demais módulos, um endereço para cada:
app.use('/api/pre-enem/acoes', preEnemRoutes);
app.use('/api/laboratorio-redacao', laboratorioRedacaoRoutes);
app.use('/api/cace/conselhos', caceRoutes);
app.use('/api/gestores-escolar/gestores', gestoresRoutes);
app.use('/api/gestao-escolar', gestaoEscolarRoutes);
app.use('/api/uab-suprimento/processos', uabSuprimentoRoutes);
app.use('/api/calendario-pre-enem/eventos', calendarioPreEnemRoutes);
app.use('/api/gremios', gremioRoutes);
app.use('/api/upes/uapi', uapiRoutes);
app.use('/api/upes', upesRoutes);

// TRATADOR DE ERROS: qualquer erro inesperado nas rotas cai aqui. O detalhe
// vai para o terminal (console.error) e o usuário recebe só uma mensagem genérica.
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Erro interno do servidor' });
});

// Evita que o servidor "morra" por um erro não tratado: apenas registra no terminal.
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
});

// Porta do servidor: vem do .env ou, se não houver, 3001.
const PORT = process.env.PORT || 3001;

// Conecta no banco e só então liga o servidor. Se aparecer
// "Server running on http://localhost:3001" no terminal, está tudo certo.
prisma.$connect().then(() => {
  console.log('Database connected');
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
});
