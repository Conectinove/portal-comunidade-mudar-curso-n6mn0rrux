// Ranking de XP (Frente 2) — endpoint autenticado.
// ?history=1&weeks=8 devolve também o histórico semanal (ISO) do usuário logado
// a partir de xp_history (coleção legível por autenticados, mas agregamos aqui
// para não depender de filtros de data no cliente).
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
    const wantsHistory = e.request.url.query().get('history') === '1'
    const weeksCount = Math.min(
      Math.max(parseInt(e.request.url.query().get('weeks') || '8', 10) || 8, 1),
      26,
    )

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

    // Histórico semanal (Frente 3): últimas N semanas ISO do usuário logado,
    // agrupado por segunda-feira (semana ISO). Cada semana devolve {week_start, total}.
    let history = []
    if (wantsHistory) {
      try {
        const spanMs = weeksCount * 7 * 24 * 60 * 60 * 1000
        const spanSince = new Date(Date.now() - spanMs).toISOString().replace('T', ' ')
        let hist = []
        try {
          hist = $app.findRecordsByFilter(
            xpCol ? xpCol.name : 'xp_history',
            'created >= "' + spanSince + '" && user = "' + authId + '"',
            '-created',
            5000,
            0,
          )
        } catch (errHist) {
          console.log('xp-ranking history fetch error: ' + errHist)
        }

        const weekly = {}
        let maxTs = 0
        for (let i = 0; i < hist.length; i++) {
          const created = hist[i].getDateTime('created').string()
          const amount = hist[i].getInt('amount')
          if (!created) continue
          const d = new Date(created.replace(' ', 'T') + 'Z')
          if (isNaN(d.getTime())) continue
          // segunda-feira da semana ISO (getDay: 0=dom → volta 6 dias)
          const day = d.getUTCDay()
          const monday = new Date(d)
          monday.setUTCDate(d.getUTCDate() - ((day + 6) % 7))
          const key = monday.toISOString().slice(0, 10)
          weekly[key] = (weekly[key] || 0) + amount
          const ts = monday.getTime()
          if (ts > maxTs) maxTs = ts
        }

        // monta as N semanas fechadas terminando na semana atual
        const now = new Date()
        const nowMonday = new Date(now)
        nowMonday.setUTCDate(now.getUTCDate() - ((now.getUTCDay() + 6) % 7))
        nowMonday.setUTCHours(0, 0, 0, 0)

        const start = new Date(nowMonday.getTime() - (weeksCount - 1) * 7 * 24 * 60 * 60 * 1000)
        for (let w = 0; w < weeksCount; w++) {
          const ws = new Date(start.getTime() + w * 7 * 24 * 60 * 60 * 1000)
          const key = ws.toISOString().slice(0, 10)
          history.push({
            week_start: key,
            total: weekly[key] || 0,
            is_current: w === weeksCount - 1,
          })
        }
      } catch (errHist2) {
        console.log('xp-ranking history build error: ' + errHist2)
      }
    }

    return e.json(200, {
      success: true,
      data: {
        items: items,
        current_user_rank: currentUserRank,
        current_user_weekly: currentUserWeekly,
        history: history,
        current_week_start: (function () {
          const now = new Date()
          const nm = new Date(now)
          nm.setUTCDate(now.getUTCDate() - ((now.getUTCDay() + 6) % 7))
          return nm.toISOString().slice(0, 10)
        })(),
        current_user: currentUser,
      },
    })
  },
  $apis.requireAuth(),
)
