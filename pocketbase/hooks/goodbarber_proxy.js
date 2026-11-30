// Integração GoodBarber Classic — proxy único de API pública.
// Rotas sob /backend/v1/goodbarber/*, exclusivas do Admin Master.
// O token do back office GoodBarber fica na coleção goodbarber_settings
// (regras nulas — só hooks/superuser). Nunca é devolvido ao frontend.
//
// IMPORTANTE (JSVM PocketBase): helpers no topo do arquivo NÃO são visíveis
// dentro dos callbacks de rota — cada callback redefine suas helpers.
//
// Endpoints GoodBarber usados (OpenAPI 3.0.3 do app do cliente):
//   GET   {base}/publicapi/v1/general/prospects/{webzine_id}/
//   PATCH {base}/publicapi/v1/general/prospects/{webzine_id}/prospect/{prospect_id}/
//   GET   {base}/publicapi/v1/general/community/{webzine_id}/groups/
//   POST  {base}/publicapi/v1/general/push/{webzine_id}/            (platform: all)
//   POST  {base}/publicapi/v1/general/push/groups/{webzine_id}/
//   GET   {base}/publicapi/v1/general/stats/downloads/{webzine_id}/
//   GET   {base}/publicapi/v1/general/stats/page_views/{webzine_id}/
//   GET   {base}/publicapi/v1/general/stats/session_time/{webzine_id}/

// ---------------------------------------------------------------------------
// GET /backend/v1/goodbarber/settings — estado da configuração (sem o token)
// ---------------------------------------------------------------------------
routerAdd(
  'GET',
  '/backend/v1/goodbarber/settings',
  (e) => {
    var auth = e.auth
    if (!auth) return e.unauthorizedError('Autenticação necessária')
    var role = auth.getString('role')
    if (role !== 'admin_master' && role !== 'admin') {
      return e.forbiddenError('Acesso restrito ao Admin Master')
    }

    function loadSettings() {
      try {
        var rec = $app.findFirstRecordByFilter('goodbarber_settings', "id != ''")
        return {
          token: rec.getString('token').trim(),
          webzineId: rec.getString('webzine_id').trim(),
          baseUrl: (rec.getString('base_url') || 'https://manager.goodbarber.com').trim(),
        }
      } catch (_) {
        return { token: '', webzineId: '', baseUrl: 'https://manager.goodbarber.com' }
      }
    }

    var s = loadSettings()
    return e.json(200, {
      success: true,
      configured: Boolean(s.token && s.webzineId),
      webzine_id: s.webzineId,
      base_url: s.baseUrl,
      token_masked: s.token ? s.token.slice(0, 4) + '••••••••' + s.token.slice(-4) : '',
    })
  },
  $apis.requireAuth(),
)

// ---------------------------------------------------------------------------
// POST /backend/v1/goodbarber/settings — salva token + webzine_id + base_url
// ---------------------------------------------------------------------------
routerAdd(
  'POST',
  '/backend/v1/goodbarber/settings',
  (e) => {
    var auth = e.auth
    if (!auth) return e.unauthorizedError('Autenticação necessária')
    var role = auth.getString('role')
    if (role !== 'admin_master' && role !== 'admin') {
      return e.forbiddenError('Acesso restrito ao Admin Master')
    }

    var body = e.requestInfo().body || {}
    var token = String(body.token || '').trim()
    var webzineId = String(body.webzine_id || '').trim()
    var baseUrl = String(body.base_url || '').trim() || 'https://manager.goodbarber.com'
    if (!token) return e.badRequestError('Informe o token gerado no back office do GoodBarber')
    if (!webzineId) return e.badRequestError('Informe o webzine_id do app GoodBarber')

    var settingsCol
    try {
      settingsCol = $app.findCollectionByNameOrId('goodbarber_settings')
    } catch (err) {
      return e.json(500, {
        success: false,
        error: 'Coleção goodbarber_settings não encontrada. Rode a migração 1775000020.',
      })
    }

    var rec
    try {
      rec = $app.findFirstRecordByFilter('goodbarber_settings', "id != ''")
      rec.set('token', token)
      rec.set('webzine_id', webzineId)
      rec.set('base_url', baseUrl)
    } catch (_) {
      rec = new Record(settingsCol)
      rec.set('token', token)
      rec.set('webzine_id', webzineId)
      rec.set('base_url', baseUrl)
      rec.set('description', 'Configuração GoodBarber Classic (registro único)')
    }
    try {
      $app.save(rec)
    } catch (saveErr) {
      return e.json(500, { success: false, error: 'Falha ao salvar: ' + String(saveErr) })
    }
    return e.json(200, {
      success: true,
      saved: true,
      webzine_id: webzineId,
      base_url: baseUrl,
      token_masked: token.slice(0, 4) + '••••••••' + token.slice(-4),
    })
  },
  $apis.requireAuth(),
)

