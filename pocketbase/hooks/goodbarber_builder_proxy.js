// Integração GoodBarber Classic — proxy da Builder API ("My App").
// Rotas sob /backend/v1/goodbarber/builder/*, exclusivas do Admin Master.
// A API key do Builder (módulo "My App") vive na coleção goodbarber_settings
// (regras nulas — só hooks/superuser). Nunca é devolvida ao frontend.
//
// IMPORTANTE (JSVM PocketBase): helpers no topo do arquivo NÃO são visíveis
// dentro dos callbacks de rota — cada callback redefine suas helpers.
//
// API Builder (OpenAPI 3.0.3, classic.goodbarber.dev/myappapi/v1/documentation):
//   Base URL: {builderBase}/myappapi/v1/apps/{webzine_id}
//     builderBase é o host do tipo do app: https://classic.goodbarber.dev
//     (Classic) ou https://commerce.goodbarber.dev (Commerce).
//   GET  /app                                  → estado do app: template de cada
//                                                painel global + funções aplicáveis
//                                                com os valores atuais das options
//   GET  /app/functions/{functionId}           → valores atuais de uma função
//   POST /app/functions/{functionId}           → aplica uma função
//                                                body: {"options": {…}}
//                                                headers: Authorization: Bearer <key>
//                                                + Idempotency-Key (1–255 ASCII visível)
//   Erros: {"status":"error","error":{"code","message","details"}} com status
//   400/401/403/404/409/422/429/503 — traduzidos para PT-BR mais abaixo.

// ---------------------------------------------------------------------------
// GET /backend/v1/goodbarber/builder/settings — estado da config (sem a key)
// ---------------------------------------------------------------------------
routerAdd(
  'GET',
  '/backend/v1/goodbarber/builder/settings',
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
        var burl = (rec.getString('builder_base_url') || '').trim()
        return {
          apiKey: (rec.getString('myapp_api_key') || '').trim(),
          webzineId: rec.getString('webzine_id').trim(),
          builderBaseUrl: burl || 'https://classic.goodbarber.dev',
        }
      } catch (_) {
        return {
          apiKey: '',
          webzineId: '',
          builderBaseUrl: 'https://classic.goodbarber.dev',
        }
      }
    }

    var s = loadSettings()
    return e.json(200, {
      success: true,
      configured: Boolean(s.apiKey && s.webzineId),
      webzine_id: s.webzineId,
      builder_base_url: s.builderBaseUrl,
      api_key_masked: s.apiKey ? s.apiKey.slice(0, 4) + '••••••••' + s.apiKey.slice(-4) : '',
    })
  },
  $apis.requireAuth(),
)

// ---------------------------------------------------------------------------
// POST /backend/v1/goodbarber/builder/settings — salva a key do Builder
// body: { myapp_api_key, builder_base_url? }
// ---------------------------------------------------------------------------
routerAdd(
  'POST',
  '/backend/v1/goodbarber/builder/settings',
  (e) => {
    var auth = e.auth
    if (!auth) return e.unauthorizedError('Autenticação necessária')
    var role = auth.getString('role')
    if (role !== 'admin_master' && role !== 'admin') {
      return e.forbiddenError('Acesso restrito ao Admin Master')
    }

    var body = e.requestInfo().body || {}
    var apiKey = String(body.myapp_api_key || '').trim()
    var builderBaseUrl = String(body.builder_base_url || '').trim()
    if (builderBaseUrl && !/^https:\/\//.test(builderBaseUrl)) {
      return e.badRequestError('A URL base do Builder deve começar com https://')
    }
    if (!builderBaseUrl) builderBaseUrl = 'https://classic.goodbarber.dev'

    var settingsCol
    try {
      settingsCol = $app.findCollectionByNameOrId('goodbarber_settings')
    } catch (err) {
      return e.json(500, {
        success: false,
        error:
          'Coleção goodbarber_settings não encontrada. Rode as migrações 1775000020 e 1775000100.',
      })
    }

    var rec
    try {
      rec = $app.findFirstRecordByFilter('goodbarber_settings', "id != ''")
      rec.set('myapp_api_key', apiKey)
      rec.set('builder_base_url', builderBaseUrl)
    } catch (_) {
      rec = new Record(settingsCol)
      rec.set('myapp_api_key', apiKey)
      rec.set('builder_base_url', builderBaseUrl)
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
      builder_base_url: builderBaseUrl,
      api_key_masked: apiKey ? apiKey.slice(0, 4) + '••••••••' + apiKey.slice(-4) : '',
    })
  },
  $apis.requireAuth(),
)

