/// <reference path="../pb_data/types.d.ts" />
/**
 * Servidor MCP nativo do portal Comunidade Mudar Curso.
 * Endpoint fixo: POST /backend/v1/mcp (JSON-RPC 2.0).
 *
 * Autenticação: header "Authorization: Bearer <TOKEN>" — o token é comparado
 * (hash SHA-256) contra a coleção `mcp_tokens`; o token age como o owner.
 * Sem token válido → 401. O token NÃO passa pela auth do PocketBase, então
 * NÃO usamos $apis.requireAuth() nesta rota (validação manual).
 *
 * Ferramentas de ADMIN exigem owner com role admin (padrão do projeto: 'admin'
 * ou 'admin_master'). Ferramentas de leitura/escrita comuns são sempre
 * filtradas pelo owner do token.
 *
 * CRUD de tokens (somente ADMIN logado):
 *   GET  /backend/v1/mcp/tokens          — lista os tokens do admin logado
 *   POST /backend/v1/mcp/tokens          — cria (retorna o token completo 1×)
 *   POST /backend/v1/mcp/tokens/{id}/revoke — revoga
 *
 * PECULIARIDADE DA JSVM: constantes/helpers no topo do arquivo NÃO são
 * visíveis dentro dos callbacks — TODA lógica e constantes são duplicadas
 * inline dentro de cada callback.
 */