// ---------------------------------------------------------------------------
// POST /backend/v1/goodbarber/test — testa conexão (endpoint leve: grupos)
// ---------------------------------------------------------------------------
routerAdd(
  'POST',
  '/backend/v1/goodbarber/test',
  (e) => {
    var auth = e.auth
    if (!auth) return e.unauthorizedError('Autenticação necessária')
    var role = auth.getString('role')
    if (role !== 'admin_master' && role !== 'admin') {
      return e.forbiddenError('Acesso restrito ao Admin Master')
    }

    function loadSettings() {
      try {
        var rec = $app.findFirstRecordByFilter('goodbarber_settings', "id != ''")
        return {
          token: rec.getString('token').trim(),
          webzineId: rec.getString('webzine_id').trim(),
          baseUrl: (rec.getString('base_url') || 'https://manager.goodbarber.com').trim(),
        }
      } catch (_) {
        return { token: '', webzineId: '', baseUrl: 'https://manager.goodbarber.com' }
      }
    }

    function friendlyError(statusCode, gbBody) {
      var code = Number((gbBody && gbBody.error_code) || 0)
      if (code === 1999) {
        return 'Token inválido ou expirado. Gere um novo token no back office do GoodBarber e salve novamente.'
      }
      if (code === 1998) {
        return 'Permissão negada: o token não tem acesso a este recurso. Verifique as permissões do token no back office do GoodBarber.'
      }
      if (statusCode === 401) {
        return 'Não autenticado no GoodBarber: confira o token salvo na aba Configuração.'
      }
      if (statusCode === 404) {
        return 'Recurso não encontrado no GoodBarber: confira o webzine_id e a URL base.'
      }
      if (statusCode === 429) {
        return 'Muitas requisições seguidas ao GoodBarber. Aguarde alguns instantes e tente novamente.'
      }
      var desc = gbBody && (gbBody.error_description || gbBody.error || gbBody.message)
      if (desc) return 'GoodBarber: ' + String(desc)
      return 'Erro ' + statusCode + ' ao chamar a API do GoodBarber'
    }

    var s = loadSettings()
    if (!s.token || !s.webzineId) {
      return e.json(400, {
        success: false,
        error: 'Configure o token e o webzine_id antes de testar a conexão.',
      })
    }
    var url = s.baseUrl + '/publicapi/v1/general/community/' + s.webzineId + '/groups/'
    try {
      var res = $http.send({
        url: url,
        method: 'GET',
        headers: { 'Content-Type': 'application/json', token: s.token },
        timeout: 20,
      })
      var statusCode = res.statusCode || 0
      var gbBody = {}
      try {
        gbBody = res.json || {}
      } catch (_) {
        gbBody = {}
      }
      if (statusCode < 200 || statusCode >= 300) {
        return e.json(200, {
          success: false,
          error: friendlyError(statusCode, gbBody),
          status_code: statusCode,
        })
      }
      var groupCount = 0
      if (Array.isArray(gbBody.groups)) groupCount = gbBody.groups.length
      else if (Array.isArray(gbBody.data)) groupCount = gbBody.data.length
      return e.json(200, {
        success: true,
        message: 'Conexão OK com o GoodBarber (' + groupCount + ' grupo(s) encontrados).',
        groups_found: groupCount,
      })
    } catch (err) {
      return e.json(200, {
        success: false,
        error: 'Falha de rede ao acessar o GoodBarber: ' + String(err),
      })
    }
  },
  $apis.requireAuth(),
)

