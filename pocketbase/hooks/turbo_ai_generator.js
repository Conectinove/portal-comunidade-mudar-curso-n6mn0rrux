routerAdd(
  'POST',
  '/backend/v1/turbo-ai/suggestions',
  (e) => {
    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')

      const body = e.requestInfo().body || {}
      const promptIdea = typeof body.idea === 'string' ? body.idea.trim() : ''

      const userPrompt =
        'Gere 6 sugestões rápidas de cursos de alta conversão e demanda no Brasil com base na seguinte ideia/contexto: ' +
        (promptIdea || 'tendências práticas de negócios, tecnologia e produtividade') +
        '.\n\n' +
        'IMPORTANTE: Retorne APENAS um objeto JSON válido, sem texto antes ou depois, no formato exato:\n' +
        '{\n' +
        '  "suggestions": [\n' +
        '    {\n' +
        '      "title": "Nome do Curso",\n' +
        '      "description": "Descrição curta com no máximo 8 a 10 palavras.",\n' +
        '      "target_audience": "Empreendedores iniciantes"\n' +
        '    }\n' +
        '  ]\n' +
        '}'

      const conv = $ai.agent('gerador-turbo-conteudo').getOrCreateConversation({
        user_id: authUser.id,
        title: 'Sugestões: ' + (promptIdea || 'Cursos').slice(0, 50),
      })

      const res = $ai.agent('gerador-turbo-conteudo').chat({
        user_id: authUser.id,
        conversation_id: conv.id,
        message: userPrompt,
      })

      let parsed = null
      try {
        const raw = res.content || ''
        const jsonMatch = raw.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          parsed = JSON.parse(jsonMatch[0])
        }
      } catch (_) {}

      // Fallback padrão se parsing falhar
      if (!parsed || !Array.isArray(parsed.suggestions) || parsed.suggestions.length === 0) {
        parsed = {
          suggestions: [
            {
              title: 'Excel para Negócios',
              description: 'Planilhas profissionais para rotinas corporativas.',
              target_audience: 'Empreendedores iniciantes',
            },
            {
              title: 'Marketing Digital Prático',
              description: 'Estratégias de marketing de alta conversão.',
              target_audience: 'Pequenos empresários',
            },
            {
              title: 'Design com Canva',
              description: 'Design gráfico profissional rápido e descomplicado.',
              target_audience: 'Criadores de conteúdo',
            },
            {
              title: 'Programação Python',
              description: 'Do zero ao primeiro projeto comercial completo.',
              target_audience: 'Iniciantes em programação',
            },
            {
              title: 'Fotografia Profissional',
              description: 'Técnicas de foto e edição para redes sociais.',
              target_audience: 'Fotógrafos amadores',
            },
            {
              title: 'Gestão de Projetos',
              description: 'Metodologias ágeis e tradicionais na prática.',
              target_audience: 'Gestores e líderes',
            },
          ],
        }
      }

      return e.json(200, {
        success: true,
        suggestions: parsed.suggestions,
      })
    } catch (err) {
      if (err instanceof SkipAiConfigError) {
        return e.json(503, { error: 'IA temporariamente indisponível' })
      }
      if (err instanceof SkipAiAgentsError) {
        return e.json(err.status || 500, {
          error: err.status >= 500 ? 'Falha ao consultar agente' : err.message,
        })
      }
      return e.json(500, { error: err.message || 'Erro inesperado' })
    }
  },
  $apis.requireAuth(),
)

