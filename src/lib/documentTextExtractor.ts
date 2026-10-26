// src/lib/documentTextExtractor.ts
/**
 * Utilitário client-side enxuto para extração de texto de múltiplos formatos:
 * - PDF (.pdf) via pdfjs-dist sob demanda (cdnjs)
 * - HTML / HTM (.html, .htm) via DOMParser nativo
 * - JSON (.json) via JSON.parse com seleção de campo ou serialização limpa
 * - Word (.docx, .doc) via mammoth sob demanda ou parser XML do docx (JSZip)
 * - Excel (.xlsx, .xls) via SheetJS (xlsx) sob demanda (cdnjs)
 * - PowerPoint (.pptx, .ppt) via JSZip lendo ppt/slides/slide*.xml
 *
 * Limite recomendado: 10MB
 */

export interface ExtractionResult {
  text: string
  suggestedTitle: string
  format: 'pdf' | 'html' | 'json' | 'docx' | 'xlsx' | 'pptx' | 'text'
  charCount: number
  wordCount: number
  pageCount?: number
  slideCount?: number
  sheetCount?: number
  warning?: string
}

/**
 * Estrutura de conteúdo extraído de documento para importação no MagicAuthor / Aulas
 */
export interface ExtractedLessonContent {
  title?: string
  description?: string
  contentHtml?: string
  sourceFileName?: string
  format?: string
  charCount?: number
}

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024 // 10MB
export const ACCEPTED_EXTENSIONS = '.pdf,.html,.htm,.json,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.txt,.md'

// Script loader helper para carregar bibliotecas CDN apenas quando o usuário faz upload do arquivo correspondente
const loadedScripts = new Set<string>()

function loadExternalScript(src: string): Promise<void> {
  if (loadedScripts.has(src)) return Promise.resolve()
  return new Promise((resolve, reject) => {
    // Verificar se já existe tag com esse src
    const existing = document.querySelector(`script[src="${src}"]`)
    if (existing) {
      loadedScripts.add(src)
      resolve()
      return
    }
    const script = document.createElement('script')
    script.src = src
    script.async = true
    script.onload = () => {
      loadedScripts.add(src)
      resolve()
    }
    script.onerror = () => {
      reject(new Error(`Falha ao carregar biblioteca externa necessária: ${src}`))
    }
    document.head.appendChild(script)
  })
}

/**
 * Normaliza quebras de linha e múltiplos espaços mantendo legibilidade para prática de digitação.
 */
export function cleanExtractedText(raw: string): string {
  if (!raw) return ''
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\t/g, '  ')
    .replace(/[ \u00A0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+/g, ' ') // espaços unificados
    .replace(/\n{3,}/g, '\n\n') // no máximo 2 linhas vazias consecutivas
    .trim()
}

/**
 * Extração de texto de arquivo HTML / HTM
 */
export async function extractFromHtml(file: File): Promise<ExtractionResult> {
  const content = await file.text()
  const parser = new DOMParser()
  const doc = parser.parseFromString(content, 'text/html')

  // Remover scripts, styles, noscript, etc.
  const scripts = doc.querySelectorAll('script, style, noscript, svg, iframe')
  scripts.forEach((el) => el.remove())

  // Título sugerido
  const title =
    doc.querySelector('title')?.textContent?.trim() ||
    doc.querySelector('h1')?.textContent?.trim() ||
    file.name.replace(/\.[^.]+$/, '')

  const bodyText = doc.body?.innerText || doc.body?.textContent || ''
  const cleaned = cleanExtractedText(bodyText)

  return {
    text: cleaned,
    suggestedTitle: title,
    format: 'html',
    charCount: cleaned.length,
    wordCount: cleaned ? cleaned.split(/\s+/).filter(Boolean).length : 0,
  }
}

/**
 * Extração de texto de arquivo JSON
 */