// ---------------------------------------------------------------------------
// Servidor MCP (JSON-RPC 2.0) — POST /backend/v1/mcp
// ---------------------------------------------------------------------------
routerAdd(
  'POST',
  '/backend/v1/mcp',
  (e) => {
    // Duas eras de protocolo: moderna stateless (2026-07-28, headers
    // MCP-Protocol-Version / Mcp-Method / Mcp-Name) e legadas com initialize.
    const MODERN = '2026-07-28'
    const LEGACY = ['2025-11-25', '2025-06-18', '2025-03-26']
    const serverInfo = { name: 'mudar-curso-portal-mcp', version: '1.0.0' }

    const rpcResponse = (id, result) => ({ jsonrpc: '2.0', id: id, result: result })
    const rpcFail = (status, id, code, message) =>
      e.json(status, {
        jsonrpc: '2.0',
        id: id === undefined ? null : id,
        error: { code: code, message: message },
      })
    const writeJson = (status, obj) => e.json(status, obj)

    // ===== inline: corpo JSON-RPC =====
    let info = {}
    try {
      info = e.requestInfo()
    } catch (_) {
      info = {}
    }
    const body = (info && info.body) || {}

    // ===== inline: autenticação Bearer contra mcp_tokens (hash SHA-256) =====
    const authHeader = e.request.header.get('Authorization') || ''
    let bearer = ''
    if (authHeader.toLowerCase().slice(0, 7) === 'bearer ') bearer = authHeader.slice(7).trim()
    let tokenRec = null
    let owner = null
    if (bearer) {
      try {
        tokenRec = $app.findFirstRecordByFilter(
          'mcp_tokens',
          'token_hash = {:h} && revoked != true',
          {
            h: $security.sha256(bearer),
          },
        )
        owner = $app.findRecordById('users', tokenRec.getString('owner'))
      } catch (_) {
        tokenRec = null
        owner = null
      }
    }
    if (!bearer || !owner) {
      e.response.header().set('WWW-Authenticate', 'Bearer realm="mcp"')
      return rpcFail(401, null, -32000, 'Unauthorized: missing, invalid or revoked token')
    }
    // o token age como o dono: os escopos abaixo julgam como ele
    try {
      e.auth = owner
    } catch (_) {}

    const ownerRole = owner.getString('role') || 'estudante'
    const isAdmin = ownerRole === 'admin_master' || ownerRole === 'admin'
    const ownerId = owner.id

    // last_used_at no máximo 1× por minuto por token (data do PB vem com espaço)
    try {
      const last = tokenRec.getString('last_used_at')
      let stale = true
      if (last) {
        try {
          stale = Date.now() - new Date(last.replace(' ', 'T')).getTime() > 60000
        } catch (_) {
          stale = true
        }
      }
      if (stale) {
        try {
          tokenRec.set('last_used_at', new Date().toISOString())
          $app.save(tokenRec)
        } catch (lErr) {
          try {
            $app.logger().warn('mcp last_used_at', 'error', String(lErr))
          } catch (_) {}
        }
      }
    } catch (_) {}

    // ===== validação do corpo JSON-RPC =====
    if (
      typeof body !== 'object' ||
      body === null ||
      Array.isArray(body) ||
      body.jsonrpc !== '2.0' ||
      typeof body.method !== 'string'
    ) {
      return rpcFail(400, null, -32600, 'Invalid Request: send one JSON-RPC message per POST')
    }
    // notificação (sem id) → 202 vazio: nada além do protocolo é executado
    if (body.id === undefined || body.id === null) return e.noContent(202)

    const rpcId = body.id
    const params = body.params || {}

    // ===== era do protocolo =====
    const metaVersion =
      params && params._meta ? params._meta['io.modelcontextprotocol/protocolVersion'] : undefined
    const headerVersion = e.request.header.get('MCP-Protocol-Version') || ''
    const modern = Boolean(metaVersion) || headerVersion === MODERN

    if (modern) {
      if (headerVersion !== metaVersion)
        return rpcFail(400, rpcId, -32020, 'Header mismatch: MCP-Protocol-Version')
      if (metaVersion !== MODERN) return rpcFail(400, rpcId, -32022, 'Unsupported protocol version')
      if ((e.request.header.get('Mcp-Method') || '') !== body.method)
        return rpcFail(400, rpcId, -32020, 'Header mismatch: Mcp-Method')
      if (body.method === 'tools/call') {
        let hdrName = e.request.header.get('Mcp-Name') || ''
        if (hdrName.indexOf('=?base64?') === 0 && hdrName.slice(-2) === '?=') {
          try {
            hdrName = atob(hdrName.slice(9, -2))
          } catch (_) {}
        }
        const callName = params && params.name ? params.name : ''
        if (hdrName !== callName) return rpcFail(400, rpcId, -32020, 'Header mismatch: Mcp-Name')
      }
    } else if (headerVersion && LEGACY.indexOf(headerVersion) === -1) {
      return rpcFail(400, rpcId, -32022, 'Unsupported protocol version')
    }

    // resposta ok; na era moderna embrulha com resultType/_meta do servidor
    const ok = (result) => {
      if (!modern) return writeJson(200, rpcResponse(rpcId, result))
      const withMeta = { resultType: 'complete' }
      for (const rk in result) withMeta[rk] = result[rk]
      withMeta._meta = { 'io.modelcontextprotocol/serverInfo': serverInfo }
      return writeJson(200, rpcResponse(rpcId, withMeta))
    }

    const rpcMethod = body.method
    const isToolsCall = rpcMethod === 'tools/call'
    const isToolsList = rpcMethod === 'tools/list'

    // ===== helpers de coleção (inline) =====
    const pageNum = (p) => {
      const n = p && p.page ? p.page : 1
      return typeof n === 'number' && n > 0 ? Math.floor(n) : 1
    }
    const perPageNum = (p, def) => {
      const n = p && p.per_page ? p.per_page : def
      let v = typeof n === 'number' && n > 0 ? Math.floor(n) : def
      if (v > 100) v = 100
      return v
    }
    const listJson = (records, page, perPage, total) => ({
      page: page,
      per_page: perPage,
      total_items: total,
      items: records,
    })
    const pubUser = (u) => ({
      id: u.id,
      name: u.getString('name'),
      avatar: u.getString('avatar'),
      xp_total: u.getInt('xp_total'),
      level: u.getInt('level'),
      role: u.getString('role'),
    })

    // ===== tools/call: dispatcher (inline) =====
    if (isToolsCall) {
      const name = params && params.name ? params.name : ''
      const args = (params && params.arguments) || {}
      // contrato: { content, isError } — erro esperado com mensagem legível;
      // erro inesperado sanitizado, detalhe só no $app.logger()
      const toolError = (msg) => {
        let text = String(msg)
        try {
          $app.logger().warn('mcp tool error', 'detail', text)
        } catch (_) {}
        const m = text.match(/^(Falha ao [^:]+|[^:]+ não encontrad[oa]): [\s\S]+$/)
        if (m) text = m[1]
        return ok({ content: [{ type: 'text', text: text }], isError: true })
      }

      // ---- LEITURA ----
      if (name === 'courses_list') {
        const page = pageNum(args)
        const perPage = perPageNum(args, 20)
        let filter = ''
        if (args.busca) filter = '(title ~ {:q} || description ~ {:q} || category ~ {:q})'
        const bind = { q: String(args.busca || '') }
        try {
          const res = $app.findRecordsByFilter(
            'courses',
            filter,
            '-created',
            perPage,
            (page - 1) * perPage,
            bind,
          )
          // countRecords da JSVM só aceita dbx.Expression (string lança TypeError)
          let total = 0
          try {
            total = filter ? (page - 1) * perPage + res.length : $app.countRecords('courses')
          } catch (cErr) {
            total = (page - 1) * perPage + res.length
          }
          const recs = []
          for (const r of res) {
            recs.push({
              id: r.id,
              title: r.getString('title'),
              slug: r.getString('slug'),
              description: r.getString('description'),
              price: r.getFloat('price'),
              category: r.getString('category'),
              level: r.getString('level'),
              instructor_name: r.getString('instructor_name'),
              duration_display: r.getString('duration_display'),
              active: r.getBool('active'),
              is_published: r.getBool('is_published'),
            })
          }
          return ok(listJson(recs, page, perPage, total))
        } catch (err) {
          return toolError('Falha ao listar cursos: ' + err)
        }
      }

      if (name === 'courses_get') {
        if (!args.id) return toolError('Parâmetro obrigatório: id')
        try {
          const r = $app.findRecordById('courses', args.id)
          return ok({
            id: r.id,
            title: r.getString('title'),
            slug: r.getString('slug'),
            description: r.getString('description'),
            price: r.getFloat('price'),
            original_price: r.getFloat('original_price'),
            category: r.getString('category'),
            level: r.getString('level'),
            instructor_name: r.getString('instructor_name'),
            duration_display: r.getString('duration_display'),
            active: r.getBool('active'),
            is_published: r.getBool('is_published'),
            accent_color: r.getString('accent_color'),
          })
        } catch (err) {
          return toolError('Curso não encontrado: ' + err)
        }
      }

      if (name === 'turmas_list') {
        const page = pageNum(args)
        const perPage = perPageNum(args, 20)
        let filter = ''
        const bind = {}
        if (args.course_id) {
          filter += (filter ? ' && ' : '') + 'course = {:c}'
          bind.c = args.course_id
        }
        if (args.status) {
          filter += (filter ? ' && ' : '') + 'status = {:s}'
          bind.s = args.status
        }
        try {
          const res = $app.findRecordsByFilter(
            'course_classes',
            filter,
            '-created',
            perPage,
            (page - 1) * perPage,
            bind,
          )
          let total = 0
          try {
            total = filter ? (page - 1) * perPage + res.length : $app.countRecords('course_classes')
          } catch (cErr) {
            total = (page - 1) * perPage + res.length
          }
          const items = []
          for (const r of res) {
            items.push({
              id: r.id,
              name: r.getString('name'),
              course: r.getString('course'),
              teacher: r.getString('teacher'),
              schedule_days: r.getString('schedule_days'),
              schedule_start_time: r.getString('schedule_start_time'),
              schedule_end_time: r.getString('schedule_end_time'),
              status: r.getString('status'),
              is_live: r.getBool('is_live'),
            })
          }
          return ok(listJson(items, page, perPage, total))
        } catch (err) {
          return toolError('Falha ao listar turmas: ' + err)
        }
      }

      if (name === 'turmas_get') {
        if (!args.id) return toolError('Parâmetro obrigatório: id')
        try {
          const r = $app.findRecordById('course_classes', args.id)
          return ok({
            id: r.id,
            name: r.getString('name'),
            course: r.getString('course'),
            teacher: r.getString('teacher'),
            schedule_days: r.getString('schedule_days'),
            schedule_start_time: r.getString('schedule_start_time'),
            schedule_end_time: r.getString('schedule_end_time'),
            status: r.getString('status'),
            is_live: r.getBool('is_live'),
            current_lesson_id: r.getString('current_lesson_id'),
          })
        } catch (err) {
          return toolError('Turma não encontrada: ' + err)
        }
      }

      if (name === 'lessons_list') {
        const page = pageNum(args)
        const perPage = perPageNum(args, 50)
        let filter = ''
        const bind = {}
        if (args.course_id) {
          filter += (filter ? ' && ' : '') + 'course_id = {:c}'
          bind.c = args.course_id
        }
        if (args.module_id) {
          filter += (filter ? ' && ' : '') + 'module_id = {:m}'
          bind.m = args.module_id
        }
        try {
          const res = $app.findRecordsByFilter(
            'classroom_lessons',
            filter,
            '-created',
            perPage,
            (page - 1) * perPage,
            bind,
          )
          let total = 0
          try {
            total = filter
              ? (page - 1) * perPage + res.length
              : $app.countRecords('classroom_lessons')
          } catch (cErr) {
            total = (page - 1) * perPage + res.length
          }
          const items = []
          for (const r of res) {
            items.push({
              id: r.id,
              title: r.getString('title'),
              description: r.getString('description'),
              course_id: r.getString('course_id'),
              module_id: r.getString('module_id'),
              duration_minutes: r.getInt('duration_minutes'),
              track: r.getString('track'),
              published: r.getBool('published'),
              video_url: r.getString('video_url'),
              material_url: r.getString('material_url'),
            })
          }
          return ok(listJson(items, page, perPage, total))
        } catch (err) {
          return toolError('Falha ao listar aulas: ' + err)
        }
      }

      if (name === 'students_list') {
        if (!isAdmin) return toolError('Somente admin.')
        const page = pageNum(args)
        const perPage = perPageNum(args, 20)
        let filter = ''
        if (args.busca) filter = 'name ~ {:q}'
        const bind = { q: String(args.busca || '') }
        try {
          const res = $app.findRecordsByFilter(
            'users',
            filter,
            '-created',
            perPage,
            (page - 1) * perPage,
            bind,
          )
          let total = 0
          try {
            total = filter ? (page - 1) * perPage + res.length : $app.countRecords('users')
          } catch (cErr) {
            total = (page - 1) * perPage + res.length
          }
          const items = []
          for (const r of res) items.push(pubUser(r))
          return ok(listJson(items, page, perPage, total))
        } catch (err) {
          return toolError('Falha ao listar alunos: ' + err)
        }
      }

      if (name === 'student_progress_get') {
        let targetId = args.user_id ? String(args.user_id) : ownerId
        if (targetId !== ownerId && !isAdmin)
          return toolError('Somente o próprio progresso (admin pode consultar qualquer aluno).')
        try {
          const progress = $app.findRecordsByFilter(
            'lesson_progress',
            'user = {:u}',
            '-updated',
            100,
            0,
            { u: targetId },
          )
          const items = []
          for (const r of progress) {
            items.push({
              lesson: r.getString('lesson'),
              status: r.getString('status'),
              completed_at: r.getString('completed_at'),
            })
          }
          let u = null
          try {
            u = $app.findRecordById('users', targetId)
          } catch (_) {}
          return ok({
            user_id: targetId,
            name: u ? u.getString('name') : null,
            xp_total: u ? u.getInt('xp_total') : null,
            level: u ? u.getInt('level') : null,
            streak: u ? u.getInt('streak') : null,
            lessons: items,
          })
        } catch (err) {
          return toolError('Falha ao buscar progresso: ' + err)
        }
      }

      if (name === 'xp_leaderboard') {
        const topN = args.top ? (typeof args.top === 'number' ? args.top : 10) : 10
        const n = topN > 50 ? 50 : topN < 1 ? 10 : Math.floor(topN)
        try {
          const recs = $app.findRecordsByFilter('users', '', '-xp_total', n, 0)
          const items = []
          for (const r of recs) items.push(pubUser(r))
          return ok({ top: n, items: items })
        } catch (err) {
          return toolError('Falha no ranking: ' + err)
        }
      }

      if (name === 'posts_list') {
        const page = pageNum(args)
        const perPage = perPageNum(args, 20)
        let filter = 'author = {:a}'
        const bind = { a: ownerId }
        if (args.status) {
          filter += ' && status = {:s}'
          bind.s = args.status
        }
        try {
          const res = $app.findRecordsByFilter(
            'posts',
            filter,
            '-created',
            perPage,
            (page - 1) * perPage,
            bind,
          )
          let total = 0
          try {
            total = filter ? (page - 1) * perPage + res.length : $app.countRecords('posts')
          } catch (cErr) {
            total = (page - 1) * perPage + res.length
          }
          const items = []
          for (const r of res) {
            items.push({
              id: r.id,
              content: r.getString('content'),
              status: r.getString('status'),
              post_type: r.getString('post_type'),
              title: r.getString('title'),
              likes_count: r.getInt('likes_count'),
              created: r.getString('created'),
            })
          }
          return ok(listJson(items, page, perPage, total))
        } catch (err) {
          return toolError('Falha ao listar posts: ' + err)
        }
      }

      if (name === 'events_list') {
        const page = pageNum(args)
        const perPage = perPageNum(args, 20)
        try {
          const res = $app.findRecordsByFilter(
            'events',
            '',
            '-created',
            perPage,
            (page - 1) * perPage,
          )
          let total = 0
          try {
            total = $app.countRecords('events')
          } catch (cErr) {
            total = (page - 1) * perPage + res.length
          }
          const items = []
          for (const r of res) {
            items.push({
              id: r.id,
              title: r.getString('title'),
              description: r.getString('description'),
              date: r.getString('date'),
              type: r.getString('type'),
            })
          }
          return ok(listJson(items, page, perPage, total))
        } catch (err) {
          return toolError('Falha ao listar eventos: ' + err)
        }
      }

      if (name === 'notifications_list') {
        const page = pageNum(args)
        const perPage = perPageNum(args, 20)
        try {
          const filter = 'user = {:u}'
          const res = $app.findRecordsByFilter(
            'notifications',
            filter,
            '-created',
            perPage,
            (page - 1) * perPage,
            { u: ownerId },
          )
          let total = 0
          try {
            total = $app.countRecords('notifications')
          } catch (cErr) {
            total = (page - 1) * perPage + res.length
          }
          const items = []
          for (const r of res) {
            items.push({
              id: r.id,
              title: r.getString('title'),
              body: r.getString('body'),
              read: r.getBool('read'),
              type: r.getString('type'),
              link: r.getString('link'),
              created: r.getString('created'),
            })
          }
          return ok(listJson(items, page, perPage, total))
        } catch (err) {
          return toolError('Falha ao listar notificações: ' + err)
        }
      }

      if (name === 'payments_list') {
        if (!isAdmin) return toolError('Somente admin.')
        const page = pageNum(args)
        const perPage = perPageNum(args, 20)
        let filter = ''
        const bind = {}
        if (args.status) {
          filter = 'status = {:s}'
          bind.s = args.status
        }
        try {
          const res = $app.findRecordsByFilter(
            'course_payments',
            filter,
            '-created',
            perPage,
            (page - 1) * perPage,
            bind,
          )
          let total = 0
          try {
            total = filter
              ? (page - 1) * perPage + res.length
              : $app.countRecords('course_payments')
          } catch (cErr) {
            total = (page - 1) * perPage + res.length
          }
          const items = []
          for (const r of res) {
            items.push({
              id: r.id,
              user: r.getString('user'),
              course: r.getString('course'),
              amount: r.getFloat('amount'),
              currency: r.getString('currency'),
              method: r.getString('method'),
              status: r.getString('status'),
              created: r.getString('created'),
            })
          }
          return ok(listJson(items, page, perPage, total))
        } catch (err) {
          return toolError('Falha ao listar pagamentos: ' + err)
        }
      }

      if (name === 'leads_list') {
        if (!isAdmin) return toolError('Somente admin.')
        const page = pageNum(args)
        const perPage = perPageNum(args, 20)
        let filter = ''
        const bind = {}
        if (args.status) {
          filter = 'status = {:s}'
          bind.s = args.status
        }
        try {
          const res = $app.findRecordsByFilter(
            'crm_leads',
            filter,
            '-created',
            perPage,
            (page - 1) * perPage,
            bind,
          )
          let total = 0
          try {
            total = filter ? (page - 1) * perPage + res.length : $app.countRecords('crm_leads')
          } catch (cErr) {
            total = (page - 1) * perPage + res.length
          }
          const items = []
          for (const r of res) {
            items.push({
              id: r.id,
              nome: r.getString('nome'),
              email: r.getString('email'),
              curso_interesse: r.getString('curso_interesse'),
              status: r.getString('status'),
              origem_canal: r.getString('origem_canal'),
              valor_estimado: r.getFloat('valor_estimado'),
              created: r.getString('created'),
            })
          }
          return ok(listJson(items, page, perPage, total))
        } catch (err) {
          return toolError('Falha ao listar leads: ' + err)
        }
      }

      if (name === 'settings_get') {
        try {
          const recs = $app.findRecordsByFilter('app_settings', '', '', 100, 0)
          const items = []
          for (const r of recs) {
            items.push({
              key: r.getString('key'),
              value_bool: r.getBool('value_bool'),
              value_text: r.getString('value_text'),
            })
          }
          return ok({ items: items })
        } catch (err) {
          return toolError('Falha ao ler configurações: ' + err)
        }
      }

      if (name === 'news_list') {
        const page = pageNum(args)
        const perPage = perPageNum(args, 20)
        const publishedOnly = !isAdmin || args.somente_publicadas === true
        let filter = publishedOnly ? 'published_at != ""' : ''
        try {
          const res = $app.findRecordsByFilter(
            'feed_news',
            filter,
            '-published_at',
            perPage,
            (page - 1) * perPage,
          )
          let total = 0
          try {
            total = filter ? (page - 1) * perPage + res.length : $app.countRecords('feed_news')
          } catch (cErr) {
            total = (page - 1) * perPage + res.length
          }
          const items = []
          for (const r of res) {
            items.push({
              id: r.id,
              title: r.getString('title'),
              summary: r.getString('summary'),
              category: r.getString('category'),
              source_label: r.getString('source_label'),
              published_at: r.getString('published_at'),
              pinned: r.getBool('pinned'),
            })
          }
          return ok(listJson(items, page, perPage, total))
        } catch (err) {
          return toolError('Falha ao listar notícias: ' + err)
        }
      }

      // ---- ESCRITA ----
      if (name === 'posts_create') {
        const content = args.content ? String(args.content) : ''
        if (!content.trim()) return toolError('Parâmetro obrigatório: content')
        try {
          const col = $app.findCollectionByNameOrId('posts')
          const rec = new Record(col)
          rec.set('author', ownerId)
          rec.set('content', content)
          rec.set('status', 'publicado')
          rec.set('post_type', 'regular')
          if (args.title) rec.set('title', String(args.title))
          $app.save(rec)
          return ok({
            id: rec.id,
            status: rec.getString('status'),
            created: rec.getString('created'),
          })
        } catch (err) {
          return toolError('Falha ao criar post: ' + err)
        }
      }

      if (name === 'events_create') {
        const title = args.title ? String(args.title) : ''
        if (!title.trim()) return toolError('Parâmetro obrigatório: title')
        try {
          const col = $app.findCollectionByNameOrId('events')
          const rec = new Record(col)
          rec.set('title', title)
          if (args.description) rec.set('description', String(args.description))
          if (args.date) rec.set('date', String(args.date))
          if (args.type) rec.set('type', String(args.type))
          $app.save(rec)
          return ok({ id: rec.id, title: rec.getString('title') })
        } catch (err) {
          return toolError('Falha ao criar evento: ' + err)
        }
      }

      if (name === 'notifications_create') {
        if (!isAdmin) return toolError('Somente admin.')
        const title = args.title ? String(args.title) : ''
        if (!title.trim()) return toolError('Parâmetro obrigatório: title')
        try {
          const col = $app.findCollectionByNameOrId('notifications')
          const rec = new Record(col)
          rec.set('user', args.user_id ? String(args.user_id) : ownerId)
          rec.set('title', title)
          if (args.body) rec.set('body', String(args.body))
          if (args.type) rec.set('type', String(args.type))
          if (args.link) rec.set('link', String(args.link))
          rec.set('read', false)
          $app.save(rec)
          return ok({ id: rec.id, user: rec.getString('user') })
        } catch (err) {
          return toolError('Falha ao criar notificação: ' + err)
        }
      }

      if (name === 'news_create') {
        if (!isAdmin) return toolError('Somente admin.')
        const title = args.title ? String(args.title) : ''
        if (!title.trim()) return toolError('Parâmetro obrigatório: title')
        try {
          const col = $app.findCollectionByNameOrId('feed_news')
          const rec = new Record(col)
          rec.set('title', title)
          if (args.summary) rec.set('summary', String(args.summary))
          if (args.content) rec.set('content', String(args.content))
          if (args.category) rec.set('category', String(args.category))
          if (args.source_label) rec.set('source_label', String(args.source_label))
          if (args.tags) rec.set('tags', args.tags)
          rec.set('published_at', null) // sem data de publicação — passa pela fila normal
          $app.save(rec)
          return ok({
            id: rec.id,
            title: rec.getString('title'),
            published_at: rec.getString('published_at'),
            fila: 'aguardando revisão',
          })
        } catch (err) {
          return toolError('Falha ao criar notícia: ' + err)
        }
      }

      if (name === 'leads_create') {
        if (!isAdmin) return toolError('Somente admin.')
        const nome = args.nome ? String(args.nome) : ''
        if (!nome.trim()) return toolError('Parâmetro obrigatório: nome')
        try {
          const col = $app.findCollectionByNameOrId('crm_leads')
          const rec = new Record(col)
          rec.set('nome', nome)
          if (args.email) rec.set('email', String(args.email))
          if (args.telefone) rec.set('telefone', String(args.telefone))
          if (args.curso_interesse) rec.set('curso_interesse', String(args.curso_interesse))
          rec.set('status', 'novo')
          if (args.origem_canal) rec.set('origem_canal', String(args.origem_canal))
          else rec.set('origem_canal', 'Outro')
          $app.save(rec)
          return ok({
            id: rec.id,
            nome: rec.getString('nome'),
            status: rec.getString('status'),
          })
        } catch (err) {
          return toolError('Falha ao criar lead: ' + err)
        }
      }

      if (name === 'leads_update') {
        if (!isAdmin) return toolError('Somente admin.')
        if (!args.id) return toolError('Parâmetro obrigatório: id')
        try {
          const rec = $app.findRecordById('crm_leads', args.id)
          if (args.status) rec.set('status', String(args.status))
          if (args.notas) rec.set('notas', String(args.notas))
          if (args.curso_interesse) rec.set('curso_interesse', String(args.curso_interesse))
          if (args.valor_estimado !== undefined)
            rec.set('valor_estimado', Number(args.valor_estimado) || 0)
          $app.save(rec)
          return ok({ id: rec.id, status: rec.getString('status') })
        } catch (err) {
          return toolError('Lead não encontrado: ' + err)
        }
      }

      if (name === 'user_settings_update') {
        try {
          let rec = null
          try {
            rec = $app.findFirstRecordByFilter('user_settings', 'user = {:u}', { u: ownerId })
          } catch (_) {
            rec = null
          }
          const col = $app.findCollectionByNameOrId('user_settings')
          if (!rec) {
            rec = new Record(col)
            rec.set('user', ownerId)
          }
          if (args.notify_feed !== undefined) rec.set('notify_feed', !!args.notify_feed)
          if (args.notify_events !== undefined) rec.set('notify_events', !!args.notify_events)
          if (args.notify_weekly_report !== undefined)
            rec.set('notify_weekly_report', !!args.notify_weekly_report)
          if (args.notify_event_broadcast !== undefined)
            rec.set('notify_event_broadcast', !!args.notify_event_broadcast)
          if (args.notify_event_reminder_24h !== undefined)
            rec.set('notify_event_reminder_24h', !!args.notify_event_reminder_24h)
          if (args.notify_whatsapp !== undefined) rec.set('notify_whatsapp', !!args.notify_whatsapp)
          if (args.push_enabled !== undefined) rec.set('push_enabled', !!args.push_enabled)
          if (args.accent) rec.set('accent', String(args.accent))
          if (args.color_theme) rec.set('color_theme', String(args.color_theme))
          if (args.font_size) rec.set('font_size', String(args.font_size))
          if (args.dashboard_layout !== undefined)
            rec.set('dashboard_layout', args.dashboard_layout)
          $app.save(rec)
          return ok({ id: rec.id, updated: true })
        } catch (err) {
          return toolError('Falha ao atualizar configurações: ' + err)
        }
      }

      if (name === 'turma_enroll_create') {
        if (!isAdmin) return toolError('Somente admin.')
        if (!args.class_id) return toolError('Parâmetro obrigatório: class_id')
        try {
          const studentId = args.student_id ? String(args.student_id) : ownerId
          const col = $app.findCollectionByNameOrId('enrollments')
          const rec = new Record(col)
          rec.set('class', args.class_id)
          rec.set('student', studentId)
          let courseId = ''
          try {
            const turma = $app.findRecordById('course_classes', args.class_id)
            courseId = turma.getString('course')
          } catch (_) {}
          if (courseId) rec.set('course', courseId)
          rec.set('payment_status', 'pendente')
          if (args.amount !== undefined) rec.set('amount', Number(args.amount) || 0)
          $app.save(rec)
          return ok({
            id: rec.id,
            student: studentId,
            class: args.class_id,
            course: courseId,
          })
        } catch (err) {
          return toolError('Falha ao matricular: ' + err)
        }
      }

      return rpcFail(200, rpcId, -32602, 'Ferramenta desconhecida: ' + name)
    }

    // ===== tools/list (ou initialize) =====
    if (isToolsList || rpcMethod === 'initialize') {
      const TOOLS = [
        {
          name: 'courses_list',
          desc: 'Lista os cursos (busca por título, paginação).',
          ro: true,
          admin: false,
          schema: {
            type: 'object',
            properties: {
              busca: { type: 'string' },
              page: { type: 'number' },
              per_page: { type: 'number' },
            },
          },
        },
        {
          name: 'courses_get',
          desc: 'Devolve um curso completo por id.',
          ro: true,
          admin: false,
          schema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
        },
        {
          name: 'turmas_list',
          desc: 'Lista as turmas (filtro por curso/status).',
          ro: true,
          admin: false,
          schema: {
            type: 'object',
            properties: {
              course_id: { type: 'string' },
              status: { type: 'string' },
              page: { type: 'number' },
              per_page: { type: 'number' },
            },
          },
        },
        {
          name: 'turmas_get',
          desc: 'Devolve uma turma completa por id.',
          ro: true,
          admin: false,
          schema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
        },
        {
          name: 'lessons_list',
          desc: 'Lista as aulas (por curso/módulo).',
          ro: true,
          admin: false,
          schema: {
            type: 'object',
            properties: {
              course_id: { type: 'string' },
              module_id: { type: 'string' },
              page: { type: 'number' },
              per_page: { type: 'number' },
            },
          },
        },
        {
          name: 'students_list',
          desc: 'Lista os alunos do portal. Somente admin.',
          ro: true,
          admin: true,
          schema: {
            type: 'object',
            properties: {
              busca: { type: 'string' },
              page: { type: 'number' },
              per_page: { type: 'number' },
            },
          },
        },
        {
          name: 'student_progress_get',
          desc: 'Progresso/lesson_progress de um aluno (o próprio por padrão).',
          ro: true,
          admin: false,
          schema: { type: 'object', properties: { user_id: { type: 'string' } } },
        },
        {
          name: 'xp_leaderboard',
          desc: 'Top N do ranking de XP.',
          ro: true,
          admin: false,
          schema: { type: 'object', properties: { top: { type: 'number' } } },
        },
        {
          name: 'posts_list',
          desc: 'Lista os posts do feed do dono do token.',
          ro: true,
          admin: false,
          schema: {
            type: 'object',
            properties: {
              status: { type: 'string' },
              page: { type: 'number' },
              per_page: { type: 'number' },
            },
          },
        },
        {
          name: 'events_list',
          desc: 'Lista os eventos.',
          ro: true,
          admin: false,
          schema: {
            type: 'object',
            properties: { page: { type: 'number' }, per_page: { type: 'number' } },
          },
        },
        {
          name: 'notifications_list',
          desc: 'Lista as notificações do dono do token.',
          ro: true,
          admin: false,
          schema: {
            type: 'object',
            properties: { page: { type: 'number' }, per_page: { type: 'number' } },
          },
        },
        {
          name: 'payments_list',
          desc: 'Lista pagamentos (status/valor, sem dados sensíveis). Somente admin.',
          ro: true,
          admin: true,
          schema: {
            type: 'object',
            properties: {
              status: { type: 'string' },
              page: { type: 'number' },
              per_page: { type: 'number' },
            },
          },
        },
        {
          name: 'leads_list',
          desc: 'Lista os leads do CRM. Somente admin.',
          ro: true,
          admin: true,
          schema: {
            type: 'object',
            properties: {
              status: { type: 'string' },
              page: { type: 'number' },
              per_page: { type: 'number' },
            },
          },
        },
        {
          name: 'settings_get',
          desc: 'Lê as configurações públicas do portal.',
          ro: true,
          admin: false,
          schema: { type: 'object', properties: {} },
        },
        {
          name: 'news_list',
          desc: 'Lista as notícias publicadas.',
          ro: true,
          admin: false,
          schema: {
            type: 'object',
            properties: { page: { type: 'number' }, per_page: { type: 'number' } },
          },
        },
        {
          name: 'events_create',
          desc: 'Cria um evento.',
          ro: false,
          admin: false,
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              description: { type: 'string' },
              date: { type: 'string' },
              type: { type: 'string' },
            },
            required: ['title'],
          },
        },
        {
          name: 'notifications_create',
          desc: 'Cria uma notificação para um usuário. Somente admin.',
          ro: false,
          admin: true,
          schema: {
            type: 'object',
            properties: {
              user_id: { type: 'string' },
              title: { type: 'string' },
              body: { type: 'string' },
              type: { type: 'string' },
              link: { type: 'string' },
            },
            required: ['title'],
          },
        },
        {
          name: 'news_create',
          desc: 'Cria uma notícia (sem data de publicação — passa pela fila normal). Somente admin.',
          ro: false,
          admin: true,
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              summary: { type: 'string' },
              content: { type: 'string' },
              category: { type: 'string' },
              source_label: { type: 'string' },
              tags: { type: 'array', items: { type: 'string' } },
            },
            required: ['title'],
          },
        },
        {
          name: 'leads_create',
          desc: 'Cria um lead no CRM.',
          ro: false,
          admin: false,
          schema: {
            type: 'object',
            properties: {
              nome: { type: 'string' },
              email: { type: 'string' },
              telefone: { type: 'string' },
              curso_interesse: { type: 'string' },
              origem_canal: { type: 'string' },
            },
            required: ['nome'],
          },
        },
        {
          name: 'leads_update',
          desc: 'Atualiza status/notas de um lead. Somente admin.',
          ro: false,
          admin: true,
          schema: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              status: { type: 'string' },
              notas: { type: 'string' },
              valor_estimado: { type: 'number' },
            },
            required: ['id'],
          },
        },
        {
          name: 'user_settings_update',
          desc: 'Atualiza o conteúdo das configurações do dono do token.',
          ro: false,
          admin: false,
          schema: {
            type: 'object',
            properties: {
              notify_feed: { type: 'boolean' },
              notify_events: { type: 'boolean' },
              notify_whatsapp: { type: 'boolean' },
              push_enabled: { type: 'boolean' },
              accent: { type: 'string' },
              color_theme: { type: 'string' },
              font_size: { type: 'string' },
            },
          },
        },
        {
          name: 'turma_enroll_create',
          desc: 'Matricula um aluno em uma turma. Somente admin.',
          ro: false,
          admin: true,
          schema: {
            type: 'object',
            properties: {
              class_id: { type: 'string' },
              student_id: { type: 'string' },
              amount: { type: 'number' },
            },
            required: ['class_id'],
          },
        },
      ]

      if (rpcMethod === 'initialize') {
        // initialize só existe na era legada; negocia versão suportada
        if (modern) return rpcFail(404, rpcId, -32601, 'Method not found: initialize')
        const v = LEGACY.indexOf(params.protocolVersion) >= 0 ? params.protocolVersion : LEGACY[0]
        return ok({
          protocolVersion: v,
          capabilities: { tools: { listChanged: false } },
          serverInfo: serverInfo,
        })
      }

      const visible = []
      for (const t of TOOLS) {
        if (t.admin && !isAdmin) continue
        visible.push({
          name: t.name,
          description: t.desc,
          inputSchema: t.schema,
          annotations: { readOnlyHint: t.ro },
        })
      }
      return writeJson(200, rpcResponse(rpcId, { tools: visible }))
    }

    if (rpcMethod === 'server/discover') {
      return ok({ supportedVersions: [MODERN].concat(LEGACY), capabilities: { tools: {} } })
    }
    if (rpcMethod === 'ping' && !modern) return ok({})

    // método não reconhecido
    return rpcFail(modern ? 404 : 200, rpcId, -32601, 'Método não reconhecido: ' + rpcMethod)
  },
  $apis.bodyLimit(262144),
)

