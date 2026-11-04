migrate(
  (app) => {
    const commCol = app.findCollectionByNameOrId('communities')

    const seeds = [
      {
        name: 'Inteligência Artificial & ChatGPT',
        display_name: 'r/chatgpt-ia',
        slug: 'chatgpt-ia',
        description:
          'Discussões sobre ChatGPT, prompts, automações e novidades em IA para acelerar seus estudos.',
        theme_color: '#0d9488', // teal como r/ChatGPT
        icon: '🤖',
        is_official: true,
        members_count: 890,
      },
      {
        name: 'Redação 1000 & Concursos',
        display_name: 'r/redacao-1000',
        slug: 'redacao-1000',
        description:
          'Práticas do método das 5 etapas, correções de redação, temas quentes e debates para aprovação.',
        theme_color: '#f59e0b',
        icon: '✍️',
        is_official: true,
        members_count: 742,
      },
      {
        name: 'Informática & Pacote Office',
        display_name: 'r/informatica-office',
        slug: 'informatica-office',
        description:
          'Dúvidas e truques de Excel, Word, Windows 11 e produtividade essencial no trabalho.',
        theme_color: '#6366f1',
        icon: '💻',
        is_official: true,
        members_count: 615,
      },
      {
        name: 'Desenvolvedores & Programação',
        display_name: 'r/dev-brasil',
        slug: 'dev-brasil',
        description:
          'Espaço para quem está aprendendo a programar, tirar dúvidas de código e trocar projetos.',
        theme_color: '#0284c7',
        icon: '👨‍💻',
        is_official: false,
        members_count: 420,
      },
      {
        name: 'Carreiras & Empregabilidade',
        display_name: 'r/carreiras-vagas',
        slug: 'carreiras-vagas',
        description:
          'Currículo, LinkedIn, preparação para entrevistas e oportunidades de trabalho em todo o Brasil.',
        theme_color: '#ec4899',
        icon: '🚀',
        is_official: false,
        members_count: 530,
      },
      {
        name: 'Bem-Estar & Hábitos de Estudo',
        display_name: 'r/habitos-foco',
        slug: 'habitos-foco',
        description:
          'Técnicas Pomodoro, rotina de estudos sustentável, saúde mental e disciplina sem burnout.',
        theme_color: '#10b981',
        icon: '🧘',
        is_official: false,
        members_count: 310,
      },
    ]

    for (const s of seeds) {
      try {
        app.findFirstRecordByFilter('communities', `slug = "${s.slug}"`)
      } catch (_) {
        const rec = new Record(commCol)
        rec.set('name', s.name)
        rec.set('display_name', s.display_name)
        rec.set('slug', s.slug)
        rec.set('description', s.description)
        rec.set('theme_color', s.theme_color)
        rec.set('icon', s.icon)
        rec.set('is_official', s.is_official)
        rec.set('members_count', s.members_count)
        app.save(rec)
      }
    }
  },
  (app) => {
    const slugs = [
      'chatgpt-ia',
      'redacao-1000',
      'informatica-office',
      'dev-brasil',
      'carreiras-vagas',
      'habitos-foco',
    ]
    for (const slug of slugs) {
      try {
        const rec = app.findFirstRecordByFilter('communities', `slug = "${slug}"`)
        if (rec) app.delete(rec)
      } catch (_) {}
    }
  },
)
