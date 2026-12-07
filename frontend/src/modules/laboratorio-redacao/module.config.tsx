// FICHA DO MÓDULO LABORATÓRIO DE REDAÇÃO
// Define como o módulo aparece no sistema: nome, descrição (cartão da tela inicial), endereço-base
// e os itens do menu que aparecem na faixa branca quando o módulo está aberto.
// Esta ficha é registrada em core/moduleRegistry.ts.
//
import { ModuleConfig } from '@/core/moduleRegistry';

export const laboratorioRedacaoModule: ModuleConfig = {
  id: 'laboratorio-redacao',
  // Todas as páginas do módulo começam com este endereço.
  basePath: '/laboratorio-redacao',
  label: 'Laboratório de Redação',
  description: 'Acompanhamento das redações corrigidas por IA e professores: notas, competências, GREs e escolas.',
  // ITENS DO MENU: to = endereço da página | label = texto | icon = ícone (desenho SVG)
  // end = destaca só quando o endereço é exatamente este | permission = permissão exigida | masterOnly = só MASTER vê.
  // Para criar um novo item de menu, copie um dos blocos entre chaves abaixo e ajuste.
  navItems: [
    {
      to: '/laboratorio-redacao',
      label: 'Dashboard',
      end: true,
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
      ),
    },
    {
      to: '/laboratorio-redacao/redacoes',
      label: 'Redações',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
      ),
    },
  ],
};