routerAdd(
  'POST',
  '/backend/v1/turbo-ai/generate-course',
  (e) => {
    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')
      const isAdmin = authUser.getString('role') === 'admin'
      if (!isAdmin) return e.forbiddenError('Apenas administradores podem gerar cursos')

      const body = e.requestInfo().body || {}
      const title = typeof body.title === 'string' ? body.title.trim() : ''
      const description = typeof body.description === 'string' ? body.description.trim() : ''
      const targetAudience =
        typeof body.target_audience === 'string' ? body.target_audience.trim() : ''
      const category = typeof body.category === 'string' ? body.category.trim() : 'Produtividade'
      const generateThumbnails = Boolean(body.generate_thumbnails)
      const generateScripts = Boolean(body.generate_scripts)

      if (!title) return e.badRequestError('Título do curso é obrigatório')

      const userPrompt =
        'Gere a estrutura pedagógica completa para o seguinte curso no ecossistema da plataforma:\n' +
        '- Nome do Curso: ' +
        title +
        '\n' +
        '- Descrição: ' +
        (description || 'Formação completa prática e executiva') +
        '\n' +
        '- Público-alvo: ' +
        (targetAudience || 'Profissionais e iniciantes') +
        '\n' +
        '- Categoria: ' +
        category +
        '\n' +
        '- Gerar roteiros de vídeo: ' +
        (generateScripts ? 'Sim, inclua script detalhado para cada aula' : 'Não') +
        '\n' +
        '- Gerar thumbnails e ilustrações: ' +
        (generateThumbnails ? 'Sim, sugira paleta e estilo visual' : 'Não') +
        '\n\n' +
        'IMPORTANTE: Responda APENAS com um objeto JSON válido (sem texto introdutório nem markdown em volta) com a seguinte estrutura:\n' +
        '{\n' +
        '  "title": "' +
        title +
        '",\n' +
        '  "slug": "slug-amigavel",\n' +
        '  "description": "Texto descritivo completo do curso",\n' +
        '  "tagline": "Frase de impacto curta",\n' +
        '  "total_hours": "6h",\n' +
        '  "modules": [\n' +
        '    {\n' +
        '      "order": 1,\n' +
        '      "title": "M1: Fundamentos do...",\n' +
        '      "icon": "🔍",\n' +
        '      "badge_label": "Módulo 1",\n' +
        '      "description": "Objetivo do módulo",\n' +
        '      "tecnica_text": "Ação prática com protocolos",\n' +
        '      "mercado_text": "Aplicação de mercado e captação",\n' +
        '      "portfolio_text": "Artefato produzido pelo aluno",\n' +
        '      "lessons": [\n' +
        '        {\n' +
        '          "order": 1,\n' +
        '          "title": "Nome da Aula",\n' +
        '          "description": "Resumo pedagógico",\n' +
        '          "duration_minutes": 15,\n' +
        '          "script": "Roteiro da videoaula com introdução, desenvolvimento e conclusão"\n' +
        '        }\n' +
        '      ],\n' +
        '      "exam": [\n' +
        '        {\n' +
        '          "statement": "Enunciado da questão",\n' +
        '          "options": [{"id": "a", "text": "Opção A"}, {"id": "b", "text": "Opção B"}, {"id": "c", "text": "Opção C"}, {"id": "d", "text": "Opção D"}],\n' +
        '          "correct_option": "c",\n' +
        '          "explanation": "Explicação detalhada da resposta"\n' +
        '        }\n' +
        '      ]\n' +
        '    }\n' +
        '  ]\n' +
        '}\n' +
        'Gere exatamente de 4 a 6 módulos, cada módulo com 4 aulas e 4 questões na prova.'

      const conv = $ai.agent('gerador-turbo-conteudo').getOrCreateConversation({
        user_id: authUser.id,
        title: 'Curso Turbo: ' + title.slice(0, 50),
      })

      const res = $ai.agent('gerador-turbo-conteudo').chat({
        user_id: authUser.id,
        conversation_id: conv.id,
        message: userPrompt,
      })

      let courseData = null
      try {
        const raw = res.content || ''
        const jsonMatch = raw.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          courseData = JSON.parse(jsonMatch[0])
        }
      } catch (err) {
        console.log('Falha ao fazer parse do JSON do agente:', err)
      }

      if (!courseData || !Array.isArray(courseData.modules)) {
        // Fallback estruturado de emergência
        const baseSlug = title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')
        courseData = {
          title: title,
          slug: baseSlug || 'curso-turbo-' + Date.now(),
          description:
            description || 'Formação completa com estrutura e roteiros gerados via IA Turbo.',
          tagline: 'Domine ' + title + ' do zero ao avançado com metodologia prática.',
          total_hours: '6h',
          modules: [
            {
              order: 1,
              title: 'M1: Fundamentos de ' + title,
              icon: '🔍',
              badge_label: 'Módulo 1',
              description: 'Bases fundamentais e conceitos operacionais essenciais.',
              tecnica_text: 'Prints de protocolos + checklist operacional diário.',
              mercado_text: 'PDF-isca para captação de clientes e primeiros contatos.',
              portfolio_text: 'Apresentação executiva pronta em PDF e mockup.',
              lessons: [
                {
                  order: 1,
                  title: 'Introdução e Conceitos Chave',
                  description: 'Visão geral prática do conteúdo.',
                  duration_minutes: 15,
                },
                {
                  order: 2,
                  title: 'Ferramentas e Métodos',
                  description: 'Como configurar o ambiente de trabalho.',
                  duration_minutes: 12,
                },
                {
                  order: 3,
                  title: 'Rotinas e Boas Práticas',
                  description: 'Protocolos de qualidade e agilidade.',
                  duration_minutes: 18,
                },
                {
                  order: 4,
                  title: 'Primeiro Projeto Prático',
                  description: 'Aplicação imediata com passos guiados.',
                  duration_minutes: 10,
                },
              ],
              exam: [
                {
                  statement: 'Qual é o primeiro passo essencial para dominar ' + title + '?',
                  options: [
                    { id: 'a', text: 'Pular a etapa teórica' },
                    { id: 'b', text: 'Dominar os fundamentos e checklist prático' },
                    { id: 'c', text: 'Terceirizar a execução' },
                    { id: 'd', text: 'Apenas ler sem praticar' },
                  ],
                  correct_option: 'b',
                  explanation:
                    'Os fundamentos aliados à repetição prática diária constroem a base do aprendizado sólido.',
                },
              ],
            },
          ],
        }
      }

      // Se body.save === true, salvar de verdade no banco
      if (body.save) {
        const coursesCol = $app.findCollectionByNameOrId('courses')
        const modulesCol = $app.findCollectionByNameOrId('course_modules')
        const lessonsCol = $app.findCollectionByNameOrId('classroom_lessons')
        const quizzesCol = $app.findCollectionByNameOrId('quizzes')
        const questionsCol = $app.findCollectionByNameOrId('quiz_questions')

        const baseSlug =
          courseData.slug ||
          title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '')
        const slug = baseSlug + '-' + $security.randomString(5).toLowerCase()

        const courseRec = new Record(coursesCol)
        courseRec.set('title', courseData.title || title)
        courseRec.set('slug', slug)
        courseRec.set('description', courseData.description || description)
        courseRec.set('price', 249.99)
        courseRec.set('active', true)
        $app.save(courseRec)

        let lessonGlobalOrder = 1
        for (const m of courseData.modules) {
          const modRec = new Record(modulesCol)
          modRec.set('course', courseRec.id)
          modRec.set('title', m.title || 'Módulo ' + m.order)
          modRec.set('slug', slug + '-mod-' + (m.order || 1))
          modRec.set('order', m.order || 1)
          modRec.set('icon', m.icon || '🔍')
          modRec.set('badge_label', m.badge_label || 'Módulo ' + (m.order || 1))
          modRec.set('description', m.description || '')
          modRec.set('tecnica_text', m.tecnica_text || 'Prints protocolos + checklist diário.')
          modRec.set('mercado_text', m.mercado_text || 'PDF-isca estratégico de captação.')
          modRec.set('portfolio_text', m.portfolio_text || 'Projeto prático pronto em PDF.')
          $app.save(modRec)

          if (Array.isArray(m.lessons)) {
            for (const l of m.lessons) {
              const lRec = new Record(lessonsCol)
              lRec.set('title', l.title)
              lRec.set('description', l.description || '')
              if (l.script) {
                lRec.set('content', '## Roteiro da Videoaula\n\n' + l.script)
              }
              lRec.set('order', lessonGlobalOrder)
              lRec.set('duration_minutes', l.duration_minutes || 15)
              lRec.set('track', 'Informática') // Trilha base compatível com enum
              lRec.set('published', true)
              lRec.set('material_url', 'https://www.mudarcurso.com.br/planner-360.html?v=0')
              $app.save(lRec)
              lessonGlobalOrder++
            }
          }

          // Salvar quiz do módulo
          if (Array.isArray(m.exam) && m.exam.length > 0) {
            const quizRec = new Record(quizzesCol)
            quizRec.set('title', 'Prova do ' + (m.title || 'Módulo ' + m.order))
            quizRec.set(
              'description',
              'Responda as questões para validar seu aprendizado no ' + (m.title || 'Módulo'),
            )
            quizRec.set('track', 'Informática')
            quizRec.set('difficulty', 'Iniciante')
            quizRec.set('duration_minutes', 10)
            quizRec.set('xp_per_question', 15)
            quizRec.set('bonus_perfect_xp', 40)
            quizRec.set('published', true)
            $app.save(quizRec)

            let qOrder = 1
            for (const q of m.exam) {
              const qRec = new Record(questionsCol)
              qRec.set('quiz', quizRec.id)
              qRec.set('statement', q.statement)
              qRec.set('options', q.options || [])
              qRec.set('correct_option', q.correct_option || 'a')
              qRec.set('explanation', q.explanation || '')
              qRec.set('order', qOrder)
              $app.save(qRec)
              qOrder++
            }
          }
        }

        return e.json(200, {
          success: true,
          saved: true,
          course_id: courseRec.id,
          course: courseData,
        })
      }

      return e.json(200, {
        success: true,
        saved: false,
        course: courseData,
      })
    } catch (err) {
      if (err instanceof SkipAiConfigError) {
        return e.json(503, { error: 'IA temporariamente indisponível' })
      }
      if (err instanceof SkipAiAgentsError) {
        return e.json(err.status || 500, {
          error: err.status >= 500 ? 'Falha ao consultar agente' : err.message,
        })
      }
      return e.json(500, { error: err.message || 'Erro ao gerar curso' })
    }
  },
  $apis.requireAuth(),
)

