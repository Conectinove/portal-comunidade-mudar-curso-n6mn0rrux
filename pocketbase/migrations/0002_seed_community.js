migrate(
  (app) => {
    const usersCollection = app.findCollectionByNameOrId('users')

    const ensureUser = (email, name, xpMonth, xpTotal, level, streak, bio) => {
      try {
        return app.findAuthRecordByEmail('users', email)
      } catch (_) {
        const record = new Record(usersCollection)
        record.setEmail(email)
        record.setPassword('Skip@Pass')
        record.setVerified(true)
        record.set('name', name)
        record.set('xp_month', xpMonth)
        record.set('xp_total', xpTotal)
        record.set('level', level)
        record.set('streak', streak)
        record.set('bio', bio || '')
        app.save(record)
        return record
      }
    }

    const ronaldo = ensureUser(
      'ronaldoconectinove@gmail.com',
      'Ronaldo',
      0,
      0,
      1,
      1,
      'Construindo uma nova etapa da minha jornada acadêmica.',
    )
    const ana = ensureUser(
      'ana.seed@mudarcurso.com.br',
      'Ana Costa',
      3120,
      8450,
      5,
      12,
      'Estudante de Psicologia e apaixonada por aprendizagem.',
    )
    const carlos = ensureUser(
      'carlos.seed@mudarcurso.com.br',
      'Carlos M.',
      2450,
      6800,
      4,
      8,
      'Em transição para Ciência da Computação.',
    )
    const italo = ensureUser(
      'italo.seed@mudarcurso.com.br',
      'Ítalo F.',
      1990,
      5240,
      4,
      6,
      'Foco no Enem e em uma rotina de estudos possível.',
    )
    const luciane = ensureUser(
      'luciane.seed@mudarcurso.com.br',
      'Luciane R.',
      1650,
      4300,
      3,
      4,
      'Compartilhando aprendizados sobre mudança de curso.',
    )
    const rodrigo = ensureUser(
      'rodrigo.seed@mudarcurso.com.br',
      'Rodrigo G.',
      1430,
      3900,
      3,
      10,
      'Mentoria, carreira e boas conversas.',
    )
    const maria = ensureUser(
      'maria.seed@mudarcurso.com.br',
      'Maria S.',
      1120,
      3250,
      3,
      3,
      'Organização e constância, um dia de cada vez.',
    )
    const joao = ensureUser(
      'joao.seed@mudarcurso.com.br',
      'João L.',
      980,
      2780,
      2,
      7,
      'Engenharia, tecnologia e café.',
    )
    const paulo = ensureUser(
      'paulo.seed@mudarcurso.com.br',
      'Paulo H.',
      760,
      2300,
      2,
      2,
      'Vestibulando e futuro educador.',
    )
    const members = [ana, carlos, italo, luciane, rodrigo, maria, joao, paulo]

    const ensureRecord = (collectionName, uniqueField, uniqueValue, values) => {
      try {
        return app.findFirstRecordByData(collectionName, uniqueField, uniqueValue)
      } catch (_) {
        const collection = app.findCollectionByNameOrId(collectionName)
        const record = new Record(collection)
        for (const key in values) record.set(key, values[key])
        app.save(record)
        return record
      }
    }

    const postRows = [
      [
        ana,
        'Depois de muita pesquisa, decidi trocar Administração por Psicologia. A conversa com quem já passou por isso fez toda a diferença. 💜',
        28,
      ],
      [
        carlos,
        'Minha dica para quem está mudando para tecnologia: comece por lógica e faça projetos pequenos. Consistência vale mais do que pressa.',
        21,
      ],
      [
        italo,
        'Montei um ciclo de estudos de 40 minutos para Matemática e 20 para revisão. Alguém quer testar comigo esta semana?',
        17,
      ],
      [
        luciane,
        'Visitei duas faculdades antes de decidir. Conversar com alunos no campus me ajudou a enxergar além da grade curricular.',
        14,
      ],
      [
        rodrigo,
        'Pergunta para a comunidade: qual habilidade vocês gostariam de desenvolver antes de começar o novo curso?',
        11,
      ],
      [
        maria,
        'Pequena vitória do dia: completei minha primeira semana seguindo o Planner 360 sem buscar perfeição. 🎯',
        24,
      ],
    ]
    const posts = []
    for (const row of postRows) {
      posts.push(
        ensureRecord('posts', 'content', row[1], {
          author: row[0].id,
          content: row[1],
          likes_count: row[2],
        }),
      )
    }

    ensureRecord(
      'comments',
      'content',
      'Parabéns pela decisão, Ana! Também estou pesquisando Psicologia.',
      {
        post: posts[0].id,
        author: paulo.id,
        content: 'Parabéns pela decisão, Ana! Também estou pesquisando Psicologia.',
      },
    )
    ensureRecord('comments', 'content', 'Esse formato de ciclo parece ótimo. Vou experimentar!', {
      post: posts[2].id,
      author: joao.id,
      content: 'Esse formato de ciclo parece ótimo. Vou experimentar!',
    })
    ensureRecord('comments', 'content', 'Constância sem perfeccionismo é o caminho. 💜', {
      post: posts[5].id,
      author: ana.id,
      content: 'Constância sem perfeccionismo é o caminho. 💜',
    })

    ensureRecord('events', 'title', 'Live: Como escolher a nova faculdade', {
      title: 'Live: Como escolher a nova faculdade',
      description:
        'Uma conversa prática para comparar grade, estrutura, mercado e bem-estar antes de decidir.',
      date: '2026-10-16 19:00:00.000Z',
      type: 'Live',
      attendees: [ana.id, carlos.id, maria.id],
    })
    ensureRecord('events', 'title', 'Workshop de Cálculo para Enem', {
      title: 'Workshop de Cálculo para Enem',
      description:
        'Exercícios guiados, estratégias de prova e uma revisão dos tópicos que mais aparecem.',
      date: '2026-11-07 14:00:00.000Z',
      type: 'Workshop',
      attendees: [italo.id, joao.id, paulo.id],
    })
    ensureRecord('events', 'title', 'Comemoração de 1 ano da comunidade', {
      title: 'Comemoração de 1 ano da comunidade',
      description:
        'Histórias, conquistas e um encontro especial para celebrar nossa jornada coletiva.',
      date: '2026-12-12 18:30:00.000Z',
      type: 'Comemoração',
      attendees: [ana.id, luciane.id, rodrigo.id, maria.id],
    })

    ensureRecord('groups', 'name', 'Troca de Curso — Dúvidas Gerais', {
      name: 'Troca de Curso — Dúvidas Gerais',
      description: 'Um espaço acolhedor para conversar sobre decisões, transferências e recomeços.',
      owner: ana.id,
      members: [ana.id, carlos.id, luciane.id, rodrigo.id],
    })
    ensureRecord('groups', 'name', 'Foco no Enem', {
      name: 'Foco no Enem',
      description: 'Rotinas, materiais, revisões e companhia para manter a preparação consistente.',
      owner: italo.id,
      members: [italo.id, maria.id, joao.id, paulo.id],
    })
    ensureRecord('groups', 'name', 'Mentoria de Carreira', {
      name: 'Mentoria de Carreira',
      description: 'Trocas sobre mercado, habilidades, currículo e primeiros passos na nova área.',
      owner: rodrigo.id,
      members: [rodrigo.id, ana.id, carlos.id],
    })

    ensureRecord('rewards', 'name', 'E-book Guia de Estudos', {
      name: 'E-book Guia de Estudos',
      description: 'Um guia prático para planejar e revisar seus estudos.',
      xp_cost: 300,
      icon: '📘',
    })
    ensureRecord('rewards', 'name', 'Sessão de Mentoria 1:1', {
      name: 'Sessão de Mentoria 1:1',
      description: 'Uma conversa individual de 45 minutos com um mentor.',
      xp_cost: 800,
      icon: '🎓',
    })
    ensureRecord('rewards', 'name', 'Crachá Exclusivo Destaque', {
      name: 'Crachá Exclusivo Destaque',
      description: 'Uma insígnia especial para exibir no seu perfil.',
      xp_cost: 500,
      icon: '💎',
    })

    ensureRecord('important_dates', 'title', 'Dia da Consciência', {
      title: 'Dia da Consciência',
      date: '2026-03-14 00:00:00.000Z',
    })
    ensureRecord('important_dates', 'title', 'Dia Mundial da Água', {
      title: 'Dia Mundial da Água',
      date: '2026-03-21 00:00:00.000Z',
    })
    ensureRecord('important_dates', 'title', 'Dia do Trabalho', {
      title: 'Dia do Trabalho',
      date: '2026-04-30 00:00:00.000Z',
    })
    ensureRecord('important_dates', 'title', 'Dia do Programador', {
      title: 'Dia do Programador',
      date: '2026-09-12 00:00:00.000Z',
    })

    const missionRows = [
      ['Publique seu primeiro post', 1, 1, 10, true],
      ['Participe de um evento', 0, 1, 15, false],
      ['Registre o humor 3 dias', 2, 3, 20, false],
      ['Curtir 5 publicações', 5, 5, 12, true],
      ['Entre em um grupo', 0, 1, 15, false],
    ]
    for (const row of missionRows) {
      ensureRecord('missions', 'title', row[0], {
        user: ronaldo.id,
        title: row[0],
        progress: row[1],
        target: row[2],
        xp_reward: row[3],
        done: row[4],
      })
    }

    const achievementRows = [
      ['primeiro_post', 'Primeira publicação', 25, '2026-09-01 12:00:00.000Z'],
      ['ofensiva_7', 'Ofensiva de 7 dias', 60, ''],
      ['cinco_eventos', 'Participou de 5 eventos', 80, ''],
      ['explorador', 'Explorador da comunidade', 40, ''],
    ]
    for (const row of achievementRows) {
      const found = app.findRecordsByFilter(
        'achievements',
        'user = "' + ronaldo.id + '" && key = "' + row[0] + '"',
        'created',
        1,
        0,
      )
      if (found.length === 0) {
        const rec = new Record(app.findCollectionByNameOrId('achievements'))
        rec.set('user', ronaldo.id)
        rec.set('key', row[0])
        rec.set('label', row[1])
        rec.set('xp_reward', row[2])
        if (row[3]) rec.set('unlocked_at', row[3])
        app.save(rec)
      }
    }

    const badgeRows = [
      ['pioneiro', 'Pioneiro', '#8b5cf6'],
      ['acolhedor', 'Acolhedor', '#ec4899'],
    ]
    for (const row of badgeRows) {
      const found = app.findRecordsByFilter(
        'badges',
        'user = "' + ronaldo.id + '" && key = "' + row[0] + '"',
        'created',
        1,
        0,
      )
      if (found.length === 0) {
        const rec = new Record(app.findCollectionByNameOrId('badges'))
        rec.set('user', ronaldo.id)
        rec.set('key', row[0])
        rec.set('label', row[1])
        rec.set('color', row[2])
        app.save(rec)
      }
    }

    const moodRows = [
      ['2026-09-02 00:00:00.000Z', 'neutro', 'Dia de reorganizar as prioridades.'],
      ['2026-09-03 00:00:00.000Z', 'feliz', 'Consegui manter o foco.'],
      ['2026-09-05 00:00:00.000Z', 'muito-feliz', 'Uma decisão importante ficou mais clara.'],
      ['2026-09-06 00:00:00.000Z', 'feliz', 'Estudos concluídos sem pressa.'],
      ['2026-09-07 00:00:00.000Z', 'neutro', 'Dia tranquilo.'],
    ]
    for (const row of moodRows) {
      const found = app.findRecordsByFilter(
        'moods',
        'user = "' + ronaldo.id + '" && date = "' + row[0] + '"',
        'date',
        1,
        0,
      )
      if (found.length === 0) {
        const rec = new Record(app.findCollectionByNameOrId('moods'))
        rec.set('user', ronaldo.id)
        rec.set('date', row[0])
        rec.set('mood', row[1])
        rec.set('note', row[2])
        app.save(rec)
      }
    }

    const settings = app.findRecordsByFilter(
      'user_settings',
      'user = "' + ronaldo.id + '"',
      'created',
      1,
      0,
    )
    if (settings.length === 0) {
      const rec = new Record(app.findCollectionByNameOrId('user_settings'))
      rec.set('user', ronaldo.id)
      rec.set('notify_feed', true)
      rec.set('notify_events', true)
      rec.set('accent', 'violeta')
      app.save(rec)
    }

    ensureRecord('notifications', 'title', 'Bem-vindo à Comunidade!', {
      user: ronaldo.id,
      title: 'Bem-vindo à Comunidade!',
      body: 'Explore os grupos, participe dos eventos e conclua missões para ganhar XP.',
      read: false,
    })
  },
  (app) => {
    const seededEmails = [
      'ronaldoconectinove@gmail.com',
      'ana.seed@mudarcurso.com.br',
      'carlos.seed@mudarcurso.com.br',
      'italo.seed@mudarcurso.com.br',
      'luciane.seed@mudarcurso.com.br',
      'rodrigo.seed@mudarcurso.com.br',
      'maria.seed@mudarcurso.com.br',
      'joao.seed@mudarcurso.com.br',
      'paulo.seed@mudarcurso.com.br',
    ]
    for (const email of seededEmails) {
      try {
        app.delete(app.findAuthRecordByEmail('users', email))
      } catch (_) {}
    }
  },
)
