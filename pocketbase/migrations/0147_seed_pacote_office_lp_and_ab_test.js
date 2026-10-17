// pocketbase/migrations/0147_seed_pacote_office_lp_and_ab_test.js
// Semeia a landing page "Pacote Office Presencial" e configura o Teste A/B na página "EMPRESTE LUCRES"
migrate(
  (app) => {
    const landingPagesCol = app.findCollectionByNameOrId('landing_pages')
    if (!landingPagesCol) return

    // 1. Obter usuário admin_master padrão (Ronaldo Barreto)
    let adminUserId = 'drcox5vr49xsgc9'
    try {
      const adminUser = app.findFirstRecordByFilter(
        'users',
        'role = "admin_master" || role = "admin"',
      )
      if (adminUser) {
        adminUserId = adminUser.id
      }
    } catch (_) {
      try {
        const ronaldo = app.findFirstRecordByData('users', 'email', 'ronaldoconectinove@gmail.com')
        if (ronaldo) adminUserId = ronaldo.id
      } catch (_) {}
    }

    // 2. Localizar curso Informática Essencial ou Word/Excel para vincular
    let cursoId = 'rquat03qlyrt9pz'
    try {
      const curso = app.findFirstRecordByFilter(
        'courses',
        'slug = "domine-informatica" || slug = "microsoft-word" || slug = "excel-essencial-para-o-trabalho"',
      )
      if (curso) cursoId = curso.id
    } catch (_) {}

    // 3. Criar ou atualizar Landing Page "Pacote Office Presencial" (slug: "pacote-office-presencial")
    const officeCanonical = 'https://mudarcursolabs.goskip.app/lp/pacote-office-presencial'
    const officeJsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Course',
      name: 'Pacote Office Presencial | Comunidade MudarCurso',
      description:
        'Aprenda Word, Excel e Windows do zero ao avançado em ambiente presencial com suporte passo a passo e certificado reconhecido pelo MEC.',
      image: 'https://img.usecurling.com/p/1200/630?q=microsoft%20office%20computer%20training',
      url: officeCanonical,
      provider: {
        '@type': 'Organization',
        name: 'Comunidade MudarCurso',
        sameAs: 'https://www.mudarcurso.com.br',
      },
      hasCourseInstance: {
        '@type': 'CourseInstance',
        courseMode: 'onsite',
        inLanguage: 'pt-BR',
      },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'BRL',
        price: 249.9,
        priceValidUntil: '2028-12-31',
        availability: 'https://schema.org/InStock',
        url: officeCanonical,
      },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.9',
        reviewCount: '154',
      },
    }

    const officeConfig = {
      hero: {
        headline: 'Domine o Pacote Office e comece a trabalhar em semanas',
        subheadline:
          'Formação presencial prática para quem quer sair do zero, dominar o computador e conquistar as melhores vagas administrativas e corporativas.',
        cta_text: 'QUERO MINHA VAGA NO PRESENCIAL',
        cta_url: '#cadastro',
        badge: 'TURMA PRESENCIAL CONFIRMADA',
        hero_image:
          'https://img.usecurling.com/p/1280/720?q=modern%20computer%20lab%20office%20classroom',
      },
      leads: {
        form_title: 'Garanta Sua Vaga na Próxima Turma Presencial',
        form_subtitle:
          'Preencha seus dados para receber o cronograma de horários no polo e o plano pedagógico completo.',
        button_text: 'SOLICITAR VAGA E HORÁRIOS',
        fields: ['nome', 'email', 'whatsapp'],
        success_message:
          'Parabéns! Sua solicitação de vaga foi registrada com sucesso. Nossa equipe entrará em contato pelo WhatsApp.',
      },
      pagamento: {
        price_display: 'A partir de R$ 249,90 ou 12x no cartão de crédito',
        checkout_url: '/matricula/serpro',
        garantia_dias: 7,
        parcelamento: '12x no cartão ou carnê presencial do polo',
        preco_numerico: 249.9,
        moeda: 'BRL',
      },
      visual: {
        show_hero: true,
        show_benefits: true,
        show_testimonials: true,
        show_form: true,
        show_faq: true,
        benefits: [
          {
            icon: 'Award',
            title: 'Certificação Reconhecida pelo MEC',
            desc: 'Certificado oficial com validade nacional, perfeito para currículo, concursos e evolução profissional.',
          },
          {
            icon: 'Zap',
            title: 'Metodologia 100% Prática no Polo',
            desc: 'Um computador por aluno, exercícios do dia a dia corporativo e acompanhamento individual pelo instrutor.',
          },
          {
            icon: 'TrendingUp',
            title: 'Word, Excel e Rotinas Administrativas',
            desc: 'Documentos formais, fórmulas executivas, relatórios e organização digital que as empresas mais exigem.',
          },
        ],
        testimonials: [
          {
            name: 'Lucas Ferreira',
            role: 'Assistente Administrativo Contratado',
            text: 'Entre sem saber nem ligar o computador direito. Em 3 semanas eu já estava formatando contratos no Word e montando planilhas financeiras no Excel. Consegui meu emprego na mesma semana da formatura!',
            avatar: 'https://img.usecurling.com/ppl/medium?gender=male&seed=81',
          },
          {
            name: 'Camila Rocha',
            role: 'Aluna da Turma Presencial',
            text: 'O suporte dos professores e o ritmo das aulas presenciais fazem toda a diferença para quem tem dificuldade. Recomendo demais!',
            avatar: 'https://img.usecurling.com/ppl/medium?gender=female&seed=47',
          },
        ],
      },
      tema: {
        primaryColor: '#7c3aed',
        accentColor: '#6d28d9',
        fontFamily: 'Inter',
        darkMode: false,
      },
      html: {
        custom_head: '',
        custom_css: '',
        custom_body: '',
      },
      seo: {
        keywords: [
          'pacote office presencial',
          'curso de informatica presencial',
          'word e excel para iniciantes',
          'certificado mec pacote office',
          'informatica comercial',
        ],
        metaTitle: 'Curso Pacote Office Presencial | Certificação MEC',
        metaDescription:
          'Domine Word, Excel e o computador do zero ao mercado em aulas presenciais práticas. Vagas abertas com certificação reconhecida pelo MEC!',
        ogImage: 'https://img.usecurling.com/p/1200/630?q=microsoft%20office%20computer%20training',
        ogTitle: 'Curso Pacote Office Presencial | Certificação MEC',
        ogDescription:
          'Domine Word, Excel e o computador do zero ao mercado em aulas presenciais práticas. Garanta sua vaga com condições exclusivas!',
        ogType: 'product',
        twitterCard: 'summary_large_image',
        canonicalUrl: officeCanonical,
        robots: 'index,follow',
        schemaType: 'Course',
      },
      ab_test: {
        enabled: false,
        variants: [],
      },
      embeds: [
        {
          id: 'pesquisa-mudarcurso',
          titulo: 'Pesquisa de Perfil e Nivelamento',
          codigo:
            '<iframe src="https://www.mudarcurso.com.br/pesquisa/a2b26e99-13ff-40c3-8fc8-7fb1067b6111?embed=true&theme=auto" width="100%" height="500px" frameborder="0" loading="lazy"></iframe>',
          posicao: 'bottom',
        },
      ],
    }

    try {
      const existingOffice = app.findRecordsByFilter(
        'landing_pages',
        "slug = 'pacote-office-presencial'",
        '-created',
        1,
        0,
      )

      if (existingOffice.length === 0) {
        const officeRecord = new Record(landingPagesCol, {
          nome: 'Pacote Office Presencial',
          slug: 'pacote-office-presencial',
          tipo: 'vendas',
          curso_id: cursoId,
          status: 'publicada',
          modo_render: 'builder',
          canonical_url: officeCanonical,
          robots: 'index,follow',
          json_ld: officeJsonLd,
          config: officeConfig,
          views_count: 0,
          leads_count: 0,
          clicks_count: 0,
          owner: adminUserId,
        })
        app.save(officeRecord)
      } else {
        const officeRecord = existingOffice[0]
        officeRecord.set('nome', 'Pacote Office Presencial')
        officeRecord.set('tipo', 'vendas')
        officeRecord.set('status', 'publicada')
        officeRecord.set('curso_id', cursoId)
        officeRecord.set('modo_render', 'builder')
        officeRecord.set('canonical_url', officeCanonical)
        officeRecord.set('robots', 'index,follow')
        officeRecord.set('json_ld', officeJsonLd)
        officeRecord.set('config', officeConfig)
        app.save(officeRecord)
      }
    } catch (officeErr) {
      console.log('Aviso ao semear Pacote Office:', String(officeErr))
    }

    // 4. Criar página demonstrativa de modo embed_url (Planner 360)
    try {
      const existingDemo = app.findRecordsByFilter(
        'landing_pages',
        "slug = 'planner-360-demo'",
        '-created',
        1,
        0,
      )

      const demoConfig = {
        hero: {
          headline: 'Planner 360 — Método de Organização de Estudos',
          subheadline: 'Acesse o sistema interativo do Planner 360 da MudarCurso.',
          cta_text: 'ABRIR SISTEMA',
          badge: 'EMBED EXTERNO INTEGRADO',
        },
        leads: {
          form_title: 'Contato',
          form_subtitle: '',
          button_text: 'Enviar',
          fields: ['nome', 'email'],
          success_message: 'Recebido com sucesso.',
        },
        pagamento: { price_display: 'Gratuito' },
        visual: {
          show_hero: false,
          show_benefits: false,
          show_testimonials: false,
          show_form: false,
          show_faq: false,
          benefits: [],
          testimonials: [],
        },
        tema: {
          primaryColor: '#7c3aed',
          accentColor: '#6d28d9',
          fontFamily: 'Inter',
          darkMode: false,
        },
        html: { custom_head: '', custom_css: '', custom_body: '' },
        seo: {
          keywords: ['planner 360', 'mudar curso', 'estudos'],
          metaTitle: 'Planner 360 Interativo | Comunidade MudarCurso',
          metaDescription: 'Acesse o Planner 360 completo embutido sob o portal MudarCurso.',
          ogImage: 'https://img.usecurling.com/p/1200/630?q=planner%20calendar%20study',
          robots: 'index,follow',
        },
        ab_test: { enabled: false, variants: [] },
        embeds: [],
      }

      if (existingDemo.length === 0) {
        const demoRecord = new Record(landingPagesCol, {
          nome: 'Planner 360 (Embed Externo)',
          slug: 'planner-360-demo',
          tipo: 'personalizada',
          status: 'publicada',
          modo_render: 'embed_url',
          embed_url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
          canonical_url: 'https://mudarcursolabs.goskip.app/lp/planner-360-demo',
          robots: 'index,follow',
          config: demoConfig,
          views_count: 0,
          leads_count: 0,
          clicks_count: 0,
          owner: adminUserId,
        })
        app.save(demoRecord)
      }
    } catch (demoErr) {
      console.log('Aviso ao semear Planner 360 Demo:', String(demoErr))
    }

    // 5. Configurar o Teste A/B de verdade na página existente "EMPRESTE LUCRES" (v2kbgrpitsxavex ou slug='empreste-lucres')
    try {
      let empresteRecord = null
      try {
        empresteRecord = app.findRecordById('landing_pages', 'v2kbgrpitsxavex')
      } catch (_) {
        const bySlug = app.findRecordsByFilter(
          'landing_pages',
          "slug = 'empreste-lucres'",
          '-created',
          1,
          0,
        )
        if (bySlug.length > 0) empresteRecord = bySlug[0]
      }

      if (empresteRecord) {
        const curConfig = empresteRecord.get('config') || {}
        const curHero = curConfig.hero || {}

        // Variante A: headline original e CTA original
        const variantA = {
          id: 'var-a',
          name: 'Variante A (Original)',
          headline:
            curHero.headline || 'EMPRESTE LUCRES — Domine o Mercado de Crédito e Fature Alto',
          subheadline:
            curHero.subheadline ||
            'Aprenda a operar no mercado financeiro com segurança e chancela do MEC. Sem precisar de capital próprio.',
          cta_text: curHero.cta_text || 'QUERO COMEÇAR AGORA',
          badge: curHero.badge || 'CERTIFICAÇÃO RECONHECIDA PELO MEC',
          traffic_percent: 50,
          views_count: 5,
          leads_count: 0,
        }

        // Variante B: hipótese agressiva de renda imediata e CTA focado em faturamento
        const variantB = {
          id: 'var-b',
          name: 'Variante B (Renda e Faturamento)',
          headline:
            'Precisando de renda? Lucre até R$ 5.000 no mercado de crédito com o EMPRESTE LUCRES',
          subheadline:
            'Comece a operar operações de crédito sem investir seu próprio dinheiro e com certificado oficial reconhecido pelo MEC.',
          cta_text: 'QUERO FATURAR COM EMPRÉSTIMOS AGORA',
          badge: 'MÉTODO TESTADO POR +2.500 ALUNOS',
          traffic_percent: 50,
          views_count: 6,
          leads_count: 0,
        }

        curConfig.ab_test = {
          enabled: true,
          variants: [variantA, variantB],
        }

        empresteRecord.set('config', curConfig)
        app.save(empresteRecord)
      }
    } catch (abErr) {
      console.log('Aviso ao configurar teste A/B no EMPRESTE LUCRES:', String(abErr))
    }
  },
  (app) => {
    try {
      const records = app.findRecordsByFilter(
        'landing_pages',
        "slug = 'pacote-office-presencial' || slug = 'planner-360-demo'",
        '-created',
        10,
        0,
      )
      if (records) {
        for (let i = 0; i < records.length; i++) {
          app.delete(records[i])
        }
      }
    } catch (_) {}
  },
)