export async function extractFromJson(file: File): Promise<ExtractionResult> {
  const content = await file.text()
  let parsed: any
  try {
    parsed = JSON.parse(content)
  } catch (err: any) {
    throw new Error('O arquivo JSON não é válido: ' + (err?.message || 'formatação incorreta'))
  }

  let extractedText = ''
  let suggestedTitle = file.name.replace(/\.[^.]+$/, '')

  if (typeof parsed === 'string') {
    extractedText = parsed
  } else if (Array.isArray(parsed)) {
    // Array de objetos ou strings
    extractedText = parsed
      .map((item, idx) => {
        if (typeof item === 'string') return item
        if (typeof item === 'object' && item !== null) {
          // Busca campos conhecidos de conteúdo
          const textCandidate =
            item.content || item.text || item.description || item.body || item.title
          if (textCandidate && typeof textCandidate === 'string') return textCandidate
          return JSON.stringify(item, null, 2)
        }
        return String(item)
      })
      .filter(Boolean)
      .join('\n\n')
  } else if (typeof parsed === 'object' && parsed !== null) {
    if (parsed.title && typeof parsed.title === 'string') {
      suggestedTitle = parsed.title
    } else if (parsed.name && typeof parsed.name === 'string') {
      suggestedTitle = parsed.name
    }

    if (parsed.content && typeof parsed.content === 'string') {
      extractedText = parsed.content
    } else if (parsed.text && typeof parsed.text === 'string') {
      extractedText = parsed.text
    } else if (parsed.description && typeof parsed.description === 'string') {
      extractedText = parsed.description
    } else if (Array.isArray(parsed.lessons || parsed.items || parsed.modules)) {
      const arr = parsed.lessons || parsed.items || parsed.modules
      extractedText = arr
        .map((it: any) => it.content || it.text || it.title || JSON.stringify(it))
        .join('\n\n')
    } else {
      // Coleta todos os valores string do objeto
      const stringValues: string[] = []
      const walk = (obj: any) => {
        if (!obj) return
        for (const [k, v] of Object.entries(obj)) {
          if (['id', '_id', 'created', 'updated', 'collectionId'].includes(k)) continue
          if (typeof v === 'string' && v.trim().length > 0) {
            stringValues.push(v.trim())
          } else if (typeof v === 'object') {
            walk(v)
          }
        }
      }
      walk(parsed)
      extractedText = stringValues.join('\n\n')
    }
  }

  const cleaned = cleanExtractedText(extractedText || content)

  return {
    text: cleaned,
    suggestedTitle,
    format: 'json',
    charCount: cleaned.length,
    wordCount: cleaned ? cleaned.split(/\s+/).filter(Boolean).length : 0,
  }
}

/**
 * Garante que o JSZip esteja carregado no escopo global
 */
async function ensureJSZip(): Promise<any> {
  const w = window as any
  if (w.JSZip) return w.JSZip
  await loadExternalScript('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js')
  if (!w.JSZip) {
    throw new Error('Não foi possível inicializar o descompactador JSZip.')
  }
  return w.JSZip
}

/**
 * Extração de texto de DOCX (Word moderno) via Mammoth se disponível, com fallback via JSZip direto em word/document.xml
 */
export async function extractFromDocx(file: File): Promise<ExtractionResult> {
  const w = window as any
  const suggestedTitle = file.name.replace(/\.[^.]+$/, '')
  const buffer = await file.arrayBuffer()

  // 1. Tentar Mammoth (carregado sob demanda via CDN)
  try {
    if (!w.mammoth) {
      await loadExternalScript(
        'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js',
      )
    }
    if (w.mammoth?.extractRawText) {
      const res = await w.mammoth.extractRawText({ arrayBuffer: buffer })
      const cleaned = cleanExtractedText(res.value || '')
      if (cleaned.length > 0) {
        return {
          text: cleaned,
          suggestedTitle,
          format: 'docx',
          charCount: cleaned.length,
          wordCount: cleaned.split(/\s+/).filter(Boolean).length,
        }
      }
    }
  } catch (errMammoth) {
    console.warn('Mammoth falhou, tentando fallback via JSZip direto no XML:', errMammoth)
  }

  // 2. Fallback: JSZip lendo word/document.xml diretamente
  try {
    const JSZip = await ensureJSZip()
    const zip = await JSZip.loadAsync(buffer)
    const docXml = await zip.file('word/document.xml')?.async('text')
    if (docXml) {
      const parser = new DOMParser()
      const xmlDoc = parser.parseFromString(docXml, 'application/xml')
      // Parágrafos em w:p
      const paragraphs = xmlDoc.getElementsByTagName('w:p')
      const lines: string[] = []
      for (let i = 0; i < paragraphs.length; i++) {
        const p = paragraphs[i]
        const texts = p.getElementsByTagName('w:t')
        let pText = ''
        for (let j = 0; j < texts.length; j++) {
          pText += texts[j].textContent || ''
        }
        if (pText.trim()) {
          lines.push(pText.trim())
        }
      }
      const cleaned = cleanExtractedText(lines.join('\n\n'))
      return {
        text: cleaned,
        suggestedTitle,
        format: 'docx',
        charCount: cleaned.length,
        wordCount: cleaned ? cleaned.split(/\s+/).filter(Boolean).length : 0,
      }
    }
  } catch (errZip: any) {
    console.warn('Fallback JSZip para DOCX falhou:', errZip)
  }

  // Se for .doc antigo (binário OLE), avisar claramente
  if (file.name.toLowerCase().endsWith('.doc')) {
    throw new Error(
      'Arquivos .DOC binários legados do Word antigo têm formato proprietário. Recomendamos salvar como .DOCX no Word ou colar o texto diretamente.',
    )
  }

  throw new Error('Não foi possível extrair o texto deste documento Word.')
}

