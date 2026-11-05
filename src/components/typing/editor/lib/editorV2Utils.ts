// src/components/typing/editor/lib/editorV2Utils.ts
// Utilitários do Editor Avançado v2.0: contagem, histórico (undo/redo customizado via
// document.execCommand), exportação (HTML/Impressão) e extração de texto de arquivos.

export interface EditorStats {
  words: number
  chars: number
  lines: number
}

export function computeStats(text: string): EditorStats {
  const chars = text.length
  const trimmed = text.trim()
  const words = trimmed.length === 0 ? 0 : trimmed.split(/\s+/).length
  const lines = text.length === 0 ? 0 : text.split('\n').length
  return { words, chars, lines }
}

/** Extrai texto puro de um HTML de documento (para contagem e exportação TXT). */
export function htmlToText(html: string): string {
  if (typeof document === 'undefined') return html
  const el = document.createElement('div')
  el.innerHTML = html
  // <br> e blocos viram quebras de linha para preservar estrutura
  el.querySelectorAll('br').forEach((b) => b.replaceWith('\n'))
  el.querySelectorAll('div, p').forEach((p) => p.insertAdjacentText('afterend', '\n'))
  return (el.textContent || '').replace(/\n{3,}/g, '\n\n')
}

/** Envolve o corpo do documento num HTML completo pronto para exportar/imprimir. */
export function buildStandaloneHtml(title: string, bodyHtml: string, fontFamily: string): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title.replace(/[<>&]/g, '')} — Portal MudarCurso</title>
<style>
  body { font-family: '${fontFamily}', Arial, sans-serif; color: #1f2937; max-width: 820px; margin: 40px auto; padding: 0 24px; line-height: 1.65; }
  h1, h2, h3 { color: #6d28d9; }
  img { max-width: 100%; }
  table { border-collapse: collapse; }
  td, th { border: 1px solid #d1d5db; padding: 6px 10px; }
  footer { margin-top: 48px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 12px; }
</style>
</head>
<body>
${bodyHtml}
<footer>Portal MudarCurso — Editor Avançado v2.0</footer>
</body>
</html>`
}

export function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function slugifyFilename(title: string): string {
  return (
    title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/gi, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 60) || 'documento'
  )
}

/**
 * Extrai texto de arquivos .txt / .html de forma síncrona.
 * Documentos .docx/.pdf/.odt/.rtf seguem para o modal de importação completo
 * (LabDocumentImportModal, que usa o extrator server-side do Skip Cloud).
 */
export function readPlainDocument(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo.'))
    reader.onload = () => {
      const raw = String(reader.result || '')
      const isHtml =
        /\.html?$/i.test(file.name) || /<\/?(html|body|p|div|br)\b/i.test(raw.slice(0, 2000))
      resolve(isHtml ? htmlToText(raw) : raw)
    }
    reader.readAsText(file)
  })
}

export const EXEC_CMD_SUPPORTED =
  typeof document !== 'undefined' && typeof document.execCommand === 'function'

/** execCommand seguro: retorna falso quando o browser recusa o comando. */
export function exec(cmd: string, value?: string): boolean {
  if (!EXEC_CMD_SUPPORTED) return false
  try {
    return document.execCommand(cmd, false, value)
  } catch {
    return false
  }
}
