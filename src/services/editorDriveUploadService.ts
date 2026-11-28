import { execute, listConnectors } from '@/lib/skipConnectors'

export interface UploadEditorDocumentToDriveParams {
  title: string
  activeSpace: string
  html?: string
  excelGrid?: Record<string, any>
  codeFiles?: { html: string; css: string; js: string }
  presentationSlides?: any[]
}

export interface UploadEditorDocumentToDriveResult {
  success: boolean
  fileName?: string
  error?: string
  notConnected?: boolean
}

/**
 * Salva o documento atual do Editor Avançado diretamente no Google Drive do usuário logado.
 * Usa o conector 'googledrive' via execute('GOOGLEDRIVE_CREATE_FILE_FROM_TEXT').
 */
export async function uploadEditorDocumentToDrive({
  title,
  activeSpace,
  html,
  excelGrid,
  codeFiles,
  presentationSlides,
}: UploadEditorDocumentToDriveParams): Promise<UploadEditorDocumentToDriveResult> {
  try {
    const connectors = await listConnectors()
    const drive = connectors.find((c) => c.toolkit === 'googledrive')
    if (!drive || drive.status !== 'connected') {
      return {
        success: false,
        notConnected: true,
        error: 'Conta do Google Drive não conectada. Conecte pelo painel do Google Drive.',
      }
    }

    let content = ''
    let mimeType = 'text/plain'
    let extension = '.txt'

    if (activeSpace === 'word') {
      content = html || '<p></p>'
      mimeType = 'text/html'
      extension = '.html'
    } else if (activeSpace === 'excel') {
      // Converte a grade em formato CSV amigável para planilhas
      const rows: string[] = []
      if (excelGrid) {
        let maxR = 1
        let maxC = 1
        Object.keys(excelGrid).forEach((k) => {
          const colLetter = k.charAt(0)
          const rowNum = parseInt(k.slice(1), 10)
          const colNum = colLetter.charCodeAt(0) - 64
          if (rowNum > maxR) maxR = rowNum
          if (colNum > maxC) maxC = colNum
        })
        for (let r = 1; r <= Math.min(maxR, 60); r++) {
          const line: string[] = []
          for (let c = 1; c <= Math.min(maxC, 26); c++) {
            const key = `${String.fromCharCode(64 + c)}${r}`
            const val = excelGrid[key]?.value || ''
            line.push(`"${String(val).replace(/"/g, '""')}"`)
          }
          rows.push(line.join(';'))
        }
      }
      content = rows.join('\n')
      mimeType = 'text/csv'
      extension = '.csv'
    } else if (activeSpace === 'presentation') {
      // Slides formatados em Markdown/Texto estruturado legível
      const slides = Array.isArray(presentationSlides) ? presentationSlides : []
      content = slides
        .map((s, idx) => {
          const title = s?.title || `Slide ${idx + 1}`
          const bullets = Array.isArray(s?.bullets)
            ? s.bullets.map((b: string) => `- ${b}`).join('\n')
            : ''
          return `# ${idx + 1}. ${title}\n\n${s?.subtitle || ''}\n\n${bullets}`
        })
        .join('\n\n---\n\n')
      mimeType = 'text/markdown'
      extension = '.md'
    } else if (activeSpace === 'code') {
      content = JSON.stringify(codeFiles || { html: '', css: '', js: '' }, null, 2)
      mimeType = 'application/json'
      extension = '.json'
    } else {
      content = html || ''
      mimeType = 'text/html'
      extension = '.html'
    }

    const baseTitle = (title || 'Documento_MudarCurso').trim().replace(/[/\\?%*:|"<>]/g, '_')
    const finalName = baseTitle.toLowerCase().endsWith(extension)
      ? baseTitle
      : `${baseTitle}${extension}`

    // Resolve (ou cria) a pasta "MudarCurso" no Drive para que o arquivo
    // nunca caia na raiz: busca a pasta e, se não existir, cria na raiz.
    let folderId: string | undefined
    try {
      const found = await execute('GOOGLEDRIVE_FIND_FILE', {
        q: "name = 'MudarCurso' and mimeType = 'application/vnd.google-apps.folder' and trashed = false",
        pageSize: 1,
      })
      const files = (found?.data as any)?.files || (found?.data as any)?.folders || []
      const existing = Array.isArray(files) ? files[0] : undefined
      if (existing?.id) {
        folderId = existing.id
      } else {
        const created = await execute('GOOGLEDRIVE_CREATE_FOLDER', { name: 'MudarCurso' })
        folderId = (created?.data as any)?.id || (created?.data as any)?.folder_id
      }
    } catch {
      // Sem pasta resolvida o arquivo segue na raiz — melhor que falhar o save.
      folderId = undefined
    }

    const res = await execute('GOOGLEDRIVE_CREATE_FILE_FROM_TEXT', {
      file_name: finalName,
      text_content: content,
      mime_type: mimeType,
      ...(folderId ? { parent_id: folderId } : {}),
    })

    if (!res.successful) {
      return {
        success: false,
        error: res.error || 'Falha ao salvar no Google Drive',
      }
    }

    return {
      success: true,
      fileName: finalName,
    }
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Erro inesperado ao salvar no Google Drive',
    }
  }
}