// ---------------------------------------------------------------------------
// GET /backend/v1/mcp — instrução (o navegador recebe 405, não 404 confuso)
// ---------------------------------------------------------------------------
routerAdd('GET', '/backend/v1/mcp', (e) => {
  e.response.header().set('Allow', 'POST')
  return e.json(405, { error: 'Method not allowed: use POST (Streamable HTTP)' })
})

// ---------------------------------------------------------------------------
// CRUD de tokens — somente ADMIN logado ($apis.requireAuth + role admin)
// ---------------------------------------------------------------------------

// LISTAR tokens do admin logado
routerAdd(
  'GET',
  '/backend/v1/mcp/tokens',
  (e) => {
    const auth = e.auth
    if (!auth) return e.unauthorizedError('Autenticação necessária')
    const role = auth.getString('role') || ''
    if (role !== 'admin_master' && role !== 'admin') {
      return e.forbiddenError('Acesso restrito a administradores')
    }

    try {
      const recs = $app.findRecordsByFilter('mcp_tokens', 'owner = {:u}', '-created', 200, 0, {
        u: auth.id,
      })
      const items = []
      for (const r of recs) {
        items.push({
          id: r.id,
          name: r.getString('name'),
          token_prefix: r.getString('token_prefix'),
          revoked: r.getBool('revoked'),
          last_used_at: r.getString('last_used_at'),
          created: r.getString('created'),
        })
      }
      return e.json(200, { items: items })
    } catch (err) {
      return e.badRequestError('Falha ao listar tokens: ' + err)
    }
  },
  $apis.requireAuth(),
)

