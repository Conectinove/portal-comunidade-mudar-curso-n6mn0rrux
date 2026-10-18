migrate(
  (app) => {
    const coursesCol = app.findCollectionByNameOrId('courses')
    const modulesCol = app.findCollectionByNameOrId('course_modules')
    const classroomLessonsCol = app.findCollectionByNameOrId('classroom_lessons')
    const courseClassesCol = app.findCollectionByNameOrId('course_classes')
    const classLessonsCol = app.findCollectionByNameOrId('class_lessons')

    if (!coursesCol || !modulesCol || !classroomLessonsCol) {
      console.log('Migração 0157: Coleções essenciais não encontradas.')
      return
    }

    const courseId = '6n4wg8xsbbsgb4j'
    let course = null
    try {
      course = app.findRecordById('courses', courseId)
    } catch (_) {
      try {
        course = app.findFirstRecordByData('courses', 'slug', 'redacao-1000')
      } catch (_) {}
    }

    if (!course) {
      console.log('Migração 0157: Curso Redação 1000 não localizado.')
      return
    }

    const effectiveCourseId = course.id

    // 1) Definição dos 5 módulos alinhados ao método das 5 etapas
    const modulesData = [
      {
        order: 1,
        title: 'Módulo 1 — Destrave: Sua Primeira Redação',
        slug: 'm1-destrave-primeira-redacao',
        icon: '✍️',
        badge_label: 'Etapa 1 · Destrave',
        description:
          'Vença o medo da folha em branco, domine o esqueleto básico e produza seu primeiro texto completo sem bloqueios.',
        tecnica_text:
          'Técnica do esqueletamento rápido em 1 minuto e estruturação lógica dos 4 parágrafos.',
        mercado_text:
          'Capacidade de iniciar textos dissertativos sob pressão de tempo em exames e concursos.',
        portfolio_text: 'Primeira redação dissertativa completa produzida do zero.',
        highlight_color: '#f59e0b',
        lessons: [
          {
            title: 'Por que travamos ao escrever',
            order: 1,
            duration: 15,
            description:
              'Entenda as causas psicológicas e metodológicas do bloqueio diante da folha em branco e como destravar sua mente.',
          },
          {
            title: 'A estrutura que dá nota em 1 minuto',
            order: 2,
            duration: 20,
            description:
              'O esqueleto essencial da dissertação: tese, dois argumentos norteadores e proposta de intervenção sem rodeios.',
          },
          {
            title: 'Sua primeira redação: do título à conclusão',
            order: 3,
            duration: 25,
            description:
              'Passo a passo guiado para construir os 4 parágrafos canônicos com clareza, objetividade e foco no tema.',
          },
          {
            title: 'Exercício guiado: escreva sem medo',
            order: 4,
            duration: 30,
            description:
              'Atividade prática com tema piloto para você colocar o esqueleto no papel e enviar sua primeira redação.',
          },
        ],
      },
      {
        order: 2,
        title: 'Módulo 2 — Estrutura e Argumentação',
        slug: 'm2-estrutura-e-argumentacao',
        icon: '🧱',
        badge_label: 'Etapa 2 · Argumentação',
        description:
          'Construa parágrafos sólidos com introdução magnética, dois argumentos contundentes e repertório sociocultural legítimo.',
        tecnica_text:
          'Construção de tópicos frasais, fundamentação argumentativa e contextualização histórica/filosófica.',
        mercado_text:
          'Argumentação persuasiva de alto nível para redações nota 1000 em bancas examinadoras.',
        portfolio_text: 'Esquema dissertativo com 2 argumentos aprofundados e repertório validado.',
        highlight_color: '#f59e0b',
        lessons: [
          {
            title: 'Introdução que prende o corretor',
            order: 1,
            duration: 20,
            description:
              'Como contextualizar o tema de abertura, apresentar a problematização e fincar sua tese com autoridade.',
          },
          {
            title: 'Desenvolvimento: 2 argumentos fortes',
            order: 2,
            duration: 25,
            description:
              'Técnica do tópico frasal, desdobramento de causas e consequências sem cair no senso comum.',
          },
          {
            title: 'Conclusão que fecha com chave de ouro',
            order: 3,
            duration: 20,
            description:
              'Os 5 elementos da proposta de intervenção completa: agente, ação, meio/modo, efeito e detalhamento.',
          },
          {
            title: 'Repertório sociocultural: como ter sempre um',
            order: 4,
            duration: 25,
            description:
              'Filósofos, sociólogos, dados estatísticos e alusões históricas coringas aplicáveis a múltiplos eixos temáticos.',
          },
        ],
      },
      {
        order: 3,
        title: 'Módulo 3 — Escrita na Prática',
        slug: 'm3-escrita-na-pratica',
        icon: '📝',
        badge_label: 'Etapa 3 · Prática',
        description:
          'Domine coesão interparágrafos, pontuação expressiva, conectivos estratégicos e a norma padrão sem rigidez excessiva.',
        tecnica_text:
          'Conectores inter e intraparágrafos, paralelismo sintático, crase e concordância aplicada.',
        mercado_text:
          'Linguagem clara, fluida e impecável exigida na competência gramatical das principais bancas.',
        portfolio_text:
          'Redação reescrita com aplicação de operadores argumentativos e correção gramatical ativa.',
        highlight_color: '#f59e0b',
        lessons: [
          {
            title: 'Coesão e conectivos: o fio invisível',
            order: 1,
            duration: 20,
            description:
              'Como encadear ideias com operadores argumentativos entre os parágrafos para garantir fluidez e nota máxima.',
          },
          {
            title: 'Gramática que conta pontos',
            order: 2,
            duration: 20,
            description:
              'Os pontos da norma culta que os corretores mais observam: concordância, regência e pontuação expressiva.',
          },
          {
            title: 'Norma culta sem travar o texto',
            order: 3,
            duration: 20,
            description:
              'Como usar vocabulário formal com naturalidade, eliminando clichês, redundâncias e gírias do seu texto.',
          },
          {
            title: 'Reescrevendo sua redação',
            order: 4,
            duration: 25,
            description:
              'Oficina prática de refinamento: compare sua primeira versão e aplique os conectivos e correções gramaticais.',
          },
        ],
      },
      {
        order: 4,
        title: 'Módulo 4 — Correção Comentada',
        slug: 'm4-correcao-comentada',
        icon: '🔍',
        badge_label: 'Etapa 4 · Correção',
        description:
          'Aprenda a enxergar sua redação com os olhos da banca, diagnosticar desvios e mensurar sua evolução nota a nota.',
        tecnica_text:
          'Critérios de correção das 5 competências, análise de espelhos de correção e reescrita corretiva.',
        mercado_text:
          'Capacidade crítica de autoavaliação e ajuste rápido aos padrões exigidos pelas bancas avaliadoras.',
        portfolio_text:
          'Diagnóstico detalhado de pontos fracos e segunda versão reescrita com evolução mensurada.',
        highlight_color: '#f59e0b',
        lessons: [
          {
            title: 'Como a correção funciona',
            order: 1,
            duration: 15,
            description:
              'Desmistificando os critérios de avaliação: grade de competências, critérios de desconto e visão do corretor.',
          },
          {
            title: 'Sua redação linha a linha',
            order: 2,
            duration: 25,
            description:
              'Análise detalhada de um texto corrigido: apontamento de erros comuns, falhas de coesão e acertos estratégicos.',
          },
          {
            title: 'Os 5 erros que mais derrubam notas',
            order: 3,
            duration: 20,
            description:
              'Fuga ao tema, tangenciamento, proposta vaga, parágrafo frasal e falta de autoria: como blindar seu texto.',
          },
          {
            title: 'Segunda versão: evolução medida',
            order: 4,
            duration: 25,
            description:
              'Métricas de evolução: reescreva sua redação incorporando o feedback e compare sua nota entre as versões.',
          },
        ],
      },
      {
        order: 5,
        title: 'Módulo 5 — Nota 1000: Polimento Final',
        slug: 'm5-nota-1000-polimento-final',
        icon: '🏆',
        badge_label: 'Etapa 5 · Excelência',
        description:
          'Alcance o topo com análise de modelos nota máxima, treino sob pressão de tempo e checklist infalível antes do envio.',
        tecnica_text:
          'Gestão de tempo de prova, técnicas de rascunho rápido e checklist de revisão final de 5 minutos.',
        mercado_text:
          'Diferencial competitivo para atingir notas 900+ e 1000 nas provas mais disputadas do país.',
        portfolio_text:
          'Portfólio com 3 redações padrão nota 1000 comentadas e prontas para publicação.',
        highlight_color: '#f59e0b',
        lessons: [
          {
            title: 'Modelos de redação nota 1000 comentadas',
            order: 1,
            duration: 30,
            description:
              'Dissecação de redações reais que tiraram nota máxima: padrões de introdução, repertórios e soluções inovadoras.',
          },
          {
            title: 'Treino cronometrado como no dia da prova',
            order: 2,
            duration: 30,
            description:
              'Estratégia de divisão de tempo: leitura do tema (10m), rascunho (30m), passagem a limpo (20m).',
          },
          {
            title: 'Checklist final antes de enviar',
            order: 3,
            duration: 15,
            description:
              'Varredura de 5 minutos: conferência de conectivos, concordância, translineação e título adequado.',
          },
          {
            title: 'Sua redação final e o portfólio',
            order: 4,
            duration: 25,
            description:
              'Consolidação dos resultados, publicação do seu texto na comunidade e conquista do certificado de conclusão.',
          },
        ],
      },
    ]

    // 2) Garantir Turma Oficial em course_classes (caso usem modelo SERPRÓ)
    let redacaoClass = null
    if (courseClassesCol) {
      try {
        const foundClasses = app.findRecordsByFilter(
          'course_classes',
          'course = {:cid} && name = {:name}',
          '-created',
          1,
          0,
          { cid: effectiveCourseId, name: 'Redação 1000 — Turma Oficial' },
        )
        if (foundClasses && foundClasses.length > 0) {
          redacaoClass = foundClasses[0]
        }
      } catch (_) {}

      if (!redacaoClass) {
        try {
          redacaoClass = new Record(courseClassesCol)
          redacaoClass.set('course', effectiveCourseId)
          redacaoClass.set('name', 'Redação 1000 — Turma Oficial')
          redacaoClass.set('schedule_days', 'Flexível / EAD com Mentoria')
          redacaoClass.set('schedule_start_time', '19:00')
          redacaoClass.set('schedule_end_time', '20:30')
          redacaoClass.set('status', 'ativa')
          app.save(redacaoClass)
          console.log('Migração 0157: Turma Redação 1000 criada com sucesso. ID:', redacaoClass.id)
        } catch (e) {
          console.log('Migração 0157: Aviso ao criar course_classes:', e)
        }
      }
    }

    let globalLessonIndex = 0

    // 3) Criação Idempotente dos 5 Módulos e das 20 Aulas
    for (const mod of modulesData) {
      let modRec = null
      try {
        const foundMods = app.findRecordsByFilter(
          'course_modules',
          'course = {:cid} && (slug = {:slug} || title = {:title})',
          'order',
          1,
          0,
          { cid: effectiveCourseId, slug: mod.slug, title: mod.title },
        )
        if (foundMods && foundMods.length > 0) {
          modRec = foundMods[0]
        }
      } catch (_) {}

      if (!modRec) {
        modRec = new Record(modulesCol)
        modRec.set('course', effectiveCourseId)
        modRec.set('title', mod.title)
        modRec.set('slug', mod.slug)
        modRec.set('description', mod.description)
        modRec.set('order', mod.order)
        modRec.set('icon', mod.icon)
        modRec.set('badge_label', mod.badge_label)
        modRec.set('tecnica_text', mod.tecnica_text)
        modRec.set('mercado_text', mod.mercado_text)
        modRec.set('portfolio_text', mod.portfolio_text)
        modRec.set('unlock_all_lessons', true)
        modRec.set('status', 'publicado')
        modRec.set('highlight_color', mod.highlight_color)
        app.save(modRec)
        console.log(`Migração 0157: Módulo ${mod.order} criado: ${mod.title}`)
      } else {
        modRec.set('course', effectiveCourseId)
        modRec.set('title', mod.title)
        modRec.set('slug', mod.slug)
        modRec.set('description', mod.description)
        modRec.set('order', mod.order)
        modRec.set('icon', mod.icon)
        modRec.set('badge_label', mod.badge_label)
        modRec.set('tecnica_text', mod.tecnica_text)
        modRec.set('mercado_text', mod.mercado_text)
        modRec.set('portfolio_text', mod.portfolio_text)
        modRec.set('unlock_all_lessons', true)
        modRec.set('status', 'publicado')
        modRec.set('highlight_color', mod.highlight_color)
        app.save(modRec)
        console.log(`Migração 0157: Módulo ${mod.order} atualizado: ${mod.title}`)
      }

      // 4) Aulas de cada módulo em classroom_lessons
      for (const lesson of mod.lessons) {
        globalLessonIndex++
        let lessonRec = null
        try {
          const foundLessons = app.findRecordsByFilter(
            'classroom_lessons',
            'course_id = {:cid} && title = {:title}',
            '-created',
            1,
            0,
            { cid: effectiveCourseId, title: lesson.title },
          )
          if (foundLessons && foundLessons.length > 0) {
            lessonRec = foundLessons[0]
          }
        } catch (_) {}

        if (!lessonRec) {
          lessonRec = new Record(classroomLessonsCol)
          lessonRec.set('course_id', effectiveCourseId)
          lessonRec.set('module_id', modRec.id)
          lessonRec.set('title', lesson.title)
          lessonRec.set('description', lesson.description)
          lessonRec.set('order', lesson.order)
          lessonRec.set('posicao', globalLessonIndex)
          lessonRec.set('id_da_aula', 'R1000-' + globalLessonIndex)
          lessonRec.set('duration_minutes', lesson.duration)
          lessonRec.set('track', 'Redação')
          lessonRec.set('published', true)
          lessonRec.set('material_url', 'https://www.mudarcurso.com.br/planner-360.html?v=0')
          lessonRec.set('tags', ['Redação 1000', 'Redação', 'Método 5 Etapas', mod.badge_label])
          lessonRec.set(
            'content',
            `<h2>${lesson.title}</h2><p><strong>${mod.title} (${mod.badge_label})</strong></p><p>${lesson.description}</p><p>Pratique as orientações desta aula e aplique no seu rascunho de redação.</p>`,
          )
          app.save(lessonRec)
          console.log(`Migração 0157: Aula criada: ${lesson.title}`)
        } else {
          lessonRec.set('course_id', effectiveCourseId)
          lessonRec.set('module_id', modRec.id)
          lessonRec.set('title', lesson.title)
          lessonRec.set('description', lesson.description)
          lessonRec.set('order', lesson.order)
          lessonRec.set('posicao', globalLessonIndex)
          lessonRec.set('duration_minutes', lesson.duration)
          lessonRec.set('track', 'Redação')
          lessonRec.set('published', true)
          app.save(lessonRec)
          console.log(`Migração 0157: Aula atualizada: ${lesson.title}`)
        }

        // 5) Registro espelho em class_lessons se turma estiver ativa
        if (classLessonsCol && redacaoClass) {
          let classLessonRec = null
          try {
            const foundClassLessons = app.findRecordsByFilter(
              'class_lessons',
              'class = {:cls} && title = {:title}',
              '-created',
              1,
              0,
              { cls: redacaoClass.id, title: lesson.title },
            )
            if (foundClassLessons && foundClassLessons.length > 0) {
              classLessonRec = foundClassLessons[0]
            }
          } catch (_) {}

          if (!classLessonRec) {
            try {
              classLessonRec = new Record(classLessonsCol)
              classLessonRec.set('class', redacaoClass.id)
              classLessonRec.set('title', lesson.title)
              classLessonRec.set('order', globalLessonIndex)
              classLessonRec.set('duration_minutes', lesson.duration)
              classLessonRec.set('summary', lesson.description)
              classLessonRec.set('status', 'agendada')
              app.save(classLessonRec)
            } catch (err) {
              console.log('Migração 0157: Aviso ao espelhar class_lessons:', err)
            }
          }
        }
      }
    }

    console.log('Migração 0157: Grade provisória de Redação 1000 semeada com 5 módulos e 20 aulas.')
  },
  (app) => {
    try {
      const courseId = '6n4wg8xsbbsgb4j'
      const modules = app.findRecordsByFilter('course_modules', 'course = {:cid}', 'order', 50, 0, {
        cid: courseId,
      })
      for (const m of modules) {
        try {
          app.delete(m)
        } catch (_) {}
      }

      const lessons = app.findRecordsByFilter(
        'classroom_lessons',
        'course_id = {:cid}',
        'order',
        100,
        0,
        { cid: courseId },
      )
      for (const l of lessons) {
        try {
          app.delete(l)
        } catch (_) {}
      }
    } catch (_) {}
  },
)
