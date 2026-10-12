import pb from '@/lib/pocketbase/client'

export interface NotificationItemDef {
  id: string
  name: string
  badge: string
  description: string
  defaultEnabled: boolean
}

export interface NotificationCategoryDef {
  id: string
  title: string
  items: NotificationItemDef[]
}

// Lista oficial com textos EXATAMENTE verbatim solicitados pelo usuário
export const NOTIFICATION_CATEGORIES: NotificationCategoryDef[] = [
  {
    id: 'aprendizado',
    title: 'Aprendizado',
    items: [
      {
        id: 'aprendizado_recomendacoes',
        name: 'Recomendações de Cursos',
        badge: 'Alta',
        description: 'Receba notificações quando novos cursos personalizados forem sugeridos',
        defaultEnabled: true,
      },
      {
        id: 'aprendizado_atualizacoes_trilhas',
        name: 'Atualizações em Trilhas',
        badge: 'Alta',
        description: 'Alertas sobre progresso e novos estágios em trilhas de habilidades',
        defaultEnabled: true,
      },
      {
        id: 'aprendizado_novos_cursos',
        name: 'Novos Cursos',
        badge: 'Alta',
        description: 'Notificações sobre cursos relacionados aos seus interesses',
        defaultEnabled: true,
      },
      {
        id: 'aprendizado_lembretes_estudo',
        name: 'Lembretes de Estudo',
        badge: 'Alta',
        description: 'Motivação diária e lembretes para manter seu ritmo de aprendizado',
        defaultEnabled: true,
      },
      {
        id: 'aprendizado_conclusao_curso',
        name: 'Conclusão de Curso',
        badge: 'Alta',
        description: 'Parabéns quando você concluir um curso',
        defaultEnabled: true,
      },
      {
        id: 'aprendizado_novas_aulas',
        name: 'Novas Aulas Disponíveis',
        badge: 'Alta',
        description: 'Quando novas aulas forem adicionadas aos seus cursos',
        defaultEnabled: true,
      },
    ],
  },
  {
    id: 'comunidade_forum',
    title: 'Comunidade & Fórum',
    items: [
      {
        id: 'comunidade_respostas_foruns',
        name: 'Respostas em Fóruns',
        badge: 'Alta',
        description: 'Notificações de respostas aos seus posts e menções',
        defaultEnabled: true,
      },
      {
        id: 'comunidade_mencoes',
        name: 'Menções (@seu_nome)',
        badge: 'Alta',
        description: 'Quando alguém mencionar você em uma discussão',
        defaultEnabled: true,
      },
      {
        id: 'comunidade_solucoes_aceitas',
        name: 'Soluções Aceitas',
        badge: 'Alta',
        description: 'Quando sua resposta for marcada como solução',
        defaultEnabled: true,
      },
      {
        id: 'comunidade_curtidas_votos',
        name: 'Curtidas e Votos',
        badge: 'Alta',
        description: 'Quando seus posts receberem votos positivos',
        defaultEnabled: true,
      },
      {
        id: 'comunidade_posts_seguidos',
        name: 'Posts Seguidos',
        badge: 'Alta',
        description: 'Atualizações em posts que você está seguindo',
        defaultEnabled: true,
      },
    ],
  },
  {
    id: 'conquistas_gamificacao',
    title: 'Conquistas & Gamificação',
    items: [
      {
        id: 'gamificacao_conquistas_badges',
        name: 'Conquistas de Badges',
        badge: 'Alta',
        description: 'Celebre suas conquistas com notificações de novos badges',
        defaultEnabled: false,
      },
      {
        id: 'gamificacao_marcos_xp',
        name: 'Marcos de XP',
        badge: 'Alta',
        description: 'Quando você atingir novos níveis de experiência',
        defaultEnabled: false,
      },
      {
        id: 'gamificacao_alertas_sequencia',
        name: 'Alertas de Sequência',
        badge: 'Alta',
        description: 'Lembretes para manter sua sequência de estudos',
        defaultEnabled: false,
      },
      {
        id: 'gamificacao_ranking_atualizado',
        name: 'Ranking Atualizado',
        badge: 'Alta',
        description: 'Mudanças na sua posição no ranking',
        defaultEnabled: false,
      },
      {
        id: 'gamificacao_prazos_missoes',
        name: 'Prazos de Missões',
        badge: 'Alta',
        description: 'Lembretes sobre missões de carreira e prazos importantes',
        defaultEnabled: false,
      },
    ],
  },
  {
    id: 'carreira_mentoria',
    title: 'Carreira & Mentoria',
    items: [
      {
        id: 'carreira_prazos_missoes',
        name: 'Prazos de Missões',
        badge: 'Alta',
        description: 'Lembretes sobre missões de carreira e prazos importantes',
        defaultEnabled: true,
      },
      {
        id: 'carreira_lembretes_mentoria',
        name: 'Lembretes de Mentoria',
        badge: 'Alta',
        description: 'Alertas sobre sessões agendadas e disponíveis',
        defaultEnabled: true,
      },
      {
        id: 'carreira_alertas_vagas',
        name: 'Alertas de Vagas',
        badge: 'Alta',
        description: 'Novas vagas compatíveis com seu perfil',
        defaultEnabled: true,
      },
      {
        id: 'carreira_visualizacoes_portfolio',
        name: 'Visualizações do Portfólio',
        badge: 'Alta',
        description: 'Quando alguém visualizar seu portfólio',
        defaultEnabled: true,
      },
    ],
  },
  {
    id: 'conta_assinatura',
    title: 'Conta & Assinatura',
    items: [
      {
        id: 'conta_atualizacoes_assinatura',
        name: 'Atualizações de Assinatura',
        badge: 'Alta',
        description: 'Alertas sobre renovações, promoções e benefícios',
        defaultEnabled: true,
      },
      {
        id: 'conta_lembretes_pagamento',
        name: 'Lembretes de Pagamento',
        badge: 'Alta',
        description: 'Próximas cobranças e vencimentos',
        defaultEnabled: true,
      },
      {
        id: 'conta_ofertas_especiais',
        name: 'Ofertas Especiais',
        badge: 'Alta',
        description: 'Promoções e descontos exclusivos',
        defaultEnabled: true,
      },
      {
        id: 'conta_certificados_emitidos',
        name: 'Certificados Emitidos',
        badge: 'Alta',
        description: 'Quando novos certificados estiverem disponíveis',
        defaultEnabled: true,
      },
    ],
  },
  {
    id: 'para_instrutores',
    title: 'Para Instrutores',
    items: [
      {
        id: 'instrutores_perguntas_alunos',
        name: 'Perguntas de Alunos',
        badge: 'Alta',
        description: 'Notificações sobre novas perguntas nos seus cursos',
        defaultEnabled: true,
      },
      {
        id: 'instrutores_novas_matriculas',
        name: 'Novas Matrículas',
        badge: 'Alta',
        description: 'Quando novos alunos se matricularem',
        defaultEnabled: true,
      },
      {
        id: 'instrutores_avaliacoes_cursos',
        name: 'Avaliações de Cursos',
        badge: 'Alta',
        description: 'Novas avaliações e feedback dos alunos',
        defaultEnabled: true,
      },
      {
        id: 'instrutores_relatorios_receita',
        name: 'Relatórios de Receita',
        badge: 'Alta',
        description: 'Resumos de vendas e comissões',
        defaultEnabled: true,
      },
    ],
  },
]

