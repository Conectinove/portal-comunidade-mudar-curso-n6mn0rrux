/**
 * Proxy MCP do ConectInove — o portal fala com o servidor MCP da Escola Avançada
 * via JSON-RPC 2.0 over HTTP (Streamable HTTP, com handshake initialize).
 * A URL com o token ia= é credencial: vive SOMENTE aqui no backend.
 * Rotas (autenticadas, restritas a admin):
 *   POST /backend/v1/mcp_proxy/tools_list           → lista as tools do servidor
 *   POST /backend/v1/mcp_proxy/{tool}               → executa uma tool (body: { arguments })
 * Leads criados via criar_lead / atualizar_lead / registrar_interesse_whatsapp são
 * gravados também em crm_leads (fire-and-forget, idempotente por e-mail+telefone).
 */

routerAdd(
  'POST',
  '/backend/v1/mcp_proxy/tools_list',
  (e) => {
    // ---- constantes locais (JSVM não compartilha top-level entre callbacks) ----
    var MCP_URL =
      'https://mcp.escolaavancada.com.br/?ia=iyw7wgGirujqZmGpYOrSvN8DG8eaPeHZWdYyQ2YOtKrmkFLMG4FIJWiSbBh_nzLXZFjBT_rqGM56kQmHHjP0hEwWO8TOvigC30McH674a4MDBezq-Kn0Gh1l2j4Nhm0ZysJGzGU'
    var MCP_TIMEOUT = 10

    // ---- validação de acesso -------------------------------------------------
    if (!e.auth) {
      return e.json(401, { sucesso: false, mensagem: 'Autenticação necessária.' })
    }
    var role = ''
    try {
      role = String(e.auth.get('role') || '')
    } catch (_) {
      role = ''
    }
    if (role !== 'admin_master' && role !== 'admin') {
      return e.json(403, { sucesso: false, mensagem: 'Acesso restrito a administradores.' })
    }

    // ---- helpers locais (JSVM não compartilha top-level entre callbacks) ----
    function rpcId() {
      return Date.now()
    }
    function parseRes(res) {
      var data = null
      try {
        data = res.json
      } catch (_) {
        var bodyStr = String(res.body || '')
        var idx = bodyStr.indexOf('{')
        if (idx >= 0) {
          try {
            data = JSON.parse(bodyStr.slice(idx))
          } catch (_) {
            data = { raw: bodyStr }
          }
        } else {
          data = { raw: bodyStr }
        }
      }
      return data
    }
    function sessionHeader(res) {
      try {
        var h = res.headers || {}
        return h['Mcp-Session-Id'] || h['mcp-session-id'] || h['MCP-Session-Id'] || ''
      } catch (_) {
        return ''
      }
    }
    function ensureSession() {
      try {
        var res = $http.send({
          url: MCP_URL,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json, text/event-stream',
          },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: rpcId(),
            method: 'initialize',
            params: {
              protocolVersion: '2025-03-26',
              capabilities: {},
              clientInfo: { name: 'portal-mudarcurso', version: '1.0.0' },
            },
          }),
          timeout: MCP_TIMEOUT,
        })
        return sessionHeader(res)
      } catch (_) {
        return ''
      }
    }
    function rpc(method, params) {
      var sessionId = ensureSession()
      var payload = { jsonrpc: '2.0', id: rpcId(), method: method }
      if (params) payload.params = params
      var headers = {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      }
      if (sessionId) headers['Mcp-Session-Id'] = sessionId
      var res = $http.send({
        url: MCP_URL,
        method: 'POST',
        headers: headers,
        body: JSON.stringify(payload),
        timeout: MCP_TIMEOUT,
      })
      if (res.statusCode === 400) {
        sessionId = ensureSession()
        if (sessionId) {
          headers['Mcp-Session-Id'] = sessionId
          res = $http.send({
            url: MCP_URL,
            method: 'POST',
            headers: headers,
            body: JSON.stringify(payload),
            timeout: MCP_TIMEOUT,
          })
        }
      }
      return { statusCode: res.statusCode, data: parseRes(res) }
    }

    // ---- execução ------------------------------------------------------------
    try {
      var r = rpc('tools/list', {})
      if (r.statusCode < 200 || r.statusCode >= 300) {
        return e.json(200, {
          sucesso: false,
          mensagem: 'O servidor MCP respondeu HTTP ' + r.statusCode + ' em tools/list.',
          http_status: r.statusCode,
          data: r.data,
        })
      }
      var allTools = (r.data && r.data.result && r.data.result.tools) || []
      // Propaga annotations do servidor MCP (readOnlyHint etc.) para o payload
      // — alimenta o badge leitura/escrita do FerramentasMcpPanel.
      var tools = []
      for (var i = 0; i < allTools.length; i++) {
        var t = allTools[i]
        if (!t || typeof t.name !== 'string') continue
        var annotations = t.annotations || {}
        var readOnlyHint =
          typeof annotations.readOnlyHint === 'boolean' ? annotations.readOnlyHint : null
        var isWriteByName =
          t.name === 'criar_lead' ||
          t.name === 'atualizar_lead' ||
          t.name === 'registrar_interesse_whatsapp'
        var writable = readOnlyHint === null ? isWriteByName : !readOnlyHint
        tools.push({
          name: t.name,
          title: t.title || t.name,
          description: t.description || '',
          inputSchema: t.inputSchema || {},
          annotations: annotations,
          readOnlyHint: readOnlyHint,
          writable: writable,
        })
      }
      return e.json(200, { sucesso: true, tools: tools })
    } catch (err) {
      console.error('[mcp_conectinove] tools_list falhou:', err)
      return e.json(200, {
        sucesso: false,
        mensagem:
          'Não foi possível falar com o servidor MCP (timeout de ' +
          MCP_TIMEOUT +
          's ou indisponível): ' +
          String(err),
      })
    }
  },
  $apis.requireAuth(),
)

