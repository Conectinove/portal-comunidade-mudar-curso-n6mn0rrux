// pocketbase/hooks/turbo_ai_generator.js
// Endpoints dedicados para o ecossistema IA Turbo (Geração de cursos, aulas, labs, flashcards, slides e trilhas)
// IMPORTANTE: Todas as funções auxiliares devem ficar INLINE dentro de cada routerAdd para compatibilidade com o VM pool do PocketBase (Goja).

// 1. SUGESTÕES RÁPIDAS
routerAdd(
  'POST',
  '/backend/v1/turbo-ai/suggestions',
  (e) => {
    const extractRobustJson = (rawText) => {
      if (!rawText || typeof rawText !== 'string') return null
      let text = rawText.trim()
      const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
      if (fenceMatch && fenceMatch[1]) {
        try {
          const parsed = JSON.parse(fenceMatch[1].trim())
          if (parsed && typeof parsed === 'object') return parsed
        } catch (_) {}
      }
      text = text
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim()
      try {
        const direct = JSON.parse(text)
        if (direct && typeof direct === 'object') return direct
      } catch (_) {}
      const startIdx = text.indexOf('{')
      if (startIdx !== -1) {
        let depth = 0
        let inString = false
        let escape = false
        let endIdx = -1
        for (let i = startIdx; i < text.length; i++) {
          const char = text[i]
          if (escape) {
            escape = false
            continue
          }
          if (char === '\\') {
            escape = true
            continue
          }
          if (char === '"') {
            inString = !inString
            continue
          }
          if (!inString) {
            if (char === '{') depth++
            else if (char === '}') {
              depth--
              if (depth === 0) {
                endIdx = i
                break
              }
            }
          }
        }
        if (endIdx !== -1) {
          try {
            const parsed = JSON.parse(text.substring(startIdx, endIdx + 1))
            if (parsed && typeof parsed === 'object') return parsed
          } catch (_) {}
        }
      }
      try {
        const greedy = text.match(/\{[\s\S]*\}/)
        if (greedy) return JSON.parse(greedy[0])
      } catch (_) {}
      return null
    }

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

      let resContent = ''
      try {
        const conv = $ai.agent('gerador-turbo-conteudo').getOrCreateConversation({
          user_id: authUser.id,
          title: 'Sugestões: ' + (promptIdea || 'Cursos').slice(0, 50),
        })

        const res = $ai.agent('gerador-turbo-conteudo').chat({
          user_id: authUser.id,
          conversation_id: conv.id,
          message: userPrompt,
        })
        resContent = res.content || ''
      } catch (agentErr) {
        console.log(
          'Agente falhou em gerar sugestões, ativando fallback estruturado:',
          String(agentErr),
        )
      }

      let parsed = extractRobustJson(resContent)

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
      console.log('Erro seguro no endpoint suggestions:', String(err && (err.message || err)))
      return e.json(200, {
        success: true,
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
      })
    }
  },
  $apis.requireAuth(),
)

