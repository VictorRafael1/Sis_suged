// BARRA SUPERIOR DO SITE: logo, menu dos módulos, Escolas, Usuários, nome do usuário e botão Sair.
// Abaixo da barra azul aparece uma segunda faixa com o menu do módulo que está aberto.
// Os itens vêm de MODULES (core/moduleRegistry.ts); cada módulo define o próprio menu.
//
import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '@/core/hooks/useAuth';
import ConfirmDialog from '@/core/components/ui/ConfirmDialog';
import { MODULES } from '@/core/moduleRegistry';

// Aparência dos links da barra azul (destacado quando a página está ativa).
const topLinkClass = (active: boolean) =>
  `shrink-0 h-14 flex items-center px-2.5 text-[13px] font-medium border-b-2 transition-colors ${
    active ? 'text-white border-amber-400' : 'text-blue-100/70 border-transparent hover:text-white'
  }`;

// Aparência dos links da faixa branca (menu do módulo).
const subLinkClass = ({ isActive }: { isActive: boolean }) =>
  `shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
    isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
  }`;

export default function TopNav() {
  const { user, logout, isMaster, can } = useAuth();
  const { pathname } = useLocation();
  const [confirmLogout, setConfirmLogout] = useState(false);

  // Módulo aberto agora (descoberto pelo endereço da página).
  const activeModule = MODULES.find((mod) => pathname.startsWith(mod.basePath));
  // Itens do menu desse módulo que o usuário pode ver (conforme permissões / se é MASTER).
  const moduleItems =
    activeModule?.navItems.filter(
      (item) => (!item.permission || can(item.permission)) && (!item.masterOnly || isMaster)
    ) ?? [];

  return (
    <header className="sticky top-0 z-40">
      <div className="bg-blue-900 text-white">
        <div className="max-w-screen-2xl mx-auto px-6 h-14 flex items-center gap-4">
          {/* Logo e nome: levam para a página inicial */}
          <Link to="/" className="flex items-center gap-3 shrink-0">
            <span className="w-10 h-10 rounded-lg bg-white p-1 flex items-center justify-center shrink-0">
              <img src="/logo-demo.svg" alt="Logotipo genérico da demonstração" className="w-full h-full object-contain" />
            </span>
            <div className="leading-tight">
              <p className="font-heading text-base font-extrabold tracking-wide">SUGED</p>
              <p className="text-[11px] text-blue-100/60">Demonstração</p>
            </div>
          </Link>

          {/* Um link para cada módulo */}
          <nav className="flex-1 min-w-0 flex items-center overflow-x-auto">
            {MODULES.map((mod) => (
              <Link key={mod.id} to={mod.basePath} className={topLinkClass(activeModule?.id === mod.id)}>
                {mod.label}
              </Link>
            ))}
          </nav>
          {/* Escolas e Usuários ficam fixos fora da rolagem: com muitos módulos não podem sumir da barra */}
          <div className="shrink-0 flex items-center">
            <span className="w-px h-5 bg-white/20 mx-1" />
            <Link to="/escolas" className={topLinkClass(pathname.startsWith('/escolas'))}>Escolas</Link>
            {isMaster && (
              <Link to="/configuracoes/usuarios" className={topLinkClass(pathname.startsWith('/configuracoes/usuarios'))}>
                Usuários
              </Link>
            )}
          </div>

          {/* Nome do usuário, inicial no círculo e botão de sair */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden md:block text-right leading-tight">
              <p className="text-sm font-medium">{user?.name}</p>
              <p className="text-[11px] text-blue-100/60">{user?.role === 'MASTER' ? 'Master' : 'Operador'}</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-amber-400 text-blue-900 flex items-center justify-center text-sm font-bold">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <button
              onClick={() => setConfirmLogout(true)}
              title="Sair"
              className="text-blue-100/70 hover:text-white transition-colors p-1 rounded"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {activeModule && (
        <div className="bg-white border-b border-gray-200">
          <div className="max-w-screen-2xl mx-auto px-6 h-12 flex items-center gap-2 overflow-x-auto">
            <span className="shrink-0 font-heading text-sm font-bold text-gray-900 mr-3">{activeModule.label}</span>
            {moduleItems.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={subLinkClass}>
                {item.icon}
                {item.label}
              </NavLink>
            ))}
          </div>
        </div>
      )}

      {/* Pergunta de confirmação ao clicar em Sair */}
      <ConfirmDialog
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={logout}
        title="Sair do sistema"
        message="Você realmente deseja sair?"
        confirmLabel="Sair"
      />
    </header>
  );
}
