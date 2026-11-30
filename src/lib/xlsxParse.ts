/**
 * Leitor de XLSX sem dependências externas.
 * Um .xlsx é um ZIP com XMLs: usamos DecompressionStream('deflate-raw')
 * (nativo nos navegadores modernos) para descomprimir e um parser de XML
 * mínimo (regex sobre o XML de planilha) para extrair as células.
 */

interface ZipEntry {
  compressionMethod: number
  compressedSize: number
  localHeaderOffset: number
}

function findEocd(data: Uint8Array): number {
  // assinatura EOCD 0x06054b50, buscando de trás para frente
  for (let i = data.length - 22; i >= 0 && i >= data.length - 65558; i--) {
    if (data[i] === 0x50 && data[i + 1] === 0x4b && data[i + 2] === 0x05 && data[i + 3] === 0x06) {
      return i
    }
  }
  return -1
}

function readCentralDirectory(data: Uint8Array): Map<string, ZipEntry> {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  const eocd = findEocd(data)
  const entries = new Map<string, ZipEntry>()
  if (eocd === -1) return entries

  const totalEntries = view.getUint16(eocd + 10, true)
  const cdOffset = view.getUint32(eocd + 16, true)

  let ptr = cdOffset
  for (let i = 0; i < totalEntries; i++) {
    if (ptr + 46 > data.length) break
    if (view.getUint32(ptr, true) !== 0x02014b50) break // assinatura do diretório central
    const compressionMethod = view.getUint16(ptr + 10, true)
    const compressedSize = view.getUint32(ptr + 20, true)
    const nameLen = view.getUint16(ptr + 28, true)
    const extraLen = view.getUint16(ptr + 30, true)
    const commentLen = view.getUint16(ptr + 32, true)
    const localHeaderOffset = view.getUint32(ptr + 42, true)
    const name = new TextDecoder().decode(data.subarray(ptr + 46, ptr + 46 + nameLen))
    entries.set(name, { compressionMethod, compressedSize, localHeaderOffset })
    ptr += 46 + nameLen + extraLen + commentLen
  }
  return entries
}

async function inflateRaw(compressed: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  const buffer = await new Response(stream).arrayBuffer()
  return new Uint8Array(buffer)
}

async function readZipFile(data: Uint8Array, entry: ZipEntry): Promise<string | null> {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  const lho = entry.localHeaderOffset
  if (lho + 30 > data.length || view.getUint32(lho, true) !== 0x04034b50) return null
  const nameLen = view.getUint16(lho + 26, true)
  const extraLen = view.getUint16(lho + 28, true)
  const dataStart = lho + 30 + nameLen + extraLen
  const slice = data.subarray(dataStart, dataStart + entry.compressedSize_alternative)
  return null
}

function decodeText(bytes: Uint8Array): string {
  return new TextDecoder('utf-8').decode(bytes)
}

/** Extrai o texto de todas as ocorrências <tag ...>texto</tag> dentro de um bloco. */
function extractSimpleTag(xml: string, tag: string): string[] {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'g')
  const out: string[] = []
  let m: RegExpExecArray | null
  while ((m = re.exec(xml)) !== null) {
    out.push(unescapeXml(m[1]))
  }
  return out
}

function unescapeXml(value: string): string {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
}

function colLetterToIndex(letters: string): number {
  let idx = 0
  for (const ch of letters) {
    idx = idx * 26 + (ch.toUpperCase().charCodeAt(0) - 64)
  }
  return idx - 1 // A=0
}

/** Converte um número de série do Excel em string de data legível, quando aplicável. */
function serialToDateText(serial: number): string {
  const msPerDay = 86400000
  const excelEpoch = Date.UTC(1899, 11, 30)
  const d = new Date(excelEpoch + serial * msPerDay)
  if (Number.isNaN(d.getTime())) return String(serial)
  const pad = (n: number) => String(n).padStart(2, '0')
  const hasTime = serial % 1 !== 0
  const dateStr = `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`
  return hasTime ? `${dateStr} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` : dateStr
}

/**
 * Lê a primeira planilha de um arquivo XLSX e devolve uma matriz de strings
 * (linhas × colunas), pronta para o importador de usuários.
 */
