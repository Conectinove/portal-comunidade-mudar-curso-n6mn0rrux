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

    // Cupom de desconto (coleção coupons, mesma usada no checkout de cursos).
    // Cupom inválido/expirado bloqueia a criação da assinatura com erro claro em pt-BR.
    const rawCoupon = (body.coupon || body.coupon_code || '').toString().trim().toUpperCase()
    let couponApplied = null
    let discountAmount = 0
    let finalPrice = PREMIUM_PRICE
    if (rawCoupon) {
      let couponRec = null
      try {
        const foundCoupons = $app.findRecordsByFilter(
          'coupons',
          'code = "' + rawCoupon.replace(/"/g, '') + '"',
          '-created',
          1,
          0,
        )
        if (foundCoupons.length > 0) couponRec = foundCoupons[0]
      } catch (errCoupon) {
        console.warn('[premium-sub] Erro ao validar cupom:', errCoupon)
      }
      if (!couponRec || !couponRec.getBool('active')) {
        return e.json(200, {
          success: false,
          is_configured: true,
          invalid_coupon: true,
          message: 'Cupom inválido ou expirado.',
        })
      }
      const discType = couponRec.getString('discount_type')
      const discVal = Number(couponRec.get('discount_value')) || 0
      if (discType === 'percentage' && discVal > 0) {
        discountAmount = Math.round(((PREMIUM_PRICE * discVal) / 100) * 100) / 100
      } else if (discVal > 0) {
        discountAmount = Math.min(discVal, PREMIUM_PRICE)
      }
      if (discountAmount <= 0) {
        return e.json(200, {
          success: false,
          is_configured: true,
          invalid_coupon: true,
          message: 'Cupom inválido ou expirado.',
        })
      }
      finalPrice = Math.max(1, Math.round((PREMIUM_PRICE - discountAmount) * 100) / 100)
      couponApplied = {
        id: couponRec.id,
        code: rawCoupon,
        discount_type: discType,
        discount_value: discVal,
        discount_amount: discountAmount,
      }
    }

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
    let asaasPixPayload = ''
    let asaasPixImage = ''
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
            value: finalPrice,
            cycle: 'MONTHLY',
            nextDueDate: nextDueDate,
            description:
              'Assinatura Premium — Portal Comunidade MudarCurso' +
              (couponApplied ? ' (cupom ' + couponApplied.code + ')' : ''),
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

        // Buscar a primeira cobrança da assinatura para obter o link de pagamento.
        // Para PIX, buscar também o QR code (copia-e-cola + imagem base64) da
        // primeira cobrança via GET /payments/{id}/pixQrCode — a resposta PIX do
        // Asaas traz os campos encodedImage (QR base64) e payload (copia-e-cola).
        if (asaasSubscriptionId) {
          try {
            const payListRes = $http.send({
              url:
                asaasBaseUrl + '/payments?subscription=' + encodeURIComponent(asaasSubscriptionId),
              method: 'GET',
              headers: { access_token: asaasApiKey },
              timeout: 15,
            })
            const subPayments = (payListRes.json && payListRes.json.data) || []
            if (subPayments.length > 0) {
              asaasInvoiceUrl = subPayments[0].invoiceUrl || subPayments[0].bankSlipUrl || ''
              if (asaasBillingType === 'PIX') {
                try {
                  const pixRes = $http.send({
                    url:
                      asaasBaseUrl +
                      '/payments/' +
                      encodeURIComponent(subPayments[0].id) +
                      '/pixQrCode',
                    method: 'GET',
                    headers: { access_token: asaasApiKey },
                    timeout: 15,
                  })
                  if (pixRes.statusCode >= 200 && pixRes.statusCode < 300) {
                    asaasPixPayload = (pixRes.json && pixRes.json.payload) || ''
                    asaasPixImage = (pixRes.json && pixRes.json.encodedImage) || ''
                  }
                } catch (_) {}
              }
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
            value: finalPrice,
            coupon: couponApplied || undefined,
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
      pix_qrcode_payload: asaasPixPayload,
      pix_qrcode_image: asaasPixImage,
      value: finalPrice,
      original_value: PREMIUM_PRICE,
      coupon_applied: couponApplied || undefined,
      discount_amount: discountAmount > 0 ? discountAmount : undefined,
      cycle: 'MONTHLY',
      message: 'Assinatura criada com sucesso! Conclua o pagamento no Asaas para ativar o Premium.',
    })
  },
  $apis.requireAuth(),
)
