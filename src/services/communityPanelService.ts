import pb from '@/lib/pocketbase/client'

export type CommunityPanelColumn = 'left' | 'center' | 'right'

export interface CommunityPanelBlockConfig {
  id: string
  title: string
  column: CommunityPanelColumn
  icon: string
  visible: boolean
  order: number
  description?: string
  customContent?: string
}

export interface CommunityPanelConfig {
  title: string
  subtitle: string
  blocks: CommunityPanelBlockConfig[]
  quickTipText?: string
  quickTipTag?: string
  updated_at?: string
}

export const DEFAULT_COMMUNITY_PANEL_BLOCKS: CommunityPanelBlockConfig[] = [
  // Rail Esquerdo (Gamificação)
  {
    id: 'ranking',
    title: 'Ranking de Março',
    column: 'left',
    icon: 'Trophy',
    visible: true,
    order: 1,
    description: 'Card de ranking mensal com contagem regressiva, XP e pódio de créditos',
  },
  {
    id: 'typing_ranking',
    title: 'Ranking de Digitação',
    column: 'left',
    icon: 'Keyboard',
    visible: true,
    order: 2,
    description: 'Top 5 digitadores da comunidade por velocidade (WPM) e precisão',
  },
  {
    id: 'level_xp',
    title: 'Nível e XP',
    column: 'left',
    icon: 'Award',
    visible: true,
    order: 3,
    description: 'Status do nível atual, troféu e barra de progresso para o próximo nível',
  },
  {
    id: 'streak',
    title: 'Ofensiva',
    column: 'left',
    icon: 'Flame',
    visible: true,
    order: 4,
    description: 'Dias seguidos de estudos com estado protegido ou em risco',
  },
  {
    id: 'missions',
    title: 'Missões',
    column: 'left',
    icon: 'Target',
    visible: true,
    order: 5,
    description: 'Lista de missões ativas e progresso com resgate de XP',
  },

  // Coluna Central
  {
    id: 'feed_banner',
    title: 'Conheça a Comunidade MudarCurso',
    column: 'center',
    icon: 'Sparkles',
    visible: true,
    order: 1,
    description: 'Banner hero de boas-vindas com prévia das últimas publicações do feed aberto',
  },
  {
    id: 'onboarding_checklist',
    title: 'Primeiros Passos na Comunidade',
    column: 'center',
    icon: 'CircleCheck',
    visible: true,
    order: 2,
    description: 'Trilha guiada de onboarding e recompensas de boas-vindas para novos membros',
  },
  {
    id: 'assistant_hero',
    title: 'Assistente MudarCurso IA',
    column: 'center',
    icon: 'Bot',
    visible: true,
    order: 3,
    description: 'Hero card com atalho direto para conversar com a Inteligência Artificial',
  },
  {
    id: 'members_avatars',
    title: 'Membros da Comunidade',
    column: 'center',
    icon: 'UsersRound',
    visible: true,
    order: 4,
    description: 'Avatares em destaque dos membros ativos com tooltips e crachás de pódio',
  },
  {
    id: 'continue_learning',
    title: 'Continuar Aula',
    column: 'center',
    icon: 'BookOpen',
    visible: true,
    order: 5,
    description: 'Progresso da última aula do aluno para retorno imediato aos estudos',
  },
  {
    id: 'explore_grid',
    title: 'Explorar Comunidade',
    column: 'center',
    icon: 'Compass',
    visible: true,
    order: 6,
    description: 'Grid completo de atalhos e ferramentas rápidas da comunidade',
  },
  {
    id: 'statistics',
    title: 'Estatísticas',
    column: 'center',
    icon: 'BarChart3',
    visible: true,
    order: 7,
    description: 'Gráfico de barras de movimento da semana, gráfico de rosca e evolução de XP',
  },
  {
    id: 'badges_showcase',
    title: 'Conquistas & Crachás',
    column: 'center',
    icon: 'Medal',
    visible: true,
    order: 8,
    description:
      'Vitrine com os 10 crachás do catálogo: ganhos cheios, bloqueados em cinza com barra de progresso',
  },

  // Rail Direito (Utilidades / Recompensas / Rotina)
  {
    id: 'top_materials',
    title: 'Mais Baixados da Semana',
    column: 'right',
    icon: 'TrendingUp',
    visible: true,
    order: 1,
    description: 'Vitrine dos 5 resumos e PDFs em alta com contagem de downloads',
  },
  {
    id: 'rewards',
    title: 'Recompensas',
    column: 'right',
    icon: 'Gift',
    visible: true,
    order: 2,
    description: 'Vitrine rápida de prêmios que podem ser resgatados com XP',
  },
  {
    id: 'upcoming_dates',
    title: 'Próximas Datas',
    column: 'right',
    icon: 'CalendarDays',
    visible: true,
    order: 3,
    description: 'Lista de eventos importantes, datas de entrega e simulados da semana',
  },
  {
    id: 'quick_tip',
    title: 'Dica Rápida',
    column: 'right',
    icon: 'PartyPopper',
    visible: true,
    order: 4,
    description: 'Pílula de sabedoria e metodologia do Planner 360 para constância nos estudos',
  },
  {
    id: 'mood_tracker',
    title: 'Como está seu humor?',
    column: 'right',
    icon: 'HeartHandshake',
    visible: true,
    order: 5,
    description: 'Seletor diário de humor com emojis táteis e salvamento de diário emocional',
  },
]