// ---------------------------------------------------------------------------
// Helpers de erro da Builder API — PT-BR. DUPLICADOS em cada callback:
// no JSVM, helpers de topo não são visíveis dentro das rotas.
// Códigos conhecidos (Public + Builder): 1999 AUTHENTICATION_FAILED,
// 1998 PERMISSION_DENIED, 1995 METHOD_NOT_ALLOWED, 3999 INVALID_INPUT.
// Builder: {"status":"error","error":{"code","message","details"}}
// ---------------------------------------------------------------------------
//
// function gbBuilderError(status, parsed, rawText) → mensagem PT-BR
//
// ---------------------------------------------------------------------------
// GET /backend/v1/goodbarber/builder/app — lê o estado do app (GET /app):
// painéis globais + funções aplicáveis com os valores atuais das options.
// Resposta normalizada: { success, configured, functions: [{ id, options }] }
// ---------------------------------------------------------------------------
routerAdd(
  'GET',
  '/backend/v1/goodbarber/builder/app',
  (e) => {
    var auth = e.auth
    if (!auth) return e.unauthorizedError('Autenticação necessária')
    var role = auth.getString('role')
    if (role !== 'admin_master' && role !== 'admin') {
      return e.forbiddenError('Acesso restrito ao Admin Master')
    }

    function gbBuilderError(status, parsed, rawText) {
      var code = ''
      var msg = ''
      if (parsed && parsed.error) {
        code = String(parsed.error.code || '')
        msg = String(parsed.error.message || '')
      }
      if (status === 401 || code === '1999') {
        return 'API key do Builder ("My App") ausente, inválida ou revogada. Confira no back office do GoodBarber (painel de API, módulo "My App").'
      }
      if (status === 403 || code === '1998') {
        return 'A API key do Builder não tem permissão para esta operação (módulo "My App" precisa estar habilitado na key).'
      }
      if (status === 404) {
        return 'Recurso não encontrado na Builder API. Verifique o webzine_id e a URL base do Builder.'
      }
      if (status === 409) {
        return 'Conflito de idempotência na Builder API. Tente novamente em alguns instantes.'
      }
      if (status === 422 || status === 400 || code === '3999') {
        return (
          'Entrada inválida para a Builder API: ' +
          (msg || rawText || 'verifique os valores enviados.')
        )
      }
      if (status === 429) {
        return 'Muitas requisições à Builder API. Aguarde um instante e tente novamente.'
      }
      if (status === 503) {
        return 'A Builder API do GoodBarber está temporariamente indisponível. Tente novamente mais tarde.'
      }
      if (msg) return 'Erro do GoodBarber: ' + msg
      return 'Erro inesperado na Builder API (HTTP ' + status + ').'
    }

    function loadSettings() {
      try {
        var rec = $app.findFirstRecordByFilter('goodbarber_settings', "id != ''")
        var burl = (rec.getString('builder_base_url') || '').trim()
        return {
          apiKey: (rec.getString('myapp_api_key') || '').trim(),
          webzineId: rec.getString('webzine_id').trim(),
          builderBaseUrl: burl || 'https://classic.goodbarber.dev',
        }
      } catch (_) {
        return { apiKey: '', webzineId: '', builderBaseUrl: 'https://classic.goodbarber.dev' }
      }
    }

    var s = loadSettings()
    if (!s.apiKey || !s.webzineId) {
      return e.json(200, {
        success: false,
        configured: false,
        error:
          'Configure a API key do módulo "My App" e o webzine_id na aba Configuração antes de ler as configurações avançadas do app.',
      })
    }

    var url = s.builderBaseUrl + '/myappapi/v1/apps/' + s.webzineId + '/app'
    var res = $http.send({
      url: url,
      method: 'GET',
      headers: {
        Authorization: 'Bearer ' + s.apiKey,
        Accept: 'application/json',
      },
      timeout: 30,
    })

    var raw = res.body || ''
    var parsed = null
    try {
      parsed = JSON.parse(raw)
    } catch (_) {
      parsed = null
    }

    if (res.statusCode >= 400) {
      return e.json(200, {
        success: false,
        configured: true,
        error: gbBuilderError(res.statusCode, parsed, raw),
      })
    }

    // Normalização: a Builder API devolve o estado do app com funções
    // aplicáveis (cada uma com as options atuais). Aceitamos formatos
    // diferentes sem quebrar: lista de funções, objeto de painéis ou
    // objeto plano de configurações.
    var functions = []
    if (parsed && Array.isArray(parsed.functions)) {
      functions = parsed.functions
    } else if (parsed && Array.isArray(parsed.data && parsed.data.functions)) {
      functions = parsed.data.functions
    } else if (parsed && typeof parsed === 'object') {
      functions = [{ id: 'app', options: parsed }]
    }

    return e.json(200, {
      success: true,
      configured: true,
      builder_base_url: s.builderBaseUrl,
      functions: functions,
    })
  },
  $apis.requireAuth(),
)

