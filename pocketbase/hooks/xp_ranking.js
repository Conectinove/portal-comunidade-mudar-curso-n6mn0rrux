// Ranking de XP + histórico semanal (Frente 2/4) — endpoint autenticado.
// ?history=1&weeks=8 devolve também o histórico semanal (ISO) do usuário logado
// a partir de xp_history (coleção legível por autenticados, mas agregamos aqui
// para não depender de filtros de data no cliente).
// ?days=30 muda a janela do XP do período (7/30/90 dias; padrão 7 = semana).
// ?q=nome filtra o ranking por nome/usuário (busca da aba XP).
// A coleção `users` tem regras list/view VAZIAS (só superusuário lê pelo
// cliente), por isso o frontend busca o ranking por este hook: top por
// xp_total + XP da semana (janela de 7 dias) agregado de xp_history.
// Regras JSVM v0.23+: e.requestInfo() nunca $apis.requestInfo; helpers do topo
// do arquivo NÃO são visíveis dentro do callback — lógica duplicada no callback;
// findCollectionByNameOrId LANÇA quando não existe — sempre try/catch.
routerAdd(
  'GET',
  '/backend/v1/xp-ranking',
  (e) => {
    try {
      const auth = e.requestInfo().auth
      const authId = auth && auth.id
      if (!authId) return e.json(401, { error: 'Autenticação necessária.' })

      const LIMIT = 50
      let wantsHistory = false
      let weeksCount = 8
      let daysWindow = 7
      let searchQ = ''
      try {
        wantsHistory = e.request.url.query().get('history') === '1'
        weeksCount = Math.min(
          Math.max(parseInt(e.request.url.query().get('weeks') || '8', 10) || 8, 1),
          26,
        )
        daysWindow = Math.min(
          Math.max(parseInt(e.request.url.query().get('days') || '7', 10) || 7, 1),
          365,
        )
        searchQ = (e.request.url.query().get('q') || '').trim().toLowerCase()
        if (searchQ.length > 64) searchQ = searchQ.slice(0, 64)
      } catch (_) {}

      // Garante que as coleções existem (findCollectionByNameOrId LANÇA quando não existe)
      let usersColName = 'users'
      let xpColName = 'xp_history'
      try {
        usersColName = $app.findCollectionByNameOrId('users').name
      } catch (_) {
        return e.json(500, { error: 'Coleção users indisponível.' })
      }
      try {
        xpColName = $app.findCollectionByNameOrId('xp_history').name
      } catch (_) {
        xpColName = null
      }

      // 1) Top 50 usuários por XP total (exclui desativados)
      let users = []
      try {
        users = $app.findRecordsByFilter(usersColName, 'disabled = false', '-xp_total', LIMIT, 0)
      } catch (errUsers) {
        console.log('xp-ranking users fetch error: ' + errUsers)
        users = []
      }

      // 2) XP do período: soma de xp_history nos últimos `daysWindow` dias
      const weeklyByUser = {}
      if (xpColName) {
        try {
          const since = new Date(Date.now() - daysWindow * 24 * 60 * 60 * 1000)
            .toISOString()
            .replace('T', ' ')
          const hist = $app.findRecordsByFilter(
            xpColName,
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
      // Com busca, ampliamos a varredura para 500 usuários para achar pelo nome
      const fetchLimit = searchQ ? 500 : LIMIT
      let pool = users
      if (searchQ) {
        try {
          pool = $app.findRecordsByFilter(
            usersColName,
            'disabled = false',
            '-xp_total',
            fetchLimit,
            0,
          )
        } catch (errPool) {
          console.log('xp-ranking search pool error: ' + errPool)
          pool = users
        }
      }
      for (let i = 0; i < pool.length; i++) {
        const u = pool[i]
        const xpTotal = u.getInt('xp_total')
        const weekly = weeklyByUser[u.id] || 0
        const uname = u.getString('name') || 'Aluno'
        if (searchQ && uname.toLowerCase().indexOf(searchQ) === -1) continue
        const item = {
          id: u.id,
          position: i + 1,
          name: uname,
          avatar: u.getString('avatar'),
          role: u.getString('role'),
          level: u.getInt('level'),
          streak: u.getInt('streak'),
          xp_total: xpTotal,
          xp_week: weekly,
        }
        // posição global baseada em XP total (ordenado por -xp_total); com busca,
        // mantém a posição real mesmo filtrado
        if (items.length < LIMIT) items.push(item)
        if (u.id === authId) {
          currentUserRank = i + 1
          currentUserWeekly = weekly
        }
      }

      // Usuário logado fora do top 50: devolve a própria linha para destaque
      let currentUser = null
      if (!currentUserRank) {
        try {
          const me = $app.findRecordById(usersColName, authId)
          currentUser = {
            id: me.id,
            position: null,
            name: me.getString('name') || 'Aluno',
            avatar: me.getString('avatar'),
            role: me.getString('role'),
            level: me.getInt('level'),
            streak: me.getInt('streak'),
            xp_total: me.getInt('xp_total'),
            xp_week: weeklyByUser[me.id] || 0,
          }
        } catch (_) {}
      }

      // Histórico semanal (Frente 4): últimas N semanas ISO do usuário logado,
      // agrupado por segunda-feira (semana ISO). Cada semana devolve {week_start, total, is_current}.
      let history = []
      let currentWeekStart = null
      if (wantsHistory) {
        try {
          const now = new Date()
          const nowMonday = new Date(now)
          nowMonday.setUTCDate(now.getUTCDate() - ((now.getUTCDay() + 6) % 7))
          nowMonday.setUTCHours(0, 0, 0, 0)
          currentWeekStart = nowMonday.toISOString().slice(0, 10)

          const spanMs = weeksCount * 7 * 24 * 60 * 60 * 1000
          const spanSince = new Date(nowMonday.getTime() - (weeksCount - 1) * 7 * 86400000)
            .toISOString()
            .replace('T', ' ')
          let hist = []
          try {
            hist = $app.findRecordsByFilter(
              xpColName || 'xp_history',
              'created >= "' + spanSince + '" && user = "' + authId + '"',
              '-created',
              5000,
              0,
            )
          } catch (errHist) {
            console.log('xp-ranking history fetch error: ' + errHist)
          }

          const weekly = {}
          for (let i = 0; i < hist.length; i++) {
            let created = ''
            try {
              created = hist[i].getDateTime('created').string()
            } catch (_) {
              continue
            }
            if (!created) continue
            const d = new Date(created.replace(' ', 'T') + 'Z')
            if (isNaN(d.getTime())) continue
            // segunda-feira da semana ISO (getDay: 0=dom → volta 6 dias)
            const day = d.getUTCDay()
            const monday = new Date(d)
            monday.setUTCDate(d.getUTCDate() - ((day + 6) % 7))
            const key = monday.toISOString().slice(0, 10)
            weekly[key] = (weekly[key] || 0) + hist[i].getInt('amount')
          }

          for (let w = 0; w < weeksCount; w++) {
            const ws = new Date(nowMonday.getTime() - (weeksCount - 1 - w) * 7 * 86400000)
            const key = ws.toISOString().slice(0, 10)
            history.push({
              week_start: key,
              total: weekly[key] || 0,
              is_current: key === currentWeekStart,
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
          current_week_start: currentWeekStart,
          current_user: currentUser,
          days: daysWindow,
          q: searchQ,
        },
      })
    } catch (errTop) {
      console.log('xp-ranking fatal error: ' + errTop)
      return e.json(500, { error: 'Erro ao montar o ranking de XP.' })
    }
  },
  $apis.requireAuth(),
)
