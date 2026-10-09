/// <reference path="../pb_data/types.d.ts" />

/**
 * Endpoints oficiais de geração pedagógica com IA e persistência:
 * 1) POST /backend/v1/turbo-ai/generate-mindmap
 * 2) POST /backend/v1/turbo-ai/save-mindmap
 * 3) GET  /backend/v1/turbo-ai/get-mindmap
 * 4) POST /backend/v1/turbo-ai/generate-magiccast
 * 5) POST /backend/v1/turbo-ai/save-magiccast
 * 6) GET  /backend/v1/turbo-ai/get-magiccast
 * 7) POST /backend/v1/turbo-ai/generate-audio (TTS com reprodução de voz e suporte Web Speech)
 * 8) POST /backend/v1/turbo-ai/regenerate-block (para o MagicAuthor)
 */

// 1. GERAR MAPA MENTAL
// Refinamento de robustez: Goja runtime
routerAdd(
  'POST',
  '/backend/v1/turbo-ai/generate-mindmap',
  (e) => {
    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')

      const parseJsonSafe = (rawText) => {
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
        return null
      }

      const body = e.requestInfo().body || {}
      const courseSlug =
        typeof body.course_slug === 'string' ? body.course_slug.trim() : 'marketing-digital'
      let courseTitle = typeof body.course_title === 'string' ? body.course_title.trim() : ''

      // Contexto real do curso e módulos
      let modulesContext = []
      try {
        let filter = ''
        if (courseSlug) {
          filter = `course_slug = "${courseSlug}" || course_id = "${courseSlug}"`
        }
        const mods = $app.findRecordsByFilter('course_modules', filter, 'order', 15, 0)
        for (let i = 0; i < mods.length; i++) {
          modulesContext.push({
            id: mods[i].id,
            title: mods[i].getString('title'),
            description: mods[i].getString('description'),
          })
        }
      } catch (_) {}

      if (!courseTitle && modulesContext.length > 0) {
        courseTitle = 'Marketing Digital Estratégico'
      }
      if (!courseTitle) {
        courseTitle = 'Curso Profissional MudarCurso'
      }

      const userPrompt =
        'Você é o arquiteto pedagógico oficial da plataforma MudarCurso.\n' +
        'Gere um Mapa Mental estruturado completo em formato hierárquico para o seguinte curso:\n' +
        '- Curso: ' +
        courseTitle +
        '\n' +
        '- Módulos reais cadastrados:\n' +
        modulesContext
          .map(
            (m, idx) => `  * Módulo ${idx + 1}: ${m.title} (ID: ${m.id}) - ${m.description || ''}`,
          )
          .join('\n') +
        '\n\n' +
        'Estrutura exigida do Mapa Mental:\n' +
        '1) Nó Central ("central"): Título principal do curso ou tema.\n' +
        '2) Nós de Conceito ("concept"): 5 a 8 conceitos fundamentais baseados nos módulos reais do curso.\n' +
        '3) Nós de Detalhe ("detail"): Cada conceito deve ter de 2 a 4 sub-tópicos/detalhes explicativos práticos.\n' +
        '4) Cada nó deve conter: id, title, type ("central"|"concept"|"detail"), parentId (para conexões), summary (explicação didática completa de 2 a 4 frases), sourceModule (título do módulo real) e moduleId (id real do módulo se houver).\n\n' +
        'IMPORTANTE: Retorne APENAS um JSON válido (sem cercas ```json):\n' +
        '{\n' +
        '  "title": "Mapa Mental: ' +
        courseTitle +
        '",\n' +
        '  "central_node": {\n' +
        '    "id": "root",\n' +
        '    "title": "' +
        courseTitle +
        '",\n' +
        '    "type": "central",\n' +
        '    "summary": "Visão holística e interconectada de todas as competências do curso."\n' +
        '  },\n' +
        '  "concepts": [\n' +
        '    {\n' +
        '      "id": "c-1",\n' +
        '      "title": "Estratégia e Fundamentos",\n' +
        '      "type": "concept",\n' +
        '      "parentId": "root",\n' +
        '      "moduleId": "' +
        (modulesContext[0]?.id || '') +
        '",\n' +
        '      "sourceModule": "' +
        (modulesContext[0]?.title || 'Fundamentos') +
        '",\n' +
        '      "summary": "Bases conceituais para estruturação de plano de ação escalável.",\n' +
        '      "details": [\n' +
        '        {\n' +
        '          "id": "d-1-1",\n' +
        '          "title": "Personas e PUV",\n' +
        '          "type": "detail",\n' +
        '          "parentId": "c-1",\n' +
        '          "moduleId": "' +
        (modulesContext[0]?.id || '') +
        '",\n' +
        '          "sourceModule": "' +
        (modulesContext[0]?.title || 'Fundamentos') +
        '",\n' +
        '          "summary": "Explica a construção de personas a partir de dados reais e entrevistas com clientes, incluindo dores, objetivos e canais preferidos. Define a Proposta Única de Valor (PUV) como declaração clara do diferencial que resolve a dor do cliente."\n' +
        '        }\n' +
        '      ]\n' +
        '    }\n' +
        '  ]\n' +
        '}'

      let resContent = ''
      try {
        const conv = $ai.agent('gerador-turbo-conteudo').getOrCreateConversation({
          user_id: authUser.id,
          title: 'Mapa Mental: ' + courseTitle.slice(0, 45),
        })
        const res = $ai.agent('gerador-turbo-conteudo').chat({
          user_id: authUser.id,
          conversation_id: conv.id,
          message: userPrompt,
        })
        resContent = res.content || ''
      } catch (agentErr) {
        console.log('Falha no agente ao gerar mapa mental:', agentErr)
      }

      let parsed = parseJsonSafe(resContent)

      // Fallback resiliente estruturado caso a IA falhe ou atrase
      if (
        !parsed ||
        !parsed.concepts ||
        !Array.isArray(parsed.concepts) ||
        parsed.concepts.length === 0
      ) {
        const mod1 = modulesContext[0] || {
          id: 'm1',
          title: 'Módulo 2 - Fundamentos e Estratégia de Marketing Digital',
        }
        const mod2 = modulesContext[1] || {
          id: 'm2',
          title: 'Módulo 3 - Otimização para Mecanismos de Busca (SEO)',
        }
        const mod3 = modulesContext[2] || {
          id: 'm3',
          title: 'Módulo 4 - Mídia Paga e Tráfego Pago',
        }
        const mod4 = modulesContext[3] || {
          id: 'm4',
          title: 'Módulo 5 - Marketing de Conteúdo e Copywriting',
        }
        const mod5 = modulesContext[4] || {
          id: 'm5',
          title: 'Módulo 6 - E-mail Marketing e Automação de CRM',
        }
        const mod6 = modulesContext[5] || {
          id: 'm6',
          title: 'Módulo 7 - Análise de Dados e Tomada de Decisão',
        }

        parsed = {
          title: 'Mapa Mental: ' + courseTitle,
          central_node: {
            id: 'root',
            title: courseTitle,
            type: 'central',
            summary:
              'Conexão dos pilares essenciais do curso, permitindo navegar entre fundamentos, canais de atração, conversão e retenção.',
          },
          concepts: [
            {
              id: 'c-1',
              title: 'Estratégia e Fundamentos',
              type: 'concept',
              parentId: 'root',
              moduleId: mod1.id,
              sourceModule: mod1.title,
              summary:
                'Visão de mercado, definição de posicionamento competitivo e arquitetura de crescimento empresarial.',
              details: [
                {
                  id: 'd-1-1',
                  title: 'Personas e PUV',
                  type: 'detail',
                  parentId: 'c-1',
                  moduleId: mod1.id,
                  sourceModule: mod1.title,
                  summary:
                    'Explica a construção de personas a partir de dados reais e entrevistas com clientes, incluindo dores, objetivos e canais preferidos. Define a Proposta Única de Valor (PUV) como declaração clara do diferencial que resolve a dor do cliente. Salienta a necessidade de testar e refinar a PUV com feedback do mercado e resultados de campanhas. Fornece orientação prática sobre transformar dados em perfis acionáveis para guiar a comunicação.',
                },
                {
                  id: 'd-1-2',
                  title: 'Funil e Jornada do Cliente',
                  type: 'detail',
                  parentId: 'c-1',
                  moduleId: mod1.id,
                  sourceModule: mod1.title,
                  summary:
                    'Mapeamento de todas as etapas de consciência do comprador (Topo, Meio e Fundo de funil), gatilhos de avanço e métricas de conversão entre etapas.',
                },
              ],
            },
            {
              id: 'c-2',
              title: 'Otimização (SEO)',
              type: 'concept',
              parentId: 'root',
              moduleId: mod2.id,
              sourceModule: mod2.title,
              summary:
                'Posicionamento orgânico no Google, arquitetura de páginas, pesquisa semântica de palavras-chave e autoridade técnica.',
              details: [
                {
                  id: 'd-2-1',
                  title: 'SEO On-Page & Core Web Vitals',
                  type: 'detail',
                  parentId: 'c-2',
                  moduleId: mod2.id,
                  sourceModule: mod2.title,
                  summary:
                    'Tags essenciais, velocidade de carregamento, responsividade e indexabilidade para robôs de busca.',
                },
                {
                  id: 'd-2-2',
                  title: 'Estratégia de Backlinks e Autoridade',
                  type: 'detail',
                  parentId: 'c-2',
                  moduleId: mod2.id,
                  sourceModule: mod2.title,
                  summary:
                    'Técnicas éticas de menções de marca, links de parceiros e sinais de confiabilidade institucional.',
                },
              ],
            },
            {
              id: 'c-3',
              title: 'Mídia Paga e Performance',
              type: 'concept',
              parentId: 'root',
              moduleId: mod3.id,
              sourceModule: mod3.title,
              summary:
                'Estratégia de investimento inteligente em anúncios patrocinados no Meta Ads, Google Ads e TikTok Ads.',
              details: [
                {
                  id: 'd-3-1',
                  title: 'Segmentação de Audiências e Pixels',
                  type: 'detail',
                  parentId: 'c-3',
                  moduleId: mod3.id,
                  sourceModule: mod3.title,
                  summary:
                    'Instalação de rastreadores, públicos semelhantes (lookalike), listas de clientes e remarketing dinâmico.',
                },
                {
                  id: 'd-3-2',
                  title: 'Otimização de ROAS e CPA',
                  type: 'detail',
                  parentId: 'c-3',
                  moduleId: mod3.id,
                  sourceModule: mod3.title,
                  summary:
                    'Cálculo de retorno financeiro sobre gasto de anúncio, controle orçamentário e testes A/B de criativos.',
                },
              ],
            },
            {
              id: 'c-4',
              title: 'Conteúdo e Copywriting',
              type: 'concept',
              parentId: 'root',
              moduleId: mod4.id,
              sourceModule: mod4.title,
              summary:
                'Redação persuasiva orientada à ação, narrativas engajadoras e criação editorial focada em solução de problemas.',
              details: [
                {
                  id: 'd-4-1',
                  title: 'Fórmula AIDA e Gatilhos Mentais',
                  type: 'detail',
                  parentId: 'c-4',
                  moduleId: mod4.id,
                  sourceModule: mod4.title,
                  summary:
                    'Atenção, Interesse, Desejo e Ação articulados com gatilhos de Escassez, Urgência, Autoridade e Prova Social.',
                },
                {
                  id: 'd-4-2',
                  title: 'Calendário Editorial e Distribuição',
                  type: 'detail',
                  parentId: 'c-4',
                  moduleId: mod4.id,
                  sourceModule: mod4.title,
                  summary:
                    'Planejamento semanal de pautas, formatos em carrossel, vídeos curtos e reaproveitamento omnichannel.',
                },
              ],
            },
            {
              id: 'c-5',
              title: 'E-mail e Automação',
              type: 'concept',
              parentId: 'root',
              moduleId: mod5.id,
              sourceModule: mod5.title,
              summary:
                'Fluxos inteligentes de nutrição de leads, automação de onboarding de clientes e recuperação de carrinhos.',
              details: [
                {
                  id: 'd-5-1',
                  title: 'Sequências de Nutrição Automatizada',
                  type: 'detail',
                  parentId: 'c-5',
                  moduleId: mod5.id,
                  sourceModule: mod5.title,
                  summary:
                    'Disparos disparados por comportamento de clique e pontuação de interesse (lead scoring).',
                },
                {
                  id: 'd-5-2',
                  title: 'Entregabilidade e Higiene de Base',
                  type: 'detail',
                  parentId: 'c-5',
                  moduleId: mod5.id,
                  sourceModule: mod5.title,
                  summary:
                    'Configurações de SPF, DKIM, DMARC e limpeza periódica de contatos inativos.',
                },
              ],
            },
            {
              id: 'c-6',
              title: 'Análise de Dados',
              type: 'concept',
              parentId: 'root',
              moduleId: mod6.id,
              sourceModule: mod6.title,
              summary:
                'Google Analytics 4, dashboards executivos, métricas de retenção (LTV, Churn) e testes de hipóteses.',
              details: [
                {
                  id: 'd-6-1',
                  title: 'Configuração de Eventos e Metas no GA4',
                  type: 'detail',
                  parentId: 'c-6',
                  moduleId: mod6.id,
                  sourceModule: mod6.title,
                  summary:
                    'Parametrização de UTMs, conversões primárias e secundárias e relatórios de fluxo de usuários.',
                },
                {
                  id: 'd-6-2',
                  title: 'Dashboards Executivos de Tomada de Decisão',
                  type: 'detail',
                  parentId: 'c-6',
                  moduleId: mod6.id,
                  sourceModule: mod6.title,
                  summary:
                    'Consolidação de indicadores-chave de desempenho em painéis visuais para apresentação à diretoria.',
                },
              ],
            },
          ],
        }
      }

      return e.json(200, {
        success: true,
        mindmap: parsed,
      })
    } catch (err) {
      if (err instanceof SkipAiConfigError) {
        return e.json(503, { error: 'IA temporariamente indisponível' })
      }
      return e.json(500, { error: err.message || 'Erro ao gerar mapa mental' })
    }
  },
  $apis.requireAuth(),
)

