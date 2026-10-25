// Endpoint para obter o status da integração com a API do Asaas (somente para usuários autenticados)
// Retorna se a chave está configurada, se a conexão com o Asaas responde com sucesso e o ambiente,
// NUNCA expondo a chave secreta.
routerAdd(
  'GET',
  '/backend/v1/asaas/status',
  (e) => {
    const authId = e.auth?.id
    if (!authId) return e.unauthorizedError('Autenticação necessária')

    let asaasApiKey = ($os.getenv('ASAAS_API_KEY') || $os.getenv('ASAAS_TOKEN') || '').trim()
    let asaasEnv = ($os.getenv('ASAAS_ENV') || 'production').trim()
    let asaasBaseUrl =
      asaasEnv === 'sandbox' ? 'https://sandbox.asaas.com/api/v3' : 'https://api.asaas.com/v3'

    let webhookId = ''
    let webhookUrl = ''
    let webhookStatus = ''
    let webhookEvents = []
    let webhookSyncedAt = ''

    try {
      const records = $app.findRecordsByFilter('asaas_config', "id != ''", 'key', 20, 0)
      for (const rec of records) {
        const k = rec.getString('key')
        const v = rec.getString('value')
        if (k === 'api_key' && (!asaasApiKey || asaasApiKey.length < 10)) asaasApiKey = v.trim()
        if (k === 'environment') asaasEnv = v.trim()
        if (k === 'api_base_url') asaasBaseUrl = v.trim()
        if (k === 'webhook_id') webhookId = v.trim()
        if (k === 'webhook_url') webhookUrl = v.trim()
        if (k === 'webhook_status') webhookStatus = v.trim()
        if (k === 'webhook_synced_at') webhookSyncedAt = v.trim()
        if (k === 'webhook_events') {
          try {
            webhookEvents = JSON.parse(v)
          } catch (_) {
            webhookEvents = [v]
          }
        }
      }
    } catch (_) {}

    const hasKey = asaasApiKey.length > 10
    let connected = false
    let accountName = ''
    let accountEmail = ''
    let accountCpfCnpj = ''
    let errorMessage = ''
    let httpStatus = 0

    if (hasKey) {
      try {
        // GET /v3/myself retorna os dados cadastrais da própria conta vinculada à chave de API
        const res = $http.send({
          url: asaasBaseUrl + '/myself',
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            access_token: asaasApiKey,
          },
          timeout: 15,
        })

        httpStatus = res.statusCode
        if (res.statusCode >= 200 && res.statusCode < 300) {
          connected = true
          accountName = res.json?.name || res.json?.companyName || ''
          accountEmail = res.json?.email || ''
          accountCpfCnpj = res.json?.cpfCnpj
            ? res.json.cpfCnpj.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5')
            : ''
        } else {
          // Tentar ler a lista de clientes com limite 1 caso /myself não seja suportado em alguma versão
          const custRes = $http.send({
            url: asaasBaseUrl + '/customers?limit=1',
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              access_token: asaasApiKey,
            },
            timeout: 15,
          })
          if (custRes.statusCode >= 200 && custRes.statusCode < 300) {
            connected = true
            accountName = 'Conta Asaas Homologada'
          } else {
            errorMessage =
              custRes.json?.errors?.[0]?.description ||
              res.json?.errors?.[0]?.description ||
              'HTTP ' + res.statusCode
          }
        }
      } catch (err) {
        console.warn('Erro ao consultar status Asaas:', err)
        errorMessage = 'Falha ao conectar com API Asaas: ' + (err?.message || 'timeout/rede')
      }
    } else {
      errorMessage = 'ASAAS_API_KEY não configurada no servidor'
    }

    const maskedKey = hasKey
      ? asaasApiKey.slice(0, 10) + '...' + asaasApiKey.slice(-4)
      : 'Não configurada'

    // Recupera configurações salvas se houver na coleção app_settings
    let salesFunnelSettings = {
      enablePix: true,
      enableBoleto: true,
      enableCard: true,
      authorCommissionPercent: 10,
    }
    try {
      const cfgRecs = $app.findRecordsByFilter(
        'app_settings',
        'key = "asaas_sales_funnel"',
        'created',
        1,
        0,
      )
      if (cfgRecs.length > 0) {
        const val = cfgRecs[0].getString('value_text')
        if (val) {
          salesFunnelSettings = Object.assign(salesFunnelSettings, JSON.parse(val))
        }
      }
    } catch (_) {}

    const webhookToken = ($os.getenv('ASAAS_WEBHOOK_TOKEN') || '').trim()

    return e.json(200, {
      configured: hasKey,
      connected: connected,
      environment: asaasEnv,
      api_base: asaasBaseUrl,
      masked_key: maskedKey,
      account_name: accountName,
      account_email: accountEmail,
      account_document: accountCpfCnpj,
      webhook_token_configured: webhookToken.length > 0,
      settings: salesFunnelSettings,
      error: errorMessage || undefined,
      http_status: httpStatus || undefined,
      webhook: {
        id: webhookId || undefined,
        url: webhookUrl || undefined,
        status: webhookStatus || (webhookId ? 'active' : 'not_registered'),
        events: webhookEvents && webhookEvents.length > 0 ? webhookEvents : undefined,
        synced_at: webhookSyncedAt || undefined,
      },
    })
  },
  $apis.requireAuth(),
)