// ---------------------------------------------------------------------------
// GET /backend/v1/goodbarber/prospects?page=1 — lista paginada
// PATCH /backend/v1/goodbarber/prospects/{prospect_id} — editar nota interna
// GET /backend/v1/goodbarber/groups — lista de grupos
// (rota única com roteamento interno por método)
// ---------------------------------------------------------------------------
function gbRegisterProspectsAndGroups() {
  routerAdd(
    'GET',
    '/backend/v1/goodbarber/prospects',
    (e) => {
      var auth = e.auth
      if (!auth) return e.unauthorizedError('Autenticação necessária')
      var role = auth.getString('role')
      if (role !== 'admin_master' && role !== 'admin') {
        return e.forbiddenError('Acesso restrito ao Admin Master')
      }
      var s = { token: '', webzineId: '', baseUrl: 'https://manager.goodbarber.com' }
      try {
        var rec = $app.findFirstRecordByFilter('goodbarber_settings', "id != ''")
        s.token = rec.getString('token').trim()
        s.webzineId = rec.getString('webzine_id').trim()
        var bu = rec.getString('base_url').trim()
        if (bu) s.baseUrl = bu
      } catch (_) {}
      if (!s.token || !s.webzineId) {
        return e.json(400, { success: false, error: 'not_configured' })
      }
      var page = Math.max(1, Number(e.requestInfo().query.page || 1) || 1)
      var url = s.baseUrl + '/publicapi/v1/general/prospects/' + s.webzineId + '/?page=' + page
      try {
        var res = $http.send({
          url: url,
          method: 'GET',
          headers: { 'Content-Type': 'application/json', token: s.token },
          timeout: 20,
        })
        var statusCode = res.statusCode || 0
        var gbBody = {}
        try {
          gbBody = res.json || {}
        } catch (_) {
          gbBody = {}
        }
        if (statusCode < 200 || statusCode >= 300) {
          return e.json(502, {
            success: false,
            error: 'Falha ao listar prospects (HTTP ' + statusCode + ')',
            status_code: statusCode,
          })
        }
        return e.json(200, { success: true, data: gbBody, status_code: statusCode })
      } catch (err) {
        return e.json(502, { success: false, error: 'Falha de rede: ' + String(err) })
      }
    },
    $apis.requireAuth(),
  )

  routerAdd(
    'PATCH',
    '/backend/v1/goodbarber/prospects/{prospect_id}',
    (e) => {
      var auth = e.auth
      if (!auth) return e.unauthorizedError('Autenticação necessária')
      var role = auth.getString('role')
      if (role !== 'admin_master' && role !== 'admin') {
        return e.forbiddenError('Acesso restrito ao Admin Master')
      }
      var s = { token: '', webzineId: '', baseUrl: 'https://manager.goodbarber.com' }
      try {
        var rec = $app.findFirstRecordByFilter('goodbarber_settings', "id != ''")
        s.token = rec.getString('token').trim()
        s.webzineId = rec.getString('webzine_id').trim()
        var bu = rec.getString('base_url').trim()
        if (bu) s.baseUrl = bu
      } catch (_) {}
      if (!s.token || !s.webzineId) {
        return e.json(400, { success: false, error: 'not_configured' })
      }
      var prospectId = e.request.pathValue('prospect_id') || ''
      if (!prospectId) return e.badRequestError('prospect_id obrigatório')
      var body = e.requestInfo().body || {}
      var note = String(body.note || '').slice(0, 2000)
      var url =
        s.baseUrl +
        '/publicapi/v1/general/prospects/' +
        s.webzineId +
        '/prospect/' +
        encodeURIComponent(prospectId) +
        '/'
      try {
        var res = $http.send({
          url: url,
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', token: s.token },
          body: JSON.stringify({ note: note }),
          timeout: 20,
        })
        var statusCode = res.statusCode || 0
        var gbBody = {}
        try {
          gbBody = res.json || {}
        } catch (_) {
          gbBody = {}
        }
        if (statusCode < 200 || statusCode >= 300) {
          return e.json(502, {
            success: false,
            error: 'Falha ao salvar a nota interna do prospect (HTTP ' + statusCode + ')',
            status_code: statusCode,
          })
        }
        return e.json(200, { success: true, data: gbBody })
      } catch (err) {
        return e.json(502, { success: false, error: 'Falha de rede: ' + String(err) })
      }
    },
    $apis.requireAuth(),
  )

  routerAdd(
    'GET',
    '/backend/v1/goodbarber/groups',
    (e) => {
      var auth = e.auth
      if (!auth) return e.unauthorizedError('Autenticação necessária')
      var role = auth.getString('role')
      if (role !== 'admin_master' && role !== 'admin') {
        return e.forbiddenError('Acesso restrito ao Admin Master')
      }
      var s = { token: '', webzineId: '', baseUrl: 'https://manager.goodbarber.com' }
      try {
        var rec = $app.findFirstRecordByFilter('goodbarber_settings', "id != ''")
        s.token = rec.getString('token').trim()
        s.webzineId = rec.getString('webzine_id').trim()
        var bu = rec.getString('base_url').trim()
        if (bu) s.baseUrl = bu
      } catch (_) {}
      if (!s.token || !s.webzineId) {
        return e.json(400, { success: false, error: 'not_configured' })
      }
      var url = s.baseUrl + '/publicapi/v1/general/community/' + s.webzineId + '/groups/'
      try {
        var res = $http.send({
          url: url,
          method: 'GET',
          headers: { 'Content-Type': 'application/json', token: s.token },
          timeout: 20,
        })
        var statusCode = res.statusCode || 0
        var gbBody = {}
        try {
          gbBody = res.json || {}
        } catch (_) {
          gbBody = {}
        }
        if (statusCode < 200 || statusCode >= 300) {
          return e.json(502, {
            success: false,
            error: 'Falha ao listar grupos (HTTP ' + statusCode + ')',
            status_code: statusCode,
          })
        }
        return e.json(200, { success: true, data: gbBody, status_code: statusCode })
      } catch (err) {
        return e.json(502, { success: false, error: 'Falha de rede: ' + String(err) })
      }
    },
    $apis.requireAuth(),
  )
}
gbRegisterProspectsAndGroups()

