migrate(
  (app) => {
    // 1. Garantir configurações padrão do Painel da Comunidade (/comunidade) em app_settings
    const appSettings = app.findCollectionByNameOrId('app_settings')

    // Blocos padrão do Painel da Comunidade organizados pelas 3 colunas padrão
    const defaultBlocks = [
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
        id: 'level_xp',
        title: 'Nível e XP',
        column: 'left',
        icon: 'Award',
        visible: true,
        order: 2,
        description: 'Status do nível atual, troféu e barra de progresso para o próximo nível',
      },
      {
        id: 'streak',
        title: 'Ofensiva',
        column: 'left',
        icon: 'Flame',
        visible: true,
        order: 3,
        description: 'Dias seguidos de estudos com estado protegido ou em risco',
      },
      {
        id: 'missions',
        title: 'Missões',
        column: 'left',
        icon: 'Target',
        visible: true,
        order: 4,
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

    const communityConfig = {
      title: 'Comunidade MudarCurso',
      subtitle: 'Dashboard geral de aprendizado, gamificação, conexões e rotina de estudos.',
      blocks: defaultBlocks,
      updated_at: new Date().toISOString(),
    }

    try {
      const existing = app.findFirstRecordByFilter('app_settings', "key = 'community_panel_config'")
      if (existing) {
        existing.set('value_text', JSON.stringify(communityConfig))
        existing.set('value_bool', true)
        app.save(existing)
      }
    } catch {
      const record = new Record(appSettings, {
        key: 'community_panel_config',
        description:
          'Configuração completa de blocos, ordem, títulos e visibilidade do painel da comunidade /comunidade',
        value_bool: true,
        value_text: JSON.stringify(communityConfig),
      })
      app.save(record)
    }
  },
  (app) => {
    try {
      const existing = app.findFirstRecordByFilter('app_settings', "key = 'community_panel_config'")
      if (existing) {
        app.delete(existing)
      }
    } catch {
      // noop
    }
  },
)
