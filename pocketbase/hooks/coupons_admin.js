// Cupons de desconto: CRUD admin + validação pública no checkout.
// POST   /backend/v1/coupons           (admin) cria/atualiza {code, discount_type, discount_value, active}
// DELETE /backend/v1/coupons?id=...    (admin) remove
// GET    /backend/v1/coupons/validate?code=X  (auth) valida e calcula o desconto sobre um valor
//   -> { valid, code, discount_type, discount_value, discount_amount, final_value, message }
routerAdd(
  'GET',
  '/backend/v1/coupons/validate',
  (e) => {
    const authId = e.auth?.id
    if (!authId) return e.unauthorizedError('Autenticação necessária')

    const q = e.requestInfo().query || {}
    const code = String(q.code || '')
      .trim()
      .toUpperCase()
    const baseValue = Math.max(0, Number(q.value) || 0)
    if (!code) return e.json(200, { valid: false, message: 'Informe um cupom.' })

    let rec = null
    try {
      const found = $app.findRecordsByFilter(
        'coupons',
        'code = "' + code.replace(/"/g, '') + '"',
        '-created',
        1,
        0,
      )
      if (found.length > 0) rec = found[0]
    } catch (_) {}

    if (!rec || !rec.getBool('active')) {
      return e.json(200, { valid: false, message: 'Cupom inválido ou expirado.' })
    }

    const discType = rec.getString('discount_type') || 'percentage'
    const discVal = Number(rec.get('discount_value')) || 0
    let discountAmount = 0
    if (discType === 'percentage' && discVal > 0) {
      discountAmount = Math.round(((baseValue * discVal) / 100) * 100) / 100
    } else if (discVal > 0) {
      discountAmount = Math.min(discVal, baseValue)
    }

    if (discountAmount <= 0) {
      return e.json(200, { valid: false, message: 'Cupom inválido ou expirado.' })
    }

    const finalValue = Math.max(1, Math.round((baseValue - discountAmount) * 100) / 100)
    return e.json(200, {
      valid: true,
      code: code,
      discount_type: discType,
      discount_value: discVal,
      discount_amount: discountAmount,
      final_value: finalValue,
      message: 'Cupom aplicado!',
    })
  },
  $apis.requireAuth(),
)

routerAdd(
  'POST',
  '/backend/v1/coupons',
  (e) => {
    const callerRole = (e.auth?.getString('role') || '').trim()
    if (callerRole !== 'admin_master' && callerRole !== 'admin') {
      return e.forbiddenError('Acesso restrito — apenas admin master/admin')
    }

    const body = e.requestInfo().body || {}
    const code = String(body.code || '')
      .trim()
      .toUpperCase()
    const discountType =
      String(body.discount_type || 'percentage') === 'fixed' ? 'fixed' : 'percentage'
    const discountValue = Math.max(0, Number(body.discount_value) || 0)
    const active = body.active !== false

    if (!code) return e.badRequestError('Informe o código do cupom')
    if (discountValue <= 0) return e.badRequestError('Informe um valor de desconto maior que zero')

    let rec = null
    try {
      const existing = $app.findRecordsByFilter(
        'coupons',
        'code = "' + code.replace(/"/g, '') + '"',
        '-created',
        1,
        0,
      )
      if (existing.length > 0) rec = existing[0]
    } catch (_) {}

    try {
      if (!rec) rec = new Record($app.findCollectionByNameOrId('coupons'))
      rec.set('code', code)
      rec.set('discount_type', discountType)
      rec.set('discount_value', discountValue)
      rec.set('active', active)
      $app.save(rec)
    } catch (err) {
      return e.badRequestError('Não foi possível salvar o cupom: ' + err)
    }

    return e.json(200, {
      ok: true,
      coupon: {
        id: rec.id,
        code,
        discount_type: discountType,
        discount_value: discountValue,
        active,
      },
    })
  },
  $apis.requireAuth(),
)

routerAdd(
  'DELETE',
  '/backend/v1/coupons',
  (e) => {
    const callerRole = (e.auth?.getString('role') || '').trim()
    if (callerRole !== 'admin_master' && callerRole !== 'admin') {
      return e.forbiddenError('Acesso restrito — apenas admin master/admin')
    }

    const body = e.requestInfo().body || {}
    const id = String(body.id || '')
    if (!id) return e.badRequestError('Informe o id do cupom')
    try {
      $app.delete($app.findRecordById('coupons', id))
    } catch (_) {
      return e.badRequestError('Cupom não encontrado')
    }
    return e.json(200, { ok: true })
  },
  $apis.requireAuth(),
)
