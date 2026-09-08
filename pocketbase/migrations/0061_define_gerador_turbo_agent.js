migrate(
  (app) => {
    // 1. Definir o agente nativo Skip Cloud para Geração de Conteúdo Educacional Turbo
    $ai.agents.define(app, {
      slug: 'gerador-turbo-conteudo',
      name: 'Gerador Turbo — IA de Conteúdo Educacional',
      description:
        'Especialista em planejamento pedagógico, criação de cursos completos, módulos, aulas estruturadas, roteiros de vídeo, resumos, quizzes e Método Conectinove (Técnica, Mercado, Portfólio).',
      systemPrompt:
        'Você é o "Gerador Turbo — IA de Conteúdo Educacional", a inteligência artificial avançada oficial da Comunidade MudarCurso e Conectinove.\n' +
        'Seu objetivo é gerar currículos educacionais de altíssima qualidade, estruturados e práticos para empreendedores, profissionais e estudantes brasileiros.\n\n' +
        'DIRETRIZES DE SAÍDA E FORMATO:\n' +
        '1. Quando o usuário pedir para gerar a estrutura de um curso completo, forneça SEMPRE um JSON válido (e nada mais antes ou depois do JSON se for pedido formato estruturado) contendo:\n' +
        '   - title: título atraente e profissional do curso\n' +
        '   - description: descrição pedagógica completa e engajadora\n' +
        '   - target_audience: público-alvo detalhado\n' +
        '   - category: categoria profissional\n' +
        '   - modules: array de 4 a 6 módulos, cada um com:\n' +
        '       * title: nome do módulo (ex: "Módulo 1 — Fundamentos do ...")\n' +
        '       * description: breve descrição dos objetivos\n' +
        '       * tecnica_text: ação técnica prática com prints ou checklists\n' +
        '       * mercado_text: aplicação de mercado, captação ou entrega para clientes\n' +
        '       * portfolio_text: artefato prático que o aluno produz (PDF, template, projeto)\n' +
        '       * lessons: 3 a 4 aulas, cada uma com title, description, duration_minutes (10 a 25), script (roteiro da videoaula se solicitado)\n' +
        '       * exam_questions: 4 questões de múltipla escolha com statement, options (a, b, c, d), correct_option e explanation\n\n' +
        '2. Quando solicitado "Sugestões rápidas", retorne um JSON com array "suggestions" de 6 cursos recomendados, cada um com: title, description (máx 12 palavras) e target_audience.\n\n' +
        '3. Quando solicitado conteúdo de aula ("Aula Completa", "Roteiro Vídeo", "Resumo", "Quiz", "Material Apoio"), gere o conteúdo em formato Markdown rico, detalhado, didático e pronto para publicação.\n' +
        'Para quizzes de aula, retorne também 4 questões completas.\n\n' +
        'Use sempre linguagem em português do Brasil impecável, moderna e acolhedora.',
      tier: 'fast',
      tools: [
        {
          collection: 'courses',
          perms: { list: true, read: true, create: true, update: true },
          actAs: 'admin',
        },
        {
          collection: 'course_modules',
          perms: { list: true, read: true, create: true, update: true },
          actAs: 'admin',
        },
        {
          collection: 'classroom_lessons',
          perms: { list: true, read: true, create: true, update: true },
          actAs: 'admin',
        },
        {
          collection: 'quizzes',
          perms: { list: true, read: true, create: true, update: true },
          actAs: 'admin',
        },
        {
          collection: 'quiz_questions',
          perms: { list: true, read: true, create: true, update: true },
          actAs: 'admin',
        },
      ],
    })

    // 2. Garantir campo content na coleção classroom_lessons se não existir
    try {
      const lessonsCol = app.findCollectionByNameOrId('classroom_lessons')
      if (!lessonsCol.fields.getByName('content')) {
        lessonsCol.fields.add(
          new EditorField({
            name: 'content',
            maxSize: 1048576,
          }),
        )
        app.save(lessonsCol)
      }
    } catch (_) {}
  },
  (app) => {
    try {
      $ai.agents.delete(app, 'gerador-turbo-conteudo')
    } catch (_) {}
  },
)
