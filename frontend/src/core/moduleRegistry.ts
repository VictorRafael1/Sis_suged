// REGISTRO DE MÓDULOS
// Lista de todos os módulos do sistema. O menu lateral e a tela inicial são montados a partir dela.
// COMO ADICIONAR UM MÓDULO NOVO: crie o module.config.tsx dele (copie de outro módulo),
// importe aqui e inclua o nome dentro da lista MODULES no final do arquivo.
//
import { ReactNode } from 'react';
import { UserPermissions } from '@/core/types';
import { kitMonitoramentoModule } from '@/modules/kit-monitoramento/module.config';
import { gremioEstudantilModule } from '@/modules/gremio-estudantil/module.config';
import { preEnemModule } from '@/modules/pre-enem/module.config';
import { laboratorioRedacaoModule } from '@/modules/laboratorio-redacao/module.config';
import { upesModule } from '@/modules/upes/module.config';
import { caceModule } from '@/modules/cace/module.config';
import { uabSuprimentoModule } from '@/modules/uab-suprimento/module.config';
import { gestoresEscolarModule } from '@/modules/gestores-escolar/module.config';
import { calendarioPreEnemModule } from '@/modules/calendario-pre-enem/module.config';
import { gestaoEscolarModule } from '@/modules/gestao-escolar/module.config';

// Um item do menu lateral do módulo.
// to = endereço | label = texto exibido | icon = ícone | end = só destaca quando o endereço é exato
// permission = permissão exigida para ver o item | masterOnly = só MASTER vê
export interface ModuleNavItem {
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
  permission?: keyof UserPermissions;
  masterOnly?: boolean;
}

// "Ficha" de um módulo: id, endereço-base, nome, descrição (aparecem na tela inicial) e itens do menu.
export interface ModuleConfig {
  id: string;
  basePath: string;
  label: string;
  description: string;
  navItems: ModuleNavItem[];
}

// A ordem desta lista é a ordem dos cartões na tela inicial.
export const MODULES: ModuleConfig[] = [kitMonitoramentoModule, gremioEstudantilModule, preEnemModule, laboratorioRedacaoModule, upesModule, caceModule, uabSuprimentoModule, gestoresEscolarModule, calendarioPreEnemModule, gestaoEscolarModule];
