// pocketbase/hooks/feed_ai_search.js
// Busca semântica avançada com IA para o feed da comunidade.
// Exclusivo para admin_master (verificado por auth record).
// Interpreta linguagem natural (ex: "posts recentes sobre tráfego pago que engajaram bem")
// e traduz para filtros estruturados, intenção textual e palavras-chave.

routerAdd('POST', '/backend/v1/feed/ai-search', (e) => {
  try {
    const authRecord = e.auth
    if (!authRecord || authRecord.get('role') !== 'admin_master') {
      return e.json(403, {
        success: false,
        error: 'Acesso restrito ao administrador master (admin_master).',
      })
    }

    let body = {}
    try {
      body = e.requestInfo().body || {}
    } catch (_) {
      body = {}
    }

    const query = String(body.query || '').trim()
    if (!query) {
      return e.json(400, {
        success: false,
        error: 'Parâmetro query é obrigatório.',
      })
    }

    function extractJson(raw) {
      if (!raw || typeof raw !== 'string') return null
      let text = raw.trim()
      const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
      if (fenceMatch && fenceMatch[1]) {
        try {
          return JSON.parse(fenceMatch[1].trim())
        } catch (_) {}
      }
      text = text
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim()
      try {
        return JSON.parse(text)
      } catch (_) {}
      const startIdx = text.indexOf('{')
      const endIdx = text.lastIndexOf('}')
      if (startIdx !== -1 && endIdx > startIdx) {
        try {
          return JSON.parse(text.substring(startIdx, endIdx + 1))
        } catch (_) {}
      }
      return null
    }

    let interpretation = null

    try {
      if (typeof $ai !== 'undefined' && typeof $ai.chat === 'function') {
        const prompt = `Você é um assistente de busca semântica para um feed de comunidade educacional (cursos de Marketing, Informática, Concursos, Redação, etc).
Analise a consulta do usuário em linguagem natural e extraia intenções e parâmetros de filtro.
Consulta: "${query}"

Responda ESTRITAMENTE em formato JSON com o seguinte formato:
{
  "keywords": ["termo1", "termo2"],
  "category": "marketing" | "redacao" | "concursos" | "informatica" | "geral" | null,
  "sortBy": "trending" | "top" | "newest" | "relevant",
  "minLikes": 0,
  "timeframe": "all" | "today" | "week" | "month" | "year",
  "explanation": "Explicação curta em português (ex: Busca por tráfego pago com alto engajamento)",
  "chips": ["Tráfego Pago", "Mais Curtidos", "Último Mês"]
}`

        const aiResponse = $ai.chat({
          messages: [
            {
              role: 'system',
              content: 'Você é um motor de busca semântica que retorna apenas JSON puro.',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
        })

        const content = aiResponse?.choices?.[0]?.message?.content || ''
        interpretation = extractJson(content)
      }
    } catch (aiErr) {
      console.warn('[feed_ai_search] Falha na chamada $ai.chat:', aiErr)
    }

    // Fallback inteligente determinístico caso IA não esteja configurada ou retorne vazio
    if (!interpretation) {
      const qLower = query.toLowerCase()
      const chips = []
      let sortBy = 'relevant'
      let category = null
      let minLikes = 0
      let timeframe = 'all'
      const keywords = []

      // Detecção de engajamento
      if (
        qLower.includes('engaj') ||
        qLower.includes('curtid') ||
        qLower.includes('bomb') ||
        qLower.includes('top') ||
        qLower.includes('melhor')
      ) {
        sortBy = 'top'
        minLikes = 5
        chips.push('Alto Engajamento')
      } else if (
        qLower.includes('recent') ||
        qLower.includes('nov') ||
        qLower.includes('hoje') ||
        qLower.includes('ultim')
      ) {
        sortBy = 'newest'
        chips.push('Mais Recentes')
      } else if (
        qLower.includes('popular') ||
        qLower.includes('alta') ||
        qLower.includes('trend')
      ) {
        sortBy = 'trending'
        chips.push('Em Alta')
      }

      // Detecção de categoria
      if (
        qLower.includes('trafego') ||
        qLower.includes('marketing') ||
        qLower.includes('anuncio') ||
        qLower.includes('ads')
      ) {
        category = 'marketing'
        chips.push('Marketing & Tráfego')
        keywords.push('tráfego', 'marketing')
      } else if (
        qLower.includes('redacao') ||
        qLower.includes('enem') ||
        qLower.includes('texto')
      ) {
        category = 'redacao'
        chips.push('Redação')
        keywords.push('redação')
      } else if (
        qLower.includes('concurso') ||
        qLower.includes('edital') ||
        qLower.includes('posse')
      ) {
        category = 'concursos'
        chips.push('Concursos')
        keywords.push('concurso')
      } else if (
        qLower.includes('informatica') ||
        qLower.includes('computador') ||
        qLower.includes('excel') ||
        qLower.includes('digitacao')
      ) {
        category = 'informatica'
        chips.push('Informática')
        keywords.push('informática')
      }

      // Detecção de tempo
      if (qLower.includes('hoje')) {
        timeframe = 'today'
        chips.push('Hoje')
      } else if (qLower.includes('semana')) {
        timeframe = 'week'
        chips.push('Esta Semana')
      } else if (qLower.includes('mes') || qLower.includes('mês')) {
        timeframe = 'month'
        chips.push('Este Mês')
      }

      // Termos soltos
      const words = query
        .split(/\s+/)
        .map((w) => w.replace(/[^\wÀ-ú]/g, ''))
        .filter(
          (w) =>
            w.length > 3 &&
            !['sobre', 'para', 'com', 'mais', 'como', 'onde', 'posts', 'publicacoes'].includes(
              w.toLowerCase(),
            ),
        )

      words.forEach((w) => {
        if (!keywords.includes(w.toLowerCase())) keywords.push(w.toLowerCase())
      })

      if (chips.length === 0) {
        chips.push(`Termo: "${query.slice(0, 30)}"`)
      }

      interpretation = {
        keywords,
        category,
        sortBy,
        minLikes,
        timeframe,
        explanation: `Interpretação semântica de: "${query}"`,
        chips,
      }
    }

    return e.json(200, {
      success: true,
      query,
      interpretation,
    })
  } catch (err) {
    console.error('[feed_ai_search] Erro geral:', err)
    return e.json(500, {
      success: false,
      error: 'Erro interno ao processar busca semântica.',
    })
  }
})
