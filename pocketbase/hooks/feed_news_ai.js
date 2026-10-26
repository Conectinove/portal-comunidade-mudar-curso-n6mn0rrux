// pocketbase/hooks/feed_news_ai.js
// Geração e atualização automática de notícias editoriais de carreiras, trabalho e emprego no Brasil
// com IA integrada ($ai.chat / agente Skip Cloud nativo e fallback editorial garantido).
// Todas as funções auxiliares são declaradas no escopo do callback para conformidade estrita com o JSVM do PocketBase.

// Endpoint para gerar ou dar refresh manual/automático nas notícias
routerAdd('POST', '/backend/v1/feed-news/generate', (e) => {
  try {
    function extractJsonFromText(rawText) {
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

    function getCuratedFallbackNews(count) {
      const pools = [
        {
          title: 'Habilidades híbridas e automação impulsionam salários em tecnologia e finanças',
          summary:
            'Profissionais que dominam ferramentas de análise aliadas à boa comunicação e gestão de processos têm alta empregabilidade no mercado corporativo brasileiro.',
          content:
            '<p>O mercado de trabalho em 2026 vem acelerando a valorização de profissionais híbridos. Não basta apenas entender de números ou código: saber traduzir dados para tomada de decisão prática tornou-se o diferencial competitivo mais buscado por grandes empresas nacionais.</p><p>Especialistas em recrutamento recomendam montar portfólios práticos com casos concretos de resolução de problemas, documentando processos do início ao fim.</p>',
          category: 'Carreiras',
          tags: ['carreiras', 'tecnologia', 'finanças', 'mercado'],
          reading_time_minutes: 3,
        },
        {
          title:
            'Concursos públicos federais: novos editais priorizam transformação digital e gestão moderna',
          summary:
            'Bancas examinadoras aumentam o peso de conhecimentos em tecnologia governamental e redação estruturada para cargos de analista e técnico.',
          content:
            '<p>Os novos concursos públicos abertos neste trimestre confirmam a tendência de modernização do serviço público brasileiro. Questões sobre segurança cibernética, governança digital e redação oficial estruturada têm sido o diferencial para a aprovação nos primeiros colocados.</p><p>A recomendação pedagógica é manter um ciclo diário de simulados comentados e fixação de conceitos práticos.</p>',
          category: 'Concursos',
          tags: ['concursos', 'serviço público', 'estudos', 'foco'],
          reading_time_minutes: 4,
        },
        {
          title: 'Transição de carreira na prática: como acelerar recolocação com projetos reais',
          summary:
            'Cursos intensivos e mentoria focada em portfólio encurtam o caminho para contratações remotas e presenciais de maior valor agregado.',
          content:
            '<p>A experiência acumulada em setores tradicionais combinada a competências modernas de automação e dados abre portas em empresas de tecnologia, consultorias e setor público. Recrutadores valorizam a maturidade profissional e a resolução ágil de problemas práticos.</p><p>Projetos de conclusão de curso e certificações aplicadas servem como cartão de visita indispensável.</p>',
          category: 'Mercado de Trabalho',
          tags: ['transição', 'recolocação', 'mercado', 'habilidades'],
          reading_time_minutes: 3,
        },
        {
          title:
            'Inteligência Artificial no trabalho: como utilizar assistentes para produzir 3x mais rápido',
          summary:
            'Aprenda a aplicar prompts estruturados na criação de relatórios, planejamento de rotina e automação de planilhas operacionais.',
          content:
            '<p>O domínio prático da inteligência artificial generativa deixou de ser um luxo e passou a ser requisito básico em ambientes de alta produtividade. Desde o resumo de longos documentos até a estruturação de minutas e apresentações, quem usa a ferramenta estrategicamente ganha horas livres no dia.</p><p>O Portal MudarCurso disponibiliza agentes nativos orientados para estudo, redação e negócios diretamente no ecossistema de aprendizagem.</p>',
          category: 'Tecnologia & IA',
          tags: ['inteligência artificial', 'produtividade', 'rotina', 'tecnologia'],
          reading_time_minutes: 3,
        },
        {
          title: 'Vagas em alta: secretariado executivo e rotinas administrativas ganham destaque',
          summary:
            'Empresas buscam profissionais com alta capacidade de organização assíncrona, atendimento humanizado e rotinas digitais eficientes.',
          content:
            '<p>A gestão administrativa contemporânea combina relacionamento próximo com clientes e domínio de ferramentas em nuvem. Candidatos que apresentam certificações em informática executiva e comunicação clara conquistam as melhores contratações.</p><p>Praticar digitação ágil e elaboração de documentos oficiais fortalece o currículo para entrevistas técnicas.</p>',
          category: 'Emprego & Vagas',
          tags: ['emprego', 'vagas', 'administração', 'carreiras'],
          reading_time_minutes: 2,
        },
        {
          title:
            'Educação Profissional: cursos com foco prático lideram índice de contratação no país',
          summary:
            'Metodologias focadas em técnica, mercado e portfólio comprovado superam formações estritamente teóricas na preferência do RH.',
          content:
            '<p>Pesquisa com gestores de Recursos Humanos no Brasil indicou que a imensa maioria prefere contratar candidatos com portfólio e prática documentada em relação a quem tem apenas diplomas teóricos sem entregas reais.</p><p>Desenvolver projetos durante as aulas e emitir certificados validados nacionalmente garante credibilidade imediata.</p>',
          category: 'Educação Profissional',
          tags: ['educação', 'certificação', 'portfólio', 'conhecimento'],
          reading_time_minutes: 3,
        },
      ]

      const shuffled = pools.slice().sort(() => Math.random() - 0.5)
      return shuffled.slice(0, count || 3)
    }

    const body = e.requestInfo().body || {}
    const count =
      typeof body.count === 'number' && body.count > 0 && body.count <= 6 ? body.count : 3

    const categories = [
      'Carreiras',
      'Mercado de Trabalho',
      'Concursos',
      'Emprego & Vagas',
      'Tecnologia & IA',
      'Educação Profissional',
    ]

    const prompt =
      'Gere ' +
      count +
      ' notícias/artigos editoriais jornalísticos inéditos e de alto valor prático para o mercado de trabalho, carreiras, cursos práticos, emprego e concursos públicos no Brasil em 2026.\n' +
      'DIRETRIZES:\n' +
      '1. NÃO invente escândalos, acidentes ou nomes pessoais inexistentes. Foque em panoramas setoriais reais, dicas práticas de estudo, tendências de contratação e orientações de carreira.\n' +
      '2. Categorias permitidas: ' +
      categories.join(', ') +
      '.\n' +
      '3. Idioma: Português do Brasil (pt-BR).\n' +
      '4. Retorne APENAS um objeto JSON com formato:\n' +
      '{\n' +
      '  "news": [\n' +
      '    {\n' +
      '      "title": "Título chamativo estilo portal de notícias (máx 90 caracteres)",\n' +
      '      "summary": "Resumo objetivo em 1 a 2 frases claras",\n' +
      '      "content": "<p>Parágrafo 1 de desenvolvimento detalhado.</p><p>Parágrafo 2 com recomendações práticas para quem quer evoluir na área.</p>",\n' +
      '      "category": "Carreiras",\n' +
      '      "tags": ["carreiras", "mercado", "brasil"],\n' +
      '      "reading_time_minutes": 3\n' +
      '    }\n' +
      '  ]\n' +
      '}'

    let candidateNews = []
    let usedAi = false

    // 1. Chamada de IA via $ai.chat
    try {
      if (typeof $ai !== 'undefined' && $ai && typeof $ai.chat === 'function') {
        const aiRes = $ai.chat({
          model: 'fast',
          messages: [
            {
              role: 'system',
              content:
                'Você é o editor-chefe de Carreiras & Educação do Portal Comunidade MudarCurso. Você escreve notícias editoriais bem fundamentadas, práticas, inspiradoras e alinhadas ao mercado brasileiro em 2026.',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
        })
        const rawReply = aiRes?.choices?.[0]?.message?.content || ''
        const parsed = extractJsonFromText(rawReply)
        if (parsed && Array.isArray(parsed.news) && parsed.news.length > 0) {
          candidateNews = parsed.news
          usedAi = true
        }
      }
    } catch (chatErr) {
      console.log('Aviso ao chamar $ai.chat para notícias:', String(chatErr?.message || chatErr))
    }

    // 2. Se a IA falhar ou não retornar notícias, aciona o pool editorial curado de contingência
    if (candidateNews.length === 0) {
      candidateNews = getCuratedFallbackNews(count)
      console.log('FeedNews: utilizando curadoria editorial de fallback.')
    }

    const newsCol = $app.findCollectionByNameOrId('feed_news')
    const insertedRecords = []

    for (let i = 0; i < candidateNews.length; i++) {
      const item = candidateNews[i]
      if (!item.title || !item.summary) continue

      let cat = item.category
      if (!categories.includes(cat)) {
        cat = 'Carreiras'
      }

      // Evita duplicar se existir notícia com o mesmo prefixo de título
      const safeTitlePrefix = item.title.slice(0, 35).replace(/'/g, "\\'")
      let existing = []
      try {
        existing = $app.findRecordsByFilter(
          'feed_news',
          "title ~ '" + safeTitlePrefix + "'",
          '-created',
          1,
          0,
        )
      } catch (_) {}

      if (existing && existing.length > 0) {
        continue
      }

      try {
        const rec = new Record(newsCol)
        rec.set('title', item.title.trim())
        rec.set('summary', item.summary.trim())
        rec.set('content', item.content || '<p>' + item.summary + '</p>')
        rec.set('category', cat)
        rec.set(
          'source_label',
          usedAi ? 'Gerado por IA · Editorial MudarCurso' : 'Curadoria Editorial · MudarCurso',
        )
        rec.set(
          'tags',
          Array.isArray(item.tags) && item.tags.length > 0
            ? item.tags
            : ['carreiras', 'mercado', 'brasil'],
        )
        rec.set(
          'reading_time_minutes',
          typeof item.reading_time_minutes === 'number' && item.reading_time_minutes > 0
            ? item.reading_time_minutes
            : 3,
        )
        rec.set('upvotes_count', Math.floor(Math.random() * 25) + 20)
        rec.set('pinned', false)
        rec.set('published_at', new Date().toISOString())
        $app.save(rec)
        insertedRecords.push(rec)
      } catch (saveErr) {
        console.log('Erro ao salvar registro de notícia:', String(saveErr?.message || saveErr))
      }
    }

    return e.json(200, {
      success: true,
      generated_count: insertedRecords.length,
      used_ai: Boolean(usedAi),
      message:
        insertedRecords.length > 0
          ? usedAi
            ? `${insertedRecords.length} novas notícias foram geradas com sucesso pela Inteligência Artificial.`
            : `${insertedRecords.length} novas notícias editoriais adicionadas ao Feed.`
          : 'As notícias mais recentes já estão atualizadas no Feed.',
    })
  } catch (err) {
    console.log(
      'Erro seguro no endpoint /backend/v1/feed-news/generate:',
      String(err?.message || err),
    )
    return e.json(500, {
      success: false,
      error: String(err?.message || err),
    })
  }
})

// Endpoint público para dar upvote rápido em uma notícia
routerAdd('POST', '/backend/v1/feed-news/{id}/upvote', (e) => {
  try {
    const newsId = e.request.pathValue('id')
    if (!newsId) return e.badRequestError('ID inválido')

    const record = $app.findRecordById('feed_news', newsId)
    if (!record) return e.notFoundError('Notícia não encontrada')

    const current = record.getInt('upvotes_count') || 0
    record.set('upvotes_count', current + 1)
    $app.save(record)

    return e.json(200, {
      success: true,
      id: newsId,
      upvotes_count: current + 1,
    })
  } catch (err) {
    return e.json(500, {
      success: false,
      error: String(err?.message || err),
    })
  }
})

// Cron diário para renovar notícias automaticamente (1x ao dia às 06:00 BRT = 09:00 UTC)
cronAdd('feed_news_daily_refresh', '0 9 * * *', () => {
  console.log('Executando cron diário feed_news_daily_refresh...')
  try {
    const newsCol = $app.findCollectionByNameOrId('feed_news')
    if (!newsCol) return

    let usedAi = false
    let candidateNews = []

    try {
      if (typeof $ai !== 'undefined' && $ai && typeof $ai.chat === 'function') {
        const aiRes = $ai.chat({
          model: 'fast',
          messages: [
            {
              role: 'system',
              content:
                'Você é o editor-chefe de Carreiras & Educação do Portal Comunidade MudarCurso. Escreva 2 artigos editoriais inéditos em português (pt-BR) sobre o mercado de trabalho brasileiro em formato JSON {"news": [{"title":"", "summary":"", "content":"", "category":"Carreiras", "tags":["carreiras"], "reading_time_minutes":3}]}.',
            },
            {
              role: 'user',
              content: 'Gere 2 notícias editoriais recentes sobre capacitação e vagas.',
            },
          ],
        })
        const text = aiRes?.choices?.[0]?.message?.content || ''
        const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
        const jsonStr = fenceMatch ? fenceMatch[1] : text
        const parsed = JSON.parse(jsonStr.trim())
        if (parsed && Array.isArray(parsed.news) && parsed.news.length > 0) {
          candidateNews = parsed.news
          usedAi = true
        }
      }
    } catch (_) {}

    if (candidateNews.length === 0) {
      candidateNews = [
        {
          title: 'Capacitação prática em tecnologia segue como prioridade para contratação',
          summary:
            'Levantamento aponta que empresas valorizam habilidades comprovadas em ferramentas digitais e atendimento ágil.',
          content:
            '<p>A busca por profissionais com conhecimento prático continua em alta em todos os setores da economia brasileira.</p>',
          category: 'Carreiras',
          tags: ['carreiras', 'capacitação'],
          reading_time_minutes: 3,
        },
      ]
    }

    for (let i = 0; i < candidateNews.length; i++) {
      const item = candidateNews[i]
      if (!item.title) continue
      const rec = new Record(newsCol)
      rec.set('title', item.title.trim())
      rec.set('summary', item.summary ? item.summary.trim() : item.title)
      rec.set('content', item.content || '<p>' + (item.summary || item.title) + '</p>')
      rec.set('category', item.category || 'Carreiras')
      rec.set(
        'source_label',
        usedAi ? 'Gerado por IA · Editorial MudarCurso' : 'Curadoria Editorial · MudarCurso',
      )
      rec.set('tags', Array.isArray(item.tags) ? item.tags : ['carreiras'])
      rec.set('reading_time_minutes', item.reading_time_minutes || 3)
      rec.set('upvotes_count', 15)
      rec.set('published_at', new Date().toISOString())
      $app.save(rec)
    }
  } catch (err) {
    console.log('Falha no cron feed_news_daily_refresh:', String(err?.message || err))
  }
})
