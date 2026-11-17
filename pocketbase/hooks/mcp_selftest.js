/// <reference path="../pb_data/types.d.ts" />
/**
 * FERRAMENTA DE TESTE (EFÊMERA) — diagnóstico do posts_create via MCP. Remover.
 * Ronda 5: (a) save direto COM author; (b) posts_create via MCP com logger
 * capturando o erro bruto do save.
 */
routerAdd(
  'GET',
  '/backend/v1/mcp-selftest',
  (c) => {
    const URL =
      'https://portal-comunidade-mudar-curso-93990.shrd03.internal.goskip.dev/backend/v1/mcp'
    const out = {}

    // (a) save direto COM author
    try {
      const col = $app.findCollectionByNameOrId('posts')
      const rec = new Record(col)
      rec.set('author', 'uoljngnortvvlm8')
      rec.set('content', 'SELFTEST direto com author')
      rec.set('status', 'publicado')
      rec.set('post_type', 'regular')
      rec.set('title', 'SELFTEST direto')
      $app.save(rec)
      out.direct_with_author = { id: rec.id }
      $app.delete(rec)
      out.direct_with_author_cleanup = 'apagado'
    } catch (err) {
      out.direct_with_author = { erro: String(err) }
      try {
        $app.logger().error('selftest direct_with_author', 'erro', String(err))
      } catch (_) {}
    }

    // (b) posts_create via MCP (mesma chamada do checklist)
    let token = ''
    let tokenId = ''
    try {
      const col = $app.findCollectionByNameOrId('mcp_tokens')
      token =
        'mcp_' + $security.randomStringWithAlphabet(48, 'abcdefghijklmnopqrstuvwxyz0123456789')
      const rec = new Record(col)
      rec.set('owner', 'uoljngnortvvlm8')
      rec.set('name', 'SELFTEST-EPHEMERAL')
      rec.set('token_hash', $security.sha256(token))
      rec.set('token_prefix', 'SELFTEST')
      rec.set('revoked', false)
      $app.save(rec)
      tokenId = rec.id
    } catch (tErr) {
      return c.json(500, { fatal: String(tErr) })
    }

    try {
      const res = $http.send({
        url: URL,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token,
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: {
            name: 'posts_create',
            arguments: { content: 'SELFTEST via MCP', title: 'SELFTEST MCP' },
          },
        }),
      })
      let parsed = null
      try {
        parsed = JSON.parse(res.raw)
      } catch (_) {
        parsed = { raw: String(res.raw).slice(0, 200) }
      }
      out.mcp_posts_create_status = res.statusCode
      out.mcp_posts_create_raw = String(res.raw).slice(0, 400)
      const result = parsed && parsed.result ? parsed.result : null
      out.mcp_posts_create_isError = result ? result.isError : null
      out.mcp_posts_create_text = result && result.content ? result.content[0].text : null
      out.mcp_posts_create_error = parsed && parsed.error ? parsed.error : null
      // se criou, apaga
      try {
        const data = JSON.parse(out.mcp_posts_create_text)
        if (data.id) {
          $app.delete($app.findRecordById('posts', data.id))
          out.mcp_posts_create_cleanup = 'apagado'
        }
      } catch (_) {}
    } catch (hErr) {
      out.mcp_posts_create = { erro: String(hErr) }
    } finally {
      if (tokenId) {
        try {
          $app.delete($app.findRecordById('mcp_tokens', tokenId))
        } catch (_) {}
      }
    }

    return c.json(200, out)
  },
  $apis.bodyLimit(262144),
)
