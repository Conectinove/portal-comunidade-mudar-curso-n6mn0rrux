// src/components/typing/editor/GoogleDrivePanelModal.tsx
// Painel / Modal de Integração com Google Drive (Conta Própria de Cada Usuário).
// Utiliza enable_app_connectors ('googledrive') + ConnectorButton / skipConnectors.
// Permite listar arquivos do Drive com busca por nome, filtro por tipo (docx/xlsx/pptx/todos),
// ordenação, paginação/carregar mais, ícones por tipo, importação no espaço certo
// e mensagens claras em português para arquivos incompatíveis, com toasts e estados de loading/vazio.

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Search,
  UploadCloud,
  FileDown,
  RefreshCw,
  FolderOpen,
  FileText,
  FileSpreadsheet,
  Presentation,
  FileCode,
  FileQuestion,
  CheckCircle2,
  AlertCircle,
  HardDrive,
  ExternalLink,
  ArrowUpDown,
  Filter,
  Check,
} from 'lucide-react'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { ConnectorButton } from '@/components/skip/ConnectorButton'
import { listConnectors, execute, type ConnectorStatus } from '@/lib/skipConnectors'

export interface GoogleDrivePanelModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  activeSpace: string
  currentTitle: string
  currentHtml: string
  currentExcelGrid?: Record<string, any>
  currentCodeFiles?: { html: string; css: string; js: string }
  onImportWord: (html: string, title?: string) => void
  onImportExcel: (grid: Record<string, any>, title?: string) => void
  onImportPresentation?: (slides: any[], title?: string) => void
  onAttachFile?: (attachment: { name: string; url: string; type?: string; size?: number }) => void
}

export interface DriveFileItem {
  id?: string
  name?: string
  mimeType?: string
  size?: string
  modifiedTime?: string
  webViewLink?: string
}

export type DriveFileTypeFilter = 'all' | 'docx' | 'xlsx' | 'pptx'
export type DriveSortOption = 'name_asc' | 'name_desc' | 'modified_desc' | 'modified_asc'