// ---------------------------------------------------------------------------
// POST /backend/v1/goodbarber/push — broadcast (todos ou grupos)
// body: { title, message, url?, platform?: 'all'|'ios'|'android', group_ids?: [] }
// ---------------------------------------------------------------------------
routerAdd(
  'POST',
  '/backend/v1/goodbarber/push',
  (e) => {
    var auth = e.auth
    if (!auth) return e.unauthorizedError('Autenticação necessária')
    var role = auth.getString('role')
    if (role !== 'admin_master' && role !== 'admin') {
      return e.forbiddenError('Acesso restrito ao Admin Master')
    }
    var s = { token: '', webzineId: '', baseUrl: 'https://manager.goodbarber.com' }
    try {
      var rec = $app.findFirstRecordByFilter('goodbarber_settings', "id != ''")
      s.token = rec.getString('token').trim()
      s.webzineId = rec.getString('webzine_id').trim()
      var bu = rec.getString('base_url').trim()
      if (bu) s.baseUrl = bu
    } catch (_) {}
    if (!s.token || !s.webzineId) {
      return e.json(400, { success: false, error: 'not_configured' })
    }

    var body = e.requestInfo().body || {}
    var title = String(body.title || '').trim()
    var message = String(body.message || '').trim()
    var platform =
      ['all', 'ios', 'android'].indexOf(String(body.platform || 'all')) >= 0
        ? String(body.platform || 'all')
        : 'all'
    var pushUrl = String(body.url || '').trim()
    var groupIds = []
    if (Array.isArray(body.group_ids)) {
      for (var gi = 0; gi < body.group_ids.length; gi++) {
        groupIds.push(String(body.group_ids[gi]))
      }
    }
    if (!title) return e.badRequestError('Informe o título da notificação')
    if (!message) return e.badRequestError('Informe a mensagem da notificação')

    var payload = {
      title: title,
      message: message,
      platform: platform,
    }
    if (pushUrl) payload.url = pushUrl

    var url
    if (groupIds.length > 0) {
      url = s.baseUrl + '/publicapi/v1/general/push/groups/' + s.webzineId + '/'
      payload.group_ids = groupIds
    } else {
      url = s.baseUrl + '/publicapi/v1/general/push/' + s.webzineId + '/'
    }

    try {
      var res = $http.send({
        url: url,
        method: 'POST',
        headers: { 'Content-Type': 'application/json', token: s.token },
        body: JSON.stringify(payload),
        timeout: 20,
      })
      var statusCode = res.statusCode || 0
      var gbBody = {}
      try {
        gbBody = res.json || {}
      } catch (_) {
        gbBody = {}
      }
      if (statusCode < 200 || statusCode >= 300) {
        return e.json(502, {
          success: false,
          error: 'Falha ao enviar o push (HTTP ' + statusCode + ')',
          status_code: statusCode,
        })
      }
      return e.json(200, {
        success: true,
        message:
          'Notificação criada no GoodBarber para ' +
          (groupIds.length > 0 ? groupIds.length + ' grupo(s)' : 'todos os usuários') +
          '.',
        data: gbBody,
        groups_targeted: groupIds,
        platform: platform,
      })
    } catch (err) {
      return e.json(502, { success: false, error: 'Falha de rede: ' + String(err) })
    }
  },
  $apis.requireAuth(),
)

