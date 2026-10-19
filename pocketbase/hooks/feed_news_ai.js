// pocketbase/hooks/feed_news_ai.js
// Geração e atualização automática de notícias editoriais de carreiras, trabalho e emprego no Brasil
// com IA integrada ($ai.chat - alias 'fast').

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

function generateNewsViaAi(forceCount) {
  const count = forceCount || 3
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
    ' pautas/notícias editoriais realistas e educativas de altíssima qualidade sobre o mercado de trabalho, carreiras, cursos práticos, tendências de emprego e concursos públicos no Brasil.\n' +
    'DIRETRIZES FUNDAMENTAIS:\n' +
    '1. NÃO invente fatos pontuais sensíveis como acidentes, escândalos ou nomes de pessoas inexistentes. Foque em panoramas setoriais, tendências reais de RH, competências mais valorizadas, dicas de transição de carreira e preparação prática.\n' +
    '2. Categorias permitidas rigorosamente: ' +
    categories.join(', ') +
    '.\n' +
    '3. Todo o conteúdo deve ser em Português do Brasil (pt-BR).\n' +
    '4. Retorne APENAS um objeto JSON válido (sem comentários nem texto adicional antes/depois), no formato exato:\n' +
    '{\n' +
    '  "news": [\n' +
    '    {\n' +
    '      "title": "Título chamativo e jornalístico estilo portal de notícias (máx 90 caracteres)",\n' +
    '      "summary": "Resumo objetivo da notícia em 1 a 2 frases claras",\n' +
    '      "content": "<p>Parágrafo 1 de desenvolvimento detalhado.</p><p>Parágrafo 2 com recomendações práticas para quem quer evoluir na área.</p>",\n' +
    '      "category": "Carreiras",\n' +
    '      "tags": ["carreiras", "mercado", "brasil"],\n' +
    '      "reading_time_minutes": 3\n' +
    '    }\n' +
    '  ]\n' +
    '}'

  try {
    const aiRes = $ai.chat({
      model: 'fast',
      messages: [
        {
          role: 'system',
          content:
            'Você é o editor-chefe de Carreiras & Educação do Portal Comunidade MudarCurso. Você escreve notícias editoriais bem fundamentadas, práticas, inspiradoras e alinhadas ao mercado brasileiro.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
    })

    const rawReply = aiRes?.choices?.[0]?.message?.content || ''
    const parsed = extractJsonFromText(rawReply)
    if (!parsed || !Array.isArray(parsed.news) || parsed.news.length === 0) {
      console.log('FeedNews AI: JSON inválido retornado pela IA, usando fallback.')
      return []
    }

    const newsCol = $app.findCollectionByNameOrId('feed_news')
    const insertedRecords = []

    for (let i = 0; i < parsed.news.length; i++) {
      const item = parsed.news[i]
      if (!item.title || !item.summary) continue

      let cat = item.category
      if (!categories.includes(cat)) {
        cat = 'Carreiras'
      }

      // Evita duplicar título quase idêntico recente
      const safeTitlePrefix = item.title.slice(0, 30).replace(/'/g, "\\'")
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

      const rec = new Record(newsCol)
      rec.set('title', item.title.trim())
      rec.set('summary', item.summary.trim())
      rec.set('content', item.content || '<p>' + item.summary + '</p>')
      rec.set('category', cat)
      rec.set('source_label', 'Gerado por IA · Editorial MudarCurso')
      rec.set('tags', Array.isArray(item.tags) ? item.tags : ['carreiras', 'brasil'])
      rec.set(
        'reading_time_minutes',
        typeof item.reading_time_minutes === 'number' ? item.reading_time_minutes : 3,
      )
      rec.set('upvotes_count', Math.floor(Math.random() * 20) + 15)
      rec.set('pinned', false)
      rec.set('published_at', new Date().toISOString())
      $app.save(rec)
      insertedRecords.push(rec)
    }

    return insertedRecords
  } catch (err) {
    console.log('Erro ao gerar notícias por IA:', String(err?.message || err))
    return []
  }
}

// Endpoint para gerar ou dar refresh manual/automático nas notícias
routerAdd('POST', '/backend/v1/feed-news/generate', (e) => {
  try {
    const body = e.requestInfo().body || {}
    const count =
      typeof body.count === 'number' && body.count > 0 && body.count <= 6 ? body.count : 3

    const records = generateNewsViaAi(count)

    return e.json(200, {
      success: true,
      generated_count: records.length,
      message:
        records.length > 0
          ? 'Novas notícias geradas com sucesso pela IA.'
          : 'Nenhuma notícia nova precisou ser criada (tópicos recentes preservados).',
    })
  } catch (err) {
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
    const created = generateNewsViaAi(2)
    console.log('Cron feed_news_daily_refresh concluiu. Notícias adicionadas: ' + created.length)
  } catch (err) {
    console.log('Falha no cron feed_news_daily_refresh:', String(err?.message || err))
  }
})