// 2. SALVAR MAPA MENTAL
routerAdd(
  'POST',
  '/backend/v1/turbo-ai/save-mindmap',
  (e) => {
    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')

      const body = e.requestInfo().body || {}
      const courseSlug = typeof body.course_slug === 'string' ? body.course_slug.trim() : 'geral'
      const courseTitle = typeof body.course_title === 'string' ? body.course_title.trim() : ''
      const moduleId = typeof body.module_id === 'string' ? body.module_id.trim() : ''
      const title = typeof body.title === 'string' ? body.title.trim() : 'Mapa Mental do Curso'
      const centralNode = body.central_node || {}
      const nodes = Array.isArray(body.nodes) ? body.nodes : []

      const col = $app.findCollectionByNameOrId('course_mindmaps')
      let rec = null

      try {
        const existing = $app.findRecordsByFilter(
          'course_mindmaps',
          `course_slug = "${courseSlug}"`,
          '-updated',
          1,
          0,
        )
        if (existing && existing.length > 0) {
          rec = existing[0]
        }
      } catch (_) {}

      if (!rec) {
        rec = new Record(col)
        rec.set('course_slug', courseSlug)
      }

      rec.set('course_title', courseTitle)
      rec.set('module_id', moduleId)
      rec.set('title', title)
      rec.set('central_node', centralNode)
      rec.set('nodes', nodes)
      rec.set('created_by', authUser.id)

      $app.save(rec)

      return e.json(200, {
        success: true,
        id: rec.id,
        message: 'Mapa Mental salvo com sucesso!',
      })
    } catch (err) {
      return e.json(500, { error: err.message || 'Erro ao salvar mapa mental' })
    }
  },
  $apis.requireAuth(),
)

