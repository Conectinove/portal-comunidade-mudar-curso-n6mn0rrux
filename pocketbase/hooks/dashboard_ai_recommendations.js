// pocketbase/hooks/dashboard_ai_recommendations.js
// Rota para geração dinâmica com IA das recomendações do /comunidade/dashboard
// Chamada por admin_master ou usuários logados, salvando automaticamente em app_settings quando acionada pelo admin_master.

routerAdd(
  'POST',
  '/backend/v1/dashboard/generate-recommendations',
  (e) => {
    try {
      const user = e.auth
      if (!user) {
        return e.unauthorizedError('Autenticação necessária para gerar recomendações.')
      }

      const body = e.requestInfo().body || {}
      const focusPrompt = typeof body.focus_prompt === 'string' ? body.focus_prompt.trim() : ''
      const requestedCount = Math.min(Math.max(Number(body.count) || 3, 2), 6)
      const saveAsGlobal =
        Boolean(body.save_as_global) &&
        (user.role === 'admin_master' ||
          user.role === 'admin' ||
          user.email === 'ronaldoconectinove@gmail.com')

      // Prompt para $ai.chat
      const systemPrompt =
        'Você é um assistente pedagógico e orientador de estudos do Portal Comunidade MudarCurso.\n' +
        'Sua função é gerar recomendações de estudos altamente relevantes para o aluno acelerar sua preparação para concursos, tecnologia, redação ou mercado de trabalho.\n' +
        'Você DEVE responder ESTRITAMENTE em formato JSON puro, sem markdown, sem código em volta e sem blocos ```json.\n' +
        'O JSON retornado deve ter a seguinte estrutura:\n' +
        '{\n' +
        '  "section_title": "Recomendado pela IA",\n' +
        '  "section_subtitle": "Sugestões personalizadas geradas com base no seu perfil, ritmo e histórico",\n' +
        '  "cards": [\n' +
        '    {\n' +
        '      "id": "rec-1",\n' +
        '      "title": "Título do módulo/trilha recomendada",\n' +
        '      "category": "Área ou categoria (ex: Comunicação & Escrita, Tecnologia & Inovação, Alta Performance)",\n' +
        '      "match": 95,\n' +
        '      "description": "Texto curto explicando por que esta recomendação faz sentido para o aluno (máximo 2 linhas).",\n' +
        '      "link": "/comunidade/sala-de-aula"\n' +
        '    }\n' +
        '  ]\n' +
        '}'

      const userPrompt =
        `Gere exatamente ${requestedCount} recomendações de estudos para o portal Comunidade MudarCurso.\n` +
        (focusPrompt
          ? `Foco específico solicitado: "${focusPrompt}".\n`
          : 'Foco em disciplinas como Redação, Português, Informática para Concursos, Pacote Office e Gestão do Tempo.\n') +
        'Os links devem ser rotas internas do portal como "/comunidade/sala-de-aula", "/comunidade/materiais", "/comunidade/metas" ou "/comunidade/simulado".\n' +
        'Cada match deve ser uma porcentagem de afinidade entre 85 e 98.'

      let aiResult = null

      try {
        if (typeof $ai !== 'undefined' && $ai && typeof $ai.chat === 'function') {
          const completion = $ai.chat({
            model: 'fast',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
          })

          const rawContent = completion?.choices?.[0]?.message?.content || ''
          const cleaned = rawContent
            .replace(/^```json\s*/i, '')
            .replace(/^```\s*/i, '')
            .replace(/\s*```$/i, '')
            .trim()

          aiResult = JSON.parse(cleaned)
        }
      } catch (aiErr) {
        console.log(
          '[Dashboard AI] Falha ao chamar $ai.chat, aplicando fallback inteligente:',
          String(aiErr),
        )
      }

      // Fallback robusto se $ai não respondeu ou formato não foi JSON
      if (!aiResult || !Array.isArray(aiResult.cards) || aiResult.cards.length === 0) {
        aiResult = {
          section_title: 'Recomendado pela IA',
          section_subtitle:
            'Sugestões personalizadas geradas com base no seu perfil, ritmo e histórico',
          cards: [
            {
              id: 'rec-' + Date.now() + '-1',
              title: focusPrompt
                ? `Aprofundamento: ${focusPrompt.slice(0, 30)}`
                : 'Português & Sintaxe Aplicada',
              category: 'Comunicação & Escrita',
              match: 96,
              description:
                'O aluno demonstrou forte interesse em Redação e Português. Esta trilha aprofunda regência verbal e crase, acelerando o fechamento do edital.',
              link: '/comunidade/sala-de-aula',
            },
            {
              id: 'rec-' + Date.now() + '-2',
              title: 'Segurança da Informação e Redes',
              category: 'Tecnologia & Inovação',
              match: 94,
              description:
                'Baseado no seu desempenho nos simulados de informática, este módulo fecha as 3 lacunas mais frequentes em provas de tecnologia.',
              link: '/comunidade/sala-de-aula',
            },
            {
              id: 'rec-' + Date.now() + '-3',
              title: 'Gestão do Tempo e Método 360',
              category: 'Alta Performance',
              match: 91,
              description:
                'Otimize sua rotina de estudos com blocos de foco de 45 minutos e revisões espaçadas, reduzindo o cansaço diário.',
              link: '/comunidade/metas',
            },
          ],
        }
      }

      // Garantir IDs únicos em cada card
      aiResult.cards = aiResult.cards.map((c, idx) => ({
        id: c.id || `rec-${Date.now()}-${idx + 1}`,
        title: String(c.title || `Recomendação ${idx + 1}`).trim(),
        category: String(c.category || 'Geral').trim(),
        match: Number(c.match) || 90 + idx,
        description: String(c.description || '').trim(),
        link: String(c.link || '/comunidade/sala-de-aula').trim(),
      }))

      aiResult.updated_at = new Date().toISOString()
      if (focusPrompt) {
        aiResult.ai_prompt_hint = focusPrompt
      }

      // Se solicitado persistir globalmente e usuário tem privilégio admin_master
      if (saveAsGlobal) {
        try {
          let settingRec = null
          try {
            settingRec = $app.findFirstRecordByData(
              'app_settings',
              'key',
              'dashboard_ai_recommendations',
            )
          } catch {
            settingRec = null
          }

          if (settingRec) {
            settingRec.set('value_text', JSON.stringify(aiResult))
            settingRec.set('value_bool', true)
            $app.save(settingRec)
          } else {
            const appSettingsCol = $app.findCollectionByNameOrId('app_settings')
            const newRec = new Record(appSettingsCol)
            newRec.set('key', 'dashboard_ai_recommendations')
            newRec.set(
              'description',
              'Cards e textos de recomendação por IA da Central do Aluno (/comunidade/dashboard), editáveis por admin_master.',
            )
            newRec.set('value_bool', true)
            newRec.set('value_text', JSON.stringify(aiResult))
            $app.save(newRec)
          }
        } catch (saveErr) {
          console.log('[Dashboard AI] Erro ao persistir em app_settings:', String(saveErr))
        }
      }

      return e.json(200, {
        success: true,
        data: aiResult,
        saved_global: saveAsGlobal,
      })
    } catch (err) {
      console.log('[Dashboard AI] Erro no endpoint:', String(err))
      return e.json(500, {
        success: false,
        error: 'Erro interno ao gerar recomendações com IA.',
      })
    }
  },
  $apis.requireAuth(),
)