routerAdd(
  'POST',
  '/backend/v1/turbo-ai/generate-lab',
  (e) => {
    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')
      const isAdmin = authUser.getString('role') === 'admin'
      if (!isAdmin) return e.forbiddenError('Apenas administradores podem gerar laboratório')

      const body = e.requestInfo().body || {}
      const lessonTitle = typeof body.lesson_title === 'string' ? body.lesson_title.trim() : ''
      const track = typeof body.track === 'string' ? body.track.trim() : 'Geral'
      const customPrompt = typeof body.custom_prompt === 'string' ? body.custom_prompt.trim() : ''

      if (!lessonTitle) return e.badRequestError('Título da aula é obrigatório')

      const userPrompt =
        'Gere um Laboratório Prático / Atividade Configurável completa para a aula:\n' +
        '- Aula: ' +
        lessonTitle +
        '\n' +
        '- Trilha / Contexto: ' +
        track +
        '\n' +
        (customPrompt ? '- Instruções Extras: ' + customPrompt + '\n' : '') +
        '\n' +
        'O resultado DEVE ser um JSON estrito no formato:\n' +
        '{\n' +
        '  "title": "Laboratório Prático: Nome da Atividade",\n' +
        '  "description": "Objetivo do laboratório em 1 parágrafo",\n' +
        '  "instructions": "Passo a passo textual detalhado para o aluno executar.",\n' +
        '  "estimated_minutes": 25,\n' +
        '  "tasks": [\n' +
        '    {\n' +
        '      "id": "task-1",\n' +
        '      "title": "Título da Tarefa 1",\n' +
        '      "instruction": "Instrução específica",\n' +
        '      "expected_result": "O que o aluno deve obter ou comprovar",\n' +
        '      "points": 10\n' +
        '    }\n' +
        '  ],\n' +
        '  "starter_code_or_data": "Dados de exemplo, planilha ou código inicial (opcional)",\n' +
        '  "solution_notes": "Critérios de avaliação e gabarito para o professor"\n' +
        '}\n' +
        'Forneça de 2 a 4 tarefas no array "tasks". Nenhum texto fora do JSON.'

      const conv = $ai.agent('gerador-turbo-conteudo').getOrCreateConversation({
        user_id: authUser.id,
        title: 'Lab: ' + lessonTitle.slice(0, 50),
      })

      const res = $ai.agent('gerador-turbo-conteudo').chat({
        user_id: authUser.id,
        conversation_id: conv.id,
        message: userPrompt,
      })

      let labData = null
      try {
        const raw = res.content || ''
        const jsonMatch = raw.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          labData = JSON.parse(jsonMatch[0])
        }
      } catch (err) {
        console.log('Falha ao fazer parse do JSON do Lab:', err)
      }

      if (!labData || !Array.isArray(labData.tasks)) {
        labData = {
          title: 'Laboratório Prático: ' + lessonTitle,
          description: 'Atividade prática para fixação das habilidades desenvolvidas nesta aula.',
          instructions:
            '1. Abra o arquivo ou ferramenta indicada.\n2. Execute cada uma das tarefas abaixo.\n3. Salve seu resultado e verifique o checklist antes do envio.',
          estimated_minutes: 20,
          tasks: [
            {
              id: 'task-1',
              title: 'Configuração do Ambiente e Início',
              instruction: 'Abra a ferramenta e prepare a estrutura base dos dados.',
              expected_result: 'Arquivo estruturado e salvo corretamente.',
              points: 10,
            },
            {
              id: 'task-2',
              title: 'Aplicação da Técnica Central',
              instruction: 'Aplique as fórmulas ou rotinas explicadas na aula.',
              expected_result: 'Resultados calculados e formatados conforme o padrão.',
              points: 15,
            },
            {
              id: 'task-3',
              title: 'Validação e Revisão Executiva',
              instruction: 'Realize o checklist de auditoria e garanta que não há erros.',
              expected_result: 'Planilha/documento pronto para entrega profissional.',
              points: 15,
            },
          ],
          starter_code_or_data: '',
          solution_notes: 'Validar clareza, formatação visual e exatidão das fórmulas.',
        }
      }

      return e.json(200, {
        success: true,
        lab: labData,
        lesson_title: lessonTitle,
      })
    } catch (err) {
      if (err instanceof SkipAiConfigError) {
        return e.json(503, { error: 'IA temporariamente indisponível' })
      }
      if (err instanceof SkipAiAgentsError) {
        return e.json(err.status || 500, {
          error: err.status >= 500 ? 'Falha ao consultar agente' : err.message,
        })
      }
      return e.json(500, { error: err.message || 'Erro ao gerar laboratório' })
    }
  },
  $apis.requireAuth(),
)