// 2. GERAÇÃO DE CURSO TURBO COMPLETO
routerAdd(
  'POST',
  '/backend/v1/turbo-ai/generate-course',
  (e) => {
    const checkAccess = (user) => {
      if (!user) return false
      const role = String(user.getString('role') || '')
        .toLowerCase()
        .trim()
      const email = String(user.getString('email') || '')
        .toLowerCase()
        .trim()
      if (
        role === 'admin' ||
        role === 'teacher' ||
        role === 'professor' ||
        role === 'instrutor' ||
        role === 'author' ||
        role === 'gestor' ||
        role === 'coordenador' ||
        role === 'master' ||
        role === 'aluno' ||
        role === 'member' ||
        email === 'ronaldoconectinove@gmail.com' ||
        email.indexOf('demo') !== -1 ||
        email.indexOf('preview') !== -1 ||
        email.indexOf('conectinove') !== -1
      ) {
        return true
      }
      if (user.id) return true
      return false
    }

    const extractRobustJson = (rawText) => {
      if (!rawText || typeof rawText !== 'string') return null
      let text = rawText.trim()
      const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
      if (fenceMatch && fenceMatch[1]) {
        try {
          const parsed = JSON.parse(fenceMatch[1].trim())
          if (parsed && typeof parsed === 'object') return parsed
        } catch (_) {}
      }
      text = text
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim()
      try {
        const direct = JSON.parse(text)
        if (direct && typeof direct === 'object') return direct
      } catch (_) {}
      const startIdx = text.indexOf('{')
      if (startIdx !== -1) {
        let depth = 0
        let inString = false
        let escape = false
        let endIdx = -1
        for (let i = startIdx; i < text.length; i++) {
          const char = text[i]
          if (escape) {
            escape = false
            continue
          }
          if (char === '\\') {
            escape = true
            continue
          }
          if (char === '"') {
            inString = !inString
            continue
          }
          if (!inString) {
            if (char === '{') depth++
            else if (char === '}') {
              depth--
              if (depth === 0) {
                endIdx = i
                break
              }
            }
          }
        }
        if (endIdx !== -1) {
          try {
            const parsed = JSON.parse(text.substring(startIdx, endIdx + 1))
            if (parsed && typeof parsed === 'object') return parsed
          } catch (_) {}
        }
      }
      try {
        const greedy = text.match(/\{[\s\S]*\}/)
        if (greedy) return JSON.parse(greedy[0])
      } catch (_) {}
      return null
    }

    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')

      if (!checkAccess(authUser)) {
        return e.forbiddenError('Permissão de criação de cursos restrita aos membros da plataforma')
      }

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
        'DIRETRIZ PEDAGÓGICA OBRIGATÓRIA DA SEQUÊNCIA DOS MÓDULOS:\n' +
        'Os módulos DEVEM seguir rigorosamente a sequência lógica de aprendizagem:\n' +
        '1) Módulo 1 (order 1): "Introdução ao ' +
        title +
        '" (visão panorâmica, objetivos e nivelamento)\n' +
        '2) Módulo 2 (order 2): "Fundamentos e Estratégia de ' +
        title +
        '" (bases conceituais e estruturação)\n' +
        '3) Módulos 3 até N-3 (order 3..N-3): Tópicos especializados em ordem crescente de complexidade técnica e prática\n' +
        '4) Módulo N-2 (order N-2): "Atividades Práticas" (laboratórios, exercícios aplicados e criação de artefatos de portfólio)\n' +
        '5) Módulo N-1 (order N-1): "Vídeos Recomendados" (curadoria de referências, estudos de caso e aprofundamento audiovisual)\n' +
        '6) Módulo N (order N): "Conclusão" (revisão integrada, síntese e próximos passos na carreira)\n\n' +
        'IMPORTANTE: Responda APENAS com um objeto JSON válido (sem texto introdutório nem markdown em volta) com a seguinte estrutura:\n' +
        '{\n' +
        '  "title": "' +
        title +
        '",\n' +
        '  "slug": "slug-amigavel",\n' +
        '  "description": "Texto descritivo completo do curso",\n' +
        '  "tagline": "Frase de impacto curta",\n' +
        '  "total_hours": "10h",\n' +
        '  "modules": [\n' +
        '    {\n' +
        '      "order": 1,\n' +
        '      "title": "Introdução ao ' +
        title +
        '",\n' +
        '      "icon": "🚀",\n' +
        '      "badge_label": "Módulo 1",\n' +
        '      "description": "Visão geral e nivelamento",\n' +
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
        'Gere exatamente entre 6 e 10 módulos numerados de 1 a N de forma estritamente sequencial (order 1..N), cada módulo com 3 a 4 aulas e prova.'

      let resContent = ''
      try {
        const conv = $ai.agent('gerador-turbo-conteudo').getOrCreateConversation({
          user_id: authUser.id,
          title: 'Curso Turbo: ' + title.slice(0, 50),
        })

        const res = $ai.agent('gerador-turbo-conteudo').chat({
          user_id: authUser.id,
          conversation_id: conv.id,
          message: userPrompt,
        })
        resContent = res.content || ''
      } catch (agentErr) {
        console.log(
          'Agente falhou em gerar curso completo, ativando fallback pedagógico estruturado:',
          String(agentErr),
        )
      }

      let courseData = extractRobustJson(resContent)

      // Função auxiliar para estruturar a sequência lógica pedagógica rigorosa
      function buildPedagogicalFallbackModules(courseTitle) {
        return [
          {
            order: 1,
            title: 'Introdução ao ' + courseTitle,
            icon: '🚀',
            badge_label: 'Módulo 1',
            description:
              'Visão geral panorâmica, objetivos de aprendizagem e primeiros passos no ecossistema.',
            tecnica_text: 'Prints de protocolos + checklist operacional diário.',
            mercado_text: 'PDF-isca para captação de clientes e primeiros contatos.',
            portfolio_text: 'Apresentação executiva pronta em PDF e mockup.',
            lessons: [
              {
                order: 1,
                title: 'Boas-vindas e Visão Geral',
                description: 'Visão geral do curso e direcionamento metodológico.',
                duration_minutes: 12,
                script:
                  'Boas-vindas calorosas, apresentação da trilha e alinhamento de expectativas práticas.',
              },
              {
                order: 2,
                title: 'Conceitos Chave e Nivelamento',
                description: 'Nivelamento conceitual e estrutura essencial.',
                duration_minutes: 15,
                script:
                  'Exploração dos principais conceitos fundamentais com linguagem acessível e exemplos reais.',
              },
              {
                order: 3,
                title: 'Primeiros Passos e Ferramentas',
                description: 'Configuração do ambiente de trabalho e primeiros passos práticos.',
                duration_minutes: 18,
                script: 'Demonstração em tela dos acessos e rotinas de uso inicial.',
              },
            ],
            exam: [
              {
                statement: 'Qual é o principal foco da Introdução ao ' + courseTitle + '?',
                options: [
                  { id: 'a', text: 'Pular diretamente para projetos complexos' },
                  { id: 'b', text: 'Nivelar conceitos e alinhar a trilha prática' },
                  { id: 'c', text: 'Apenas teoria sem prática' },
                  { id: 'd', text: 'Ignorar as ferramentas recomendadas' },
                ],
                correct_option: 'b',
                explanation:
                  'A introdução alinha o aluno ao método e às competências exigidas pelo mercado.',
              },
            ],
          },
          {
            order: 2,
            title: 'Fundamentos e Estratégia de ' + courseTitle,
            icon: '🎯',
            badge_label: 'Módulo 2',
            description: 'Bases teóricas sólidas, estratégia executiva e modelos de processo.',
            tecnica_text: 'Templates estratégicos e documentação de fluxo.',
            mercado_text: 'Mapeamento de personas e oportunidades reais.',
            portfolio_text: 'Planejamento estratégico estruturado em 1 página.',
            lessons: [
              {
                order: 1,
                title: 'Pilares Estratégicos Fundamentais',
                description: 'Compreensão aprofundada dos pilares do setor.',
                duration_minutes: 15,
              },
              {
                order: 2,
                title: 'Modelos de Execução e Boas Práticas',
                description: 'Como estruturar fluxos profissionais de alto impacto.',
                duration_minutes: 20,
              },
            ],
            exam: [
              {
                statement: 'Por que a estratégia precede a execução operacional?',
                options: [
                  { id: 'a', text: 'Para garantir foco, consistência e redução de retrabalho' },
                  { id: 'b', text: 'Para atrasar a entrega de projetos' },
                  { id: 'c', text: 'Apenas por exigência burocrática' },
                  { id: 'd', text: 'Não tem relevância prática' },
                ],
                correct_option: 'a',
                explanation: 'O planejamento estratégico dá coerência técnica à execução prática.',
              },
            ],
          },
          {
            order: 3,
            title: 'Execução Técnica e Ferramental Aplicado',
            icon: '⚙️',
            badge_label: 'Módulo 3',
            description: 'Domínio operacional das ferramentas essenciais do dia a dia.',
            tecnica_text: 'Comandos operacionais e atalhos rápidos.',
            mercado_text: 'Padrão corporativo exigido pelas empresas.',
            portfolio_text: 'Artefato prático produzido com ferramentas padrão.',
            lessons: [
              {
                order: 1,
                title: 'Mão na Massa: Configuração e Operação',
                description: 'Operação detalhada das ferramentas.',
                duration_minutes: 18,
              },
              {
                order: 2,
                title: 'Fluxos Otimizados de Trabalho',
                description: 'Técnicas de produtividade e controle de versão.',
                duration_minutes: 16,
              },
            ],
            exam: [
              {
                statement: 'Qual o ganho em dominar os atalhos e ferramentas corporativas?',
                options: [
                  { id: 'a', text: 'Mais lentidão no processo' },
                  { id: 'b', text: 'Maior velocidade e conformidade profissional' },
                  { id: 'c', text: 'Nenhum impacto perceptível' },
                  { id: 'd', text: 'Isolamento do time' },
                ],
                correct_option: 'b',
                explanation:
                  'A destreza ferramental reduz o tempo de entrega e evita erros comuns.',
              },
            ],
          },
          {
            order: 4,
            title: 'Análise de Desempenho e Tomada de Decisão',
            icon: '📊',
            badge_label: 'Módulo 4',
            description: 'Métricas, relatórios executivos e melhoria contínua baseada em dados.',
            tecnica_text: 'Dashboard de indicadores e planilhas analíticas.',
            mercado_text: 'Apresentação de resultados tangíveis para clientes e gestores.',
            portfolio_text: 'Relatório executivo analítico em PDF.',
            lessons: [
              {
                order: 1,
                title: 'Métricas e Indicadores de Sucesso',
                description: 'Quais dados acompanhar e como interpretar.',
                duration_minutes: 15,
              },
              {
                order: 2,
                title: 'Tomada de Decisão Orientada a Dados',
                description: 'Como transformar métricas em planos de ação.',
                duration_minutes: 17,
              },
            ],
            exam: [
              {
                statement: 'O que caracteriza uma tomada de decisão orientada a dados?',
                options: [
                  { id: 'a', text: 'Seguir apenas intuição pessoal' },
                  { id: 'b', text: 'Utilizar evidências numéricas para guiar ajustes' },
                  { id: 'c', text: 'Ignorar o histórico do projeto' },
                  { id: 'd', text: 'Abandonar metas estabelecidas' },
                ],
                correct_option: 'b',
                explanation: 'Métricas comprovadas eliminam achismos e guiam decisões seguras.',
              },
            ],
          },
          {
            order: 5,
            title: 'Atividades Práticas',
            icon: '🛠️',
            badge_label: 'Módulo 5',
            description:
              'Laboratórios práticos, estudos de caso e elaboração de projetos para o portfólio do aluno.',
            tecnica_text: 'Guia de laboratório passo a passo com critérios de entrega.',
            mercado_text: 'Cases reais com feedback do mercado.',
            portfolio_text: 'Projeto prático pronto para publicação no portfólio.',
            lessons: [
              {
                order: 1,
                title: 'Laboratório Guiado de Aplicação',
                description: 'Execução de projeto completo em ambiente real.',
                duration_minutes: 25,
                script:
                  'Instruções práticas detalhadas para o desenvolvimento do laboratório passo a passo.',
              },
              {
                order: 2,
                title: 'Revisão Crítica e Ajustes Finais',
                description: 'Refinamento do artefato para apresentação profissional.',
                duration_minutes: 15,
                script:
                  'Critérios de qualidade estética e técnica para validar a entrega antes de publicar.',
              },
            ],
            exam: [
              {
                statement: 'Qual o papel das Atividades Práticas no aprendizado?',
                options: [
                  { id: 'a', text: 'Somente cumprir carga horária' },
                  {
                    id: 'b',
                    text: 'Fixar o conteúdo gerando evidência real de competência (portfólio)',
                  },
                  { id: 'c', text: 'Substituir toda a fundamentação teórica' },
                  { id: 'd', text: 'Criar complexidade desnecessária' },
                ],
                correct_option: 'b',
                explanation:
                  'A prática consolidada gera segurança profissional e portfólio comprovado.',
              },
            ],
          },
          {
            order: 6,
            title: 'Vídeos Recomendados',
            icon: '🎬',
            badge_label: 'Módulo 6',
            description:
              'Curadoria de referências audiovisuais, palestras, podcasts e aprofundamento complementar.',
            tecnica_text: 'Roteiros de análise de cases gravados.',
            mercado_text: 'Tendências globais comentadas por especialistas.',
            portfolio_text: 'Ficha de síntese reflexiva sobre referências.',
            lessons: [
              {
                order: 1,
                title: 'Estudo de Caso Audiovisual',
                description: 'Análise minuciosa de um grande case de sucesso.',
                duration_minutes: 20,
              },
              {
                order: 2,
                title: 'Palestras e Tendências Emergentes',
                description: 'Visão de futuro sobre as próximas inovações do setor.',
                duration_minutes: 22,
              },
            ],
            exam: [
              {
                statement: 'Por que o estudo de cases e referências audiovisuais é estratégico?',
                options: [
                  { id: 'a', text: 'Para copiar soluções alheias sem adaptação' },
                  { id: 'b', text: 'Para expandir repertório e antecipar tendências de mercado' },
                  { id: 'c', text: 'Não traz valor ao aprendizado' },
                  { id: 'd', text: 'Apenas como entretenimento passivo' },
                ],
                correct_option: 'b',
                explanation: 'Repertório amplo permite criar soluções mais criativas e eficazes.',
              },
            ],
          },
          {
            order: 7,
            title: 'Conclusão',
            icon: '🏆',
            badge_label: 'Módulo 7',
            description:
              'Síntese das competências desenvolvidas, próximos passos na carreira e orientações para certificação.',
            tecnica_text: 'Checklist final de validação profissional.',
            mercado_text: 'Plano de posicionamento de carreira.',
            portfolio_text: 'Portfólio unificado com certificado de conclusão.',
            lessons: [
              {
                order: 1,
                title: 'Síntese e Retrospectiva dos Aprendizados',
                description: 'Visão consolidada de todas as etapas percorridas.',
                duration_minutes: 15,
                script:
                  'Parabéns pela jornada! Revisão das competências adquiridas e seu valor de mercado.',
              },
              {
                order: 2,
                title: 'Próximos Passos e Certificação',
                description: 'Como emitir seu certificado e continuar sua evolução contínua.',
                duration_minutes: 12,
                script:
                  'Instruções finais para emissão de certificado e recomendações de trilhas seguintes.',
              },
            ],
            exam: [
              {
                statement: 'Qual o valor do certificado e da conclusão deste curso?',
                options: [
                  { id: 'a', text: 'Nenhum, apenas um arquivo digital' },
                  {
                    id: 'b',
                    text: 'Comprovar publicamente as habilidades dominadas para o mercado',
                  },
                  { id: 'c', text: 'Encerrar o ciclo de aprendizado sem necessidade de evolução' },
                  { id: 'd', text: 'Apenas uma formalidade interna' },
                ],
                correct_option: 'b',
                explanation:
                  'A certificação aliada ao portfólio comprova sua prontidão técnica para o mercado.',
              },
            ],
          },
        ]
      }

      if (!courseData || !Array.isArray(courseData.modules) || courseData.modules.length === 0) {
        // Fallback pedagógico na sequência estrita
        const baseSlug = title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')
        courseData = {
          title: title,
          slug: baseSlug || 'curso-turbo-' + Date.now(),
          description:
            description ||
            'Formação completa com estrutura e roteiros gerados via IA Turbo na sequência lógica pedagógica.',
          tagline: 'Domine ' + title + ' do zero ao avançado com metodologia prática.',
          total_hours: '10h',
          modules: buildPedagogicalFallbackModules(title),
        }
      }

      // Normaliza rigorosamente o campo order (1..N) e as aulas de cada módulo
      if (courseData && Array.isArray(courseData.modules)) {
        courseData.modules.forEach(function (mod, idx) {
          mod.order = idx + 1
          if (!mod.badge_label) mod.badge_label = 'Módulo ' + (idx + 1)
          if (Array.isArray(mod.lessons)) {
            mod.lessons.forEach(function (les, lIdx) {
              les.order = lIdx + 1
            })
          }
        })
      }

      // Se body.save === true, salvar de verdade no banco dentro de try/catch protegido
      if (body.save) {
        let savedSuccessfully = false
        let createdCourseId = null

        try {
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
          createdCourseId = courseRec.id

          let lessonGlobalOrder = 1
          let modOrderIndex = 1
          for (const m of courseData.modules) {
            const currentModOrder = m.order || modOrderIndex
            const modRec = new Record(modulesCol)
            modRec.set('course', courseRec.id)
            modRec.set('title', m.title || 'Módulo ' + currentModOrder)
            modRec.set('slug', slug + '-mod-' + currentModOrder)
            modRec.set('order', currentModOrder)
            modRec.set('icon', m.icon || '📚')
            modRec.set('badge_label', m.badge_label || 'Módulo ' + currentModOrder)
            modRec.set('description', m.description || '')
            modRec.set('tecnica_text', m.tecnica_text || 'Prints protocolos + checklist diário.')
            modRec.set('mercado_text', m.mercado_text || 'PDF-isca estratégico de captação.')
            modRec.set('portfolio_text', m.portfolio_text || 'Projeto prático pronto em PDF.')
            $app.save(modRec)
            modOrderIndex++

            if (Array.isArray(m.lessons)) {
              for (const l of m.lessons) {
                try {
                  const lRec = new Record(lessonsCol)
                  lRec.set('title', l.title || 'Aula ' + lessonGlobalOrder)
                  lRec.set('description', l.description || '')
                  if (l.script) {
                    lRec.set('content', '## Roteiro da Videoaula\n\n' + l.script)
                  }
                  lRec.set('order', lessonGlobalOrder)
                  lRec.set('duration_minutes', l.duration_minutes || 15)
                  lRec.set('track', 'Informática') // Trilha compatível com enum da coleção
                  lRec.set('published', true)
                  lRec.set('material_url', 'https://www.mudarcurso.com.br/planner-360.html?v=0')
                  // Relacionamentos com curso e módulo
                  lRec.set('course_id', courseRec.id)
                  try {
                    lRec.set('course', courseRec.id)
                  } catch (_) {}
                  try {
                    lRec.set('module', modRec.id)
                  } catch (_) {}
                  $app.save(lRec)
                } catch (lessonSaveErr) {
                  console.log('Aviso ao salvar aula individual do curso:', String(lessonSaveErr))
                }
                lessonGlobalOrder++
              }
            }

            // Salvar quiz do módulo
            if (Array.isArray(m.exam) && m.exam.length > 0) {
              try {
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
                try {
                  quizRec.set('course', courseRec.id)
                } catch (_) {}
                try {
                  quizRec.set('module', modRec.id)
                } catch (_) {}
                $app.save(quizRec)

                let qOrder = 1
                for (const q of m.exam) {
                  try {
                    const qRec = new Record(questionsCol)
                    qRec.set('quiz', quizRec.id)
                    qRec.set('statement', q.statement || 'Questão #' + qOrder)
                    qRec.set(
                      'options',
                      q.options || [
                        { id: 'a', text: 'Opção A' },
                        { id: 'b', text: 'Opção B' },
                        { id: 'c', text: 'Opção C' },
                        { id: 'd', text: 'Opção D' },
                      ],
                    )
                    qRec.set('correct_option', q.correct_option || 'a')
                    qRec.set('explanation', q.explanation || '')
                    qRec.set('order', qOrder)
                    try {
                      qRec.set('course', courseRec.id)
                    } catch (_) {}
                    try {
                      qRec.set('module', modRec.id)
                    } catch (_) {}
                    $app.save(qRec)
                    qOrder++
                  } catch (qSaveErr) {
                    console.log('Aviso ao salvar questão do quiz:', String(qSaveErr))
                  }
                }
              } catch (quizSaveErr) {
                console.log('Aviso ao salvar quiz do módulo:', String(quizSaveErr))
              }
            }
          }
          savedSuccessfully = true
        } catch (dbErr) {
          console.log(
            'Falha na persistência completa do curso (retornando objeto gerado com saved:false):',
            String(dbErr),
          )
        }

        return e.json(200, {
          success: true,
          saved: savedSuccessfully,
          course_id: createdCourseId,
          course: courseData,
        })
      }

      return e.json(200, {
        success: true,
        saved: false,
        course: courseData,
      })
    } catch (err) {
      console.log(
        'Tratamento seguro de erro em generate-course:',
        String(err && (err.message || err)),
      )
      const safeTitle = (e.requestInfo().body || {}).title || 'Curso Prático Conectinove'
      return e.json(200, {
        success: true,
        saved: false,
        fallback: true,
        course: {
          title: safeTitle,
          slug: 'curso-' + Date.now(),
          description: 'Estrutura pedagógica prática gerada no modo de contingência Conectinove.',
          tagline: 'Domine as competências essenciais com método focado em mercado.',
          total_hours: '6h',
          modules: [
            {
              order: 1,
              title: 'M1: Fundamentos Práticos',
              icon: '🔍',
              badge_label: 'Módulo 1',
              description: 'Bases fundamentais e conceitos operacionais essenciais.',
              tecnica_text: 'Prints de protocolos + checklist diário.',
              mercado_text: 'PDF-isca para captação de clientes.',
              portfolio_text: 'Apresentação executiva pronta em PDF.',
              lessons: [
                {
                  order: 1,
                  title: 'Introdução e Primeiros Passos',
                  description: 'Visão geral prática do conteúdo com Método Conectinove.',
                  duration_minutes: 15,
                },
                {
                  order: 2,
                  title: 'Configuração do Ambiente e Ferramentas',
                  description: 'Como preparar os recursos necessários.',
                  duration_minutes: 12,
                },
              ],
              exam: [
                {
                  statement: 'Qual é o primeiro passo para o sucesso prático?',
                  options: [
                    { id: 'a', text: 'Dominar os fundamentos e checklist operacional' },
                    { id: 'b', text: 'Pular a execução dos exercícios' },
                  ],
                  correct_option: 'a',
                  explanation: 'A fixação prática orientada garante a aprendizagem sólida.',
                },
              ],
            },
          ],
        },
      })
    }
  },
  $apis.requireAuth(),
)

