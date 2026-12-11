/**
 * Configurações de Integrações (tela admin master).
 * Rota 1: GET  /backend/v1/integracoes/config — estado atual (ambiente Asaas + whatsapp_config)
 * Rota 2: POST /backend/v1/integracoes/config — grava environment em asaas_config
 *          e/ou whatsapp_config em app_settings (formato {owner_number, phone_number_id}).
 *
 * Acesso: somente admin_master / admin. Notas JSVM (memória do projeto):
 * $apis.requestInfo NÃO existe (usar e.requestInfo()); Record tem .set()
 * (Collection não tem); constantes de topo NÃO são visíveis dentro dos callbacks
 * de rota — toda lógica é duplicada inline em cada callback.
 */

routerAdd(
  'GET',
  '/backend/v1/integracoes/config',
  (e) => {
    const authId = e.auth?.id
    if (!authId) return e.unauthorizedError('Autenticação necessária')
    const callerRole = String(e.auth?.get('role') || '')
    if (callerRole !== 'admin_master' && callerRole !== 'admin') {
      return e.forbiddenError('Acesso restrito a administradores.')
    }

    // ---- Asaas (coleção asaas_config: um registro por linha, campos key/value) ----
    let environment = 'production'
    let apiKey = ''
    let apiBaseUrl = ''
    let webhookStatus = ''
    try {
      const recs = $app.findRecordsByFilter('asaas_config', "id != ''", 'key', 50, 0)
      for (const rec of recs) {
        const k = rec.getString('key')
        const v = rec.getString('value')
        if (k === 'environment') environment = v.trim() || 'production'
        if (k === 'api_key') apiKey = v.trim()
        if (k === 'api_base_url') apiBaseUrl = v.trim()
        if (k === 'webhook_status') webhookStatus = v.trim()
      }
    } catch (cfgErr) {
      console.warn('[integracoes-config] Falha ao ler asaas_config:', cfgErr)
    }

    const maskedKey =
      apiKey.length > 10 ? apiKey.slice(0, 10) + '...' + apiKey.slice(-4) : 'Não configurada'

    // ---- WhatsApp (app_settings key='whatsapp_config', value_text JSON) ----
    let whatsappConfigured = false
    let ownerNumber = ''
    let phoneNumberId = ''
    try {
      const wrecs = $app.findRecordsByFilter(
        'app_settings',
        "key = 'whatsapp_config'",
        'created',
        1,
        0,
      )
      if (wrecs.length > 0) {
        const parsed = JSON.parse(wrecs[0].getString('value_text') || '{}')
        ownerNumber = String(parsed.owner_number || '').trim()
        phoneNumberId = String(parsed.phone_number_id || '').trim()
        whatsappConfigured = Boolean(ownerNumber && phoneNumberId)
      }
    } catch (waErr) {
      console.warn('[integracoes-config] Falha ao ler whatsapp_config:', waErr)
    }

    return e.json(200, {
      asaas: {
        environment: environment,
        masked_key: maskedKey,
        api_base_url: apiBaseUrl,
        configured: apiKey.length > 10,
        webhook_status: webhookStatus || 'not_registered',
      },
      whatsapp: {
        configured: whatsappConfigured,
        owner_number: ownerNumber,
        phone_number_id: phoneNumberId,
      },
    })
  },
  $apis.requireAuth(),
)

routerAdd(
  'POST',
  '/backend/v1/integracoes/config',
  (e) => {
    const authId = e.auth?.id
    if (!authId) return e.unauthorizedError('Autenticação necessária')
    const callerRole = String(e.auth?.get('role') || '')
    if (callerRole !== 'admin_master' && callerRole !== 'admin') {
      return e.forbiddenError('Acesso restrito a administradores.')
    }

    const info = e.requestInfo()
    const body = (info && info.body) || {}
    const saved = { environment: false, whatsapp: false }

    // ---- 1. Ambiente Asaas: registro key='environment' em asaas_config ----
    const environment = String(body.environment || '').trim()
    if (environment) {
      if (environment !== 'production' && environment !== 'sandbox') {
        return e.json(400, { error: "environment deve ser 'production' ou 'sandbox'." })
      }
      try {
        const col = $app.findCollectionByNameOrId('asaas_config')
        let rec = null
        try {
          rec = $app.findFirstRecordByFilter('asaas_config', "key = 'environment'")
        } catch (_) {
          rec = null
        }
        if (!rec) {
          rec = new Record(col)
          rec.set('key', 'environment')
          rec.set('description', 'Ambiente do Asaas (production ou sandbox)')
        }
        rec.set('value', environment)
        $app.save(rec)
        saved.environment = true
      } catch (envErr) {
        console.warn('[integracoes-config] Falha ao gravar environment em asaas_config:', envErr)
        return e.json(500, { error: 'Falha ao gravar o ambiente do Asaas.' })
      }
    }

    // ---- 2. WhatsApp: app_settings key='whatsapp_config' value_text = {owner_number, phone_number_id} ----
    const wa = body.whatsapp || null
    if (wa && typeof wa === 'object') {
      const ownerNumber = String(wa.owner_number || '').trim()
      const phoneNumberId = String(wa.phone_number_id || '').trim()
      if (!ownerNumber || !phoneNumberId) {
        return e.json(400, {
          error: 'Informe o número do owner e o Phone Number ID do WhatsApp.',
        })
      }
      try {
        const col = $app.findCollectionByNameOrId('app_settings')
        let rec = null
        try {
          rec = $app.findFirstRecordByFilter('app_settings', "key = 'whatsapp_config'")
        } catch (_) {
          rec = null
        }
        if (!rec) {
          rec = new Record(col)
          rec.set('key', 'whatsapp_config')
          rec.set('description', 'WhatsApp do owner para avisos de venda (asaas_webhook)')
        }
        rec.set(
          'value_text',
          JSON.stringify({ owner_number: ownerNumber, phone_number_id: phoneNumberId }),
        )
        $app.save(rec)
        saved.whatsapp = true
      } catch (waErr) {
        console.warn('[integracoes-config] Falha ao gravar whatsapp_config:', waErr)
        return e.json(500, { error: 'Falha ao gravar a configuração do WhatsApp.' })
      }
    }

    return e.json(200, { success: true, saved: saved })
  },
  $apis.requireAuth(),
)
