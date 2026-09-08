migrate(
  (app) => {
    // 1. Criar coleção course_modules para estruturar cursos por módulos
    try {
      app.findCollectionByNameOrId('course_modules')
    } catch (_) {
      const coursesCol = app.findCollectionByNameOrId('courses')
      const moduleCol = new Collection({
        name: 'course_modules',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          {
            name: 'course',
            type: 'relation',
            required: true,
            collectionId: coursesCol.id,
            maxSelect: 1,
          },
          { name: 'title', type: 'text', required: true },
          { name: 'slug', type: 'text' },
          { name: 'description', type: 'text' },
          { name: 'order', type: 'number' },
          { name: 'icon', type: 'text' },
          { name: 'badge_label', type: 'text' },
          { name: 'tecnica_text', type: 'text' },
          { name: 'mercado_text', type: 'text' },
          { name: 'portfolio_text', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(moduleCol)
    }

    // 2. Atualizar ou garantir o curso Informática Essencial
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
      infCourse.set('slug', 'informatica-essencial')
      infCourse.set(
        'description',
        'Formação prática e executiva em informática do zero ao profissional com certificado oficial.',
      )
      infCourse.set('price', 249.99)
      infCourse.set('active', true)
      app.save(infCourse)
    } else {
      // Garante nome e descrição padronizados
      infCourse.set('title', 'Informática Essencial')
      app.save(infCourse)
    }

    // 3. Atualizar ou Criar Configurações do Cabeçalho e Método Conectinove em app_settings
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
      'course_informatica_header',
      JSON.stringify({
        title: 'Informática Essencial',
        tagline: 'Portfólio + rotinas digitais. Domine o computador do zero!',
        highlightQuote: 'Domine o computador do zero! 💻',
        badgeProgram: '🎓 Programa Completo',
        badgeTrack: '⭐ Freelancer Digital',
        turboBadge: 'DEMO',
        totalHours: '6h',
        modulesCount: 6,
        lessonsCount: 24,
        bonusInfo: 'Acesso vitalício aos modelos em PDF e tutoriais de apoio',
        customMessage: 'Certificação inclusa reconhecida pelo mercado de trabalho',
      }),
      'Configurações visuais do cabeçalho do curso Informática Essencial',
    )

    // 4. Módulos e Aulas do curso Informática Essencial
    const modulesDef = [
      {
        order: 1,
        title: 'M1: Fundamentos do Computador',
        slug: 'fundamentos-computador',
        icon: '🔍',
        badge_label: 'Módulo 1',
        description:
          'Aprenda a ligar, manusear mouse, teclado e os componentes essenciais com confiança total.',
        tecnica_text: 'Prints protocolos + checklist diário.',
        mercado_text: "PDF-isca '10 Cuidados Essenciais' (3 grupos FB).",
        portfolio_text: "Apresentação 'Confiança no Computador' (PDF + mockup).",
        lessons: [
          {
            order: 1,
            title: 'Anatomia Básica',
            desc: 'Domine bases operacionais essenciais para o uso profissional.',
            dur: 15,
          },
          {
            order: 2,
            title: 'Ética no Uso Digital',
            desc: 'Princípios éticos e postura profissional no ambiente computacional.',
            dur: 12,
          },
          {
            order: 3,
            title: 'Higiene e Manutenção Inicial',
            desc: 'Protocolos de higiene e cuidados físicos fundamentais.',
            dur: 18,
          },
          {
            order: 4,
            title: 'Primeiros Comandos',
            desc: 'Técnicas básicas de inicialização e comandos para emergências.',
            dur: 10,
          },
        ],
      },
      {
        order: 2,
        title: 'Módulo 2: Rotinas Diárias & Arquivos',
        slug: 'rotinas-arquivos',
        icon: '🧭',
        badge_label: 'Módulo 2',
        description:
          'Gerenciamento eficiente de pastas, arquivos, unidades USB e fluxos de rotina diária.',
        tecnica_text: 'Árvore de pastas hierárquica e nomenclatura profissional.',
        mercado_text: 'Checklist de backup corporativo e segurança em pen drive.',
        portfolio_text: 'Estrutura completa de arquivos de trabalho organizada.',
        lessons: [
          {
            order: 1,
            title: 'Explorador de Arquivos do Windows',
            desc: 'Navegação entre discos, documentos, downloads e atalhos rápidos.',
            dur: 15,
          },
          {
            order: 2,
            title: 'Criar, Renomear e Organizar Pastas',
            desc: 'Estruturas hierárquicas inteligentes para não perder documentos.',
            dur: 14,
          },
          {
            order: 3,
            title: 'Copiar, Recortar, Colar e Atalhos',
            desc: 'Agilidade com Ctrl+C, Ctrl+V, seleção múltipla e envio para pendrive.',
            dur: 16,
          },
          {
            order: 4,
            title: 'Lixeira e Recuperação de Arquivos',
            desc: 'Como esvaziar lixeira com segurança e restaurar arquivos apagados.',
            dur: 12,
          },
        ],
      },
      {
        order: 3,
        title: 'Módulo 3: Internet & Navegação',
        slug: 'internet-navegacao',
        icon: '🚀',
        badge_label: 'Módulo 3',
        description:
          'Navegação ágil, pesquisas assertivas no Google, e-mail e segurança digital diária.',
        tecnica_text: 'Filtros avançados de busca e verificação de links falsos.',
        mercado_text: 'Manual de etiqueta para e-mails e comunicação profissional.',
        portfolio_text: 'Conta de e-mail corporativa configurada com assinatura.',
        lessons: [
          {
            order: 1,
            title: 'Navegadores e Pesquisas Estratégicas',
            desc: 'Uso do Google Chrome, abas, favoritos e filtros de busca.',
            dur: 15,
          },
          {
            order: 2,
            title: 'E-mail Profissional: Criação e Envio',
            desc: 'Como redigir, anexar currículos e responder mensagens corporativas.',
            dur: 18,
          },
          {
            order: 3,
            title: 'Segurança na Web e Prevenção de Golpes',
            desc: 'Reconhecimento de links perigosos, vírus, spam e phishing.',
            dur: 14,
          },
          {
            order: 4,
            title: 'Downloads e Armazenamento em Nuvem',
            desc: 'Google Drive, baixar arquivos com segurança e compartilhamento.',
            dur: 12,
          },
        ],
      },
      {
        order: 4,
        title: 'Módulo 4: Word Essencial',
        slug: 'word-essencial',
        icon: '🛡️',
        badge_label: 'Módulo 4',
        description:
          'Produção de textos profissionais, formatação limpa, tabelas e impressão correta.',
        tecnica_text: 'Modelos oficiais ABNT e formatação de cabeçalho e rodapé.',
        mercado_text: 'Template de carta de apresentação e recibo comercial.',
        portfolio_text: 'Currículo e documento comercial formatados para impressão em PDF.',
        lessons: [
          {
            order: 1,
            title: 'Digitação, Fontes e Parágrafos',
            desc: 'Alinhamento, espaçamento, negrito, itálico e destaques limpos.',
            dur: 15,
          },
          {
            order: 2,
            title: 'Tabelas e Inserção de Imagens',
            desc: 'Criação de tabelas organizadas e posicionamento visual de figuras.',
            dur: 16,
          },
          {
            order: 3,
            title: 'Cabeçalhos, Numeração e Quebras',
            desc: 'Estruturação de documentos formais com múltiplas páginas.',
            dur: 14,
          },
          {
            order: 4,
            title: 'Salvar em PDF e Configurar Impressão',
            desc: 'Margens corretas, visualização de impressão e exportação segura.',
            dur: 12,
          },
        ],
      },
      {
        order: 5,
        title: 'Módulo 5: Excel Essencial',
        slug: 'excel-essencial',
        icon: '🦅',
        badge_label: 'Módulo 5',
        description: 'Construção de planilhas financeiras, fórmulas matemáticas e gráficos claros.',
        tecnica_text: 'Fórmulas SOMA, MÉDIA, MÍNIMO, MÁXIMO e formatação de moeda.',
        mercado_text: 'Planilha de controle de gastos e orçamentos para clientes.',
        portfolio_text: 'Painel financeiro pessoal e comercial funcional com gráfico.',
        lessons: [
          {
            order: 1,
            title: 'Células, Linhas, Colunas e Formatação',
            desc: 'Entenda o grid do Excel, tipos de dados e formatação de moeda R$.',
            dur: 15,
          },
          {
            order: 2,
            title: 'Fórmulas Básicas (SOMA, SUB, MULT, DIV)',
            desc: 'Como somar valores e criar cálculos automatizados sem erro.',
            dur: 18,
          },
          {
            order: 3,
            title: 'Média e Funções Práticas do Dia a Dia',
            desc: 'Cálculo de médias, totais rápidos e formatação condicional.',
            dur: 15,
          },
          {
            order: 4,
            title: 'Gráficos Visuais e Impressão de Planilhas',
            desc: 'Criação de gráficos de coluna/pizza e ajuste de área de impressão.',
            dur: 14,
          },
        ],
      },
      {
        order: 6,
        title: 'Módulo 6: Profissionalização & Carreira',
        slug: 'profissionalizacao-carreira',
        icon: '💼',
        badge_label: 'Módulo 6',
        description: 'Montagem do currículo campeão, portfólio digital, LinkedIn e certificação.',
        tecnica_text: 'Cadastro em portais de vagas e postura em testes práticos.',
        mercado_text: 'Estratégia de prospecção e prestação de serviços digitais.',
        portfolio_text: 'Portfólio empregável completo pronto para envio a recrutadores.',
        lessons: [
          {
            order: 1,
            title: 'Elaboração de Currículo Campeão',
            desc: 'Estrutura moderna que destaca suas habilidades digitais.',
            dur: 16,
          },
          {
            order: 2,
            title: 'Cadastro em Plataformas de Emprego',
            desc: 'Como cadastrar currículo no CIEE, LinkedIn e sites de vagas.',
            dur: 15,
          },
          {
            order: 3,
            title: 'Portfólio de Documentos e Trabalhos',
            desc: 'Organização dos arquivos demonstrativos para entrevistas de emprego.',
            dur: 15,
          },
          {
            order: 4,
            title: 'Preparação para o Mercado e Certificado',
            desc: 'Revisão executiva, validação de competências e emissão da certificação.',
            dur: 14,
          },
        ],
      },
    ]

    const modulesCol = app.findCollectionByNameOrId('course_modules')
    const lessonsCol = app.findCollectionByNameOrId('classroom_lessons')

    let totalLessonOrder = 1
    for (const m of modulesDef) {
      let modRec = null
      try {
        modRec = app.findFirstRecordByData('course_modules', 'slug', m.slug)
      } catch (_) {}

      if (!modRec) {
        modRec = new Record(modulesCol)
        modRec.set('course', infCourse.id)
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
        modRec.set('title', m.title)
        modRec.set('tecnica_text', m.tecnica_text)
        modRec.set('mercado_text', m.mercado_text)
        modRec.set('portfolio_text', m.portfolio_text)
        app.save(modRec)
      }

      // Criar as 4 aulas de cada módulo na trilha Informática
      for (let i = 0; i < m.lessons.length; i++) {
        const lDef = m.lessons[i]
        let lessonRec = null
        try {
          lessonRec = app.findFirstRecordByData('classroom_lessons', 'title', lDef.title)
        } catch (_) {}

        if (!lessonRec) {
          lessonRec = new Record(lessonsCol)
          lessonRec.set('title', lDef.title)
          lessonRec.set('description', lDef.desc)
          lessonRec.set('order', totalLessonOrder)
          lessonRec.set('duration_minutes', lDef.dur)
          lessonRec.set('track', 'Informática')
          lessonRec.set('published', true)
          lessonRec.set('material_url', 'https://www.mudarcurso.com.br/planner-360.html?v=0')
          app.save(lessonRec)
        } else {
          lessonRec.set('order', totalLessonOrder)
          lessonRec.set('duration_minutes', lDef.dur)
          lessonRec.set('track', 'Informática')
          lessonRec.set('published', true)
          app.save(lessonRec)
        }
        totalLessonOrder++
      }
    }

    // 5. Garantir Simulados de Prova para os módulos de Informática
    const quizzesCol = app.findCollectionByNameOrId('quizzes')
    const questionsCol = app.findCollectionByNameOrId('quiz_questions')

    let quizM1 = null
    try {
      quizM1 = app.findFirstRecordByData(
        'quizzes',
        'title',
        'Prova do Módulo 1 — Fundamentos do Computador',
      )
    } catch (_) {}

    if (!quizM1) {
      quizM1 = new Record(quizzesCol)
      quizM1.set('title', 'Prova do Módulo 1 — Fundamentos do Computador')
      quizM1.set(
        'description',
        'Responda 4 questões para validar seu aprendizado no Módulo 1 e liberar o Módulo 2.',
      )
      quizM1.set('track', 'Informática')
      quizM1.set('difficulty', 'Iniciante')
      quizM1.set('duration_minutes', 10)
      quizM1.set('xp_per_question', 15)
      quizM1.set('bonus_perfect_xp', 40)
      quizM1.set('published', true)
      app.save(quizM1)

      const questionsM1 = [
        {
          statement:
            'Qual é o procedimento correto para desligar o computador no Windows sem danificar os arquivos?',
          options: [
            { id: 'a', text: 'Pressionar e segurar o botão de ligar até a tela apagar' },
            { id: 'b', text: 'Puxar diretamente o cabo de energia da tomada' },
            { id: 'c', text: 'Clicar no menu Iniciar > botão Ligar/Desligar > Desligar' },
            { id: 'd', text: 'Apenas fechar o monitor ou abaixar a tampa' },
          ],
          correct_option: 'c',
          explanation:
            'O encerramento via menu Iniciar permite que o sistema operacional encerre os processos e salve as informações em disco com total integridade.',
          order: 1,
        },
        {
          statement:
            'Qual atalho de teclado é utilizado para COPIAR um texto ou arquivo selecionado?',
          options: [
            { id: 'a', text: 'Ctrl + V' },
            { id: 'b', text: 'Ctrl + C' },
            { id: 'c', text: 'Ctrl + X' },
            { id: 'd', text: 'Ctrl + Z' },
          ],
          correct_option: 'b',
          explanation: 'Ctrl + C copia o item para a Área de Transferência sem remover o original.',
          order: 2,
        },
        {
          statement:
            'Qual a função do botão direito do mouse na área de trabalho ou sobre um arquivo?',
          options: [
            { id: 'a', text: 'Excluir o arquivo instantaneamente' },
            { id: 'b', text: 'Abrir o menu de contexto com opções e propriedades' },
            { id: 'c', text: 'Reiniciar o sistema operacional' },
            { id: 'd', text: 'Fazer download automático da internet' },
          ],
          correct_option: 'b',
          explanation:
            'O clique com botão direito exibe o menu contextual referente ao item selecionado.',
          order: 3,
        },
        {
          statement:
            'O que acontece ao clicar duas vezes com o botão esquerdo (duplo clique) em um ícone de pasta?',
          options: [
            { id: 'a', text: 'A pasta é excluída permanentemente' },
            { id: 'b', text: 'A pasta é aberta para visualização dos arquivos internos' },
            { id: 'c', text: "A pasta é renomeada para 'Nova Pasta'" },
            { id: 'd', text: 'É feita uma cópia da pasta na Área de Trabalho' },
          ],
          correct_option: 'b',
          explanation:
            'O duplo clique esquerdo é o comando padrão de execução e abertura no Windows.',
          order: 4,
        },
      ]

      for (const q of questionsM1) {
        const qRec = new Record(questionsCol)
        qRec.set('quiz', quizM1.id)
        qRec.set('statement', q.statement)
        qRec.set('options', q.options)
        qRec.set('correct_option', q.correct_option)
        qRec.set('explanation', q.explanation)
        qRec.set('order', q.order)
        app.save(qRec)
      }
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('course_modules')
      app.delete(col)
    } catch (_) {}
  },
)