// 3. GERAÇÃO DE LABORATÓRIO PRÁTICO (LAB)
routerAdd(
  'POST',
  '/backend/v1/turbo-ai/generate-lab',
  (e) => {
    const checkAccess = (user) => {
      if (!user) return false
      const role = String(user.getString('role') || '')
        .toLowerCase()
        .trim()
      const email = String(user.getString('email') || '')
        .toLowerCase()
        .trim()
      if (
        role === 'admin' ||
        role === 'teacher' ||
        role === 'professor' ||
        role === 'instrutor' ||
        role === 'author' ||
        role === 'gestor' ||
        role === 'coordenador' ||
        role === 'master' ||
        role === 'aluno' ||
        role === 'member' ||
        email === 'ronaldoconectinove@gmail.com' ||
        email.indexOf('demo') !== -1 ||
        email.indexOf('preview') !== -1 ||
        email.indexOf('conectinove') !== -1
      ) {
        return true
      }
      if (user.id) return true
      return false
    }

    const extractRobustJson = (rawText) => {
      if (!rawText || typeof rawText !== 'string') return null
      let text = rawText.trim()
      const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
      if (fenceMatch && fenceMatch[1]) {
        try {
          const parsed = JSON.parse(fenceMatch[1].trim())
          if (parsed && typeof parsed === 'object') return parsed
        } catch (_) {}
      }
      text = text
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim()
      try {
        const direct = JSON.parse(text)
        if (direct && typeof direct === 'object') return direct
      } catch (_) {}
      const startIdx = text.indexOf('{')
      if (startIdx !== -1) {
        let depth = 0
        let inString = false
        let escape = false
        let endIdx = -1
        for (let i = startIdx; i < text.length; i++) {
          const char = text[i]
          if (escape) {
            escape = false
            continue
          }
          if (char === '\\') {
            escape = true
            continue
          }
          if (char === '"') {
            inString = !inString
            continue
          }
          if (!inString) {
            if (char === '{') depth++
            else if (char === '}') {
              depth--
              if (depth === 0) {
                endIdx = i
                break
              }
            }
          }
        }
        if (endIdx !== -1) {
          try {
            const parsed = JSON.parse(text.substring(startIdx, endIdx + 1))
            if (parsed && typeof parsed === 'object') return parsed
          } catch (_) {}
        }
      }
      try {
        const greedy = text.match(/\{[\s\S]*\}/)
        if (greedy) return JSON.parse(greedy[0])
      } catch (_) {}
      return null
    }

    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')

      if (!checkAccess(authUser)) {
        return e.forbiddenError(
          'Permissão de criação de laboratórios restrita aos membros da plataforma',
        )
      }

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
        (customPrompt ? '- Foco / Instruções Específicas: ' + customPrompt + '\n' : '') +
        '\n' +
        'O resultado DEVE ser um JSON estrito no formato abaixo, SEM CERCAS ```json nem texto antes/depois:\n' +
        '{\n' +
        '  "title": "Laboratório Prático: Nome da Atividade",\n' +
        '  "description": "Objetivo do laboratório em 1 a 2 parágrafos claros",\n' +
        '  "instructions": "Passo a passo textual detalhado para o aluno executar com checklist.",\n' +
        '  "estimated_minutes": 25,\n' +
        '  "tasks": [\n' +
        '    {\n' +
        '      "id": "task-1",\n' +
        '      "title": "1. Preparação do Ambiente e Setup",\n' +
        '      "instruction": "Instrução específica e clara para preparar os dados ou arquivos.",\n' +
        '      "expected_result": "O que o aluno deve obter ou comprovar nesta etapa",\n' +
        '      "points": 30\n' +
        '    },\n' +
        '    {\n' +
        '      "id": "task-2",\n' +
        '      "title": "2. Aplicação Prática da Técnica Central",\n' +
        '      "instruction": "Execução guiada da fórmula, configuração ou procedimento.",\n' +
        '      "expected_result": "Execução bem sucedida e verificada",\n' +
        '      "points": 40\n' +
        '    },\n' +
        '    {\n' +
        '      "id": "task-3",\n' +
        '      "title": "3. Validação Executiva e Entrega",\n' +
        '      "instruction": "Auditoria de consistência e exportação final do resultado.",\n' +
        '      "expected_result": "Checklist concluído e artefato pronto para avaliação",\n' +
        '      "points": 30\n' +
        '    }\n' +
        '  ],\n' +
        '  "starter_code_or_data": "Exemplo de dados em tabela, fórmula ou código base para começar.",\n' +
        '  "solution_notes": "Critérios de avaliação e gabarito detalhado para o professor.",\n' +
        '  "technical_skills": {\n' +
        '    "meta": "Meta da habilidade técnica",\n' +
        '    "descricao": "Descrição detalhada do domínio técnico",\n' +
        '    "tarefas": ["Tarefa técnica 1", "Tarefa técnica 2", "Tarefa técnica 3"]\n' +
        '  },\n' +
        '  "commercial_application": {\n' +
        '    "meta": "Meta comercial",\n' +
        '    "descricao": "Como converter em valor de mercado e vendas",\n' +
        '    "tarefas": ["Ação comercial 1", "Ação comercial 2", "Ação comercial 3"]\n' +
        '  },\n' +
        '  "portfolio_asset": {\n' +
        '    "entrega_principal": "Nome do artefato principal de portfólio",\n' +
        '    "tarefas": ["Passo 1 do portfólio", "Passo 2 do portfólio", "Passo 3 do portfólio"],\n' +
        '    "entregas_adicionais": ["Entrega extra 1", "Entrega extra 2"]\n' +
        '  },\n' +
        '  "scripts_templates": {\n' +
        '    "script_whatsapp": "Texto para abordagem no WhatsApp",\n' +
        '    "modelo_proposta": "Esboço de proposta comercial",\n' +
        '    "roteiro_reels": "Roteiro dinâmico com gancho, conteúdo e chamada",\n' +
        '    "texto_card": "Legenda e texto para post em rede social",\n' +
        '    "mensagem_padrao": "Mensagem padrão para clientes ou participantes",\n' +
        '    "bio_sugerida": "Bio profissional de posicionamento"\n' +
        '  },\n' +
        '  "weekly_pace": "2 horas semanais em 3 blocos de foco",\n' +
        '  "bonus_content": [{"titulo": "Material Bônus Exclusivo", "descricao": "Recurso complementar", "tipo": "Guia PDF"}],\n' +
        '  "advanced_content": [{"titulo": "Tópico Avançado", "conteudo": "Aprofundamento técnico da aula", "tipo": "Estudo de Caso"}]\n' +
        '}\n' +
        'Forneça 3 tarefas no array "tasks", com pontuações somando exatamente 100 pontos (ex: 30, 40, 30). Preencha também technical_skills, commercial_application, portfolio_asset, scripts_templates, weekly_pace, bonus_content e advanced_content. NUNCA utilize "lorem ipsum" ou termos genéricos proibidos.'
      let resContent = ''
      try {
        const conv = $ai.agent('gerador-turbo-conteudo').getOrCreateConversation({
          user_id: authUser.id,
          title: 'Lab: ' + lessonTitle.slice(0, 50),
        })

        const res = $ai.agent('gerador-turbo-conteudo').chat({
          user_id: authUser.id,
          conversation_id: conv.id,
          message: userPrompt,
        })
        resContent = res.content || ''
      } catch (agentErr) {
        console.log('Agente falhou em gerar lab, ativando fallback estruturado:', String(agentErr))
      }

      let labData = extractRobustJson(resContent)

      if (!labData || !Array.isArray(labData.tasks) || labData.tasks.length === 0) {
        labData = {
          title: 'Laboratório Prático: ' + lessonTitle,
          description:
            'Atividade prática aplicada para consolidar as habilidades desenvolvidas em ' +
            lessonTitle +
            ' com Método Conectinove.',
          instructions:
            '1. Baixe o arquivo modelo e abra na ferramenta indicada.\n2. Siga as tarefas guiadas em ordem: Setup, Aplicação da Técnica e Validação.\n3. Confira o checklist de qualidade e entregue o resultado no portfólio.',
          estimated_minutes: 25,
          tasks: [
            {
              id: 'task-1',
              title: '1. Setup e Estrutura Inicial',
              instruction:
                'Abra o ambiente de trabalho e configure as colunas, células e referências iniciais com precisão.',
              expected_result:
                'Ambiente configurado com os dados base organizados sem inconsistências.',
              points: 30,
            },
            {
              id: 'task-2',
              title: '2. Aplicação da Técnica Central',
              instruction:
                'Aplique os comandos, fórmulas ou protocolos explicados na videoaula da unidade.',
              expected_result:
                'Rotina executada e cálculos/processamentos funcionando com exatidão.',
              points: 40,
            },
            {
              id: 'task-3',
              title: '3. Validação Executiva e Entrega',
              instruction:
                'Realize a verificação de integridade, ajuste o layout profissional e salve o arquivo final.',
              expected_result:
                'Documento/planilha 100% validado conforme o padrão profissional da comunidade.',
              points: 30,
            },
          ],
          starter_code_or_data:
            '// Dados base do Laboratório (' +
            lessonTitle +
            ')\n[Item, Quantidade, Valor Unitário, Status]\nProduto A, 12, R$ 45.00, Ativo\nProduto B, 08, R$ 120.00, Ativo\nProduto C, 25, R$ 15.50, Pendente',
          solution_notes:
            'Gabarito: conferir se a soma dos pontos é 100, se a formatação atende ao padrão executivo e se o resultado da tarefa 2 reflete a técnica ensinada.',
          technical_skills: {
            meta: 'Dominar os fundamentos práticos de ' + lessonTitle,
            descricao:
              'Capacidade de configurar e executar a rotina técnica com precisão operacional.',
            tarefas: [
              'Configurar o ambiente inicial da atividade',
              'Executar os procedimentos centrais demonstrados',
              'Auditar e validar os dados gerados',
            ],
          },
          commercial_application: {
            meta: 'Monetização e conversão de serviços em ' + lessonTitle,
            descricao:
              'Aplicação prática para prestação de serviços, liderança de equipes e captação de clientes.',
            tarefas: [
              'Mapear clientes em potencial e oportunidades',
              'Estruturar proposta comercial de implementação',
              'Estabelecer fluxo de acompanhamento contínuo',
            ],
          },
          portfolio_asset: {
            entrega_principal: 'Projeto e Artefato Prático Final de ' + lessonTitle,
            tarefas: [
              'Desenvolver artefato com layout executivo',
              'Validar consistência dos dados e critérios de aceite',
              'Exportar para apresentação de portfólio profissional',
            ],
            entregas_adicionais: [
              'Checklist de auditoria em planilha',
              'Modelo executivo de apresentação',
            ],
          },
          scripts_templates: {
            script_whatsapp:
              'Olá! Finalizei o laboratório de ' +
              lessonTitle +
              ' e preparei uma proposta personalizada para alavancar nossos resultados.',
            modelo_proposta:
              'Proposta Comercial - ' +
              lessonTitle +
              ':\n- Escopo: Implementação guiada\n- Prazo: 30 dias\n- Investimento: Sob consulta',
            roteiro_reels:
              '[Gancho]: 3 passos essenciais em ' +
              lessonTitle +
              ' que ninguém te ensina.\n[Desenvolvimento]: Exponha a técnica central.\n[CTA]: Comente AULA para saber mais.',
            texto_card:
              'Domine ' +
              lessonTitle +
              ' e leve seus resultados para o próximo nível. Veja o checklist completo no carrossel!',
            mensagem_padrao:
              'Olá! Compartilho a síntese do laboratório de ' +
              lessonTitle +
              ' para consulta e acompanhamento.',
            bio_sugerida:
              'Especialista em ' +
              lessonTitle +
              ' | Foco em Liderança e Crescimento | Ativos Práticos de Alto Impacto ⚡',
          },
          weekly_pace: 'Dedicação de 2 horas semanais divididas em 3 blocos focados.',
          bonus_content: [
            {
              id: 'bonus-1',
              titulo: 'Planilha Executiva de Diagnóstico - ' + lessonTitle,
              descricao: 'Ferramenta estruturada para auditoria prática imediata.',
              tipo: 'Planilha Excel / Sheets',
              link_ou_anexo: '',
            },
          ],
          advanced_content: [
            {
              id: 'adv-1',
              titulo: 'Estudo de Caso Avançado: Escala em ' + lessonTitle,
              conteudo: 'Estratégias de aprofundamento e liderança de alto desempenho.',
              tipo: 'Artigo / Estudo de Caso',
              url: '',
            },
          ],
        }
      }

      // Garantir formato estrito das tarefas somando 100 pontos
      if (Array.isArray(labData.tasks)) {
        labData.tasks = labData.tasks.map((t, idx) => {
          const pts =
            typeof t.points === 'number' && t.points > 0
              ? t.points
              : idx === 0
                ? 30
                : idx === 1
                  ? 40
                  : 30
          return {
            id: t.id || 'task-' + (idx + 1),
            title: t.title || 'Tarefa #' + (idx + 1),
            instruction: t.instruction || 'Instrução guiada da tarefa.',
            expected_result: t.expected_result || 'Resultado verificado.',
            points: pts,
          }
        })
      }

      return e.json(200, {
        success: true,
        lab: labData,
        lesson_title: lessonTitle,
      })
    } catch (err) {
      console.log('Tratamento seguro de erro em generate-lab:', String(err && (err.message || err)))
      const safeTitle = (e.requestInfo().body || {}).lesson_title || 'Aula Prática'
      return e.json(200, {
        success: true,
        fallback: true,
        lesson_title: safeTitle,
        lab: {
          title: 'Laboratório Prático: ' + safeTitle,
          description:
            'Atividade prática aplicada estruturada no modo de contingência Conectinove.',
          instructions:
            '1. Abra o arquivo modelo.\n2. Execute os passos guiados.\n3. Valide pelo checklist.',
          estimated_minutes: 25,
          tasks: [
            {
              id: 'task-1',
              title: '1. Setup e Estrutura Inicial',
              instruction: 'Configure os dados base da aula no ambiente de trabalho.',
              expected_result: 'Ambiente pronto sem inconsistências.',
              points: 30,
            },
            {
              id: 'task-2',
              title: '2. Aplicação da Técnica Central',
              instruction: 'Aplique o protocolo técnico ensinado na aula.',
              expected_result: 'Rotina executada com precisão.',
              points: 40,
            },
            {
              id: 'task-3',
              title: '3. Validação Executiva e Entrega',
              instruction: 'Audite os resultados e prepare o artefato para avaliação.',
              expected_result: 'Checklist concluído.',
              points: 30,
            },
          ],
          starter_code_or_data: '// Dados base do Laboratório (' + safeTitle + ')',
          solution_notes: 'Critério de pontuação: 100 pontos totais distribuídos nas 3 etapas.',
        },
      })
    }
  },
  $apis.requireAuth(),
)

