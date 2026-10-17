migrate(
  (app) => {
    const coursesCol = app.findCollectionByNameOrId('courses')
    const onboardingCol = app.findCollectionByNameOrId('onboarding_configs')
    if (!coursesCol || !onboardingCol) return

    // 1) CURSO: Redação 1000
    // Identidade visual Trilha Redação (migração 0081):
    // accent_color: '#f59e0b', font_family: 'Lato'
    // coverKeyword: 'copywriting creative writing journalism books'
    // bannerKeyword: 'abstract communication editorial warm banner'
    const courseTitle = 'Redação 1000'
    const courseSlug = 'redacao-1000'
    const courseDesc =
      'Do parágrafo travado à redação nota 1000: método passo a passo, correção comentada e prática guiada para dominar a escrita — no Enem, nos concursos e na vida.'
    const coursePrice = 197 // Preço provisório editável no painel

    let courseRecord = null
    try {
      courseRecord = app.findFirstRecordByFilter('courses', 'slug = {:slug} || title = {:title}', {
        slug: courseSlug,
        title: courseTitle,
      })
    } catch (_) {}

    const courseCoverUrl =
      'https://img.usecurling.com/p/1280/720?q=' +
      encodeURIComponent('copywriting creative writing journalism books') +
      '&sig=2001'

    const moduleBannerUrl =
      'https://img.usecurling.com/p/1200/400?q=' +
      encodeURIComponent('abstract communication editorial warm banner') +
      '&sig=2002'

    if (!courseRecord) {
      courseRecord = new Record(coursesCol)
      courseRecord.set('title', courseTitle)
      courseRecord.set('slug', courseSlug)
      courseRecord.set('description', courseDesc)
      courseRecord.set('price', coursePrice)
      courseRecord.set('active', true)
      courseRecord.set('accent_color', '#f59e0b')
      courseRecord.set('font_family', 'Lato')
      courseRecord.set('course_cover', courseCoverUrl)
      courseRecord.set('module_banner_image', moduleBannerUrl)
      courseRecord.set('module_title_style', 'banner')
      courseRecord.set('navigation_settings', {
        progression_mode: 'sequential',
        show_durations: true,
        show_next_module_button: true,
        show_progress_bar: true,
      })
      courseRecord.set('layout_settings', {
        density: 'comfortable',
        sections_order: ['continue', 'modules', 'bonus', 'included'],
        show_stats: true,
      })
      courseRecord.set('addons_settings', {
        enable_certificate: true,
        enable_magiccast: true,
        enable_magicvideo: true,
        enable_mindmap: true,
        enable_polls: true,
        enable_quiz: true,
      })
      app.save(courseRecord)
      console.log('Migração 0156: Curso Redação 1000 criado com sucesso. ID:', courseRecord.id)
    } else {
      // Atualizar campos para garantir paridade com as especificações da trilha
      courseRecord.set('title', courseTitle)
      courseRecord.set('slug', courseSlug)
      courseRecord.set('description', courseDesc)
      courseRecord.set('price', coursePrice)
      courseRecord.set('active', true)
      courseRecord.set('accent_color', '#f59e0b')
      courseRecord.set('font_family', 'Lato')
      if (!courseRecord.getString('course_cover')) {
        courseRecord.set('course_cover', courseCoverUrl)
      }
      if (!courseRecord.getString('module_banner_image')) {
        courseRecord.set('module_banner_image', moduleBannerUrl)
      }
      if (!courseRecord.getString('module_title_style')) {
        courseRecord.set('module_title_style', 'banner')
      }
      app.save(courseRecord)
      console.log('Migração 0156: Curso Redação 1000 já existente atualizado. ID:', courseRecord.id)
    }

    const createdCourseId = courseRecord.id

    // 2) ONBOARDING: scope_type="course", scope_id = createdCourseId
    let onboardingRecord = null
    try {
      onboardingRecord = app.findFirstRecordByFilter(
        'onboarding_configs',
        'scope_type = {:st} && scope_id = {:sid}',
        { st: 'course', sid: createdCourseId },
      )
    } catch (_) {}

    const onboardingTitle = 'Bem-vindo à Redação 1000! ✍️'
    const onboardingSubtitle = 'Do parágrafo travado à nota 1000, um passo por vez'
    const onboardingWelcomeMessage =
      'Que alegria ter você aqui! 🎉 A Redação 1000 foi feita para quem trava na hora de escrever — e quer virar o jogo com método. Aqui você aprende a estrutura que dá nota, treina com correção comentada e acompanha sua evolução redação por redação. Nada de decoreba: é prática guiada, passo a passo, do título à conclusão. Comece pelo primeiro passo abaixo e escreva a sua primeira redação ainda esta semana.'

    const checklistItems = [
      {
        id: 'redacao_step_1',
        title: 'Complete seu perfil e ative as notificações',
        desc: 'Atualize seus dados para receber orientações e avisos de correções.',
        icon: 'user',
        link: '/comunidade/perfil',
        target_url: '/comunidade/perfil',
      },
      {
        id: 'redacao_step_2',
        title: 'Assista à primeira aula e conheça o método das 5 etapas',
        desc: 'Descubra a estrutura lógica dissertativa-argumentativa sem travamento.',
        icon: 'play',
        link: '/comunidade/sala-de-aula',
        target_url: '/comunidade/sala-de-aula',
      },
      {
        id: 'redacao_step_3',
        title: 'Escreva sua primeira redação e envie para correção',
        desc: 'Aplique o esqueleto do tema piloto e receba o feedback detalhado.',
        icon: 'file-text',
        link: '/comunidade/sala-de-aula',
        target_url: '/comunidade/sala-de-aula',
      },
      {
        id: 'redacao_step_4',
        title: 'Se apresente no Chat da Turma e veja as redações dos colegas',
        desc: 'Compartilhe repertórios socioculturais e aprenda em comunidade.',
        icon: 'users',
        link: '/comunidade/grupos',
        target_url: '/comunidade/grupos',
      },
    ]

    if (!onboardingRecord) {
      onboardingRecord = new Record(onboardingCol)
      onboardingRecord.set('scope_type', 'course')
      onboardingRecord.set('scope_id', createdCourseId)
      onboardingRecord.set('title', onboardingTitle)
      onboardingRecord.set('subtitle', onboardingSubtitle)
      onboardingRecord.set('welcome_message', onboardingWelcomeMessage)
      onboardingRecord.set('checklist_items', checklistItems)
      onboardingRecord.set('active', true)
      app.save(onboardingRecord)
      console.log(
        'Migração 0156: Onboarding de Redação 1000 criado com sucesso. ID:',
        onboardingRecord.id,
      )
    } else {
      onboardingRecord.set('title', onboardingTitle)
      onboardingRecord.set('subtitle', onboardingSubtitle)
      onboardingRecord.set('welcome_message', onboardingWelcomeMessage)
      onboardingRecord.set('checklist_items', checklistItems)
      onboardingRecord.set('active', true)
      app.save(onboardingRecord)
      console.log(
        'Migração 0156: Onboarding de Redação 1000 atualizado com sucesso. ID:',
        onboardingRecord.id,
      )
    }
  },
  (app) => {
    try {
      // Reverter onboarding de Redação 1000
      const course = app.findFirstRecordByFilter('courses', 'slug = {:slug}', {
        slug: 'redacao-1000',
      })
      if (course) {
        try {
          const ob = app.findFirstRecordByFilter(
            'onboarding_configs',
            'scope_type = {:st} && scope_id = {:sid}',
            { st: 'course', sid: course.id },
          )
          if (ob) app.delete(ob)
        } catch (_) {}
        app.delete(course)
      }
    } catch (_) {}
  },
)
