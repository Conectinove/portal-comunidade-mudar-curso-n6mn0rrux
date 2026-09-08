// Endpoint público para fornecer a contagem real de matrículas e dados de escassez do Lote SERPRÓ
routerAdd('GET', '/backend/v1/courses/serpro/batch-info', (e) => {
  let totalSlots = 50
  let deadline = '2026-09-30T23:59:59.000Z'
  let batchName = 'Lote 1 — Lançamento Oficial'
  let promoPrice = 297
  let originalPrice = 597

  try {
    const setting = $app.findFirstRecordByData('app_settings', 'key', 'serpro_promo_batch')
    const valText = setting.getString('value_text')
    if (valText) {
      const parsed = JSON.parse(valText)
      if (parsed.total_slots) totalSlots = Number(parsed.total_slots)
      if (parsed.deadline) deadline = parsed.deadline
      if (parsed.batch_name) batchName = parsed.batch_name
      if (parsed.promo_price) promoPrice = Number(parsed.promo_price)
      if (parsed.original_price) originalPrice = Number(parsed.original_price)
    }
  } catch (_) {}

  // Contagem real das matrículas do SERPRÓ pagas
  let paidEnrollments = 0
  let pendingEnrollments = 0
  try {
    const enrolls = $app.findRecordsByFilter('enrollments', "id != ''", '-created', 500, 0)
    for (const enr of enrolls) {
      const st = enr.getString('payment_status')
      if (st === 'paga') paidEnrollments++
      else if (st === 'pendente') pendingEnrollments++
    }
  } catch (_) {}

  const occupiedSlots = paidEnrollments
  const remainingSlots = Math.max(0, totalSlots - occupiedSlots)
  const isSoldOut = remainingSlots <= 0

  const now = new Date().getTime()
  const deadlineMs = new Date(deadline).getTime()
  const isExpired = now >= deadlineMs

  return e.json(200, {
    batch_name: batchName,
    total_slots: totalSlots,
    occupied_slots: occupiedSlots,
    pending_slots: pendingEnrollments,
    remaining_slots: remainingSlots,
    is_sold_out: isSoldOut,
    is_expired: isExpired,
    deadline: deadline,
    promo_price: promoPrice,
    original_price: originalPrice,
    updated_at: new Date().toISOString(),
  })
})
