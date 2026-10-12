/**
 * Gerador procedural determinístico de imagens por tema/curso.
 *
 * Sem API externa: o "tema" (nome do curso ou texto digitado) é transformado em
 * uma seed via hash determinístico (FNV-1a), que escolhe uma paleta harmônica
 * (roxo/fúcsia/índigo/ciano), um padrão geométrico, um emoji do tema e renderiza
 * o título. Exporta um PNG real (canvas → Blob → File) — funciona offline.
 *
 * Ponto de extensão: constante `IMAGE_PROVIDER_MODE`.
 *  - 'procedural' → geração local determinística (padrão, sem segredos)
 *  - 'external'   → reservado para integração futura (OpenAI/Replicate) — lança
 *    erro explicativo até que o provedor seja plugado em `generateImage`.
 */

// ─── Modo do provedor ────────────────────────────────────────────────────────
export const IMAGE_PROVIDER_MODE: 'procedural' | 'external' = 'procedural'

// ─── Tipos ───────────────────────────────────────────────────────────────────
export interface ProceduralImageOptions {
  /** Tema: nome do curso, título do post ou texto livre. */
  theme: string
  /** Texto exibido no rodapé da imagem (ex.: marca). */
  footer?: string
  /** Largura em px. */
  width?: number
  /** Altura em px. */
  height?: number
  /** Formato de saída. */
  format?: 'image/png' | 'image/jpeg'
}

export interface GeneratedImage {
  /** Arquivo pronto para upload (input[type=file] / FormData). */
  file: File
  /** Preview local (data URL) para <img src>. */
  dataUrl: string
  /** Paleta escolhida (para debug/UI). */
  palette: string[]
  /** Emoji sorteado pelo tema. */
  emoji: string
  /** Nome do padrão geométrico escolhido. */
  pattern: string
}

// ─── Hash determinístico (FNV-1a 32 bits) ────────────────────────────────────
function hashTheme(theme: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < theme.length; i++) {
    h ^= theme.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h >>> 0
}

