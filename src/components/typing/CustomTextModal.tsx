// Texto personalizado do Typing Lab: o aluno cola, ESCREVE ou IMPORTA — de
// ARQUIVO (.txt, .md, .docx, .pdf, .html, .json) ou de URL (rota server-side
// /backend/v1/typing/fetch-url, que contorna o CORS) — um texto próprio para
// treinar de imediato, e pode SALVÁ-LO com um nome e uma CATEGORIA para
// reutilizar depois (coleção custom_typing_texts no PocketBase; 1775000503
// adicionou compartilhamento com a turma; 1775000504, o campo category).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  PenLine,
  Loader2,
  Keyboard,
  Save,
  Library,
  FileText,
  Search,
  X,
  Users,
  FileDown,
  CopyPlus,
  Upload,
  Link2,
  Braces,
  Tag,
  HardDrive,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { SavedTextRow } from './SavedTextRow'
import {
  listCustomTypingTexts,
  saveCustomTypingText,
  updateCustomTypingText,
  deleteCustomTypingText,
  setCustomTypingTextShare,
  listShareableClasses,
  fetchCustomTextStatsBatch,
  CUSTOM_TEXT_MAX_CHARS,
  CUSTOM_TEXT_MAX_COUNT,
  CUSTOM_TEXT_MIN_CHARS,
  type CustomTypingText,
  type CustomTextStats,
  type ShareableClass,
} from '@/services/customTypingTexts'
import pb from '@/lib/pocketbase/client'
import { downloadCustomTextStatsPdf } from '@/lib/customTextStatsPdf'
import { extractDocumentText, MAX_FILE_SIZE_BYTES } from '@/lib/documentTextExtractor'
import { downloadCustomTextsJson } from '@/lib/customTextsJsonExport'
import { fetchTypingTextFromUrl } from '@/services/typingUrlImport'
import GoogleDriveImportButton from './GoogleDriveImportButton'

export interface CustomTextPayload {
  title: string
  text: string
}

interface CustomTextModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Recebe o texto pronto e alimenta a sessão de digitação em todos os modos. */
  onApplyText: (payload: CustomTextPayload) => void
}

const MIN_CHARS = CUSTOM_TEXT_MIN_CHARS
const MAX_CHARS = CUSTOM_TEXT_MAX_CHARS

/** Busca sem diferenciar maiúsculas nem acentos: "Comunicacao" acha "Comunicação". */
function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

