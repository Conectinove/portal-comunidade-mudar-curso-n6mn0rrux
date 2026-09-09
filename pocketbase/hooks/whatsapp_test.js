// Endpoint exclusivo para Administradores enviarem mensagem de teste via WATI
routerAdd(
  'POST',
  '/backend/v1/whatsapp/test-send',
  (e) => {
    const authRecord = e.auth
    if (!authRecord) return e.unauthorizedError('Autenticação necessária')
    if (authRecord.getString('role') !== 'admin') {
      return e.forbiddenError('Apenas administradores podem realizar testes de envio')
    }

    const body = e.requestInfo().body || {}
    let targetPhone = (body.phone || authRecord.getString('phone') || '').toString()
    let customMessage = (body.message || '').toString().trim()

    // Normalizar telefone: apenas dígitos
    let cleanPhone = targetPhone.replace(/\D/g, '')
    if (!cleanPhone) {
      return e.badRequestError('Informe um número de telefone com DDD válido para o teste.')
    }
    // Se não tiver DDI 55 e tiver 10 ou 11 dígitos, adiciona 55
    if (cleanPhone.length === 10 || cleanPhone.length === 11) {
      cleanPhone = '55' + cleanPhone
    }

    // Carregar configurações da WATI (Env ou DB)
    let endpoint = ($os.getenv('WATI_ENDPOINT') || '').trim()
    let token = ($os.getenv('WATI_ACCESS_TOKEN') || $os.getenv('WHATSAPP_TOKEN') || '').trim()
    let profileName = ($os.getenv('WATI_PROFILE_NAME') || '').trim()

    try {
      const records = $app.findRecordsByFilter('whatsapp_config', "id != ''", 'key', 20, 0)
      for (const rec of records) {
        const k = rec.getString('key')
        const v = rec.getString('value')
        if (k === 'endpoint' && !endpoint) endpoint = v.trim()
        if (k === 'access_token' && !token) token = v.trim()
        if (k === 'profile_name' && !profileName) profileName = v.trim()
      }
    } catch (_) {}

    if (!endpoint || !token) {
      return e.badRequestError('Credenciais da API WATI não configuradas no servidor.')
    }

    // Garantir formato Bearer normalizado no token de autorização
    let rawToken = String(token).trim()
    if (rawToken.toLowerCase().startsWith('bearer ')) {
      rawToken = rawToken.slice(7).trim()
    }
    let authHeader = 'Bearer ' + rawToken

    if (endpoint.endsWith('/')) {
      endpoint = endpoint.slice(0, -1)
    }

    const messageText =
      customMessage ||
      '👋 Olá! Teste de integração WhatsApp (' +
        (profileName || 'Donna Simpática') +
        ') no Portal MudarCurso realizado com sucesso! 🚀📚'

    const targetUrl =
      endpoint +
      '/api/v1/sendSessionMessage/' +
      cleanPhone +
      '?messageText=' +
      encodeURIComponent(messageText)

    try {
      const res = $http.send({
        url: targetUrl,
        method: 'POST',
        headers: {
          Authorization: authHeader,
          accept: '*/*',
        },
        timeout: 15,
      })

      const ok = res.statusCode >= 200 && res.statusCode < 300
      let resData = null
      try {
        resData = res.json
      } catch (_) {
        resData = { body: res.body }
      }

      return e.json(200, {
        success: ok,
        status_code: res.statusCode,
        phone: cleanPhone,
        message: messageText,
        wati_response: resData,
      })
    } catch (httpErr) {
      console.warn('Erro ao comunicar com WATI no teste de envio:', httpErr)
      return e.json(200, {
        success: false,
        error: 'Falha ao contatar servidor WATI: ' + String(httpErr),
      })
    }
  },
  $apis.requireAuth(),
)