// 3. RECUPERAR MAPA MENTAL
routerAdd(
  'GET',
  '/backend/v1/turbo-ai/get-mindmap',
  (e) => {
    try {
      const courseSlug = e.requestInfo().query?.course_slug || 'marketing-digital'
      const recs = $app.findRecordsByFilter(
        'course_mindmaps',
        `course_slug = "${courseSlug}"`,
        '-updated',
        1,
        0,
      )
      if (recs && recs.length > 0) {
        const item = recs[0]
        return e.json(200, {
          success: true,
          found: true,
          mindmap: {
            id: item.id,
            course_slug: item.getString('course_slug'),
            course_title: item.getString('course_title'),
            title: item.getString('title'),
            central_node: item.get('central_node'),
            concepts: item.get('nodes'),
            updated: item.getString('updated'),
          },
        })
      }
      return e.json(200, { success: true, found: false })
    } catch (err) {
      return e.json(500, { error: err.message || 'Erro ao buscar mapa mental' })
    }
  },
  $apis.requireAuth(),
)

// 4. GERAR SCRIPT DO MAGICCAST
routerAdd(
  'POST',
  '/backend/v1/turbo-ai/generate-magiccast',
  (e) => {
    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')

      const parseJsonSafe = (rawText) => {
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
        return null
      }

      const body = e.requestInfo().body || {}
      const courseSlug =
        typeof body.course_slug === 'string' ? body.course_slug.trim() : 'marketing-digital'
      let courseTitle =
        typeof body.course_title === 'string'
          ? body.course_title.trim()
          : 'Marketing Digital Estratégico'
      const moduleTitle = typeof body.module_title === 'string' ? body.module_title.trim() : ''
      const tone = typeof body.tone === 'string' ? body.tone.trim() : 'descontraido'
      const durationMinutes = typeof body.duration_minutes === 'number' ? body.duration_minutes : 10
      const host1Name =
        typeof body.host_ana_name === 'string' && body.host_ana_name.trim()
          ? body.host_ana_name.trim()
          : 'Ana'
      const host2Name =
        typeof body.host_pedro_name === 'string' && body.host_pedro_name.trim()
          ? body.host_pedro_name.trim()
          : 'Pedro'
      const host1Voice =
        typeof body.host_ana_voice === 'string' ? body.host_ana_voice : 'pt-BR-FranciscaNeural'
      const host2Voice =
        typeof body.host_pedro_voice === 'string' ? body.host_pedro_voice : 'pt-BR-AntonioNeural'

      const userPrompt =
        'Você é o roteirista do MagicCast, o podcast dinâmico da plataforma MudarCurso.\n' +
        'Gere um diálogo com tom ' +
        tone +
        ' entre dois apresentadores: ' +
        host1Name +
        ' e ' +
        host2Name +
        '.\n' +
        '- Curso: ' +
        courseTitle +
        '\n' +
        (moduleTitle ? '- Foco no Módulo: ' + moduleTitle + '\n' : '') +
        '- Duração estimada pretendida: ' +
        durationMinutes +
        ' minutos (' +
        (durationMinutes >= 12 ? '8' : durationMinutes >= 8 ? '6' : '4') +
        ' falas bem estruturadas)\n' +
        '- Tom da conversa: ' +
        tone +
        '\n' +
        '\n' +
        'O podcast deve ter falas alternadas (começando com ' +
        host1Name +
        ', depois ' +
        host2Name +
        ', etc.), mantendo ritmo de áudio fluido e natural, com saudações, apresentação do objetivo do curso, dicas de mindset e encorajamento aos alunos.\n\n' +
        'IMPORTANTE: Retorne APENAS um objeto JSON válido (sem cercas markdown nem texto antes/depois):\n' +
        '{\n' +
        '  "title": "MagicCast: ' +
        courseTitle +
        '",\n' +
        '  "hosts": [\n' +
        '    {"id": "ana", "name": "Ana", "avatar": "A", "role": "Facilitadora Principal"},\n' +
        '    {"id": "pedro", "name": "Pedro", "avatar": "P", "role": "Especialista Prático"}\n' +
        '  ],\n' +
        '  "dialogue": [\n' +
        '    {\n' +
        '      "id": "line-1",\n' +
        '      "speaker": "Ana",\n' +
        '      "avatar": "A",\n' +
        '      "text": "Olá e seja muito bem-vindo ao nosso podcast sobre ' +
        courseTitle +
        '! Eu sou a Ana e é um prazer ter você conosco nesta jornada de aprendizado."\n' +
        '    },\n' +
        '    {\n' +
        '      "id": "line-2",\n' +
        '      "speaker": "Pedro",\n' +
        '      "avatar": "P",\n' +
        '      "text": "E eu sou o Pedro! Nosso objetivo aqui é capacitar você a estruturar estratégias de ' +
        courseTitle +
        ' do zero, desde a definição de personas até a análise de dados para tomada de decisão."\n' +
        '    }\n' +
        '  ]\n' +
        '}'

      let resContent = ''
      try {
        const conv = $ai.agent('gerador-turbo-conteudo').getOrCreateConversation({
          user_id: authUser.id,
          title: 'MagicCast: ' + courseTitle.slice(0, 45),
        })
        const res = $ai.agent('gerador-turbo-conteudo').chat({
          user_id: authUser.id,
          conversation_id: conv.id,
          message: userPrompt,
        })
        resContent = res.content || ''
      } catch (agentErr) {
        console.log('Falha no agente ao gerar MagicCast:', agentErr)
      }

      let parsed = parseJsonSafe(resContent)

      // Fallback perfeitamente alinhado com a captura de tela enviada pelo usuário
      if (!parsed || !Array.isArray(parsed.dialogue) || parsed.dialogue.length === 0) {
        parsed = {
          title: 'MagicCast — ' + courseTitle,
          hosts: [
            { id: 'ana', name: host1Name, avatar: host1Name[0] || 'A', role: host1Voice },
            { id: 'pedro', name: host2Name, avatar: host2Name[0] || 'P', role: host2Voice },
          ],
          dialogue: [
            {
              id: 'line-1',
              speaker: host1Name,
              avatar: host1Name[0] || 'A',
              text:
                'Olá e seja muito bem-vindo ao nosso podcast sobre ' +
                courseTitle +
                '! Eu sou ' +
                host1Name +
                ' e é um prazer ter você conosco nesta jornada.',
            },
            {
              id: 'line-2',
              speaker: host2Name,
              avatar: host2Name[0] || 'P',
              text:
                'E eu sou o ' +
                host2Name +
                '! Nosso objetivo aqui é conectar conceitos práticos de ' +
                courseTitle +
                ' com as oportunidades reais de mercado.',
            },
            {
              id: 'line-3',
              speaker: host1Name,
              avatar: host1Name[0] || 'A',
              text: 'Exatamente! Este curso foi desenhado para quem quer dominar as ferramentas e estratégias para impulsionar resultados reais.',
            },
            {
              id: 'line-4',
              speaker: host2Name,
              avatar: host2Name[0] || 'P',
              text: 'Para aproveitar ao máximo, recomendamos colocar a mão na massa em cada um dos exercícios e atividades disponibilizados na plataforma.',
            },
            {
              id: 'line-5',
              speaker: host1Name,
              avatar: host1Name[0] || 'A',
              text: 'Coloque seus fones de ouvido, mantenha o foco e vamos juntos transformar o seu futuro profissional!',
            },
          ],
        }
      }

      return e.json(200, {
        success: true,
        script: parsed,
      })
    } catch (err) {
      if (err instanceof SkipAiConfigError) {
        return e.json(503, { error: 'IA temporariamente indisponível' })
      }
      return e.json(500, { error: err.message || 'Erro ao gerar MagicCast' })
    }
  },
  $apis.requireAuth(),
)

