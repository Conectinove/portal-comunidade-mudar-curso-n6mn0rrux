// pocketbase/hooks/magic_video_and_carousel.js
// Endpoints dedicados para MagicVideo (Roteiro IA, Avatares, Slides e TTS) e Geração IA de Imagens de Carrossel
// Todas as funções auxiliares ficam INLINE para compatibilidade com o VM pool do PocketBase (Goja).

// 1. GERAR ROTEIRO DE VÍDEO COM AVATAR VIA IA TURBO
routerAdd(
  'POST',
  '/backend/v1/turbo-ai/generate-magicvideo-script',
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
      return null
    }

    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')

      const body = e.requestInfo().body || {}
      const moduleTitle =
        typeof body.module_title === 'string' && body.module_title.trim()
          ? body.module_title.trim()
          : 'Mídia Paga e Tráfego Performance'
      const moduleDescription =
        typeof body.module_description === 'string' ? body.module_description.trim() : ''
      const courseSlug =
        typeof body.course_slug === 'string' ? body.course_slug.trim() : 'domine-informatica'
      const promptContext =
        typeof body.prompt_context === 'string' ? body.prompt_context.trim() : ''

      const userPrompt =
        'Você é um especialista em produção de videoaulas com apresentadores virtuais/avatares para a plataforma MudarCurso / Conectinove.\n' +
        'Gere um roteiro estruturado e dinâmico para uma videoaula baseada no seguinte módulo:\n' +
        '- Módulo: ' +
        moduleTitle +
        '\n' +
        '- Descrição do Módulo: ' +
        (moduleDescription || 'Conteúdo prático de alta conversão e capacitação profissional.') +
        '\n' +
        '- Contexto adicional: ' +
        (promptContext || 'Foco em clareza, retenção e aplicação prática imediata no mercado.') +
        '\n\n' +
        'IMPORTANTE: Responda APENAS com um objeto JSON válido (sem texto introdutório nem tags markdown fora) no seguinte formato:\n' +
        '{\n' +
        '  "title": "Videoaula: ' +
        moduleTitle +
        '",\n' +
        '  "hook": "Frase de impacto inicial do apresentador para prender a atenção nos primeiros 5 segundos",\n' +
        '  "script": "Texto completo da narração falada pelo avatar virtual, dividida em introdução acolhedora, explicação dos conceitos centrais e fechamento motivador com chamada para ação.",\n' +
        '  "estimated_duration_seconds": 90,\n' +
        '  "suggested_style": "professional",\n' +
        '  "slides": [\n' +
        '    {\n' +
        '      "title": "Introdução ao Tema",\n' +
        '      "content": "Visão geral e metas práticas da aula",\n' +
        '      "speakerNotes": "Olá! Seja muito bem-vindo a esta aula prática.",\n' +
        '      "bgKeywords": "business tech office"\n' +
        '    },\n' +
        '    {\n' +
        '      "title": "Conceito Chave & Aplicação",\n' +
        '      "content": "Passo a passo com melhores práticas de execução",\n' +
        '      "speakerNotes": "Agora vamos aprofundar na estratégia principal.",\n' +
        '      "bgKeywords": "marketing dashboard analytics"\n' +
        '    },\n' +
        '    {\n' +
        '      "title": "Conclusão & Próximos Passos",\n' +
        '      "content": "Checklist de validação e atividade do aluno",\n' +
        '      "speakerNotes": "Coloque em prática agora mesmo na sua rotina profissional.",\n' +
        '      "bgKeywords": "success career certificate"\n' +
        '    }\n' +
        '  ]\n' +
        '}'

      let rawAi = ''
      try {
        const conv = $ai.agent('gerador-turbo-conteudo').getOrCreateConversation({
          user_id: authUser.id,
          title: 'MagicVideo: ' + moduleTitle.slice(0, 40),
        })
        const res = $ai.agent('gerador-turbo-conteudo').chat({
          user_id: authUser.id,
          conversation_id: conv.id,
          message: userPrompt,
        })
        rawAi = (res.content || '').trim()
      } catch (err) {
        console.log('Falha no agente MagicVideo, usando fallback seguro:', err)
      }

      let parsed = extractRobustJson(rawAi)

      if (!parsed || !parsed.script) {
        parsed = {
          title: 'Videoaula: ' + moduleTitle,
          hook: 'Você quer dominar de verdade as estratégias que aceleram seus resultados profissionais?',
          script:
            'Olá! Seja muito bem-vindo a este módulo de ' +
            moduleTitle +
            '. ' +
            'Nesta aula, vamos explorar as técnicas e ferramentas essenciais para colocar o conhecimento em prática com segurança. ' +
            'Primeiro, definimos os pilares centrais de execução e planejamento. ' +
            'Em seguida, analisamos um exemplo real do mercado e como contornar os erros mais comuns. ' +
            'Ao final, você terá um passo a passo claro para implementar hoje mesmo na sua carreira. Bons estudos e nos vemos na prática!',
          estimated_duration_seconds: 75,
          suggested_style: 'professional',
          slides: [
            {
              title: moduleTitle,
              content: 'Fundamentos e objetivos essenciais desta etapa de aprendizado.',
              speakerNotes:
                'Olá! Seja muito bem-vindo a este módulo. Vamos direto ao ponto com alto impacto.',
              bgKeywords: 'digital classroom student',
            },
            {
              title: 'Estratégia e Execução Prática',
              content: 'Estruturação passo a passo com foco em resultados mensuráveis.',
              speakerNotes:
                'Analise com atenção este processo e veja como a metodologia se aplica.',
              bgKeywords: 'analytics laptop modern',
            },
            {
              title: 'Plano de Ação e Entrega',
              content: 'Revise o checklist e aplique o conhecimento na sua rotina.',
              speakerNotes:
                'Agora é a sua vez de praticar e transformar conhecimento em conquista.',
              bgKeywords: 'success victory goals',
            },
          ],
        }
      }

      return e.json(200, {
        success: true,
        data: parsed,
      })
    } catch (err) {
      if (err instanceof SkipAiConfigError) {
        return e.json(503, { error: 'IA temporariamente indisponível' })
      }
      return e.json(500, { error: err.message || 'Erro ao gerar roteiro do MagicVideo' })
    }
  },
  $apis.requireAuth(),
)

