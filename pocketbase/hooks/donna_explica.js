routerAdd(
  'POST',
  '/backend/v1/donna-explica/chat',
  (e) => {
    try {
      const body = e.requestInfo().body || {}
      const userId = e.auth?.id
      if (!userId) return e.unauthorizedError('Autenticação necessária')

      const message = typeof body.message === 'string' ? body.message.trim() : ''
      if (!message) return e.badRequestError('Escreva uma mensagem ou dúvida')
      if (message.length > 4000) {
        return e.badRequestError('A mensagem deve ter no máximo 4.000 caracteres')
      }

      // Contexto da aula / módulo / curso passado pelo frontend
      const lessonTitle = typeof body.lesson_title === 'string' ? body.lesson_title.trim() : ''
      const moduleTitle = typeof body.module_title === 'string' ? body.module_title.trim() : ''
      const courseTitle = typeof body.course_title === 'string' ? body.course_title.trim() : ''
      const lessonContent =
        typeof body.lesson_content === 'string' ? body.lesson_content.trim() : ''

      let contextualPrompt = message
      const contextParts = []
      if (courseTitle) contextParts.push('Curso: ' + courseTitle)
      if (moduleTitle) contextParts.push('Módulo: ' + moduleTitle)
      if (lessonTitle) contextParts.push('Aula Atual: ' + lessonTitle)

      if (contextParts.length > 0) {
        let snippet = ''
        if (lessonContent) {
          // Truncar conteúdo para manter prompt enxuto e rápido
          const cleanSnippet = lessonContent
            .replace(/<[^>]*>?/gm, ' ')
            .replace(/\s+/g, ' ')
            .trim()
          if (cleanSnippet) {
            snippet = '\nResumo do Conteúdo da Aula:\n"' + cleanSnippet.slice(0, 1000) + '"'
          }
        }
        contextualPrompt =
          '[Contexto Pedagógico da Tela]\n' +
          contextParts.join(' | ') +
          snippet +
          '\n\n[Dúvida do Aluno/Usuário]:\n' +
          message
      }

      const conv = $ai.agent('donna-explica').getOrCreateConversation({
        user_id: userId,
        id: body.conversation_id || null,
        title: (lessonTitle ? lessonTitle + ': ' : '') + message.slice(0, 60),
      })

      const iter = $ai.agent('donna-explica').chat({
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
        return e.json(503, { error: 'Donna Explica temporariamente indisponível' })
      }
      if (err instanceof SkipAiAgentsError) {
        const status = err.status || 500
        return e.json(status, {
          error: status >= 500 ? 'Não foi possível consultar Donna Explica' : err.message,
        })
      }
      if (err instanceof SkipAiError) {
        const status = err.status || 502
        return e.json(status, {
          error: status >= 500 ? 'Donna Explica temporariamente indisponível' : err.message,
        })
      }
      throw err
    }
  },
  $apis.requireAuth(),
)