export async function readXlsxFirstSheet(
  data: Uint8Array,
): Promise<{ matrix: string[][]; error?: string }> {
  try {
    const entries = readCentralDirectory(data)
    const fileNames = [...entries.keys()]
    if (fileNames.length === 0) {
      return { matrix: [], error: 'Arquivo XLSX inválido (ZIP vazio).' }
    }

    // Descomprime o que precisamos
    const readText = async (name: string): Promise<string | null> => {
      const entry = entries.get(name)
      if (!entry) return null
      const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
      const lho = entry.localHeaderOffset
      if (lho + 30 > data.length || view.getUint32(lho, true) !== 0x04034b50) return null
      const nameLen = view.getUint16(lho + 26, true)
      const extraLen = view.getUint16(lho + 28, true)
      const dataStart = lho + 30 + nameLen + extraLen
      let bytes: Uint8Array
      if (entry.compressionMethod === 0) {
        bytes = data.subarray(dataStart, dataStart + entry.compressedSize)
      } else if (entry.compressionMethod === 8) {
        bytes = await inflateRaw(data.subarray(dataStart, dataStart + entry.compressedSize))
      } else {
        return null
      }
      return decodeText(bytes)
    }

    // sharedStrings.xml
    const sharedStringsXml = await readText('xl/sharedStrings.xml')
    const sharedStrings = sharedStringsXml ? extractSimpleTag(sharedStringsXml, 't') : []

    // Primeira planilha: workbook.xml + rels
    const workbookXml = await readText('xl/workbook.xml')
    let sheetPath = ''
    if (workbookXml) {
      const sheetTags = extractSimpleTag(workbookXml, 'sheet')
      void sheetTags
      // pega o r:id da primeira <sheet> na ordem de aparição
      const firstSheetRe = /<sheet[^>]*r:id="(rId\d+)"/
      const m = firstSheetRe.exec(workbookXml)
      const relsXml = await readText('xl/_rels/workbook.xml.rels')
      if (m && relsXml) {
        const relRe = new RegExp(`<Relationship[^>]*Id="${m[1]}"[^>]*Target="([^"]+)"`)
        const rel = relRe.exec(relsXml)
        if (rel) {
          sheetPath = rel[1].replace(/^\//, '').replace(/^xl\//, '')
          sheetPath = 'xl/' + sheetPath
        }
      }
    }
    if (!sheetPath) {
      // fallback mais comum: primeira sheet é sheet1.xml
      const candidates = fileNames.filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort()
      sheetPath = candidates[0] || ''
    }
    if (!sheetPath || !entries.has(sheetPath)) {
      return { matrix: [], error: 'Planilha não encontrada dentro do XLSX.' }
    }

    const sheetXml = await readText(sheetPath)
    if (!sheetXml) {
      return { matrix: [], error: 'Planilha vazia ou corrompida.' }
    }

    // Parse das células
    const matrix: string[][] = []
    const rowRe = /<row[^>]*>([\s\S]*?)<\/row>|<row[^>]*\/>/g
    let rowMatch: RegExpExecArray | null
    while ((rowMatch = rowRe.exec(sheetXml)) !== null) {
      const rowXml = rowMatch[0]
      const cells: string[] = []
      const cellRe = /<c\b([^>]*?)\/>|<c\b([^>]*?)>([\s\S]*?)<\/c>/g
      let cellMatch: RegExpExecArray | null
      let nextCol = 0
      while ((cellMatch = cellRe.exec(rowXml)) !== null) {
        const attrs = cellMatch[1] || cellMatch[2] || ''
        const body = cellMatch[3] || ''
        const refMatch = /\br="([A-Z]+)(\d+)"/.exec(attrs)
        const colIdx = refMatch ? colLetterToIndex(refMatch[1]) : nextCol
        nextCol = colIdx + 1

        let value = ''
        const tMatch = /\bt="(s|str|inlineStr|b|n)"/.exec(attrs)
        const cellType = tMatch ? tMatch[1] : 'n'

        if (cellType === 'inlineStr') {
          value = extractSimpleTag(body, 't').join('')
        } else {
          const vMatch = /<v[^>]*>([\s\S]*?)<\/v>/.exec(body)
          const raw = vMatch ? unescapeXml(vMatch[1]) : ''
          if (cellType === 's' && raw !== '') {
            const idx = parseInt(raw, 10)
            value = Number.isNaN(idx) ? '' : (sharedStrings[idx] ?? '')
          } else if (cellType === 'b') {
            value = raw === '1' ? 'TRUE' : 'FALSE'
          } else {
            const num = Number(raw)
            if (
              raw !== '' &&
              !Number.isNaN(num) &&
              /-/.test(raw) === false &&
              raw.includes('.') &&
              num > 40000 &&
              num < 60000
            ) {
              value = serialToDateText(num)
            } else {
              value = raw
            }
          }
        }
        while (cells.length <= colIdx) cells.push('')
        cells[colIdx] = value.trim()
      }
      matrix.push(cells)
    }

    if (matrix.length === 0) {
      return { matrix: [], error: 'Nenhuma linha encontrada na planilha.' }
    }
    return { matrix }
  } catch (err) {
    console.error('Erro ao ler XLSX', err)
    return { matrix: [], error: 'Não foi possível ler o arquivo XLSX.' }
  }
}