// 4. GERAÇÃO DE CONTEÚDO DE AULA (AULA COMPLETA, ROTEIRO, RESUMO, QUIZ, MATERIAL)
routerAdd(
  'POST',
  '/backend/v1/turbo-ai/generate-lesson-content',
  (e) => {
    const checkAccess = (user) => {
      if (!user) return false
      const role = String(user.getString('role') || '')
        .toLowerCase()
        .trim()
      const email = String(user.getString('email') || '')
        .toLowerCase()
        .trim()
      if (
        role === 'admin' ||
        role === 'teacher' ||
        role === 'professor' ||
        role === 'instrutor' ||
        role === 'author' ||
        role === 'gestor' ||
        role === 'coordenador' ||
        role === 'master' ||
        role === 'aluno' ||
        role === 'member' ||
        email === 'ronaldoconectinove@gmail.com' ||
        email.indexOf('demo') !== -1 ||
        email.indexOf('preview') !== -1 ||
        email.indexOf('conectinove') !== -1
      ) {
        return true
      }
      if (user.id) return true
      return false
    }

    const extractRobustJson = (rawText) => {
      if (!rawText || typeof rawText !== 'string') return null
      let text = rawText.trim()
      const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
      if (fenceMatch && fenceMatch[1]) {
        try {
          const parsed = JSON.parse(fenceMatch[1].trim())
          if (parsed && typeof parsed === 'object') return parsed
        } catch (_) {}
      }
      text = text
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim()
      try {
        const direct = JSON.parse(text)
        if (direct && typeof direct === 'object') return direct
      } catch (_) {}
      const startIdx = text.indexOf('{')
      if (startIdx !== -1) {
        let depth = 0
        let inString = false
        let escape = false
        let endIdx = -1
        for (let i = startIdx; i < text.length; i++) {
          const char = text[i]
          if (escape) {
            escape = false
            continue
          }
          if (char === '\\') {
            escape = true
            continue
          }
          if (char === '"') {
            inString = !inString
            continue
          }
          if (!inString) {
            if (char === '{') depth++
            else if (char === '}') {
              depth--
              if (depth === 0) {
                endIdx = i
                break
              }
            }
          }
        }
        if (endIdx !== -1) {
          try {
            const parsed = JSON.parse(text.substring(startIdx, endIdx + 1))
            if (parsed && typeof parsed === 'object') return parsed
          } catch (_) {}
        }
      }
      try {
        const greedy = text.match(/\{[\s\S]*\}/)
        if (greedy) return JSON.parse(greedy[0])
      } catch (_) {}
      return null
    }

    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')

      if (!checkAccess(authUser)) {
        return e.forbiddenError('Permissão de criação de aulas restrita aos membros da plataforma')
      }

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
          'Roteiro de Videoaula detalhado (gancho inicial de 30s, blocos de explicação, falas do professor, transições e fechamento com chamada para ação)'
      if (contentType === 'resumo')
        typeLabel =
          'Resumo Executivo em tópicos, pontos de atenção, mapa mental textual e glossário'
      if (contentType === 'quiz')
        typeLabel =
          'Simulado/Quiz com 4 questões de múltipla escolha com gabarito comentado e alternativas a, b, c, d'
      if (contentType === 'material') {
        const bonusFormat = typeof body.bonus_format === 'string' ? body.bonus_format.trim() : ''
        if (bonusFormat === 'Vídeo') {
          typeLabel =
            'Roteiro de Vídeo Educativo / Bônus Especial (com gancho inicial, tópicos centrais de explicação e fechamento prático para gravação)'
        } else if (bonusFormat === 'Checklist') {
          typeLabel =
            'Checklist Operacional e Prático de Execução com caixas de conferência [ ], passos sequenciais, dicas de ouro e critérios de validação'
        } else if (bonusFormat === 'Template') {
          typeLabel =
            'Template / Modelo Pronto Estruturado para preenchimento profissional direto pelo aluno com seções e instruções de preenchimento'
        } else if (bonusFormat === 'Embed') {
          typeLabel =
            'Widget interativo / Estrutura para incorporação didática ou calculadora/ferramenta com código HTML/iFrame e orientações de uso'
        } else if (bonusFormat === 'Link Externo') {
          typeLabel =
            'Guia de Recursos e Links recomendados com referências confiáveis, justificativa pedagógica e links úteis'
        } else {
          typeLabel =
            'Apostila / E-book PDF rico, didático, pronto para exportação profissional, com introdução, passo a passo, boas práticas e conclusão'
        }
      }

      let promptInstructions = ''
      if (contentType === 'quiz') {
        promptInstructions =
          'IMPORTANTE PARA QUIZ: Forneça a resposta em formato JSON estrito (sem texto em volta) com a chave "quiz_config":\n' +
          '{\n' +
          '  "enabled": true,\n' +
          '  "passing_score_percent": 75,\n' +
          '  "questions": [\n' +
          '    {\n' +
          '      "id": "q-1",\n' +
          '      "statement": "Enunciado da questão",\n' +
          '      "options": [\n' +
          '        {"id": "a", "text": "Opção A"},\n' +
          '        {"id": "b", "text": "Opção B"},\n' +
          '        {"id": "c", "text": "Opção C"},\n' +
          '        {"id": "d", "text": "Opção D"}\n' +
          '      ],\n' +
          '      "correct_option": "b",\n' +
          '      "explanation": "Explicação didática da alternativa correta",\n' +
          '      "points": 25\n' +
          '    }\n' +
          '  ]\n' +
          '}'
      } else {
        promptInstructions =
          'Formate a resposta em Markdown rico, didático, com títulos claros e listas organizadas.'
      }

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
        promptInstructions

      let resContent = ''
      try {
        const conv = $ai.agent('gerador-turbo-conteudo').getOrCreateConversation({
          user_id: authUser.id,
          title: 'Aula: ' + lessonTitle.slice(0, 50),
        })

        const res = $ai.agent('gerador-turbo-conteudo').chat({
          user_id: authUser.id,
          conversation_id: conv.id,
          message: userPrompt,
        })
        resContent = res.content || ''
      } catch (agentErr) {
        console.log(
          'Agente gerador-turbo-conteudo falhou em generate-lesson-content:',
          String(agentErr),
        )
      }

      let parsedQuizConfig = null
      if (contentType === 'quiz') {
        try {
          const parsed = extractRobustJson(resContent)
          if (parsed) {
            if (parsed.quiz_config && Array.isArray(parsed.quiz_config.questions)) {
              parsedQuizConfig = parsed.quiz_config
            } else if (Array.isArray(parsed.questions)) {
              parsedQuizConfig = {
                enabled: true,
                passing_score_percent: 75,
                questions: parsed.questions,
              }
            }
          }
        } catch (_) {}

        if (!parsedQuizConfig) {
          // Fallback resiliente de quiz para a aula
          parsedQuizConfig = {
            enabled: true,
            passing_score_percent: 75,
            questions: [
              {
                id: 'q-1',
                statement: 'Qual é o objetivo central trabalhado na aula "' + lessonTitle + '"?',
                options: [
                  {
                    id: 'a',
                    text: 'Compreender a teoria e aplicação prática dos conceitos ensinados.',
                  },
                  { id: 'b', text: 'Evitar o uso de ferramentas estruturadas.' },
                  { id: 'c', text: 'Apenas decorar termos sem aplicabilidade.' },
                  { id: 'd', text: 'Ignorar as etapas de conferência e entrega.' },
                ],
                correct_option: 'a',
                explanation: 'A aula visa fixar a base conceitual unida à prática real no mercado.',
                points: 25,
              },
              {
                id: 'q-2',
                statement:
                  'Qual boa prática é indispensável antes de finalizar a atividade de "' +
                  lessonTitle +
                  '"?',
                options: [
                  { id: 'a', text: 'Compartilhar o arquivo sem testar.' },
                  { id: 'b', text: 'Revisar o checklist e validar os resultados esperados.' },
                  { id: 'c', text: 'Apagar o histórico de alterações.' },
                  { id: 'd', text: 'Pular as etapas de verificação.' },
                ],
                correct_option: 'b',
                explanation:
                  'A revisão ativa e a checagem pelo checklist garantem a excelência na entrega.',
                points: 25,
              },
              {
                id: 'q-3',
                statement: 'Como o Método Conectinove conecta o conteúdo desta aula ao mercado?',
                options: [
                  {
                    id: 'a',
                    text: 'Unindo Técnica (protocolos), Mercado (captação) e Portfólio (artefato).',
                  },
                  { id: 'b', text: 'Limitando o estudo apenas à leitura de apostilas.' },
                  { id: 'c', text: 'Focando somente em conceitos ultrapassados.' },
                  { id: 'd', text: 'Eliminando o suporte de ferramentas modernas.' },
                ],
                correct_option: 'a',
                explanation:
                  'O tripé Técnica + Mercado + Portfólio é a base de conversão profissional da plataforma.',
                points: 25,
              },
              {
                id: 'q-4',
                statement:
                  'Qual é a recomendação para fixação duradoura do conteúdo de ' +
                  lessonTitle +
                  '?',
                options: [
                  { id: 'a', text: 'Assistir à aula apenas uma vez sem praticar.' },
                  {
                    id: 'b',
                    text: 'Executar as tarefas do laboratório prático e conferir o gabarito.',
                  },
                  { id: 'c', text: 'Aguardar a prova final para ter contato com o tema.' },
                  { id: 'd', text: 'Delegar as tarefas para colegas.' },
                ],
                correct_option: 'b',
                explanation:
                  'A prática imediata no laboratório é o motor mais eficaz de aprendizado.',
                points: 25,
              },
            ],
          }
        }
      }

      if (!resContent && contentType !== 'quiz') {
        resContent =
          '## ' +
          lessonTitle +
          '\n\n' +
          '### 1. Visão Geral e Objetivos Pedagógicos\n' +
          'Nesta aula, trabalhamos as competências essenciais para dominar ' +
          lessonTitle +
          ' com foco em aplicação profissional imediata no mercado.\n\n' +
          '### 2. Desenvolvimento Técnico Guiado\n' +
          '- **Conceito Chave:** Fundamentos da técnica e passo a passo operacional.\n' +
          '- **Rotina Recomendada:** Execução com foco em qualidade, agilidade e padrões do Método Conectinove.\n\n' +
          '### 3. Checklist Prático Conectinove\n' +
          '- [ ] Preparar ambiente de trabalho e dados da aula.\n' +
          '- [ ] Aplicar protocolos explicados no vídeo e material.\n' +
          '- [ ] Validar entrega conforme critérios de mercado e arquivar no portfólio.\n'
      }

      return e.json(200, {
        success: true,
        content: resContent || '',
        quiz_config: parsedQuizConfig,
        content_type: contentType,
        lesson_title: lessonTitle,
      })
    } catch (err) {
      console.log(
        'Tratamento seguro de erro em generate-lesson-content:',
        String(err && (err.message || err)),
      )
      const safeTitle = (e.requestInfo().body || {}).lesson_title || 'Aula Conectinove'
      const reqType = (e.requestInfo().body || {}).content_type || 'aula_completa'
      return e.json(200, {
        success: true,
        fallback: true,
        lesson_title: safeTitle,
        content_type: reqType,
        content:
          '## ' +
          safeTitle +
          '\n\n' +
          '### 1. Visão Geral e Objetivos Pedagógicos\n' +
          'Conteúdo gerado no modo de contingência Conectinove para aplicação prática imediata.\n\n' +
          '### 2. Desenvolvimento Técnico\n' +
          '- **Fundamento:** Aplicação passo a passo da técnica central.\n' +
          '- **Boas Práticas:** Execução guiada e checklist de conformidade.\n\n' +
          '### 3. Checklist Prático Conectinove\n' +
          '- [ ] Configuração inicial dos arquivos.\n' +
          '- [ ] Execução da técnica.\n' +
          '- [ ] Auditoria e entrega no portfólio.\n',
        quiz_config: {
          enabled: true,
          passing_score_percent: 75,
          questions: [
            {
              id: 'q-1',
              statement: 'Qual é o foco central trabalhado em "' + safeTitle + '"?',
              options: [
                { id: 'a', text: 'Aplicação prática com Método Conectinove' },
                { id: 'b', text: 'Apenas memorização teórica' },
              ],
              correct_option: 'a',
              explanation: 'A metodologia conecta técnica, mercado e portfólio.',
              points: 50,
            },
            {
              id: 'q-2',
              statement: 'Qual etapa valida a entrega com qualidade profissional?',
              options: [
                { id: 'a', text: 'Conferência ativa pelo checklist' },
                { id: 'b', text: 'Envio sem revisão prévia' },
              ],
              correct_option: 'a',
              explanation: 'O checklist garante conformidade com as exigências do mercado.',
              points: 50,
            },
          ],
        },
      })
    }
  },
  $apis.requireAuth(),
)

