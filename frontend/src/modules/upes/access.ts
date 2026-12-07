// Nível de acesso no UPES, derivado da hierarquia do sistema:
//  master → edita tudo, com texto livre (pode criar cursos, etapas, territórios, locais...)
//  editor → tem "Gerenciar UPES": edita, mas só escolhe entre opções que já existem nos menus
//  viewer → só visualiza
export type UpesAccess = 'master' | 'editor' | 'viewer';

export const ACCESS_LABEL: Record<UpesAccess, { text: string; hint: string }> = {
  master: { text: 'Master — edição livre', hint: 'Você pode digitar valores novos em todos os campos.' },
  editor: { text: 'Editor — escolhe nas listas', hint: 'Você edita escolhendo opções que já existem. Valores novos só o Master cadastra.' },
  viewer: { text: 'Somente visualização', hint: 'Você não tem permissão para editar.' },
};
