// Cancelamento da assinatura Premium via Asaas.
// Rota: POST /backend/v1/asaas/premium-cancel
// Body: { subscription_id?: string, user_id?: string (admin apenas) }
// O id da assinatura Asaas fica no mapeamento app_settings key = "premium_sub_" + id
// (gravado por asaas_premium_subscription.js). O cancelamento desativa a assinatura
// no Asaas (DELETE /subscriptions/{id}), rebaixa o usuário para 'estudante' (mesmo
// role usado pelo webhook em inadimplência) e envia e-mail de confirmação.
routerAdd(
  'POST',
  '/backend/v1/asaas/premium-cancel',
  (e) => {
    const auth = e.auth
    if (!auth) return e.unauthorizedError('Autenticação necessária')

    const body = e.requestInfo().body || {}
    const callerRole = (auth.getString('role') || '').trim()
    const isAdmin = callerRole === 'admin_master' || callerRole === 'admin'
    const bodySubId = String(body.subscription_id || '').trim()

    // Resolves o usuário-alvo: admin pode cancelar a de outro; assinante só a própria.
    let targetUserId = ''
    if (body.user_id && isAdmin) targetUserId = String(body.user_id)
    else targetUserId = auth.id

    let targetUser = null
    try {
      targetUser = $app.findRecordById('users', targetUserId)
    } catch (_) {
      return e.badRequestError('Usuário não encontrado')
    }

    // Localiza o mapeamento ativo da assinatura. Prioriza o id informado; senão,
    // varre os mapeamentos premium_sub_* do usuário.
    let mapRec = null
    let subscriptionId = bodySubId
    let mapData = {}
    try {
      const all = $app.findRecordsByFilter(
        'app_settings',
        'key ~ "premium_sub_"',
        '-created',
        200,
        0,
      )
      for (const m of all) {
        let data = {}
        try {
          data = JSON.parse(m.getString('value_text') || '{}')
        } catch (_) {}
        const activeLike = data.status === 'active' || data.status === 'pending'
        const matchesUser = data.user_id === targetUserId
        const matchesSub = bodySubId && m.getString('key') === 'premium_sub_' + bodySubId
        if (
          (matchesSub || (!bodySubId && matchesUser && activeLike)) &&
          (matchesSub || activeLike)
        ) {
          mapRec = m
          mapData = data
          subscriptionId = m.getString('key').replace('premium_sub_', '')
          break
        }
      }
    } catch (scanErr) {
      console.warn('[premium-cancel] Erro ao varrear mapeamentos:', scanErr)
    }

    let asaasApiKey = ($os.getenv('ASAAS_API_KEY') || '').trim()
    let asaasEnv = ($os.getenv('ASAAS_ENV') || 'production').trim()
    let asaasBaseUrl =
      asaasEnv === 'sandbox' ? 'https://sandbox.asaas.com/api/v3' : 'https://api.asaas.com/v3'
    if (!asaasApiKey || asaasApiKey.length < 10) {
      try {
        const records = $app.findRecordsByFilter('asaas_config', "id != ''", 'key', 10, 0)
        for (const rec of records) {
          const k = rec.getString('key')
          const v = rec.getString('value')
          if (k === 'api_key' && (!asaasApiKey || asaasApiKey.length < 10)) asaasApiKey = v.trim()
          if (k === 'environment') asaasEnv = v.trim()
          if (k === 'api_base_url' && v.trim()) asaasBaseUrl = v.trim()
        }
      } catch (_) {}
    }

    // 1. Cancelar no Asaas (se houver id e chave configurada)
    let asaasCancelled = false
    let asaasError = ''
    if (subscriptionId && asaasApiKey && asaasApiKey.length > 10) {
      try {
        const res = $http.send({
          url: asaasBaseUrl + '/subscriptions/' + encodeURIComponent(subscriptionId),
          method: 'DELETE',
          headers: { access_token: asaasApiKey },
          timeout: 20,
        })
        if (res.statusCode >= 200 && res.statusCode < 300) {
          asaasCancelled = true
        } else {
          asaasError =
            (res.json && res.json.errors && res.json.errors[0] && res.json.errors[0].description) ||
            'HTTP ' + res.statusCode
          // Assinatura inexistente no Asaas: trata como já cancelada (não bloqueia rebaixamento)
          if (res.statusCode === 404) {
            asaasCancelled = true
            asaasError = ''
          }
        }
      } catch (err) {
        console.warn('[premium-cancel] Falha de comunicação com Asaas:', err)
        asaasError = 'Falha temporária de comunicação com o Asaas.'
        return e.json(200, {
          success: false,
          message: 'Não foi possível cancelar agora (' + asaasError + '). Tente novamente.',
        })
      }
    } else if (!subscriptionId) {
      // Sem assinatura mapeada (ex.: premium concedido manualmente) — apenas rebaixa.
      asaasCancelled = true
    } else {
      return e.json(200, {
        success: false,
        message: 'Gateway de pagamento indisponível. Tente novamente em alguns instantes.',
      })
    }

    if (!asaasCancelled) {
      return e.json(200, {
        success: false,
        message: 'Não foi possível cancelar no gateway: ' + (asaasError || 'erro desconhecido'),
      })
    }

    // 2. Rebaixar o usuário (mesmo role do webhook em inadimplência)
    const targetEmail = (targetUser.getString('email') || '').trim()
    const wasPremium = (targetUser.getString('role') || '').trim() === 'estudante_premium'
    try {
      if (wasPremium) {
        targetUser.set('role', 'estudante')
        $app.save(targetUser)
      }
    } catch (demoteErr) {
      console.warn('[premium-cancel] Erro ao rebaixar usuário:', demoteErr)
    }

    // 3. Marca o mapeamento como cancelado
    if (mapRec) {
      try {
        mapData.status = 'cancelled'
        mapData.cancelled_at = new Date().toISOString()
        mapRec.set('value_text', JSON.stringify(mapData))
        $app.save(mapRec)
      } catch (mapErr) {
        console.warn('[premium-cancel] Erro ao atualizar mapeamento:', mapErr)
      }
    }

    // 4. E-mail de confirmação de cancelamento — nunca quebra a resposta
    try {
      if (targetEmail) {
        const message = new MailerMessage()
        message.setFrom({ address: $os.getenv('MAILER_FROM') || 'nao-responder@mudarcurso.com.br' })
        message.setTo([{ address: targetEmail }])
        message.setSubject('Sua assinatura Premium foi cancelada — MudarCurso')
        message.setHtml(
          '<p>Olá' +
            (targetUser.getString('name') ? ', ' + targetUser.getString('name') : '') +
            '!</p>' +
            '<p>Seu cancelamento da <strong>assinatura Premium</strong> foi processado com sucesso.</p>' +
            '<p>A partir de agora você volta ao acesso comum da comunidade. Seus dados, cursos e progresso permanecem salvos — nada foi apagado.</p>' +
            '<p>Se mudou de ideia, você pode assinar novamente a qualquer momento em ' +
            '<a href="/comunidade/premium">Portal Comunidade → Premium</a>.</p>' +
            '<p>Equipe MudarCurso</p>',
        )
        $app.newMailClient().send(message)
        console.log('[premium-cancel] E-mail de cancelamento enviado para:', targetEmail)
      }
    } catch (mailErr) {
      console.warn('[premium-cancel] Falha ao enviar e-mail (não bloqueia cancelamento):', mailErr)
    }

    return e.json(200, {
      success: true,
      subscription_id: subscriptionId || '',
      asaas_cancelled: asaasCancelled,
      role: (targetUser.getString('role') || '').trim(),
      message: wasPremium
        ? 'Assinatura cancelada. Você voltou ao acesso comum da comunidade.'
        : 'Nenhuma assinatura Premium ativa encontrada para este usuário.',
    })
  },
  $apis.requireAuth(),
)
