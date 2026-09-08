onRecordCreate((e) => {
  if (e.record.getInt('level') < 1) e.record.set('level', 1)
  if (e.record.getInt('xp_month') < 0) e.record.set('xp_month', 0)
  if (e.record.getInt('xp_total') < 0) e.record.set('xp_total', 0)
  if (e.record.getInt('streak') < 0) e.record.set('streak', 0)

  // Gerar código de indicação se ainda não existir
  if (!e.record.getString('referral_code')) {
    const rawEmail = e.record.getString('email') || 'membro'
    const prefix = rawEmail
      .split('@')[0]
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 8)
      .toUpperCase()
    const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase()
    e.record.set('referral_code', (prefix || 'MUDAR') + '-' + randomSuffix)
  }

  e.next()
}, 'users')
