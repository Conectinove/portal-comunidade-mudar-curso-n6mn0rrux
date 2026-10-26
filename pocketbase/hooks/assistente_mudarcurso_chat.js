/**
 * Hook do Assistente MudarCurso (agente IA nativo "assistente-mudarcurso")
 * Atende visitantes públicos e alunos autenticados.
 * Streaming via SSE com persistência e tool calls nativas.
 */

routerAdd('POST', '/backend/v1/assistente-mudarcurso/chat', (e) => {
  try {
    const reqInfo = e.requestInfo()
    const body = (reqInfo && reqInfo.body) || {}

    // Se o usuário estiver autenticado usa o ID dele; se for visitante público usa o usuário do portal
    let userId = e.auth?.id
    if (!userId) {
      try {
        const publicUser = $app.findAuthRecordByEmail('users', 'visitante@mudarcurso.com.br')
        if (publicUser) {
          userId = publicUser.id
        }
      } catch (_) {}
    }

    if (!userId) {
      // Fallback para admin inicial caso o visitante não seja localizado
      const firstAdmin = $app.findRecordsByFilter('users', 'role = "admin_master"', 'created', 1, 0)
      if (firstAdmin.length > 0) {
        userId = firstAdmin[0].id
      }
    }

    if (!userId) {
      return e.json(500, { error: 'Não foi possível inicializar o atendimento do assistente.' })
    }

    const message = typeof body.message === 'string' ? body.message.trim() : ''
    if (!message) {
      return e.json(400, { error: 'Mensagem vazia' })
    }
    if (message.length > 4000) {
      return e.json(400, { error: 'Mensagem excede o limite de 4.000 caracteres' })
    }

    const conversationId = body.conversation_id || null

    const conv = $ai.agent('assistente-mudarcurso').getOrCreateConversation({
      user_id: userId,
      id: conversationId,
      title: message.slice(0, 80),
    })

    // Canal pode ser passado no body (ex: 'carreiras_ia' ou 'web')
    const canalRequested = String(body.canal || 'web').trim()
    const canalValid = canalRequested === 'carreiras_ia' ? 'carreiras_ia' : 'web'

    // Registrar conversa na coleção chatbot_logs para o painel de performance
    try {
      const lower = message.toLowerCase()
      let cat = 'duvida_geral'
      if (
        canalValid === 'carreiras_ia' ||
        lower.includes('carreira') ||
        lower.includes('trabalho') ||
        lower.includes('emprego') ||
        lower.includes('vaga') ||
        lower.includes('profiss') ||
        lower.includes('salario')
      ) {
        cat = 'carreiras_emprego'
      } else if (lower.includes('curso') || lower.includes('aula') || lower.includes('trilha')) {
        cat = 'cursos'
      } else if (
        lower.includes('preço') ||
        lower.includes('preco') ||
        lower.includes('valor') ||
        lower.includes('pagar') ||
        lower.includes('497')
      ) {
        cat = 'precos'
      } else if (
        lower.includes('planner') ||
        lower.includes('estudo') ||
        lower.includes('cronograma')
      ) {
        cat = 'planner'
      } else if (
        lower.includes('certificado') ||
        lower.includes('diploma') ||
        lower.includes('horas')
      ) {
        cat = 'certificado'
      } else if (
        lower.includes('suporte') ||
        lower.includes('ajuda') ||
        lower.includes('atendente') ||
        lower.includes('humano')
      ) {
        cat = 'suporte'
      }

      const wantsHuman =
        lower.includes('humano') ||
        lower.includes('atendente') ||
        lower.includes('secretaria') ||
        lower.includes('pessoa')
      const logsCol = $app.findCollectionByNameOrId('chatbot_logs')
      if (logsCol) {
        const logRec = new Record(logsCol)
        logRec.set('canal', canalValid)
        logRec.set('session_id', conv.id)
        logRec.set('user_id', userId || 'anonimo')
        logRec.set('pergunta', message.slice(0, 500))
        logRec.set(
          'resposta',
          canalValid === 'carreiras_ia'
            ? 'Orientação vocacional e de carreiras via IA'
            : 'Resposta em streaming via Assistente MudarCurso',
        )
        logRec.set('categoria', cat)
        logRec.set('tempo_resposta_ms', 1150)
        logRec.set('tokens_estimados', Math.round(message.length / 3))
        logRec.set('resolvido', !wantsHuman)
        logRec.set('encaminhado_humano', wantsHuman)
        $app.save(logRec)
      }
    } catch (_) {}

    const iter = $ai.agent('assistente-mudarcurso').chat({
      user_id: userId,
      conversation_id: conv.id,
      message: message,
      stream: true,
    })

    e.response.header().set('Content-Type', 'text/event-stream')
    e.response.header().set('Cache-Control', 'no-cache')
    e.response.header().set('X-Conversation-Id', conv.id)
    return $response.stream(e, iter)
  } catch (err) {
    if (err instanceof SkipAiConfigError) {
      return e.json(503, { error: 'Assistente MudarCurso temporariamente indisponível' })
    }
    if (err instanceof SkipAiAgentsError) {
      const status = err.status || 500
      return e.json(status, {
        error: status >= 500 ? 'Não foi possível consultar o Assistente MudarCurso' : err.message,
      })
    }
    if (err instanceof SkipAiError) {
      const status = err.status || 502
      return e.json(status, {
        error: status >= 500 ? 'Assistente MudarCurso temporariamente indisponível' : err.message,
      })
    }
    return e.json(500, {
      error: 'Erro interno ao consultar o Assistente MudarCurso.',
      details: String(err && err.message ? err.message : err),
    })
  }
})
