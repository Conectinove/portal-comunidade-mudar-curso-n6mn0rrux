import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CourseBonusItem, CourseBonusType } from '@/types/community'
import {
  getCourseBonuses,
  saveCourseBonuses,
  generateTurboLessonContent,
} from '@/services/community'
import { downloadBonusHtml } from '@/lib/bonusExport'
import { toast } from 'sonner'
import {
  Gift,
  Plus,
  Trash2,
  FileText,
  FileSpreadsheet,
  LayoutTemplate,
  Users,
  ExternalLink,
  Edit2,
  Check,
  Sparkles,
  Video,
  CheckSquare,
  Code,
  Globe,
  RotateCcw,
  AlertCircle,
  Download,
  Loader2,
} from 'lucide-react'

interface CourseBonusModalProps {
  open: boolean
  onClose: () => void
  courseSlug?: string
  onBonusesUpdated?: (bonuses: CourseBonusItem[]) => void
}

const AI_FORMAT_OPTIONS: { type: CourseBonusType; label: string; icon: any }[] = [
  { type: 'PDF', label: 'PDF', icon: FileText },
  { type: 'Vídeo', label: 'Vídeo', icon: Video },
  { type: 'Documento', label: 'Documento', icon: FileText },
  { type: 'Template', label: 'Template', icon: LayoutTemplate },
  { type: 'Checklist', label: 'Checklist', icon: CheckSquare },
  { type: 'Embed', label: 'Embed', icon: Code },
  { type: 'Link Externo', label: 'Link Externo', icon: Globe },
]

const BONUS_TYPES: { type: CourseBonusType; label: string; icon: any }[] = [
  { type: 'PDF', label: 'E-book / Apostila PDF', icon: FileText },
  { type: 'Vídeo', label: 'Roteiro de Vídeo', icon: Video },
  { type: 'Documento', label: 'Documento Prático', icon: FileText },
  { type: 'Template', label: 'Template / Modelo Pronto', icon: LayoutTemplate },
  { type: 'Checklist', label: 'Checklist Operacional', icon: CheckSquare },
  { type: 'Embed', label: 'Embed / Widget Interativo', icon: Code },
  { type: 'Link Externo', label: 'Link / Recurso Externo', icon: Globe },
  { type: 'Planilha', label: 'Planilha (Excel / Sheets)', icon: FileSpreadsheet },
  { type: 'Comunidade', label: 'Comunidade / Suporte VIP', icon: Users },
  { type: 'Outro', label: 'Outro Recurso', icon: Gift },
]

