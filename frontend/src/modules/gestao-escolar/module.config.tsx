// FICHA DO MÓDULO GESTÃO ESCOLAR
// Define como o módulo aparece no sistema: nome, descrição (cartão da tela inicial), endereço-base
// e os itens do menu que aparecem na faixa branca quando o módulo está aberto.
// Esta ficha é registrada em core/moduleRegistry.ts.
//
import { ModuleConfig } from '@/core/moduleRegistry';

const icon = (d: string) => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={d} />
  </svg>
);

export const gestaoEscolarModule: ModuleConfig = {
  id: 'gestao-escolar',
  // Todas as páginas do módulo começam com este endereço.
  basePath: '/gestao-escolar',
  label: 'Gestão Escolar',
  description: 'Histórico dos gestores das escolas de 2023 a 2026: quem dirigia cada escola e onde houve troca de diretor.',
  navItems: [
    {
      to: '/gestao-escolar',
      label: 'Dashboard',
      end: true,
      icon: icon('M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6'),
    },
    {
      to: '/gestao-escolar/mudancas',
      label: 'Mudanças',
      icon: icon('M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4'),
    },
    {
      to: '/gestao-escolar/historico',
      label: 'Histórico por escola',
      icon: icon('M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z'),
    },
  ],
};
