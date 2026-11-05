import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  History,
  RotateCcw,
  CheckCircle2,
  Calendar,
  User,
  FileText,
  BookmarkPlus,
  Loader2,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'
import type { DocVersionRecord, EditorCollabManager } from '@/services/editorCollabService'

export interface DocumentVersionsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  collabManager: EditorCollabManager | null
  currentHtml: string
  currentTitle: string
  activeSpace: string
  onRestoreVersion: (contentHtml: string, title?: string) => void
}

export const DocumentVersionsModal: React.FC<DocumentVersionsModalProps> = ({
  open,
  onOpenChange,
  collabManager,
  currentHtml,
  currentTitle,
  activeSpace,
  onRestoreVersion,
}) => {
  const [versions, setVersions] = useState<DocVersionRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [creating, setCreating] = useState(false)
  const [snapshotTitle, setSnapshotTitle] = useState('')
  const [selectedVersion, setSelectedVersion] = useState<DocVersionRecord | null>(null)

  const loadVersionsList = async () => {
    if (!collabManager) return
    setLoading(true)
    try {
      const list = await collabManager.loadVersions(50)
      setVersions(list)
      if (list.length > 0 && !selectedVersion) {
        setSelectedVersion(list[0])
      }
    } catch {
      toast.error('Não foi possível carregar as versões do documento.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) {
      void loadVersionsList()
    } else {
      setSelectedVersion(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, collabManager])

  const handleCreateSnapshot = async () => {
    if (!collabManager) {
      toast.error('Conexão de colaboração indisponível para versionamento.')
      return
    }
    const title = snapshotTitle.trim() || `Snapshot de ${new Date().toLocaleTimeString('pt-BR')}`
    setCreating(true)
    try {
      const rec = await collabManager.createVersionSnapshot({
        title,
        contentHtml: currentHtml,
        spaceId: activeSpace,
      })
      if (rec) {
        toast.success(`Versão "${title}" salva com sucesso!`)
        setSnapshotTitle('')
        await loadVersionsList()
        setSelectedVersion(rec)
      } else {
        toast.error('Erro ao criar snapshot do documento.')
      }
    } finally {
      setCreating(false)
    }
  }

  const handleRestore = async (version: DocVersionRecord) => {
    if (!collabManager) {
      toast.error('Conexão de colaboração indisponível.')
      return
    }
    try {
      // Cria uma nova versão marcando a restauração para manter histórico imutável
      const restoredTitle = `Restaurado de "${version.version_title}" (${new Date().toLocaleTimeString(
        'pt-BR',
      )})`
      await collabManager.createVersionSnapshot({
        title: restoredTitle,
        contentHtml: version.content_html,
        spaceId: version.space_id || activeSpace,
        isRestoration: true,
        restoredFromId: version.id,
      })

      onRestoreVersion(version.content_html, currentTitle)
      toast.success(`Versão "${version.version_title}" restaurada com sucesso!`, {
        description: 'Uma nova versão de restauração foi gravada no histórico.',
      })
      onOpenChange(false)
    } catch {
      toast.error('Falha ao restaurar versão.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[88vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="p-5 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-lg bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300">
              <History className="w-5 h-5" />
            </span>
            <div>
              <DialogTitle className="text-base font-black text-neutral-900 dark:text-white flex items-center gap-2">
                Histórico de Versões do Documento
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-900/50 text-violet-700 dark:text-violet-300">
                  {versions.length} versões salvas
                </span>
              </DialogTitle>
              <DialogDescription className="text-xs text-neutral-500">
                Crie pontos de salvamento com título descritivo e restaure qualquer versão a
                qualquer momento sem perder o histórico.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Barra para criar nova versão manual */}
        <div className="p-3.5 bg-violet-50/70 dark:bg-violet-950/20 border-b border-violet-100 dark:border-violet-900/40 flex flex-wrap items-center gap-2">
          <BookmarkPlus className="w-4 h-4 text-violet-600 shrink-0" />
          <input
            type="text"
            value={snapshotTitle}
            onChange={(e) => setSnapshotTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                void handleCreateSnapshot()
              }
            }}
            placeholder="Nome para esta versão (ex.: 'Revisão final antes do envio')…"
            className="flex-1 min-w-[200px] h-8 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-2.5 text-xs outline-none focus:ring-2 focus:ring-violet-400"
          />
          <button
            type="button"
            onClick={() => void handleCreateSnapshot()}
            disabled={creating}
            className="h-8 px-3 inline-flex items-center gap-1.5 rounded-md text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-50 transition-colors shrink-0"
          >
            {creating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            Salvar Versão Atual
          </button>
        </div>

        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0 overflow-hidden divide-y md:divide-y-0 md:divide-x divide-neutral-200 dark:divide-neutral-800">
          {/* Lista de versões */}
          <div className="md:col-span-5 overflow-y-auto p-3 space-y-2 max-h-[50vh] md:max-h-[58vh]">
            {loading ? (
              <div className="p-8 text-center text-xs text-neutral-400 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-violet-600" />
                Carregando histórico…
              </div>
            ) : versions.length === 0 ? (
              <div className="p-8 text-center text-xs text-neutral-500">
                Nenhuma versão gravada ainda. Salve a primeira no campo acima ou aguarde os
                salvamentos manuais.
              </div>
            ) : (
              versions.map((ver) => {
                const isSelected = selectedVersion?.id === ver.id
                const d = new Date(ver.created)
                return (
                  <div
                    key={ver.id}
                    onClick={() => setSelectedVersion(ver)}
                    className={`p-3 rounded-lg border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-violet-400 bg-violet-50/80 dark:bg-violet-950/40 ring-1 ring-violet-400'
                        : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-violet-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1 mb-1">
                      <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100 line-clamp-1">
                        {ver.version_title}
                      </span>
                      {ver.is_restoration && (
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 shrink-0">
                          Restauração
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-[10px] text-neutral-500 font-medium">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {d.toLocaleDateString('pt-BR')} às{' '}
                        {d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="flex items-center gap-1 truncate">
                        <User className="w-3 h-3" />
                        {ver.author_name}
                      </span>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Pré-visualização da versão selecionada */}
          <div className="md:col-span-7 flex flex-col min-h-0 bg-neutral-50 dark:bg-neutral-950/50 max-h-[50vh] md:max-h-[58vh]">
            {selectedVersion ? (
              <div className="flex flex-col h-full">
                <div className="p-3 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200 truncate block">
                      {selectedVersion.version_title}
                    </span>
                    <span className="text-[10px] text-neutral-500">
                      Por {selectedVersion.author_name} em{' '}
                      {new Date(selectedVersion.created).toLocaleString('pt-BR')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRestore(selectedVersion)}
                    className="h-8 px-3 inline-flex items-center gap-1.5 rounded-md text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shrink-0 shadow-2xs"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restaurar esta versão
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 bg-white dark:bg-neutral-900">
                  <div
                    className="prose dark:prose-invert max-w-none text-xs leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: selectedVersion.content_html }}
                  />
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-neutral-400 text-xs">
                <FileText className="w-8 h-8 mb-2 opacity-50" />
                Selecione uma versão ao lado para visualizar e restaurar.
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
