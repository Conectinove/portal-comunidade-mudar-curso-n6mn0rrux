// Endpoint para validação pública de cupom de desconto no checkout
routerAdd('POST', '/backend/v1/coupons/validate', (e) => {
  const body = e.requestInfo().body || {}
  const rawCode = (body.code || '').toString().trim().toUpperCase()
  const courseSlug = (body.course_slug || body.slug || '').toString().trim()
  const basePrice = Number(body.price || body.base_price) || 0

  if (!rawCode) {
    return e.json(400, {
      valid: false,
      message: 'Código do cupom é obrigatório.',
    })
  }

  let coupon = null
  try {
    coupon = $app.findFirstRecordByData('coupons', 'code', rawCode)
  } catch (_) {
    return e.json(404, {
      valid: false,
      message: 'Cupom de desconto não encontrado ou inválido.',
    })
  }

  // 1. Checar se está ativo
  if (!coupon.getBool('active')) {
    return e.json(400, {
      valid: false,
      message: 'Este cupom foi desativado.',
    })
  }

  // 2. Checar expiração
  const expiresAt = coupon.getString('expires_at')
  if (expiresAt) {
    const expDate = new Date(expiresAt)
    if (expDate.getTime() < Date.now()) {
      return e.json(400, {
        valid: false,
        message: 'Este cupom está expirado.',
      })
    }
  }

  // 3. Checar limite de usos
  const maxUses = coupon.getInt('max_uses')
  const usedCount = coupon.getInt('used_count') || 0
  if (maxUses > 0 && usedCount >= maxUses) {
    return e.json(400, {
      valid: false,
      message: 'Limite de utilização deste cupom esgotado.',
    })
  }

  // 4. Checar restrição por produto/slug (se preenchido)
  const couponCourseSlug = coupon.getString('course_slug').trim()
  if (couponCourseSlug && courseSlug) {
    // Pode bater com slug do checkout ("serpro") ou course_slug ("serpro-capacitacao")
    const match =
      couponCourseSlug === courseSlug ||
      (couponCourseSlug === 'serpro' && courseSlug.startsWith('serpro')) ||
      (courseSlug === 'serpro' && couponCourseSlug.startsWith('serpro')) ||
      (couponCourseSlug === 'planner360-pro' && courseSlug.includes('planner360'))
    if (!match) {
      return e.json(400, {
        valid: false,
        message: 'Este cupom não é válido para este produto.',
      })
    }
  }

  // 5. Calcular valor do desconto
  const discountType = coupon.getString('discount_type') // percentage | fixed
  const discountVal = coupon.getInt('discount_value') || 0
  let calculatedDiscount = 0

  if (discountType === 'percentage') {
    calculatedDiscount = Math.round(((basePrice * discountVal) / 100) * 100) / 100
  } else {
    // fixed
    calculatedDiscount = Math.min(basePrice, discountVal)
  }

  return e.json(200, {
    valid: true,
    code: coupon.getString('code'),
    discount_type: discountType,
    discount_value: discountVal,
    calculated_discount: calculatedDiscount,
    description: coupon.getString('description'),
    course_slug: couponCourseSlug,
  })
})
