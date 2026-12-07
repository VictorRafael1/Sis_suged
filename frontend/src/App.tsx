// ============================================================================
// APP.TSX — "MAPA" DO SITE
// ----------------------------------------------------------------------------
// Aqui ficam: (1) o controle de LOGIN do usuário e (2) todas as ROTAS, ou seja,
// qual página aparece para cada endereço do navegador (ex.: /escolas, /upes/polos).
//
// COMO ADICIONAR UMA PÁGINA NOVA:
//   1. Crie o arquivo da página (ex.: modules/meu-modulo/pages/MinhaPage.tsx);
//   2. Importe aqui com "lazy" (como as linhas abaixo);
//   3. Adicione um <Route path="..." element={<MinhaPage />} /> na seção de rotas.
// Para aparecer no menu lateral, registre também no module.config.tsx do módulo.
// ============================================================================
//
import { lazy, Suspense, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
// AuthContext = "caixa" que guarda quem está logado e deixa qualquer página consultar.
import { AuthContext, useAuth } from '@/core/hooks/useAuth';
import { User, UserPermissions } from '@/core/types';

// Páginas carregadas SEMPRE junto com o site (Login e troca de senha):
import AppShell from '@/core/components/layout/AppShell';
import LoginPage from '@/core/pages/LoginPage';
import ForceChangePasswordPage from '@/core/pages/ForceChangePasswordPage';
// "lazy" = a página só é baixada quando alguém a abre (deixa o site mais rápido).
// Páginas da PLATAFORMA (valem para todos os módulos):
const UsersPage = lazy(() => import('@/core/pages/UsersPage'));
const MacroHomePage = lazy(() => import('@/core/pages/MacroHomePage'));
const SchoolsPage = lazy(() => import('@/core/pages/SchoolsPage'));
const SchoolDetailPage = lazy(() => import('@/core/pages/SchoolDetailPage'));
const PainelPage = lazy(() => import('@/core/pages/PainelPage'));

// Páginas do módulo MONITORAMENTO DE KITS:
const DashboardPage = lazy(() => import('@/modules/kit-monitoramento/pages/DashboardPage'));
const KitsPage = lazy(() => import('@/modules/kit-monitoramento/pages/KitsPage'));
const KitDetailPage = lazy(() => import('@/modules/kit-monitoramento/pages/KitDetailPage'));
const TransfersPage = lazy(() => import('@/modules/kit-monitoramento/pages/TransfersPage'));
const MapPage = lazy(() => import('@/modules/kit-monitoramento/pages/MapPage'));
const KitModelsPage = lazy(() => import('@/modules/kit-monitoramento/pages/KitModelsPage'));

// Páginas do módulo GRÊMIO ESTUDANTIL:
const GremioDashboardPage = lazy(() => import('@/modules/gremio-estudantil/pages/DashboardPage'));
const GremiosPage = lazy(() => import('@/modules/gremio-estudantil/pages/GremiosPage'));
const GremioDetailPage = lazy(() => import('@/modules/gremio-estudantil/pages/GremioDetailPage'));

// Páginas do módulo PRÉ-ENEM:
const PreEnemDashboardPage = lazy(() => import('@/modules/pre-enem/pages/DashboardPage'));
const PreEnemAcoesPage = lazy(() => import('@/modules/pre-enem/pages/AcoesPage'));

// Páginas do módulo LABORATÓRIO DE REDAÇÃO:
const LabRedacaoDashboardPage = lazy(() => import('@/modules/laboratorio-redacao/pages/DashboardPage'));
const LabRedacoesPage = lazy(() => import('@/modules/laboratorio-redacao/pages/RedacoesPage'));

// Páginas dos módulos UPES, CACE, UAB/SUPRIMENTO e CALENDÁRIO PRÉ-ENEM:
const UpesDashboardPage = lazy(() => import('@/modules/upes/pages/DashboardPage'));
const UpesPolosPage = lazy(() => import('@/modules/upes/pages/PolosPage'));
const UpesOfertasPage = lazy(() => import('@/modules/upes/pages/OfertasPage'));
const UpesMapaPage = lazy(() => import('@/modules/upes/pages/MapaPage'));
const UpesUapiPage = lazy(() => import('@/modules/upes/pages/UapiPage'));
const CaceDashboardPage = lazy(() => import('@/modules/cace/pages/DashboardPage'));
const CaceConselhosPage = lazy(() => import('@/modules/cace/pages/ConselhosPage'));
const CaceRelatorioPage = lazy(() => import('@/modules/cace/pages/RelatorioPage'));
const GestoresDashboardPage = lazy(() => import('@/modules/gestores-escolar/pages/DashboardPage'));
const GestoresListaPage = lazy(() => import('@/modules/gestores-escolar/pages/GestoresPage'));
const GestaoDashboardPage = lazy(() => import('@/modules/gestao-escolar/pages/DashboardPage'));
const GestaoMudancasPage = lazy(() => import('@/modules/gestao-escolar/pages/MudancasPage'));
const GestaoHistoricoPage = lazy(() => import('@/modules/gestao-escolar/pages/HistoricoPage'));
const UabDashboardPage = lazy(() => import('@/modules/uab-suprimento/pages/DashboardPage'));
const UabProcessosPage = lazy(() => import('@/modules/uab-suprimento/pages/ProcessosPage'));
const UabRelatorioPage = lazy(() => import('@/modules/uab-suprimento/pages/RelatorioPage'));
const CalendarioDashboardPage = lazy(() => import('@/modules/calendario-pre-enem/pages/DashboardPage'));
const CalendarioPage = lazy(() => import('@/modules/calendario-pre-enem/pages/CalendarioPage'));
const CalendarioEventosPage = lazy(() => import('@/modules/calendario-pre-enem/pages/EventosPage'));

// Porteiro de página: sem token de login, manda para /login; se a senha é provisória, exige trocar.
function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/login" replace />;
  if (user?.mustChangePassword) return <ForceChangePasswordPage />;
  return <>{children}</>;
}