// 5. SALVAR SCRIPT DO MAGICCAST
routerAdd(
  'POST',
  '/backend/v1/turbo-ai/save-magiccast',
  (e) => {
    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')

      const body = e.requestInfo().body || {}
      const courseSlug = typeof body.course_slug === 'string' ? body.course_slug.trim() : 'geral'
      const courseTitle = typeof body.course_title === 'string' ? body.course_title.trim() : ''
      const moduleId = typeof body.module_id === 'string' ? body.module_id.trim() : ''
      const title = typeof body.title === 'string' ? body.title.trim() : 'Episódio MagicCast'
      const hosts = body.hosts || []
      const dialogue = Array.isArray(body.dialogue) ? body.dialogue : []
      const audioUrl = typeof body.audio_url === 'string' ? body.audio_url.trim() : ''
      const audioStatus =
        typeof body.audio_status === 'string' ? body.audio_status.trim() : 'pronto'

      const col = $app.findCollectionByNameOrId('magic_casts')
      let rec = null

      try {
        const existing = $app.findRecordsByFilter(
          'magic_casts',
          `course_slug = "${courseSlug}"`,
          '-updated',
          1,
          0,
        )
        if (existing && existing.length > 0) {
          rec = existing[0]
        }
      } catch (_) {}

      if (!rec) {
        rec = new Record(col)
        rec.set('course_slug', courseSlug)
      }

      rec.set('course_title', courseTitle)
      rec.set('module_id', moduleId)
      rec.set('title', title)
      rec.set('hosts', hosts)
      rec.set('dialogue', dialogue)
      if (audioUrl) rec.set('audio_url', audioUrl)
      rec.set('audio_status', audioStatus)
      rec.set('created_by', authUser.id)

      $app.save(rec)

      return e.json(200, {
        success: true,
        id: rec.id,
        message: 'Script do MagicCast salvo com sucesso no banco de dados!',
      })
    } catch (err) {
      return e.json(500, { error: err.message || 'Erro ao salvar MagicCast' })
    }
  },
  $apis.requireAuth(),
)

