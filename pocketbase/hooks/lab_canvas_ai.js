// pocketbase/hooks/lab_canvas_ai.js
// Agente de IA do Studio de Artes (/typing-lab/canvas-artes).
// POST /backend/v1/typing-lab/canvas/generate
//   { mode: 'full'|'update', prompt, width, height, element? }
// Usa $ai.chat para gerar elementos de canvas REAIS (JSON validado) a partir de um prompt.

routerAdd(
  'POST',
  '/backend/v1/typing-lab/canvas/generate',
  (e) => {
    const auth = e.auth
    if (!auth || !auth.id) {
      return e.json(401, { error: 'Autenticação necessária.' })
    }

    let body = {}
    try {
      body = e.requestInfo().body
    } catch (err) {
      return e.json(400, { error: 'Corpo da requisição inválido.' })
    }

    const mode = body.mode === 'update' ? 'update' : 'full'
    const prompt = (body.prompt || '').toString().trim()
    const width = Math.max(200, Math.min(4000, Number(body.width) || 800))
    const height = Math.max(200, Math.min(4000, Number(body.height) || 600))
    const element = body.element || null

    if (prompt.length < 3) {
      return e.json(400, { error: 'Descreva o que você quer criar (mínimo 3 caracteres).' })
    }

    const elementJson = element ? JSON.stringify(element) : 'null'

    const sys =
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

    let raw = ''
    try {
      if (typeof $ai === 'undefined' || !$ai || typeof $ai.chat !== 'function') {
        return e.json(502, {
          error: 'IA do canvas indisponível neste momento. Tente novamente em instantes.',
        })
      }
      const res = $ai.chat({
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

    let parsed
    try {
      parsed = JSON.parse(raw)
    } catch (err) {
      const m = raw.match(/\{[\s\S]*\}/)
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

    const allowedTypes = ['text', 'rect', 'circle', 'triangle', 'star', 'polygon', 'line', 'image']
    const num = (v, d) => {
      const n = Number(v)
      return Number.isFinite(n) ? n : d
    }
    const clamp = (v, min, max) => Math.max(min, Math.min(max, v))
    const color = (v, d) => {
      const s = (v || '').toString()
      return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : d
    }

    let background = null
    if (mode === 'full' && parsed.background) {
      background = color(parsed.background, null)
    }

    const outElements = []
    const source =
      mode === 'update'
        ? Array.isArray(parsed)
          ? parsed
          : [parsed]
        : Array.isArray(parsed.elements)
          ? parsed.elements
          : []

    for (const el of source) {
      if (!el || typeof el !== 'object') continue
      const type = allowedTypes.includes(el.type) ? el.type : 'rect'
      const item = {
        id:
          mode === 'update' && element && element.id
            ? element.id
            : 'ai_' + Date.now() + '_' + outElements.length,
        type,
        name: (el.name || '').toString().slice(0, 80) || undefined,
        x: clamp(num(el.x, 40), 0, width - 20),
        y: clamp(num(el.y, 40), 0, height - 20),
        w: clamp(num(el.w, 200), 8, width),
        h: clamp(num(el.h, type === 'text' ? 48 : 100), 8, height),
        fill: color(el.fill, type === 'text' ? undefined : '#7C3AED'),
        stroke: color(el.stroke, undefined),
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
        align: ['left', 'center', 'right'].includes(el.align)
          ? el.align
          : type === 'text'
            ? 'left'
            : undefined,
        fit: ['cover', 'contain'].includes(el.fit) ? el.fit : undefined,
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

    return e.json(200, { mode, background, elements: outElements })
  },
  $apis.requireAuth(),
)