export function GoogleDrivePanelModal({
  open,
  onOpenChange,
  activeSpace,
  currentTitle,
  currentHtml,
  currentExcelGrid,
  currentCodeFiles,
  onImportWord,
  onImportExcel,
  onImportPresentation,
  onAttachFile,
}: GoogleDrivePanelModalProps) {
  const [configured, setConfigured] = useState(false)
  const [status, setStatus] = useState<ConnectorStatus | null>(null)
  const [loadingStatus, setLoadingStatus] = useState(true)

  const [files, setFiles] = useState<DriveFileItem[]>([])
  const [nextPageToken, setNextPageToken] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<DriveFileTypeFilter>('all')
  const [sortOption, setSortOption] = useState<DriveSortOption>('modified_desc')

  const [loadingFiles, setLoadingFiles] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [importingFileId, setImportingFileId] = useState<string | null>(null)
  const [exportFileName, setExportFileName] = useState(currentTitle || 'Documento Typing Lab')

  const isAuth = pb.authStore.isValid

  const refreshStatus = useCallback(async () => {
    setLoadingStatus(true)
    try {
      if (isAuth) {
        const all = await listConnectors()
        const drive = all.find((c) => c.toolkit === 'googledrive')
        setConfigured(!!drive)
        setStatus(drive ? drive.status : 'not_connected')
      } else {
        setConfigured(false)
        setStatus(null)
      }
    } catch (err) {
      console.warn('[GoogleDrive] Erro ao obter status:', err)
    } finally {
      setLoadingStatus(false)
    }
  }, [isAuth])

  useEffect(() => {
    if (open) {
      setExportFileName(currentTitle || 'Documento Typing Lab')
      refreshStatus()
    }
  }, [open, currentTitle, refreshStatus])

  const isConnected = status === 'connected'

  // Busca de arquivos no Google Drive
  const loadDriveFiles = useCallback(
    async (query: string = '', pageTokenParam?: string) => {
      if (!isConnected) return
      const isPaginating = Boolean(pageTokenParam)
      if (isPaginating) {
        setLoadingMore(true)
      } else {
        setLoadingFiles(true)
      }

      try {
        const args: Record<string, unknown> = {
          pageSize: 20,
        }

        if (pageTokenParam) {
          args.pageToken = pageTokenParam
        }

        // Monta query base
        const qParts: string[] = ['trashed = false']
        if (query.trim()) {
          qParts.push(`name contains '${query.replace(/'/g, "\\'")}'`)
        }

        args.q = qParts.join(' and ')

        const res = await execute('GOOGLEDRIVE_LIST_FILES', args)
        if (!res.successful) {
          throw new Error(res.error || 'Erro ao consultar Google Drive')
        }

        const dataObj =
          res.data && typeof res.data === 'object' ? (res.data as Record<string, unknown>) : {}
        const rawFiles = Array.isArray(dataObj.files)
          ? dataObj.files
          : Array.isArray(dataObj.items)
            ? dataObj.items
            : Array.isArray(dataObj.result)
              ? dataObj.result
              : []

        const token =
          typeof dataObj.nextPageToken === 'string'
            ? dataObj.nextPageToken
            : typeof dataObj.next_page_token === 'string'
              ? dataObj.next_page_token
              : null

        setNextPageToken(token)

        if (isPaginating) {
          setFiles((prev) => [...prev, ...(rawFiles as DriveFileItem[])])
        } else {
          setFiles(rawFiles as DriveFileItem[])
        }
      } catch (err: any) {
        console.warn('[GoogleDrive] Erro ao listar arquivos:', err)
        toast.error(err?.message || 'Não foi possível carregar os arquivos do Google Drive.')
      } finally {
        setLoadingFiles(false)
        setLoadingMore(false)
      }
    },
    [isConnected],
  )

  useEffect(() => {
    if (open && isConnected) {
      loadDriveFiles(searchQuery)
    }
  }, [open, isConnected])

  // Identificação do tipo de arquivo
  const getFileType = (file: DriveFileItem): 'docx' | 'xlsx' | 'pptx' | 'code' | 'other' => {
    const name = (file.name || '').toLowerCase()
    const mime = (file.mimeType || '').toLowerCase()

    if (
      name.endsWith('.docx') ||
      name.endsWith('.doc') ||
      mime.includes('wordprocessingml') ||
      mime.includes('application/msword') ||
      mime.includes('vnd.google-apps.document')
    ) {
      return 'docx'
    }
    if (
      name.endsWith('.xlsx') ||
      name.endsWith('.xls') ||
      name.endsWith('.csv') ||
      mime.includes('spreadsheet') ||
      mime.includes('excel') ||
      mime.includes('vnd.google-apps.spreadsheet')
    ) {
      return 'xlsx'
    }
    if (
      name.endsWith('.pptx') ||
      name.endsWith('.ppt') ||
      mime.includes('presentation') ||
      mime.includes('powerpoint') ||
      mime.includes('vnd.google-apps.presentation')
    ) {
      return 'pptx'
    }
    if (
      name.endsWith('.json') ||
      name.endsWith('.js') ||
      name.endsWith('.ts') ||
      name.endsWith('.html') ||
      name.endsWith('.css')
    ) {
      return 'code'
    }
    return 'other'
  }

  // Filtragem e ordenação local da listagem
  const filteredAndSortedFiles = useMemo(() => {
    let result = [...files]

    // Filtro por tipo
    if (typeFilter !== 'all') {
      result = result.filter((f) => getFileType(f) === typeFilter)
    }

    // Ordenação
    result.sort((a, b) => {
      const nameA = (a.name || '').toLowerCase()
      const nameB = (b.name || '').toLowerCase()
      const dateA = a.modifiedTime ? new Date(a.modifiedTime).getTime() : 0
      const dateB = b.modifiedTime ? new Date(b.modifiedTime).getTime() : 0

      switch (sortOption) {
        case 'name_asc':
          return nameA.localeCompare(nameB)
        case 'name_desc':
          return nameB.localeCompare(nameA)
        case 'modified_desc':
          return dateB - dateA
        case 'modified_asc':
          return dateA - dateB
        default:
          return 0
      }
    })

    return result
  }, [files, typeFilter, sortOption])

  // Exporta / Salva o documento atual no Google Drive do usuário
  const handleExportToDrive = async () => {
    if (!isConnected) {
      toast.error('Conecte sua conta do Google Drive primeiro.')
      return
    }

    setExporting(true)
    try {
      let content = ''
      let mimeType = 'text/plain'
      let extension = '.txt'

      if (activeSpace === 'word') {
        content = currentHtml || ''
        mimeType = 'text/html'
        extension = '.html'
      } else if (activeSpace === 'excel') {
        // Converte grade Excel para CSV
        const rows: string[] = []
        if (currentExcelGrid) {
          let maxR = 1
          let maxC = 1
          Object.keys(currentExcelGrid).forEach((k) => {
            const colLetter = k.charAt(0)
            const rowNum = parseInt(k.slice(1), 10)
            const colNum = colLetter.charCodeAt(0) - 64
            if (rowNum > maxR) maxR = rowNum
            if (colNum > maxC) maxC = colNum
          })
          for (let r = 1; r <= Math.min(maxR, 40); r++) {
            const line: string[] = []
            for (let c = 1; c <= Math.min(maxC, 20); c++) {
              const key = `${String.fromCharCode(64 + c)}${r}`
              const val = currentExcelGrid[key]?.value || ''
              line.push(`"${String(val).replace(/"/g, '""')}"`)
            }
            rows.push(line.join(';'))
          }
        }
        content = rows.join('\n')
        mimeType = 'text/csv'
        extension = '.csv'
      } else if (activeSpace === 'code') {
        content = JSON.stringify(currentCodeFiles || {}, null, 2)
        mimeType = 'application/json'
        extension = '.json'
      } else {
        content = currentHtml || ''
        mimeType = 'text/html'
        extension = '.html'
      }

      const finalName = exportFileName.trim().endsWith(extension)
        ? exportFileName.trim()
        : `${exportFileName.trim()}${extension}`

      const res = await execute('GOOGLEDRIVE_CREATE_FILE_FROM_TEXT', {
        file_name: finalName,
        text_content: content,
        mime_type: mimeType,
      })

      if (!res.successful) {
        throw new Error(res.error || 'Falha ao salvar no Google Drive')
      }

      toast.success(`Arquivo "${finalName}" salvo com sucesso no seu Google Drive!`)
      loadDriveFiles(searchQuery)
    } catch (err: any) {
      console.error('[GoogleDrive] Erro ao exportar:', err)
      toast.error(err?.message || 'Falha ao salvar documento no Google Drive.')
    } finally {
      setExporting(false)
    }
  }

  // Importa conteúdo de um arquivo do Drive para o editor
  const handleImportFile = async (file: DriveFileItem) => {
    if (!file.id) return
    const fileType = getFileType(file)

    // Validação de compatibilidade com mensagem clara em português
    const fileName = file.name || 'Arquivo selecionado'
    const isBinaryPptx =
      fileType === 'pptx' && !file.mimeType?.includes('vnd.google-apps.presentation')
    const isBinaryDocx = fileType === 'docx' && !file.mimeType?.includes('vnd.google-apps.document')
    const isBinaryXlsx =
      fileType === 'xlsx' &&
      !file.mimeType?.includes('vnd.google-apps.spreadsheet') &&
      !fileName.toLowerCase().endsWith('.csv')

    // Se for arquivo de imagem/áudio/vídeo/executável não suportado
    const unsupportedMimes = [
      'image/',
      'video/',
      'audio/',
      'application/pdf',
      'application/zip',
      'application/x-',
    ]
    if (unsupportedMimes.some((m) => file.mimeType?.startsWith(m))) {
      toast.error(
        `O formato do arquivo "${fileName}" não é suportado para edição textual no Typing Lab. Escolha um documento de texto (Word/Google Docs), planilha (Excel/CSV) ou apresentação (PowerPoint/Slides).`,
        { duration: 6000 },
      )
      return
    }

    setImportingFileId(file.id)
    try {
      // Para Google Docs/Sheets/Slides, utiliza exportação para formato de texto/HTML/CSV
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
        res = await execute('GOOGLEDRIVE_DOWNLOAD_FILE', {
          fileId: file.id,
        })
      }

      if (!res.successful) {
        throw new Error(res.error || 'Falha ao baixar arquivo do Drive')
      }

      const dataObj =
        res.data && typeof res.data === 'object' ? (res.data as Record<string, unknown>) : {}
      const raw =
        (dataObj.downloaded_file_content as string) ||
        (dataObj.content as string) ||
        (dataObj.text as string) ||
        (typeof res.data === 'string' ? res.data : '')

      if (!raw && (isBinaryPptx || isBinaryDocx || isBinaryXlsx)) {
        toast.warning(
          `O arquivo "${fileName}" é um binário Office proprietário e não contém texto simples direto. Para abri-lo, converta-o para Google Docs/Planilhas/Apresentações no seu Drive ou salve como CSV/HTML/TXT antes de importar.`,
          { duration: 7000 },
        )
        return
      }

      if (!raw) {
        toast.info(
          `Arquivo "${fileName}" importado, porém sem conteúdo textual legível encontrado.`,
        )
        return
      }

      // Roteamento para o espaço certo
      if (fileType === 'xlsx') {
        const lines = raw.split(/\r?\n/)
        const grid: Record<string, any> = {}
        lines.forEach((line: string, rIdx: number) => {
          if (rIdx >= 35) return
          const cells = line.split(line.includes(';') ? ';' : ',')
          cells.forEach((val: string, cIdx: number) => {
            if (cIdx >= 15) return
            const colLetter = String.fromCharCode(65 + cIdx)
            const cleanVal = val.replace(/^["']|["']$/g, '').trim()
            if (cleanVal) {
              grid[`${colLetter}${rIdx + 1}`] = {
                value: cleanVal,
                bold: rIdx === 0,
                bg: rIdx === 0 ? '#e2e8f0' : undefined,
              }
            }
          })
        })
        onImportExcel(grid, fileName)
        toast.success(`Planilha "${fileName}" importada com sucesso no espaço Excel! 📊`)
      } else if (fileType === 'pptx') {
        // Gera slides simples com o texto extraído
        const paragraphs = raw.split(/\n\n+/).filter((p) => p.trim())
        const slides = paragraphs.slice(0, 10).map((p, idx) => ({
          id: `imported-slide-${idx + 1}`,
          title: `Slide ${idx + 1}`,
          content: p.trim(),
          notes: `Importado de ${fileName}`,
        }))

        if (onImportPresentation && slides.length > 0) {
          onImportPresentation(slides, fileName)
          toast.success(
            `Apresentação "${fileName}" importada com sucesso no espaço Apresentações! 📽️`,
          )
        } else {
          // Fallback para espaço Word
          const safeHtml =
            `<h2>${fileName}</h2>` +
            slides.map((s) => `<p><strong>${s.title}:</strong> ${s.content}</p>`).join('')
          onImportWord(safeHtml, fileName)
          toast.success(`Slides de "${fileName}" importados no espaço Word! 📄`)
        }
      } else {
        // Importa para o espaço Word
        const safeHtml =
          raw.includes('<p>') || raw.includes('<div>') || raw.includes('<h')
            ? raw
            : raw
                .split(/\n\n+/)
                .map((p: string) => `<p>${p.replace(/\n/g, '<br/>')}</p>`)
                .join('')

        onImportWord(safeHtml, fileName)
        toast.success(`Documento "${fileName}" importado com sucesso no espaço Word! 📄`)
      }

      onOpenChange(false)
    } catch (err: any) {
      console.error('[GoogleDrive] Erro ao importar:', err)
      toast.error(
        err?.message ||
          `Não foi possível ler o arquivo "${fileName}". Verifique as permissões de acesso da sua conta Google.`,
      )
    } finally {
      setImportingFileId(null)
    }
  }

  // Renderiza ícone com base no tipo
  const renderFileIcon = (file: DriveFileItem) => {
    const type = getFileType(file)
    switch (type) {
      case 'xlsx':
        return <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
      case 'pptx':
        return <Presentation className="w-4 h-4 text-amber-600 shrink-0" />
      case 'code':
        return <FileCode className="w-4 h-4 text-indigo-600 shrink-0" />
      case 'docx':
        return <FileText className="w-4 h-4 text-blue-600 shrink-0" />
      default:
        return <FileQuestion className="w-4 h-4 text-slate-400 shrink-0" />
    }
  }

  // Badge do tipo
  const renderFileTypeBadge = (file: DriveFileItem) => {
    const type = getFileType(file)
    switch (type) {
      case 'xlsx':
        return (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 font-semibold border border-emerald-200 dark:border-emerald-800">
            Excel / CSV
          </span>
        )
      case 'pptx':
        return (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 font-semibold border border-amber-200 dark:border-amber-800">
            PowerPoint
          </span>
        )
      case 'docx':
        return (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 font-semibold border border-blue-200 dark:border-blue-800">
            Word / Doc
          </span>
        )
      case 'code':
        return (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 font-semibold border border-indigo-200 dark:border-indigo-800">
            Código
          </span>
        )
      default:
        return (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 font-normal">
            Outro
          </span>
        )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[88vh] flex flex-col p-0 gap-0 overflow-hidden bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <DialogHeader className="p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold text-lg border border-amber-500/20">
                <HardDrive className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  Google Drive Pessoal
                  {isConnected && (
                    <Badge
                      variant="outline"
                      className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300"
                    >
                      <CheckCircle2 className="w-3 h-3 mr-1" /> Conectado
                    </Badge>
                  )}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
                  Conecte sua conta do Google Drive para gerenciar, importar para o espaço correto e
                  salvar seus documentos na nuvem.
                </DialogDescription>
              </div>
            </div>
            {/* Botão de conexão injetado */}
            <div>
              <ConnectorButton toolkit="googledrive" name="Google Drive" />
            </div>
          </div>
        </DialogHeader>

        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {/* Alerta de Autenticação */}
          {!isAuth ? (
            <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-900 text-amber-800 dark:text-amber-200 text-xs flex items-start gap-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <strong className="block text-sm font-semibold mb-0.5">Faça login no portal</strong>
                Para conectar sua conta do Google Drive com segurança, você precisa estar
                autenticado no sistema.
              </div>
            </div>
          ) : !isConnected ? (
            <div className="text-center py-8 px-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-950/20">
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center mb-3">
                <HardDrive className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">
                Sua conta do Google Drive não está conectada
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">
                Clique no botão <strong>"Conectar Google Drive"</strong> acima para autorizar o
                acesso aos seus arquivos em modo de conta própria.
              </p>
            </div>
          ) : (
            <>
              {/* Seção 1: Salvar / Exportar documento atual */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/30 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <UploadCloud className="w-4 h-4 text-violet-600" />
                    Salvar documento atual no Drive
                  </span>
                  <Badge variant="secondary" className="text-[11px] font-normal uppercase">
                    Espaço ativo: {activeSpace}
                  </Badge>
                </div>
                <div className="flex gap-2">
                  <Input
                    value={exportFileName}
                    onChange={(e) => setExportFileName(e.target.value)}
                    placeholder="Nome do arquivo..."
                    className="h-9 text-xs"
                  />
                  <Button
                    size="sm"
                    className="h-9 bg-violet-600 hover:bg-violet-700 text-white shrink-0 text-xs gap-1.5"
                    onClick={handleExportToDrive}
                    disabled={exporting}
                  >
                    {exporting ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <UploadCloud className="w-3.5 h-3.5" />
                    )}
                    {exporting ? 'Salvando...' : 'Salvar no Drive'}
                  </Button>
                </div>
              </div>

              {/* Seção 2: Listar e Importar arquivos do Drive */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <FolderOpen className="w-4 h-4 text-amber-500" />
                    Meus Arquivos no Google Drive
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    onClick={() => loadDriveFiles(searchQuery)}
                    disabled={loadingFiles}
                  >
                    <RefreshCw className={`w-3 h-3 mr-1 ${loadingFiles ? 'animate-spin' : ''}`} />
                    Atualizar
                  </Button>
                </div>

                {/* Filtros e Busca */}
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value)
                        loadDriveFiles(e.target.value)
                      }}
                      placeholder="Buscar arquivos por nome no seu Google Drive..."
                      className="pl-8 h-8 text-xs"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {/* Filtro por tipo: Todos, docx, xlsx, pptx */}
                    <div className="flex items-center gap-1 text-[11px]">
                      <Filter className="w-3 h-3 text-slate-400 mr-1" />
                      <span className="text-slate-500 mr-1">Tipo:</span>
                      {(
                        [
                          { id: 'all', label: 'Todos' },
                          { id: 'docx', label: 'Word (docx)' },
                          { id: 'xlsx', label: 'Excel (xlsx)' },
                          { id: 'pptx', label: 'PowerPoint (pptx)' },
                        ] as const
                      ).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setTypeFilter(item.id)}
                          className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                            typeFilter === item.id
                              ? 'bg-violet-600 text-white shadow-xs'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>

                    {/* Ordenação */}
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                      <select
                        value={sortOption}
                        onChange={(e) => setSortOption(e.target.value as DriveSortOption)}
                        className="h-6 px-1.5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-[11px] focus:outline-hidden"
                      >
                        <option value="modified_desc">Mais recentes</option>
                        <option value="modified_asc">Mais antigos</option>
                        <option value="name_asc">Nome (A-Z)</option>
                        <option value="name_desc">Nome (Z-A)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {loadingFiles ? (
                  <div className="py-10 text-center text-xs text-slate-400 border border-slate-100 dark:border-slate-800 rounded-lg">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-violet-500" />
                    Consultando seu Google Drive...
                  </div>
                ) : filteredAndSortedFiles.length === 0 ? (
                  <div className="py-10 px-4 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg space-y-1">
                    <FolderOpen className="w-6 h-6 mx-auto mb-1 text-slate-300 dark:text-slate-600" />
                    <p className="font-medium text-slate-600 dark:text-slate-300">
                      Nenhum arquivo encontrado
                    </p>
                    <p className="text-[11px]">
                      {searchQuery || typeFilter !== 'all'
                        ? 'Tente ajustar os filtros ou a busca por nome.'
                        : 'Não há arquivos correspondentes na raiz do seu Drive.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg max-h-64 overflow-y-auto">
                      {filteredAndSortedFiles.map((file, idx) => (
                        <div
                          key={file.id || idx}
                          className="p-2.5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 pr-2">
                            {renderFileIcon(file)}
                            <div className="truncate">
                              <p className="font-medium text-slate-800 dark:text-slate-200 truncate">
                                {file.name || 'Arquivo sem nome'}
                              </p>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                {renderFileTypeBadge(file)}
                                {file.modifiedTime && (
                                  <span className="text-[10px] text-slate-400">
                                    {new Date(file.modifiedTime).toLocaleDateString('pt-BR')}
                                  </span>
                                )}
                              </div>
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
                            {onAttachFile && (
                              <Button
                                size="sm"
                                variant="default"
                                className="h-7 text-[11px] gap-1 px-2.5 bg-violet-600 hover:bg-violet-700 text-white"
                                onClick={() => {
                                  const name = file.name || 'Arquivo do Drive'
                                  const url =
                                    file.webViewLink ||
                                    (file.id
                                      ? `https://drive.google.com/file/d/${file.id}/view`
                                      : '#')
                                  const type = file.mimeType || 'application/octet-stream'
                                  const sizeNum = file.size ? Number(file.size) : undefined
                                  onAttachFile({
                                    name,
                                    url,
                                    type,
                                    size: Number.isFinite(sizeNum) ? sizeNum : undefined,
                                  })
                                  onOpenChange(false)
                                }}
                              >
                                Anexar
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="secondary"
                              className="h-7 text-[11px] gap-1 px-2.5"
                              onClick={() => handleImportFile(file)}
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

                    {/* Paginação / Carregar Mais */}
                    {nextPageToken && (
                      <div className="text-center pt-1">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs font-semibold text-slate-600 dark:text-slate-300"
                          onClick={() => loadDriveFiles(searchQuery, nextPageToken)}
                          disabled={loadingMore}
                        >
                          {loadingMore ? (
                            <>
                              <RefreshCw className="w-3 h-3 mr-1.5 animate-spin" />
                              Carregando mais...
                            </>
                          ) : (
                            'Carregar mais arquivos...'
                          )}
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