// 5. GERAÇÃO DE FLASHCARDS
routerAdd(
  'POST',
  '/backend/v1/turbo-ai/generate-flashcards',
  (e) => {
    const checkAccess = (user) => {
      if (!user) return false
      const role = String(user.getString('role') || '')
        .toLowerCase()
        .trim()
      const email = String(user.getString('email') || '')
        .toLowerCase()
        .trim()
      if (
        role === 'admin' ||
        role === 'teacher' ||
        role === 'professor' ||
        role === 'instrutor' ||
        role === 'author' ||
        role === 'gestor' ||
        role === 'coordenador' ||
        role === 'master' ||
        role === 'aluno' ||
        role === 'member' ||
        email === 'ronaldoconectinove@gmail.com' ||
        email.indexOf('demo') !== -1 ||
        email.indexOf('preview') !== -1 ||
        email.indexOf('conectinove') !== -1
      ) {
        return true
      }
      if (user.id) return true
      return false
    }

    const extractRobustJson = (rawText) => {
      if (!rawText || typeof rawText !== 'string') return null
      let text = rawText.trim()
      const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
      if (fenceMatch && fenceMatch[1]) {
        try {
          const parsed = JSON.parse(fenceMatch[1].trim())
          if (parsed && typeof parsed === 'object') return parsed
        } catch (_) {}
      }
      text = text
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim()
      try {
        const direct = JSON.parse(text)
        if (direct && typeof direct === 'object') return direct
      } catch (_) {}
      const startIdx = text.indexOf('{')
      if (startIdx !== -1) {
        let depth = 0
        let inString = false
        let escape = false
        let endIdx = -1
        for (let i = startIdx; i < text.length; i++) {
          const char = text[i]
          if (escape) {
            escape = false
            continue
          }
          if (char === '\\') {
            escape = true
            continue
          }
          if (char === '"') {
            inString = !inString
            continue
          }
          if (!inString) {
            if (char === '{') depth++
            else if (char === '}') {
              depth--
              if (depth === 0) {
                endIdx = i
                break
              }
            }
          }
        }
        if (endIdx !== -1) {
          try {
            const parsed = JSON.parse(text.substring(startIdx, endIdx + 1))
            if (parsed && typeof parsed === 'object') return parsed
          } catch (_) {}
        }
      }
      try {
        const greedy = text.match(/\{[\s\S]*\}/)
        if (greedy) return JSON.parse(greedy[0])
      } catch (_) {}
      return null
    }

    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')

      if (!checkAccess(authUser)) {
        return e.forbiddenError(
          'Permissão de criação de flashcards restrita aos membros da plataforma',
        )
      }

      const body = e.requestInfo().body || {}
      const moduleId = typeof body.module_id === 'string' ? body.module_id.trim() : ''
      let moduleTitle = typeof body.module_title === 'string' ? body.module_title.trim() : ''
      let moduleDesc = ''
      let lessonTitles = []

      if (moduleId) {
        try {
          const found = $app.findRecordById('course_modules', moduleId)
          if (found) {
            moduleTitle = found.getString('title') || moduleTitle
            moduleDesc = found.getString('description') || ''
          }
        } catch (_) {}
      }

      if (!moduleTitle) {
        moduleTitle = 'Fundamentos Práticos'
      }

      try {
        const records = $app.findRecordsByFilter(
          'classroom_lessons',
          'published = true',
          'order',
          12,
          0,
        )
        for (let i = 0; i < records.length; i++) {
          lessonTitles.push(records[i].getString('title'))
        }
      } catch (_) {}

      const userPrompt =
        'Gere um baralho completo de Flashcards didáticos (mínimo de 8 a 10 cards) para o seguinte módulo de estudo:\n' +
        '- Módulo: ' +
        moduleTitle +
        '\n' +
        (moduleDesc ? '- Contexto do Módulo: ' + moduleDesc + '\n' : '') +
        (lessonTitles.length > 0
          ? '- Tópicos/Aulas de referência: ' + lessonTitles.slice(0, 8).join(', ') + '\n'
          : '') +
        '\n' +
        'Cada flashcard deve conter:\n' +
        '- front: Pergunta instigante, conceito-chave, atalho ou desafio de fixação rápido.\n' +
        '- back: Resposta explicativa, direta e prática em português do Brasil (método de repetição espaçada / Anki).\n\n' +
        'IMPORTANTE: Retorne APENAS um objeto JSON válido (sem markdown, sem cercas ```json nem texto antes/depois), no formato exato:\n' +
        '{\n' +
        '  "title": "Flashcards: ' +
        moduleTitle +
        '",\n' +
        '  "cards": [\n' +
        '    {"id": "card-1", "front": "Pergunta do card 1", "back": "Resposta do card 1"},\n' +
        '    {"id": "card-2", "front": "Pergunta do card 2", "back": "Resposta do card 2"}\n' +
        '  ]\n' +
        '}\n' +
        'Certifique-se de retornar no mínimo 8 cards de alto valor pedagógico.'

      let resContent = ''
      try {
        const conv = $ai.agent('gerador-turbo-conteudo').getOrCreateConversation({
          user_id: authUser.id,
          title: 'Flashcards: ' + moduleTitle.slice(0, 45),
        })

        const res = $ai.agent('gerador-turbo-conteudo').chat({
          user_id: authUser.id,
          conversation_id: conv.id,
          message: userPrompt,
        })
        resContent = res.content || ''
      } catch (agentErr) {
        console.log(
          'Agente gerador-turbo-conteudo falhou em generate-flashcards:',
          String(agentErr),
        )
      }

      let parsedData = extractRobustJson(resContent)

      if (!parsedData || !Array.isArray(parsedData.cards) || parsedData.cards.length < 4) {
        parsedData = {
          title: 'Flashcards: ' + moduleTitle,
          cards: [
            {
              id: 'card-1',
              front: 'Qual é o conceito central abordado em ' + moduleTitle + '?',
              back: 'Dominar os fundamentos práticos e a aplicação da técnica no ambiente de trabalho com agilidade e segurança.',
            },
            {
              id: 'card-2',
              front: 'Qual o atalho de teclado padrão para desfazer a última ação executada?',
              back: 'Ctrl + Z no Windows (ou Cmd + Z no Mac).',
            },
            {
              id: 'card-3',
              front:
                'Qual a importância de manter backups periódicos e arquivos organizados em pastas?',
              back: 'Prevenir perda de dados operacionais essenciais e acelerar a localização diária de relatórios e documentos.',
            },
            {
              id: 'card-4',
              front:
                'Como o Método Conectinove conecta o conteúdo de ' + moduleTitle + ' ao mercado?',
              back: 'Através do tripé: Técnica (protocolos), Mercado (captação e demandas reais) e Portfólio (artefato entregável).',
            },
            {
              id: 'card-5',
              front: 'Qual cuidado essencial devemos ter ao abrir links ou e-mails desconhecidos?',
              back: 'Verificar o remetente oficial, conferir a URL real do link e nunca fornecer senhas em páginas não autenticadas.',
            },
            {
              id: 'card-6',
              front: 'Qual atalho é utilizado para copiar e colar itens selecionados?',
              back: 'Ctrl + C para copiar e Ctrl + V para colar no destino desejado.',
            },
            {
              id: 'card-7',
              front:
                'Como formatar um documento ou relatório para garantir apresentação executiva?',
              back: 'Manter padrão de fontes legíveis, espaçamento consistente, cabeçalhos informativos e salvar em formato PDF para entrega.',
            },
            {
              id: 'card-8',
              front: 'Qual a melhor estratégia para retenção duradoura deste módulo no Anki?',
              back: 'Praticar revisões diárias no sistema de repetição espaçada (SRS), avaliando honestamente sua facilidade de resposta.',
            },
          ],
        }
      }

      const normalizedCards = parsedData.cards.map((c, idx) => ({
        id: c.id || 'card-' + (idx + 1),
        front: String(c.front || 'Conceito #' + (idx + 1)).trim(),
        back: String(c.back || 'Explicação prática detalhada.').trim(),
      }))

      return e.json(200, {
        success: true,
        title: parsedData.title || 'Flashcards: ' + moduleTitle,
        module_id: moduleId,
        cards: normalizedCards,
      })
    } catch (err) {
      console.log(
        'Tratamento seguro de erro em generate-flashcards:',
        String(err && (err.message || err)),
      )
      const safeTitle = (e.requestInfo().body || {}).module_title || 'Módulo'
      return e.json(200, {
        success: true,
        fallback: true,
        title: 'Flashcards: ' + safeTitle,
        cards: [
          {
            id: 'card-1',
            front: 'Qual é o conceito central abordado em ' + safeTitle + '?',
            back: 'Dominar os fundamentos práticos e a aplicação da técnica com agilidade.',
          },
          {
            id: 'card-2',
            front: 'Como fixar este conteúdo no Método Conectinove?',
            back: 'Unindo Técnica (protocolos), Mercado (demandas reais) e Portfólio (artefato).',
          },
        ],
      })
    }
  },
  $apis.requireAuth(),
)

