migrate(
  (app) => {
    // ------------------------------------------------------------------------
    // FUNÇÕES AUXILIARES DE GERAÇÃO DETERMINÍSTICA DE SVG COMPACTO (< 2500 chars)
    // Respeita o limite de 5000 caracteres do campo `cover_image` (TextField do PB)
    // ------------------------------------------------------------------------

    function hashTheme(theme) {
      var h = 0x811c9dc5
      for (var i = 0; i < theme.length; i++) {
        h ^= theme.charCodeAt(i)
        h = Math.imul(h, 0x01000193) >>> 0
      }
      return h >>> 0
    }

    var PALETTES = [
      ['#7c3aed', '#c026d3', '#4f46e5'],
      ['#4c1d95', '#7c3aed', '#2563eb'],
      ['#a21caf', '#db2777', '#7c3aed'],
      ['#4338ca', '#0891b2', '#7c3aed'],
      ['#0e7490', '#2563eb', '#06b6d4'],
      ['#5b21b6', '#8b5cf6', '#22d3ee'],
    ]

    function generateProceduralSvgCompact(theme, title, emoji, footer) {
      var clean = (theme || 'Comunidade MudarCurso').trim()
      var seed = hashTheme(clean.toLowerCase())
      var colors = PALETTES[seed % PALETTES.length]
      var safeTitle = (title || clean).trim()
      var safeFooter = footer || 'Comunidade MudarCurso · 2026'

      var svg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">' +
        '<defs>' +
        '<linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">' +
        '<stop offset="0%" stop-color="' +
        colors[0] +
        '"/>' +
        '<stop offset="55%" stop-color="' +
        colors[1] +
        '"/>' +
        '<stop offset="100%" stop-color="' +
        colors[2] +
        '"/>' +
        '</linearGradient>' +
        '<radialGradient id="v" cx="20%" cy="20%" r="80%">' +
        '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.18"/>' +
        '<stop offset="100%" stop-color="#000000" stop-opacity="0.32"/>' +
        '</radialGradient>' +
        '</defs>' +
        '<rect width="1280" height="720" fill="url(#bg)"/>' +
        '<rect width="1280" height="720" fill="url(#v)"/>' +
        '<circle cx="240" cy="180" r="140" fill="none" stroke="' +
        colors[0] +
        '" stroke-opacity="0.28" stroke-width="2"/>' +
        '<circle cx="1060" cy="540" r="160" fill="none" stroke="' +
        colors[2] +
        '" stroke-opacity="0.25" stroke-width="2"/>' +
        '<circle cx="980" cy="180" r="90" fill="none" stroke="#ffffff" stroke-opacity="0.15" stroke-width="1.5"/>' +
        '<circle cx="180" cy="560" r="110" fill="none" stroke="#ffffff" stroke-opacity="0.12" stroke-width="1.5"/>' +
        '<rect x="0" y="0" width="10" height="720" fill="#ffffff" fill-opacity="0.25"/>' +
        '<text x="640" y="270" font-family="-apple-system,BlinkMacSystemFont,Segoe UI Emoji,Noto Color Emoji,sans-serif" font-size="140" text-anchor="middle" dominant-baseline="middle">' +
        emoji +
        '</text>' +
        '<text x="640" y="470" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-weight="900" font-size="50" fill="#ffffff" text-anchor="middle">' +
        safeTitle +
        '</text>' +
        '<text x="640" y="650" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-weight="700" font-size="22" fill="#ffffff" fill-opacity="0.9" text-anchor="middle" letter-spacing="1">★ ' +
        safeFooter +
        '</text>' +
        '</svg>'

      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    }

    var adminAuthorId = 'drcox5vr49xsgc9'
    var postsCol = app.findCollectionByNameOrId('posts')

    // ========================================================================
    // TAREFA 1: Post da Série "Transição para Tech" no feed
    // ========================================================================
    var techCoverDataUri = generateProceduralSvgCompact(
      'Transição para Tech',
      'Transição para Tech 2026',
      '💻 🚀',
      'SÉRIE TEMÁTICA OFICIAL · COMUNIDADE MUDARCURSO',
    )

    // Verificar se o post já foi inserido para idempotência
    var existingTechPost = null
    try {
      existingTechPost = app.findFirstRecordByFilter(
        'posts',
        'title = "Transição para Tech" && author = {:auth}',
        { auth: adminAuthorId },
      )
    } catch (_) {}

    var techPostContent = [
      '🚀 **Guia completo para migrar de carreira para tecnologia em 2026**',
      '',
      'A transição para a área de tecnologia não é apenas aprender a codificar ou operar ferramentas: é um movimento estratégico de carreira que exige método, foco prático e posicionamento inteligente.',
      '',
      'Na Comunidade MudarCurso, preparamos uma **Série Temática exclusiva** com 5 artigos completos desenhados para quem está saindo do zero ou migrando de outras profissões:',
      '',
      '---',
      '',
      '### 📚 Artigos desta Série Temática:',
      '',
      '1. 🧭 **1. O Cenário Tech 2026: onde estão as oportunidades reais** (7 min)',
      '   Mapeamento de vagas, salários médios e habilidades mais buscadas no mercado brasileiro e remoto.',
      '',
      '2. 🎯 **2. Escolhendo sua trilha: Desenvolvimento, Dados ou Produto?** (9 min)',
      '   Critérios práticos para decidir onde seu perfil prévio agrega mais valor e acelera contratação.',
      '',
      '3. 💼 **3. Do zero ao portfólio que chama a atenção de recrutadores** (11 min)',
      '   Como construir projetos práticos que comprovem competência técnica real sem experiência formal.',
      '',
      '4. 🤝 **4. Networking estratégico no LinkedIn e comunidades abertas** (6 min)',
      '   Táticas de conexão, postagens com aprendizados e abordagem de gestores e recrutadores tech.',
      '',
      '5. 🏆 **5. Preparação para entrevistas técnicas e comportamentais** (8 min)',
      '   Roteiros de respostas, cases e como valorizar sua bagagem profissional de outras áreas.',
      '',
      '---',
      '',
      '👉 **Acesse a série completa e navegue por todos os capítulos:**',
      '[Ver Série Temática em /series](/series) · Trilha Tech 2026 no Catálogo',
    ].join('\n')

    var techBlocks = [
      {
        id: 'block-tech-intro-' + Date.now(),
        type: 'hero_intro',
        title: 'Série Especial: Transição para Tech 2026',
        subtitle: '5 artigos curados para guiar sua migração de carreira com segurança',
        theme: 'violeta',
      },
      {
        id: 'block-tech-card-' + Date.now(),
        type: 'course_card',
        title: 'Série Temática: Transição para Tech',
        description: 'Guia completo para migrar de carreira para tecnologia em 2026.',
        badge: '🔥 SÉRIE POPULAR',
        url: '/series',
        cover_image: techCoverDataUri,
        config: {
          series_id: 'lyc7h93zrdaa4lb',
          button_text: 'Acessar Série Temática',
          link: '/series',
        },
      },
      {
        id: 'block-tech-cta-' + Date.now(),
        type: 'interactive_cta',
        title: 'Pronto para começar sua transição?',
        description: 'Explore a Trilha Tech 2026 e acesse materiais de apoio práticos.',
        button_text: 'Ver Trilha Tech 2026',
        button_url: '/catalogo',
      },
    ]

    var randTechSlug =
      'transicao-para-tech-' +
      Math.random().toString(36).substring(2, 8) +
      '-' +
      Date.now().toString().slice(-4)

    if (!existingTechPost) {
      var techPostRecord = new Record(postsCol, {
        author: adminAuthorId,
        title: 'Transição para Tech',
        subtitle: 'Guia completo para migrar de carreira para tecnologia em 2026',
        content: techPostContent,
        cover_image: techCoverDataUri,
        status: 'publicado',
        slug: randTechSlug,
        layout: 'editorial',
        pin_to_top: true,
        summary:
          'Guia completo para migrar de carreira para tecnologia em 2026: 5 artigos curados cobrindo mercado, trilhas, portfólio, networking e entrevistas técnicas.',
        blocks: techBlocks,
        visibility: 'public',
        allow_comments: true,
        auto_broadcast_on_publish: false,
        published_at: new Date().toISOString(),
      })
      app.save(techPostRecord)
    } else {
      existingTechPost.set('cover_image', techCoverDataUri)
      existingTechPost.set('status', 'publicado')
      existingTechPost.set('pin_to_top', true)
      app.save(existingTechPost)
    }

    // ========================================================================
    // TAREFA 2: Seed de post "Segurança digital" PENDENTE DE WHATSAPP
    // ========================================================================
    var securityCoverDataUri = generateProceduralSvgCompact(
      'Segurança digital básica',
      'Segurança Digital Básica',
      '🔒 🛡️',
      'SEGURANÇA DIGITAL · COMUNIDADE MUDARCURSO',
    )

    var existingSecPost = null
    try {
      existingSecPost = app.findFirstRecordByFilter(
        'posts',
        'title = "Segurança digital básica" && author = {:auth}',
        { auth: adminAuthorId },
      )
    } catch (_) {}

    var securityPostContent = [
      '🛡️ **Dicas essenciais para se proteger online e evitar golpes no dia a dia**',
      '',
      'A segurança digital não é apenas para especialistas em TI: pequenos hábitos diários blindam sua conta bancária, seus acessos acadêmicos e sua privacidade contra fraudes comuns na internet.',
      '',
      'Confira as 6 práticas essenciais recomendadas pelo time da Comunidade MudarCurso:',
      '',
      '1. 🔑 **Senhas fortes e gerenciador confiável**',
      '   Evite repetir a mesma senha em vários serviços. Utilize frases longas ou gerenciadores como Bitwarden ou 1Password para gerar senhas aleatórias e únicas.',
      '',
      '2. 📱 **Autenticação em Dois Fatores (2FA) em tudo**',
      '   Ative 2FA preferencialmente por aplicativo autenticador (Google Authenticator, Microsoft Authenticator) em vez de SMS, que pode ser interceptado por SIM swap.',
      '',
      '3. 🎣 **Atenção redobrada a Golpes de Phishing**',
      '   Desconfie de links recebidos por SMS, WhatsApp ou e-mails alarmistas pedindo recadastramento de banco, suspensão de conta ou ofertas milagrosas. Verifique sempre o domínio oficial.',
      '',
      '4. 💾 **Backups regulares e regra 3-2-1**',
      '   Mantenha cópias dos seus trabalhos, projetos e arquivos importantes em nuvem segura e em uma unidade física externa.',
      '',
      '5. 🔄 **Mantenha sistemas e aplicativos atualizados**',
      '   Atualizações frequentes do Windows, macOS, Android e iOS corrigem vulnerabilidades críticas de segurança exploradas por invasores.',
      '',
      '6. 📶 **Cuidado com Wi-Fi público e redes abertas**',
      '   Em cafeterias, aeroportos ou locais públicos, evite acessar contas financeiras ou dados confidenciais sem uma VPN confiável.',
      '',
      '---',
      '',
      '💬 *Você já aplica todos esses hábitos na sua rotina de estudos e trabalho? Compartilhe abaixo qual dica você mais recomenda!*',
    ].join('\n')

    var securityBlocks = [
      {
        id: 'block-sec-intro-' + Date.now(),
        type: 'hero_intro',
        title: 'Segurança Digital no Dia a Dia',
        subtitle: '6 hábitos indispensáveis para blindar seus dados e contas em 2026',
        theme: 'indigo',
      },
      {
        id: 'block-sec-tips-' + Date.now(),
        type: 'rich_checklist',
        title: 'Checklist de Proteção Rápida',
        items: [
          'Senhas únicas e gerenciador',
          'Autenticação em dois fatores (2FA)',
          'Verificação de links e remetentes (Phishing)',
          'Backup periódico na nuvem',
          'Sistemas e navegadores atualizados',
          'Atenção redobrada em redes Wi-Fi públicas',
        ],
      },
    ]

    var randSecSlug =
      'seguranca-digital-' +
      Math.random().toString(36).substring(2, 8) +
      '-' +
      Date.now().toString().slice(-4)

    if (!existingSecPost) {
      var securityPostRecord = new Record(postsCol, {
        author: adminAuthorId,
        title: 'Segurança digital básica',
        subtitle: 'Dicas essenciais para se proteger online',
        content: securityPostContent,
        cover_image: securityCoverDataUri,
        status: 'publicado',
        slug: randSecSlug,
        layout: 'editorial',
        pin_to_top: false,
        summary:
          'Dicas essenciais para se proteger online: senhas fortes, 2FA, prevenção a phishing, backup, atualizações e cuidados em redes públicas.',
        blocks: securityBlocks,
        visibility: 'public',
        allow_comments: true,
        auto_broadcast_on_publish: false,
        broadcast_status: { whatsapp: 'pendente' },
        published_at: new Date().toISOString(),
      })
      app.save(securityPostRecord)
    } else {
      existingSecPost.set('cover_image', securityCoverDataUri)
      existingSecPost.set('broadcast_status', { whatsapp: 'pendente' })
      app.save(existingSecPost)
    }

    // ========================================================================
    // TAREFA 3: Registro de chamada de teste realista em attendance_records
    // ========================================================================
    var attendanceCol = app.findCollectionByNameOrId('attendance_records')
    var enrollmentsCol = app.findCollectionByNameOrId('enrollments')

    var testClassId = '1ymu9sb3cdvqqzq'

    var enrollmentExists = false
    try {
      var checkEnroll = app.findFirstRecordByFilter(
        'enrollments',
        'student = {:std} && class = {:cls}',
        { std: adminAuthorId, cls: testClassId },
      )
      if (checkEnroll) enrollmentExists = true
    } catch (_) {}

    if (!enrollmentExists) {
      try {
        var testEnrollment = new Record(enrollmentsCol, {
          student: adminAuthorId,
          class: testClassId,
          payment_status: 'pendente',
          enrollment_origin: 'teste',
          amount: 0,
          student_name: 'Ronaldo Barreto (Aluno Teste)',
          student_email: 'ronaldoconectinove@gmail.com',
          student_phone: '(69) 98412-9320',
          access_code: 'TEST-ATTEND-' + Math.random().toString(36).substring(2, 7).toUpperCase(),
        })
        app.save(testEnrollment)
      } catch (errEnr) {
        console.warn('Enrollment de teste já existente ou não criado:', errEnr)
      }
    }

    var testAttendanceDate = '2026-10-13 12:00:00.000Z'

    var existingAtt = null
    try {
      existingAtt = app.findFirstRecordByFilter(
        'attendance_records',
        'user = {:u} && class = {:c} && date >= "2026-10-13 00:00:00" && date <= "2026-10-13 23:59:59"',
        { u: adminAuthorId, c: testClassId },
      )
    } catch (_) {}

    if (!existingAtt) {
      var attendanceRecord = new Record(attendanceCol, {
        user: adminAuthorId,
        class: testClassId,
        date: testAttendanceDate,
        status: 'absent',
        note: 'Registro de teste da mensagem de ausência',
        recorded_by: adminAuthorId,
      })

      app.save(attendanceRecord)
    } else {
      existingAtt.set('status', 'absent')
      existingAtt.set('note', 'Registro de teste da mensagem de ausência')
      app.save(existingAtt)
    }
  },
  (app) => {
    try {
      app
        .db()
        .newQuery(
          "DELETE FROM posts WHERE slug LIKE 'transicao-para-tech-%' OR slug LIKE 'seguranca-digital-%'",
        )
        .execute()
    } catch (_) {}
    try {
      app
        .db()
        .newQuery(
          "DELETE FROM attendance_records WHERE note = 'Registro de teste da mensagem de ausência'",
        )
        .execute()
    } catch (_) {}
  },
)
