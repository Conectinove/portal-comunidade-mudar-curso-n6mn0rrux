import React, { useState, useEffect } from 'react'
import {
  FolderOpen,
  FileText,
  Mail,
  Table,
  Plus,
  CheckCircle2,
  RefreshCw,
  Search,
  ExternalLink,
  Loader2,
  X,
  FileCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ConnectorButton } from '@/components/skip/ConnectorButton'
import { listConnectors, execute, type ConnectorState } from '@/lib/skipConnectors'
import { toast } from 'sonner'
import type { MagicAuthorContextAttachment } from '@/types/magicAuthorBrain'

export interface MagicAuthorConnectorsBarProps {
  onAttachContext: (attachment: MagicAuthorContextAttachment) => void
  attachedContexts?: MagicAuthorContextAttachment[]
  onRemoveContext?: (id: string) => void
  compact?: boolean
}

interface RemoteFileItem {
  id: string
  name: string
  mimeType?: string
  source: 'googledrive' | 'googledocs' | 'gmail' | 'googlesheets'
  snippet?: string
}

export function MagicAuthorConnectorsBar({
  onAttachContext,
  attachedContexts = [],
  onRemoveContext,
  compact = false,
}: MagicAuthorConnectorsBarProps) {
  const [connectors, setConnectors] = useState<ConnectorState[]>([])
  const [loadingConnectors, setLoadingConnectors] = useState(true)
  const [activeModal, setActiveModal] = useState<'drive' | 'docs' | 'gmail' | 'sheets' | null>(null)

  const [remoteFiles, setRemoteFiles] = useState<RemoteFileItem[]>([])
  const [loadingFiles, setLoadingFiles] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [syncToastVisible, setSyncToastVisible] = useState(false)

  const loadStatus = async () => {
    try {
      const list = await listConnectors()
      setConnectors(list)
    } catch {
      // Falha silenciosa no estado inicial
    } finally {
      setLoadingConnectors(false)
    }
  }

  useEffect(() => {
    void loadStatus()
  }, [])

  const getStatus = (toolkit: string) => {
    return connectors.find((c) => c.toolkit === toolkit)?.status || 'not_connected'
  }

  const isConnected = (toolkit: string) => getStatus(toolkit) === 'connected'

  // Buscar arquivos no Google Drive
  const handleOpenDrive = async () => {
    setActiveModal('drive')
    setSearchQuery('')
    if (!isConnected('googledrive')) return
    setLoadingFiles(true)
    try {
      const res = await execute('GOOGLEDRIVE_LIST_FILES', {
        pageSize: 15,
        fields: 'files(id, name, mimeType, modifiedTime)',
      })
      if (res.successful && res.data && typeof res.data === 'object') {
        const rawFiles = (res.data as any).files || (res.data as any).data?.files || []
        const mapped: RemoteFileItem[] = rawFiles.map((f: any) => ({
          id: f.id,
          name: f.name || 'Arquivo sem título',
          mimeType: f.mimeType,
          source: 'googledrive',
        }))
        setRemoteFiles(mapped)
      } else {
        setRemoteFiles([])
      }
    } catch (err: any) {
      toast.error('Erro ao listar arquivos do Google Drive: ' + (err.message || 'desconhecido'))
      setRemoteFiles([])
    } finally {
      setLoadingFiles(false)
    }
  }

  // Buscar documentos no Google Docs
  const handleOpenDocs = async () => {
    setActiveModal('docs')
    setSearchQuery('')
    if (!isConnected('googledocs') && !isConnected('googledrive')) return
    setLoadingFiles(true)
    try {
      // Busca arquivos do tipo google document no Drive
      const res = await execute('GOOGLEDRIVE_LIST_FILES', {
        pageSize: 15,
        q: "mimeType = 'application/vnd.google-apps.document' or mimeType = 'text/plain'",
      })
      if (res.successful && res.data && typeof res.data === 'object') {
        const raw = (res.data as any).files || []
        setRemoteFiles(
          raw.map((f: any) => ({
            id: f.id,
            name: f.name,
            mimeType: f.mimeType,
            source: 'googledocs',
          })),
        )
      } else {
        setRemoteFiles([])
      }
    } catch {
      setRemoteFiles([])
    } finally {
      setLoadingFiles(false)
    }
  }

  // Buscar e-mails no Gmail
  const handleOpenGmail = async () => {
    setActiveModal('gmail')
    setSearchQuery('')
    if (!isConnected('gmail')) return
    setLoadingFiles(true)
    try {
      const res = await execute('GMAIL_FETCH_EMAILS', {
        max_results: 10,
        query: searchQuery || 'aula OR curso OR feedback',
      })
      if (res.successful && res.data && typeof res.data === 'object') {
        const raw = (res.data as any).messages || (res.data as any).emails || []
        setRemoteFiles(
          raw.map((m: any, idx: number) => ({
            id: m.id || `mail-${idx}`,
            name: m.subject || m.snippet || `E-mail ${idx + 1}`,
            snippet: m.snippet,
            source: 'gmail',
          })),
        )
      } else {
        setRemoteFiles([])
      }
    } catch {
      setRemoteFiles([])
    } finally {
      setLoadingFiles(false)
    }
  }

  // Selecionar arquivo para anexar como contexto da aula
  const handleSelectRemoteFile = (file: RemoteFileItem) => {
    onAttachContext({
      id: `remote-${file.source}-${file.id}`,
      title: file.name,
      type:
        file.source === 'googledrive'
          ? 'gdrive'
          : file.source === 'googledocs'
            ? 'gdoc'
            : file.source === 'gmail'
              ? 'gmail'
              : 'gsheet',
      sizeOrSource:
        file.source === 'googledrive'
          ? 'Google Drive'
          : file.source === 'googledocs'
            ? 'Google Docs'
            : file.source === 'gmail'
              ? 'Gmail'
              : 'Google Sheets',
      contentSnippet: file.snippet || `Conteúdo referenciado de ${file.name}`,
    })
    toast.success(`"${file.name}" anexado ao contexto pedagógico da aula!`)
    setActiveModal(null)
  }

  return (
    <div className="space-y-2">
      {/* Barra de Conectores estilo Genspark */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-700 dark:text-slate-300">
            Conectores de Contexto
          </span>
          <span className="text-[10px] text-muted-foreground hidden md:inline">
            (Puxe materiais de apoio da sua conta para alimentar a IA)
          </span>
        </div>

        {/* Ícones com badges de status */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Gmail */}
          <button
            type="button"
            onClick={handleOpenGmail}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all ${
              isConnected('gmail')
                ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-violet-300'
            }`}
            title="Conector Gmail"
          >
            <Mail className="w-3.5 h-3.5 text-red-500" />
            <span>Gmail</span>
            {isConnected('gmail') && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
          </button>

          {/* Google Drive */}
          <button
            type="button"
            onClick={handleOpenDrive}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all ${
              isConnected('googledrive')
                ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-violet-300'
            }`}
            title="Conector Google Drive"
          >
            <FolderOpen className="w-3.5 h-3.5 text-amber-500" />
            <span>Drive</span>
            {isConnected('googledrive') && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
          </button>

          {/* Google Docs */}
          <button
            type="button"
            onClick={handleOpenDocs}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all ${
              isConnected('googledocs')
                ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-violet-300'
            }`}
            title="Conector Google Docs"
          >
            <FileText className="w-3.5 h-3.5 text-blue-500" />
            <span>Docs</span>
            {isConnected('googledocs') && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
          </button>

          {/* Google Sheets */}
          <button
            type="button"
            onClick={() => {
              setActiveModal('sheets')
              setRemoteFiles([])
            }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all ${
              isConnected('googlesheets')
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-violet-300'
            }`}
            title="Conector Google Sheets"
          >
            <Table className="w-3.5 h-3.5 text-emerald-500" />
            <span>Planilhas</span>
            {isConnected('googlesheets') && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
          </button>
        </div>
      </div>

      {/* Chips de contextos anexados atualmente */}
      {attachedContexts.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap pt-1">
          <span className="text-[11px] font-semibold text-muted-foreground mr-1">
            Contexto Ativo:
          </span>
          {attachedContexts.map((ctx) => (
            <div
              key={ctx.id}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-100 dark:bg-violet-950/60 border border-violet-200 dark:border-violet-800 text-xs font-bold text-violet-800 dark:text-violet-200 shadow-2xs"
            >
              <FileCheck className="w-3 h-3 text-violet-600" />
              <span className="truncate max-w-[160px]">{ctx.title}</span>
              {ctx.sizeOrSource && (
                <span className="text-[10px] text-violet-500 font-normal">
                  ({ctx.sizeOrSource})
                </span>
              )}
              {onRemoveContext && (
                <button
                  type="button"
                  onClick={() => onRemoveContext(ctx.id)}
                  className="hover:text-red-500 transition-colors p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal / Dialog para conectar ou listar arquivos */}
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl p-5 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <span className="text-xl">
                  {activeModal === 'drive'
                    ? '📁'
                    : activeModal === 'docs'
                      ? '📄'
                      : activeModal === 'gmail'
                        ? '✉️'
                        : '📊'}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    {activeModal === 'drive'
                      ? 'Arquivos do Google Drive'
                      : activeModal === 'docs'
                        ? 'Documentos do Google Docs'
                        : activeModal === 'gmail'
                          ? 'E-mails e Rascunhos do Gmail'
                          : 'Planilhas Google Sheets'}
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    {isConnected(
                      activeModal === 'drive'
                        ? 'googledrive'
                        : activeModal === 'docs'
                          ? 'googledocs'
                          : activeModal === 'gmail'
                            ? 'gmail'
                            : 'googlesheets',
                    )
                      ? 'Selecione um item para anexar como contexto pedagógico à aula'
                      : 'Conecte sua conta pessoal para importar materiais diretamente'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Se não conectado, exibe botão oficial do ConnectorButton */}
            {!isConnected(
              activeModal === 'drive'
                ? 'googledrive'
                : activeModal === 'docs'
                  ? 'googledocs'
                  : activeModal === 'gmail'
                    ? 'gmail'
                    : 'googlesheets',
            ) ? (
              <div className="py-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-violet-100 dark:bg-violet-900/40 text-violet-600 flex items-center justify-center mx-auto text-xl">
                  🔗
                </div>
                <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                  Sua conta de{' '}
                  {activeModal === 'drive'
                    ? 'Google Drive'
                    : activeModal === 'docs'
                      ? 'Google Docs'
                      : activeModal === 'gmail'
                        ? 'Gmail'
                        : 'Google Sheets'}{' '}
                  ainda não está vinculada ao seu usuário.
                </p>
                <div className="pt-2 flex justify-center">
                  <ConnectorButton
                    toolkit={
                      activeModal === 'drive'
                        ? 'googledrive'
                        : activeModal === 'docs'
                          ? 'googledocs'
                          : activeModal === 'gmail'
                            ? 'gmail'
                            : 'googlesheets'
                    }
                    name={
                      activeModal === 'drive'
                        ? 'Google Drive'
                        : activeModal === 'docs'
                          ? 'Google Docs'
                          : activeModal === 'gmail'
                            ? 'Gmail'
                            : 'Google Sheets'
                    }
                  />
                </div>
              </div>
            ) : (
              /* Conectado: lista de arquivos com busca */
              <div className="space-y-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Filtrar arquivos ou buscar..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8 text-xs h-8"
                  />
                </div>

                <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                  {loadingFiles ? (
                    <div className="py-8 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="w-4 h-4 animate-spin text-violet-600" />
                      <span>Buscando materiais na sua conta...</span>
                    </div>
                  ) : remoteFiles.length === 0 ? (
                    <div className="p-6 text-center text-xs text-muted-foreground space-y-2 border border-dashed rounded-xl">
                      <p>Nenhum material encontrado no filtro atual.</p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (activeModal === 'drive') void handleOpenDrive()
                          else if (activeModal === 'docs') void handleOpenDocs()
                          else if (activeModal === 'gmail') void handleOpenGmail()
                        }}
                        className="text-xs h-7"
                      >
                        <RefreshCw className="w-3 h-3 mr-1" /> Atualizar
                      </Button>
                    </div>
                  ) : (
                    remoteFiles
                      .filter(
                        (f) =>
                          !searchQuery || f.name.toLowerCase().includes(searchQuery.toLowerCase()),
                      )
                      .map((f) => (
                        <div
                          key={f.id}
                          className="p-2.5 rounded-xl border border-border/80 hover:border-violet-400 hover:bg-violet-50/50 dark:hover:bg-violet-950/20 transition-all flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-foreground truncate">{f.name}</p>
                            {f.snippet && (
                              <p className="text-[10px] text-muted-foreground line-clamp-1">
                                {f.snippet}
                              </p>
                            )}
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleSelectRemoteFile(f)}
                            className="h-7 px-2.5 text-[11px] font-bold bg-violet-600 hover:bg-violet-700 text-white rounded-lg"
                          >
                            Anexar
                          </Button>
                        </div>
                      ))
                  )}
                </div>

                <div className="pt-2 flex justify-between items-center border-t border-border text-[11px]">
                  <span className="text-muted-foreground">Conectado com conta pessoal</span>
                  <ConnectorButton
                    toolkit={
                      activeModal === 'drive'
                        ? 'googledrive'
                        : activeModal === 'docs'
                          ? 'googledocs'
                          : activeModal === 'gmail'
                            ? 'gmail'
                            : 'googlesheets'
                    }
                    name={
                      activeModal === 'drive'
                        ? 'Google Drive'
                        : activeModal === 'docs'
                          ? 'Google Docs'
                          : activeModal === 'gmail'
                            ? 'Gmail'
                            : 'Google Sheets'
                    }
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
