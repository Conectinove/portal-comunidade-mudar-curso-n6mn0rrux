// Ranking de XP (Frente 2) — endpoint autenticado.
// A coleção `users` tem regras list/view VAZIAS (só superusuário lê pelo
// cliente), por isso o frontend busca o ranking por este hook: top por
// xp_total + XP da semana (janela de 7 dias) agregado de xp_history.
routerAdd(
  'GET',
  '/backend/v1/xp-ranking',
  (e) => {
    const authId = e.auth && e.auth.id
    if (!authId) return e.unauthorizedError('Autenticação necessária')

    const LIMIT = 50

    // Garante que a coleção existe (findCollectionByNameOrId LANÇA quando não existe)
    let usersCol = null
    let xpCol = null
    try {
      usersCol = $app.findCollectionByNameOrId('users')
    } catch (_) {
      return e.badRequestError('Coleção users indisponível')
    }
    try {
      xpCol = $app.findCollectionByNameOrId('xp_history')
    } catch (_) {
      xpCol = null
    }

    // 1) Top 50 usuários por XP total (exclui desativados)
    const users = $app.findRecordsByFilter(usersCol.name, 'disabled = false', '-xp_total', LIMIT, 0)

    // 2) XP da semana: soma de xp_history dos últimos 7 dias, por usuário
    const weeklyByUser = {}
    if (xpCol) {
      try {
        const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().replace('T', ' ')
        const hist = $app.findRecordsByFilter(
          xpCol.name,
          'created >= "' + since + '" && amount > 0',
          '-created',
          5000,
          0,
        )
        for (const h of hist) {
          const uid = h.getString('user')
          if (!uid) continue
          weeklyByUser[uid] = (weeklyByUser[uid] || 0) + h.getInt('amount')
        }
      } catch (err) {
        console.log('xp-ranking weekly aggregate error: ' + err)
      }
    }

    const items = []
    let currentUserRank = null
    let currentUserWeekly = 0
    for (let i = 0; i < users.length; i++) {
      const u = users[i]
      const xpTotal = u.getInt('xp_total')
      const weekly = weeklyByUser[u.id] || 0
      const item = {
        id: u.id,
        position: i + 1,
        name: u.getString('name') || 'Aluno',
        avatar: u.getString('avatar'),
        level: u.getInt('level'),
        streak: u.getInt('streak'),
        xp_total: xpTotal,
        xp_week: weekly,
      }
      items.push(item)
      if (u.id === authId) {
        currentUserRank = i + 1
        currentUserWeekly = weekly
      }
    }

    // Usuário logado fora do top 50: devolve a própria linha para destaque
    let currentUser = null
    if (!currentUserRank) {
      try {
        const me = $app.findRecordById('users', authId)
        currentUser = {
          id: me.id,
          position: null,
          name: me.getString('name') || 'Aluno',
          avatar: me.getString('avatar'),
          level: me.getInt('level'),
          streak: me.getInt('streak'),
          xp_total: me.getInt('xp_total'),
          xp_week: weeklyByUser[me.id] || 0,
        }
      } catch (_) {}
    }

    return e.json(200, {
      success: true,
      data: {
        items: items,
        current_user_rank: currentUserRank,
        current_user_weekly: currentUserWeekly,
        current_user: currentUser,
      },
    })
  },
  $apis.requireAuth(),
)