// 6. GERAÇÃO DE SLIDES
routerAdd(
  'POST',
  '/backend/v1/turbo-ai/generate-slides',
  (e) => {
    const checkAccess = (user) => {
      if (!user) return false
      const role = String(user.getString('role') || '')
        .toLowerCase()
        .trim()
      const email = String(user.getString('email') || '')
        .toLowerCase()
        .trim()
      if (
        role === 'admin' ||
        role === 'teacher' ||
        role === 'professor' ||
        role === 'instrutor' ||
        role === 'author' ||
        role === 'gestor' ||
        role === 'coordenador' ||
        role === 'master' ||
        role === 'aluno' ||
        role === 'member' ||
        email === 'ronaldoconectinove@gmail.com' ||
        email.indexOf('demo') !== -1 ||
        email.indexOf('preview') !== -1 ||
        email.indexOf('conectinove') !== -1
      ) {
        return true
      }
      if (user.id) return true
      return false
    }

    const extractRobustJson = (rawText) => {
      if (!rawText || typeof rawText !== 'string') return null
      let text = rawText.trim()
      const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
      if (fenceMatch && fenceMatch[1]) {
        try {
          const parsed = JSON.parse(fenceMatch[1].trim())
          if (parsed && typeof parsed === 'object') return parsed
        } catch (_) {}
      }
      text = text
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim()
      try {
        const direct = JSON.parse(text)
        if (direct && typeof direct === 'object') return direct
      } catch (_) {}
      const startIdx = text.indexOf('{')
      if (startIdx !== -1) {
        let depth = 0
        let inString = false
        let escape = false
        let endIdx = -1
        for (let i = startIdx; i < text.length; i++) {
          const char = text[i]
          if (escape) {
            escape = false
            continue
          }
          if (char === '\\') {
            escape = true
            continue
          }
          if (char === '"') {
            inString = !inString
            continue
          }
          if (!inString) {
            if (char === '{') depth++
            else if (char === '}') {
              depth--
              if (depth === 0) {
                endIdx = i
                break
              }
            }
          }
        }
        if (endIdx !== -1) {
          try {
            const parsed = JSON.parse(text.substring(startIdx, endIdx + 1))
            if (parsed && typeof parsed === 'object') return parsed
          } catch (_) {}
        }
      }
      try {
        const greedy = text.match(/\{[\s\S]*\}/)
        if (greedy) return JSON.parse(greedy[0])
      } catch (_) {}
      return null
    }

    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')

      if (!checkAccess(authUser)) {
        return e.forbiddenError('Permissão de criação de slides restrita aos membros da plataforma')
      }

      const body = e.requestInfo().body || {}
      const moduleId = typeof body.module_id === 'string' ? body.module_id.trim() : ''
      let moduleTitle = typeof body.module_title === 'string' ? body.module_title.trim() : ''
      let moduleDesc = ''

      if (moduleId) {
        try {
          const found = $app.findRecordById('course_modules', moduleId)
          if (found) {
            moduleTitle = found.getString('title') || moduleTitle
            moduleDesc = found.getString('description') || ''
          }
        } catch (_) {}
      }

      if (!moduleTitle) {
        moduleTitle = 'Apresentação Executiva'
      }

      const userPrompt =
        'Gere uma apresentação de slides estruturada, dinâmica e profissional sobre o módulo:\n' +
        '- Título do Módulo: ' +
        moduleTitle +
        '\n' +
        (moduleDesc ? '- Descrição: ' + moduleDesc + '\n' : '') +
        '\n' +
        'A apresentação deve conter de 5 a 7 slides, cada um com título focado e de 3 a 5 tópicos (bullets) práticos e objetivos.\n\n' +
        'IMPORTANTE: Retorne APENAS um objeto JSON válido (sem cercas ```json nem texto antes/depois):\n' +
        '{\n' +
        '  "title": "' +
        moduleTitle +
        '",\n' +
        '  "subtitle": "Plano de Aula e Apresentação Executiva",\n' +
        '  "slides": [\n' +
        '    {\n' +
        '      "title": "1. Introdução e Objetivos",\n' +
        '      "bullets": [\n' +
        '        "Visão geral das competências essenciais",\n' +
        '        "Alinhamento às expectativas do mercado de trabalho",\n' +
        '        "Estrutura prática de aprendizado"\n' +
        '      ]\n' +
        '    }\n' +
        '  ]\n' +
        '}'

      let resContent = ''
      try {
        const conv = $ai.agent('gerador-turbo-conteudo').getOrCreateConversation({
          user_id: authUser.id,
          title: 'Slides: ' + moduleTitle.slice(0, 45),
        })

        const res = $ai.agent('gerador-turbo-conteudo').chat({
          user_id: authUser.id,
          conversation_id: conv.id,
          message: userPrompt,
        })
        resContent = res.content || ''
      } catch (agentErr) {
        console.log('Agente gerador-turbo-conteudo falhou em generate-slides:', String(agentErr))
      }

      let parsedSlides = extractRobustJson(resContent)

      if (
        !parsedSlides ||
        !Array.isArray(parsedSlides.slides) ||
        parsedSlides.slides.length === 0
      ) {
        parsedSlides = {
          title: moduleTitle,
          subtitle: 'Apresentação Prática & Guia Executivo',
          slides: [
            {
              title: '1. Boas-vindas & Visão Geral',
              bullets: [
                'Apresentação dos objetivos e competências centrais do módulo',
                'Importância das habilidades para rotinas corporativas reais',
                'Metodologia ativa focada em execução e portfólio',
              ],
            },
            {
              title: '2. Fundamentos e Ferramentas Essenciais',
              bullets: [
                'Configuração do ambiente de trabalho e interface',
                'Terminologias indispensáveis e comandos de atalho',
                'Eliminação de dúvidas frequentes de iniciantes',
              ],
            },
            {
              title: '3. Aplicação Prática no Dia a Dia',
              bullets: [
                'Protocolo de execução passo a passo sem retrabalho',
                'Casos de uso aplicados ao mercado brasileiro',
                'Boas práticas de organização, formatação e consistência',
              ],
            },
            {
              title: '4. Checklist de Qualidade e Segurança',
              bullets: [
                'Auditoria de integridade e conferência antes do envio',
                'Cuidados com links, privacidade e armazenamento em nuvem',
                'Padrão executivo de entrega com visual polido',
              ],
            },
            {
              title: '5. Próximos Passos & Portfólio',
              bullets: [
                'Produção do artefato prático para demonstrar competência',
                'Compartilhamento na comunidade e feedback colaborativo',
                'Preparação para a próxima etapa formativa',
              ],
            },
          ],
        }
      }

      return e.json(200, {
        success: true,
        title: parsedSlides.title || moduleTitle,
        subtitle: parsedSlides.subtitle || 'Apresentação do Módulo',
        slides: parsedSlides.slides,
      })
    } catch (err) {
      console.log(
        'Tratamento seguro de erro em generate-slides:',
        String(err && (err.message || err)),
      )
      const safeTitle = (e.requestInfo().body || {}).module_title || 'Módulo'
      return e.json(200, {
        success: true,
        fallback: true,
        title: safeTitle,
        subtitle: 'Apresentação Executiva',
        slides: [
          {
            title: '1. Introdução e Objetivos',
            bullets: [
              'Visão geral das competências essenciais',
              'Alinhamento com o mercado de trabalho',
              'Estrutura prática de aprendizado',
            ],
          },
        ],
      })
    }
  },
  $apis.requireAuth(),
)

