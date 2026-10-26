// Endpoint para obter o status da integração WhatsApp WATI (somente para usuários autenticados)
// Retorna se está configurado, o número remetente e o perfil, sem expor o token secreto.
routerAdd(
  'GET',
  '/backend/v1/whatsapp/status',
  (e) => {
    const authId = e.auth?.id
    if (!authId) return e.unauthorizedError('Autenticação necessária')

    let endpoint = ($os.getenv('WATI_ENDPOINT') || '').trim()
    let hasEnvToken = Boolean(
      ($os.getenv('WATI_ACCESS_TOKEN') || $os.getenv('WHATSAPP_TOKEN') || '').trim(),
    )
    let profileName = ($os.getenv('WATI_PROFILE_NAME') || '').trim()
    let senderPhone = ($os.getenv('WATI_SENDER_PHONE') || '').trim()
    let phoneNumberId = ($os.getenv('WATI_PHONE_NUMBER_ID') || '').trim()
    let bsuid = ($os.getenv('WATI_BSUID') || '').trim()
    let contactAttr = ($os.getenv('WATI_ATTRIBUTE_CONTACT') || '').trim()

    let hasDbToken = false
    try {
      const records = $app.findRecordsByFilter('whatsapp_config', "id != ''", 'key', 20, 0)
      for (const rec of records) {
        const k = rec.getString('key')
        const v = rec.getString('value')
        if (k === 'endpoint' && !endpoint) endpoint = v.trim()
        if (k === 'profile_name' && !profileName) profileName = v.trim()
        if (k === 'sender_phone' && !senderPhone) senderPhone = v.trim()
        if (k === 'phone_number_id' && !phoneNumberId) phoneNumberId = v.trim()
        if (k === 'bsuid' && !bsuid) bsuid = v.trim()
        if (k === 'contact_attribute' && !contactAttr) contactAttr = v.trim()
        if (k === 'access_token' && v.trim().length > 10) hasDbToken = true
      }
    } catch (err) {
      console.warn('Erro ao ler whatsapp_config:', err)
    }

    const isConnected = Boolean(endpoint && (hasEnvToken || hasDbToken))

    return e.json(200, {
      connected: isConnected,
      endpoint: endpoint ? endpoint.replace(/\/[^/]+$/, '/***') : '',
      profile_name: profileName || 'Donna Simpática',
      sender_phone: senderPhone || '+5569992680811',
      phone_number_id: phoneNumberId || '1238595032673922',
      bsuid: bsuid || 'BR.3315415158637582',
      contact_attribute: contactAttr || 'whatsapp_14798024855',
    })
  },
  $apis.requireAuth(),
)
