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
  onCloseBar?: () => void
  visible?: boolean
  compact?: boolean
  onGmailConnected?: (totalEmails?: number) => void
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
  onCloseBar,
  visible = true,
  onGmailConnected,
}: MagicAuthorConnectorsBarProps) {
  const [connectors, setConnectors] = useState<ConnectorState[]>([])
  const [loadingConnectors, setLoadingConnectors] = useState(true)
  const [activeModal, setActiveModal] = useState<'drive' | 'docs' | 'gmail' | 'sheets' | null>(null)

  const [remoteFiles, setRemoteFiles] = useState<RemoteFileItem[]>([])
  const [loadingFiles, setLoadingFiles] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const loadStatus = async () => {
    try {
      const list = await listConnectors()
      setConnectors(list)
      const gmailConn = list.find((c) => c.toolkit === 'gmail' && c.status === 'connected')
      if (gmailConn && onGmailConnected) {
        onGmailConnected(6000)
      }
    } catch {
      // Falha silenciosa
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

  const handleOpenDocs = async () => {
    setActiveModal('docs')
    setSearchQuery('')
    if (!isConnected('googledocs') && !isConnected('googledrive')) return
    setLoadingFiles(true)
    try {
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
    toast.success(`"${file.name}" conectado ao contexto da aula!`)
    setActiveModal(null)
  }

  if (!visible) return null

  return (
    <div className="space-y-2">
      {/* Faixa Conectores abaixo da barra de comando — idêntica à referência: "Conectores" à esquerda, ícones coloridos à direita e botão "×" para fechar */}
      <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-zinc-50/80 dark:bg-zinc-900/60 border border-zinc-200/70 dark:border-zinc-800 text-xs transition-all">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-zinc-700 dark:text-zinc-300">Conectores</span>
        </div>

        {/* Ícones agrupados à direita como na captura: Gmail, Teams/Word, Slack/Docs, Sheets, +1, e '×' */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          {/* Gmail */}
          <button
            type="button"
            onClick={handleOpenGmail}
            className="w-6 h-6 rounded-md hover:bg-zinc-200/70 dark:hover:bg-zinc-800 flex items-center justify-center transition-colors"
            title="Gmail"
          >
            {/* Ícone estilizado Gmail */}
            <span className="text-xs font-black text-[#ea4335]">M</span>
          </button>

          {/* Docs / Word */}
          <button
            type="button"
            onClick={handleOpenDocs}
            className="w-6 h-6 rounded-md hover:bg-zinc-200/70 dark:hover:bg-zinc-800 flex items-center justify-center transition-colors"
            title="Google Docs / Word"
          >
            <span className="w-3.5 h-3.5 rounded-xs bg-[#2b579a] text-white flex items-center justify-center font-black text-[8px]">
              W
            </span>
          </button>

          {/* Drive */}
          <button
            type="button"
            onClick={handleOpenDrive}
            className="w-6 h-6 rounded-md hover:bg-zinc-200/70 dark:hover:bg-zinc-800 flex items-center justify-center transition-colors"
            title="Google Drive"
          >
            <FolderOpen className="w-3.5 h-3.5 text-amber-500" />
          </button>

          {/* Sheets */}
          <button
            type="button"
            onClick={() => setActiveModal('sheets')}
            className="w-6 h-6 rounded-md hover:bg-zinc-200/70 dark:hover:bg-zinc-800 flex items-center justify-center transition-colors"
            title="Google Sheets"
          >
            <span className="w-3.5 h-3.5 rounded-xs bg-[#217346] text-white flex items-center justify-center font-black text-[8px]">
              X
            </span>
          </button>

          {/* +1 badge como na captura */}
          <button
            type="button"
            onClick={() => setActiveModal('drive')}
            className="px-1 py-0.5 rounded text-[10px] font-bold bg-zinc-200/80 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-300"
            title="Outros conectores"
          >
            +1
          </button>

          {/* Botão × de fechar a faixa */}
          {onCloseBar && (
            <button
              type="button"
              onClick={onCloseBar}
              className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-md hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors ml-1"
              title="Fechar faixa de conectores"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Chips de contextos pedagógicos anexados */}
      {attachedContexts.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
          <span className="text-[11px] font-semibold text-zinc-500 mr-1">Contexto Ativo:</span>
          {attachedContexts.map((ctx) => (
            <div
              key={ctx.id}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 shadow-2xs"
            >
              <FileCheck className="w-3 h-3 text-zinc-600 dark:text-zinc-400" />
              <span className="truncate max-w-[160px]">{ctx.title}</span>
              {ctx.sizeOrSource && (
                <span className="text-[10px] text-zinc-400 font-normal">({ctx.sizeOrSource})</span>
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

      {/* Modal para conectar ou listar arquivos */}
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-5 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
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
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    {activeModal === 'drive'
                      ? 'Arquivos do Google Drive'
                      : activeModal === 'docs'
                        ? 'Documentos do Google Docs'
                        : activeModal === 'gmail'
                          ? 'E-mails e Rascunhos do Gmail'
                          : 'Planilhas Google Sheets'}
                  </h3>
                  <p className="text-[11px] text-zinc-500">
                    {isConnected(
                      activeModal === 'drive'
                        ? 'googledrive'
                        : activeModal === 'docs'
                          ? 'googledocs'
                          : activeModal === 'gmail'
                            ? 'gmail'
                            : 'googlesheets',
                    )
                      ? 'Selecione um item para anexar como contexto à aula'
                      : 'Conecte sua conta pessoal para importar materiais diretamente'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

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
                <div className="w-12 h-12 rounded-2xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 flex items-center justify-center mx-auto text-xl">
                  🔗
                </div>
                <p className="text-xs text-zinc-500 max-w-xs mx-auto">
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
              <div className="space-y-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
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
                    <div className="py-8 flex flex-col items-center justify-center gap-2 text-xs text-zinc-500">
                      <Loader2 className="w-4 h-4 animate-spin text-zinc-700" />
                      <span>Buscando materiais na sua conta...</span>
                    </div>
                  ) : remoteFiles.length === 0 ? (
                    <div className="p-6 text-center text-xs text-zinc-500 space-y-2 border border-dashed rounded-xl">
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
                          className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 transition-all flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                              {f.name}
                            </p>
                            {f.snippet && (
                              <p className="text-[10px] text-zinc-500 line-clamp-1">{f.snippet}</p>
                            )}
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleSelectRemoteFile(f)}
                            className="h-7 px-2.5 text-[11px] font-semibold bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-zinc-100 dark:text-zinc-950 rounded-lg"
                          >
                            Anexar
                          </Button>
                        </div>
                      ))
                  )}
                </div>

                <div className="pt-2 flex justify-between items-center border-t border-zinc-200 dark:border-zinc-800 text-[11px]">
                  <span className="text-zinc-500">Conectado com conta pessoal</span>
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