export function CustomTextModal({ open, onOpenChange, onApplyText }: CustomTextModalProps) {
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [savedTexts, setSavedTexts] = useState<CustomTypingText[]>([])
  const [loadingSaved, setLoadingSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  // Busca dentro de "Meus textos salvos" (cliente-side)
  const [search, setSearch] = useState('')
  // Filtro por categoria (chips); '' = todas
  const [categoryFilter, setCategoryFilter] = useState('')
  // Editor de texto salvo: id do registro sendo editado (null = novo)
  const [editingId, setEditingId] = useState<string | null>(null)
  // Nome original do texto em edição (para avisar quando as stats não migram)
  const [editingOriginalTitle, setEditingOriginalTitle] = useState('')
  // Compartilhamento com a turma
  const [shareClasses, setShareClasses] = useState<ShareableClass[]>([])
  const [sharingId, setSharingId] = useState<string | null>(null)
  // Estatísticas de treino por título de texto
  const [statsByTitle, setStatsByTitle] = useState<Record<string, CustomTextStats>>({})
  const [ownUserId, setOwnUserId] = useState<string | undefined>(pb.authStore.record?.id)
  // Importação de arquivo (.txt, .md, .docx, .pdf, .html, .json) para o campo de texto
  const [importing, setImporting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  // Importação de URL (server-side, contorna CORS)
  const [urlValue, setUrlValue] = useState('')
  const [importingUrl, setImportingUrl] = useState(false)
  const [urlError, setUrlError] = useState('')
  // Categoria do texto sendo composto/editado
  const [category, setCategory] = useState('')

  const refreshSaved = useCallback(async () => {
    setLoadingSaved(true)
    const list = await listCustomTypingTexts()
    setSavedTexts(list)
    setLoadingSaved(false)
    setOwnUserId(pb.authStore.record?.id)

    // Estatísticas das sessões reais (typing_sessions.licao = título do texto)
    const stats = await fetchCustomTextStatsBatch(list.map((t) => t.title))
    setStatsByTitle(stats)
  }, [])

  // Abriu o modal → carrega os textos salvos + turmas compartilháveis.
  useEffect(() => {
    if (!open) return
    void refreshSaved()
    void listShareableClasses().then(setShareClasses)
  }, [open, refreshSaved])

  // Fechou o modal → limpa busca, filtro de categoria e modo edição.
  useEffect(() => {
    if (!open) {
      setSearch('')
      setCategoryFilter('')
      setEditingId(null)
    }
  }, [open])

  const myTexts = useMemo(
    () => savedTexts.filter((t) => t.userId === ownUserId),
    [savedTexts, ownUserId],
  )
  const sharedWithMe = useMemo(
    () => savedTexts.filter((t) => t.userId !== ownUserId),
    [savedTexts, ownUserId],
  )

  // Categorias livres que o usuário já usou (datalist no seletor ao salvar/editar).
  const categorySuggestions = useMemo(() => {
    const set = new Set<string>()
    for (const t of myTexts) {
      const c = (t.category ?? '').trim()
      if (c) set.add(c)
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [myTexts])

  // Categorias para os chips de filtro (as mesmas sugestões do datalist).
  const availableCategoriesForFilter = categorySuggestions

  // Busca pelo nome (cliente-side, sem maiúsculas nem acentos) combinada com o
  // filtro de categoria ativo (chips) — a MESMA lista que PDF e JSON exportam.
  const filteredMyTexts = useMemo(() => {
    const q = normalize(search.trim())
    const cat = categoryFilter.trim()
    return myTexts.filter((t) => {
      if (cat === '__sem__') {
        if ((t.category ?? '').trim()) return false
      } else if (cat && (t.category ?? '').trim() !== cat) {
        return false
      }
      if (q && !normalize(t.title).includes(q)) return false
      return true
    })
  }, [myTexts, search, categoryFilter])

  const chars = text.trim().length
  const canApply = chars >= MIN_CHARS && chars <= MAX_CHARS
  const atLimit = myTexts.length >= CUSTOM_TEXT_MAX_COUNT

  const resetComposer = () => {
    setTitle('')
    setText('')
    setCategory('')
    setEditingId(null)
    setEditingOriginalTitle('')
  }

  const handleApply = () => {
    const finalText = text.trim()
    if (finalText.length < MIN_CHARS) {
      toast.error(`Escreva ou cole um texto com pelo menos ${MIN_CHARS} caracteres.`)
      return
    }
    onApplyText({ title: title.trim() || 'Texto personalizado', text: finalText })
    onOpenChange(false)
    resetComposer()
  }

  const handleSave = async () => {
    const finalText = text.trim()
    if (finalText.length < MIN_CHARS) {
      toast.error(`Escreva ou cole um texto com pelo menos ${MIN_CHARS} caracteres.`)
      return
    }
    setSaving(true)
    const res = editingId
      ? await updateCustomTypingText(editingId, title, finalText, category)
      : await saveCustomTypingText(title, finalText, category)
    setSaving(false)
    if (!res.ok) {
      toast.error(res.error ?? 'Não foi possível salvar o texto.')
      return
    }
    toast.success(
      editingId
        ? title.trim() && title.trim() !== editingOriginalTitle
          ? 'Alterações salvas! Os treinos já feitos continuam no histórico do nome antigo — o nome novo começa do zero.'
          : 'Alterações salvas!'
        : 'Texto salvo! Ele aparece na lista "Meus textos salvos".',
    )
    resetComposer()
    await refreshSaved()
  }

  // "Salvar como novo" no modo edição: cria um registro NOVO com o conteúdo
  // atual e mantém o original intacto — o histórico de treinos do original
  // (agregado por título) continua todo lá.
  const handleSaveAsNew = async () => {
    const finalText = text.trim()
    if (finalText.length < MIN_CHARS) {
      toast.error(`Escreva ou cole um texto com pelo menos ${MIN_CHARS} caracteres.`)
      return
    }
    setSaving(true)
    const res = await saveCustomTypingText(title, finalText, category)
    setSaving(false)
    if (!res.ok) {
      toast.error(res.error ?? 'Não foi possível salvar o texto.')
      return
    }
    toast.success('Novo texto salvo! O original continua na lista, com o histórico dele.')
    resetComposer()
    await refreshSaved()
  }

  const handleStartEdit = (item: CustomTypingText) => {
    setEditingId(item.id)
    setEditingOriginalTitle(item.title)
    setTitle(item.title)
    setText(item.content)
    setCategory(item.category ?? '')
    document.getElementById('custom-text-title')?.focus()
  }

  const handleApplySaved = (item: CustomTypingText) => {
    onApplyText({ title: item.title, text: item.content })
    onOpenChange(false)
    resetComposer()
  }

  const handleDelete = async (item: CustomTypingText) => {
    setDeletingId(item.id)
    const ok = await deleteCustomTypingText(item.id)
    setDeletingId(null)
    if (!ok) {
      toast.error('Não foi possível excluir o texto. Tente novamente.')
      return
    }
    if (editingId === item.id) setEditingId(null)
    toast.success('Texto excluído.')
    await refreshSaved()
  }

  const handleShare = async (item: CustomTypingText, classId: string | null) => {
    setSharingId(item.id)
    const ok = await setCustomTypingTextShare(item.id, classId)
    setSharingId(null)
    if (!ok) {
      toast.error('Não foi possível atualizar o compartilhamento. Tente novamente.')
      return
    }
    toast.success(classId ? 'Texto compartilhado com a turma!' : 'Compartilhamento removido.')
    await refreshSaved()
  }

  // Importa o texto de um arquivo para o campo do modal. A extração usa o
  // utilitário compartilhado do portal (documentTextExtractor: .txt/.md leitura
  // direta; .docx via Mammoth/JSZip sob demanda; .pdf/.html/.json também).
  // O texto importado cai no campo e daí segue pelos caminhos já existentes
  // (treinar agora, salvar como material, editar) — com o MESMO limite de
  // caracteres, que bloqueia (aviso, nunca erro silencioso).
  const handleImportFile = async (file: File | undefined) => {
    if (!file) return
    if (file.size > MAX_FILE_SIZE_BYTES) {
      toast.error(
        `O arquivo tem ${(file.size / (1024 * 1024)).toFixed(1)} MB e ultrapassa o limite de 10 MB. Selecione um arquivo menor ou cole o texto.`,
      )
      return
    }
    setImporting(true)
    try {
      const result = await extractDocumentText(file)
      const imported = result.text.trim()
      if (!imported) {
        toast.error(
          'O arquivo está vazio ou não tem texto legível. Verifique o conteúdo ou cole o texto manualmente.',
        )
        return
      }
      setText(imported)
      if (!title.trim() && result.suggestedTitle) {
        setTitle(result.suggestedTitle.slice(0, 80))
      }
      if (imported.length > MAX_CHARS) {
        toast.warning(
          `O arquivo tem ${imported.length.toLocaleString('pt-BR')} caracteres — acima do limite de ${MAX_CHARS.toLocaleString('pt-BR')}. Edite o texto no campo abaixo antes de treinar ou salvar.`,
        )
      } else {
        toast.success(
          `Texto importado de "${file.name}" (${imported.length.toLocaleString('pt-BR')} caracteres).`,
        )
      }
    } catch (err: any) {
      toast.error(
        err?.message ||
          'Não foi possível ler o arquivo. Tente outro formato (.txt, .md ou .docx) ou cole o texto.',
      )
    } finally {
      setImporting(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  // Importa o texto de uma URL (rota server-side /backend/v1/typing/fetch-url,
  // que contorna o CORS do navegador). O texto cai no campo e segue pelos
  // caminhos já existentes (treinar, salvar, editar), com o MESMO teto de
  // 10.000 caracteres: acima disso a rota corta e avisa — nunca erro bruto.
  const handleImportUrl = async () => {
    const url = urlValue.trim()
    if (!url) {
      setUrlError('Cole a URL da página primeiro.')
      return
    }
    setImportingUrl(true)
    setUrlError('')
    try {
      const res = await fetchTypingTextFromUrl(url)
      setText(res.text)
      if (!title.trim() && res.title) setTitle(res.title.slice(0, 80))
      if (res.truncated) {
        toast.warning(
          `A página tem ${res.totalLength.toLocaleString('pt-BR')} caracteres — apenas os ${MAX_CHARS.toLocaleString('pt-BR')} primeiros foram importados (limite do lab).`,
        )
      } else {
        toast.success(
          `Texto importado da URL (${res.text.length.toLocaleString('pt-BR')} caracteres).`,
        )
      }
      setUrlValue('')
    } catch (err: any) {
      setUrlError(err?.message || 'Não foi possível importar o texto dessa URL.')
    } finally {
      setImportingUrl(false)
    }
  }

  // Exporta em PDF as estatísticas exatamente como exibidas na lista
  // (mesma fonte fetchCustomTextStatsBatch): respeita a busca ativa, o filtro
  // de categoria e só existe com textos salvos — nunca gera um PDF vazio.
  const handleExportPdf = () => {
    if (myTexts.length === 0 || filteredMyTexts.length === 0) {
      toast.error('Nenhum texto para exportar.')
      return
    }
    const rows = filteredMyTexts.map((t) => ({
      title: t.title,
      stats: statsByTitle[t.title] ?? { sessions: 0, bestWpm: 0, bestAccuracy: 0 },
    }))
    downloadCustomTextStatsPdf({
      studentName: pb.authStore.record?.name || 'Aluno(a)',
      rows,
      totalCount: myTexts.length,
      searchQuery: search.trim(),
    })
  }

  // Exporta os textos salvos em JSON (nome, conteúdo, categoria, datas),
  // respeitando a busca e o filtro de categoria ativos — mesmos textos da lista.
  const handleExportJson = () => {
    if (myTexts.length === 0 || filteredMyTexts.length === 0) {
      toast.error('Nenhum texto para exportar.')
      return
    }
    const ok = downloadCustomTextsJson({
      studentName: pb.authStore.record?.name || 'Aluno(a)',
      rows: filteredMyTexts.map((t) => ({
        nome: t.title,
        conteudo: t.content,
        categoria: (t.category ?? '').trim(),
        criado_em: t.created,
        atualizado_em: t.updated,
      })),
      totalCount: myTexts.length,
      searchQuery: search.trim(),
      categoryFilter: categoryFilter === '__sem__' ? 'Sem categoria' : categoryFilter.trim(),
    })
    if (ok) toast.success(`JSON baixado com ${filteredMyTexts.length} texto(s).`)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-black flex items-center gap-2">
            <PenLine className="w-4 h-4 text-violet-600" />
            Texto personalizado
          </DialogTitle>
          <DialogDescription>
            Cole, escreva ou importe de um arquivo (.txt, .md, .docx, .pdf, .html ou .json) o texto
            que você quer praticar — vale para todos os modos do laboratório, inclusive a Corrida
            por tempo. Salve-o com um nome para reutilizar depois.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="custom-text-title">
              {editingId ? 'Editando texto salvo — nome do treino' : 'Nome do treino'}
            </Label>
            <Input
              id="custom-text-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Email para cliente"
              className="min-h-[44px] rounded-xl"
              autoComplete="off"
              maxLength={80}
            />
            {editingId && (
              <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                As estatísticas (treinos, WPM, precisão) ficam ligadas ao NOME: se você mudar o
                nome, o nome novo começa do zero e o histórico fica no nome antigo. Para manter o
                histórico intacto, use "Salvar como novo".
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="custom-text-body">Seu texto</Label>
              {/* Importar de arquivo: o texto cai no campo e segue pelos
                  caminhos já existentes (treinar, salvar, editar). */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.docx,.pdf,.html,.htm,.json"
                className="hidden"
                onChange={(e) => void handleImportFile(e.target.files?.[0])}
                aria-hidden="true"
                tabIndex={-1}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={importing}
                aria-label="Importar texto de um arquivo (.txt, .md, .docx, .pdf, .html ou .json)"
                className="min-h-[32px] rounded-lg text-[11px] font-bold gap-1.5 text-violet-600 border-violet-200 hover:bg-violet-50 hover:text-violet-700 dark:border-violet-900 dark:hover:bg-violet-950"
              >
                {importing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                {importing ? 'Importando...' : 'Importar arquivo'}
              </Button>
            </div>
            <Textarea
              id="custom-text-body"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={8}
              placeholder="Cole aqui o texto que você quer digitar (mínimo 20 caracteres)..."
              className="rounded-xl font-mono text-xs min-h-[160px]"
            />
            <p
              className={`text-[11px] font-bold ${
                chars > MAX_CHARS
                  ? 'text-red-600 dark:text-red-400'
                  : canApply
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-neutral-500'
              }`}
              aria-live="polite"
            >
              {chars.toLocaleString('pt-BR')} caracteres
              {chars > MAX_CHARS
                ? ` · limite de ${MAX_CHARS.toLocaleString('pt-BR')} excedido`
                : canApply
                  ? ' · pronto para treinar'
                  : ` · mínimo ${MIN_CHARS}`}
            </p>
          </div>
          {/* Importar de URL: campo colar URL + botão Importar. Server-side
              (pb_hooks /backend/v1/typing/fetch-url) para contornar CORS.
              Texto cai no campo "Seu texto" e flui pelo fluxo existente. */}
          <div className="space-y-1.5 rounded-xl border border-violet-200 dark:border-violet-900 p-2.5 bg-violet-50/60 dark:bg-violet-950/30">
            <div className="flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-violet-600" />
              <span className="text-[11px] font-black text-neutral-700 dark:text-neutral-300">
                Importar texto de uma URL
              </span>
            </div>
            <div className="flex gap-1.5">
              <Input
                type="url"
                inputMode="url"
                value={urlValue}
                onChange={(e) => {
                  setUrlValue(e.target.value)
                  if (urlError) setUrlError('')
                }}
                placeholder="https://exemplo.com/pagina"
                aria-label="URL da página para importar o texto"
                className="min-h-[40px] rounded-xl text-xs flex-1"
                autoComplete="off"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleImportUrl()}
                disabled={importingUrl || !urlValue.trim()}
                aria-label="Importar texto da URL informada"
                className="min-h-[40px] rounded-xl text-[11px] font-bold gap-1.5 text-violet-600 border-violet-200 hover:bg-violet-50 hover:text-violet-700 dark:border-violet-900 dark:hover:bg-violet-950 shrink-0"
              >
                {importingUrl ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Link2 className="w-3.5 h-3.5" />
                )}
                {importingUrl ? 'Importando...' : 'Importar'}
              </Button>
            </div>
            <p className="text-[11px] text-neutral-500">
              Buscamos o texto da página no servidor (contorna bloqueios do navegador) e preenchemos
              o campo "Seu texto". Limite de {MAX_CHARS.toLocaleString('pt-BR')} caracteres.
            </p>
          </div>
          {urlError && (
            <p className="text-[11px] font-bold text-red-600 dark:text-red-400" role="alert">
              {urlError}
            </p>
          )}
          {/* Importar do Google Drive: cada aluno conecta a PRÓPRIA conta
              (app connectors por usuário). O texto cai no campo "Seu texto"
              e passa pelo mesmo teto de 10k caracteres dos demais imports. */}
          <div className="space-y-1.5 rounded-xl border border-sky-200 dark:border-sky-900 p-2.5 bg-sky-50/60 dark:bg-sky-950/30">
            <div className="flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
              <span className="text-[11px] font-black text-neutral-700 dark:text-neutral-300">
                Importar texto do Google Drive
              </span>
            </div>
            <GoogleDriveImportButton
              onText={(imported, fileName) => {
                setText(imported)
                if (fileName && !title.trim())
                  setTitle(fileName.replace(/\.[^.]+$/, '').slice(0, 80))
                if (imported.length > MAX_CHARS) {
                  toast.warning(
                    `O documento tem ${imported.length.toLocaleString('pt-BR')} caracteres e passa do limite de ${MAX_CHARS.toLocaleString('pt-BR')} — ajuste o texto antes de treinar.`,
                  )
                } else {
                  toast.success(
                    `Texto importado de "${fileName}" (${imported.length.toLocaleString('pt-BR')} caracteres).`,
                  )
                }
              }}
            />
            <p className="text-[11px] text-neutral-500">
              Conecte sua conta do Google, escolha um documento de texto e ele preenche o campo "Seu
              texto". Limite de {MAX_CHARS.toLocaleString('pt-BR')} caracteres.
            </p>
          </div>
          {categorySuggestions.length > 0 && (
            <p className="sr-only" id="custom-text-category-suggestions">
              {categorySuggestions.join(', ')}
            </p>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="custom-text-category">Categoria (opcional)</Label>
            <Input
              id="custom-text-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Ex: Notícias, Trabalho, Redação..."
              className="min-h-[44px] rounded-xl"
              autoComplete="off"
              maxLength={40}
              list="custom-text-category-options"
              aria-describedby={
                categorySuggestions.length > 0 ? 'custom-text-category-suggestions' : undefined
              }
            />
            <datalist id="custom-text-category-options">
              {categorySuggestions.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            <p className="text-[11px] text-neutral-500">
              Use categorias para organizar seus textos (ex: Notícias, Trabalho, Redação). Sugestões
              vêm das categorias que você já usou.
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2 flex-wrap">
          {editingId ? (
            <Button
              type="button"
              variant="ghost"
              onClick={resetComposer}
              className="min-h-[44px] rounded-xl text-xs font-bold"
            >
              Cancelar edição
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="min-h-[44px] rounded-xl text-xs font-bold"
            >
              Fechar
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={handleSave}
            disabled={!canApply || saving}
            className="min-h-[44px] rounded-xl text-xs font-bold gap-1.5"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {editingId ? 'Salvar alterações' : 'Salvar texto'}
          </Button>
          {editingId && (
            <Button
              type="button"
              variant="outline"
              onClick={handleSaveAsNew}
              disabled={!canApply || saving || atLimit}
              aria-label="Salvar como um novo texto (mantém o original e o histórico dele)"
              className="min-h-[44px] rounded-xl text-xs font-bold gap-1.5 text-violet-600 border-violet-200 hover:bg-violet-50 hover:text-violet-700 dark:border-violet-900 dark:hover:bg-violet-950"
            >
              <CopyPlus className="w-4 h-4" />
              Salvar como novo
            </Button>
          )}
          {!editingId && atLimit && (
            <p className="text-[11px] font-bold text-red-600 dark:text-red-400 w-full">
              Limite de {CUSTOM_TEXT_MAX_COUNT} textos salvos atingido — exclua um para salvar
              outro.
            </p>
          )}
          <Button
            type="button"
            onClick={handleApply}
            disabled={!canApply}
            className="min-h-[44px] rounded-xl text-xs font-bold gap-1.5 bg-violet-600 hover:bg-violet-700 text-white"
          >
            {canApply ? (
              <Keyboard className="w-4 h-4" />
            ) : (
              <Loader2 className="w-4 h-4 opacity-0" />
            )}
            Treinar com este texto
          </Button>
        </DialogFooter>

        {/* Meus textos salvos + textos da turma (compartilhados por outra pessoa) */}
        <div className="space-y-2 border-t pt-3">
          <div className="flex items-center gap-2">
            <Library className="w-4 h-4 text-violet-600" />
            <h3 className="text-sm font-black text-neutral-900 dark:text-neutral-100">
              Meus textos salvos
            </h3>
            <span className="text-[11px] font-bold text-neutral-500">
              {myTexts.length}/{CUSTOM_TEXT_MAX_COUNT}
            </span>
          </div>

          {/* Busca pelo nome do texto (cliente-side) + exportar PDF */}
          {myTexts.length > 0 && (
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar meus textos salvos pelo nome..."
                aria-label="Buscar meus textos salvos"
                className="min-h-[40px] rounded-xl pl-9 pr-8 text-xs"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Limpar busca"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Filtro por categoria (chips) — convive com a busca; PDF e JSON
              exportam exatamente a lista filtrada. */}
          {availableCategoriesForFilter.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Filtrar por categoria"
            >
              <button
                type="button"
                onClick={() => setCategoryFilter('')}
                aria-pressed={categoryFilter === ''}
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold border transition-colors ${
                  categoryFilter === ''
                    ? 'bg-violet-600 text-white border-violet-600'
                    : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:border-violet-300'
                }`}
              >
                Todas
              </button>
              {availableCategoriesForFilter.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategoryFilter(categoryFilter === c ? '' : c)}
                  aria-pressed={categoryFilter === c}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold border transition-colors ${
                    categoryFilter === c
                      ? 'bg-violet-600 text-white border-violet-600'
                      : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:border-violet-300'
                  }`}
                >
                  {c}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCategoryFilter(categoryFilter === '__sem__' ? '' : '__sem__')}
                aria-pressed={categoryFilter === '__sem__'}
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold border transition-colors ${
                  categoryFilter === '__sem__'
                    ? 'bg-violet-600 text-white border-violet-600'
                    : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-500 dark:text-neutral-400 hover:border-violet-300'
                }`}
              >
                Sem categoria
              </button>
            </div>
          )}

          {myTexts.length > 0 && (
            <div className="flex items-center justify-end gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExportJson}
                disabled={loadingSaved || filteredMyTexts.length === 0}
                aria-label="Exportar textos salvos em JSON"
                className="min-h-[36px] rounded-lg text-[11px] font-bold gap-1.5 text-violet-600 border-violet-200 hover:bg-violet-50 hover:text-violet-700 dark:border-violet-900 dark:hover:bg-violet-950"
              >
                <Braces className="w-3.5 h-3.5" />
                Exportar JSON
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExportPdf}
                disabled={loadingSaved || filteredMyTexts.length === 0}
                aria-label="Exportar estatísticas dos textos salvos em PDF"
                className="min-h-[36px] rounded-lg text-[11px] font-bold gap-1.5 text-violet-600 border-violet-200 hover:bg-violet-50 hover:text-violet-700 dark:border-violet-900 dark:hover:bg-violet-950"
              >
                <FileDown className="w-3.5 h-3.5" />
                Exportar PDF
              </Button>
            </div>
          )}

          {loadingSaved ? (
            <SkeletonCardRows rows={2} />
          ) : myTexts.length === 0 ? (
            <EmptyState
              icon={<FileText className="w-6 h-6 text-violet-400" />}
              title="Nenhum texto salvo ainda"
              description={`Escreva um texto acima e clique em "Salvar texto" para guardá-lo (limite de ${MAX_CHARS.toLocaleString('pt-BR')} caracteres por texto).`}
            />
          ) : filteredMyTexts.length === 0 ? (
            <p className="text-[11px] font-bold text-neutral-500 px-1 py-2">
              Nenhum texto salvo com essa busca/filtro.{' '}
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setCategoryFilter('')
                }}
                className="text-violet-600 dark:text-violet-400 underline"
              >
                Limpar busca e filtro
              </button>
            </p>
          ) : (
            <ul className="space-y-2 max-h-52 overflow-y-auto" aria-label="Meus textos salvos">
              {filteredMyTexts.map((item) => (
                <SavedTextRow
                  key={item.id}
                  item={item}
                  isMine
                  stats={statsByTitle[item.title]}
                  shareClasses={shareClasses}
                  sharingId={sharingId}
                  deletingId={deletingId}
                  onApply={handleApplySaved}
                  onEdit={handleStartEdit}
                  onDelete={handleDelete}
                  onShare={handleShare}
                />
              ))}
            </ul>
          )}

          {/* Textos da turma: treinar apenas — sem editar/excluir/compartilhar */}
          {sharedWithMe.length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-violet-600" />
                <h4 className="text-xs font-black text-neutral-900 dark:text-neutral-100">
                  Textos da turma
                </h4>
                <span className="text-[11px] font-bold text-neutral-500">
                  {sharedWithMe.length}
                </span>
              </div>
              <ul className="space-y-2 max-h-40 overflow-y-auto" aria-label="Textos da turma">
                {sharedWithMe.map((item) => (
                  <SavedTextRow
                    key={item.id}
                    item={item}
                    isMine={false}
                    stats={statsByTitle[item.title]}
                    shareClasses={[]}
                    sharingId={null}
                    deletingId={null}
                    onApply={handleApplySaved}
                    onEdit={() => {}}
                    onDelete={() => {}}
                    onShare={() => {}}
                  />
                ))}
              </ul>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default CustomTextModal