// 2. SALVAR MAGICVIDEO
routerAdd(
  'POST',
  '/backend/v1/turbo-ai/save-magicvideo',
  (e) => {
    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')

      const body = e.requestInfo().body || {}
      const courseSlug = typeof body.course_slug === 'string' ? body.course_slug.trim() : ''
      const moduleId = typeof body.module_id === 'string' ? body.module_id.trim() : ''
      const title =
        typeof body.title === 'string' && body.title.trim()
          ? body.title.trim()
          : 'Apresentação com Avatar Virtual'
      const mode = body.mode === 'manual' ? 'manual' : 'module'
      const script = typeof body.script === 'string' ? body.script : ''
      const avatar = body.avatar || {}
      const style = typeof body.style === 'string' ? body.style : 'professional'
      const durationSeconds = Number(body.duration_seconds) || 60
      const slides = Array.isArray(body.slides) ? body.slides : []

      if (!courseSlug) return e.badRequestError('course_slug é obrigatório')

      const col = app.findCollectionByNameOrId('magic_videos')
      let record = null

      // Busca vídeo prévio para este módulo/curso
      if (moduleId) {
        try {
          const records = app.findRecordsByFilter(
            'magic_videos',
            'course_slug = {:slug} && module_id = {:mod}',
            '-created',
            1,
            0,
            { slug: courseSlug, mod: moduleId },
          )
          if (records && records.length > 0) record = records[0]
        } catch (_) {}
      }

      if (!record) {
        record = new Record(col)
        record.set('course_slug', courseSlug)
        record.set('created_by', authUser.id)
      }

      record.set('course_title', body.course_title || '')
      record.set('module_id', moduleId)
      record.set('title', title)
      record.set('mode', mode)
      record.set('script', script)
      record.set('avatar', avatar)
      record.set('style', style)
      record.set('duration_seconds', durationSeconds)
      record.set('slides', slides)

      app.save(record)

      return e.json(200, {
        success: true,
        id: record.id,
        record: {
          id: record.id,
          course_slug: record.getString('course_slug'),
          module_id: record.getString('module_id'),
          title: record.getString('title'),
          mode: record.getString('mode'),
          script: record.getString('script'),
          avatar: record.get('avatar'),
          style: record.getString('style'),
          duration_seconds: record.getInt('duration_seconds'),
          slides: record.get('slides'),
          created: record.getString('created'),
          updated: record.getString('updated'),
        },
      })
    } catch (err) {
      return e.json(500, { error: err.message || 'Erro ao salvar MagicVideo' })
    }
  },
  $apis.requireAuth(),
)

// 3. CONSULTAR MAGICVIDEO POR CURSO E MÓDULO
routerAdd(
  'GET',
  '/backend/v1/turbo-ai/get-magicvideo',
  (e) => {
    try {
      const query = e.requestInfo().query || {}
      const courseSlug = typeof query.course_slug === 'string' ? query.course_slug.trim() : ''
      const moduleId = typeof query.module_id === 'string' ? query.module_id.trim() : ''

      if (!courseSlug) return e.badRequestError('course_slug é obrigatório')

      let filter = 'course_slug = {:slug}'
      const params = { slug: courseSlug }
      if (moduleId) {
        filter += ' && module_id = {:mod}'
        params.mod = moduleId
      }

      let records = []
      try {
        records = app.findRecordsByFilter('magic_videos', filter, '-created', 1, 0, params)
      } catch (_) {}

      if (!records || records.length === 0) {
        return e.json(200, { success: true, record: null })
      }

      const rec = records[0]
      return e.json(200, {
        success: true,
        record: {
          id: rec.id,
          course_slug: rec.getString('course_slug'),
          course_title: rec.getString('course_title'),
          module_id: rec.getString('module_id'),
          title: rec.getString('title'),
          mode: rec.getString('mode'),
          script: rec.getString('script'),
          avatar: rec.get('avatar'),
          style: rec.getString('style'),
          duration_seconds: rec.getInt('duration_seconds'),
          slides: rec.get('slides'),
          created: rec.getString('created'),
          updated: rec.getString('updated'),
        },
      })
    } catch (err) {
      return e.json(500, { error: err.message || 'Erro ao buscar MagicVideo' })
    }
  },
  $apis.requireAuth(),
)

