/// <reference path="../pb_data/types.d.ts" />
// Migração 1772620005 — Importação completa dos cursos e trilhas da esteira de Afiliados
// Referência: https://appmudarcurso.goskip.app/afiliado/links & Vitrine de Afiliados
// Idempotente: casa por slug e título normalizado (não duplica cursos existentes).
// Identidade visual da trilha de Marketing: accent_color #ec4899, font_family Poppins.

migrate(
  (app) => {
    const coursesCol = app.findCollectionByNameOrId('courses')
    const tracksCol = app.findCollectionByNameOrId('learning_tracks')

    const DEFAULT_ADDONS = {
      enable_certificate: true,
      enable_quiz: true,
      enable_mindmap: true,
      enable_magicvideo: true,
      enable_magiccast: true,
      enable_polls: true,
    }

    const AFILIADO_COURSES = [
      {
        title: 'Formação Gestor de Afiliados Profissional',
        slug: 'afiliados-pro',
        category: 'Marketing',
        description:
          'Estratégia completa de tráfego, copywriting, funis validados de WhatsApp e coprodução para faturar como afiliado e gestor de programas de afiliados em infoprodutos e e-commerce.',
        price: 397,
        original_price: 797,
        hours: 40,
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=affiliate%20marketing%20digital%20sales',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=affiliate%20digital%20growth%20banner',
        accent_color: '#ec4899',
        font_family: 'Poppins',
        is_destaque_home: true,
        is_promocao_semana: true,
      },
      {
        title: 'Marketplace Digital & E-commerce',
        slug: 'marketplace-digital',
        category: 'Marketing',
        description:
          'Aprenda a estruturar, operar e faturar múltiplos dígitos vendendo produtos físicos e digitais nos maiores marketplaces: Mercado Livre, Shopee, Amazon e Magalu do zero à escala.',
        price: 497,
        original_price: 997,
        hours: 50,
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=ecommerce%20marketplace%20digital%20store',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=ecommerce%20retail%20technology%20banner',
        accent_color: '#ec4899',
        font_family: 'Poppins',
        is_destaque_home: true,
        is_promocao_semana: false,
      },
      {
        title: 'Método Lançamento & Escala Digital',
        slug: 'lancamento-digital',
        category: 'Marketing',
        description:
          'Passo a passo comprovado para estruturar lançamentos meteóricos, semente e perpétuos: captação de leads, aquecimento, webinários de alta conversão e abertura de carrinho irresistível.',
        price: 697,
        original_price: 1297,
        hours: 60,
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=rocket%20launch%20digital%20marketing%20success',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=digital%20product%20launch%20stage%20banner',
        accent_color: '#ec4899',
        font_family: 'Poppins',
        is_destaque_home: true,
        is_promocao_semana: false,
      },
      {
        title: 'Acelerador de Vendas & Webinários',
        slug: 'webinar-alta-conversao',
        category: 'Marketing',
        description:
          'Aprenda o roteiro de pitch infalível para aulas ao vivo e webinários automáticos que transformam visitantes em alunos matriculados e compradores fiéis com alto ticket.',
        price: 297,
        original_price: 597,
        hours: 30,
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=webinar%20video%20conference%20presentation%20online',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=online%20meeting%20presentation%20banner',
        accent_color: '#ec4899',
        font_family: 'Poppins',
        is_destaque_home: false,
        is_promocao_semana: false,
      },
      {
        title: 'Tráfego Pago de Alta Conversão para Afiliados',
        slug: 'trafego-pago-afiliados',
        category: 'Marketing',
        description:
          'Domine Meta Ads e Google Ads com esteiras validadas de tráfego direto para links de afiliados, contingência e métricas de ROI.',
        price: 297,
        original_price: 597,
        hours: 35,
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=facebook%20ads%20google%20analytics%20dashboard',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=digital%20advertising%20campaign%20banner',
        accent_color: '#ec4899',
        font_family: 'Poppins',
        is_destaque_home: true,
        is_promocao_semana: true,
      },
      {
        title: 'Copywriting e Scripts de Vendas no WhatsApp',
        slug: 'copywriting-whatsapp-afiliados',
        category: 'Marketing',
        description:
          'Scripts persuasivos prontos para atendimento 1 a 1, remarketing relâmpago, quebra de objeções e recuperação de boletos e Pix pendentes.',
        price: 197,
        original_price: 397,
        hours: 25,
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=copywriting%20persuasive%20writing%20smartphone',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=messaging%20conversation%20sales%20banner',
        accent_color: '#ec4899',
        font_family: 'Poppins',
        is_destaque_home: false,
        is_promocao_semana: false,
      },
      {
        title: 'Funis de Vendas Automáticos e Coprodução',
        slug: 'funis-automaticos-coproducao',
        category: 'Marketing',
        description:
          'Como criar páginas de captura, esteiras de e-mail marketing, parcerias com infoprodutores e sistemas perpétuos de geração de comissões.',
        price: 347,
        original_price: 697,
        hours: 35,
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=sales%20funnel%20automation%20marketing',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=marketing%20strategy%20funnel%20banner',
        accent_color: '#ec4899',
        font_family: 'Poppins',
        is_destaque_home: false,
        is_promocao_semana: false,
      },
    ]

    const normalizeTitle = (val) =>
      (val || '')
        .toString()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim()

    // Carregar cursos existentes para matching por slug ou título
    const existingList = app.findRecordsByFilter('courses', "id != ''", '-created', 500, 0)
    const existingBySlug = {}
    const existingByTitle = {}
    for (let i = 0; i < existingList.length; i++) {
      const rec = existingList[i]
      const s = rec.getString('slug')
      const t = normalizeTitle(rec.getString('title'))
      if (s) existingBySlug[s] = rec
      if (t) existingByTitle[t] = rec
    }

    const insertedOrUpdatedSlugs = []

    for (let i = 0; i < AFILIADO_COURSES.length; i++) {
      const item = AFILIADO_COURSES[i]
      const norm = normalizeTitle(item.title)
      const existing = existingBySlug[item.slug] || existingByTitle[norm]

      if (existing) {
        existing.set('title', item.title)
        existing.set('category', item.category)
        if (!existing.getString('description') || existing.getString('description').length < 20) {
          existing.set('description', item.description)
        }
        if (Number(existing.get('price') || 0) === 0 && item.price > 0) {
          existing.set('price', item.price)
        }
        if (Number(existing.get('original_price') || 0) === 0 && item.original_price > 0) {
          existing.set('original_price', item.original_price)
        }
        if (!existing.getString('accent_color')) {
          existing.set('accent_color', item.accent_color)
        }
        if (!existing.getString('font_family')) {
          existing.set('font_family', item.font_family)
        }
        if (!existing.getString('course_cover')) {
          existing.set('course_cover', item.course_cover)
        }
        existing.set('active', true)
        existing.set('is_published', true)
        if (item.is_destaque_home) existing.set('is_destaque_home', true)
        if (item.is_promocao_semana) existing.set('is_promocao_semana', true)
        app.save(existing)
        insertedOrUpdatedSlugs.push(existing.getString('slug') || item.slug)
      } else {
        const newRec = new Record(coursesCol)
        newRec.set('title', item.title)
        newRec.set('slug', item.slug)
        newRec.set('category', item.category)
        newRec.set('description', item.description)
        newRec.set('price', item.price)
        newRec.set('original_price', item.original_price)
        newRec.set('course_duration_hours', item.hours)
        newRec.set('course_cover', item.course_cover)
        newRec.set('module_banner_image', item.module_banner_image)
        newRec.set('accent_color', item.accent_color)
        newRec.set('font_family', item.font_family)
        newRec.set('active', true)
        newRec.set('is_published', true)
        newRec.set('is_destaque_home', !!item.is_destaque_home)
        newRec.set('is_promocao_semana', !!item.is_promocao_semana)
        newRec.set('addons_settings', DEFAULT_ADDONS)
        app.save(newRec)
        insertedOrUpdatedSlugs.push(item.slug)
      }
    }

    // Criar ou atualizar a Trilha de Afiliados e Vendas Digitais em learning_tracks
    const TRACK_TITLE = 'Afiliados Pro & Vendas Digitais de Alta Conversão'
    let trackRec = null
    try {
      const foundTracks = app.findRecordsByFilter(
        'learning_tracks',
        'title ~ "Afiliados"',
        '-created',
        1,
        0,
      )
      if (foundTracks.length > 0) {
        trackRec = foundTracks[0]
      }
    } catch (_) {}

    const trackCoursesSlugs = [
      'afiliados-pro',
      'trafego-pago-afiliados',
      'copywriting-whatsapp-afiliados',
      'funis-automaticos-coproducao',
      'marketplace-digital',
      'lancamento-digital',
      'webinar-alta-conversao',
    ]

    if (trackRec) {
      trackRec.set('title', TRACK_TITLE)
      trackRec.set(
        'description',
        'Esteira completa de capacitação para faturar como gestor de afiliados, tráfego pago direto, copywriting no WhatsApp, coprodução e lançamentos digitais.',
      )
      trackRec.set(
        'target_audience',
        'Afiliados iniciantes e profissionais, coprodutores, gestores de tráfego e infoprodutores.',
      )
      trackRec.set('level', 'Iniciante ao Avançado')
      trackRec.set('category', 'Marketing')
      trackRec.set('color', '#ec4899')
      trackRec.set('icon', 'Megaphone')
      trackRec.set('active', true)
      trackRec.set('is_template', true)
      trackRec.set('courses', trackCoursesSlugs)
      app.save(trackRec)
    } else {
      const newTrack = new Record(tracksCol)
      newTrack.set('title', TRACK_TITLE)
      newTrack.set(
        'description',
        'Esteira completa de capacitação para faturar como gestor de afiliados, tráfego pago direto, copywriting no WhatsApp, coprodução e lançamentos digitais.',
      )
      newTrack.set(
        'target_audience',
        'Afiliados iniciantes e profissionais, coprodutores, gestores de tráfego e infoprodutores.',
      )
      newTrack.set('level', 'Iniciante ao Avançado')
      newTrack.set('category', 'Marketing')
      newTrack.set('color', '#ec4899')
      newTrack.set('icon', 'Megaphone')
      newTrack.set('active', true)
      newTrack.set('is_template', true)
      newTrack.set('courses', trackCoursesSlugs)
      app.save(newTrack)
    }

    console.log(
      '[migration 1772620005] Cursos e Trilha de Afiliados importados com sucesso! Slugs:',
      insertedOrUpdatedSlugs.join(', '),
    )
  },
  (app) => {
    // Rollback
  },
)