/**
 * Extração de texto de PPTX (PowerPoint) via JSZip lendo ppt/slides/slide*.xml
 */
export async function extractFromPptx(file: File): Promise<ExtractionResult> {
  const suggestedTitle = file.name.replace(/\.[^.]+$/, '')

  if (file.name.toLowerCase().endsWith('.ppt')) {
    throw new Error(
      'Arquivos .PPT legados têm formato proprietário binário. Salve como .PPTX ou cole o texto das lâminas.',
    )
  }

  const JSZip = await ensureJSZip()
  const buffer = await file.arrayBuffer()
  const zip = await JSZip.loadAsync(buffer)

  // Encontrar todos os arquivos de slides ordenados: ppt/slides/slide1.xml, slide2.xml...
  const slideFiles = Object.keys(zip.files).filter((name) =>
    /^ppt\/slides\/slide\d+\.xml$/i.test(name),
  )

  if (slideFiles.length === 0) {
    throw new Error('Nenhum slide encontrado na apresentação PowerPoint (.pptx).')
  }

  // Ordenar numericamente pelo número do slide
  slideFiles.sort((a, b) => {
    const numA = parseInt(a.match(/slide(\d+)\.xml/i)?.[1] || '0', 10)
    const numB = parseInt(b.match(/slide(\d+)\.xml/i)?.[1] || '0', 10)
    return numA - numB
  })

  const slidesText: string[] = []
  const parser = new DOMParser()

  for (let i = 0; i < slideFiles.length; i++) {
    const slideName = slideFiles[i]
    const xmlContent = await zip.file(slideName)?.async('text')
    if (!xmlContent) continue

    const xmlDoc = parser.parseFromString(xmlContent, 'application/xml')
    // Textos de slide geralmente estão em tags <a:t>
    const textNodes = xmlDoc.getElementsByTagName('a:t')
    const slideLines: string[] = []
    for (let j = 0; j < textNodes.length; j++) {
      const t = textNodes[j].textContent?.trim()
      if (t) slideLines.push(t)
    }

    if (slideLines.length > 0) {
      slidesText.push(`[Slide ${i + 1}]\n` + slideLines.join(' '))
    }
  }

  const cleaned = cleanExtractedText(slidesText.join('\n\n'))

  return {
    text: cleaned,
    suggestedTitle,
    format: 'pptx',
    charCount: cleaned.length,
    wordCount: cleaned ? cleaned.split(/\s+/).filter(Boolean).length : 0,
    slideCount: slideFiles.length,
  }
}

/**
 * Extração de texto de Excel (.xlsx, .xls) via SheetJS (xlsx) carregado sob demanda via CDN
 */
export async function extractFromExcel(file: File): Promise<ExtractionResult> {
  const w = window as any
  const suggestedTitle = file.name.replace(/\.[^.]+$/, '')

  if (!w.XLSX) {
    await loadExternalScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js')
  }

  if (!w.XLSX) {
    throw new Error('Não foi possível carregar o leitor de planilhas Excel (SheetJS).')
  }

  const buffer = await file.arrayBuffer()
  const workbook = w.XLSX.read(buffer, { type: 'array' })

  const sheetNames: string[] = workbook.SheetNames || []
  if (sheetNames.length === 0) {
    throw new Error('A planilha está vazia ou não contém abas válidas.')
  }

  const outputSections: string[] = []

  for (const sheetName of sheetNames) {
    const sheet = workbook.Sheets[sheetName]
    if (!sheet) continue

    // Converte a aba em texto formatado (CSV ou linhas tabulares legíveis)
    const csv: string = w.XLSX.utils.sheet_to_csv(sheet, { FS: ' | ', RS: '\n' })
    const trimmed = csv
      .split('\n')
      .map((l: string) => l.trim())
      .filter((l: string) => l.replace(/\|/g, '').trim().length > 0)
      .join('\n')

    if (trimmed.length > 0) {
      outputSections.push(`=== Planilha: ${sheetName} ===\n${trimmed}`)
    }
  }

  const cleaned = cleanExtractedText(outputSections.join('\n\n'))

  return {
    text: cleaned,
    suggestedTitle,
    format: 'xlsx',
    charCount: cleaned.length,
    wordCount: cleaned ? cleaned.split(/\s+/).filter(Boolean).length : 0,
    sheetCount: sheetNames.length,
  }
}