routerAdd(
  'POST',
  '/backend/v1/turbo-ai/generate-lesson-content',
  (e) => {
    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')
      const isAdmin = authUser.getString('role') === 'admin'
      if (!isAdmin) return e.forbiddenError('Apenas administradores podem gerar conteúdo')

      const body = e.requestInfo().body || {}
      const lessonTitle = typeof body.lesson_title === 'string' ? body.lesson_title.trim() : ''
      const contentType =
        typeof body.content_type === 'string' ? body.content_type.trim() : 'aula_completa'
      const additionalContext =
        typeof body.additional_context === 'string' ? body.additional_context.trim() : ''

      if (!lessonTitle) return e.badRequestError('Título da aula é obrigatório')

      let typeLabel = 'Aula Completa com introdução, desenvolvimento, exemplos e checklist prático'
      if (contentType === 'roteiro')
        typeLabel =
          'Roteiro de Videoaula detalhado (gancho inicial, blocos de explicação, falas do professor, transições e fechamento com chamada para ação)'
      if (contentType === 'resumo')
        typeLabel = 'Resumo Executivo em tópicos, pontos de atenção e mapa mental textual'
      if (contentType === 'quiz')
        typeLabel = 'Simulado/Quiz com 4 questões de múltipla escolha com gabarito comentado'
      if (contentType === 'material')
        typeLabel =
          'Material de Apoio didático (apostila textual, exercícios práticos e referências)'

      const userPrompt =
        'Gere o seguinte conteúdo com profundidade pedagógica para a aula:\n' +
        '- Título da Aula: ' +
        lessonTitle +
        '\n' +
        '- Tipo de Conteúdo Requisitado: ' +
        typeLabel +
        '\n' +
        '- Contexto Adicional do Professor: ' +
        (additionalContext ||
          'Foque em exemplos do mercado brasileiro para iniciantes, com clareza e didática impecável.') +
        '\n\n' +
        'Se o tipo for Quiz, forneça um bloco JSON com as 4 questões formatadas e também a versão em texto.\n' +
        'Formate a resposta em Markdown rico e agradável.'

      const conv = $ai.agent('gerador-turbo-conteudo').getOrCreateConversation({
        user_id: authUser.id,
        title: 'Aula: ' + lessonTitle.slice(0, 50),
      })

      const res = $ai.agent('gerador-turbo-conteudo').chat({
        user_id: authUser.id,
        conversation_id: conv.id,
        message: userPrompt,
      })

      return e.json(200, {
        success: true,
        content: res.content || '',
        content_type: contentType,
        lesson_title: lessonTitle,
      })
    } catch (err) {
      if (err instanceof SkipAiConfigError) {
        return e.json(503, { error: 'IA temporariamente indisponível' })
      }
      if (err instanceof SkipAiAgentsError) {
        return e.json(err.status || 500, {
          error: err.status >= 500 ? 'Falha ao consultar agente' : err.message,
        })
      }
      return e.json(500, { error: err.message || 'Erro ao gerar conteúdo' })
    }
  },
  $apis.requireAuth(),
)