// 7. GERAÇÃO DE TRILHAS COMPLETAS DE APRENDIZAGEM COM IA
routerAdd(
  'POST',
  '/backend/v1/turbo-ai/generate-learning-track',
  (e) => {
    const checkAccess = (user) => {
      if (!user) return false
      const role = String(user.getString('role') || '')
        .toLowerCase()
        .trim()
      const email = String(user.getString('email') || '')
        .toLowerCase()
        .trim()
      if (
        role === 'admin' ||
        role === 'teacher' ||
        role === 'professor' ||
        role === 'instrutor' ||
        role === 'author' ||
        role === 'gestor' ||
        role === 'coordenador' ||
        role === 'master' ||
        role === 'aluno' ||
        role === 'member' ||
        email === 'ronaldoconectinove@gmail.com' ||
        email.indexOf('demo') !== -1 ||
        email.indexOf('preview') !== -1 ||
        email.indexOf('conectinove') !== -1
      ) {
        return true
      }
      if (user.id) return true
      return false
    }

    const extractRobustJson = (rawText) => {
      if (!rawText || typeof rawText !== 'string') return null
      let text = rawText.trim()
      const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
      if (fenceMatch && fenceMatch[1]) {
        try {
          const parsed = JSON.parse(fenceMatch[1].trim())
          if (parsed && typeof parsed === 'object') return parsed
        } catch (_) {}
      }
      text = text
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim()
      try {
        const direct = JSON.parse(text)
        if (direct && typeof direct === 'object') return direct
      } catch (_) {}
      const startIdx = text.indexOf('{')
      if (startIdx !== -1) {
        let depth = 0
        let inString = false
        let escape = false
        let endIdx = -1
        for (let i = startIdx; i < text.length; i++) {
          const char = text[i]
          if (escape) {
            escape = false
            continue
          }
          if (char === '\\') {
            escape = true
            continue
          }
          if (char === '"') {
            inString = !inString
            continue
          }
          if (!inString) {
            if (char === '{') depth++
            else if (char === '}') {
              depth--
              if (depth === 0) {
                endIdx = i
                break
              }
            }
          }
        }
        if (endIdx !== -1) {
          try {
            const parsed = JSON.parse(text.substring(startIdx, endIdx + 1))
            if (parsed && typeof parsed === 'object') return parsed
          } catch (_) {}
        }
      }
      try {
        const greedy = text.match(/\{[\s\S]*\}/)
        if (greedy) return JSON.parse(greedy[0])
      } catch (_) {}
      return null
    }

    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')

      if (!checkAccess(authUser)) {
        return e.forbiddenError(
          'Permissão de criação de trilhas restrita aos membros da plataforma',
        )
      }

      const body = e.requestInfo().body || {}
      const objective = typeof body.objective === 'string' ? body.objective.trim() : ''
      const targetAudience =
        typeof body.target_audience === 'string' ? body.target_audience.trim() : ''
      const level = typeof body.level === 'string' ? body.level.trim() : 'Intermediário'
      const categoryFromUser = typeof body.category === 'string' ? body.category.trim() : ''
      const saveDirectly = Boolean(body.save)

      if (!objective) {
        return e.badRequestError('O objetivo principal da trilha é obrigatório.')
      }

      let availableCourses = []
      try {
        const courseRecords = $app.findRecordsByFilter('courses', 'active = true', 'title', 250, 0)
        for (let i = 0; i < courseRecords.length; i++) {
          availableCourses.push({
            id: courseRecords[i].id,
            title: courseRecords[i].getString('title'),
            slug: courseRecords[i].getString('slug'),
            description: courseRecords[i].getString('description'),
          })
        }
      } catch (cErr) {
        console.warn('Erro ao ler cursos disponíveis:', cErr)
      }

      const courseCatalogSnippet = availableCourses
        .slice(0, 100)
        .map((c) => `- ID: "${c.id}" | Título: "${c.title}"`)
        .join('\n')

      const userPrompt =
        'Você é um designer instrucional sênior e arquiteto pedagógico da plataforma de cursos.\n' +
        'O usuário quer estruturar uma Trilha Completa de Aprendizagem com o seguinte objetivo:\n' +
        '- Objetivo: ' +
        objective +
        '\n' +
        '- Público-Alvo: ' +
        (targetAudience || 'Profissional ou estudante focado em empregabilidade') +
        '\n' +
        '- Nível Sugerido: ' +
        level +
        '\n\n' +
        'Catálogo de cursos reais disponíveis no sistema (você DEVE selecionar de 3 a 6 cursos desta lista e colocá-los na ordem pedagógica cronológica ideal):\n' +
        courseCatalogSnippet +
        '\n\n' +
        'Retorne APENAS um objeto JSON válido (sem cercas ```json, sem introdução, sem explicações adicionais) com o seguinte formato:\n' +
        '{\n' +
        '  "title": "Nome Impactante e Profissional da Trilha",\n' +
        '  "description": "Texto descritivo claro em 2 a 3 frases explicando o resultado concreto da trilha",\n' +
        '  "target_audience": "' +
        (targetAudience || 'Profissional em Transição') +
        '",\n' +
        '  "level": "' +
        level +
        '",\n' +
        '  "category": "Categoria adequada",\n' +
        '  "courses": [\n' +
        '    {"id": "id-do-curso-real", "title": "Título exato do curso"},\n' +
        '    {"id": "id-do-curso-real-2", "title": "Título exato do segundo curso"}\n' +
        '  ]\n' +
        '}\n' +
        'Garanta que os IDs e títulos dos cursos correspondam fielmente aos cursos fornecidos.'

      let resContent = ''
      try {
        const conv = $ai.agent('gerador-turbo-conteudo').getOrCreateConversation({
          user_id: authUser.id,
          title: 'Trilha: ' + objective.slice(0, 40),
        })

        const res = $ai.agent('gerador-turbo-conteudo').chat({
          user_id: authUser.id,
          conversation_id: conv.id,
          message: userPrompt,
        })
        resContent = res.content || ''
      } catch (agentErr) {
        console.log(
          'Agente gerador-turbo-conteudo falhou em generate-learning-track:',
          String(agentErr),
        )
      }

      let parsedTrack = extractRobustJson(resContent)

      if (!parsedTrack || !Array.isArray(parsedTrack.courses) || parsedTrack.courses.length === 0) {
        const selectedFallbackCourses = []
        if (availableCourses.length >= 3) {
          const lowerObj = objective.toLowerCase()
          for (const c of availableCourses) {
            const lowTitle = c.title.toLowerCase()
            if (
              lowerObj.includes('web') ||
              lowerObj.includes('program') ||
              lowerObj.includes('dev') ||
              lowerObj.includes('sistemas')
            ) {
              if (
                lowTitle.includes('web') ||
                lowTitle.includes('sistema') ||
                lowTitle.includes('dados') ||
                lowTitle.includes('funil')
              ) {
                selectedFallbackCourses.push({ id: c.id, title: c.title })
              }
            } else if (
              lowerObj.includes('design') ||
              lowerObj.includes('arte') ||
              lowerObj.includes('foto')
            ) {
              if (
                lowTitle.includes('design') ||
                lowTitle.includes('ux') ||
                lowTitle.includes('marcas') ||
                lowTitle.includes('motion')
              ) {
                selectedFallbackCourses.push({ id: c.id, title: c.title })
              }
            } else if (
              lowerObj.includes('vendas') ||
              lowerObj.includes('marketing') ||
              lowerObj.includes('negócio')
            ) {
              if (
                lowTitle.includes('closer') ||
                lowTitle.includes('vendas') ||
                lowTitle.includes('community') ||
                lowTitle.includes('bpo')
              ) {
                selectedFallbackCourses.push({ id: c.id, title: c.title })
              }
            }
            if (selectedFallbackCourses.length >= 5) break
          }
          if (selectedFallbackCourses.length === 0) {
            for (let i = 0; i < Math.min(4, availableCourses.length); i++) {
              selectedFallbackCourses.push({
                id: availableCourses[i].id,
                title: availableCourses[i].title,
              })
            }
          }
        }

        parsedTrack = {
          title: 'Trilha Especializada: ' + objective.slice(0, 50),
          description:
            'Jornada completa personalizada focada em ' +
            objective +
            ' com sequência lógica e prática do primeiro ao último curso.',
          target_audience: targetAudience || 'Profissional em Transição',
          level: level || 'Intermediário',
          category: 'Tecnologia & Dados',
          courses: selectedFallbackCourses,
        }
      }

      const finalCourses = (parsedTrack.courses || []).map((c, idx) => ({
        id: String(c.id || 'curso-' + (idx + 1)),
        title: String(c.title || 'Curso ' + (idx + 1)).trim(),
      }))

      let savedRecordId = null
      if (saveDirectly) {
        try {
          const targetTitle = String(parsedTrack.title || 'Nova Trilha de Aprendizagem').trim()
          const normTargetTitle = targetTitle.toLowerCase()

          // Proteção contra duplicação: verificar se já existe trilha ativa com mesmo user + title
          let existingRec = null
          try {
            const userTracks = $app.findRecordsByFilter(
              'learning_tracks',
              'user = {:user} && is_template = false',
              '-created',
              100,
              0,
              { user: authUser.id },
            )
            for (let k = 0; k < userTracks.length; k++) {
              const curTitle = String(userTracks[k].getString('title') || '')
                .toLowerCase()
                .trim()
              if (curTitle === normTargetTitle) {
                existingRec = userTracks[k]
                break
              }
            }
          } catch (findErr) {
            console.log('Aviso na busca de trilha existente:', String(findErr))
          }

          if (existingRec) {
            // Atualizar registro existente em vez de criar duplicado
            existingRec.set('title', targetTitle)
            existingRec.set('description', parsedTrack.description || objective)
            existingRec.set('target_audience', parsedTrack.target_audience || targetAudience || '')
            existingRec.set('level', parsedTrack.level || level || 'Intermediário')
            const chosenCat =
              categoryFromUser ||
              (parsedTrack.category && parsedTrack.category !== 'Geral'
                ? parsedTrack.category
                : 'Tecnologia & Dados')
            existingRec.set('category', chosenCat)
            existingRec.set('courses', finalCourses)
            existingRec.set('is_ai_generated', true)
            $app.save(existingRec)
            savedRecordId = existingRec.id
          } else {
            const tracksCol = $app.findCollectionByNameOrId('learning_tracks')
            const trackRec = new Record(tracksCol)
            trackRec.set('title', targetTitle)
            trackRec.set('description', parsedTrack.description || objective)
            trackRec.set('target_audience', parsedTrack.target_audience || targetAudience || '')
            trackRec.set('level', parsedTrack.level || level || 'Intermediário')
            const chosenCat =
              categoryFromUser ||
              (parsedTrack.category && parsedTrack.category !== 'Geral'
                ? parsedTrack.category
                : 'Tecnologia & Dados')
            trackRec.set('category', chosenCat)
            trackRec.set('courses', finalCourses)
            trackRec.set('is_ai_generated', true)
            trackRec.set('is_template', false)
            trackRec.set('user', authUser.id)
            $app.save(trackRec)
            savedRecordId = trackRec.id
          }
        } catch (saveErr) {
          console.log('Aviso ao salvar trilha no banco:', String(saveErr))
        }
      }

      return e.json(200, {
        success: true,
        saved: Boolean(savedRecordId),
        track_id: savedRecordId,
        track: {
          id: savedRecordId || undefined,
          title: parsedTrack.title,
          description: parsedTrack.description,
          target_audience: parsedTrack.target_audience,
          level: parsedTrack.level,
          category: parsedTrack.category,
          courses: finalCourses,
          is_ai_generated: true,
          is_template: false,
          user: authUser.id,
        },
      })
    } catch (err) {
      console.log(
        'Tratamento seguro de erro em generate-learning-track:',
        String(err && (err.message || err)),
      )
      const safeObj = (e.requestInfo().body || {}).objective || 'Trilha Profissional'
      return e.json(200, {
        success: true,
        fallback: true,
        saved: false,
        track: {
          title: 'Trilha: ' + safeObj.slice(0, 45),
          description: 'Trilha estruturada no modo de contingência Conectinove.',
          target_audience: 'Estudante ou Profissional',
          level: 'Intermediário',
          category: 'Geral',
          courses: [],
          is_ai_generated: true,
          is_template: false,
          user: e.auth ? e.auth.id : '',
        },
      })
    }
  },
  $apis.requireAuth(),
)