export const DEFAULT_COMMUNITY_PANEL_CONFIG: CommunityPanelConfig = {
  title: 'Comunidade MudarCurso',
  subtitle: 'Dashboard geral de aprendizado, gamificação, conexões e rotina de estudos.',
  blocks: DEFAULT_COMMUNITY_PANEL_BLOCKS,
  quickTipText: 'Mostre bastidores: autenticidade gera confiança e constância desenvolve maestria.',
  quickTipTag: '★ Planner 360',
}

const SETTING_KEY_COMMUNITY_PANEL = 'community_panel_config'

/**
 * Carrega a configuração do painel da comunidade do banco PocketBase
 */
export async function getCommunityPanelConfig(): Promise<CommunityPanelConfig> {
  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY_COMMUNITY_PANEL}'`)
    if (record?.value_text) {
      const parsed = JSON.parse(record.value_text) as CommunityPanelConfig
      if (Array.isArray(parsed.blocks) && parsed.blocks.length > 0) {
        // Assegurar que nenhum bloco novo do padrão seja perdido se o banco tiver versão antiga
        const existingIds = new Set(parsed.blocks.map((b) => b.id))
        const missingDefaultBlocks = DEFAULT_COMMUNITY_PANEL_BLOCKS.filter(
          (b) => !existingIds.has(b.id),
        )
        const mergedBlocks = [...parsed.blocks, ...missingDefaultBlocks]

        return {
          title: parsed.title || DEFAULT_COMMUNITY_PANEL_CONFIG.title,
          subtitle: parsed.subtitle || DEFAULT_COMMUNITY_PANEL_CONFIG.subtitle,
          blocks: mergedBlocks,
          quickTipText: parsed.quickTipText || DEFAULT_COMMUNITY_PANEL_CONFIG.quickTipText,
          quickTipTag: parsed.quickTipTag || DEFAULT_COMMUNITY_PANEL_CONFIG.quickTipTag,
          updated_at: parsed.updated_at,
        }
      }
    }
  } catch (err) {
    // Retorna fallback
  }
  return DEFAULT_COMMUNITY_PANEL_CONFIG
}

/**
 * Salva a configuração personalizada do painel da comunidade
 */
export async function saveCommunityPanelConfig(config: CommunityPanelConfig): Promise<boolean> {
  const payload: CommunityPanelConfig = {
    ...config,
    updated_at: new Date().toISOString(),
  }
  const textValue = JSON.stringify(payload)

  try {
    const existing = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY_COMMUNITY_PANEL}'`)
    await pb.collection('app_settings').update(existing.id, {
      value_text: textValue,
      value_bool: true,
      description:
        'Configuração completa de blocos, ordem, títulos e visibilidade do painel da comunidade /comunidade',
    })
    return true
  } catch (err) {
    try {
      await pb.collection('app_settings').create({
        key: SETTING_KEY_COMMUNITY_PANEL,
        value_text: textValue,
        value_bool: true,
        description:
          'Configuração completa de blocos, ordem, títulos e visibilidade do painel da comunidade /comunidade',
      })
      return true
    } catch {
      return false
    }
  }
}
