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
import { getCourseBonuses, saveCourseBonuses } from '@/services/community'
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
} from 'lucide-react'

interface CourseBonusModalProps {
  open: boolean
  onClose: () => void
  courseSlug?: string
  onBonusesUpdated?: (bonuses: CourseBonusItem[]) => void
}

const BONUS_TYPES: { type: CourseBonusType; label: string; icon: any }[] = [
  { type: 'PDF', label: 'E-book / Apostila PDF', icon: FileText },
  { type: 'Planilha', label: 'Planilha (Excel / Sheets)', icon: FileSpreadsheet },
  { type: 'Template', label: 'Template / Modelo Pronto', icon: LayoutTemplate },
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

  // Modo de edição/adição de bônus individual
  const [editingBonus, setEditingBonus] = useState<CourseBonusItem | null>(null)
  const [isAddingNew, setIsAddingNew] = useState(false)

  // Formulário do item
  const [formTitle, setFormTitle] = useState('')
  const [formDesc, setFormDesc] = useState('')
  const [formType, setFormType] = useState<CourseBonusType>('PDF')
  const [formLink, setFormLink] = useState('')
  const [formBadge, setFormBadge] = useState('')

  useEffect(() => {
    if (open) {
      loadBonuses()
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

  const handleStartAdd = () => {
    setEditingBonus(null)
    setFormTitle('')
    setFormDesc('')
    setFormType('PDF')
    setFormLink('https://www.mudarcurso.com.br/planner-360.html?v=0')
    setFormBadge('PDF Exclusivo')
    setIsAddingNew(true)
  }

  const handleStartEdit = (item: CourseBonusItem) => {
    setEditingBonus(item)
    setFormTitle(item.title)
    setFormDesc(item.description)
    setFormType(item.type)
    setFormLink(item.link)
    setFormBadge(item.badge || '')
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
      // Atualizar existente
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
              }
            : b,
        ),
      )
    } else {
      // Novo bônus
      const newItem: CourseBonusItem = {
        id: `bonus_${Date.now()}`,
        title: formTitle.trim(),
        description: formDesc.trim(),
        type: formType,
        link: formLink.trim(),
        badge: formBadge.trim(),
        active: true,
      }
      setBonuses((prev) => [...prev, newItem])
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
      case 'Planilha':
        return <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
      case 'Template':
        return <LayoutTemplate className="h-4 w-4 text-violet-500" />
      case 'Comunidade':
        return <Users className="h-4 w-4 text-sky-500" />
      default:
        return <Gift className="h-4 w-4 text-fuchsia-500" />
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto rounded-3xl border border-violet-200/80 bg-card p-6 text-card-foreground shadow-2xl backdrop-blur-md dark:border-violet-800/60 sm:p-7">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 text-violet-600 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800/50 shadow-2xs">
              <Gift className="h-4 w-4" />
            </div>
            <DialogTitle className="text-lg font-black tracking-tight flex items-center gap-2 text-foreground">
              <span>🎁 Definir Bônus e Materiais de Apoio</span>
            </DialogTitle>
          </div>
          <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
            Cadastre os bônus exclusivos que aparecem dentro do player do curso para os alunos
            baixarem ou acessarem (apostilas em PDF, planilhas, modelos prontos e grupos VIP).
          </p>
        </DialogHeader>

        {/* MODO FORMULÁRIO (NOVO OU EDITAR ITEM) */}
        {isAddingNew ? (
          <div className="space-y-4 pt-3 border-t border-violet-100 dark:border-violet-900/40">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-foreground">
                {editingBonus ? 'Editar Bônus' : 'Novo Bônus'}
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
                <Label className="text-xs font-bold text-foreground">Tipo de Bônus</Label>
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
                  placeholder="Ex: PDF Exclusivo, Grátis"
                  className="h-10 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">
                Link de Acesso ou Download
              </Label>
              <Input
                value={formLink}
                onChange={(e) => setFormLink(e.target.value)}
                placeholder="https://... ou /comunidade/feed"
                className="h-10 rounded-xl text-xs"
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
          /* LISTAGEM DOS BÔNUS */
          <div className="space-y-4 pt-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-foreground">
                Bônus Cadastrados ({bonuses.length})
              </span>
              <Button
                type="button"
                size="sm"
                onClick={handleStartAdd}
                className="h-8 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold gap-1 shadow-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar Bônus
              </Button>
            </div>

            {loading ? (
              <div className="py-8 text-center text-xs text-muted-foreground font-semibold">
                Carregando bônus...
              </div>
            ) : bonuses.length === 0 ? (
              <div className="p-8 text-center rounded-2xl border border-dashed border-violet-200 dark:border-violet-900/60 space-y-2">
                <Gift className="h-8 w-8 text-muted-foreground/60 mx-auto" />
                <p className="text-xs font-bold text-muted-foreground">
                  Nenhum bônus cadastrado ainda para este curso.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleStartAdd}
                  className="rounded-xl text-xs font-bold"
                >
                  Cadastrar Primeiro Bônus
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {bonuses.map((bonus) => (
                  <div
                    key={bonus.id}
                    className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card hover:border-violet-300 transition-all flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="flex items-start gap-3 truncate">
                      <div className="h-9 w-9 rounded-xl bg-violet-50 dark:bg-violet-950/60 flex items-center justify-center shrink-0 border border-violet-100 dark:border-violet-900/40">
                        {getTypeIcon(bonus.type)}
                      </div>
                      <div className="space-y-1 truncate">
                        <div className="flex items-center gap-2">
                          <strong className="text-foreground truncate font-bold">
                            {bonus.title}
                          </strong>
                          {bonus.badge && (
                            <span className="text-[10px] font-black bg-pink-100 text-pink-700 dark:bg-pink-950/70 dark:text-pink-300 px-2 py-0.5 rounded-full shrink-0">
                              {bonus.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground line-clamp-1">
                          {bonus.description}
                        </p>
                        {bonus.link && (
                          <a
                            href={bonus.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] text-violet-600 dark:text-violet-400 hover:underline font-bold"
                          >
                            <ExternalLink className="h-2.5 w-2.5" />
                            Acessar link
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleStartEdit(bonus)}
                        className="h-8 w-8 p-0 rounded-lg text-muted-foreground hover:text-foreground"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteItem(bonus.id)}
                        className="h-8 w-8 p-0 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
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
