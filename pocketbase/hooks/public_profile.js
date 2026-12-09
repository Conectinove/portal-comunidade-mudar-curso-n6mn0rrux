// Perfil público de aluno (F1) — endpoint público, sem autenticação.
// Devolve apenas dados não sensíveis: nome, avatar, nível/XP, ofensiva,
// badges, materiais publicados e resgates recentes.
routerAdd(
  'GET',
  '/backend/v1/public-profiles/{id}',
  (e) => {
    const id = e.request.pathValue('id') || ''
    if (!/^[a-z0-9]{15}$/.test(id)) {
      return e.badRequestError('Id de usuário inválido')
    }

    let user = null
    try {
      user = $app.findRecordById('users', id)
    } catch (_) {
      return e.notFoundError('Perfil não encontrado')
    }

    // Usuário desativado não tem perfil público
    if (user.getBool('disabled')) {
      return e.notFoundError('Perfil não encontrado')
    }

    function safeList(colName, filter, sort, limit) {
      let col = null
      try {
        col = $app.findCollectionByNameOrId(colName)
      } catch (_) {
        return []
      }
      try {
        const records = $app.findRecordsByFilter(col.name, filter, sort, limit, 0)
        const out = []
        for (const r of records) {
          const item = { id: r.id, created: r.getString('created') }
          for (const key of [
            'name',
            'label',
            'nome',
            'description',
            'title',
            'track',
            'type',
            'file',
            'external_url',
            'status',
            'reward',
            'icon',
          ]) {
            try {
              const v = r.get(key)
              if (v !== undefined && v !== null && v !== '') item[key] = v
            } catch (_) {}
          }
          out.push(item)
        }
        return out
      } catch (_) {
        return []
      }
    }

    function rewardName(rewardId) {
      if (!rewardId) return ''
      try {
        const r = $app.findRecordById('rewards', rewardId)
        return r.getString('name')
      } catch (_) {
        return ''
      }
    }

    const badgesRaw = safeList('badges', 'user = "' + id + '"', '-created', 50)
    const badges = []
    for (const b of badgesRaw) {
      badges.push({
        id: b.id,
        created: b.created,
        name: b.label || b.nome || b.name || 'Conquista',
        description: b.description || '',
        icon: b.icon || '',
      })
    }

    const materials = safeList('study_materials', 'uploaded_by = "' + id + '"', '-created', 30)

    const redemptionsRaw = safeList('redemptions', 'user = "' + id + '"', '-created', 10)
    const redemptions = []
    for (const r of redemptionsRaw) {
      const rewardId = String(r.reward || '')
      redemptions.push({
        id: r.id,
        created: r.created,
        status: r.status || 'pendente',
        reward_name: rewardName(rewardId) || 'Recompensa',
      })
    }

    return e.json(200, {
      success: true,
      data: {
        profile: {
          id: user.id,
          name: user.getString('name'),
          avatar: user.getString('avatar'),
          role: user.getString('role'),
          xp_total: user.getInt('xp_total'),
          streak: user.getInt('streak'),
          collectionId: user.collection().id,
        },
        badges: badges,
        materials: materials,
        redemptions: redemptions,
      },
    })
  },
  // Rota pública — sem $apis.requireAuth()
)
