// FICHA DO MÓDULO CALENDÁRIO PRÉ-ENEM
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

export const calendarioPreEnemModule: ModuleConfig = {
  id: 'calendario-pre-enem',
  // Todas as páginas do módulo começam com este endereço.
  basePath: '/calendario-pre-enem',
  label: 'Calendário Pré-Enem',
  description: 'Calendário do 2º semestre do Pré-Enem: eventos por data, GRE e município, com edição e finalização.',
  // ITENS DO MENU: to = endereço da página | label = texto | icon = ícone (desenho SVG)
  // end = destaca só quando o endereço é exatamente este | permission = permissão exigida | masterOnly = só MASTER vê.
  // Para criar um novo item de menu, copie um dos blocos entre chaves abaixo e ajuste.
  navItems: [
    {
      to: '/calendario-pre-enem',
      label: 'Dashboard',
      end: true,
      icon: icon('M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6'),
    },
    {
      to: '/calendario-pre-enem/calendario',
      label: 'Calendário',
      icon: icon('M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z'),
    },
    {
      to: '/calendario-pre-enem/eventos',
      label: 'Eventos',
      icon: icon('M4 6h16M4 10h16M4 14h16M4 18h16'),
    },
  ],
};
