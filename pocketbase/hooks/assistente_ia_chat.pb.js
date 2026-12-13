/// <reference path="../pb_data/types.d.ts" />
// FRENTE 2 — Rota de chat do agente nativo "Assistente MudarCurso"
// O agente é DEFINIDO em migração (0231_define_assistente_mudarcurso_agent.js,
// $ai.agents.define) e INVOCADO aqui via $ai.agent(slug) — a memória da
// conversa fica no agente (conversation por usuário), não neste hook.
// Contrato da skill skip-cloud/ai-agents: getOrCreateConversation({user_id,
// id, title}) + chat({user_id, conversation_id, message, stream:false});
// a resposta chega em iter.content. Erros tipados: SkipAiConfigError,
// SkipAiAgentsError, SkipAiError.
routerAdd('POST', '/backend/v1/assistente-ia/chat', (e) => {
  try {
    const info = e.requestInfo()
    const body = (info && info.body) || {}
    const message = String(body.message || '').trim()
    if (!message) {
      return e.json(400, { error: 'Mensagem vazia.' })
    }
    if (message.length > 4000) {
      return e.json(400, { error: 'Mensagem muito longa (máx. 4000 caracteres).' })
    }

    const userId = (e.auth && e.auth.id) || 'anonimo'
    const requestedConversationId = String(body.conversation_id || '').trim()

    const conv = $ai.agent('assistente-mudarcurso').getOrCreateConversation({
      user_id: userId,
      id: requestedConversationId || undefined,
      title: message.slice(0, 80),
    })

    const iter = $ai.agent('assistente-mudarcurso').chat({
      user_id: userId,
      conversation_id: conv.id,
      message: message,
      stream: false,
    })

    const reply = String((iter && iter.content) || '').trim()
    if (!reply) {
      return e.json(502, { error: 'O Assistente IA não retornou resposta.' })
    }
    return e.json(200, { reply: reply, conversation_id: conv.id })
  } catch (err) {
    if (err instanceof SkipAiConfigError) {
      return e.json(503, {
        error: 'Assistente IA temporariamente indisponível (configuração ausente).',
      })
    }
    if (err instanceof SkipAiAgentsError) {
      const status = err.status || 500
      return e.json(status, {
        error: status >= 500 ? 'Não foi possível consultar o Assistente IA.' : err.message,
      })
    }
    if (err instanceof SkipAiError) {
      const status = err.status || 502
      return e.json(status, {
        error: status >= 500 ? 'Assistente IA temporariamente indisponível.' : err.message,
      })
    }
    return e.json(500, {
      error: 'Erro interno ao consultar o Assistente IA.',
      details: String(err && err.message ? err.message : err),
    })
  }
})
