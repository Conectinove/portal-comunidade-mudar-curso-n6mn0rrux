routerAdd(
  'POST',
  '/backend/v1/assistant/chat',
  (e) => {
    try {
      const body = e.requestInfo().body || {}
      const userId = e.auth?.id
      if (!userId) return e.unauthorizedError('Autenticação necessária')
      const message = typeof body.message === 'string' ? body.message.trim() : ''
      if (!message) return e.badRequestError('Escreva uma mensagem')
      if (message.length > 4000)
        return e.badRequestError('A mensagem deve ter no máximo 4.000 caracteres')

      const history = new Record($app.findCollectionByNameOrId('chat_messages'))
      history.set('user', userId)
      history.set('role', 'user')
      history.set('content', message)
      $app.save(history)

      const conv = $ai.agent('assistente-comunidade').getOrCreateConversation({
        user_id: userId,
        id: body.conversation_id || null,
        title: message.slice(0, 80),
      })
      const iter = $ai.agent('assistente-comunidade').chat({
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
      if (err instanceof SkipAiConfigError)
        return e.json(503, { error: 'Assistente temporariamente indisponível' })
      if (err instanceof SkipAiAgentsError) {
        const status = err.status || 500
        return e.json(status, {
          error: status >= 500 ? 'Não foi possível consultar o assistente' : err.message,
        })
      }
      if (err instanceof SkipAiError) {
        const status = err.status || 502
        return e.json(status, {
          error: status >= 500 ? 'Assistente temporariamente indisponível' : err.message,
        })
      }
      throw err
    }
  },
  $apis.requireAuth(),
)
