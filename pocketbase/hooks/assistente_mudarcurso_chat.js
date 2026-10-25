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
