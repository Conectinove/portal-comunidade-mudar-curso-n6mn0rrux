// Endpoint de assinatura Premium recorrente via Asaas
// R$ 29,90/mês, ciclo MONTHLY (API de subscriptions do Asaas)
// Reutiliza o mesmo mecanismo do checkout de cursos (asaas_course_checkout.js):
// mesma leitura de chave (ASAAS_API_KEY env -> fallback asaas_config), mesmo
// fluxo de customer e mesma resposta em pt-BR com degradação elegante.
//
// Rota: POST /backend/v1/asaas/premium-subscription
// O webhook existente (asaas_webhook.js) ativa is_premium quando o pagamento
// da assinatura é confirmado.

routerAdd(
  'POST',
  '/backend/v1/asaas/premium-subscription',
  (e) => {
    const authId = e.auth?.id
    if (!authId) return e.unauthorizedError('Autenticação necessária')

    const user = e.auth
    const body = e.requestInfo().body || {}

    // Se o usuário já é premium, não cria nova assinatura
    const currentRole = user.getString('role') || ''
    let alreadyPremium = currentRole === 'estudante_premium'
    if (!alreadyPremium) {
      try {
        alreadyPremium = user.getBool('is_premium')
      } catch (_) {}
    }
    if (alreadyPremium) {
      return e.json(200, {
        success: true,
        already_premium: true,
        message: 'Você já possui a assinatura Premium ativa!',
      })
    }

    const subscriberName = (
      body.name ||
      user.getString('name') ||
      user.getString('username') ||
      'Aluno MudarCurso'
    ).trim()
    const subscriberEmail = (body.email || user.getString('email') || '').trim()
    const cleanCpf = ((body.cpf || user.getString('cpf') || '') + '').replace(/\D/g, '')

    const methodInput = (body.method || 'pix').toLowerCase()
    let asaasBillingType = 'PIX'
    if (methodInput === 'cartao' || methodInput === 'credit_card' || methodInput === 'cartão') {
      asaasBillingType = 'CREDIT_CARD'
    }

    const PREMIUM_PRICE = 29.9 // R$ 29,90/mês — decisão do usuário

    // Leitura segura da chave Asaas (mesmo padrão do checkout de cursos)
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

    const isAsaasConfigured = Boolean(asaasApiKey && asaasApiKey.length > 10)

    if (!isAsaasConfigured) {
      return e.json(200, {
        success: false,
        is_configured: false,
        message:
          'Pagamento temporariamente indisponível — configuração pendente do gateway no servidor. Por favor, tente novamente em alguns instantes ou contate o suporte.',
      })
    }

    // Criar ou localizar customer no Asaas (mesmo padrão do checkout de cursos)
    let asaasCustomerId = ''
    let asaasSubscriptionId = ''
    let asaasInvoiceUrl = ''
    let asaasErrorDetail = ''

    try {
      const custRes = $http.send({
        url: asaasBaseUrl + '/customers',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          access_token: asaasApiKey,
        },
        body: JSON.stringify({
          name: subscriberName,
          email: subscriberEmail,
          cpfCnpj: cleanCpf || undefined,
          notificationDisabled: false,
        }),
        timeout: 20,
      })

      if (custRes.statusCode >= 200 && custRes.statusCode < 300) {
        asaasCustomerId = custRes.json?.id || ''
      } else {
        // Tenta localizar customer existente por e-mail
        const searchRes = $http.send({
          url: asaasBaseUrl + '/customers?email=' + encodeURIComponent(subscriberEmail),
          method: 'GET',
          headers: { access_token: asaasApiKey },
          timeout: 15,
        })
        if (searchRes.json?.data && searchRes.json.data.length > 0) {
          asaasCustomerId = searchRes.json.data[0].id
        }
      }

      if (!asaasCustomerId) {
        asaasErrorDetail = 'Não foi possível cadastrar o assinante no gateway Asaas.'
      } else {
        // Criar a assinatura recorrente mensal (cycle MONTHLY, value 29.90)
        const nextDueDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
          .toISOString()
          .slice(0, 10)

        const subRes = $http.send({
          url: asaasBaseUrl + '/subscriptions',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            access_token: asaasApiKey,
          },
          body: JSON.stringify({
            customer: asaasCustomerId,
            billingType: asaasBillingType,
            value: PREMIUM_PRICE,
            cycle: 'MONTHLY',
            nextDueDate: nextDueDate,
            description: 'Assinatura Premium — Portal Comunidade MudarCurso',
            postalService: false,
          }),
          timeout: 20,
        })

        if (subRes.statusCode >= 200 && subRes.statusCode < 300) {
          asaasSubscriptionId = subRes.json?.id || ''
        } else {
          const desc = subRes.json?.errors?.[0]?.description || 'HTTP ' + subRes.statusCode
          asaasErrorDetail = 'Erro na emissão da assinatura no gateway: ' + desc
        }

        // Buscar a primeira cobrança da assinatura para obter o link de pagamento
        if (asaasSubscriptionId) {
          try {
            const payListRes = $http.send({
              url:
                asaasBaseUrl + '/payments?subscription=' + encodeURIComponent(asaasSubscriptionId),
              method: 'GET',
              headers: { access_token: asaasApiKey },
              timeout: 15,
            })
            if (payListRes.json?.data && payListRes.json.data.length > 0) {
              asaasInvoiceUrl =
                payListRes.json.data[0].invoiceUrl || payListRes.json.data[0].bankSlipUrl || ''
            }
          } catch (_) {}
        }
      }
    } catch (err) {
      console.warn('[premium-sub] Erro na comunicação com Asaas:', err)
      asaasErrorDetail = 'Falha temporária de comunicação com o Asaas.'
    }

    // Mapear assinatura -> usuário em app_settings, para o webhook ativar o Premium
    if (asaasSubscriptionId) {
      try {
        const settingsCol = $app.findCollectionByNameOrId('app_settings')
        const mapKey = 'premium_sub_' + asaasSubscriptionId
        let rec = null
        const existing = $app.findRecordsByFilter(
          'app_settings',
          'key = "' + mapKey + '"',
          'created',
          1,
          0,
        )
        if (existing.length > 0) {
          rec = existing[0]
        } else {
          rec = new Record(settingsCol)
          rec.set('key', mapKey)
        }
        rec.set(
          'value_text',
          JSON.stringify({
            user_id: authId,
            email: subscriberEmail,
            status: 'pending',
            created: new Date().toISOString(),
          }),
        )
        $app.save(rec)
      } catch (mapErr) {
        console.warn('[premium-sub] Erro ao gravar mapeamento da assinatura:', mapErr)
      }
    }

    if (!asaasSubscriptionId) {
      return e.json(200, {
        success: false,
        is_configured: true,
        message:
          'Pagamento temporariamente indisponível — ' +
          (asaasErrorDetail ||
            'não foi possível criar a assinatura no Asaas. Verifique os dados e tente novamente.'),
      })
    }

    return e.json(200, {
      success: true,
      is_configured: true,
      subscription_id: asaasSubscriptionId,
      asaas_customer_id: asaasCustomerId,
      invoice_url: asaasInvoiceUrl,
      value: PREMIUM_PRICE,
      cycle: 'MONTHLY',
      message: 'Assinatura criada com sucesso! Conclua o pagamento no Asaas para ativar o Premium.',
    })
  },
  $apis.requireAuth(),
)