// ---------------------------------------------------------------------------
// GET /backend/v1/goodbarber/stats?days=30&kind=downloads|page_views|session_time
// ---------------------------------------------------------------------------
routerAdd(
  'GET',
  '/backend/v1/goodbarber/stats',
  (e) => {
    var auth = e.auth
    if (!auth) return e.unauthorizedError('Autenticação necessária')
    var role = auth.getString('role')
    if (role !== 'admin_master' && role !== 'admin') {
      return e.forbiddenError('Acesso restrito ao Admin Master')
    }
    var s = { token: '', webzineId: '', baseUrl: 'https://manager.goodbarber.com' }
    try {
      var rec = $app.findFirstRecordByFilter('goodbarber_settings', "id != ''")
      s.token = rec.getString('token').trim()
      s.webzineId = rec.getString('webzine_id').trim()
      var bu = rec.getString('base_url').trim()
      if (bu) s.baseUrl = bu
    } catch (_) {}
    if (!s.token || !s.webzineId) {
      return e.json(400, { success: false, error: 'not_configured' })
    }

    var query = e.requestInfo().query || {}
    var days = Math.min(365, Math.max(1, Number(query.days || 30) || 30))
    var kind = String(query.kind || '')

    var since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    var until = new Date().toISOString().slice(0, 10)

    function callStats(kindName) {
      var url =
        s.baseUrl +
        '/publicapi/v1/general/stats/' +
        kindName +
        '/' +
        s.webzineId +
        '/?start_date=' +
        since +
        '&end_date=' +
        until
      try {
        return $http.send({
          url: url,
          method: 'GET',
          headers: { 'Content-Type': 'application/json', token: s.token },
          timeout: 20,
        })
      } catch (err) {
        return { statusCode: 0, json: null, err: String(err) }
      }
    }

    function parse(res) {
      var json = {}
      try {
        json = res.json || {}
      } catch (_) {
        json = {}
      }
      var statusCode = res.statusCode || 0
      if (statusCode < 200 || statusCode >= 300) {
        return {
          success: false,
          error: 'HTTP ' + statusCode + (res.err ? ' — ' + res.err : ''),
          data: json,
        }
      }
      return { success: true, data: json }
    }

    var kinds = kind ? [kind] : ['downloads', 'page_views', 'session_time']
    var out = {}
    var anyOk = false
    var firstError = ''
    for (var i = 0; i < kinds.length; i++) {
      var k = kinds[i]
      var parsed = parse(callStats(k))
      out[k] = parsed
      if (parsed.success) {
        anyOk = true
      } else if (!firstError) {
        firstError = k + ': ' + parsed.error
      }
    }

    if (!anyOk) {
      return e.json(502, {
        success: false,
        error: firstError || 'Não foi possível obter as estatísticas do GoodBarber',
        data: out,
      })
    }
    return e.json(200, {
      success: true,
      period: { start_date: since, end_date: until, days: days },
      data: out,
    })
  },
  $apis.requireAuth(),
)
