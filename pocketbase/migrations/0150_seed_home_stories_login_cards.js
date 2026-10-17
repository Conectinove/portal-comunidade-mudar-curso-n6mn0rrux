migrate((app) => {
  const settingsCol = app.findCollectionByNameOrId('app_settings')

  // 1. CARDS DO LOGIN (3 cards)
  // Só grava se a chave não existir ou estiver com valor vazio
  let existingCards = null
  try {
    existingCards = app.findFirstRecordByFilter('app_settings', "key = 'home_login_cards_settings'")
  } catch (err) {
    existingCards = null
  }

  const defaultLoginCards = [
    {
      id: 'card-login-1',
      title: 'Planner 360 de Estudos',
      subtitle:
        'Plano de estudos prático com metas diárias, ofensiva de disciplina e ganho de XP a cada conquista.',
      badge: 'Método exclusivo',
      icon: '🧭',
      imageUrl: 'https://img.usecurling.com/p/600/400?q=study+planner+calendar',
    },
    {
      id: 'card-login-2',
      title: 'Comunidade viva',
      subtitle:
        'Feed interativo, grupos temáticos de estudo e encontros ao vivo com professores e colegas.',
      badge: 'Alunos e professores',
      icon: '👥',
      imageUrl: 'https://img.usecurling.com/p/600/400?q=students+community+classroom',
    },
    {
      id: 'card-login-3',
      title: 'Certificação reconhecida',
      subtitle:
        'Certificado com código validador oficial, carga horária comprovada e suporte até a sua colocação.',
      badge: 'Certificado MEC',
      icon: '📜',
      imageUrl: 'https://img.usecurling.com/p/600/400?q=certificate+diploma+graduation',
    },
  ]

  if (!existingCards) {
    const record = new Record(settingsCol, {
      key: 'home_login_cards_settings',
      value_bool: true,
      value_text: JSON.stringify(defaultLoginCards),
      description: 'Cards visuais e textos exibidos na tela de login e boas-vindas do portal',
    })
    app.save(record)
  } else if (
    !existingCards.get('value_text') ||
    existingCards.get('value_text').trim() === '' ||
    existingCards.get('value_text') === '[]'
  ) {
    existingCards.set('value_text', JSON.stringify(defaultLoginCards))
    existingCards.set('value_bool', true)
    app.save(existingCards)
  }

  // 2. HISTÓRIAS REAIS (4 stories de alunos reais)
  // Alunos reais da base:
  // Janete Muller (id: y0t9e8lnmkq4e86, avatar: captura_de_tela_2026_10_11_a_s_22_56_by972sl2mo.00.png)
  // janete.henz (id: 9yisnjp9824mfgz, avatar: 1784470967611_ajwfqv_post_ig_1784442398598_wkvjehnbl9.png)
  // Ana da Silva Albuquerque (id: com1n3j8yldrmcm)
  // Patrícia (id: melvvtx48dukkhe)
  // Salários antes/depois: VAZIOS conforme instrução
  let existingHistorias = null
  try {
    existingHistorias = app.findFirstRecordByFilter(
      'app_settings',
      "key = 'home_historias_settings'",
    )
  } catch (err) {
    existingHistorias = null
  }

  const defaultHistorias = [
    {
      id: 'hist-janete-muller',
      nome: 'Janete Muller',
      curso: 'Informática para Concursos',
      cidade: 'Rolim de Moura - RO',
      depoimento:
        'A metodologia Planner 360 e o suporte das aulas ao vivo organizaram minha rotina de estudos do zero. Hoje consigo estudar com consistência e dominar cada matéria com muita segurança.',
      fotoUrl:
        '/api/files/_pb_users_auth_/y0t9e8lnmkq4e86/captura_de_tela_2026_10_11_a_s_22_56_by972sl2mo.00.png',
      salarioAntes: '',
      salarioDepois: '',
    },
    {
      id: 'hist-janete-h',
      nome: 'Janete H.',
      curso: 'Redação Nota 1000',
      cidade: 'Rolim de Moura - RO',
      depoimento:
        'O acompanhamento dos professores e as correções detalhadas destravaram minha escrita já nos primeiros módulos. A comunidade ativa faz toda a diferença para manter a motivação em alta.',
      fotoUrl:
        '/api/files/_pb_users_auth_/9yisnjp9824mfgz/1784470967611_ajwfqv_post_ig_1784442398598_wkvjehnbl9.png',
      salarioAntes: '',
      salarioDepois: '',
    },
    {
      id: 'hist-ana-silva',
      nome: 'Ana da Silva Albuquerque',
      curso: 'Preparatório Bancário',
      cidade: 'Rolim de Moura - RO',
      depoimento:
        'Conteúdo direto ao ponto, com exercícios reais e simulados que refletem exatamente as provas. A flexibilidade de rever as aulas gravadas me permitiu conciliar trabalho e estudo.',
      fotoUrl: '',
      salarioAntes: '',
      salarioDepois: '',
    },
    {
      id: 'hist-patricia',
      nome: 'Patrícia',
      curso: 'Microsoft Word',
      cidade: 'Rolim de Moura - RO',
      depoimento:
        'Aprendi desde a formatação profissional de documentos até mala direta e automações práticas para o dia a dia corporativo. Uma formação prática que me deu autonomia imediata.',
      fotoUrl: '',
      salarioAntes: '',
      salarioDepois: '',
    },
  ]

  if (!existingHistorias) {
    const record = new Record(settingsCol, {
      key: 'home_historias_settings',
      value_bool: true,
      value_text: JSON.stringify(defaultHistorias),
      description: 'Histórias de sucesso, fotos e depoimentos de alunos da Home Page',
    })
    app.save(record)
  } else if (
    !existingHistorias.get('value_text') ||
    existingHistorias.get('value_text').trim() === '' ||
    existingHistorias.get('value_text') === '[]'
  ) {
    existingHistorias.set('value_text', JSON.stringify(defaultHistorias))
    existingHistorias.set('value_bool', true)
    app.save(existingHistorias)
  }

  // 3. ATUALIZAR STATUS DAS SEÇÕES DA HOME (13, 21, 22)
  // Conforme a tarefa:
  // - 13 "📊 Mudarcurso em números" (id: 'sec-mudarcurso-numeros')
  // - 21 "💎 Por que escolher a MudarCurso?" (id: 'sec-por-que-escolher' ou 'sec-diferenciais-bento')
  // - 22 "🔥 Promoção em destaque" (id: 'sec-promocao-destaque' ou 'sec-banner-promo')
  // - E garantir que Histórias (seção 28 'sec-custom-historias-brasil' / 'sec-depoimentos') esteja visível/publicada
  let existingSectionsRec = null
  try {
    existingSectionsRec = app.findFirstRecordByFilter(
      'app_settings',
      "key = 'home_sections_config'",
    )
  } catch (err) {
    existingSectionsRec = null
  }

  if (existingSectionsRec && existingSectionsRec.get('value_text')) {
    try {
      let sectionsList = JSON.parse(existingSectionsRec.get('value_text'))
      if (Array.isArray(sectionsList)) {
        let changed = false

        sectionsList = sectionsList.map((sec) => {
          // Seção Mudarcurso em números (num 13 ou id sec-mudarcurso-numeros)
          const isSecNumeros =
            sec.id === 'sec-mudarcurso-numeros' ||
            sec.title.includes('Mudarcurso em números') ||
            (sec.num === 13 && sec.title.includes('números'))

          // Seção Por que escolher (num 21 ou id sec-por-que-escolher ou diferenciais)
          const isSecEscolher =
            sec.id === 'sec-por-que-escolher' ||
            sec.title.includes('Por que escolher') ||
            (sec.num === 21 &&
              (sec.title.includes('Por que') ||
                sec.title.includes('Diferenciais') ||
                sec.title.includes('Vantagens'))) ||
            (sec.num === 13 && sec.id === 'sec-diferenciais-bento')

          // Seção Promoção em destaque (num 22 ou id sec-promocao-destaque ou banner promo)
          const isSecPromo =
            sec.id === 'sec-promocao-destaque' ||
            sec.id === 'sec-banner-promo' ||
            sec.title.includes('Promoção em destaque') ||
            (sec.num === 22 &&
              (sec.title.includes('Promoção') || sec.title.includes('Hero Principal (Marca)')))

          // Seção Histórias de quem estuda no Brasil (seção 28 ou id sec-custom-historias-brasil ou sec-depoimentos)
          const isSecHistorias =
            sec.id === 'sec-custom-historias-brasil' ||
            sec.id === 'sec-depoimentos' ||
            sec.title.includes('Histórias de quem estuda')

          if (isSecNumeros || isSecEscolher || isSecPromo || isSecHistorias) {
            if (sec.status !== 'Publicada') {
              sec.status = 'Publicada'
              changed = true
            }
          }

          return sec
        })

        if (changed) {
          existingSectionsRec.set('value_text', JSON.stringify(sectionsList))
          app.save(existingSectionsRec)
        }
      }
    } catch (parseErr) {
      console.warn('Erro ao parsear home_sections_config:', parseErr)
    }
  }
})
