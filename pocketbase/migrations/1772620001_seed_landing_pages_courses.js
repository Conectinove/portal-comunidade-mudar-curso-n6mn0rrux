migrate(
  (app) => {
    const coursesCol = app.findCollectionByNameOrId('courses')

    const newCourses = [
      {
        title: 'Marketplace Digital & E-commerce',
        slug: 'marketplace-digital',
        description:
          'Aprenda a estruturar, operar e faturar múltiplos dígitos vendendo produtos físicos e digitais nos maiores marketplaces: Mercado Livre, Shopee, Amazon e Magalu do zero à escala.',
        price: 497,
        original_price: 997,
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=ecommerce%20marketplace%20digital%20store',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=ecommerce%20retail%20technology%20banner',
        accent_color: '#8b5cf6',
        font_family: 'Quicksand',
        active: true,
        is_published: true,
        is_destaque_home: true,
        is_promocao_semana: false,
        addons_settings: {
          enable_certificate: true,
          enable_quiz: true,
          enable_mindmap: true,
          enable_magicvideo: true,
          enable_magiccast: true,
          enable_polls: true,
        },
      },
      {
        title: 'Formação Gestor de Afiliados Profissional',
        slug: 'afiliados-pro',
        description:
          'Estratégia completa de tráfego, copywriting, funis validados e coprodução para faturar como afiliado e gestor de programas de afiliados em infoprodutos e e-commerce.',
        price: 397,
        original_price: 797,
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=affiliate%20marketing%20digital%20sales',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=affiliate%20digital%20growth%20banner',
        accent_color: '#ec4899',
        font_family: 'Poppins',
        active: true,
        is_published: true,
        is_destaque_home: true,
        is_promocao_semana: true,
        addons_settings: {
          enable_certificate: true,
          enable_quiz: true,
          enable_mindmap: true,
          enable_magicvideo: true,
          enable_magiccast: true,
          enable_polls: true,
        },
      },
      {
        title: 'Método Lançamento & Escala Digital',
        slug: 'lancamento-digital',
        description:
          'Passo a passo comprovado para estruturar lançamentos meteóricos, semente e clássicos: captação de leads, aquecimento, webinários de alta conversão e abertura de carrinho irresistível.',
        price: 697,
        original_price: 1297,
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=rocket%20launch%20digital%20marketing%20success',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=digital%20product%20launch%20stage%20banner',
        accent_color: '#0ea5e9',
        font_family: 'Montserrat',
        active: true,
        is_published: true,
        is_destaque_home: true,
        is_promocao_semana: false,
        addons_settings: {
          enable_certificate: true,
          enable_quiz: true,
          enable_mindmap: true,
          enable_magicvideo: true,
          enable_magiccast: true,
          enable_polls: true,
        },
      },
      {
        title: 'Acelerador de Vendas & Webinários',
        slug: 'webinar-alta-conversao',
        description:
          'Aprenda o roteiro de pitch infalível para aulas ao vivo e webinários automáticos que transformam visitantes em alunos matriculados e compradores fiéis com alto ticket.',
        price: 297,
        original_price: 597,
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=webinar%20video%20conference%20presentation%20online',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=online%20meeting%20presentation%20banner',
        accent_color: '#6366f1',
        font_family: 'Inter',
        active: true,
        is_published: true,
        is_destaque_home: false,
        is_promocao_semana: false,
        addons_settings: {
          enable_certificate: true,
          enable_quiz: true,
          enable_mindmap: true,
          enable_magicvideo: true,
          enable_magiccast: true,
          enable_polls: true,
        },
      },
    ]

    for (const item of newCourses) {
      try {
        const existing = app.findFirstRecordByFilter('courses', `slug = '${item.slug}'`)
        if (existing) {
          existing.set('title', item.title)
          existing.set('description', item.description)
          existing.set('price', item.price)
          existing.set('active', true)
          existing.set('is_published', true)
          app.save(existing)
        }
      } catch (_) {
        const record = new Record(coursesCol)
        record.set('title', item.title)
        record.set('slug', item.slug)
        record.set('description', item.description)
        record.set('price', item.price)
        record.set('original_price', item.original_price)
        record.set('course_cover', item.course_cover)
        record.set('module_banner_image', item.module_banner_image)
        record.set('accent_color', item.accent_color)
        record.set('font_family', item.font_family)
        record.set('active', item.active)
        record.set('is_published', item.is_published)
        record.set('is_destaque_home', item.is_destaque_home)
        record.set('is_promocao_semana', item.is_promocao_semana)
        record.set('addons_settings', item.addons_settings)
        app.save(record)
      }
    }
  },
  (app) => {
    const slugs = [
      'marketplace-digital',
      'afiliados-pro',
      'lancamento-digital',
      'webinar-alta-conversao',
    ]
    for (const slug of slugs) {
      try {
        const rec = app.findFirstRecordByFilter('courses', `slug = '${slug}'`)
        if (rec) app.delete(rec)
      } catch (_) {}
    }
  },
)
