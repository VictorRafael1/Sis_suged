// FICHA DO MÓDULO CACE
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

export const caceModule: ModuleConfig = {
  id: 'cace',
  // Todas as páginas do módulo começam com este endereço.
  basePath: '/cace',
  label: 'CACE',
  description: 'Coordenação de Apoio aos Conselhos Escolares: cadastro, acompanhamento e relatórios dos conselhos.',
  // ITENS DO MENU: to = endereço da página | label = texto | icon = ícone (desenho SVG)
  // end = destaca só quando o endereço é exatamente este | permission = permissão exigida | masterOnly = só MASTER vê.
  // Para criar um novo item de menu, copie um dos blocos entre chaves abaixo e ajuste.
  navItems: [
    {
      to: '/cace',
      label: 'Dashboard',
      end: true,
      icon: icon('M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6'),
    },
    {
      to: '/cace/conselhos',
      label: 'Conselhos',
      icon: icon('M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z'),
    },
    {
      to: '/cace/relatorio',
      label: 'Relatório',
      icon: icon('M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z'),
    },
  ],
};
