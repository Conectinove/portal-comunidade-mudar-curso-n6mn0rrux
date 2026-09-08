// Endpoint público para consulta de quem é o dono do código de indicação (para exibir badge no signup)
routerAdd('GET', '/backend/v1/referrals/lookup/{code}', (e) => {
  const code = (e.request.pathValue('code') || '').trim().toUpperCase()
  if (!code) {
    return e.json(400, { error: 'Código de indicação não fornecido' })
  }

  try {
    const users = $app.findRecordsByFilter(
      'users',
      'referral_code = "' + code.replace(/"/g, '') + '"',
      'created',
      1,
      0,
    )
    if (users.length === 0) {
      return e.json(404, { error: 'Código de indicação não encontrado' })
    }

    const referrer = users[0]
    return e.json(200, {
      valid: true,
      code: code,
      referrer_id: referrer.id,
      referrer_name: referrer.getString('name') || 'Membro da Comunidade',
      custom_invite_message: referrer.getString('custom_invite_message') || '',
      bonus_xp_referrer: 30,
      bonus_xp_referred: 20,
    })
  } catch (err) {
    return e.json(500, { error: 'Erro ao consultar código de indicação' })
  }
})
