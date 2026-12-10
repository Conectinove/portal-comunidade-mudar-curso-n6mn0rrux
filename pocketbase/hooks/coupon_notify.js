// Frente 3 — Notificações via Telegram quando um NOVO cupom é criado na coleção coupons.
// Cobri tanto criação via coupons_admin (POST direto no PocketBase) quanto via painel admin
// que insere direto na coleção — onRecordCreate dispara nos dois casos.
// Padrão material_notify.js: lê a config de app_settings (key='telegram_config'),
// sai silenciosamente sem token, try/catch total, e.next() antes de qualquer lógica.
// NUNCA usa $apis.requestInfo (não existe no PocketBase JSVM v0.23+).
onRecordCreate((e) => {
  e.next()
  try {
    let cfg = { token: '', chat_id: '' }
    try {
      const rec = $app.findFirstRecordByFilter('app_settings', "key = 'telegram_config'")
      const raw = rec.getString('value_text') || '{}'
      const parsed = JSON.parse(raw)
      cfg = { token: parsed.token || '', chat_id: parsed.chat_id || parsed.chatId || '' }
    } catch (_) {
      // Sem config (ou coleção ausente): sai silenciosamente.
      return
    }
    if (!cfg.token || !cfg.chat_id) return

    let code = ''
    try {
      code = (e.record.getString('code') || '').trim()
    } catch (_) {
      code = ''
    }
    if (!code) return

    // Só notifica cupons ativos
    if (e.record.getBool('active') === false) return

    let discountType = ''
    try {
      discountType = (e.record.getString('discount_type') || '').trim()
    } catch (_) {}
    let discountValue = 0
    try {
      discountValue = e.record.getFloat('discount_value') || 0
    } catch (_) {}

    let discountText = ''
    if (discountType === 'percentage') discountText = discountValue + '% de desconto'
    else if (discountType === 'fixed')
      discountText = 'R$ ' + discountValue.toFixed(2).replace('.', ',') + ' de desconto'
    else discountText = 'Desconto especial: ' + discountValue

    let description = ''
    try {
      description = (e.record.getString('description') || '').trim()
    } catch (_) {}
    let courseSlug = ''
    try {
      courseSlug = (e.record.getString('course_slug') || '').trim()
    } catch (_) {}

    let text = '🎟️ Novo cupom disponível no Portal Comunidade Mudar Curso!\n\n'
    text += '🏷️ Código: ' + code + '\n'
    text += '💸 ' + discountText
    if (description) text += '\n📝 ' + description
    if (courseSlug) text += '\n📖 Curso: ' + courseSlug
    text += '\n\nUse em /planos-e-cursos antes que expire!'

    const res = $http.send({
      url: 'https://api.telegram.org/bot' + cfg.token + '/sendMessage',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: cfg.chat_id, text: text }),
    })
    if (res.status < 200 || res.status >= 300) {
      console.log('coupon_notify: Telegram recusou (' + res.status + '): ' + (res.raw || ''))
    }
  } catch (err) {
    // Nunca derruba a criação do cupom por falha de notificação.
    console.log('coupon_notify error: ' + err)
  }
}, 'coupons')