export function CourseBonusModal({
  open,
  onClose,
  courseSlug = 'domine-informatica',
  onBonusesUpdated,
}: CourseBonusModalProps) {
  const [bonuses, setBonuses] = useState<CourseBonusItem[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  // Painel de IA Poderosa
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiFormat, setAiFormat] = useState<CourseBonusType>('PDF')
  const [generatingAi, setGeneratingAi] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const [isAuthExpired, setIsAuthExpired] = useState(false)

  // Modo de edição/adição de bônus individual manual
  const [editingBonus, setEditingBonus] = useState<CourseBonusItem | null>(null)
  const [isAddingNew, setIsAddingNew] = useState(false)

  // Formulário do item manual
  const [formTitle, setFormTitle] = useState('')
  const [formDesc, setFormDesc] = useState('')
  const [formType, setFormType] = useState<CourseBonusType>('PDF')
  const [formLink, setFormLink] = useState('')
  const [formBadge, setFormBadge] = useState('')
  const [formContent, setFormContent] = useState('')
  const [formEmbedCode, setFormEmbedCode] = useState('')

  useEffect(() => {
    if (open) {
      loadBonuses()
      setAiError(null)
      setIsAuthExpired(false)
    }
  }, [open, courseSlug])

  const loadBonuses = async () => {
    setLoading(true)
    try {
      const items = await getCourseBonuses(courseSlug)
      setBonuses(items)
    } catch {
      toast.error('Erro ao carregar bônus do curso')
    } finally {
      setLoading(false)
    }
  }

  // Gera material via IA Avançada e persiste no banco
  const handleGenerateAi = async () => {
    if (!aiPrompt.trim()) {
      toast.error('Descreva o que deseja gerar para o material de bônus')
      return
    }

    setGeneratingAi(true)
    setAiError(null)
    setIsAuthExpired(false)

    try {
      const result = await generateTurboLessonContent({
        lesson_title: aiPrompt.trim(),
        content_type: 'material',
        bonus_format: aiFormat,
        additional_context: `Formato específico requisitado: ${aiFormat}. Crie um bônus de alto valor com didática impecável no padrão do Método Conectinove.`,
      })

      const generatedContent = result.content || ''
      const promptTitle =
        aiPrompt.trim().length > 60 ? `${aiPrompt.trim().slice(0, 57)}...` : aiPrompt.trim()

      let badgeLabel = `${aiFormat} Exclusivo`
      if (aiFormat === 'PDF') badgeLabel = 'PDF Conectinove'
      if (aiFormat === 'Checklist') badgeLabel = 'Checklist Prático'
      if (aiFormat === 'Template') badgeLabel = 'Template Pronto'
      if (aiFormat === 'Vídeo') badgeLabel = 'Roteiro de Vídeo'
      if (aiFormat === 'Embed') badgeLabel = 'Widget Embed'
      if (aiFormat === 'Link Externo') badgeLabel = 'Link Útil'

      let initialLink = ''
      let embedCode = ''

      if (aiFormat === 'Embed') {
        const iframeMatch = generatedContent.match(/<iframe[\s\S]*?<\/iframe>/i)
        embedCode = iframeMatch
          ? iframeMatch[0]
          : `<iframe src="https://mudarcurso.com.br" width="100%" height="450" style="border:0; border-radius:12px;"></iframe>`
      } else if (aiFormat === 'Link Externo') {
        const linkMatch = generatedContent.match(/https?:\/\/[^\s)"]+/)
        initialLink = linkMatch ? linkMatch[0] : 'https://www.mudarcurso.com.br'
      }

      const newBonusItem: CourseBonusItem = {
        id: `bonus_ai_${Date.now()}`,
        title: promptTitle,
        description: generatedContent.slice(0, 160).replace(/[#*`_]/g, '') + '...',
        type: aiFormat,
        link: initialLink,
        badge: badgeLabel,
        active: true,
        content: generatedContent,
        embed_code: embedCode,
      }

      const updatedBonuses = [newBonusItem, ...bonuses]
      setBonuses(updatedBonuses)

      // Persistir imediatamente na coleção course_customizations
      await saveCourseBonuses(updatedBonuses, courseSlug)
      onBonusesUpdated?.(updatedBonuses)

      toast.success(`✨ Material (${aiFormat}) gerado com IA e salvo na lista de bônus!`)
      setAiPrompt('')
    } catch (err: any) {
      console.error('Erro na geração com IA:', err)
      if (
        err?.status === 401 ||
        err?.message?.includes('Autenticação') ||
        err?.message?.includes('401')
      ) {
        setIsAuthExpired(true)
        setAiError('Sessão expirada — faça login novamente para gerar com IA.')
        toast.error('Sessão expirada — faça login novamente')
      } else {
        setAiError(err?.message || 'Falha ao conectar com o serviço de IA. Tente novamente.')
        toast.error(err?.message || 'Erro ao gerar material com IA')
      }
    } finally {
      setGeneratingAi(false)
    }
  }

  const handleStartAdd = () => {
    setEditingBonus(null)
    setFormTitle('')
    setFormDesc('')
    setFormType('PDF')
    setFormLink('https://www.mudarcurso.com.br/planner-360.html?v=0')
    setFormBadge('PDF Exclusivo')
    setFormContent('')
    setFormEmbedCode('')
    setIsAddingNew(true)
  }

  const handleStartEdit = (item: CourseBonusItem) => {
    setEditingBonus(item)
    setFormTitle(item.title)
    setFormDesc(item.description)
    setFormType(item.type)
    setFormLink(item.link || '')
    setFormBadge(item.badge || '')
    setFormContent(item.content || '')
    setFormEmbedCode(item.embed_code || '')
    setIsAddingNew(true)
  }

  const handleCancelEdit = () => {
    setEditingBonus(null)
    setIsAddingNew(false)
  }

  const handleSaveItem = () => {
    if (!formTitle.trim()) {
      toast.error('Informe o título do bônus')
      return
    }

    if (editingBonus) {
      setBonuses((prev) =>
        prev.map((b) =>
          b.id === editingBonus.id
            ? {
                ...b,
                title: formTitle.trim(),
                description: formDesc.trim(),
                type: formType,
                link: formLink.trim(),
                badge: formBadge.trim(),
                content: formContent.trim() || undefined,
                embed_code: formEmbedCode.trim() || undefined,
              }
            : b,
        ),
      )
    } else {
      const newItem: CourseBonusItem = {
        id: `bonus_${Date.now()}`,
        title: formTitle.trim(),
        description: formDesc.trim(),
        type: formType,
        link: formLink.trim(),
        badge: formBadge.trim(),
        active: true,
        content: formContent.trim() || undefined,
        embed_code: formEmbedCode.trim() || undefined,
      }
      setBonuses((prev) => [newItem, ...prev])
    }

    setIsAddingNew(false)
    setEditingBonus(null)
    toast.success(editingBonus ? 'Bônus atualizado na lista!' : 'Bônus adicionado à lista!')
  }

  const handleDeleteItem = (id: string) => {
    setBonuses((prev) => prev.filter((b) => b.id !== id))
    toast.info('Bônus removido da lista')
  }

  const handleSaveAll = async () => {
    setSaving(true)
    try {
      await saveCourseBonuses(bonuses, courseSlug)
      toast.success('Bônus salvos com sucesso e visíveis para os alunos!')
      onBonusesUpdated?.(bonuses)
      onClose()
    } catch (err: any) {
      toast.error(err.message || 'Erro ao salvar bônus no banco')
    } finally {
      setSaving(false)
    }
  }

  const getTypeIcon = (type: CourseBonusType) => {
    switch (type) {
      case 'PDF':
        return <FileText className="h-4 w-4 text-rose-500" />
      case 'Vídeo':
        return <Video className="h-4 w-4 text-amber-500" />
      case 'Documento':
        return <FileText className="h-4 w-4 text-blue-500" />
      case 'Template':
        return <LayoutTemplate className="h-4 w-4 text-violet-500" />
      case 'Checklist':
        return <CheckSquare className="h-4 w-4 text-emerald-500" />
      case 'Embed':
        return <Code className="h-4 w-4 text-cyan-500" />
      case 'Link Externo':
        return <Globe className="h-4 w-4 text-sky-500" />
      case 'Planilha':
        return <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
      case 'Comunidade':
        return <Users className="h-4 w-4 text-fuchsia-500" />
      default:
        return <Gift className="h-4 w-4 text-pink-500" />
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto rounded-3xl border border-violet-200/80 bg-card p-6 text-card-foreground shadow-2xl backdrop-blur-md dark:border-violet-800/60 sm:p-7">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 text-violet-600 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800/50 shadow-2xs">
              <Gift className="h-4 w-4" />
            </div>
            <DialogTitle className="text-lg font-black tracking-tight flex items-center gap-2 text-foreground">
              <span>🎁 Materiais de Bônus — Edição Avançada</span>
            </DialogTitle>
          </div>
          <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
            Gere materiais didáticos instantaneamente com a IA Avançada ou cadastre bônus manuais
            para ficarem visíveis no player do curso para todos os alunos.
          </p>
        </DialogHeader>

        {/* ========================================================
            PAINEL: ✨ IA PODEROSA — GERAR MATERIAL (EXATO COMO O PRINT)
            ======================================================== */}
        <div className="rounded-2xl border border-violet-200/80 bg-gradient-to-b from-purple-50/60 to-violet-50/40 p-4 dark:border-violet-800/60 dark:from-purple-950/20 dark:to-violet-950/20 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            <h3 className="text-xs font-black tracking-tight text-foreground">
              IA Poderosa — Gerar Material
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <div className="sm:col-span-3">
              <Input
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !generatingAi) {
                    e.preventDefault()
                    void handleGenerateAi()
                  }
                }}
                disabled={generatingAi}
                placeholder="Ex: Checklist de higiene diária para cuidadores..."
                className="h-11 rounded-xl bg-background text-xs font-medium border-violet-200 dark:border-violet-800"
              />
            </div>

            <div className="sm:col-span-1">
              <div className="relative">
                <select
                  value={aiFormat}
                  onChange={(e) => setAiFormat(e.target.value as CourseBonusType)}
                  disabled={generatingAi}
                  className="w-full h-11 appearance-none rounded-xl border border-violet-200 bg-background px-3 pr-8 text-xs font-bold text-foreground focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800"
                >
                  {AI_FORMAT_OPTIONS.map((opt) => (
                    <option key={opt.type} value={opt.type}>
                      {opt.type === 'PDF' && '📄 '}
                      {opt.type === 'Vídeo' && '🎬 '}
                      {opt.type === 'Documento' && '📝 '}
                      {opt.type === 'Template' && '📋 '}
                      {opt.type === 'Checklist' && '✅ '}
                      {opt.type === 'Embed' && '🔗 '}
                      {opt.type === 'Link Externo' && '🌐 '}
                      {opt.label}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-muted-foreground">
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 20 20">
                    <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* BANNER DE ERRO / TENTAR DE NOVO / SESSÃO EXPIRADA */}
          {aiError && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-gradient-to-r from-violet-600/10 via-pink-600/10 to-rose-600/10 border border-pink-300 dark:border-pink-800 text-xs">
              <div className="flex items-center gap-2 text-foreground font-semibold">
                <AlertCircle className="h-4 w-4 text-pink-600 shrink-0" />
                <span>{aiError}</span>
              </div>
              <div className="flex items-center gap-2">
                {isAuthExpired ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      window.location.href = '/login?redirect=/comunidade/sala-de-aula'
                    }}
                    className="h-8 rounded-lg bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs"
                  >
                    Fazer Login Novamente
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => void handleGenerateAi()}
                    className="h-8 rounded-lg bg-gradient-to-r from-violet-600 to-pink-600 hover:opacity-90 text-white font-bold text-xs gap-1 shadow-xs"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Tentar de novo (↺)
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* BOTÃO PRINCIPAL DE GERAR COM IA */}
          <Button
            type="button"
            onClick={() => void handleGenerateAi()}
            disabled={generatingAi || !aiPrompt.trim()}
            className="w-full h-11 rounded-xl bg-gradient-to-r from-[#6f42c1] via-[#8540e7] to-[#b332dc] hover:opacity-95 text-white font-black text-xs sm:text-sm tracking-wide gap-2 shadow-md transition-all disabled:opacity-50"
          >
            {generatingAi ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Gerando {aiFormat} com IA Avançada...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>✨ Gerar com IA</span>
              </>
            )}
          </Button>
        </div>

        {/* MODO FORMULÁRIO (NOVO OU EDITAR ITEM MANUAL) */}
        {isAddingNew ? (
          <div className="space-y-4 pt-3 border-t border-violet-100 dark:border-violet-900/40">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-foreground">
                {editingBonus ? 'Editar Material de Bônus' : 'Novo Material de Bônus'}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleCancelEdit}
                className="text-xs font-bold"
              >
                Cancelar
              </Button>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">Título do Bônus *</Label>
              <Input
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Ex: Apostila Ilustrada de Atalhos do Windows"
                className="h-10 rounded-xl text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">Descrição</Label>
              <textarea
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                rows={2}
                placeholder="Explique o conteúdo e como o aluno pode aproveitar..."
                className="w-full rounded-xl border border-violet-200/80 bg-background p-2.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Formato / Tipo</Label>
                <select
                  value={formType}
                  onChange={(e) => setFormType(e.target.value as CourseBonusType)}
                  className="w-full h-10 rounded-xl border border-violet-200/80 bg-background px-3 text-xs font-medium text-foreground focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80"
                >
                  {BONUS_TYPES.map((bt) => (
                    <option key={bt.type} value={bt.type}>
                      {bt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Selo / Etiqueta</Label>
                <Input
                  value={formBadge}
                  onChange={(e) => setFormBadge(e.target.value)}
                  placeholder="Ex: PDF Exclusivo, Checklist"
                  className="h-10 rounded-xl text-xs"
                />
              </div>
            </div>

            {formType === 'Embed' ? (
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">
                  Código de Embed / iFrame
                </Label>
                <textarea
                  value={formEmbedCode}
                  onChange={(e) => setFormEmbedCode(e.target.value)}
                  rows={3}
                  placeholder='<iframe src="https://..." width="100%" height="400"></iframe>'
                  className="w-full rounded-xl border border-violet-200/80 bg-background p-2.5 text-xs font-mono text-foreground focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80"
                />
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">
                  Link de Acesso ou Download Externo (Opcional)
                </Label>
                <Input
                  value={formLink}
                  onChange={(e) => setFormLink(e.target.value)}
                  placeholder="https://... ou /comunidade/feed"
                  className="h-10 rounded-xl text-xs"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">
                Conteúdo Textual / Markdown Gerado (Opcional para download de PDF/HTML)
              </Label>
              <textarea
                value={formContent}
                onChange={(e) => setFormContent(e.target.value)}
                rows={4}
                placeholder="Cole ou edite o conteúdo em texto ou Markdown estruturado..."
                className="w-full rounded-xl border border-violet-200/80 bg-background p-2.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleCancelEdit}
                className="rounded-xl text-xs font-bold h-9"
              >
                Voltar
              </Button>
              <Button
                type="button"
                onClick={handleSaveItem}
                className="gradient-button rounded-xl text-xs font-black h-9 px-4"
              >
                <Check className="h-3.5 w-3.5 mr-1" />
                Salvar Item
              </Button>
            </div>
          </div>
        ) : (
          /* ========================================================
             LISTAGEM DOS MATERIAIS: 📦 Materiais (N)
             ======================================================== */
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                <span>📦</span>
                <span>Materiais ({bonuses.length})</span>
              </span>
              <Button
                type="button"
                size="sm"
                onClick={handleStartAdd}
                className="h-8 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold gap-1 shadow-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar Manual
              </Button>
            </div>

            {loading ? (
              <div className="py-8 text-center text-xs text-muted-foreground font-semibold flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-violet-600" />
                <span>Carregando materiais...</span>
              </div>
            ) : bonuses.length === 0 ? (
              <div className="p-8 text-center rounded-2xl border border-dashed border-violet-200 dark:border-violet-900/60 space-y-2">
                <Gift className="h-8 w-8 text-muted-foreground/60 mx-auto" />
                <p className="text-xs font-bold text-muted-foreground">
                  Nenhum material cadastrado ainda. Digite um tema acima e clique em "✨ Gerar com
                  IA"!
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleStartAdd}
                  className="rounded-xl text-xs font-bold"
                >
                  Cadastrar Manualmente
                </Button>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                {bonuses.map((bonus) => (
                  <div
                    key={bonus.id}
                    className="group relative flex items-center justify-between gap-2.5 min-h-[44px] px-3 py-1.5 rounded-xl border border-violet-100 dark:border-violet-900/40 bg-card hover:border-violet-300 dark:hover:border-violet-700 transition-all text-xs select-none shadow-2xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="h-7 w-7 rounded-lg bg-violet-50 dark:bg-violet-950/60 flex items-center justify-center shrink-0 border border-violet-100 dark:border-violet-900/40">
                        {getTypeIcon(bonus.type)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <strong
                            className="text-foreground truncate font-bold text-xs tracking-tight"
                            title={bonus.title}
                          >
                            {bonus.title}
                          </strong>
                          <span className="text-[8.5px] font-black bg-pink-100 text-pink-700 dark:bg-pink-950/70 dark:text-pink-300 px-1.5 py-0.1 rounded shrink-0 border border-pink-200/50 dark:border-pink-900/50">
                            {bonus.badge || bonus.type}
                          </span>
                        </div>
                        {bonus.description && (
                          <p className="text-[10px] text-muted-foreground truncate leading-tight mt-0.5">
                            {bonus.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      {bonus.content && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => downloadBonusHtml(bonus)}
                          className="h-7 px-2 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-[11px] font-bold gap-1"
                          title="Baixar HTML / PDF"
                        >
                          <Download className="h-3 w-3" />
                          <span className="hidden sm:inline">Baixar</span>
                        </Button>
                      )}
                      {bonus.link && (
                        <a
                          href={bonus.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 h-7 px-2 rounded-lg text-violet-600 hover:text-violet-700 hover:bg-violet-50 dark:hover:bg-violet-950/40 text-[11px] font-bold"
                          title="Abrir link de acesso"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span className="hidden sm:inline">Link</span>
                        </a>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleStartEdit(bonus)}
                        className="h-7 w-7 p-0 rounded-lg text-muted-foreground hover:text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/50"
                        title="Editar bônus"
                      >
                        <Edit2 className="h-3 w-3" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteItem(bonus.id)}
                        className="h-7 w-7 p-0 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        title="Excluir bônus"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <DialogFooter className="pt-4 border-t border-violet-100 dark:border-violet-900/50 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="rounded-xl h-10 text-xs font-bold"
          >
            Fechar
          </Button>
          <Button
            type="button"
            onClick={handleSaveAll}
            disabled={saving}
            className="gradient-button rounded-xl h-10 text-xs font-black shadow-md px-5"
          >
            {saving ? 'Salvando...' : 'Salvar Alterações'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
