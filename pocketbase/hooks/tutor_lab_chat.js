routerAdd(
  'POST',
  '/backend/v1/tutor-lab/chat',
  (e) => {
    try {
      const body = e.requestInfo().body || {}
      const userId = e.auth?.id
      if (!userId) return e.unauthorizedError('Autenticação necessária')

      const message = typeof body.message === 'string' ? body.message.trim() : ''
      if (!message) return e.badRequestError('Escreva uma mensagem ou dúvida para o tutor')
      if (message.length > 4000) {
        return e.badRequestError('A mensagem deve ter no máximo 4.000 caracteres')
      }

      // Contexto de desempenho do próprio aluno (calculado pelo frontend
      // a partir das sessões reais dele) — segue no prompt da mensagem.
      const perf = body.performance_context
      let contextualPrompt = message
      if (typeof perf === 'string' && perf.trim()) {
        contextualPrompt =
          '[Desempenho recente do aluno]\n' +
          perf.trim().slice(0, 1200) +
          '\n\n[Mensagem do aluno]:\n' +
          message
      }

      const conv = $ai.agent('tutor-lab').getOrCreateConversation({
        user_id: userId,
        id: body.conversation_id || null,
        title: message.slice(0, 60),
      })

      const iter = $ai.agent('tutor-lab').chat({
        user_id: userId,
        conversation_id: conv.id,
        message: contextualPrompt,
        stream: true,
      })

      e.response.header().set('Content-Type', 'text/event-stream')
      e.response.header().set('Cache-Control', 'no-cache')
      e.response.header().set('X-Conversation-Id', conv.id)
      return $response.stream(e, iter)
    } catch (err) {
      if (err instanceof SkipAiConfigError) {
        return e.json(503, { error: 'Tutor IA temporariamente indisponível' })
      }
      if (err instanceof SkipAiAgentsError) {
        const status = err.status || 500
        return e.json(status, {
          error: status >= 500 ? 'Não foi possível consultar o Tutor IA' : err.message,
        })
      }
      if (err instanceof SkipAiError) {
        const status = err.status || 502
        return e.json(status, {
          error: status >= 500 ? 'Tutor IA temporariamente indisponível' : err.message,
        })
      }
      throw err
    }
  },
  $apis.requireAuth(),
)

// Histórico da conversa para reabrir o chat com as mensagens anteriores.
routerAdd(
  'GET',
  '/backend/v1/tutor-lab/messages',
  (e) => {
    const userId = e.auth?.id
    if (!userId) return e.unauthorizedError('Autenticação necessária')

    const qp = e.requestInfo().query || {}
    const conversationId = typeof qp.conversation_id === 'string' ? qp.conversation_id : ''
    if (!conversationId) return e.badRequestError('conversation_id é obrigatório')

    try {
      const msgs = $ai
        .agent('tutor-lab')
        .listMessages({ user_id: userId, conversation_id: conversationId })
      return e.json(200, { messages: msgs || [] })
    } catch (err) {
      if (err instanceof SkipAiAgentsError || err instanceof SkipAiError) {
        return e.json(err.status || 500, { error: err.message })
      }
      throw err
    }
  },
  $apis.requireAuth(),
)