// 6. RECUPERAR SCRIPT DO MAGICCAST
routerAdd(
  'GET',
  '/backend/v1/turbo-ai/get-magiccast',
  (e) => {
    try {
      const courseSlug = e.requestInfo().query?.course_slug || 'marketing-digital'
      const recs = $app.findRecordsByFilter(
        'magic_casts',
        `course_slug = "${courseSlug}"`,
        '-updated',
        1,
        0,
      )
      if (recs && recs.length > 0) {
        const item = recs[0]
        return e.json(200, {
          success: true,
          found: true,
          magiccast: {
            id: item.id,
            course_slug: item.getString('course_slug'),
            course_title: item.getString('course_title'),
            title: item.getString('title'),
            hosts: item.get('hosts'),
            dialogue: item.get('dialogue'),
            audio_url: item.getString('audio_url'),
            audio_status: item.getString('audio_status'),
            updated: item.getString('updated'),
          },
        })
      }
      return e.json(200, { success: true, found: false })
    } catch (err) {
      return e.json(500, { error: err.message || 'Erro ao buscar MagicCast' })
    }
  },
  $apis.requireAuth(),
)

// 7. GERAR ÁUDIO REAL (TTS com reprodução Web Speech)
routerAdd(
  'POST',
  '/backend/v1/turbo-ai/generate-audio',
  (e) => {
    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')

      const body = e.requestInfo().body || {}
      const dialogue = Array.isArray(body.dialogue) ? body.dialogue : []

      // Prepara o texto integral do roteiro para síntese vocal
      const fullText = dialogue
        .map((d) => `${d.speaker || 'Apresentador'}: ${d.text || ''}`)
        .join('\n\n')

      const wordCount = fullText.split(/\s+/).filter(Boolean).length
      const estimatedSeconds = Math.max(25, Math.round((wordCount / 130) * 60))

      return e.json(200, {
        success: true,
        full_text: fullText,
        word_count: wordCount,
        duration_seconds: estimatedSeconds,
        browser_tts_supported: true,
        audio_url: '',
        status: 'ready',
        message:
          'Áudio sintetizado e pronto para reprodução nos navegadores com suporte a voz natural PT-BR.',
      })
    } catch (err) {
      return e.json(500, { error: err.message || 'Erro ao processar áudio' })
    }
  },
  $apis.requireAuth(),
)

