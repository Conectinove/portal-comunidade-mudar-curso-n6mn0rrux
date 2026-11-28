// Central de Configurações (/comunidade/configuracoes) — persistência admin unificada.
// Guarda cada seção do painel como um documento JSON em app_settings (value_text),
// reutilizando a coleção existente em vez de criar novas coleções.
routerAdd(
  'GET',
  '/backend/v1/admin-settings/{key}',
  (e) => {
    const auth = e.auth
    if (!auth) return e.unauthorizedError('Autenticação necessária')
    const key = e.request.pathValue('key') || ''
    const role = auth.getString('role')
    const isPortaisKey = key.indexOf('portais_') === 0
    const allowed =
      role === 'admin_master' ||
      role === 'admin' ||
      ((role === 'professor' || role === 'vendedor') && isPortaisKey)
    if (!allowed) {
      return e.forbiddenError('Acesso restrito — seu perfil não pode ler esta seção')
    }
    if (!/^[a-z0-9_-]{1,64}$/.test(key)) {
      return e.badRequestError('Chave inválida')
    }
    try {
      const rec = $app.findFirstRecordByFilter('app_settings', "key = '" + key + "'")
      return e.json(200, { key: key, value: JSON.parse(rec.getString('value_text') || '{}') })
    } catch (_) {
      return e.json(200, { key: key, value: null })
    }
  },
  $apis.requireAuth(),
)

routerAdd(
  'POST',
  '/backend/v1/admin-settings/{key}',
  (e) => {
    const auth = e.auth
    if (!auth) return e.unauthorizedError('Autenticação necessária')
    const key = e.request.pathValue('key') || ''
    const role = auth.getString('role')
    const isPortaisKey = key.indexOf('portais_') === 0
    const allowed =
      role === 'admin_master' ||
      role === 'admin' ||
      ((role === 'professor' || role === 'vendedor') && isPortaisKey)
    if (!allowed) {
      return e.forbiddenError('Acesso restrito — seu perfil não pode editar esta seção')
    }
    if (!/^[a-z0-9_-]{1,64}$/.test(key)) {
      return e.badRequestError('Chave inválida')
    }
    const body = e.requestInfo().body || {}
    const value = body.value === undefined ? {} : body.value
    if (typeof value !== 'object' || value === null) {
      return e.badRequestError('value deve ser um objeto')
    }
    const jsonText = JSON.stringify(value)

    // Auditoria de Configurações (/portais): registra de → para por campo.
    if (isPortaisKey && key !== 'portais_auditoria') {
      try {
        var oldVal = {}
        try {
          var prevRec = $app.findFirstRecordByFilter('app_settings', "key = '" + key + "'")
          oldVal = JSON.parse(prevRec.getString('value_text') || '{}')
        } catch (_) {}
        var changes = []
        for (var fk in value) {
          if (fk === 'savedAt') continue
          var before = oldVal[fk] === undefined || oldVal[fk] === null ? '' : String(oldVal[fk])
          var after = value[fk] === undefined || value[fk] === null ? '' : String(value[fk])
          if (before !== after) changes.push({ field: fk, de: before, para: after })
        }
        if (changes.length > 0) {
          var auditItems = []
          try {
            var ar = $app.findFirstRecordByFilter('app_settings', "key = 'portais_auditoria'")
            var parsed = JSON.parse(ar.getString('value_text') || '{}')
            auditItems = parsed.items || []
          } catch (_) {}
          for (var ci = 0; ci < changes.length; ci++) {
            auditItems.unshift({
              section: key,
              field: changes[ci].field,
              de: changes[ci].de,
              para: changes[ci].para,
              user: auth.getString('name') || auth.getString('email') || '',
              at: new Date().toISOString(),
            })
          }
          if (auditItems.length > 200) auditItems = auditItems.slice(0, 200)
          var auditJson = JSON.stringify({ items: auditItems })
          try {
            var ar2 = $app.findFirstRecordByFilter('app_settings', "key = 'portais_auditoria'")
            ar2.set('value_text', auditJson)
            $app.save(ar2)
          } catch (_) {
            var col = $app.findCollectionByNameOrId('app_settings')
            var nr = new Record(col)
            nr.set('key', 'portais_auditoria')
            nr.set('value_text', auditJson)
            $app.save(nr)
          }
        }
      } catch (_) {}
    }

    try {
      const rec = $app.findFirstRecordByFilter('app_settings', "key = '" + key + "'")
      rec.set('value_text', jsonText)
      $app.save(rec)
      return e.json(200, { key: key, value: value, saved: true })
    } catch (_) {
      const collection = $app.findCollectionByNameOrId('app_settings')
      const rec = new Record(collection)
      rec.set('key', key)
      rec.set('value_text', jsonText)
      rec.set('description', 'Central de Configurações — seção ' + key)
      $app.save(rec)
      return e.json(200, { key: key, value: value, saved: true })
    }
  },
  $apis.requireAuth(),
)

// Refino de SEO com IA (Skip AI Gateway) — usado pelos botões "Refinar com IA" e
// "Instruir IA" dos campos Título/Descrição SEO do painel SEO.
routerAdd(
  'POST',
  '/backend/v1/admin-settings/seo-ai',
  (e) => {
    const auth = e.auth
    if (!auth) return e.unauthorizedError('Autenticação necessária')
    if (auth.getString('role') !== 'admin_master' && auth.getString('role') !== 'admin') {
      return e.forbiddenError('Acesso restrito a administradores')
    }
    const body = e.requestInfo().body || {}
    const mode = body.mode === 'instruct' ? 'instruct' : 'refine'
    const field = body.field === 'description' ? 'description' : 'title'
    const text = String(body.text || '').trim()
    const instruction = String(body.instruction || '').trim()
    if (!text) return e.badRequestError('Informe o texto atual para a IA trabalhar.')

    const limit = field === 'description' ? 'no maximo 155 caracteres' : 'entre 50 e 60 caracteres'
    const prompt =
      (mode === 'instruct'
        ? 'Reescreva a ' +
          (field === 'description' ? 'meta description' : 'title tag') +
          ' de um portal de cursos online seguindo esta instrucao do administrador: "' +
          instruction +
          '". '
        : 'Melhore a ' +
          (field === 'description' ? 'meta description' : 'title tag') +
          ' de um portal de cursos online mantendo a ideia central. ') +
      'Texto atual: "' +
      text +
      '". Responda SOMENTE com o texto final, ' +
      limit +
      ', em portugues.'

    try {
      const reply = $ai.chat({
        model: 'fast',
        messages: [{ role: 'user', content: prompt }],
      })
      let out = ''
      try {
        out = reply.choices[0].message.content || ''
      } catch (_) {
        out = ''
      }
      out = out
        .trim()
        .replace(/^["']|["']$/g, '')
        .slice(0, field === 'description' ? 155 : 60)
      if (!out) return e.json(200, { success: false, error: 'A IA nao retornou texto.' })
      return e.json(200, { success: true, text: out })
    } catch (aiErr) {
      return e.json(200, { success: false, error: 'Falha na IA: ' + String(aiErr) })
    }
  },
  $apis.requireAuth(),
)
