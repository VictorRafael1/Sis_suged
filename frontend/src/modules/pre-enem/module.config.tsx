// FICHA DO MÓDULO PRÉ-ENEM
// Define como o módulo aparece no sistema: nome, descrição (cartão da tela inicial), endereço-base
// e os itens do menu que aparecem na faixa branca quando o módulo está aberto.
// Esta ficha é registrada em core/moduleRegistry.ts.
//
import { ModuleConfig } from '@/core/moduleRegistry';

export const preEnemModule: ModuleConfig = {
  id: 'pre-enem',
  // Todas as páginas do módulo começam com este endereço.
  basePath: '/pre-enem',
  label: 'Pré-Enem',
  description: 'Acompanhamento das ações do Pré-Enem: visitas, transmissões, aulões, simulados e mais.',
  // ITENS DO MENU: to = endereço da página | label = texto | icon = ícone (desenho SVG)
  // end = destaca só quando o endereço é exatamente este | permission = permissão exigida | masterOnly = só MASTER vê.
  // Para criar um novo item de menu, copie um dos blocos entre chaves abaixo e ajuste.
  navItems: [
    {
      to: '/pre-enem',
      label: 'Dashboard',
      end: true,
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
      ),
    },
    {
      to: '/pre-enem/acoes',
      label: 'Ações',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
        </svg>
      ),
    },
  ],
};
