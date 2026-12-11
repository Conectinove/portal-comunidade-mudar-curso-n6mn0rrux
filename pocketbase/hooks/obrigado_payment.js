// obrigado_payment.js — FRENTE 3: dados do pagamento para a página pública /obrigado.
// Lê por asaas_payment_id OU id interno de course_payments (query ?ref=).
// Endpoint público (somente leitura, campos limitados) sob o prefixo obrigatório /backend/v1/.
// Padrões do projeto: e.requestInfo() (NÃO $apis.requestInfo); rotas sob /backend/v1/.
// No estado pendente também devolve as instruções de pagamento do PRÓPRIO comprador
// (Pix copia-e-cola / QR e linha digitável + URL do boleto), permitindo que ele conclua
// o pagamento após o redirect do checkout da landing.

routerAdd('GET', '/backend/v1/payments/public-summary', (e) => {
  const info = e.requestInfo()
  const ref = (info.query && info.query.ref) || ''
  if (!ref) {
    return e.json(200, { found: false })
  }
  // Só o formato que este portal emite (asaas_xxx / id de 15 chars): nada de SQL aqui.
  const safeRef = String(ref)
    .replace(/[^a-zA-Z0-9_]/g, '')
    .slice(0, 64)
  if (!safeRef) {
    return e.json(200, { found: false })
  }

  let pay = null
  try {
    pay = $app.findFirstRecordByFilter(
      'course_payments',
      'asaas_payment_id = "' + safeRef + '" || id = "' + safeRef + '"',
    )
  } catch (_) {
    pay = null
  }
  if (!pay) {
    return e.json(200, { found: false })
  }

  // Título do curso
  let courseTitle = ''
  let courseSlug = ''
  const courseId = pay.getString('course') || ''
  if (courseId) {
    try {
      const crs = $app.findRecordById('courses', courseId)
      courseTitle = crs.getString('title') || ''
      courseSlug = crs.getString('slug') || ''
    } catch (_) {}
  }

  // Nome do aluno (comprador) — para o resumo do /obrigado
  let studentName = ''
  const userId = pay.getString('user') || ''
  if (userId) {
    try {
      const usr = $app.findRecordById('users', userId)
      studentName = usr.getString('name') || ''
    } catch (_) {}
  }

  // Cupom: metadata JSON { coupon_code, coupon_discount }
  let couponCode = ''
  let couponDiscount = 0
  try {
    const md = JSON.parse(pay.getString('metadata') || '{}')
    if (md.coupon_code) couponCode = String(md.coupon_code)
    if (md.coupon_discount) couponDiscount = Number(md.coupon_discount) || 0
  } catch (_) {}

  const method = pay.getString('method') || ''
  const amount = Number(pay.getInt('amount') || 0)

  // Instruções de pagamento (só fazem sentido enquanto pendente)
  const paymentInstructions = {
    pix_payload: pay.getString('pix_qrcode_payload') || '',
    pix_qrcode_image: pay.getString('pix_qrcode_image') || '',
    bank_slip_code: pay.getString('bank_slip_code') || '',
    bank_slip_url: pay.getString('bank_slip_url') || '',
    invoice_url: pay.getString('invoice_url') || '',
  }

  return e.json(200, {
    found: true,
    payment: {
      id: pay.id,
      asaas_payment_id: pay.getString('asaas_payment_id') || '',
      status: pay.getString('status') || 'pending',
      amount: amount,
      method: method,
      student_name: studentName,
      course: { id: courseId, title: courseTitle, slug: courseSlug },
      coupon_code: couponCode,
      coupon_discount: couponDiscount,
      instructions: paymentInstructions,
    },
  })
})
