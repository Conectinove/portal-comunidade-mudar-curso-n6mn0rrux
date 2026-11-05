// src/components/typing/editor/DocumentVersionsModal.tsx
// Modal de Histórico de Versões do Documento (Typing Lab).
// Exibe lista completa com autoria, data/hora formatada, origem (manual, auto, restauração),
// contagem de caracteres e cálculo de diferença (diff) em relação à versão anterior.
// Ação de restaurar cria nova versão marcada com origem "restauração" e notifica a página.

import React, { useState, useEffect, useCallback } from 'react'
import {
  History,
  RotateCcw,
  Plus,
  Clock,
  User,
  FileText,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  Minus,
  Sparkles,
  Loader2,
  Calendar,
  AlertCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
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
  EditorCollabManager,
  type DocVersionRecord,
  type DocVersionOrigin,
} from '@/services/editorCollabService'

export interface DocumentVersionsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  collabManager: EditorCollabManager | null
  currentHtml?: string
  currentTitle?: string
  activeSpace?: string
  onRestoreVersion: (restoredHtml: string, title?: string) => void
}

export function DocumentVersionsModal({
  open,
  onOpenChange,
  collabManager,
  currentHtml = '',
  currentTitle = 'Documento sem título',
  activeSpace = 'word',
  onRestoreVersion,
}: DocumentVersionsModalProps) {
  const [versions, setVersions] = useState<DocVersionRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedVersion, setSelectedVersion] = useState<DocVersionRecord | null>(null)
  const [savingManual, setSavingManual] = useState(false)
  const [newVersionTitle, setNewVersionTitle] = useState('')
  const [restoringId, setRestoringId] = useState<string | null>(null)

  const isAuth = pb.authStore.isValid

  const loadVersions = useCallback(async () => {
    if (!collabManager || !isAuth) return
    setLoading(true)
    try {
      const list = await collabManager.listVersions(50)
      setVersions(list)
      if (list.length > 0 && !selectedVersion) {
        setSelectedVersion(list[0])
      }
    } catch (err) {
      console.warn('[Versions] Erro ao carregar histórico:', err)
      toast.error('Não foi possível carregar o histórico de versões.')
    } finally {
      setLoading(false)
    }
  }, [collabManager, isAuth, selectedVersion])

  useEffect(() => {
    if (open) {
      void loadVersions()
    }
  }, [open, loadVersions])

  const handleCreateManualVersion = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!collabManager) {
      toast.error('Gerenciador de colaboração não está ativo.')
      return
    }

    const title = newVersionTitle.trim() || `Versão de ${new Date().toLocaleTimeString('pt-BR')}`
    setSavingManual(true)
    try {
      const created = await collabManager.saveVersion(title, currentHtml, 'manual')
      if (created) {
        toast.success('Versão manual registrada com sucesso! 📌')
        setNewVersionTitle('')
        await loadVersions()
        setSelectedVersion(created)
      } else {
        toast.error('Falha ao registrar versão.')
      }
    } catch {
      toast.error('Erro ao salvar versão do documento.')
    } finally {
      setSavingManual(false)
    }
  }

  const handleRestore = async (ver: DocVersionRecord) => {
    if (!collabManager) return
    setRestoringId(ver.id)
    try {
      // O restoreVersion do collabManager grava a nova versão com origin='restoration'
      const restored = await collabManager.restoreVersion(ver)
      onRestoreVersion(ver.content, ver.title)
      toast.success('Versão restaurada com sucesso! ⏪', {
        description: `O documento voltou ao estado de "${ver.title}". Uma nova versão de restauração foi gerada.`,
      })
      await loadVersions()
      if (restored) setSelectedVersion(restored)
      onOpenChange(false)
    } catch (err: any) {
      console.error('[Versions] Falha ao restaurar:', err)
      toast.error('Não foi possível restaurar a versão.')
    } finally {
      setRestoringId(null)
    }
  }

  const getOriginBadge = (origin: DocVersionOrigin = 'manual') => {
    switch (origin) {
      case 'auto':
        return (
          <Badge
            variant="outline"
            className="text-[10px] py-0 px-1.5 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
          >
            Automática
          </Badge>
        )
      case 'restoration':
        return (
          <Badge
            variant="outline"
            className="text-[10px] py-0 px-1.5 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800"
          >
            Restauração
          </Badge>
        )
      case 'manual':
      default:
        return (
          <Badge
            variant="outline"
            className="text-[10px] py-0 px-1.5 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800"
          >
            Manual
          </Badge>
        )
    }
  }

  const formatDateTime = (iso: string) => {
    try {
      const d = new Date(iso)
      return d.toLocaleString('pt-BR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return iso
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[88vh] flex flex-col p-0 gap-0 overflow-hidden bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <DialogHeader className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold border border-blue-500/20">
                <History className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  Histórico de Versões
                  <Badge variant="secondary" className="text-xs font-normal">
                    {versions.length} {versions.length === 1 ? 'versão' : 'versões'}
                  </Badge>
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500">
                  Veja cada snapshot com autor, data/hora e origem. Restaurar uma versão grava um
                  novo snapshot de restauração sem perder histórico.
                </DialogDescription>
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-[420px]">
          {/* Coluna Esquerda: Formulário de snapshot manual + Lista de versões */}
          <div className="w-full md:w-80 border-r border-slate-200 dark:border-slate-800 flex flex-col bg-slate-50/50 dark:bg-slate-950/20">
            {/* Criar snapshot manual */}
            <form
              onSubmit={handleCreateManualVersion}
              className="p-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2"
            >
              <Input
                value={newVersionTitle}
                onChange={(e) => setNewVersionTitle(e.target.value)}
                placeholder="Rótulo da versão..."
                className="h-8 text-xs flex-1"
              />
              <Button
                type="submit"
                size="sm"
                disabled={savingManual || !isAuth}
                className="h-8 text-xs bg-blue-600 hover:bg-blue-700 text-white shrink-0 gap-1"
                title="Salvar snapshot manual agora"
              >
                {savingManual ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                Salvar
              </Button>
            </form>

            {/* Lista das versões */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-500" />
                  Carregando versões...
                </div>
              ) : versions.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 space-y-2">
                  <History className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
                  <p className="font-medium text-slate-600 dark:text-slate-300">
                    Nenhuma versão registrada
                  </p>
                  <p className="text-[11px]">
                    Crie um snapshot manual acima para iniciar o versionamento deste documento.
                  </p>
                </div>
              ) : (
                versions.map((ver, idx) => {
                  const isSelected = selectedVersion?.id === ver.id
                  const prevVer = versions[idx + 1]
                  const charDiff = prevVer ? ver.char_count - prevVer.char_count : 0

                  return (
                    <div
                      key={ver.id}
                      onClick={() => setSelectedVersion(ver)}
                      className={`p-3 cursor-pointer transition-colors text-left ${
                        isSelected
                          ? 'bg-blue-50/80 dark:bg-blue-950/40 border-l-4 border-l-blue-600'
                          : 'hover:bg-slate-100/60 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {ver.title || 'Versão'}
                        </span>
                        {getOriginBadge(ver.origin)}
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-slate-400 mb-1">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDateTime(ver.created)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 dark:text-slate-400 truncate max-w-[130px]">
                          {ver.author_name || 'Autor anônimo'}
                        </span>

                        <span
                          className={`font-mono text-[10px] flex items-center gap-0.5 ${
                            charDiff > 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : charDiff < 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-slate-400'
                          }`}
                        >
                          {charDiff > 0 && <TrendingUp className="w-2.5 h-2.5" />}
                          {charDiff < 0 && <TrendingDown className="w-2.5 h-2.5" />}
                          {charDiff === 0 && <Minus className="w-2.5 h-2.5" />}
                          {charDiff > 0 ? `+${charDiff}` : charDiff} carac.
                        </span>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          {/* Coluna Direita: Detalhes e Prévia da versão selecionada */}
          <div className="flex-1 flex flex-col bg-white dark:bg-slate-900 overflow-hidden">
            {selectedVersion ? (
              <>
                <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/20">
                  <div className="min-w-0 pr-2">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {selectedVersion.title}
                    </h4>
                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                      <span>Autor: {selectedVersion.author_name}</span>
                      <span>•</span>
                      <span>Criado em: {formatDateTime(selectedVersion.created)}</span>
                      <span>•</span>
                      <span>{selectedVersion.char_count} caracteres</span>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    onClick={() => handleRestore(selectedVersion)}
                    disabled={restoringId === selectedVersion.id}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs gap-1.5 shrink-0"
                  >
                    {restoringId === selectedVersion.id ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Restaurando...
                      </>
                    ) : (
                      <>
                        <RotateCcw className="w-3.5 h-3.5" />
                        Restaurar esta versão
                      </>
                    )}
                  </Button>
                </div>

                <div className="p-4 overflow-y-auto flex-1 bg-slate-100/40 dark:bg-slate-950/40">
                  <div className="max-w-2xl mx-auto p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm min-h-[280px]">
                    <div
                      className="prose dark:prose-invert max-w-none text-xs leading-relaxed"
                      dangerouslySetInnerHTML={{
                        __html:
                          selectedVersion.content ||
                          '<p class="text-slate-400 italic">Versão sem conteúdo textual gravado.</p>',
                      }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center p-8 text-center text-xs text-slate-400">
                Selecione uma versão na lista ao lado para visualizar os detalhes e o conteúdo.
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
