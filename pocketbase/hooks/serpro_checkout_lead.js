// Endpoint para captura e registro de leads no checkout público /matricula/serpro
// Pode ser chamado no frontend quando o visitante informa e-mail ou submete o formulário
routerAdd('POST', '/backend/v1/serpro/checkout-lead', (e) => {
  const body = e.requestInfo().body || {}
  const rawEmail = (body.email || '').trim().toLowerCase()
  const nome = (body.name || body.nome || '').trim()
  const checkoutToken = (body.checkout_token || '').trim()
  const courseSlug = (body.course_slug || 'serpro-capacitacao').trim()

  if (!rawEmail || !rawEmail.includes('@')) {
    return e.badRequestError('E-mail válido é obrigatório.')
  }

  let col = null
  try {
    col = $app.findCollectionByNameOrId('checkout_leads')
  } catch (err) {
    return e.json(500, { error: 'Coleção checkout_leads não encontrada.' })
  }

  // Verificar se este lead já está matriculado (em enrollments)
  let isAlreadyEnrolled = false
  try {
    const enrollments = $app.findRecordsByFilter(
      'enrollments',
      'student_email = "' + rawEmail + '" && payment_status = "paga"',
      '-created',
      1,
      0,
    )
    if (enrollments.length > 0) {
      isAlreadyEnrolled = true
    }
  } catch (_) {}

  const nowIso = new Date().toISOString()
  let lead = null
  let isNew = false

  try {
    lead = $app.findFirstRecordByData('checkout_leads', 'email', rawEmail)
  } catch (_) {
    // Não existe ainda, criar novo
    lead = new Record(col)
    lead.set('email', rawEmail)
    lead.set('visited_at', nowIso)
    lead.set('sent_count', 0)
    lead.set('matriculado', isAlreadyEnrolled)
    isNew = true
  }

  if (nome && !lead.getString('nome')) {
    lead.set('nome', nome)
  }
  if (checkoutToken) {
    lead.set('checkout_token', checkoutToken)
  }
  if (courseSlug) {
    lead.set('course_slug', courseSlug)
  }
  if (isAlreadyEnrolled) {
    lead.set('matriculado', true)
  }

  try {
    $app.save(lead)
    return e.json(200, {
      success: true,
      lead_id: lead.id,
      email: rawEmail,
      is_new: isNew,
      matriculado: lead.getBool('matriculado'),
      visited_at: lead.getString('visited_at'),
    })
  } catch (err) {
    console.warn('Erro ao salvar checkout lead:', err)
    return e.json(500, { error: 'Falha ao registrar lead: ' + String(err) })
  }
})
