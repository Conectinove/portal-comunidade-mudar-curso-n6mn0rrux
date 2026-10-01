migrate(
  (app) => {
    // 1. Criar coleção course_customizations para armazenar preferências do curso, bônus e templates de certificados/carteirinhas
    let customizationsCol = null
    try {
      customizationsCol = app.findCollectionByNameOrId('course_customizations')
    } catch (_) {
      customizationsCol = new Collection({
        name: 'course_customizations',
        type: 'base',
        fields: [
          {
            name: 'course_slug',
            type: 'text',
            required: true,
          },
          {
            name: 'course_id',
            type: 'text',
            required: false,
          },
          {
            name: 'bonuses',
            type: 'json',
            required: false,
          },
          {
            name: 'course_settings',
            type: 'json',
            required: false,
          },
          {
            name: 'certificate_template',
            type: 'json',
            required: false,
          },
          {
            name: 'idcard_template',
            type: 'json',
            required: false,
          },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_course_customizations_slug ON course_customizations (course_slug)',
        ],
        listRule: '',
        viewRule: '',
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      })
      app.save(customizationsCol)
    }

    // 2. Identificar ou garantir o curso Informática Essencial
    let infCourse = null
    try {
      infCourse = app.findFirstRecordByData('courses', 'slug', 'domine-informatica')
    } catch (_) {
      try {
        infCourse = app.findFirstRecordByData('courses', 'slug', 'informatica-essencial')
      } catch (_) {}
    }

    const coursesCol = app.findCollectionByNameOrId('courses')
    if (!infCourse) {
      infCourse = new Record(coursesCol)
      infCourse.set('title', 'Informática Essencial')
      infCourse.set('slug', 'domine-informatica')
      infCourse.set('description', 'Portfólio + rotinas digitais. Domine o computador do zero!')
      infCourse.set('price', 249.99)
      infCourse.set('active', true)
      app.save(infCourse)
    } else {
      infCourse.set('title', 'Informática Essencial')
      infCourse.set('description', 'Portfólio + rotinas digitais. Domine o computador do zero!')
      infCourse.set('active', true)
      app.save(infCourse)
    }

    const infCourseId = infCourse.id

    // 3. Os 11 Módulos oficiais e suas 24 aulas
    const modulesDef = [
      {
        order: 1,
        title: 'M1: Fundamentos do Computador',
        slug: 'm1-fundamentos-computador',
        icon: '🖥️',
        badge_label: 'Módulo 1',
        description:
          'Conheça o computador por dentro e por fora: gabinete, mouse, teclado, ligar, desligar e periféricos essenciais.',
        tecnica_text: 'Anatomia do PC, periféricos, ergonomia e checklist diário de inicialização.',
        mercado_text: 'Postura profissional no uso do computador e cuidados básicos.',
        portfolio_text: 'Guia ilustrado de cuidados essenciais com o computador.',
        lessons: [
          {
            order: 1,
            title: 'Anatomia Básica e Como Ligar o Computador',
            desc: 'Conhecendo gabinete, monitor, mouse, teclado, cabos e procedimentos de ligar/desligar com segurança.',
            dur: 15,
          },
          {
            order: 2,
            title: 'Domínio do Mouse, Teclado e Digitação Inicial',
            desc: 'Postura, clique simples, duplo clique, arrastar, botões direito/esquerdo e teclas de controle.',
            dur: 14,
          },
        ],
      },
      {
        order: 2,
        title: 'M2: Windows & Organização de Arquivos',
        slug: 'm2-windows-arquivos',
        icon: '📁',
        badge_label: 'Módulo 2',
        description:
          'Gerenciamento eficiente de pastas, arquivos, unidades USB, lixeira e fluxos de rotina diária.',
        tecnica_text:
          'Árvore de pastas hierárquica, nomenclatura profissional e rotinas de backup.',
        mercado_text: 'Organização de arquivos administrativos corporativos.',
        portfolio_text: 'Estrutura completa de arquivos de trabalho e relatórios organizada.',
        lessons: [
          {
            order: 3,
            title: 'Explorador de Arquivos do Windows',
            desc: 'Navegação entre discos, documentos, downloads, imagens e criação de atalhos na área de trabalho.',
            dur: 15,
          },
          {
            order: 4,
            title: 'Criar, Renomear, Copiar e Mover Pastas',
            desc: 'Hierarquia de pastas inteligentes, atalhos Ctrl+C, Ctrl+V, recorte e gerenciamento da Lixeira.',
            dur: 16,
          },
        ],
      },
      {
        order: 3,
        title: 'M3: Navegador & Internet sem Medo',
        slug: 'm3-navegador-internet',
        icon: '🌐',
        badge_label: 'Módulo 3',
        description:
          'Navegação ágil, pesquisas assertivas no Google, abas, favoritos, downloads e segurança ao navegar.',
        tecnica_text: 'Google Chrome, abas, histórico, favoritos e download seguro de arquivos.',
        mercado_text: 'Buscas corporativas assertivas e localização de dados confiáveis.',
        portfolio_text: 'Guia de favoritos de produtividade corporativa.',
        lessons: [
          {
            order: 5,
            title: 'Navegadores Web e Pesquisas no Google',
            desc: 'Uso prático do Chrome, abas múltiplas, barra de endereços, favoritos e filtros de busca assertivos.',
            dur: 15,
          },
          {
            order: 6,
            title: 'Downloads Seguros e Cuidados na Web',
            desc: 'Como baixar PDFs e imagens com segurança, reconhecer botões falsos e organizar a pasta de Downloads.',
            dur: 14,
          },
        ],
      },
      {
        order: 4,
        title: 'M4: E-mail Profissional & Comunicação',
        slug: 'm4-email-comunicacao',
        icon: '✉️',
        badge_label: 'Módulo 4',
        description:
          'Criação e gerenciamento de e-mails corporativos, anexos, assinaturas e boas maneiras digitais.',
        tecnica_text:
          'Composição de e-mail formal, envio de anexos em PDF, CC/CCO e resposta rápida.',
        mercado_text: 'Etiqueta profissional corporativa para atendimento e candidaturas.',
        portfolio_text: 'Modelo de e-mail formal de envio de currículo e proposta.',
        lessons: [
          {
            order: 7,
            title: 'Criando e Configurando seu E-mail',
            desc: 'Criação de conta Gmail/Outlook, interface da caixa de entrada, spam e pastas de organização.',
            dur: 15,
          },
          {
            order: 8,
            title: 'Redigir, Anexar Documentos e Assinatura',
            desc: 'Assuntos profissionais, saudação, anexo de currículo em PDF e criação de assinatura de e-mail.',
            dur: 16,
          },
        ],
      },
      {
        order: 5,
        title: 'M5: Word & Edição de Textos',
        slug: 'm5-word-textos',
        icon: '📝',
        badge_label: 'Módulo 5',
        description:
          'Produção de cartas, recibos, tabelas, formatação limpa e exportação correta em PDF.',
        tecnica_text: 'Fontes, tamanhos, parágrafos, espaçamento, margens, tabelas e cabeçalhos.',
        mercado_text: 'Padronização de documentos comerciais e administrativos.',
        portfolio_text: 'Carta de apresentação comercial e recibo padronizado em PDF.',
        lessons: [
          {
            order: 9,
            title: 'Digitação, Fontes e Parágrafos no Word',
            desc: 'Alinhamento, espaçamento entre linhas, negrito, itálico, cores e correção ortográfica.',
            dur: 16,
          },
          {
            order: 10,
            title: 'Tabelas, Cabeçalhos e Exportação em PDF',
            desc: 'Criação de tabelas com bordas, inserção de logotipo e salvamento em formato PDF não editável.',
            dur: 15,
          },
        ],
      },
      {
        order: 6,
        title: 'M6: Planilhas Básicas & Cálculos',
        slug: 'm6-planilhas-calculos',
        icon: '📊',
        badge_label: 'Módulo 6',
        description:
          'Primeiros passos no Excel/Planilhas: células, formatação de moeda, cálculos automáticos e controle de gastos.',
        tecnica_text: 'Grade do Excel, fórmulas SOMA, SUB, MULT, DIV e formatação de R$ moeda.',
        mercado_text: 'Controle financeiro pessoal e de pequenos negócios.',
        portfolio_text: 'Planilha de orçamento mensal pronta para uso.',
        lessons: [
          {
            order: 11,
            title: 'Células, Linhas, Colunas e Formatação Financeira',
            desc: 'Entendendo as coordenadas de células, tipos de dados (número, texto, data) e formato de moeda.',
            dur: 15,
          },
          {
            order: 12,
            title: 'Fórmulas Básicas (Soma, Subtração, Média)',
            desc: 'Como fazer cálculos automáticos com =SOMA e =MÉDIA sem precisar de calculadora.',
            dur: 16,
          },
        ],
      },
      {
        order: 7,
        title: 'M7: Segurança Digital, Senhas & Golpes',
        slug: 'm7-seguranca-senhas',
        icon: '🛡️',
        badge_label: 'Módulo 7',
        description:
          'Proteja seus dados, crie senhas fortes, evite vírus e aprenda a identificar tentativas de golpe na internet.',
        tecnica_text: 'Autenticação em duas etapas, gerenciamento de senhas fortes e antivírus.',
        mercado_text: 'Conscientização sobre LGPD e proteção de dados corporativos.',
        portfolio_text: 'Checklist de segurança e verificação de senhas.',
        lessons: [
          {
            order: 13,
            title: 'Criação de Senhas Fortes e Autenticação 2FA',
            desc: 'Como montar senhas que ninguém descobre, usar verificação em duas etapas e nunca anotar senhas em papel.',
            dur: 14,
          },
          {
            order: 14,
            title: 'Prevenção de Golpes, Phishing e Links Falsos',
            desc: 'Reconhecendo mensagens fraudulentas no WhatsApp, boletos falsos e páginas falsas de banco.',
            dur: 15,
          },
        ],
      },
      {
        order: 8,
        title: 'M8: WhatsApp Web & Comunicação Rápida',
        slug: 'm8-whatsapp-comunicacao',
        icon: '💬',
        badge_label: 'Módulo 8',
        description:
          'Uso profissional do WhatsApp no computador: mensagens rápidas, envio de arquivos, áudios e grupos de trabalho.',
        tecnica_text:
          'Conexão via QR Code, atalhos de envio, download de mídias e fixação de conversas.',
        mercado_text: 'Atendimento rápido e eficiente a clientes e equipe de trabalho.',
        portfolio_text: 'Roteiro de atendimento e mensagens rápidas prontas.',
        lessons: [
          {
            order: 15,
            title: 'Conectando e Usando o WhatsApp Web no PC',
            desc: 'Leitura do QR Code com o celular, navegação na tela do computador e envio de mensagens.',
            dur: 13,
          },
          {
            order: 16,
            title: 'Envio de Documentos, Fotos e Mensagens de Áudio',
            desc: 'Como anexar PDFs diretamente do computador e manter conversas profissionais organizadas.',
            dur: 14,
          },
        ],
      },
      {
        order: 9,
        title: 'M9: Ferramentas na Nuvem (Drive & Docs)',
        slug: 'm9-nuvem-drive-docs',
        icon: '☁️',
        badge_label: 'Módulo 9',
        description:
          'Trabalhe de qualquer lugar com Google Drive e Google Docs: salvar na nuvem, compartilhar links e colaborar.',
        tecnica_text:
          'Upload para o Drive, permissões de visualização/edição e salvamento automático.',
        mercado_text: 'Colaboração em tempo real com equipes remotas e híbridas.',
        portfolio_text: 'Pasta compartilhada no Drive com documentos demonstrativos.',
        lessons: [
          {
            order: 17,
            title: 'Google Drive: Upload e Compartilhamento de Arquivos',
            desc: 'Como salvar fotos e pastas na nuvem para nunca mais perder arquivos se o computador pifar.',
            dur: 15,
          },
          {
            order: 18,
            title: 'Google Docs: Edição Colaborativa em Tempo Real',
            desc: 'Criação de textos direto no navegador com salvamento instantâneo e comentários da equipe.',
            dur: 15,
          },
        ],
      },
      {
        order: 10,
        title: 'M10: Redes Sociais & LinkedIn Básico',
        slug: 'm10-redes-linkedin',
        icon: '💼',
        badge_label: 'Módulo 10',
        description:
          'Posicionamento digital profissional: montagem do perfil no LinkedIn, fotos adequadas e networking.',
        tecnica_text:
          'Criação de perfil no LinkedIn, headline profissional, histórico de experiências e conexões.',
        mercado_text: 'Visibilidade para recrutadores e empresas locais.',
        portfolio_text: 'Perfil do LinkedIn completo com foto e bio profissional.',
        lessons: [
          {
            order: 19,
            title: 'Criando seu Perfil Profissional no LinkedIn',
            desc: 'Passo a passo da conta: foto de perfil adequada, título profissional atraente e resumo sobre você.',
            dur: 16,
          },
          {
            order: 20,
            title: 'Buscando Vagas e Conectando com Empresas',
            desc: 'Como pesquisar oportunidades na sua cidade, seguir empresas e enviar candidaturas online.',
            dur: 15,
          },
        ],
      },
      {
        order: 11,
        title: 'M11: Prática, Portfólio & Certificação',
        slug: 'm11-pratica-portfolio',
        icon: '🏆',
        badge_label: 'Módulo 11',
        description:
          'Projeto prático final: currículo campeão, portfólio de arquivos, revisão geral e emissão do certificado.',
        tecnica_text:
          'Montagem do pacote de contratação (currículo + carta + certificado oficial).',
        mercado_text: 'Apresentação em entrevistas de emprego e vagas administrativas.',
        portfolio_text: 'Dossiê profissional do aluno pronto para envio a recrutadores.',
        lessons: [
          {
            order: 21,
            title: 'Elaboração do Currículo Campeão com o Computador',
            desc: 'Montagem completa do currículo no Word e salvamento em PDF com as habilidades adquiridas.',
            dur: 18,
          },
          {
            order: 22,
            title: 'Simulação Real de Rotina de Escritório',
            desc: 'Exercício prático integrador: receber e-mail, abrir planilha, editar documento e responder.',
            dur: 18,
          },
          {
            order: 23,
            title: 'Cadastro em Plataformas de Emprego (CIEE, Vagas, Catho)',
            desc: 'Como preencher cadastros de vagas com calma e evitar erros eliminatórios.',
            dur: 16,
          },
          {
            order: 24,
            title: 'Revisão Geral e Emissão do Certificado Oficial',
            desc: 'Validação de competências, orientações de carreira e comemoração da conclusão do curso!',
            dur: 15,
          },
        ],
      },
    ]

    const modulesCol = app.findCollectionByNameOrId('course_modules')
    const lessonsCol = app.findCollectionByNameOrId('classroom_lessons')

    // 4. Salvar ou atualizar os 11 Módulos vinculados ao curso
    for (const m of modulesDef) {
      let modRec = null
      try {
        modRec = app.findFirstRecordByData('course_modules', 'slug', m.slug)
      } catch (_) {
        try {
          const existingByOrder = app.findRecordsByFilter(
            'course_modules',
            `course = "${infCourseId}" && order = ${m.order}`,
            'created',
            1,
            0,
          )
          if (existingByOrder.length > 0) modRec = existingByOrder[0]
        } catch (_) {}
      }

      if (!modRec) {
        modRec = new Record(modulesCol)
        modRec.set('course', infCourseId)
        modRec.set('title', m.title)
        modRec.set('slug', m.slug)
        modRec.set('order', m.order)
        modRec.set('icon', m.icon)
        modRec.set('badge_label', m.badge_label)
        modRec.set('description', m.description)
        modRec.set('tecnica_text', m.tecnica_text)
        modRec.set('mercado_text', m.mercado_text)
        modRec.set('portfolio_text', m.portfolio_text)
        app.save(modRec)
      } else {
        modRec.set('course', infCourseId)
        modRec.set('title', m.title)
        modRec.set('slug', m.slug)
        modRec.set('order', m.order)
        modRec.set('icon', m.icon)
        modRec.set('badge_label', m.badge_label)
        modRec.set('description', m.description)
        modRec.set('tecnica_text', m.tecnica_text)
        modRec.set('mercado_text', m.mercado_text)
        modRec.set('portfolio_text', m.portfolio_text)
        app.save(modRec)
      }

      // Criar ou atualizar aulas
      for (const lDef of m.lessons) {
        let lessonRec = null
        try {
          const existing = app.findRecordsByFilter(
            'classroom_lessons',
            `track = "Informática" && order = ${lDef.order}`,
            'created',
            1,
            0,
          )
          if (existing.length > 0) lessonRec = existing[0]
        } catch (_) {}

        if (!lessonRec) {
          try {
            lessonRec = app.findFirstRecordByData('classroom_lessons', 'title', lDef.title)
          } catch (_) {}
        }

        if (!lessonRec) {
          lessonRec = new Record(lessonsCol)
          lessonRec.set('title', lDef.title)
          lessonRec.set('description', lDef.desc)
          lessonRec.set('order', lDef.order)
          lessonRec.set('duration_minutes', lDef.dur)
          lessonRec.set('track', 'Informática')
          lessonRec.set('course_id', infCourseId)
          lessonRec.set('published', true)
          lessonRec.set('material_url', 'https://www.mudarcurso.com.br/planner-360.html?v=0')
          app.save(lessonRec)
        } else {
          lessonRec.set('title', lDef.title)
          lessonRec.set('description', lDef.desc)
          lessonRec.set('order', lDef.order)
          lessonRec.set('duration_minutes', lDef.dur)
          lessonRec.set('track', 'Informática')
          lessonRec.set('course_id', infCourseId)
          lessonRec.set('published', true)
          app.save(lessonRec)
        }
      }
    }

    // 5. Salvar dados na coleção course_customizations para Informática Essencial
    let customRec = null
    try {
      customRec = app.findFirstRecordByData(
        'course_customizations',
        'course_slug',
        'domine-informatica',
      )
    } catch (_) {}

    if (!customRec) {
      customRec = new Record(customizationsCol)
      customRec.set('course_slug', 'domine-informatica')
      customRec.set('course_id', infCourseId)
    }

    customRec.set('course_settings', {
      title: 'Informática Essencial',
      tagline: 'Portfólio + rotinas digitais. Domine o computador do zero!',
      highlightQuote: 'Domine o computador do zero! 💻',
      badgeProgram: '🎓 Programa Completo',
      badgeTrack: '⭐ Freelancer Digital',
      turboBadge: 'IA OFICIAL',
      totalHours: '6h',
      modulesCount: 11,
      lessonsCount: 24,
      bonusInfo: 'Acesso vitalício aos modelos em PDF e tutoriais de apoio',
      customMessage: 'Certificação inclusa reconhecida pelo mercado de trabalho',
      colorPreset: 'roxo-rosa', // roxo-rosa | violeta-deep | rosa-pink | indigo-azul
      welcomeMessage:
        'Boas-vindas à Sala de Aula! Siga os módulos com constância para conquistar seu certificado.',
      requireSequentialProgress: true,
      sequentialPassingScore: 80,
    })

    customRec.set('bonuses', [
      {
        id: 'bonus_1',
        title: 'Apostila Completa em PDF: Guia do Iniciante Digital',
        description:
          'Material complementar com passo a passo ilustrado de todas as rotinas e atalhos de teclado essenciais.',
        type: 'PDF',
        link: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
        badge: 'PDF Exclusivo',
        active: true,
      },
      {
        id: 'bonus_2',
        title: 'Planilha Inteligente de Controle Financeiro Pessoal & Familiar',
        description:
          'Modelo pronto em Excel e Google Planilhas com fórmulas pré-configuradas e gráficos automáticos.',
        type: 'Planilha',
        link: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
        badge: 'Excel / Sheets',
        active: true,
      },
      {
        id: 'bonus_3',
        title: 'Pacote de 5 Templates Profissionais de Currículo Moderno',
        description:
          'Modelos testados para aprovação em triagens de RH e recrutamento de empresas.',
        type: 'Template',
        link: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
        badge: 'Word / Docs',
        active: true,
      },
      {
        id: 'bonus_4',
        title: 'Acesso VIP à Comunidade de Alunos & Suporte com Tutores',
        description:
          'Tire dúvidas em tempo real, participe dos desafios semanais e receba feedback de especialistas.',
        type: 'Comunidade',
        link: '/comunidade/feed',
        badge: 'Grupo VIP',
        active: true,
      },
    ])

    customRec.set('certificate_template', {
      titleText: 'CERTIFICADO DE CONCLUSÃO',
      instituteName: 'COMUNIDADE MUDARCURSO · PLANNER 360',
      programSubtitle: 'Programa Oficial de Capacitação, Foco e Constância nos Estudos',
      signer1Name: 'Comunidade MudarCurso',
      signer1Role: 'Coordenação Pedagógica & Metodologia 360',
      signer2Name: 'Instituto Conectinove Educação',
      signer2Role: 'Direção Acadêmica & Certificação Oficial',
      completionText:
        'concluiu com êxito todas as 24 aulas práticas e teóricas da Formação Oficial de Informática Essencial na Sala de Aula da Comunidade MudarCurso, perfazendo a carga horária de 6 horas de estudos práticos.',
      durationHours: 6,
      colorPreset: 'roxo-rosa', // roxo-rosa | violeta | dourado | azul
      layoutStyle: 'gradiente', // gradiente | moderno | classico
      showScore: true,
      minPassingScore: 80,
    })

    customRec.set('idcard_template', {
      programName: 'Comunidade MudarCurso',
      instituteSubtitle: 'Planner 360 · Aluno Oficial',
      validityText: 'Dezembro / 2027',
      colorPreset: 'roxo-rosa',
      showQrCode: true,
      showMatricula: true,
      showTurma: true,
      showLevel: true,
      matriculaPrefix: 'MC-INF',
      turmaName: 'Turma 2026.2 - Presencial & EAD',
      layoutStyle: 'vertical-cracha',
    })

    app.save(customRec)
  },
  (app) => {
    // Reversão limpa
  },
)
