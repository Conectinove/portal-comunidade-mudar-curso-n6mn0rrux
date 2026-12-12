// Importar texto de uma URL para o modal de texto personalizado do Lab de
// Digitação (FRENTE 1). O navegador sofre CORS na maioria dos sites, então o
// fetch é feito aqui, server-side, com $http.send. Extração de texto principal
// em JS puro (sem dependência externa): remove script/style/noscript/svg,
// tags, decodifica entidades HTML comuns e normaliza whitespace.
// Limite: mesmo teto de 10.000 caracteres dos textos salvos (o cliente mostra
// o aviso existente de texto longo). URL válida: apenas http/https.
//
// IMPORTANTE (JSVM do PocketBase): callbacks de rota executam num pool de VM
// separado — funções/constantes do TOPO do arquivo NÃO são visíveis dentro
// deles. Por isso TODA a lógica (helpers de extração, limites, decode) vive
// DENTRO do corpo do callback, inclusive nas duas rotas.
routerAdd(
  'POST',
  '/backend/v1/typing/fetch-url',
  (e) => {
    const MAX_CHARS = 10000
    const MAX_BYTES = 2 * 1024 * 1024 // 2 MB de HTML

    // --- helpers (dentro do callback, visíveis só nele — padrão do JSVM) ---

    function decodeEntities(s) {
      return String(s)
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#0?39;/g, "'")
        .replace(/&apos;/gi, "'")
        .replace(/&mdash;/gi, '—')
        .replace(/&ndash;/gi, '–')
        .replace(/&hellip;/gi, '…')
        .replace(/&ldquo;/gi, '"')
        .replace(/&rdquo;/gi, '"')
        .replace(/&lsquo;/gi, "'")
        .replace(/&rsquo;/gi, "'")
        .replace(/&ccedil;/gi, 'ç')
        .replace(/&atilde;/gi, 'ã')
        .replace(/&otilde;/gi, 'õ')
        .replace(/&aacute;/gi, 'á')
        .replace(/&eacute;/gi, 'é')
        .replace(/&iacute;/gi, 'í')
        .replace(/&oacute;/gi, 'ó')
        .replace(/&uacute;/gi, 'ú')
        .replace(/&acirc;/gi, 'â')
        .replace(/&ecirc;/gi, 'ê')
        .replace(/&ocirc;/gi, 'ô')
        .replace(/&agrave;/gi, 'à')
        .replace(/&uuml;/gi, 'ü')
        .replace(/&#(\d+);/g, function (_, n) {
          try {
            return String.fromCharCode(parseInt(n, 10))
          } catch (_) {
            return _
          }
        })
        .replace(/&#x([0-9a-fA-F]+);/g, function (_, n) {
          try {
            return String.fromCharCode(parseInt(n, 16))
          } catch (_) {
            return _
          }
        })
    }

    function extractTitleTag(html) {
      try {
        const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)
        if (m && m[1]) return decodeEntities(m[1]).replace(/\s+/g, ' ').trim().slice(0, 80)
      } catch (_) {}
      return ''
    }

    function extractMainText(html) {
      let s = html
      // remove cabeçalho/rodapé do documento e blocos não textuais
      s = s.replace(/<!DOCTYPE[\s\S]*?>/gi, ' ')
      s = s.replace(/<head[\s\S]*?<\/head>/gi, ' ')
      s = s.replace(
        /<(script|style|noscript|svg|iframe|canvas|template|form)[\s\S]*?<\/\1\s*>/gi,
        ' ',
      )
      s = s.replace(/<(nav|footer|aside)[\s\S]*?<\/\1\s*>/gi, ' ')
      s = s.replace(/<!--[\s\S]*?-->/g, ' ')
      // quebras de bloco viram quebra de linha
      s = s.replace(/<\/(p|div|section|article|h[1-6]|li|tr|blockquote|pre)>/gi, '\n')
      s = s.replace(/<(br|hr)\s*\/?>/gi, '\n')
      // remove todas as tags restantes
      s = s.replace(/<[^>]+>/g, ' ')
      s = decodeEntities(s)
      // normaliza whitespace preservando quebras de linha
      s = s.replace(/[ \t\u00a0]+/g, ' ')
      s = s.replace(/ *\n */g, '\n')
      s = s.replace(/\n{3,}/g, '\n\n')
      // descarta linhas de 1 char (restos de menu), corta bordas
      const lines = s
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.length > 1)
      return lines.join('\n').trim()
    }

    // --- corpo da rota ---

    try {
      const auth = e.requestInfo().auth
      if (!auth || !auth.id) return e.json(401, { error: 'Autenticação necessária.' })

      let rawUrl = ''
      try {
        const body = e.requestInfo().body
        rawUrl = String((body && body.url) || '').trim()
      } catch (_) {}

      if (!rawUrl) return e.json(400, { error: 'Informe a URL do texto.' })
      if (rawUrl.length > 2048) return e.json(400, { error: 'URL muito longa.' })

      let parsed = null
      try {
        parsed = $http.parseUrl(rawUrl)
      } catch (_) {}
      if (!parsed || !parsed.scheme) {
        // fallback: aceita "site.com" sem esquema, mas nunca outros esquemas
        rawUrl = 'https://' + rawUrl.replace(/^\/+/, '')
        try {
          parsed = $http.parseUrl(rawUrl)
        } catch (_) {}
      }
      const scheme = parsed ? String(parsed.scheme || '') : ''
      const host = parsed ? String(parsed.host || '') : ''
      if ((scheme !== 'http' && scheme !== 'https') || !host) {
        return e.json(400, { error: 'URL inválida. Use um endereço http:// ou https://.' })
      }

      let res
      try {
        res = $http.send({
          url: rawUrl,
          method: 'GET',
          headers: {
            Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8',
            'User-Agent': 'Mozilla/5.0 (compatible; MudarCursoTypingLab/1.0)',
          },
          timeout: 15,
        })
      } catch (errFetch) {
        console.log('[typing/fetch-url] erro de fetch: ' + errFetch)
        return e.json(502, {
          error: 'Não foi possível acessar a URL. Verifique o endereço e tente de novo.',
        })
      }

      const status = res.statusCode || 0
      if (status < 200 || status >= 300) {
        return e.json(502, {
          error: 'A página respondeu com erro (HTTP ' + status + '). Verifique a URL.',
        })
      }

      let html = ''
      try {
        html = String(res.body || '')
      } catch (_) {}
      if (!html) return e.json(502, { error: 'A página não devolveu conteúdo legível.' })
      if (html.length > MAX_BYTES) html = html.slice(0, MAX_BYTES)

      const text = extractMainText(html)
      if (!text) {
        return e.json(422, {
          error: 'Não encontramos texto legível nessa página. Cole o texto manualmente.',
        })
      }

      const truncated = text.length > MAX_CHARS
      return e.json(200, {
        text: truncated ? text.slice(0, MAX_CHARS) : text,
        truncated: truncated,
        totalLength: text.length,
        title: extractTitleTag(html),
      })
    } catch (errTop) {
      console.log('[typing/fetch-url] erro fatal: ' + errTop)
      return e.json(500, { error: 'Erro ao importar o texto da URL. Tente novamente.' })
    }
  },
  $apis.requireAuth(),
)