// ---------------------------------------------------------------------------
// GET /backend/v1/goodbarber/builder/app/functions/{functionId}
// Lê os valores atuais de uma função (painel) da Builder API.
// ---------------------------------------------------------------------------
routerAdd(
  'GET',
  '/backend/v1/goodbarber/builder/app/functions/{functionId}',
  (e) => {
    var auth = e.auth
    if (!auth) return e.unauthorizedError('Autenticação necessária')
    var role = auth.getString('role')
    if (role !== 'admin_master' && role !== 'admin') {
      return e.forbiddenError('Acesso restrito ao Admin Master')
    }

    function gbBuilderError(status, parsed, rawText) {
      var code = ''
      var msg = ''
      if (parsed && parsed.error) {
        code = String(parsed.error.code || '')
        msg = String(parsed.error.message || '')
      }
      if (status === 401 || code === '1999') {
        return 'API key do Builder ("My App") ausente, inválida ou revogada.'
      }
      if (status === 403 || code === '1998') {
        return 'A API key do Builder não tem permissão para esta operação (módulo "My App" precisa estar habilitado na key).'
      }
      if (status === 404) {
        return 'Função não encontrada na Builder API. Verifique o identificador e a URL base do Builder.'
      }
      if (status === 422 || status === 400 || code === '3999') {
        return (
          'Entrada inválida para a Builder API: ' +
          (msg || rawText || 'verifique os valores enviados.')
        )
      }
      if (status === 429) return 'Muitas requisições à Builder API. Aguarde um instante.'
      if (status === 503) return 'A Builder API do GoodBarber está temporariamente indisponível.'
      if (msg) return 'Erro do GoodBarber: ' + msg
      return 'Erro inesperado na Builder API (HTTP ' + status + ').'
    }

    function loadSettings() {
      try {
        var rec = $app.findFirstRecordByFilter('goodbarber_settings', "id != ''")
        var burl = (rec.getString('builder_base_url') || '').trim()
        return {
          apiKey: (rec.getString('myapp_api_key') || '').trim(),
          webzineId: rec.getString('webzine_id').trim(),
          builderBaseUrl: burl || 'https://classic.goodbarber.dev',
        }
      } catch (_) {
        return { apiKey: '', webzineId: '', builderBaseUrl: 'https://classic.goodbarber.dev' }
      }
    }

    var s = loadSettings()
    if (!s.apiKey || !s.webzineId) {
      return e.json(200, {
        success: false,
        configured: false,
        error: 'Configure a API key do módulo "My App" e o webzine_id na aba Configuração.',
      })
    }

    var functionId = e.request.pathValue('functionId') || ''
    if (!/^[A-Za-z0-9_.:-]+$/.test(functionId)) {
      return e.badRequestError('Identificador de função inválido.')
    }

    var url =
      s.builderBaseUrl +
      '/myappapi/v1/apps/' +
      s.webzineId +
      '/app/functions/' +
      encodeURIComponent(functionId)
    var res = $http.send({
      url: url,
      method: 'GET',
      headers: { Authorization: 'Bearer ' + s.apiKey, Accept: 'application/json' },
      timeout: 30,
    })

    var raw = res.body || ''
    var parsed = null
    try {
      parsed = JSON.parse(raw)
    } catch (_) {
      parsed = null
    }

    if (res.statusCode >= 400) {
      return e.json(200, {
        success: false,
        configured: true,
        error: gbBuilderError(res.statusCode, parsed, raw),
      })
    }

    var options =
      (parsed && (parsed.options || (parsed.data && parsed.data.options))) || parsed || {}
    return e.json(200, {
      success: true,
      configured: true,
      function_id: functionId,
      options: options,
    })
  },
  $apis.requireAuth(),
)