/**
 * Extração de texto de PDF (.pdf) via pdfjs-dist
 * Limite de páginas: até 20 primeiras páginas para evitar travamentos em arquivos pesados.
 */
export async function extractFromPdf(file: File): Promise<ExtractionResult> {
  const w = window as any
  const suggestedTitle = file.name.replace(/\.[^.]+$/, '')

  // Carregar pdf.js sob demanda
  if (!w.pdfjsLib) {
    await loadExternalScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js')
  }

  const pdfjsLib = w.pdfjsLib
  if (!pdfjsLib) {
    throw new Error('Não foi possível inicializar o leitor de PDF (PDF.js).')
  }

  // Configura worker
  if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js'
  }

  const buffer = await file.arrayBuffer()
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) })
  const pdfDoc = await loadingTask.promise

  const totalPages: number = pdfDoc.numPages || 1
  const maxPagesToExtract = Math.min(totalPages, 20)
  const pageTexts: string[] = []

  for (let pageNum = 1; pageNum <= maxPagesToExtract; pageNum++) {
    const page = await pdfDoc.getPage(pageNum)
    const textContent = await page.getTextContent()
    const pageStr = textContent.items.map((item: any) => (item?.str ? item.str : '')).join(' ')
    if (pageStr.trim()) {
      pageTexts.push(pageStr.trim())
    }
  }

  let warning: string | undefined
  if (totalPages > maxPagesToExtract) {
    warning = `O PDF possui ${totalPages} páginas. Extraímos as primeiras ${maxPagesToExtract} páginas para melhor aproveitamento na prática de digitação.`
  }

  const cleaned = cleanExtractedText(pageTexts.join('\n\n'))

  if (!cleaned) {
    throw new Error(
      'Não foi possível extrair texto legível deste PDF. Ele pode ser um documento escaneado/imagem sem OCR. Cole o texto manualmente.',
    )
  }

  return {
    text: cleaned,
    suggestedTitle,
    format: 'pdf',
    charCount: cleaned.length,
    wordCount: cleaned.split(/\s+/).filter(Boolean).length,
    pageCount: totalPages,
    warning,
  }
}

/**
 * Função unificada que detecta a extensão e despacha para o extrator apropriado com validações de tamanho.
 */
export async function extractDocumentText(file: File): Promise<ExtractionResult> {
  if (!file) {
    throw new Error('Nenhum arquivo fornecido.')
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1)
    throw new Error(
      `O arquivo tem ${sizeMb} MB e ultrapassa o limite seguro de 10 MB. Selecione um arquivo menor ou cole o texto.`,
    )
  }

  const fileNameLower = file.name.toLowerCase()

  // 1. PDF
  if (fileNameLower.endsWith('.pdf')) {
    return await extractFromPdf(file)
  }

  // 2. HTML
  if (fileNameLower.endsWith('.html') || fileNameLower.endsWith('.htm')) {
    return await extractFromHtml(file)
  }

  // 3. JSON
  if (fileNameLower.endsWith('.json')) {
    return await extractFromJson(file)
  }

  // 4. Word (.docx / .doc)
  if (fileNameLower.endsWith('.docx') || fileNameLower.endsWith('.doc')) {
    return await extractFromDocx(file)
  }

  // 5. Excel (.xlsx / .xls)
  if (fileNameLower.endsWith('.xlsx') || fileNameLower.endsWith('.xls')) {
    return await extractFromExcel(file)
  }

  // 6. PowerPoint (.pptx / .ppt)
  if (fileNameLower.endsWith('.pptx') || fileNameLower.endsWith('.ppt')) {
    return await extractFromPptx(file)
  }

  // 7. Texto puro / Markdown (.txt / .md)
  if (fileNameLower.endsWith('.txt') || fileNameLower.endsWith('.md')) {
    const content = await file.text()
    const cleaned = cleanExtractedText(content)
    return {
      text: cleaned,
      suggestedTitle: file.name.replace(/\.[^.]+$/, ''),
      format: 'text',
      charCount: cleaned.length,
      wordCount: cleaned ? cleaned.split(/\s+/).filter(Boolean).length : 0,
    }
  }

  throw new Error(
    `Formato de arquivo não suportado (${file.name}). Por favor envie arquivos em PDF, Word (.docx), Excel (.xlsx), PowerPoint (.pptx), HTML, JSON ou TXT.`,
  )
}

export async function extractTextFromDocument(file: File): Promise<ExtractionResult> {
  return extractDocumentText(file)
}
