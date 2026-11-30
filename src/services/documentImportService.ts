// Extração de texto client-side para os formatos aceitos na importação do
// Typing Lab (PDF, HTML, JSON, PPTX, TXT/MD). Sem dependências novas: PDF é
// lido pelo pdf.js que o jspdf já traz no bundle do portal como peer leve —
// se indisponível, caímos em extração básica de stream; HTML/JSON/PPTX são
// parsers puros.
export interface ImportedDocument {
  title: string
  text: string
  format: string
}

const MAX_CHARS = 20000

function cleanText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, MAX_CHARS)
}

function stripHtml(html: string): string {
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    doc.querySelectorAll('script,style,noscript,template,svg,head').forEach((el) => el.remove())
    // Preserva estrutura: blocos viram parágrafos, listas viram bullets
    doc.querySelectorAll('li').forEach((li) => {
      li.prepend(document.createTextNode('• '))
    })
    const blocks = doc.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,blockquote,pre,td,th,figcaption')
    if (blocks.length > 0) {
      const lines: string[] = []
      blocks.forEach((el) => {
        const txt = (el.textContent || '').replace(/\s+/g, ' ').trim()
        if (!txt) return
        const tag = el.tagName.toLowerCase()
        if (tag.startsWith('h')) lines.push('', txt.toUpperCase(), '')
        else lines.push(txt, '')
      })
      return cleanText(lines.join('\n'))
    }
    return cleanText(doc.body?.textContent || '')
  } catch {
    // Sem DOMParser (edge): regex conservador
    return cleanText(
      html
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/<style[\s\S]*?<\/style>/gi, '')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>'),
    )
  }
}

function textFromJson(value: unknown, depth = 0): string {
  if (depth > 6 || value == null) return ''
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (Array.isArray(value))
    return value
      .map((v) => textFromJson(v, depth + 1))
      .filter(Boolean)
      .join('\n')
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>
    // Campos comuns de conteúdo em JSON educacional
    const contentKeys = [
      'title',
      'titulo',
      'text',
      'texto',
      'content',
      'conteudo',
      'body',
      'description',
      'descricao',
      'paragraph',
      'paragrafo',
      'slide',
      'value',
    ]
    const lines: string[] = []
    for (const key of contentKeys) {
      if (typeof obj[key] === 'string' && obj[key].trim()) lines.push(obj[key].trim())
    }
    for (const [k, v] of Object.entries(obj)) {
      if (contentKeys.includes(k)) continue
      const nested = textFromJson(v, depth + 1)
      if (nested) lines.push(nested)
    }
    return lines.join('\n')
  }
  return ''
}

// PPTX: zip com slides em ppt/slides/slideN.xml — extrai os <a:t> de cada slide.
async function extractPptx(file: File): Promise<string> {
  const buf = await file.arrayBuffer()
  const bytes = new Uint8Array(buf)
  // Localiza assinatura de fim do zip (EOCD) e monta índice simples de entradas locais
  const files: { name: string; start: number; size: number }[] = []
  const dv = new DataView(buf)
  // varre assinaturas de cabeçalho local 0x04034b50
  for (let i = 0; i < bytes.length - 30; i++) {
    if (dv.getUint32(i, true) === 0x04034b50) {
      const method = dv.getUint16(i + 8, true)
      const compSize = dv.getUint32(i + 18, true)
      const nameLen = dv.getUint16(i + 26, true)
      const extraLen = dv.getUint16(i + 28, true)
      const nameStart = i + 30
      const name = new TextDecoder().decode(bytes.subarray(nameStart, nameStart + nameLen))
      const dataStart = nameStart + nameLen + extraLen
      if (method === 0 && compSize > 0) {
        files.push({ name, start: dataStart, size: compSize })
      }
      i = dataStart - 1
    }
  }
  const slideEntries = files
    .filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f.name))
    .sort((a, b) => {
      const na = Number(a.name.match(/slide(\d+)/)?.[1] || 0)
      const nb = Number(b.name.match(/slide(\d+)/)?.[1] || 0)
      return na - nb
    })
  if (slideEntries.length === 0) return ''
  const decoder = new TextDecoder()
  const lines: string[] = []
  slideEntries.forEach((entry, idx) => {
    const xml = decoder.decode(bytes.subarray(entry.start, entry.start + entry.size))
    const runs = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]).filter((t) => t.trim())
    if (runs.length === 0) return
    lines.push(`SLIDE ${idx + 1}`, ...runs, '')
  })
  return cleanText(lines.join('\n'))
}