// ---------------------------------------------------------------------------
// POST /backend/v1/goodbarber/builder/app/functions/{functionId}
// Aplica uma função da Builder API. body: { options: {...}, idempotency_key? }
// ---------------------------------------------------------------------------
routerAdd(
  'POST',
  '/backend/v1/goodbarber/builder/app/functions/{functionId}',
  (e) => {
    var auth = e.auth
    if (!auth) return e.unauthorizedError('Autenticação necessária')
    var role = auth.getString('role')
    if (role !== 'admin_master' && role !== 'admin') {
      return e.forbiddenError('Acesso restrito ao Admin Master')
    }

    function gbBuilderError(status, parsed, rawText) {
      var code = ''
      var msg = ''
      if (parsed && parsed.error) {
        code = String(parsed.error.code || '')
        msg = String(parsed.error.message || '')
      }
      if (status === 401 || code === '1999') {
        return 'API key do Builder ("My App") ausente, inválida ou revogada.'
      }
      if (status === 403 || code === '1998') {
        return 'A API key do Builder não tem permissão para aplicar esta função (módulo "My App" precisa estar habilitado na key).'
      }
      if (status === 404) {
        return 'Função não encontrada na Builder API. Atualize a aba e tente novamente.'
      }
      if (status === 409) {
        return 'Conflito de idempotência: esta mesma operação já foi aplicada recentemente. Clique em Recarregar do GoodBarber para ver o estado atual.'
      }
      if (status === 422 || status === 400 || code === '3999') {
        return (
          'O GoodBarber rejeitou os valores enviados: ' +
          (msg || rawText || 'verifique o JSON das options.')
        )
      }
      if (status === 429)
        return 'Muitas requisições à Builder API. Aguarde um instante e tente novamente.'
      if (status === 503)
        return 'A Builder API do GoodBarber está temporariamente indisponível. Tente novamente mais tarde.'
      if (msg) return 'Erro do GoodBarber: ' + msg
      return 'Erro inesperado na Builder API (HTTP ' + status + ').'
    }

    function loadSettings() {
      try {
        var rec = $app.findFirstRecordByFilter('goodbarber_settings', "id != ''")
        var burl = (rec.getString('builder_base_url') || '').trim()
        return {
          apiKey: (rec.getString('myapp_api_key') || '').trim(),
          webzineId: rec.getString('webzine_id').trim(),
          builderBaseUrl: burl || 'https://classic.goodbarber.dev',
        }
      } catch (_) {
        return { apiKey: '', webzineId: '', builderBaseUrl: 'https://classic.goodbarber.dev' }
      }
    }

    var s = loadSettings()
    if (!s.apiKey || !s.webzineId) {
      return e.json(200, {
        success: false,
        configured: false,
        error: 'Configure a API key do módulo "My App" e o webzine_id na aba Configuração.',
      })
    }

    var body = e.requestInfo().body || {}
    var options = body.options
    if (!options || typeof options !== 'object' || Array.isArray(options)) {
      return e.badRequestError('Envie "options" como um objeto JSON (as configurações a aplicar).')
    }
    var functionId = e.request.pathValue('functionId') || ''
    if (!/^[A-Za-z0-9_.:-]+$/.test(functionId)) {
      return e.badRequestError('Identificador de função inválido.')
    }

    // Idempotency-Key: 1–255 caracteres ASCII visíveis, único por operação.
    var idemKey = String(body.idempotency_key || '').trim()
    if (!idemKey) {
      idemKey = 'gb-' + functionId + '-' + Date.now() + '-' + Math.floor(Math.random() * 100000)
    }
    if (idemKey.length > 255) idemKey = idemKey.slice(0, 255)

    var url =
      s.builderBaseUrl +
      '/myappapi/v1/apps/' +
      s.webzineId +
      '/app/functions/' +
      encodeURIComponent(functionId)
    var res = $http.send({
      url: url,
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + s.apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'Idempotency-Key': idemKey,
      },
      body: JSON.stringify({ options: options }),
      timeout: 60,
    })

    var raw = res.body || ''
    var parsed = null
    try {
      parsed = JSON.parse(raw)
    } catch (_) {
      parsed = null
    }

    if (res.statusCode >= 400) {
      return e.json(200, {
        success: false,
        configured: true,
        error: gbBuilderError(res.statusCode, parsed, raw),
      })
    }

    var result = (parsed && (parsed.result || parsed.data)) || parsed || { applied: true }
    return e.json(200, {
      success: true,
      configured: true,
      function_id: functionId,
      result: result,
    })
  },
  $apis.requireAuth(),
)

