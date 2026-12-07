// FICHA DO MÓDULO GRÊMIO ESTUDANTIL
// Define como o módulo aparece no sistema: nome, descrição (cartão da tela inicial), endereço-base
// e os itens do menu que aparecem na faixa branca quando o módulo está aberto.
// Esta ficha é registrada em core/moduleRegistry.ts.
//
import { ModuleConfig } from '@/core/moduleRegistry';

export const gremioEstudantilModule: ModuleConfig = {
  id: 'gremio-estudantil',
  // Todas as páginas do módulo começam com este endereço.
  basePath: '/gremio-estudantil',
  label: 'Grêmio Estudantil',
  description: 'Cadastro de grêmios estudantis, diretoria, mandatos e atividades por escola.',
  // ITENS DO MENU: to = endereço da página | label = texto | icon = ícone (desenho SVG)
  // end = destaca só quando o endereço é exatamente este | permission = permissão exigida | masterOnly = só MASTER vê.
  // Para criar um novo item de menu, copie um dos blocos entre chaves abaixo e ajuste.
  navItems: [
    {
      to: '/gremio-estudantil',
      label: 'Dashboard',
      end: true,
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
      ),
    },
    {
      to: '/gremio-estudantil/gremios',
      label: 'Grêmios',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a4 4 0 00-3-3.87M9 20H4v-2a4 4 0 013-3.87m6-1.13a4 4 0 100-8 4 4 0 000 8zm6 3c0-1.657-3.134-3-7-3s-7 1.343-7 3v2h14v-2z" />
        </svg>
      ),
    },
  ],
};
