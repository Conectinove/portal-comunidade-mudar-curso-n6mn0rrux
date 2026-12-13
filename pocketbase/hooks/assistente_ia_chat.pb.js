/// <reference path="../pb_data/types.d.ts" />
// FRENTE 2 — Rota de chat do agente nativo "Assistente MudarCurso"
// O agente é DEFINIDO em migração (0231_define_assistente_mudarcurso_agent.js,
// $ai.agents.define) e INVOCADO aqui via $ai.agent(slug).chat — a memória da
// conversa fica no agente (thread por usuário), não neste hook.
routerAdd('POST', '/backend/v1/assistente-ia/chat', (e) => {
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
  const threadId = String(body.thread_id || 'default').slice(0, 120)

  let raw = null
  try {
    raw = $ai.agent('assistente-mudarcurso').chat({
      user_id: userId,
      thread_id: threadId,
      message: message,
    })
  } catch (err) {
    return e.json(500, { error: 'Falha ao consultar o Assistente IA: ' + err })
  }

  let reply = ''
  if (raw) {
    if (typeof raw === 'string') reply = raw
    else
      reply =
        raw.reply ||
        raw.message ||
        raw.content ||
        raw.text ||
        raw.response ||
        (raw.data && (raw.data.reply || raw.data.message || raw.data.content)) ||
        ''
  }
  if (!reply) {
    return e.json(502, { error: 'O Assistente IA não retornou resposta.' })
  }
  return e.json(200, { reply: String(reply), thread_id: threadId })
})
