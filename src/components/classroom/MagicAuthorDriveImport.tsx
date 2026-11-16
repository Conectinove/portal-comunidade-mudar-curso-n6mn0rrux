// src/components/classroom/MagicAuthorDriveImport.tsx
// Importação de documentos do Google Drive para o MagicAuthor (Sala de Aula).
// Padrão validado em produção no GoogleDrivePanelModal (Typing Lab):
// ConnectorButton toolkit="googledrive" + listConnectors() + execute(...).
// Converte o documento (Google Docs via text/html, CSV, TXT, Downloads) em
// blocos didáticos e entrega via onInsertBlocks(blocks) — o mesmo pipeline do
// MagicAuthorImport. Telemetria: evento 'importacao_drive' (fire-and-forget).

import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  HardDrive,
  FileText,
  RefreshCw,
  Search,
  FileDown,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  FolderOpen,
} from 'lucide-react'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { ConnectorButton } from '@/components/skip/ConnectorButton'
import { listConnectors, execute, type ConnectorStatus } from '@/lib/skipConnectors'
import { logMagicAuthorUsage } from '@/services/magicAuthorUsage'
import type { MagicAuthorBlock } from '@/types/community'

export interface MagicAuthorDriveImportProps {
  moduleTitle?: string
  onInsertBlocks: (blocks: Omit<MagicAuthorBlock, 'id'>[]) => void
}

interface DriveFileItem {
  id?: string
  name?: string
  mimeType?: string
  modifiedTime?: string
  webViewLink?: string
}

const clean = (s: string) => (s || '').replace(/\s+/g, ' ').trim()

/** Converte HTML (Google Docs export) em blocos didáticos do MagicAuthor. */
export function htmlToMagicBlocks(html: string): Omit<MagicAuthorBlock, 'id'>[] {
  const blocks: Omit<MagicAuthorBlock, 'id'>[] = []
  const pushParagraph = (raw: string) => {
    const t = clean(raw)
    if (t) blocks.push({ type: 'paragraph', content: t })
  }

  try {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    doc.querySelectorAll('script,style,noscript,meta,link').forEach((el) => el.remove())

    const walk = (container: Element) => {
      for (const node of Array.from(container.childNodes)) {
        if (node.nodeType === Node.TEXT_NODE) {
          pushParagraph(node.textContent || '')
          continue
        }
        if (node.nodeType !== Node.ELEMENT_NODE) continue
        const el = node as HTMLElement
        const tag = el.tagName.toLowerCase()

        if (/^h[1-6]$/.test(tag)) {
          const title = clean(el.textContent || '')
          if (title) {
            // Nível de heading restrito a 1..6 (tipo MagicAuthorBlock['level'])
            blocks.push({
              type: 'heading',
              level: Math.min(6, Math.max(1, Number(tag[1]))) as 1 | 2 | 3 | 4 | 5 | 6,
              title,
            })
          }
        } else if (tag === 'ul' || tag === 'ol') {
          const items = Array.from(el.querySelectorAll('li'))
            .map((li) => clean(li.textContent || ''))
            .filter(Boolean)
          if (items.length > 0) {
            if (tag === 'ol') {
              blocks.push({ type: 'list', listType: 'ordered', listItems: items })
            } else {
              blocks.push({ type: 'list', listItems: items })
            }
          }
        } else if (tag === 'blockquote') {
          const t = clean(el.textContent || '')
          if (t) blocks.push({ type: 'quote', content: t })
        } else if (tag === 'img') {
          const src = el.getAttribute('src')
          if (src) blocks.push({ type: 'image', url: src, caption: el.getAttribute('alt') || '' })
        } else if (tag === 'table') {
          Array.from(el.querySelectorAll('tr')).forEach((tr) => {
            const cells = Array.from(tr.querySelectorAll('th,td')).map((td) =>
              clean(td.textContent || ''),
            )
            const line = cells.filter(Boolean).join(' | ')
            if (line) pushParagraph(line)
          })
        } else if (tag === 'p' || tag === 'pre') {
          if (tag === 'pre') {
            const code = (el.textContent || '').trim()
            if (code) blocks.push({ type: 'paragraph', content: code })
          } else {
            pushParagraph(el.textContent || '')
          }
        } else if (el.querySelector('p,h1,h2,h3,h4,h5,h6,ul,ol,blockquote,table,img,pre')) {
          walk(el)
        } else {
          pushParagraph(el.textContent || '')
        }
      }
    }

    walk(doc.body)
  } catch {
    // parse falhou — cai no fallback de texto abaixo
  }

  if (blocks.length === 0) {
    // Fallback: tratar como texto puro
    const lines = (html || '').replace(/<[^>]*>?/gm, '\n').split(/\r?\n/)
    let listBuffer: string[] = []
    const flushList = () => {
      if (listBuffer.length > 0) {
        blocks.push({ type: 'list', listItems: listBuffer })
        listBuffer = []
      }
    }
    for (const rawLine of lines) {
      const line = clean(rawLine)
      if (!line) {
        flushList()
        continue
      }
      const headingMatch = line.match(/^(#{1,6})\s+(.*)$/)
      const listItemMatch = line.match(/^[•\-*]|\d+[.)]\s+/)
      if (headingMatch) {
        flushList()
        const level = Math.min(Math.max(headingMatch[1].length, 1), 6) as 1 | 2 | 3 | 4 | 5 | 6
        blocks.push({ type: 'heading', level, title: headingMatch[2] })
      } else if (listItemMatch) {
        listBuffer.push(line.replace(/^[•\-*]|\d+[.)]\s+/, '').trim())
      } else {
        flushList()
        blocks.push({ type: 'paragraph', content: line })
      }
    }
    flushList()
  }

  return blocks.slice(0, 250)
}