routerAdd(
  'POST',
  '/backend/v1/mcp_proxy/{tool}',
  (e) => {
    var WRITE_TOOLS = ['criar_lead', 'atualizar_lead', 'registrar_interesse_whatsapp']

    // ---- constantes locais (JSVM não compartilha top-level entre callbacks) ----
    var MCP_URL =
      'https://mcp.escolaavancada.com.br/?ia=iyw7wgGirujqZmGpYOrSvN8DG8eaPeHZWdYyQ2YOtKrmkFLMG4FIJWiSbBh_nzLXZFjBT_rqGM56kQmHHjP0hEwWO8TOvigC30McH674a4MDBezq-Kn0Gh1l2j4Nhm0ZysJGzGU'
    var MCP_TIMEOUT = 10

    // ---- validação de acesso -------------------------------------------------
    if (!e.auth) {
      return e.json(401, { sucesso: false, mensagem: 'Autenticação necessária.' })
    }
    var role = ''
    try {
      role = String(e.auth.get('role') || '')
    } catch (_) {
      role = ''
    }
    if (role !== 'admin_master' && role !== 'admin') {
      return e.json(403, { sucesso: false, mensagem: 'Acesso restrito a administradores.' })
    }

    // ---- helpers locais -------------------------------------------------------
    function rpcId() {
      return Date.now()
    }
    function parseRes(res) {
      var data = null
      try {
        data = res.json
      } catch (_) {
        var bodyStr = String(res.body || '')
        var idx = bodyStr.indexOf('{')
        if (idx >= 0) {
          try {
            data = JSON.parse(bodyStr.slice(idx))
          } catch (_) {
            data = { raw: bodyStr }
          }
        } else {
          data = { raw: bodyStr }
        }
      }
      return data
    }
    function sessionHeader(res) {
      try {
        var h = res.headers || {}
        return h['Mcp-Session-Id'] || h['mcp-session-id'] || h['MCP-Session-Id'] || ''
      } catch (_) {
        return ''
      }
    }
    function ensureSession() {
      try {
        var res = $http.send({
          url: MCP_URL,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json, text/event-stream',
          },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: rpcId(),
            method: 'initialize',
            params: {
              protocolVersion: '2025-03-26',
              capabilities: {},
              clientInfo: { name: 'portal-mudarcurso', version: '1.0.0' },
            },
          }),
          timeout: MCP_TIMEOUT,
        })
        return sessionHeader(res)
      } catch (_) {
        return ''
      }
    }
    function rpc(method, params) {
      var sessionId = ensureSession()
      var payload = { jsonrpc: '2.0', id: rpcId(), method: method }
      if (params) payload.params = params
      var headers = {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      }
      if (sessionId) headers['Mcp-Session-Id'] = sessionId
      var res = $http.send({
        url: MCP_URL,
        method: 'POST',
        headers: headers,
        body: JSON.stringify(payload),
        timeout: MCP_TIMEOUT,
      })
      if (res.statusCode === 400) {
        sessionId = ensureSession()
        if (sessionId) {
          headers['Mcp-Session-Id'] = sessionId
          res = $http.send({
            url: MCP_URL,
            method: 'POST',
            headers: headers,
            body: JSON.stringify(payload),
            timeout: MCP_TIMEOUT,
          })
        }
      }
      return { statusCode: res.statusCode, data: parseRes(res) }
    }
    function extractToolResult(rpcData) {
      if (!rpcData) return { ok: false, error: { message: 'Resposta vazia do servidor MCP.' } }
      if (rpcData.error) return { ok: false, error: rpcData.error }
      var result = rpcData.result
      if (result === undefined) return { ok: false, error: { message: 'Resposta sem result.' } }
      if (result && result.isError) {
        var first = result.content && result.content[0]
        return {
          ok: false,
          error: { message: (first && first.text) || 'A ferramenta retornou erro.' },
        }
      }
      return { ok: true, result: result }
    }
    function logAudit(toolName, status, details) {
      try {
        var col = $app.findCollectionByNameOrId('notification_logs')
        var rec = new Record(col)
        rec.set('channel', 'email')
        rec.set('event_type', 'lead')
        rec.set('status', status === 'success' ? 'success' : 'failed')
        rec.set('title', 'MCP ConectInove: ' + toolName)
        rec.set('recipient_masked', 'mcp_proxy')
        rec.set('message_snippet', 'Tool MCP executada via Console de Ferramentas MCP')
        rec.set('metadata', { mcp: true, tool: toolName, status: status, details: details })
        $app.save(rec)
      } catch (logErr) {
        console.warn('[mcp_conectinove] Falha ao gravar auditoria:', logErr)
      }
    }
    // Fire-and-forget: grava o lead em crm_leads, idempotente por e-mail+telefone.
    function persistLead(toolName, args) {
      var persisted = { gravado: false, lead_id: null, duplicado: false }
      try {
        var nome = String(args.nome || args.name || args.contact_name || '').trim()
        var email = String(args.email || args.contact_email || '')
          .trim()
          .toLowerCase()
        var telefone = String(args.telefone || args.phone || args.whatsapp || '').trim()
        var curso = String(args.curso_interesse || args.curso || args.course || '').trim()

        if (!email && !telefone && !nome) return persisted

        if (email && telefone) {
          var f = "email = '" + email.replace(/'/g, "\\'") + "'"
          var existing = $app.findRecordsByFilter('crm_leads', f, '-created', 10, 0)
          for (var i = 0; i < existing.length; i++) {
            var telDigits = String(existing[i].get('telefone') || '').replace(/\D/g, '')
            var argDigits = telefone.replace(/\D/g, '')
            if (!argDigits || telDigits === argDigits) {
              persisted.duplicado = true
              persisted.lead_id = existing[i].id
              return persisted
            }
          }
        }

        var col = $app.findCollectionByNameOrId('crm_leads')
        var rec = new Record(col)
        rec.set('nome', nome || 'Lead MCP ConectInove')
        if (email) rec.set('email', email)
        if (telefone) rec.set('telefone', telefone)
        if (curso) rec.set('curso_interesse', curso)
        rec.set('origem_canal', 'WhatsApp')
        rec.set('status', 'novo')
        rec.set('score', 60)
        rec.set('score_tier', 'Morno')
        rec.set('funnel_stage', 'MCP ConectInove')
        var nowIso = new Date().toISOString()
        rec.set('notas', 'Lead criado via MCP ConectInove (' + toolName + ') em ' + nowIso)
        rec.set('history', [
          {
            timestamp: nowIso,
            action: 'lead_mcp_conectinove',
            description: 'Lead gravado automaticamente pela tool MCP ' + toolName,
            payload: { tool: toolName },
          },
        ])
        $app.save(rec)
        persisted.gravado = true
        persisted.lead_id = rec.id
      } catch (err) {
        console.warn('[mcp_conectinove] Falha ao persistir lead em crm_leads:', err)
      }
      return persisted
    }

    // ---- execução --------------------------------------------------------------
    var toolName = ''
    try {
      toolName = String(e.request.pathValue('tool') || '')
    } catch (_) {
      toolName = ''
    }
    if (!toolName) {
      var m = /\/backend\/v1\/mcp_proxy\/([^/?#]+)/.exec(String(e.request.url || ''))
      toolName = m ? decodeURIComponent(m[1]) : ''
    }
    if (!toolName || toolName === 'tools_list') {
      return e.json(400, { sucesso: false, mensagem: 'Nome da ferramenta ausente na rota.' })
    }

    var body = {}
    try {
      body = e.requestInfo().body || {}
    } catch (_) {
      body = {}
    }
    var args = body.arguments || body.params || {}

    try {
      var r = rpc('tools/call', { name: toolName, arguments: args })
      if (r.statusCode < 200 || r.statusCode >= 300) {
        logAudit(toolName, 'http_error_' + r.statusCode, {})
        return e.json(200, {
          sucesso: false,
          mensagem: 'O servidor MCP respondeu HTTP ' + r.statusCode + '.',
          http_status: r.statusCode,
          data: r.data,
        })
      }

      var extracted = extractToolResult(r.data)
      if (!extracted.ok) {
        logAudit(toolName, 'mcp_error', { erro: extracted.error && extracted.error.message })
        return e.json(200, {
          sucesso: false,
          mensagem:
            (extracted.error && extracted.error.message) || 'A ferramenta MCP retornou erro.',
          data: r.data,
        })
      }

      var persistInfo = null
      if (WRITE_TOOLS.indexOf(toolName) >= 0) {
        persistInfo = persistLead(toolName, args)
      }

      logAudit(toolName, 'success', { lead_persistido: persistInfo })

      var resp = { sucesso: true, tool: toolName, data: extracted.result }
      if (persistInfo) resp.lead_gravado = persistInfo
      return e.json(200, resp)
    } catch (err) {
      console.error('[mcp_conectinove] tools/call "' + toolName + '" falhou:', err)
      logAudit(toolName, 'network_error', { erro: String(err) })
      return e.json(200, {
        sucesso: false,
        mensagem:
          'Servidor MCP não respondeu (timeout de ' +
          MCP_TIMEOUT +
          's ou indisponível). Tente novamente em instantes.',
        erro: String(err),
      })
    }
  },
  $apis.requireAuth(),
)
