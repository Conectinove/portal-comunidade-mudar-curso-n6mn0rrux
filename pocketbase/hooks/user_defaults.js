onRecordCreate((e) => {
  if (e.record.getInt('level') < 1) e.record.set('level', 1)
  if (e.record.getInt('xp_month') < 0) e.record.set('xp_month', 0)
  if (e.record.getInt('xp_total') < 0) e.record.set('xp_total', 0)
  if (e.record.getInt('streak') < 0) e.record.set('streak', 0)

  // Gerar código de indicação se ainda não existir no formato INICIAIS-SUFIXO (ex: JMHENZ-Y0ZQ)
  if (!e.record.getString('referral_code')) {
    const rawName = e.record.getString('name') || ''
    const rawEmail = e.record.getString('email') || 'membro'
    let prefix = ''

    if (rawName.trim()) {
      const parts = rawName.trim().toUpperCase().split(/\s+/).filter(Boolean)
      if (parts.length >= 2) {
        // Ex: Janete Muller Henz -> JMHENZ (primeiras letras e último sobrenome)
        const initials = parts
          .slice(0, parts.length - 1)
          .map((p) => p[0])
          .join('')
        const lastPart = parts[parts.length - 1].replace(/[^A-Z0-9]/g, '').slice(0, 4)
        prefix = (initials + lastPart).slice(0, 6)
      } else {
        prefix = parts[0].replace(/[^A-Z0-9]/g, '').slice(0, 6)
      }
    }

    if (!prefix) {
      prefix = rawEmail
        .split('@')[0]
        .replace(/[^a-zA-Z0-9]/g, '')
        .slice(0, 6)
        .toUpperCase()
    }
    if (!prefix) prefix = 'MUDAR'

    // Sufixo alfanumérico de 4 caracteres
    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    let suffix = ''
    for (let i = 0; i < 4; i++) {
      suffix += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    e.record.set('referral_code', prefix + '-' + suffix)
  }

  e.next()
}, 'users')