/** Converte CSV em blocos (uma linha = um parágrafo com células separadas por " | "). */
function csvToMagicBlocks(raw: string): Omit<MagicAuthorBlock, 'id'>[] {
  const blocks: Omit<MagicAuthorBlock, 'id'>[] = []
  const lines = raw.split(/\r?\n/)
  lines.forEach((line, idx) => {
    const cells = line
      .split(line.includes(';') ? ';' : ',')
      .map((c) => c.replace(/^["']|["']$/g, '').trim())
      .filter(Boolean)
    if (cells.length === 0) return
    if (idx === 0) {
      blocks.push({ type: 'heading', level: 3, title: cells.join(' | ') })
    } else {
      blocks.push({ type: 'paragraph', content: cells.join(' | ') })
    }
  })
  return blocks.slice(0, 250)
}

export function MagicAuthorDriveImport({
  moduleTitle,
  onInsertBlocks,
}: MagicAuthorDriveImportProps) {
  const [configured, setConfigured] = useState(false)
  const [status, setStatus] = useState<ConnectorStatus | null>(null)
  const [loadingStatus, setLoadingStatus] = useState(true)

  const [files, setFiles] = useState<DriveFileItem[]>([])
  const [nextPageToken, setNextPageToken] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [loadingFiles, setLoadingFiles] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [importingFileId, setImportingFileId] = useState<string | null>(null)

  const isAuth = pb.authStore.isValid
  const isConnected = status === 'connected'

  const refreshStatus = useCallback(async () => {
    setLoadingStatus(true)
    try {
      if (isAuth) {
        const all = await listConnectors()
        const drive = all.find((c) => c.toolkit === 'googledrive')
        setStatus(drive ? drive.status : 'not_connected')
      } else {
        setConfigured(false)
        setStatus(null)
      }
    } catch (err) {
      console.warn('[MagicAuthorDrive] Erro ao obter status do conector:', err)
    } finally {
      setLoadingStatus(false)
    }
  }, [isAuth])

  const loadDriveFiles = useCallback(
    async (query: string = '', pageTokenParam?: string) => {
      if (!isConnected) return
      if (pageTokenParam) setLoadingMore(true)
      else setLoadingFiles(true)

      try {
        const args: Record<string, unknown> = { pageSize: 20 }
        if (pageTokenParam) args.pageToken = pageTokenParam
        const qParts: string[] = ['trashed = false']
        if (query.trim()) qParts.push(`name contains '${query.replace(/'/g, "\\'")}'`)
        args.q = qParts.join(' and ')

        const res = await execute('GOOGLEDRIVE_LIST_FILES', args)
        if (!res.successful) throw new Error(res.error || 'Erro ao consultar Google Drive')

        const dataObj =
          res.data && typeof res.data === 'object' ? (res.data as Record<string, unknown>) : {}
        const rawFiles = Array.isArray(dataObj.files)
          ? dataObj.files
          : Array.isArray(dataObj.items)
            ? dataObj.items
            : []

        const token = typeof dataObj.nextPageToken === 'string' ? dataObj.nextPageToken : null
        setNextPageToken(token)

        if (pageTokenParam) setFiles((prev) => [...prev, ...(rawFiles as DriveFileItem[])])
        else setFiles(rawFiles as DriveFileItem[])
      } catch (err: any) {
        console.warn('[MagicAuthorDrive] Erro ao listar arquivos:', err)
        toast.error(err?.message || 'Não foi possível carregar os arquivos do Google Drive.')
      } finally {
        setLoadingFiles(false)
        setLoadingMore(false)
      }
    },
    [isConnected],
  )

  // Aberto dentro da aba Importar: quando montado e conectado, carrega a listagem
  useEffect(() => {
    refreshStatus()
  }, [refreshStatus])

  useEffect(() => {
    if (isConnected) loadDriveFiles(searchQuery)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnected])

  const handleImportFile = async (file: DriveFileItem) => {
    if (!file.id) return
    const fileName = file.name || 'Arquivo do Drive'
    setImportingFileId(file.id)
    try {
      let res
      if (file.mimeType?.includes('vnd.google-apps.document')) {
        res = await execute('GOOGLEDRIVE_EXPORT_GOOGLE_WORKSPACE_FILE', {
          fileId: file.id,
          mimeType: 'text/html',
        })
      } else if (file.mimeType?.includes('vnd.google-apps.spreadsheet')) {
        res = await execute('GOOGLEDRIVE_EXPORT_GOOGLE_WORKSPACE_FILE', {
          fileId: file.id,
          mimeType: 'text/csv',
        })
      } else if (file.mimeType?.includes('vnd.google-apps.presentation')) {
        res = await execute('GOOGLEDRIVE_EXPORT_GOOGLE_WORKSPACE_FILE', {
          fileId: file.id,
          mimeType: 'text/plain',
        })
      } else {
        res = await execute('GOOGLEDRIVE_DOWNLOAD_FILE', { fileId: file.id })
      }

      if (!res.successful) throw new Error(res.error || 'Falha ao baixar arquivo do Drive')

      const dataObj =
        res.data && typeof res.data === 'object' ? (res.data as Record<string, unknown>) : {}
      const raw =
        (dataObj.downloaded_file_content as string) ||
        (dataObj.content as string) ||
        (dataObj.text as string) ||
        (typeof res.data === 'string' ? res.data : '')

      if (!raw || !raw.trim()) {
        toast.warning(
          `O arquivo "${fileName}" não contém texto legível para importação. Prefira documentos de texto (Google Docs), planilhas ou TXT.`,
          { duration: 6000 },
        )
        return
      }

      const isCsv =
        file.mimeType?.includes('spreadsheet') || fileName.toLowerCase().endsWith('.csv')
      const blocks = isCsv ? csvToMagicBlocks(raw) : htmlToMagicBlocks(raw)

      if (blocks.length === 0) {
        toast.warning(`Não foi possível extrair conteúdo didático de "${fileName}".`)
        return
      }

      // Telemetria fire-and-forget (nunca bloqueia a ação do usuário)
      void logMagicAuthorUsage('importacao_drive', `${fileName} · ${moduleTitle || 'Módulo'}`)

      onInsertBlocks(blocks)
      toast.success(
        `"${fileName}" importado do Google Drive como ${blocks.length} bloco(s) no editor!`,
      )
    } catch (err: any) {
      console.error('[MagicAuthorDrive] Erro ao importar:', err)
      toast.error(
        err?.message ||
          `Não foi possível ler o arquivo "${fileName}". Verifique as permissões da sua conta Google.`,
      )
    } finally {
      setImportingFileId(null)
    }
  }

  return (
    <div className="p-5 rounded-2xl border border-violet-200 dark:border-violet-900/60 bg-white dark:bg-slate-900 space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/20">
            <HardDrive className="w-4.5 h-4.5" />
          </div>
          <div>
            <h4 className="text-sm font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
              Importar do Google Drive
              {isConnected && (
                <Badge
                  variant="outline"
                  className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300"
                >
                  <CheckCircle2 className="w-3 h-3 mr-1" /> Conectado
                </Badge>
              )}
            </h4>
            <p className="text-xs text-muted-foreground">
              Liste os documentos da sua conta e converta-os em blocos didáticos no módulo atual.
            </p>
          </div>
        </div>
        <ConnectorButton toolkit="googledrive" name="Google Drive" />
      </div>

      {!isAuth ? (
        <div className="p-3 rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-900 text-amber-800 dark:text-amber-200 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>Faça login no portal para conectar sua conta do Google Drive com segurança.</span>
        </div>
      ) : !isConnected ? (
        <div className="text-center py-6 px-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-950/20">
          <HardDrive className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            {loadingStatus
              ? 'Verificando conexão...'
              : 'Clique em "Conectar Google Drive" acima para autorizar o acesso aos seus arquivos (conta própria).'}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  void loadDriveFiles(e.target.value)
                }}
                placeholder="Buscar arquivos por nome no seu Google Drive..."
                className="pl-8 h-9 text-xs"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 text-xs font-bold shrink-0"
              onClick={() => void loadDriveFiles(searchQuery)}
              disabled={loadingFiles}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingFiles ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          </div>

          {loadingFiles ? (
            <div className="py-8 text-center text-xs text-slate-400 border border-slate-100 dark:border-slate-800 rounded-xl">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-violet-500" />
              Consultando seu Google Drive...
            </div>
          ) : files.length === 0 ? (
            <div className="py-8 px-4 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
              <FolderOpen className="w-6 h-6 mx-auto mb-1 text-slate-300 dark:text-slate-600" />
              <p className="font-medium text-slate-600 dark:text-slate-300">
                Nenhum arquivo encontrado
              </p>
              <p className="text-[11px]">
                {searchQuery
                  ? 'Tente ajustar a busca por nome.'
                  : 'Não há arquivos visíveis na raiz do seu Drive.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl max-h-72 overflow-y-auto">
              {files.map((file, idx) => (
                <div
                  key={file.id || idx}
                  className="p-2.5 flex items-center justify-between hover:bg-violet-50/50 dark:hover:bg-slate-800/50 transition-colors text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                    <div className="truncate">
                      <p className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {file.name || 'Arquivo sem nome'}
                      </p>
                      {file.modifiedTime && (
                        <span className="text-[10px] text-slate-400">
                          {new Date(file.modifiedTime).toLocaleDateString('pt-BR')}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {file.webViewLink && (
                      <a
                        href={file.webViewLink}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                        title="Abrir no Google Drive"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      className="h-7 text-[11px] gap-1 px-2.5 bg-violet-600 hover:bg-violet-700 text-white"
                      onClick={() => void handleImportFile(file)}
                      disabled={importingFileId === file.id}
                    >
                      {importingFileId === file.id ? (
                        <RefreshCw className="w-3 h-3 animate-spin" />
                      ) : (
                        <FileDown className="w-3 h-3" />
                      )}
                      Importar
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {nextPageToken && (
            <div className="text-center pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs font-semibold"
                onClick={() => void loadDriveFiles(searchQuery, nextPageToken)}
                disabled={loadingMore}
              >
                {loadingMore ? 'Carregando...' : 'Carregar mais arquivos...'}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** Wrapper leve para reuso. */
export function MagicAuthorDriveImportSection(props: MagicAuthorDriveImportProps) {
  return <MagicAuthorDriveImport {...props} />
}