// ---------------------------------------------------------------------------
// POST /backend/v1/goodbarber/builder/test — testa a API key do Builder
// fazendo um GET /app (leitura). Falha suave quando não configurada.
// ---------------------------------------------------------------------------
routerAdd(
  'POST',
  '/backend/v1/goodbarber/builder/test',
  (e) => {
    var auth = e.auth
    if (!auth) return e.unauthorizedError('Autenticação necessária')
    var role = auth.getString('role')
    if (role !== 'admin_master' && role !== 'admin') {
      return e.forbiddenError('Acesso restrito ao Admin Master')
    }

    function gbBuilderError(status, parsed, rawText) {
      var code = ''
      var msg = ''
      if (parsed && parsed.error) {
        code = String(parsed.error.code || '')
        msg = String(parsed.error.message || '')
      }
      if (status === 401 || code === '1999') {
        return 'API key do Builder ("My App") inválida ou revogada. Gere uma nova no painel de API do back office (módulo "My App").'
      }
      if (status === 403 || code === '1998') {
        return 'A API key do Builder não tem o módulo "My App" habilitado. Edite a key no painel de API do back office e habilite o módulo.'
      }
      if (status === 404) {
        return 'Webzine não encontrado na Builder API. Confira o webzine_id e a URL base do Builder.'
      }
      if (status === 429)
        return 'Muitas requisições à Builder API. Aguarde um instante e teste novamente.'
      if (status === 503) return 'A Builder API do GoodBarber está temporariamente indisponível.'
      if (msg) return 'Erro do GoodBarber: ' + msg
      return 'Erro inesperado na Builder API (HTTP ' + status + ').'
    }

    function loadSettings() {
      try {
        var rec = $app.findFirstRecordByFilter('goodbarber_settings', "id != ''")
        var burl = (rec.getString('builder_base_url') || '').trim()
        return {
          apiKey: (rec.getString('myapp_api_key') || '').trim(),
          webzineId: rec.getString('webzine_id').trim(),
          builderBaseUrl: burl || 'https://classic.goodbarber.dev',
        }
      } catch (_) {
        return { apiKey: '', webzineId: '', builderBaseUrl: 'https://classic.goodbarber.dev' }
      }
    }

    var s = loadSettings()
    if (!s.apiKey) {
      return e.json(200, {
        success: false,
        skipped: true,
        error:
          'A API key do módulo "My App" (Builder) ainda não foi configurada. Ela é opcional, mas é necessária para a aba Configurações avançadas.',
      })
    }
    if (!s.webzineId) {
      return e.json(200, {
        success: false,
        skipped: true,
        error: 'Configure o webzine_id na aba Configuração antes de testar a conexão do Builder.',
      })
    }

    var url = s.builderBaseUrl + '/myappapi/v1/apps/' + s.webzineId + '/app'
    var res = $http.send({
      url: url,
      method: 'GET',
      headers: { Authorization: 'Bearer ' + s.apiKey, Accept: 'application/json' },
      timeout: 20,
    })

    var raw = res.body || ''
    var parsed = null
    try {
      parsed = JSON.parse(raw)
    } catch (_) {
      parsed = null
    }

    if (res.statusCode >= 400) {
      return e.json(200, { success: false, error: gbBuilderError(res.statusCode, parsed, raw) })
    }

    var count = 0
    try {
      var fns = (parsed && (parsed.functions || (parsed.data && parsed.data.functions))) || null
      if (Array.isArray(fns)) count = fns.length
      else if (parsed && typeof parsed === 'object') count = 1
    } catch (_) {
      count = 0
    }

    return e.json(200, {
      success: true,
      builder_base_url: s.builderBaseUrl,
      message:
        'Conexão com a Builder API ("My App") estabelecida!' +
        (count > 0 ? ' A leitura das configurações avançadas está funcionando.' : ''),
    })
  },
  $apis.requireAuth(),
)