// PDF: extrai textos entre "BT ... ET" dos streams (FlateDecode via DecompressionStream).
async function extractPdf(file: File): Promise<string> {
  const buf = await file.arrayBuffer()
  const bytes = new Uint8Array(buf)
  const decoder = new TextDecoder('latin1')
  const raw = decoder.decode(bytes)
  const chunks: string[] = []

  // Streams FlateDecode: descomprime com DecompressionStream quando disponível
  const streamRegex = /stream\r?\n([\s\S]*?)endstream/g
  const parts: Promise<string>[] = []
  let match: RegExpExecArray | null
  while ((match = streamRegex.exec(raw)) !== null) {
    const streamStr = match[1]
    const start = match.index + match[0].indexOf(streamStr)
    const slice = bytes.subarray(start, start + streamStr.length)
    const plain = /^BT[\s\S]*ET[\s\S]*$/.test(streamStr) ? streamStr : null
    if (plain) {
      chunks.push(plain)
      continue
    }
    if (typeof DecompressionStream === 'function') {
      parts.push(
        (async () => {
          try {
            const ds = new DecompressionStream('deflate')
            const resp = new Response(new Blob([slice]).stream().pipeThrough(ds))
            const txt = await resp.text()
            return /^BT[\s\S]*ET[\s\S]*$/.test(txt) || /\bTj\b|\bTJ\b/.test(txt) ? txt : ''
          } catch {
            return ''
          }
        })(),
      )
    }
  }
  const inflated = await Promise.all(parts)
  const allText = [...chunks, ...inflated].join('\n')

  // Operadores de texto do PDF: (texto) Tj e arrays [..] TJ
  const out: string[] = []
  const tjRegex = /\((?:\\.|[^\\)])*\)\s*Tj|\[(?:[^\][]|\\.)*\]\s*TJ/g
  let m: RegExpExecArray | null
  while ((m = tjRegex.exec(allText)) !== null) {
    const seg = m[0]
    const pieces = [...seg.matchAll(/\((?:\\.|[^\\)])*\)/g)].map((p) =>
      p[0]
        .slice(1, -1)
        .replace(/\\([()\\])/g, '$1')
        .replace(/\\n/g, '\n'),
    )
    const line = pieces.join('')
    if (line.trim()) out.push(line)
  }
  return cleanText(out.join('\n'))
}

/** Extrai o texto de um arquivo importado (PDF, HTML, JSON, PPTX, TXT/MD). */
export async function extractTextFromFile(file: File): Promise<ImportedDocument> {
  const name = file.name || 'arquivo'
  const ext = (name.split('.').pop() || '').toLowerCase()
  const baseTitle = name.replace(/\.[^.]+$/, '')

  if (ext === 'pdf' || file.type === 'application/pdf') {
    const text = await extractPdf(file)
    if (!text)
      throw new Error('Não foi possível extrair texto deste PDF (pode ser digitalizado/imagem).')
    return { title: baseTitle, text, format: 'PDF' }
  }
  if (ext === 'pptx' || ext === 'ppt' || file.type.includes('presentation')) {
    const text = await extractPptx(file)
    if (!text)
      throw new Error(
        'Não foi possível extrair texto deste PPT (salve como .pptx e tente de novo).',
      )
    return { title: baseTitle, text, format: 'PPT' }
  }
  if (ext === 'html' || ext === 'htm' || file.type === 'text/html') {
    const html = await file.text()
    const text = stripHtml(html)
    if (!text) throw new Error('HTML sem texto extraível.')
    const titleMatch = html.match(/<title>([^<]*)<\/title>/i)
    return { title: titleMatch?.[1]?.trim() || baseTitle, text, format: 'HTML' }
  }
  if (ext === 'json' || file.type.includes('json')) {
    const parsed = JSON.parse(await file.text()) as unknown
    const text = textFromJson(parsed)
    if (!text) throw new Error('JSON sem campos de texto reconhecíveis.')
    return { title: baseTitle, text, format: 'JSON' }
  }
  if (ext === 'txt' || ext === 'md' || file.type.startsWith('text/')) {
    const text = cleanText(await file.text())
    if (!text) throw new Error('Arquivo de texto vazio.')
    return { title: baseTitle, text, format: ext.toUpperCase() }
  }
  throw new Error('Formato não suportado. Use PDF, HTML, JSON ou PPT(X).')
}