// Porteiro: só o administrador MASTER entra; os demais voltam para o início.
function MasterRoute({ children }: { children: React.ReactNode }) {
  const { isMaster } = useAuth();
  return isMaster ? <>{children}</> : <Navigate to="/" replace />;
}

// Porteiro: exige uma permissão específica (ex.: canViewMap).
function PermissionRoute({ permission, children }: { permission: keyof UserPermissions; children: React.ReactNode }) {
  const { can } = useAuth();
  return can(permission) ? <>{children}</> : <Navigate to="/" replace />;
}

// Componente principal do site.
export default function App() {
  // Usuário logado. Fica salvo no navegador (localStorage) para não precisar logar de novo ao atualizar a página.
  const [user, setUser] = useState<User | null>(() => {
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  });

  const isMaster = user?.role === 'MASTER';

  // MASTER tem todas as permissões; OPERATOR segue as permissões individuais
  // can('canManageKits') responde: este usuário pode isso? MASTER sempre pode.
  const can = (permission: keyof UserPermissions): boolean => {
    if (!user) return false;
    if (user.role === 'MASTER') return true;
    return user.permissions?.[permission] ?? false;
  };

  // Ao logar: guarda o token (crachá) e os dados do usuário no navegador.
  const handleLogin = (u: User, token: string) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(u));
    setUser(u);
  };

  // Ao sair: apaga o token e os dados do navegador.
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isMaster, can, login: handleLogin, logout: handleLogout }}>
      <BrowserRouter>
        <Suspense fallback={<div className="p-8 text-center text-gray-500">Carregando...</div>}>
        {/* TABELA DE ROTAS: cada <Route path="..."> liga um endereço a uma página. */}
        <Routes>
          {/* Login (sem menu lateral) */}
          <Route path="/login" element={<LoginPage />} />
          {/* Modo Painel (tela cheia para TV) */}
          <Route path="/painel" element={<PrivateRoute><PainelPage /></PrivateRoute>} />
          {/* Tudo abaixo aparece dentro do "AppShell" (menu lateral + topo) e exige estar logado. */}
          <Route
            path="/"
            element={
              <PrivateRoute>
                <AppShell />
              </PrivateRoute>
            }
          >
            {/* Página inicial: lista dos módulos */}
            <Route index element={<MacroHomePage />} />
            <Route
              path="configuracoes/usuarios"
              element={<MasterRoute><UsersPage /></MasterRoute>}
            />
            {/* Escolas (compartilhado por todos os módulos) */}
            <Route path="escolas" element={<SchoolsPage />} />
            <Route path="escolas/:id" element={<SchoolDetailPage />} />

            {/* ----- Módulo Monitoramento de Kits (/monitoramento-kits/...) ----- */}
            <Route path="monitoramento-kits">
              <Route index element={<DashboardPage />} />
              <Route path="kits" element={<KitsPage />} />
              <Route path="kits/:id" element={<KitDetailPage />} />
              <Route path="transferencias" element={<TransfersPage />} />
              <Route
                path="mapa"
                element={<PermissionRoute permission="canViewMap"><MapPage /></PermissionRoute>}
              />
              <Route
                path="configuracoes/modelos"
                element={<MasterRoute><KitModelsPage /></MasterRoute>}
              />
            </Route>

            {/* ----- Módulo Grêmio Estudantil ----- */}
            <Route path="gremio-estudantil">
              <Route index element={<GremioDashboardPage />} />
              <Route path="gremios" element={<GremiosPage />} />
              <Route path="gremios/:id" element={<GremioDetailPage />} />
            </Route>

            {/* ----- Módulo Pré-Enem ----- */}
            <Route path="pre-enem">
              <Route index element={<PreEnemDashboardPage />} />
              <Route path="acoes" element={<PreEnemAcoesPage />} />
              <Route path="acoes/:tipo" element={<PreEnemAcoesPage />} />
            </Route>

            {/* ----- Módulo Laboratório de Redação ----- */}
            <Route path="laboratorio-redacao">
              <Route index element={<LabRedacaoDashboardPage />} />
              <Route path="redacoes" element={<LabRedacoesPage />} />
            </Route>

            {/* ----- Módulo CACE ----- */}
            <Route path="cace">
              <Route index element={<CaceDashboardPage />} />
              <Route path="conselhos" element={<CaceConselhosPage />} />
              <Route path="relatorio" element={<CaceRelatorioPage />} />
            </Route>

            {/* ----- Módulo Gestores Escolar ----- */}
            <Route path="gestores-escolar">
              <Route index element={<GestoresDashboardPage />} />
              <Route path="gestores" element={<GestoresListaPage />} />
            </Route>

            {/* ----- Módulo Gestão Escolar ----- */}
            <Route path="gestao-escolar">
              <Route index element={<GestaoDashboardPage />} />
              <Route path="mudancas" element={<GestaoMudancasPage />} />
              <Route path="historico" element={<GestaoHistoricoPage />} />
            </Route>

            {/* ----- Módulo UAB / Suprimento ----- */}
            <Route path="uab-suprimento">
              <Route index element={<UabDashboardPage />} />
              <Route path="processos" element={<UabProcessosPage />} />
              <Route path="relatorio" element={<UabRelatorioPage />} />
            </Route>

            {/* ----- Módulo Calendário Pré-Enem ----- */}
            <Route path="calendario-pre-enem">
              <Route index element={<CalendarioDashboardPage />} />
              <Route path="calendario" element={<CalendarioPage />} />
              <Route path="eventos" element={<CalendarioEventosPage />} />
            </Route>

            {/* ----- Módulo UPES ----- */}
            <Route path="upes">
              <Route index element={<UpesDashboardPage />} />
              <Route path="polos" element={<UpesPolosPage />} />
              <Route path="mapa" element={<UpesMapaPage />} />
              <Route path="uapi" element={<UpesUapiPage />} />
              <Route path="ofertas" element={<UpesOfertasPage />} />
            </Route>
          </Route>
        </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthContext.Provider>
  );
}
