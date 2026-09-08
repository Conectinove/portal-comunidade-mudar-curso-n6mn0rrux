// Endpoint para disparar WhatsApp de divulgação oficial do SERPRÓ para o número do proprietário
// Permite execução com autenticação de admin ou chave de disparo único
routerAdd('POST', '/backend/v1/whatsapp/broadcast-serpro', (e) => {
  const authRecord = e.auth
  const body = e.requestInfo().body || {}
  const triggerKey = (body.trigger_key || '').toString().trim()

  const isAdmin = authRecord && authRecord.getString('role') === 'admin'
  const isInternalTrigger = triggerKey === 'serpro_launch_2026_wati'

  if (!isAdmin && !isInternalTrigger) {
    return e.forbiddenError('Acesso negado: apenas administradores podem disparar a divulgação.')
  }

  // Alvo estrito: apenas o dono Ronaldo (+556992686170)
  const targetPhone = '556992686170'
  const targetUrlProduction = 'https://portal-comunidade-mudar-curso-93990.goskip.app/curso/serpro'

  const customMessage = (body.message || body.custom_message || '').toString().trim()

  const messageText =
    customMessage ||
    '🎓 *SERPRÓ — Tecnologia, Métodos & Carreira Pública por R$ 297,00 na MudarCurso!*\n\n' +
      'Olá, Ronaldo! Aqui é a *Donna Simpática* do Portal Comunidade MudarCurso. 😊🚀\n\n' +
      'Nossa campanha oficial de lançamento do curso preparatório SERPRÓ está no ar com condições especiais do Lote 1:\n\n' +
      '✨ Aulas ao vivo e gravadas com professores especialistas\n' +
      '📚 Materiais resumidos em PDF e mapas mentais completos\n' +
      '🎯 Simulados comentados com questões reais do edital\n' +
      '📜 Certificado oficial autenticado com validação digital\n' +
      '💬 Comunidade ativa, gamificação de estudos e suporte direto comigo!\n\n' +
      '👉 *Garanta sua vaga ou compartilhe:* ' +
      targetUrlProduction +
      '\n\n' +
      'Vamos juntos transformar sua trajetória em Tecnologia Pública! Abraços carinhosos,\n*Donna Simpática* 💖'

  // Carregar credenciais WATI do banco ou variáveis de ambiente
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

  let authHeader = token
  if (!authHeader.toLowerCase().startsWith('bearer ')) {
    authHeader = 'Bearer ' + authHeader
  }

  if (endpoint.endsWith('/')) {
    endpoint = endpoint.slice(0, -1)
  }

  const targetWatiUrl =
    endpoint +
    '/api/v1/sendSessionMessage/' +
    targetPhone +
    '?messageText=' +
    encodeURIComponent(messageText)

  try {
    const res = $http.send({
      url: targetWatiUrl,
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
      recipient: '+' + targetPhone,
      profile: profileName || 'Donna Simpática',
      wati_response: resData,
      dispatched_at: new Date().toISOString(),
    })
  } catch (err) {
    console.warn('Erro ao disparar WhatsApp de divulgação para WATI:', err)
    return e.json(500, {
      success: false,
      error: 'Falha ao contatar API WATI: ' + String(err),
    })
  }
})