/** PRNG determinístico (mulberry32) — mesmo tema ⇒ mesma imagem. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length) % arr.length]
}

// ─── Paletas harmônicas (roxo / fúcsia / índigo / ciano) ─────────────────────
interface Palette {
  name: string
  colors: [string, string, string]
}

const PALETTES: Palette[] = [
  { name: 'violeta-fucsia', colors: ['#7c3aed', '#c026d3', '#4f46e5'] },
  { name: 'roxo-indigo', colors: ['#4c1d95', '#7c3aed', '#2563eb'] },
  { name: 'fucsia-rosa', colors: ['#a21caf', '#db2777', '#7c3aed'] },
  { name: 'indigo-ciano', colors: ['#4338ca', '#0891b2', '#7c3aed'] },
  { name: 'ciano-azul', colors: ['#0e7490', '#2563eb', '#06b6d4'] },
  { name: 'violeta-neon', colors: ['#5b21b6', '#8b5cf6', '#22d3ee'] },
]

// ─── Emoji por tema (palavras-chave em PT) ───────────────────────────────────
const THEME_EMOJIS: Array<[RegExp, string]> = [
  [/excel|planilha|f[oó]rmula/i, '📊'],
  [/inform[aá]tica|computador|windows|word/i, '💻'],
  [/marketing|vendas|tr[aá]fego|an[uú]ncio|instagram|social|copy/i, '📣'],
  [/reda|portugu|gram[aá]tica|texto/i, '✍️'],
  [/concurso|jur[ií]dic|direito|lei|tribunal|procurador|delegad/i, '⚖️'],
  [/design|canva|figma|criativ|arte/i, '🎨'],
  [/ingl[eê]s|english|idioma/i, '🗣️'],
  [/financ|invest|dinheiro|contab/i, '💰'],
  [/sa[uú]de|enferm|medic|cuidador/i, '🩺'],
  [/gastron|culin[aá]ria|confeit|cozinha|bolo/i, '🍳'],
  [/obra|eletric|constru/i, '🏗️'],
  [/beleza|cabelo|unha|est[eé]tica|maquiagem/i, '💅'],
  [/pedagog|professor|licenciatura|educa/i, '🎓'],
  [/teolog|b[ií]blic|pastor/i, '📖'],
  [/m[uú]sica|viol[aã]o|teclado|canto/i, '🎵'],
  [/foto|v[ií]deo|edi[çc][ãa]o|youtube/i, '🎬'],
  [/log[ií]stica|estoque|almox/i, '📦'],
  [/atendimento|secretar|recepc/i, '🗂️'],
  [/empreendedor|neg[oó]cio|\bmei\b/i, '🚀'],
]

const FALLBACK_EMOJIS = ['🎓', '🚀', '✨', '💡', '🧠', '📚']

function pickEmoji(theme: string): string {
  for (const [re, emoji] of THEME_EMOJIS) {
    if (re.test(theme)) return emoji
  }
  return FALLBACK_EMOJIS[hashTheme(theme) % FALLBACK_EMOJIS.length]
}

// ─── Padrões geométricos ─────────────────────────────────────────────────────
const PATTERNS = ['orbitas', 'grade', 'ondas', 'triangulos'] as const
type PatternName = (typeof PATTERNS)[number]

function drawPattern(
  name: PatternName,
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  rng: () => number,
  colors: [string, string, string],
): void {
  switch (name) {
    case 'orbitas':
      for (let i = 0; i < 6; i++) {
        ctx.beginPath()
        ctx.arc(
          w * (0.08 + rng() * 0.84),
          h * (0.08 + rng() * 0.84),
          h * (0.08 + rng() * 0.3),
          0,
          Math.PI * 2,
        )
        ctx.strokeStyle = `${colors[i % 3]}55`
        ctx.lineWidth = h * (0.004 + rng() * 0.008)
        ctx.stroke()
      }
      break
    case 'grade': {
      const step = h / 8
      ctx.strokeStyle = `${colors[0]}26`
      ctx.lineWidth = 1
      for (let x = step; x < w; x += step) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, h)
        ctx.stroke()
      }
      for (let y = step; y < h; y += step) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
        ctx.stroke()
      }
      break
    }
    case 'ondas':
      for (let i = 0; i < 5; i++) {
        ctx.beginPath()
        const yBase = h * (0.22 + i * 0.15)
        ctx.moveTo(0, yBase)
        for (let x = 0; x <= w; x += w / 24) {
          ctx.lineTo(x, yBase + Math.sin((x / w) * Math.PI * 2 * (1 + i * 0.5)) * (h * 0.05))
        }
        ctx.strokeStyle = `${colors[i % 3]}40`
        ctx.lineWidth = h * 0.006
        ctx.stroke()
      }
      break
    case 'triangulos':
      for (let i = 0; i < 8; i++) {
        ctx.beginPath()
        const cx = w * rng()
        const cy = h * rng()
        const size = h * (0.06 + rng() * 0.16)
        ctx.moveTo(cx, cy - size)
        ctx.lineTo(cx + size, cy + size * 0.7)
        ctx.lineTo(cx - size, cy + size * 0.7)
        ctx.closePath()
        ctx.fillStyle = `${colors[i % 3]}22`
        ctx.fill()
      }
      break
  }
}

// ─── Texto: quebra e renderização do título ─────────────────────────────────
function wrapTitle(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = word
      if (lines.length >= 3) break
    } else {
      line = test
    }
  }
  if (line && lines.length < 3) lines.push(line)
  return lines.slice(0, 3)
}

function slugify(text: string): string {
  return (
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'tema'
  )
}

// ─── Geração principal ───────────────────────────────────────────────────────
export async function generateProceduralImage(
  options: ProceduralImageOptions,
): Promise<GeneratedImage> {
  const {
    theme,
    footer = 'Comunidade MudarCurso',
    width = 1280,
    height = 720,
    format = 'image/png',
  } = options

  const cleanTheme = (theme || 'Curso MudarCurso').trim() || 'Curso MudarCurso'
  const seed = hashTheme(cleanTheme.toLowerCase())
  const rng = mulberry32(seed)

  const palette = PALETTES[seed % PALETTES.length]
  const emoji = pickEmoji(cleanTheme)
  const pattern = PATTERNS[Math.floor(seed / PALETTES.length) % PATTERNS.length]

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D não suportado neste navegador')

  // 1. Fundo: gradiente diagonal suave
  const grad = ctx.createLinearGradient(0, 0, width, height)
  grad.addColorStop(0, palette.colors[0])
  grad.addColorStop(0.55, palette.colors[1])
  grad.addColorStop(1, palette.colors[2])
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, width, height)

  // Véu sutil de profundidade
  const veil = ctx.createRadialGradient(
    width * 0.22,
    height * 0.2,
    0,
    width * 0.22,
    height * 0.2,
    width * 0.8,
  )
  veil.addColorStop(0, 'rgba(255,255,255,0.16)')
  veil.addColorStop(1, 'rgba(0,0,0,0.22)')
  ctx.fillStyle = veil
  ctx.fillRect(0, 0, width, height)

  // 2. Padrão geométrico
  drawPattern(pattern, ctx, width, height, rng, palette.colors)

  // 3. Emoji gigante do tema
  ctx.font = `${Math.round(height * 0.24)}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.globalAlpha = 0.92
  ctx.fillText(emoji, width * 0.5, height * 0.34)
  ctx.globalAlpha = 1

  // 4. Título do tema/curso
  const titleSize = Math.round(width / 26)
  ctx.font = `800 ${titleSize}px Inter, "Segoe UI", system-ui, sans-serif`
  const lines = wrapTitle(ctx, cleanTheme, width * 0.78)
  const lineHeight = titleSize * 1.22
  const startY = height * 0.6 + (lines.length >= 3 ? -titleSize * 0.35 : 0)
  ctx.shadowColor = 'rgba(0,0,0,0.45)'
  ctx.shadowBlur = titleSize * 0.35
  ctx.fillStyle = '#ffffff'
  let y = startY
  for (const line of lines) {
    ctx.fillText(line, width / 2, y)
    y += lineHeight
  }
  ctx.shadowBlur = 0
  ctx.shadowColor = 'transparent'

  // 5. Rodapé com marca
  const footerSize = Math.max(12, Math.round(width / 62))
  ctx.font = `700 ${footerSize}px Inter, "Segoe UI", system-ui, sans-serif`
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.fillText(`★ ${footer}`, width / 2, height * 0.92)

  // 6. Filete lateral decorativo
  ctx.fillStyle = 'rgba(255,255,255,0.16)'
  ctx.fillRect(0, 0, Math.max(3, width * 0.008), height)

  // 7. Exportação: preview + Blob real
  const dataUrl = canvas.toDataURL(format, 0.92)
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b)
        else reject(new Error('Falha ao exportar a imagem gerada'))
      },
      format,
      0.92,
    )
  })

  const ext = format === 'image/jpeg' ? 'jpg' : 'png'
  const file = new File([blob], `ia-${slugify(cleanTheme)}-${Date.now()}.${ext}`, {
    type: format,
  })

  return { file, dataUrl, palette: palette.colors, emoji, pattern }
}

/**
 * Ponto de extensão: hoje delega ao gerador procedural local.
 * Um provedor externo (OpenAI/Replicate) entraria como um novo case aqui,
 * sem alterar nenhum componente.
 */
export async function generateImage(options: ProceduralImageOptions): Promise<GeneratedImage> {
  switch (IMAGE_PROVIDER_MODE) {
    case 'external':
      throw new Error(
        'Provedor externo de imagem não configurado. Use IMAGE_PROVIDER_MODE = "procedural".',
      )
    case 'procedural':
    default:
      return generateProceduralImage(options)
  }
}
