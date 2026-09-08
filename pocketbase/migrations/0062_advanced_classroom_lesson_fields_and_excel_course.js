migrate(
  (app) => {
    // 1. Adicionar campos avançados na coleção classroom_lessons para suportar o novo Editor Avançado
    const lessonsCol = app.findCollectionByNameOrId('classroom_lessons')

    // Permitir criar, atualizar e excluir aulas autenticadas/admin
    // (Garante que o admin e operações de reordenação funcionem perfeitamente)
    lessonsCol.createRule = "@request.auth.id != ''"
    lessonsCol.updateRule = "@request.auth.id != ''"
    lessonsCol.deleteRule = "@request.auth.id != ''"

    // Novos campos JSON / Text para mídias incorporadas, laboratório prático, quiz da aula, scorm, links, tags, notas e premium
    const newFields = [
      { name: 'course_id', type: 'text' },
      { name: 'embeds', type: 'json' },
      { name: 'lab_config', type: 'json' },
      { name: 'quiz_config', type: 'json' },
      { name: 'scorm_config', type: 'json' },
      { name: 'scorm_file', type: 'file', maxSize: 104857600 }, // 100MB
      { name: 'external_links', type: 'json' },
      { name: 'tags', type: 'json' },
      { name: 'admin_notes', type: 'text' },
      { name: 'is_premium', type: 'bool' },
      { name: 'premium_min_plan', type: 'text' },
      { name: 'premium_min_xp', type: 'number' },
      { name: 'premium_lock_message', type: 'text' },
    ]

    for (const f of newFields) {
      if (!lessonsCol.fields.getByName(f.name)) {
        if (f.type === 'text') {
          lessonsCol.fields.add(new TextField({ name: f.name }))
        } else if (f.type === 'json') {
          lessonsCol.fields.add(new JSONField({ name: f.name }))
        } else if (f.type === 'bool') {
          lessonsCol.fields.add(new BoolField({ name: f.name }))
        } else if (f.type === 'number') {
          lessonsCol.fields.add(new NumberField({ name: f.name }))
        } else if (f.type === 'file') {
          lessonsCol.fields.add(
            new FileField({
              name: f.name,
              maxSize: f.maxSize,
              mimeTypes: [
                'application/zip',
                'application/x-zip-compressed',
                'application/octet-stream',
              ],
            }),
          )
        }
      }
    }
    app.save(lessonsCol)

    // 2. Garantir o curso "Excel Essencial para o Trabalho" na coleção courses
    const coursesCol = app.findCollectionByNameOrId('courses')
    coursesCol.createRule = "@request.auth.id != ''"
    coursesCol.updateRule = "@request.auth.id != ''"
    coursesCol.deleteRule = "@request.auth.id != ''"
    app.save(coursesCol)

    let excelCourse = null
    try {
      excelCourse = app.findFirstRecordByData('courses', 'slug', 'excel-essencial-para-o-trabalho')
    } catch (_) {
      try {
        excelCourse = app.findFirstRecordByData(
          'courses',
          'title',
          'Excel Essencial para o Trabalho',
        )
      } catch (_) {}
    }

    if (!excelCourse) {
      excelCourse = new Record(coursesCol)
      excelCourse.set('title', 'Excel Essencial para o Trabalho')
      excelCourse.set('slug', 'excel-essencial-para-o-trabalho')
      excelCourse.set(
        'description',
        'Domine as planilhas mais usadas no mercado de trabalho com fórmulas, automações, formatação executiva e relatórios práticos.',
      )
      excelCourse.set('price', 0) // Grátis
      excelCourse.set('active', true)
      app.save(excelCourse)
    } else {
      excelCourse.set('title', 'Excel Essencial para o Trabalho')
      excelCourse.set('price', 0)
      excelCourse.set('active', true)
      app.save(excelCourse)
    }

    // 3. Atualizar configurações de cabeçalho do curso Excel em app_settings
    const appSettingsCol = app.findCollectionByNameOrId('app_settings')
    const saveSetting = (key, textVal, desc) => {
      try {
        const rec = app.findFirstRecordByData('app_settings', 'key', key)
        rec.set('value_text', textVal)
        rec.set('value_bool', true)
        app.save(rec)
      } catch (_) {
        const rec = new Record(appSettingsCol)
        rec.set('key', key)
        rec.set('value_text', textVal)
        rec.set('value_bool', true)
        rec.set('description', desc)
        app.save(rec)
      }
    }

    saveSetting(
      'course_excel_header',
      JSON.stringify({
        title: 'Excel Essencial para o Trabalho',
        tagline: 'Equipe MudarCurso · 12 aulas · Grátis',
        author: 'Equipe MudarCurso',
        lessonsCount: 12,
        priceLabel: 'Grátis',
        status: 'Publicado',
        highlightQuote:
          'Fórmulas essenciais, relatórios e dashboards para alavancar sua carreira corporativa!',
        totalHours: '3h',
      }),
      'Configurações do cabeçalho do curso Excel Essencial para o Trabalho',
    )

    // 4. Semear as 12 aulas exatamente como exibidas na captura 3
    const excelLessonsDef = [
      {
        order: 1,
        title: 'Conhecendo a tela do Excel',
        duration: 12,
        desc: 'Visão geral da interface do Excel: faixa de opções, barra de fórmulas, linhas, colunas, células e pastas de trabalho.',
      },
      {
        order: 2,
        title: 'Digitando e formatando dados',
        duration: 14,
        desc: 'Tipos de dados: texto, números, datas e valores em moeda. Alinhamento, bordas, cores de preenchimento e estilos rápidos.',
      },
      {
        order: 3,
        title: 'Organizando planilhas e abas',
        duration: 13,
        desc: 'Como criar, renomear, colorir e duplicar abas de planilha. Navegação ágil entre pastas e organização visual de projetos.',
      },
      {
        order: 4,
        title: 'Atalhos que economizam tempo',
        duration: 11,
        desc: 'Os atalhos indispensáveis do teclado no dia a dia: seleção rápida, formatação imediata, cópia inteligente e navegação.',
      },
      {
        order: 5,
        title: 'Somar, média e contagem',
        duration: 15,
        desc: 'Uso das funções matemáticas fundamentais: SOMA, MÉDIA, CONT.VALORES e CONT.SE com exemplos do setor financeiro.',
      },
      {
        order: 6,
        title: 'SE e condições no dia a dia',
        duration: 16,
        desc: 'Como aplicar a lógica condicional SE, E e OU para categorizar despesas, aprovar orçamentos e automatizar diagnósticos.',
      },
      {
        order: 7,
        title: 'PROCV e busca de informações',
        duration: 18,
        desc: 'Localização automatizada de preços, produtos e dados cadastrais em tabelas cruzadas com a função PROCV e PROCX.',
      },
      {
        order: 8,
        title: 'Corrigindo erros comuns',
        duration: 12,
        desc: 'Identificação e resolução de erros típicos como #N/D, #VALOR!, referências circulares e formatações incoerentes.',
      },
      {
        order: 9,
        title: 'Tabelas dinâmicas e relatórios rápidos',
        duration: 17,
        desc: 'Criação de resumos executivos, agrupamentos de datas, segmentação de dados e relatórios gerenciais sem precisar de fórmulas complexas.',
      },
      {
        order: 10,
        title: 'Gráficos profissionais para apresentações',
        duration: 15,
        desc: 'Gráficos de barras, colunas, linhas e pizza. Escolha do visual correto para impressionar em reuniões e relatórios.',
      },
      {
        order: 11,
        title: 'Automações simples e proteção de planilhas',
        duration: 14,
        desc: 'Como proteger células sensíveis com senha, travar fórmulas e criar fluxos seguros para compartilhamento em equipe.',
      },
      {
        order: 12,
        title: 'Projeto prático: Controle Financeiro Completo',
        duration: 20,
        desc: 'Desenvolvimento passo a passo de uma planilha financeira corporativa completa com dashboard, alertas de metas e fechamento mensal.',
      },
    ]

    for (const item of excelLessonsDef) {
      let lessonRec = null
      try {
        lessonRec = app.findFirstRecordByData('classroom_lessons', 'title', item.title)
      } catch (_) {}

      if (!lessonRec) {
        lessonRec = new Record(lessonsCol)
        lessonRec.set('title', item.title)
        lessonRec.set('description', item.desc)
        lessonRec.set('order', item.order)
        lessonRec.set('duration_minutes', item.duration)
        lessonRec.set('track', 'Informática')
        lessonRec.set('course_id', excelCourse.id)
        lessonRec.set('published', true)
        lessonRec.set('material_url', 'https://www.mudarcurso.com.br/planner-360.html?v=0')
        lessonRec.set('tags', ['Excel', 'Produtividade', 'Trabalho'])
        lessonRec.set('embeds', [])
        lessonRec.set('lab_config', {
          enabled: false,
          tasks: [],
          instructions: '',
        })
        lessonRec.set('quiz_config', {
          questions: [],
        })
        lessonRec.set('external_links', [])
        app.save(lessonRec)
      } else {
        lessonRec.set('order', item.order)
        lessonRec.set('duration_minutes', item.duration)
        lessonRec.set('course_id', excelCourse.id)
        lessonRec.set('published', true)
        if (!lessonRec.get('tags')) {
          lessonRec.set('tags', ['Excel', 'Produtividade', 'Trabalho'])
        }
        app.save(lessonRec)
      }
    }
  },
  (app) => {
    // Rollback leve
  },
)
