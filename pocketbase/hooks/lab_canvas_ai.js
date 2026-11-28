// pocketbase/hooks/lab_canvas_ai.js
// Agente de IA do Studio de Artes (/typing-lab/canvas-artes).
// POST /backend/v1/typing-lab/canvas/generate
//   { mode: 'full'|'update', prompt, width, height, element? }
// Usa $ai.chat para gerar elementos de canvas REAIS (JSON validado) a partir de um prompt.
//
// IMPORTANTE (JSVM, padrão 0.0.735 / mcp_conectinove.js): constantes e helpers
// declarados no topo do arquivo NÃO são visíveis dentro dos callbacks de rota.
// Tudo que o callback usa (limites, tipos permitidos, helpers num/color/clamp)
// está DUPLICADO inline no corpo do callback abaixo.

routerAdd(
  'POST',
  '/backend/v1/typing-lab/canvas/generate',
  (e) => {
    // --- constantes/helpers inline (visíveis neste escopo) ---
    var allowedTypes = ['text', 'rect', 'circle', 'triangle', 'star', 'polygon', 'line', 'image']
    var num = function (v, d) {
      var n = Number(v)
      return isFinite(n) ? n : d
    }
    var clamp = function (v, min, max) {
      return Math.max(min, Math.min(max, v))
    }
    var colorOf = function (v, d) {
      var s = (v || '').toString()
      return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : d
    }

    var auth = e.auth
    if (!auth || !auth.id) {
      return e.json(401, { error: 'Autenticação necessária.' })
    }

    var body = {}
    try {
      body = e.requestInfo().body
    } catch (err) {
      return e.json(400, { error: 'Corpo da requisição inválido.' })
    }

    var mode = body.mode === 'update' ? 'update' : 'full'
    var prompt = (body.prompt || '').toString().trim()
    var width = clamp(num(body.width, 800), 200, 4000)
    var height = clamp(num(body.height, 600), 200, 4000)
    var element = body.element || null

    if (prompt.length < 3) {
      return e.json(400, { error: 'Descreva o que você quer criar (mínimo 3 caracteres).' })
    }

    var elementJson = element ? JSON.stringify(element) : 'null'

    var sys =
      'Você é o agente de design do Studio de Artes. Responda SEMPRE apenas com JSON válido, sem markdown e sem texto fora do JSON. ' +
      'Formato: {"background":"#RRGGBB","elements":[{"type":"text|rect|circle|triangle|star|polygon|line|image","x":numero,"y":numero,"w":numero,"h":numero,' +
      '"text":"...","fill":"#RRGGBB","stroke":"#RRGGBB","strokeWidth":numero,"radius":numero,"opacity":0-1,"rotation":graus,"fontSize":numero,"fontWeight":100-900,' +
      '"fontFamily":"...","align":"left|center|right","fit":"cover|contain","src":"url"}]}. ' +
      'Coordenadas em px dentro de um canvas de ' +
      width +
      'x' +
      height +
      '. Nada pode ficar fora do canvas. ' +
      (mode === 'update'
        ? 'Você recebe UM elemento existente em JSON e devolve APENAS esse elemento atualizado (mesmo type), aplicando o pedido do usuário. Elemento: ' +
          elementJson
        : 'Crie um layout completo para o pedido do usuário, com no máximo 12 elementos.')

    var raw = ''
    try {
      if (typeof $ai === 'undefined' || !$ai || typeof $ai.chat !== 'function') {
        return e.json(502, {
          error: 'IA do canvas indisponível neste momento. Tente novamente em instantes.',
        })
      }
      var res = $ai.chat({
        model: 'fast',
        messages: [
          { role: 'system', content: sys },
          { role: 'user', content: prompt },
        ],
      })
      raw =
        (res &&
          res.choices &&
          res.choices[0] &&
          res.choices[0].message &&
          res.choices[0].message.content) ||
        ''
      if (!raw) {
        raw = res && res.content ? String(res.content) : ''
      }
    } catch (err) {
      console.warn('[lab_canvas_ai] $ai.chat falhou:', err)
      return e.json(502, {
        error: 'A IA do canvas não conseguiu responder agora. Tente novamente.',
      })
    }

    // Limpa cercas de código markdown que a IA por vezes devolve
    raw = raw.trim()
    if (raw.startsWith('```')) {
      raw = raw
        .replace(/^```(json)?/i, '')
        .replace(/```$/, '')
        .trim()
    }

    var parsed = null
    try {
      parsed = JSON.parse(raw)
    } catch (err) {
      var m = raw.match(/\{[\s\S]*\}/)
      if (!m) {
        return e.json(502, {
          error:
            'A IA devolveu uma resposta que não conseguimos interpretar. Tente reformular o pedido.',
        })
      }
      try {
        parsed = JSON.parse(m[0])
      } catch (err2) {
        return e.json(502, {
          error:
            'A IA devolveu uma resposta que não conseguimos interpretar. Tente reformular o pedido.',
        })
      }
    }

    var background = null
    if (mode === 'full' && parsed && parsed.background) {
      background = colorOf(parsed.background, null)
    }

    var outElements = []
    var source =
      mode === 'update'
        ? Array.isArray(parsed)
          ? parsed
          : [parsed]
        : parsed && Array.isArray(parsed.elements)
          ? parsed.elements
          : []

    for (var i = 0; i < source.length; i++) {
      var el = source[i]
      if (!el || typeof el !== 'object') continue
      var type = allowedTypes.indexOf(el.type) >= 0 ? el.type : 'rect'
      var item = {
        id:
          mode === 'update' && element && element.id
            ? element.id
            : 'ai_' + Date.now() + '_' + outElements.length,
        type: type,
        name: (el.name || '').toString().slice(0, 80) || undefined,
        x: clamp(num(el.x, 40), 0, width - 20),
        y: clamp(num(el.y, 40), 0, height - 20),
        w: clamp(num(el.w, 200), 8, width),
        h: clamp(num(el.h, type === 'text' ? 48 : 100), 8, height),
        fill: colorOf(el.fill, type === 'text' ? undefined : '#7C3AED'),
        stroke: colorOf(el.stroke, undefined),
        strokeWidth: el.strokeWidth != null ? clamp(num(el.strokeWidth, 0), 0, 40) : undefined,
        radius: el.radius != null ? clamp(num(el.radius, 0), 0, 400) : undefined,
        opacity: el.opacity != null ? clamp(num(el.opacity, 1), 0.05, 1) : undefined,
        rotation: el.rotation != null ? clamp(num(el.rotation, 0), -360, 360) : undefined,
        fontSize: type === 'text' ? clamp(num(el.fontSize, 24), 8, 300) : undefined,
        fontWeight: type === 'text' ? clamp(num(el.fontWeight, 500), 100, 900) : undefined,
        fontFamily:
          type === 'text'
            ? (el.fontFamily || 'Inter, sans-serif').toString().slice(0, 80)
            : undefined,
        align:
          ['left', 'center', 'right'].indexOf(el.align) >= 0
            ? el.align
            : type === 'text'
              ? 'left'
              : undefined,
        fit: ['cover', 'contain'].indexOf(el.fit) >= 0 ? el.fit : undefined,
        src:
          type === 'image' && /^https?:\/\//.test((el.src || '').toString())
            ? el.src.toString().slice(0, 2000)
            : undefined,
        text: type === 'text' ? (el.text || '').toString().slice(0, 2000) : undefined,
      }
      if (type === 'text' && !item.text) continue
      outElements.push(item)
    }

    if (outElements.length === 0) {
      return e.json(502, {
        error: 'A IA não conseguiu gerar elementos válidos. Tente outro prompt.',
      })
    }

    return e.json(200, { mode: mode, background: background, elements: outElements })
  },
  $apis.requireAuth(),
)
