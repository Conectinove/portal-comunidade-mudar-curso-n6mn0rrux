/**
 * Integração CRM ao Feed MudarCurso
 *
 * Rota:
 *   POST /backend/v1/crm/feed-event
 *   Dispara eventos do Feed para o motor do CRM respeitando toggles ativos em crm_integrations
 *   e gravando o resultado detalhado em crm_logs:
 *     - feed_lead_cta: lead capturado via CTA do post (e-mail cadastrado no rodapé do artigo)
 *     - feed_post_relevante: post com alto engajamento ou publicado por autor de destaque
 *     - feed_engajamento_reativacao: interação de usuário que estava inativo (memória quente)
 *     - feed_inscricao_post: inscrição/matrícula com origem rastreada no post
 *
 * Regras estritas PocketBase v0.23:
 *   - Zero top-level functions chamadas dentro de callbacks (todas inline)
 *   - Falha silenciosa para não travar o usuário
 */

routerAdd('POST', '/backend/v1/crm/feed-event', (c) => {
  try {
    const reqInfo = c.requestInfo()
    const body = (reqInfo && reqInfo.body) || {}

    const actionType = String(body.action_type || '').trim() // 'cta_lead' | 'post_relevante' | 'engajamento_reativacao' | 'inscricao_post'
    const postId = String(body.post_id || '').trim()
    const email = String(body.email || '').trim()
    const nome = String(body.nome || body.name || '').trim()
    const phone = String(body.phone || body.whatsapp || '').trim()
    const postTitle = String(body.post_title || '').trim()
    const userId = String(body.user_id || '').trim()

    if (!actionType) {
      return c.json(400, { success: false, error: 'action_type obrigatorio' })
    }

    // Mapeamento para o event_type correspondente no CRM
    let crmEventType = 'lead_novo'
    if (actionType === 'cta_lead') {
      crmEventType = 'lead_novo'
    } else if (actionType === 'post_relevante') {
      crmEventType = 'post_publicado'
    } else if (actionType === 'engajamento_reativacao') {
      crmEventType = 'lead_qualificado'
    } else if (actionType === 'inscricao_post') {
      crmEventType = 'venda'
    }

    // Montar payload estruturado para envio ao /backend/v1/crm/dispatch
    const payloadData = {
      id: userId || 'feed_lead_' + Date.now(),
      nome: nome || 'Lead Feed Comunidade',
      email: email,
      whatsapp: phone,
      post_id: postId,
      post_titulo: postTitle,
      origem: 'feed_comunidade_cta',
      utm_source: 'feed_post',
      utm_medium: actionType,
      utm_campaign: postId ? 'post_' + postId : 'feed_geral',
      action_type: actionType,
      data: new Date().toISOString(),
    }

    // Despachar localmente para a rota central de CRM (que valida toggles e grava crm_logs)
    let dispatchRes = null
    try {
      dispatchRes = $http.send({
        url: 'http://127.0.0.1:8090/backend/v1/crm/dispatch',
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          event_type: crmEventType,
          payload: payloadData,
        }),
        timeout: 10,
      })
    } catch (httpErr) {
      console.warn('[CRM Feed Event] Falha ao despachar para /backend/v1/crm/dispatch:', httpErr)
    }

    return c.json(200, {
      success: true,
      event_type: crmEventType,
      action_type: actionType,
      dispatched: dispatchRes ? dispatchRes.statusCode === 200 : false,
    })
  } catch (err) {
    console.error('[CRM Feed Event] Erro no handler:', err)
    return c.json(500, { success: false, error: String(err) })
  }
})