export function buildDefaultPreferences(): Record<string, boolean> {
  const map: Record<string, boolean> = {}
  for (const cat of NOTIFICATION_CATEGORIES) {
    for (const item of cat.items) {
      map[item.id] = item.defaultEnabled
    }
  }
  return map
}

export interface NotificationPreferencesRecord {
  id: string
  user: string
  preferences: Record<string, boolean>
  created: string
  updated: string
}

// Obter preferências do usuário logado
export async function getUserNotificationPreferences(): Promise<Record<string, boolean>> {
  const currentUserId = pb.authStore.record?.id
  const defaults = buildDefaultPreferences()
  if (!currentUserId) return defaults

  try {
    const record = await pb
      .collection('notification_preferences')
      .getFirstListItem<NotificationPreferencesRecord>(`user = "${currentUserId}"`)

    if (record && record.preferences && typeof record.preferences === 'object') {
      return { ...defaults, ...record.preferences }
    }
  } catch (err: any) {
    // Se não encontrou (status 404), retorna defaults
    if (err?.status !== 404) {
      console.warn('Erro ao carregar notification_preferences:', err)
    }
  }

  return defaults
}

// Salvar preferências do usuário logado
export async function saveUserNotificationPreferences(
  prefs: Record<string, boolean>,
): Promise<NotificationPreferencesRecord> {
  const currentUserId = pb.authStore.record?.id
  if (!currentUserId) throw new Error('Usuário não autenticado.')

  try {
    const existing = await pb
      .collection('notification_preferences')
      .getFirstListItem<NotificationPreferencesRecord>(`user = "${currentUserId}"`)

    return await pb
      .collection('notification_preferences')
      .update<NotificationPreferencesRecord>(existing.id, {
        preferences: prefs,
      })
  } catch (err: any) {
    if (err?.status === 404) {
      return await pb.collection('notification_preferences').create<NotificationPreferencesRecord>({
        user: currentUserId,
        preferences: prefs,
      })
    }
    throw err
  }
}
