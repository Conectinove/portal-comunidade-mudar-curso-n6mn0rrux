// Chat com o agente nativo "Assistente Pedagógico de Criação de Aulas"
// (slug: assistente-pedagogico-aulas) — usado pelo Segundo Cérebro · MagicAuthor
// em /comunidade/sala-de-aula. Segue o padrão de tutor_lab_chat.js (SSE).
routerAdd(
  'POST',
  '/backend/v1/magic-author/agent/chat',
  (e) => {
    try {
      const body = e.requestInfo().body || {}
      const userId = e.auth?.id
      if (!userId) return e.unauthorizedError('Autenticação necessária')

      const message = typeof body.message === 'string' ? body.message.trim() : ''
      if (!message) {
        return e.badRequestError('Descreva o que você quer criar para o MagicAuthor')
      }
      if (message.length > 6000) {
        return e.badRequestError('A mensagem deve ter no máximo 6.000 caracteres')
      }

      // Contexto do portal (curso/trilha/padrão pedagógico) montado pelo
      // frontend e anexado à mensagem, como no tutor_lab_chat.js.
      const ctx = typeof body.context === 'string' ? body.context.trim() : ''
      let contextualPrompt = message
      if (ctx) {
        contextualPrompt =
          '[Contexto do portal]\n' + ctx.slice(0, 4000) + '\n\n[Pedido do usuário]:\n' + message
      }

      const conv = $ai.agent('assistente-pedagogico-aulas').getOrCreateConversation({
        user_id: userId,
        id: body.conversation_id || null,
        title: message.slice(0, 60),
      })

      const iter = $ai.agent('assistente-pedagogico-aulas').chat({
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
        return e.json(503, { error: 'Assistente Pedagógico temporariamente indisponível' })
      }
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

// Histórico da conversa — reabrir o Segundo Cérebro mantém o chat.
routerAdd(
  'GET',
  '/backend/v1/magic-author/agent/messages',
  (e) => {
    const userId = e.auth?.id
    if (!userId) return e.unauthorizedError('Autenticação necessária')

    const qp = e.requestInfo().query || {}
    const conversationId = typeof qp.conversation_id === 'string' ? qp.conversation_id : ''
    if (!conversationId) return e.badRequestError('conversation_id é obrigatório')

    try {
      const msgs = $ai
        .agent('assistente-pedagogico-aulas')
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
