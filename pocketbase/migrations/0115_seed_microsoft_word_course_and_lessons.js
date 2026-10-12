migrate(
  (app) => {
    // 1. Garantir o curso "Microsoft Word" na coleção courses
    const coursesCol = app.findCollectionByNameOrId('courses')
    let wordCourse = null
    try {
      wordCourse = app.findFirstRecordByData('courses', 'slug', 'microsoft-word')
    } catch (_) {
      try {
        wordCourse = app.findFirstRecordByData('courses', 'title', 'Microsoft Word')
      } catch (_) {}
    }

    if (!wordCourse) {
      wordCourse = new Record(coursesCol)
      wordCourse.set('title', 'Microsoft Word')
      wordCourse.set('slug', 'microsoft-word')
      wordCourse.set(
        'description',
        'Domine o Microsoft Word do zero ao avançado: navegação, edição, estilos, mala direta, formulários e macros VBA com Professor IA Treinado.',
      )
      wordCourse.set('price', 0)
      wordCourse.set('active', true)
      wordCourse.set('accent_color', '#6366f1') // Trilha Informática
      wordCourse.set('font_family', 'Inter')
      wordCourse.set(
        'course_cover',
        'https://img.usecurling.com/p/1280/720?q=microsoft%20word%20document%20office',
      )
      wordCourse.set(
        'module_banner_image',
        'https://img.usecurling.com/p/1200/400?q=modern%20blue%20gradient%20mesh',
      )
      wordCourse.set('module_title_style', 'banner')
      wordCourse.set('addons_settings', {
        enable_mindmap: true,
        enable_magiccast: true,
        enable_magicvideo: true,
        enable_polls: true,
        enable_quiz: true,
        enable_certificate: true,
      })
      wordCourse.set('layout_settings', {
        density: 'comfortable',
        sections_order: ['continue', 'modules', 'bonus', 'included'],
        show_stats: true,
      })
      wordCourse.set('navigation_settings', {
        progression_mode: 'sequential',
        show_durations: true,
        show_next_module_button: true,
        show_progress_bar: true,
      })
      app.save(wordCourse)
    }

    // 2. Módulo principal
    const modulesCol = app.findCollectionByNameOrId('course_modules')
    let wordModule = null
    try {
      wordModule = app.findFirstRecordByData(
        'course_modules',
        'slug',
        'modulo-word-cronograma-completo',
      )
    } catch (_) {
      try {
        const found = app.findRecordsByFilter(
          'course_modules',
          `course = "${wordCourse.id}"`,
          'order',
          1,
          0,
        )
        if (found && found.length > 0) {
          wordModule = found[0]
        }
      } catch (_) {}
    }

    if (!wordModule) {
      wordModule = new Record(modulesCol)
      wordModule.set('course', wordCourse.id)
      wordModule.set('title', 'Módulo Completo: Cronograma Oficial Microsoft Word')
      wordModule.set('slug', 'modulo-word-cronograma-completo')
      wordModule.set(
        'description',
        'Formação prática de 40 aulas estruturadas com Professor IA Treinado, cobrindo digitação, design, automações e mala direta.',
      )
      wordModule.set('icon', '📝')
      wordModule.set('badge_label', '40 Aulas · 100% Treinado')
      wordModule.set('order', 1)
      wordModule.set(
        'tecnica_text',
        'Comandos do Word, estilos tipográficos, macros VBA e layout de página.',
      )
      wordModule.set(
        'mercado_text',
        'Elaboração de contratos corporativos, relatórios executivos e formulários automatizados.',
      )
      wordModule.set(
        'portfolio_text',
        'Pacote com 40 artefatos práticos produzidos no Microsoft Word.',
      )
      app.save(wordModule)
    }

    // 3. 40 aulas verbatim solicitadas pelo usuário
    const lessonsCol = app.findCollectionByNameOrId('classroom_lessons')
    const wordLessonsDef = [
      { id_da_aula: '1000', title: 'Navegação Básica', posicao: 1, professor_ia: 'TREINADO' },
      {
        id_da_aula: '1001',
        title: 'Criando um novo documento / Alinhamento básico',
        posicao: 2,
        professor_ia: 'TREINADO',
      },
      {
        id_da_aula: '1002',
        title: 'Edição básica de texto / Área de transferência',
        posicao: 3,
        professor_ia: 'TREINADO',
      },
      {
        id_da_aula: '1003',
        title: 'Utilizando o teclado para seleção e movimentação no texto',
        posicao: 4,
        professor_ia: 'TREINADO',
      },
      { id_da_aula: '1004', title: 'Localizando textos', posicao: 5, professor_ia: 'TREINADO' },
      { id_da_aula: '1005', title: 'Realce e ir para', posicao: 6, professor_ia: 'TREINADO' },
      { id_da_aula: '1006', title: 'Substituindo textos', posicao: 7, professor_ia: 'TREINADO' },
      { id_da_aula: '1007', title: 'Formatação de textos', posicao: 8, professor_ia: 'TREINADO' },
      {
        id_da_aula: '1008',
        title: 'Instalando novas fontes',
        posicao: 9,
        professor_ia: 'TREINADO',
      },
      {
        id_da_aula: '1009',
        title: 'Formatação de Parágrafos',
        posicao: 10,
        professor_ia: 'TREINADO',
      },
      { id_da_aula: '1010', title: 'Tabulação', posicao: 11, professor_ia: 'TREINADO' },
      { id_da_aula: '1011', title: 'Copiando formatações', posicao: 12, professor_ia: 'TREINADO' },
      { id_da_aula: '1012', title: 'Barra diga-me', posicao: 13, professor_ia: 'TREINADO' },
      { id_da_aula: '1013', title: 'Utilizando estilos', posicao: 14, professor_ia: 'TREINADO' },
      {
        id_da_aula: '1014',
        title: 'Atualizando e excluindo estilos',
        posicao: 15,
        professor_ia: 'TREINADO',
      },
      { id_da_aula: '1015', title: 'Layout de página', posicao: 16, professor_ia: 'TREINADO' },
      { id_da_aula: '1016', title: 'Texto em colunas', posicao: 17, professor_ia: 'TREINADO' },
      { id_da_aula: '1017', title: 'Tabelas', posicao: 18, professor_ia: 'TREINADO' },
      { id_da_aula: '1018', title: 'Tabelas', posicao: 19, professor_ia: 'TREINADO' },
      {
        id_da_aula: '1019',
        title: 'Tabelas - Desenhando tabelas',
        posicao: 20,
        professor_ia: 'TREINADO',
      },
      {
        id_da_aula: '1020',
        title: 'Ferramentas de revisão',
        posicao: 21,
        professor_ia: 'TREINADO',
      },
      {
        id_da_aula: '1021',
        title: 'Ferramentas de revisão - continuação',
        posicao: 22,
        professor_ia: 'TREINADO',
      },
      { id_da_aula: '1022', title: 'Impressão', posicao: 23, professor_ia: 'TREINADO' },
      {
        id_da_aula: '1023',
        title: 'Marcadores e numeração',
        posicao: 24,
        professor_ia: 'TREINADO',
      },
      { id_da_aula: '1024', title: 'Cabeçalho e rodapé', posicao: 25, professor_ia: 'TREINADO' },
      { id_da_aula: '1025', title: 'Seções', posicao: 26, professor_ia: 'TREINADO' },
      {
        id_da_aula: '1026',
        title: 'Criando um índice (Sumário)',
        posicao: 27,
        professor_ia: 'TREINADO',
      },
      {
        id_da_aula: '1027',
        title: 'Trabalhando com imagens',
        posicao: 28,
        professor_ia: 'TREINADO',
      },
      {
        id_da_aula: '1028',
        title: 'Trabalhando com imagens - continuação',
        posicao: 29,
        professor_ia: 'TREINADO',
      },
      { id_da_aula: '1029', title: 'Marca d água', posicao: 30, professor_ia: 'TREINADO' },
      {
        id_da_aula: '1030',
        title: 'Trabalhando com formas, ícones e modelos 3D',
        posicao: 31,
        professor_ia: 'TREINADO',
      },
      {
        id_da_aula: '1031',
        title: 'Trabalhando com caixas de texto',
        posicao: 32,
        professor_ia: 'TREINADO',
      },
      {
        id_da_aula: '1032',
        title: 'Inserindo e editando gráficos',
        posicao: 33,
        professor_ia: 'TREINADO',
      },
      {
        id_da_aula: '1033',
        title: 'Criando uma Mala direta para impressão',
        posicao: 34,
        professor_ia: 'TREINADO',
      },
      {
        id_da_aula: '1034',
        title: 'Mala direta via e-mail',
        posicao: 35,
        professor_ia: 'TREINADO',
      },
      { id_da_aula: '1035', title: 'Utilizando o Onedrive', posicao: 36, professor_ia: 'TREINADO' },
      {
        id_da_aula: '1036',
        title: 'Criando formulários automatizados',
        posicao: 37,
        professor_ia: 'TREINADO',
      },
      {
        id_da_aula: '1037',
        title: 'Criando formulários automatizados - continuação',
        posicao: 38,
        professor_ia: 'TREINADO',
      },
      {
        id_da_aula: '1038',
        title: 'Trabalhando com macros VBA',
        posicao: 39,
        professor_ia: 'TREINADO',
      },
      {
        id_da_aula: '1039',
        title: 'Enviando somente os dados do formulário por e-mail',
        posicao: 40,
        professor_ia: 'TREINADO',
      },
    ]

    for (const item of wordLessonsDef) {
      let lessonRec = null
      try {
        const found = app.findRecordsByFilter(
          'classroom_lessons',
          `course_id = "${wordCourse.id}" && id_da_aula = "${item.id_da_aula}"`,
          '-created',
          1,
          0,
        )
        if (found && found.length > 0) {
          lessonRec = found[0]
        }
      } catch (_) {}

      if (!lessonRec) {
        lessonRec = new Record(lessonsCol)
        lessonRec.set('title', item.title)
        lessonRec.set(
          'description',
          `Aula ${item.posicao < 10 ? '0' + item.posicao : item.posicao} do Microsoft Word: ${item.title}. Orientada por Professor IA Treinado com práticas e laboratório guiado.`,
        )
        lessonRec.set('order', item.posicao)
        lessonRec.set('posicao', item.posicao)
        lessonRec.set('id_da_aula', item.id_da_aula)
        lessonRec.set('professor_ia', item.professor_ia)
        lessonRec.set('duration_minutes', 15)
        lessonRec.set('track', 'Informática')
        lessonRec.set('course_id', wordCourse.id)
        lessonRec.set('module_id', wordModule.id)
        lessonRec.set('published', true)
        lessonRec.set('material_url', 'https://www.mudarcurso.com.br/planner-360.html?v=0')
        lessonRec.set('tags', [
          'Microsoft Word',
          'Informática',
          'PROFESSOR IA: TREINADO',
          `ID ${item.id_da_aula}`,
        ])
        lessonRec.set('embeds', [])
        lessonRec.set('lab_config', {
          enabled: true,
          title: `Laboratório Prático: ${item.title}`,
          description: `Exercício prático guiado com Word: ${item.title}.`,
          instructions: `1. Abra o Microsoft Word e siga os passos do exercício.\n2. Pratique o comando ${item.title}.\n3. Valide o documento final com o Professor IA.`,
          estimated_minutes: 20,
          tasks: [
            { id: 't1', title: `Passo inicial: Configuração de ${item.title}`, points: 30 },
            {
              id: 't2',
              title: `Execução prática das ferramentas da aula ${item.posicao}`,
              points: 40,
            },
            { id: 't3', title: 'Revisão final e salvamento do arquivo', points: 30 },
          ],
        })
        lessonRec.set('quiz_config', {
          enabled: true,
          passing_score_percent: 80,
          questions: [
            {
              id: `q_${item.id_da_aula}_1`,
              statement: `Qual o principal objetivo da aula ${item.title} no Microsoft Word?`,
              options: [
                { id: 'a', text: `Dominar com segurança o recurso de ${item.title}` },
                { id: 'b', text: 'Apenas fechar o programa sem salvar' },
                { id: 'c', text: 'Desinstalar o editor do computador' },
              ],
              correct_option: 'a',
              explanation: `A aula aborda as competências técnicas e aplicações de mercado para ${item.title}.`,
            },
          ],
        })
        lessonRec.set('external_links', [])
        lessonRec.set(
          'content',
          `<h2>ID ${item.id_da_aula} — ${item.title}</h2><p>Aula ${item.posicao < 10 ? '0' + item.posicao : item.posicao} do cronograma oficial do <strong>Microsoft Word</strong> com <strong>PROFESSOR IA: TREINADO</strong>.</p><p>Acompanhe o conteúdo teórico, os atalhos essenciais e o laboratório prático para consolidar seu aprendizado.</p>`,
        )
        app.save(lessonRec)
      } else {
        lessonRec.set('title', item.title)
        lessonRec.set('posicao', item.posicao)
        lessonRec.set('order', item.posicao)
        lessonRec.set('id_da_aula', item.id_da_aula)
        lessonRec.set('professor_ia', item.professor_ia)
        lessonRec.set('course_id', wordCourse.id)
        lessonRec.set('module_id', wordModule.id)
        lessonRec.set('published', true)
        app.save(lessonRec)
      }
    }

    // 4. Customização do curso com certificado, carteirinha, onboarding e landing page
    const customCol = app.findCollectionByNameOrId('course_customizations')
    let customRec = null
    try {
      customRec = app.findFirstRecordByData(
        'course_customizations',
        'course_slug',
        'microsoft-word',
      )
    } catch (_) {}

    const defaultLandingConfig = {
      hero_title: 'Domine o Microsoft Word do Zero ao Avançado',
      hero_subtitle:
        'Curso completo com 40 aulas práticas, Professor IA Treinado, certificado oficial e carteirinha digital.',
      cta_text: 'Quero me inscrever agora',
      price_display: '100% Gratuito na Comunidade',
      theme_mode: 'moderno',
      highlights: [
        '40 Aulas completas com cronograma passo a passo',
        'Professor IA Treinado disponível 24 horas',
        'Certificado de conclusão oficial de 10 horas',
        'Carteirinha digital de estudante inclusa',
        'Laboratórios práticos com templates reais do Word',
      ],
      form_config: {
        enabled: true,
        title: 'Formulário de Inscrição no Curso',
        description:
          'Preencha seus dados para garantir acesso imediato às 40 aulas do Microsoft Word.',
        button_text: 'Confirmar Minha Inscrição',
        fields: [
          {
            id: 'nome',
            label: 'Nome Completo',
            field_type: 'text',
            required: true,
            placeholder: 'Ex: Maria da Silva',
          },
          {
            id: 'email',
            label: 'E-mail Principal',
            field_type: 'email',
            required: true,
            placeholder: 'Ex: maria@email.com',
          },
          {
            id: 'whatsapp',
            label: 'WhatsApp com DDD',
            field_type: 'phone',
            required: true,
            placeholder: '(00) 00000-0000',
          },
          {
            id: 'motivo',
            label: 'Qual seu principal objetivo com o Word?',
            field_type: 'choice',
            choices: [
              'Conquistar novo emprego',
              'Melhorar no trabalho atual',
              'Apresentação acadêmica',
              'Outro',
            ],
            required: false,
          },
        ],
      },
      poll_config: {
        enabled: true,
        title: 'Enquete Oficial da Turma',
        question: 'Qual recurso do Microsoft Word você tem mais interesse em aprender?',
        choices: [
          { id: 'estilos', text: 'Estilos, Layout e Formatação Avançada' },
          { id: 'mala_direta', text: 'Mala Direta para Impressão e E-mail' },
          { id: 'formularios_vba', text: 'Formulários Automatizados & Macros VBA' },
          { id: 'tabelas_indices', text: 'Tabelas, Sumários e Documentos Oficiais' },
        ],
      },
      faq_items: [
        {
          q: 'Preciso ter o Microsoft Word instalado?',
          a: 'Recomendamos ter o Word no computador (versão 2016, 2019, 365 ou online) para praticar os laboratórios.',
        },
        {
          q: 'O curso oferece certificado oficial?',
          a: 'Sim! Ao concluir as 40 aulas e avaliações você emite seu certificado com QR Code de validação.',
        },
        {
          q: 'Como funciona o Professor IA?',
          a: 'Todas as aulas contam com Professor IA treinado para responder dúvidas específicas de cada comando e corrigir seus exercícios.',
        },
      ],
    }

    const defaultOnboarding = {
      welcome_title: 'Boas-vindas ao Curso de Microsoft Word!',
      welcome_text: 'Sua jornada para dominar o editor de textos mais usado do mundo começa agora.',
      steps: [
        {
          step: 1,
          title: 'Conheça seu cronograma de 40 aulas',
          desc: 'Revise os temas desde a navegação até macros VBA.',
        },
        {
          step: 2,
          title: 'Ative seu Professor IA Treinado',
          desc: 'Tire dúvidas direto em cada aula com inteligência artificial.',
        },
        {
          step: 3,
          title: 'Complete os laboratórios práticos',
          desc: 'Crie documentos profissionais e monte seu portfólio.',
        },
        {
          step: 4,
          title: 'Emita seu certificado e carteirinha',
          desc: 'Comprove suas novas habilidades para o mercado.',
        },
      ],
    }

    if (!customRec) {
      customRec = new Record(customCol)
      customRec.set('course_slug', 'microsoft-word')
      customRec.set('course_id', wordCourse.id)
      customRec.set('landing_page_config', defaultLandingConfig)
      customRec.set('onboarding_config', defaultOnboarding)
      customRec.set('certificate_template', {
        titleText: 'CERTIFICADO DE CONCLUSÃO',
        instituteName: 'COMUNIDADE MUDARCURSO · PLANNER 360',
        programSubtitle: 'Formação Profissional em Microsoft Word · Professor IA Treinado',
        completionText:
          'concluiu com êxito todas as 40 aulas práticas do Curso de Microsoft Word, totalizando 10 horas de carga horária prática.',
        durationHours: 10,
        colorPreset: 'roxo-rosa',
        showQrCode: true,
        showScore: true,
      })
      customRec.set('idcard_template', {
        programName: 'Comunidade MudarCurso',
        instituteSubtitle: 'Microsoft Word · Aluno Oficial',
        validityText: 'Dezembro / 2027',
        colorPreset: 'roxo-rosa',
        showQrCode: true,
        showMatricula: true,
        showTurma: true,
        matriculaPrefix: 'MC-WORD',
        turmaName: 'Turma Word 2026 - Oficial',
      })
      app.save(customRec)
    } else {
      if (!customRec.get('landing_page_config')) {
        customRec.set('landing_page_config', defaultLandingConfig)
      }
      if (!customRec.get('onboarding_config')) {
        customRec.set('onboarding_config', defaultOnboarding)
      }
      app.save(customRec)
    }
  },
  (app) => {
    // Rollback
  },
)