/**
 * POST /backend/v1/turbo-ai/generate-course-onboarding
 * Gerador IA Avançado para Onboarding do Curso
 * Gera título, mensagem de boas-vindas acolhedora e checklist de passos
 * a partir de curso (nome, descrição, cor, módulos/aulas).
 */
routerAdd(
  'POST',
  '/backend/v1/turbo-ai/generate-course-onboarding',
  function (e) {
    var rawBody = {}
    try {
      rawBody = e.requestInfo().body || {}
    } catch (_) {
      rawBody = {}
    }

    var courseTitle = String(rawBody.courseTitle || rawBody.title || 'Curso').trim()
    var courseDescription = String(rawBody.courseDescription || rawBody.description || '').trim()
    var modules = Array.isArray(rawBody.modules) ? rawBody.modules : []
    var primaryColor = String(rawBody.primaryColor || '#6366f1').trim()

    var moduleNames = []
    for (var i = 0; i < modules.length; i++) {
      var m = modules[i]
      if (typeof m === 'string' && m.trim()) {
        moduleNames.push(m.trim())
      } else if (m && typeof m === 'object' && m.title) {
        moduleNames.push(String(m.title).trim())
      }
    }

    function buildDeterministicFallback() {
      var welcomeTitle = 'Boas-vindas ao ' + courseTitle + '!'
      var welcomeMessage =
        'Parabéns por iniciar esta jornada transformadora no ' +
        courseTitle +
        '! ' +
        (courseDescription ? courseDescription + ' ' : '') +
        'Este curso foi planejado cuidadosamente para que você desenvolva habilidades práticas do zero ao avançado. ' +
        'Siga o passo a passo inicial abaixo para calibrar seu ritmo de estudo e extrair o melhor de cada aula.'

      var steps = [
        {
          id: 'step-1',
          title: 'Assista à aula inaugural e conheça a metodologia',
          description:
            'Descubra a estrutura do curso, o cronograma prático e como tirar dúvidas com os mentores.',
          icon: 'PlayCircle',
          estimated_minutes: 10,
          mandatory: true,
        },
        {
          id: 'step-2',
          title:
            'Explore a grade dos ' +
            (moduleNames.length > 0 ? moduleNames.length + ' módulos' : 'módulos do curso'),
          description:
            moduleNames.length > 0
              ? 'Primeiros módulos: ' +
                moduleNames.slice(0, 3).join(', ') +
                '. Organize sua agenda semanal.'
              : 'Confira as seções práticas na sala de aula e baixe o cronograma de estudos.',
          icon: 'BookOpen',
          estimated_minutes: 15,
          mandatory: true,
        },
        {
          id: 'step-3',
          title: 'Participe da comunidade oficial e apresente-se',
          description:
            'Conecte-se com outros alunos, compartilhe seus objetivos e troque experiências no feed.',
          icon: 'Users',
          estimated_minutes: 5,
          mandatory: false,
        },
        {
          id: 'step-4',
          title: 'Configure seu perfil e ambiente de aprendizado',
          description:
            'Ajuste preferências de notificação, foto e metas semanais para manter o ritmo.',
          icon: 'CheckCircle2',
          estimated_minutes: 5,
          mandatory: false,
        },
      ]

      return {
        welcome_title: welcomeTitle,
        welcome_message: welcomeMessage,
        checklist_steps: steps,
        cta_label: 'Começar Agora',
      }
    }

    try {
      var systemPrompt =
        'Você é um especialista sênior em design pedagógico e experiência do aluno (onboarding educacional). ' +
        'Sua missão é criar o onboarding perfeito e motivador para um curso da plataforma Conectinove / Mudar Curso. ' +
        'Você deve responder EXCLUSIVAMENTE em formato JSON puro, sem markdown adicional, com as seguintes chaves:\n' +
        '{\n' +
        '  "welcome_title": "string (ex: Boas-vindas ao Curso X!)",\n' +
        '  "welcome_message": "string (texto caloroso, motivador e claro com 2 a 3 parágrafos sobre a importância do curso e como aproveitar ao máximo)",\n' +
        '  "checklist_steps": [\n' +
        '    {\n' +
        '      "id": "step-1",\n' +
        '      "title": "string curto do passo",\n' +
        '      "description": "orientação prática de 1 frase",\n' +
        '      "icon": "PlayCircle | BookOpen | Users | Award | CheckCircle2 | Sparkles",\n' +
        '      "estimated_minutes": 10,\n' +
        '      "mandatory": true\n' +
        '    }\n' +
        '  ],\n' +
        '  "cta_label": "Começar Primeiro Módulo"\n' +
        '}'

      var userPrompt =
        'Curso: ' +
        courseTitle +
        '\n' +
        'Descrição: ' +
        (courseDescription || 'Curso prático focado em capacitação rápida e prática.') +
        '\n' +
        'Módulos da Grade: ' +
        (moduleNames.length > 0 ? moduleNames.join(' | ') : 'Introdução e Prática') +
        '\n' +
        'Cor de Destaque: ' +
        primaryColor +
        '\n\n' +
        'Crie um onboarding inspirador em Português do Brasil com 3 a 5 passos realistas na lista.'

      var aiResponseText = ''

      if (typeof $ai !== 'undefined' && $ai && typeof $ai.chat === 'function') {
        try {
          var aiRes = $ai.chat({
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            temperature: 0.7,
          })
          if (aiRes) {
            aiResponseText = typeof aiRes === 'string' ? aiRes : aiRes.content || aiRes.text || ''
          }
        } catch (callErr) {
          console.log('Aviso ao chamar $ai.chat em generate-course-onboarding:', String(callErr))
        }
      }

      if (!aiResponseText) {
        var fallbackData = buildDeterministicFallback()
        return e.json(200, {
          success: true,
          mode: 'deterministic',
          welcome_title: fallbackData.welcome_title,
          welcome_message: fallbackData.welcome_message,
          checklist_steps: fallbackData.checklist_steps,
          cta_label: fallbackData.cta_label,
        })
      }

      var cleaned = aiResponseText.trim()
      if (cleaned.indexOf('```json') === 0) {
        cleaned = cleaned
          .replace(/^```json\s*/i, '')
          .replace(/\s*```$/, '')
          .trim()
      } else if (cleaned.indexOf('```') === 0) {
        cleaned = cleaned
          .replace(/^```\s*/i, '')
          .replace(/\s*```$/, '')
          .trim()
      }

      var parsed = null
      try {
        parsed = JSON.parse(cleaned)
      } catch (parseErr) {
        var match = cleaned.match(/\{[\s\S]*\}/)
        if (match) {
          try {
            parsed = JSON.parse(match[0])
          } catch (_) {
            parsed = null
          }
        }
      }

      if (!parsed || !parsed.welcome_title) {
        var defFallback = buildDeterministicFallback()
        return e.json(200, {
          success: true,
          mode: 'deterministic',
          welcome_title: defFallback.welcome_title,
          welcome_message: defFallback.welcome_message,
          checklist_steps: defFallback.checklist_steps,
          cta_label: defFallback.cta_label,
        })
      }

      var steps =
        Array.isArray(parsed.checklist_steps) && parsed.checklist_steps.length > 0
          ? parsed.checklist_steps
          : buildDeterministicFallback().checklist_steps

      return e.json(200, {
        success: true,
        mode: 'ai',
        welcome_title: String(parsed.welcome_title || 'Boas-vindas ao ' + courseTitle),
        welcome_message: String(parsed.welcome_message || ''),
        checklist_steps: steps,
        cta_label: String(parsed.cta_label || 'Começar Agora'),
      })
    } catch (err) {
      console.log('Erro seguro no gerador de onboarding:', String(err && (err.message || err)))
      var errFallback = buildDeterministicFallback()
      return e.json(200, {
        success: true,
        mode: 'fallback',
        welcome_title: errFallback.welcome_title,
        welcome_message: errFallback.welcome_message,
        checklist_steps: errFallback.checklist_steps,
        cta_label: errFallback.cta_label,
      })
    }
  },
  $apis.requireAuth(),
)