// 4. GERAR PROMPT DE IMAGEM / SUGESTÃO VISUAL PARA CARROSSEL VIA IA
routerAdd(
  'POST',
  '/backend/v1/turbo-ai/generate-carousel-image-prompt',
  (e) => {
    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')

      const body = e.requestInfo().body || {}
      const slideTopic =
        typeof body.topic === 'string' && body.topic.trim() ? body.topic.trim() : 'Estudos digitais'
      const moduleTitle =
        typeof body.module_title === 'string' ? body.module_title.trim() : 'Módulo de Capacitação'

      // Geração de palavras-chave visuais e imagem curling de alta qualidade
      const safeKeywords =
        slideTopic
          .toLowerCase()
          .replace(/[^a-z0-9\s]/gi, ' ')
          .split(/\s+/)
          .filter((w) => w.length > 2)
          .slice(0, 3)
          .join(' ') || 'education business technology'

      const generatedUrl =
        'https://img.usecurling.com/p/1200/675?q=' +
        encodeURIComponent(safeKeywords) +
        '&sig=' +
        Math.floor(Math.random() * 9000 + 1000)

      return e.json(200, {
        success: true,
        keywords: safeKeywords,
        image_url: generatedUrl,
        caption: 'Ilustração representativa: ' + slideTopic,
      })
    } catch (err) {
      return e.json(500, { error: err.message || 'Erro ao sugerir imagem de carrossel' })
    }
  },
  $apis.requireAuth(),
)

// 5. GERAR IMAGEM IA PARA CAPA DO CURSO, FUNDO OU BANNER (16:9 / PANORÂMICA)
routerAdd(
  'POST',
  '/backend/v1/turbo-ai/generate-course-visual',
  (e) => {
    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')

      const body = e.requestInfo().body || {}
      const targetType = body.type || 'cover' // 'cover' | 'background' | 'module_banner'
      const courseTitle =
        typeof body.course_title === 'string' && body.course_title.trim()
          ? body.course_title.trim()
          : 'Informática Essencial'
      const courseSlug =
        typeof body.course_slug === 'string' && body.course_slug.trim()
          ? body.course_slug.trim()
          : 'domine-informatica'
      const customPrompt =
        typeof body.prompt === 'string' && body.prompt.trim() ? body.prompt.trim() : ''

      let keywords = 'digital workspace modern'
      let width = 1280
      let height = 720

      if (targetType === 'module_banner') {
        width = 1200
        height = 400
        keywords = 'abstract technology gradient'
      } else if (targetType === 'background') {
        width = 1920
        height = 1080
        keywords = 'subtle pattern texture abstract'
      } else {
        // cover
        width = 1280
        height = 720
        keywords = 'computer learning workspace'
      }

      if (customPrompt) {
        const cleanPrompt = customPrompt
          .toLowerCase()
          .replace(/[^a-z0-9\s]/gi, ' ')
          .split(/\s+/)
          .filter((w) => w.length > 2)
          .slice(0, 3)
          .join(' ')
        if (cleanPrompt) keywords = cleanPrompt
      } else if (courseTitle) {
        const titleWords = courseTitle
          .toLowerCase()
          .replace(/[^a-z0-9\s]/gi, ' ')
          .split(/\s+/)
          .filter((w) => w.length > 2)
          .slice(0, 2)
          .join(' ')
        if (titleWords) keywords = titleWords + ' modern'
      }

      const safeKeywords = keywords.slice(0, 50)
      const imageUrl =
        'https://img.usecurling.com/p/' +
        width +
        '/' +
        height +
        '?q=' +
        encodeURIComponent(safeKeywords) +
        '&sig=' +
        Math.floor(Math.random() * 9000 + 1000)

      return e.json(200, {
        success: true,
        type: targetType,
        keywords: safeKeywords,
        image_url: imageUrl,
        caption: 'Visual gerado para ' + courseTitle,
      })
    } catch (err) {
      return e.json(500, { error: err.message || 'Erro ao gerar visual do curso' })
    }
  },
  $apis.requireAuth(),
)
