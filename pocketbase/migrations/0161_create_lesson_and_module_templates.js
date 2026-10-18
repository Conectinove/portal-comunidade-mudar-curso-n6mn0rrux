migrate(
  (app) => {
    // 1. Coleção lesson_templates
    let lessonTemplates = null
    try {
      lessonTemplates = app.findCollectionByNameOrId('lesson_templates')
    } catch (_) {}

    if (!lessonTemplates) {
      lessonTemplates = new Collection({
        name: 'lesson_templates',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          { name: 'name', type: 'text', required: true },
          { name: 'description', type: 'text' },
          { name: 'category', type: 'text' },
          { name: 'duration_minutes', type: 'number' },
          { name: 'tags', type: 'json' },
          { name: 'blocks', type: 'json' },
          { name: 'content', type: 'editor' },
          { name: 'lab_config', type: 'json' },
          { name: 'quiz_config', type: 'json' },
          { name: 'embeds', type: 'json' },
          { name: 'materials', type: 'json' },
          { name: 'is_official', type: 'bool' },
          {
            name: 'created_by',
            type: 'relation',
            collectionId: '_pb_users_auth_',
            cascadeDelete: false,
            maxSelect: 1,
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_lesson_templates_category ON lesson_templates (category)',
          'CREATE INDEX idx_lesson_templates_official ON lesson_templates (is_official)',
        ],
      })
      app.save(lessonTemplates)
    }

    // 2. Coleção module_templates
    let moduleTemplates = null
    try {
      moduleTemplates = app.findCollectionByNameOrId('module_templates')
    } catch (_) {}

    if (!moduleTemplates) {
      moduleTemplates = new Collection({
        name: 'module_templates',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          { name: 'name', type: 'text', required: true },
          { name: 'description', type: 'text' },
          { name: 'category', type: 'text' },
          { name: 'icon', type: 'text' },
          { name: 'badge_label', type: 'text' },
          { name: 'blocks', type: 'json' },
          { name: 'lessons', type: 'json' },
          { name: 'tecnica_text', type: 'text' },
          { name: 'mercado_text', type: 'text' },
          { name: 'portfolio_text', type: 'text' },
          { name: 'is_official', type: 'bool' },
          {
            name: 'created_by',
            type: 'relation',
            collectionId: '_pb_users_auth_',
            cascadeDelete: false,
            maxSelect: 1,
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_module_templates_category ON module_templates (category)',
          'CREATE INDEX idx_module_templates_official ON module_templates (is_official)',
        ],
      })
      app.save(moduleTemplates)
    }

    // 3. Seed inicial de templates de aula (Lesson Templates)
    const seedLessonTemplates = [
      {
        name: 'Aula de Vídeo + Quiz de Fixação',
        description:
          'Estrutura didática padrão com introdução, vídeo instrutivo incorporado, notas essenciais e quiz interativo com pontuação imediata.',
        category: 'video_quiz',
        duration_minutes: 20,
        tags: ['Vídeo', 'Quiz', 'Didático', 'Fixação'],
        content:
          '<h2>Objetivo da Aula</h2><p>Nesta aula você aprenderá os conceitos fundamentais e aplicará o conhecimento em um teste prático.</p><h3>Roteiro de Estudo</h3><ul><li>Assista à videoaula completa</li><li>Consulte as anotações essenciais</li><li>Responda às questões avaliativas no final</li></ul>',
        blocks: [
          {
            id: 'b_hd_1',
            type: 'heading',
            level: 1,
            title: 'Objetivos e Visão Geral',
            subtitle: 'Acompanhe as instruções passo a passo',
          },
          {
            id: 'b_p_1',
            type: 'paragraph',
            content:
              'Assista atentamente ao conteúdo gravado antes de iniciar as atividades de verificação.',
          },
          { id: 'b_div_1', type: 'divider', style: 'dots' },
          {
            id: 'b_qz_1',
            type: 'quiz',
            quizTitle: 'Quiz de Fixação de Conceitos',
            quizXpReward: 25,
          },
        ],
        quiz_config: {
          enabled: true,
          passing_score_percent: 75,
          questions: [
            {
              id: 'q_seed_1',
              statement: 'Qual o primeiro passo recomendado para assimilar o conteúdo desta aula?',
              options: [
                { id: 'a', text: 'Assistir ao vídeo prestando atenção aos pontos-chave' },
                { id: 'b', text: 'Pular diretamente para o questionário final' },
                { id: 'c', text: 'Ignorar o material complementar' },
              ],
              correct_option: 'a',
              explanation:
                'A visualização atenta da aula proporciona a base teórica e prática necessária.',
            },
          ],
        },
        lab_config: { enabled: false },
        embeds: [
          {
            id: 'emb_seed_1',
            type: 'youtube',
            url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            title: 'Vídeo Instrutivo Oficial',
          },
        ],
        materials: [
          {
            id: 'mat_1',
            title: 'Guia Rápido de Bolso (PDF)',
            url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
            type: 'pdf',
          },
        ],
        is_official: true,
      },
      {
        name: 'Aula de Laboratório Prático & Digitação',
        description:
          'Modelo focado em tarefas executáveis com ambiente prático, instruções guiadas e contagem de tempo estimada.',
        category: 'pratica_lab',
        duration_minutes: 25,
        tags: ['Laboratório', 'Prática', 'Execução', 'CtOnline'],
        content:
          '<h2>Laboratório Prático Orientado</h2><p>Pratique as competências aprendidas com metas claras e avaliação de execução.</p>',
        blocks: [
          {
            id: 'b_hd_2',
            type: 'heading',
            level: 1,
            title: 'Orientações do Laboratório',
            subtitle: 'Execute cada tarefa com precisão',
          },
          {
            id: 'b_alert_1',
            type: 'callout',
            calloutType: 'warning',
            content: 'Certifique-se de salvar seus arquivos e comprovar a entrega ao finalizar.',
          },
        ],
        lab_config: {
          enabled: true,
          title: 'Laboratório Prático: Execução de Rotinas',
          description:
            'Aplique as ferramentas ensinadas na aula com precisão e reporte seus resultados.',
          instructions:
            '1. Abra o software correspondente.\n2. Execute a tarefa descrita passo a passo.\n3. Salve o arquivo e anexe o relatório.',
          estimated_minutes: 20,
          tasks: [
            {
              id: 'task_1',
              title: 'Configuração do ambiente de trabalho',
              description: 'Abrir ferramentas e checar arquivos base',
              completed: false,
            },
            {
              id: 'task_2',
              title: 'Execução do exercício prático',
              description: 'Digitar ou formatar dados conforme instrução',
              completed: false,
            },
            {
              id: 'task_3',
              title: 'Validação e entrega',
              description: 'Revisar checklist e submeter para o tutor',
              completed: false,
            },
          ],
        },
        quiz_config: { enabled: false },
        embeds: [],
        materials: [],
        is_official: true,
      },
      {
        name: 'Aula de Avaliação Cronometrada (Prova de Módulo)',
        description:
          'Aula com temporizador, simulado intensivo de questões e bloqueio de consulta, perfeita para fechamento de módulo.',
        category: 'prova_cronometrada',
        duration_minutes: 30,
        tags: ['Prova', 'Simulado', 'Cronometrado', 'Certificação'],
        content:
          '<h2>Avaliação Oficial do Módulo</h2><p>Você terá um tempo limite para responder a todas as questões. Leia cada enunciado com calma.</p>',
        blocks: [
          {
            id: 'b_hd_3',
            type: 'heading',
            level: 1,
            title: 'Instruções da Avaliação Oficial',
            subtitle: 'Pontuação mínima: 80% de acerto',
          },
          {
            id: 'b_alert_2',
            type: 'callout',
            calloutType: 'info',
            content:
              'Esta avaliação pontua diretamente na sua média e libera os selos de conquista.',
          },
        ],
        lab_config: { enabled: false },
        quiz_config: {
          enabled: true,
          passing_score_percent: 80,
          questions: [
            {
              id: 'q_prova_1',
              statement: 'Qual é o critério principal para aprovação neste módulo?',
              options: [
                { id: 'a', text: 'Obter no mínimo 80% de aproveitamento nas questões' },
                { id: 'b', text: 'Apenas abrir a página da prova' },
                { id: 'c', text: 'Responder menos da metade do teste' },
              ],
              correct_option: 'a',
              explanation: 'A nota de corte oficial do portal é 80% de acertos.',
            },
          ],
        },
        embeds: [],
        materials: [],
        is_official: true,
      },
      {
        name: 'Aula Teórica com Material de Apoio e Leituras',
        description:
          'Foco em artigos didáticos, infográficos, referências em notas de rodapé e links externos para estudo aprofundado.',
        category: 'teorica',
        duration_minutes: 15,
        tags: ['Teoria', 'Leituras', 'Material de Apoio', 'Pesquisa'],
        content:
          '<h2>Fundamentos Teóricos e Conceituais</h2><p>Estudo aprofundado dos princípios essenciais que norteiam o mercado e a profissão.</p>',
        blocks: [
          {
            id: 'b_hd_4',
            type: 'heading',
            level: 1,
            title: 'Fundamentos e Conceitos-Chave',
            subtitle: 'Base teórica sólida para sua evolução',
          },
          {
            id: 'b_quote_1',
            type: 'quote',
            content:
              'O conhecimento organizado é a ferramenta mais poderosa para a produtividade moderna.',
          },
        ],
        lab_config: { enabled: false },
        quiz_config: { enabled: false },
        embeds: [],
        materials: [
          {
            id: 'mat_teo_1',
            title: 'Apostila Completa em PDF',
            url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
            type: 'pdf',
          },
          {
            id: 'mat_teo_2',
            title: 'Checklist de Boas Práticas',
            url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
            type: 'link',
          },
        ],
        is_official: true,
      },
    ]

    for (const tpl of seedLessonTemplates) {
      let existing = null
      try {
        existing = app.findFirstRecordByFilter('lesson_templates', 'name = {:name}', {
          name: tpl.name,
        })
      } catch (_) {}

      if (!existing) {
        const rec = new Record(lessonTemplates)
        rec.set('name', tpl.name)
        rec.set('description', tpl.description)
        rec.set('category', tpl.category)
        rec.set('duration_minutes', tpl.duration_minutes)
        rec.set('tags', tpl.tags)
        rec.set('content', tpl.content)
        rec.set('blocks', tpl.blocks)
        rec.set('quiz_config', tpl.quiz_config)
        rec.set('lab_config', tpl.lab_config)
        rec.set('embeds', tpl.embeds)
        rec.set('materials', tpl.materials)
        rec.set('is_official', true)
        app.save(rec)
      }
    }

    // 4. Seed inicial de templates de módulo (Module Templates)
    const seedModuleTemplates = [
      {
        name: 'Módulo Padrão: 4 Aulas Estruturadas + Prova',
        description:
          'Modelo ideal para cursos de 16 ou 24 aulas. Contém 4 aulas progressivas (Fundamentos, Prática Guiada, Laboratório Avançado e Fechamento com Prova).',
        category: 'padrao_4_aulas',
        icon: '📚',
        badge_label: 'Módulo Completo',
        tecnica_text: 'Protocolos padronizados + checklist de execução prática diária.',
        mercado_text: 'Estudos de caso reais e posicionamento para clientes ou vagas.',
        portfolio_text: 'Projeto entregável ao final do módulo com comprovação de domínio.',
        is_official: true,
        blocks: [
          {
            id: 'mb_1',
            type: 'heading',
            level: 1,
            title: 'Visão Geral do Módulo',
            subtitle: 'Domine a competência em 4 etapas bem definidas',
          },
          {
            id: 'mb_2',
            type: 'paragraph',
            content:
              'Siga a ordem sequencial das aulas abaixo para garantir o melhor aproveitamento.',
          },
        ],
        lessons: [
          {
            title: 'Aula 1: Fundamentos & Apresentação da Competência',
            description:
              'Conceitos básicos, ferramentas necessárias e primeiro contato com as técnicas operacionais.',
            duration_minutes: 15,
            track: 'Informática',
          },
          {
            title: 'Aula 2: Técnicas Intermediárias e Prática Guiada',
            description:
              'Desenvolvimento das operações com passo a passo orientado e resolução de problemas comuns.',
            duration_minutes: 18,
            track: 'Informática',
          },
          {
            title: 'Aula 3: Laboratório Prático e Aplicação de Mercado',
            description:
              'Exercício completo de simulação profissional com foco na entrega real de valor.',
            duration_minutes: 20,
            track: 'Informática',
          },
          {
            title: 'Aula 4: Revisão Estratégica e Prova do Módulo',
            description:
              'Síntese dos tópicos principais seguida do questionário oficial de validação.',
            duration_minutes: 25,
            track: 'Informática',
          },
        ],
      },
      {
        name: 'Módulo Intensivo Prático (Laboratórios CtOnline)',
        description:
          'Módulo focado em hands-on: 3 sessões de laboratório intensivo com desafios graduados de digitação e formatação.',
        category: 'intensivo_pratico',
        icon: '⚡',
        badge_label: 'Intensivo Lab',
        tecnica_text: 'Treinamento contínuo de agilidade e redução da taxa de erros operacionais.',
        mercado_text:
          'Produtividade acelerada exigida em escritórios e rotinas de digitação rápida.',
        portfolio_text: 'Certificado de metas atingidas com velocidade WPM e precisão comprovada.',
        is_official: true,
        blocks: [
          {
            id: 'mb_lab_1',
            type: 'heading',
            level: 1,
            title: 'Imersão Prática em Laboratório',
            subtitle: 'Treine até atingir o índice ideal de WPM e acurácia',
          },
        ],
        lessons: [
          {
            title: 'Lab 1: Aquecimento e Postura Correta',
            description:
              'Posicionamento ergonômico, alcance das teclas home row e ritmo constante.',
            duration_minutes: 15,
            track: 'Informática',
          },
          {
            title: 'Lab 2: Precisão em Textos Administrativos',
            description:
              'Prática de digitação focada em palavras complexas, pontuação e símbolos comerciais.',
            duration_minutes: 20,
            track: 'Informática',
          },
          {
            title: 'Lab 3: Teste de Desempenho e Velocidade',
            description: 'Bateria contra o relógio para mensurar WPM e gerar o ranking da turma.',
            duration_minutes: 20,
            track: 'Informática',
          },
        ],
      },
      {
        name: 'Módulo de Projeto Integrador / Portfólio',
        description:
          'Módulo orientado a resultados: o aluno constrói um produto final concreto (currículo, planilha, modelo) para seu portfólio.',
        category: 'portfolio_projeto',
        icon: '💼',
        badge_label: 'Projeto Final',
        tecnica_text:
          'Refinamento visual, clareza editorial e conformidade com padrões de mercado.',
        mercado_text:
          'Apresentação comercial para entrevistas e propostas de prestação de serviços.',
        portfolio_text:
          'Item pronto para publicação no portal da comunidade e envio para clientes.',
        is_official: true,
        blocks: [
          {
            id: 'mb_proj_1',
            type: 'heading',
            level: 1,
            title: 'Construção do seu Projeto',
            subtitle: 'Transforme aprendizado em entregável concreto',
          },
        ],
        lessons: [
          {
            title: 'Planejamento e Escopo do Projeto',
            description:
              'Definição do objetivo, público-alvo e requisitos do material a ser produzido.',
            duration_minutes: 15,
            track: 'Informática',
          },
          {
            title: 'Desenvolvimento e Montagem Guiada',
            description: 'Execução do projeto passo a passo com modelos prontos para inspiração.',
            duration_minutes: 25,
            track: 'Informática',
          },
          {
            title: 'Revisão, Publicação e Feedback do Tutor',
            description:
              'Critérios de qualidade, exportação nos formatos corretos e compartilhamento.',
            duration_minutes: 20,
            track: 'Informática',
          },
        ],
      },
    ]

    for (const tpl of seedModuleTemplates) {
      let existing = null
      try {
        existing = app.findFirstRecordByFilter('module_templates', 'name = {:name}', {
          name: tpl.name,
        })
      } catch (_) {}

      if (!existing) {
        const rec = new Record(moduleTemplates)
        rec.set('name', tpl.name)
        rec.set('description', tpl.description)
        rec.set('category', tpl.category)
        rec.set('icon', tpl.icon)
        rec.set('badge_label', tpl.badge_label)
        rec.set('tecnica_text', tpl.tecnica_text)
        rec.set('mercado_text', tpl.mercado_text)
        rec.set('portfolio_text', tpl.portfolio_text)
        rec.set('blocks', tpl.blocks)
        rec.set('lessons', tpl.lessons)
        rec.set('is_official', true)
        app.save(rec)
      }
    }
  },
  (app) => {
    try {
      const colLessons = app.findCollectionByNameOrId('lesson_templates')
      if (colLessons) app.delete(colLessons)
    } catch (_) {}
    try {
      const colModules = app.findCollectionByNameOrId('module_templates')
      if (colModules) app.delete(colModules)
    } catch (_) {}
  },
)