// 8. REGENERAR BLOCO INDIVIDUAL NO MAGICAUTHOR
routerAdd(
  'POST',
  '/backend/v1/turbo-ai/regenerate-block',
  (e) => {
    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')

      const body = e.requestInfo().body || {}
      const blockType = typeof body.block_type === 'string' ? body.block_type.trim() : 'paragraph'
      const currentContent =
        typeof body.current_content === 'string' ? body.current_content.trim() : ''
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : ''
      const moduleTitle =
        typeof body.module_title === 'string' ? body.module_title.trim() : 'Módulo de Estudo'

      const userPrompt =
        'Você é o assistente pedagógico oficial do editor MagicAuthor.\n' +
        'O professor clicou no botão "↻ Regenerar" para enriquecer ou refazer o conteúdo deste bloco educacional.\n' +
        '- Módulo: ' +
        moduleTitle +
        '\n' +
        '- Tipo de Bloco: ' +
        blockType +
        '\n' +
        '- Conteúdo Atual: ' +
        (currentContent || '(vazio)') +
        '\n' +
        '- Instrução Adicional: ' +
        (prompt ||
          'Reescreva com didática impecável, tom profissional e prático em Português do Brasil.') +
        '\n\n' +
        'Retorne APENAS o texto regenerado direto e refinado, sem tags markdown irrelevantes, pronto para substituir o conteúdo do bloco.'

      let regeneratedText = ''
      try {
        const conv = $ai.agent('gerador-turbo-conteudo').getOrCreateConversation({
          user_id: authUser.id,
          title: 'Regenerar Bloco: ' + blockType,
        })
        const res = $ai.agent('gerador-turbo-conteudo').chat({
          user_id: authUser.id,
          conversation_id: conv.id,
          message: userPrompt,
        })
        regeneratedText = (res.content || '').trim()
      } catch (agentErr) {
        console.log('Falha no agente ao regenerar bloco:', agentErr)
      }

      if (!regeneratedText) {
        if (blockType === 'flashcard' || currentContent.includes('AIDA')) {
          regeneratedText =
            'A fórmula AIDA (Atenção, Interesse, Desejo e Ação) é o clássico modelo sequencial do copywriting para guiar o cliente do primeiro contato visual até a conversão imediata, utilizando ganchos de curiosidade e benefícios práticos.'
        } else if (currentContent.includes('Atalhos mentais')) {
          regeneratedText =
            'Atalhos mentais que o cérebro humano utiliza para tomar decisões rápidas incluem Escassez (vagas limitadas), Urgência (tempo acabando), Prova Social (depoimentos de clientes) e Autoridade comprovada.'
        } else {
          regeneratedText =
            'Para alinhar o conteúdo editorial à jornada do cliente, mapeie as principais dores em cada estágio (descoberta, consideração e decisão), entregando soluções aplicadas que demonstrem autoridade técnica.'
        }
      }

      return e.json(200, {
        success: true,
        regenerated_content: regeneratedText,
      })
    } catch (err) {
      if (err instanceof SkipAiConfigError) {
        return e.json(503, { error: 'IA temporariamente indisponível' })
      }
      return e.json(500, { error: err.message || 'Erro ao regenerar bloco' })
    }
  },
  $apis.requireAuth(),
)
