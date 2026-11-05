/**
 * Integração CRM ao Feed MudarCurso
 *
 * Rota:
 *   POST /backend/v1/crm/feed-event
 *   Dispara eventos do Feed para o motor do CRM respeitando toggles ativos em crm_integrations
 *   e gravando o resultado detalhado em crm_logs:
 *     - cta_lead / feed_lead_cta: lead capturado via CTA do post
 *     - post_publicado / novo_post: novo post publicado na comunidade
 *     - post_viral / post_relevante: post que ultrapassa limiar de engajamento (curtidas/comentários)
 *     - comentario_cta: comentário recebido em post de CTA / conversão
 *     - marco_membro: membro atinge marco (ex.: 10º post, 100 curtidas)
 *     - perfil_visitado: perfil de autor/aluno visualizado
 *     - convite_compartilhado: convite/indicação compartilhada a partir do feed
 *     - inatividade_detectada / engajamento_reativacao: membro sem atividade há X dias interagindo
 *     - inscricao_post: inscrição/matrícula com origem rastreada no post
 *
 * Regras estritas PocketBase v0.23:
 *   - Zero top-level functions chamadas dentro de callbacks (todas inline)
 *   - Falha silenciosa para não travar o usuário
 */

routerAdd('POST', '/backend/v1/crm/feed-event', (c) => {
  try {
    const reqInfo = c.requestInfo()
    const body = (reqInfo && reqInfo.body) || {}

    const actionType = String(body.action_type || '').trim()
    const postId = String(body.post_id || '').trim()
    const email = String(body.email || '').trim()
    const nome = String(body.nome || body.name || '').trim()
    const phone = String(body.phone || body.whatsapp || '').trim()
    const postTitle = String(body.post_title || '').trim()
    const userId = String(body.user_id || '').trim()
    const metadata = body.metadata && typeof body.metadata === 'object' ? body.metadata : {}

    if (!actionType) {
      return c.json(400, { success: false, error: 'action_type obrigatorio' })
    }

    // Mapeamento para o event_type correspondente no CRM
    let crmEventType = 'lead_novo'
    if (actionType === 'cta_lead' || actionType === 'feed_lead_cta') {
      crmEventType = 'lead_novo'
    } else if (actionType === 'post_publicado' || actionType === 'novo_post') {
      crmEventType = 'post_publicado'
    } else if (actionType === 'post_viral' || actionType === 'post_relevante') {
      crmEventType = 'post_viral'
    } else if (actionType === 'comentario_cta') {
      crmEventType = 'comentario_cta'
    } else if (actionType === 'marco_membro') {
      crmEventType = 'marco_membro'
    } else if (actionType === 'perfil_visitado') {
      crmEventType = 'perfil_visitado'
    } else if (actionType === 'convite_compartilhado' || actionType === 'post_compartilhado') {
      crmEventType = 'convite_compartilhado'
    } else if (actionType === 'inatividade_detectada' || actionType === 'engajamento_reativacao') {
      crmEventType = 'inatividade_detectada'
    } else if (actionType === 'inscricao_post') {
      crmEventType = 'venda'
    } else {
      crmEventType = actionType
    }

    // Montar payload estruturado para envio ao /backend/v1/crm/dispatch
    const payloadData = {
      id: userId || 'feed_user_' + Date.now(),
      nome: nome || 'Membro do Feed',
      email: email,
      whatsapp: phone,
      post_id: postId,
      post_titulo: postTitle,
      origem: 'feed_comunidade',
      utm_source: 'feed_comunidade',
      utm_medium: actionType,
      utm_campaign: postId ? 'post_' + postId : 'feed_geral',
      action_type: actionType,
      evento: crmEventType,
      data: new Date().toISOString(),
      // Contexto extra rico
      engagement_likes: metadata.likes !== undefined ? Number(metadata.likes) : undefined,
      engagement_comments: metadata.comments !== undefined ? Number(metadata.comments) : undefined,
      milestone_title: metadata.milestone_title || undefined,
      milestone_level: metadata.milestone_level || undefined,
      days_inactive:
        metadata.days_inactive !== undefined ? Number(metadata.days_inactive) : undefined,
      visited_profile_id: metadata.visited_profile_id || undefined,
      referral_code: metadata.referral_code || undefined,
      segmento_id: metadata.segmento_id || undefined,
      segmento_nome: metadata.segmento_nome || undefined,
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