// CRIAR token — retorna o valor completo UMA ÚNICA vez
routerAdd(
  'POST',
  '/backend/v1/mcp/tokens',
  (e) => {
    const auth = e.auth
    if (!auth) return e.unauthorizedError('Autenticação necessária')
    const role = auth.getString('role') || ''
    if (role !== 'admin_master' && role !== 'admin') {
      return e.forbiddenError('Apenas administradores podem gerar tokens MCP.')
    }

    let info = {}
    try {
      info = e.requestInfo()
    } catch (_) {
      info = {}
    }
    const body = (info && info.body) || {}
    const name = String(body.name || '').trim()
    if (!name) return e.badRequestError('Informe um nome para o token.')

    // gera um token opaco e guarda somente o hash
    const token =
      'mcp_' + $security.randomStringWithAlphabet(48, 'abcdefghijklmnopqrstuvwxyz0123456789')
    const tokenHash = $security.sha256(token)
    const tokenPrefix = token.slice(0, 12)

    try {
      const col = $app.findCollectionByNameOrId('mcp_tokens')
      const rec = new Record(col)
      rec.set('owner', auth.id)
      rec.set('name', name)
      rec.set('token_hash', tokenHash)
      rec.set('token_prefix', tokenPrefix)
      rec.set('revoked', false)
      $app.save(rec)
      return e.json(200, {
        id: rec.id,
        name: rec.getString('name'),
        token_prefix: rec.getString('token_prefix'),
        token: token, // visível SOMENTE nesta resposta
        created: rec.getString('created'),
      })
    } catch (err) {
      return e.badRequestError('Falha ao criar token: ' + err)
    }
  },
  $apis.requireAuth(),
)

// REVOGAR token
routerAdd(
  'POST',
  '/backend/v1/mcp/tokens/{id}/revoke',
  (e) => {
    const auth = e.auth
    if (!auth) return e.unauthorizedError('Autenticação necessária')
    const role = auth.getString('role') || ''
    if (role !== 'admin_master' && role !== 'admin') {
      return e.forbiddenError('Acesso restrito a administradores')
    }

    try {
      const rec = $app.findRecordById('mcp_tokens', e.request.pathValue('id'))
      if (rec.getString('owner') !== auth.id) {
        return e.forbiddenError('Token pertence a outro administrador.')
      }
      rec.set('revoked', true)
      $app.save(rec)
      return e.json(200, { id: rec.id, revoked: true })
    } catch (err) {
      return e.badRequestError('Falha ao revogar token: ' + err)
    }
  },
  $apis.requireAuth(),
)
