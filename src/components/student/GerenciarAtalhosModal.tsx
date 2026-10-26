import { useState } from 'react'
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
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import {
  GraduationCap,
  Layers,
  BookOpen,
  Award,
  Users,
  Keyboard,
  Sparkles,
  Compass,
  Briefcase,
  Bookmark,
  Trophy,
  FolderKanban,
  FileText,
  User,
  Plus,
  Trash2,
  Pencil,
  MoveUp,
  MoveDown,
  GripVertical,
  Upload,
  Download,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  RotateCcw,
} from 'lucide-react'
import type { StudentShortcutItem } from '@/services/studentPortal'

export const AVAILABLE_SHORTCUT_ICONS = [
  { id: 'GraduationCap', label: 'Capelo / Formatura', icon: GraduationCap },
  { id: 'Layers', label: 'Camadas / Trilhas', icon: Layers },
  { id: 'BookOpen', label: 'Livro Aberto', icon: BookOpen },
  { id: 'Award', label: 'Troféu / Certificado', icon: Award },
  { id: 'Users', label: 'Comunidade / Membros', icon: Users },
  { id: 'Keyboard', label: 'Teclado / Typing Lab', icon: Keyboard },
  { id: 'Sparkles', label: 'Brilho / Especial', icon: Sparkles },
  { id: 'Compass', label: 'Bússola / Carreiras', icon: Compass },
  { id: 'Briefcase', label: 'Maleta / Estágio', icon: Briefcase },
  { id: 'Bookmark', label: 'Recursos Salvos', icon: Bookmark },
  { id: 'Trophy', label: 'Ranking / Conquistas', icon: Trophy },
  { id: 'FolderKanban', label: 'Portfólio / Projetos', icon: FolderKanban },
  { id: 'FileText', label: 'Documento / Avaliação', icon: FileText },
  { id: 'User', label: 'Perfil / Conta', icon: User },
]

export const PRESET_COLORS = [
  { label: 'Violeta', value: '#7c3aed' },
  { label: 'Índigo', value: '#6366f1' },
  { label: 'Rosa', value: '#ec4899' },
  { label: 'Âmbar', value: '#f59e0b' },
  { label: 'Esmeralda', value: '#10b981' },
  { label: 'Azul', value: '#3b82f6' },
  { label: 'Vermelho', value: '#ef4444' },
  { label: 'Roxo', value: '#8b5cf6' },
]

interface GerenciarAtalhosModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  shortcuts: StudentShortcutItem[]
  isAdminMaster: boolean
  onSaveShortcuts: (updated: StudentShortcutItem[]) => Promise<void>
  onSaveMasterShortcuts?: (masterList: StudentShortcutItem[]) => Promise<void>
}

export function renderShortcutIcon(iconName: string, className = 'h-5 w-5', customColor?: string) {
  const style = customColor ? { color: customColor } : undefined
  switch (iconName) {
    case 'GraduationCap':
      return <GraduationCap className={className} style={style} />
    case 'Layers':
      return <Layers className={className} style={style} />
    case 'BookOpen':
      return <BookOpen className={className} style={style} />
    case 'Award':
      return <Award className={className} style={style} />
    case 'Users':
      return <Users className={className} style={style} />
    case 'Keyboard':
      return <Keyboard className={className} style={style} />
    case 'Compass':
      return <Compass className={className} style={style} />
    case 'Briefcase':
      return <Briefcase className={className} style={style} />
    case 'Bookmark':
      return <Bookmark className={className} style={style} />
    case 'Trophy':
      return <Trophy className={className} style={style} />
    case 'FolderKanban':
      return <FolderKanban className={className} style={style} />
    case 'FileText':
      return <FileText className={className} style={style} />
    case 'User':
      return <User className={className} style={style} />
    case 'Sparkles':
    default:
      return <Sparkles className={className} style={style} />
  }
}

export function GerenciarAtalhosModal({
  open,
  onOpenChange,
  shortcuts,
  isAdminMaster,
  onSaveShortcuts,
  onSaveMasterShortcuts,
}: GerenciarAtalhosModalProps) {
  const { toast } = useToast()
  const [activeTab, setActiveTab] = useState<'lista' | 'novo' | 'importar'>('lista')
  const [localShortcuts, setLocalShortcuts] = useState<StudentShortcutItem[]>(shortcuts)

  // Drag-and-drop state
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)

  // Form de edição ou criação
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    title: '',
    path: '',
    icon: 'GraduationCap',
    color: '#7c3aed',
    isExternal: false,
    enabled: true,
  })

  // Importação JSON
  const [importJsonText, setImportJsonText] = useState('')
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append')
  const [saving, setSaving] = useState(false)

  // Sincronizar ao abrir
  useState(() => {
    setLocalShortcuts(shortcuts)
  })

  const resetForm = () => {
    setEditingId(null)
    setFormData({
      title: '',
      path: '',
      icon: 'GraduationCap',
      color: '#7c3aed',
      isExternal: false,
      enabled: true,
    })
  }

  const handleStartEdit = (sc: StudentShortcutItem) => {
    setEditingId(sc.id)
    setFormData({
      title: sc.title,
      path: sc.path,
      icon: sc.icon || 'GraduationCap',
      color: sc.color || '#7c3aed',
      isExternal: !!sc.isExternal,
      enabled: sc.enabled,
    })
    setActiveTab('novo')
  }

  const handleToggleShortcut = (id: string) => {
    setLocalShortcuts((prev) => prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)))
  }

  const handleDeleteShortcut = (id: string) => {
    setLocalShortcuts((prev) => prev.filter((s) => s.id !== id))
    toast({ title: 'Atalho removido da lista' })
  }

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const target = direction === 'up' ? index - 1 : index + 1
    if (target < 0 || target >= localShortcuts.length) return
    const updated = [...localShortcuts]
    const temp = updated[index]
    updated[index] = updated[target]
    updated[target] = temp
    const reindexed = updated.map((item, idx) => ({ ...item, order: idx + 1 }))
    setLocalShortcuts(reindexed)
  }

  // HTML5 Drag and drop handlers
  const handleDragStart = (index: number) => {
    setDraggedIndex(index)
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (dragOverIndex !== index) {
      setDragOverIndex(index)
    }
  }

  const handleDrop = (index: number) => {
    if (draggedIndex === null || draggedIndex === index) {
      setDraggedIndex(null)
      setDragOverIndex(null)
      return
    }

    const updated = [...localShortcuts]
    const [removed] = updated.splice(draggedIndex, 1)
    updated.splice(index, 0, removed)

    const reindexed = updated.map((item, idx) => ({ ...item, order: idx + 1 }))
    setLocalShortcuts(reindexed)
    setDraggedIndex(null)
    setDragOverIndex(null)
  }

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim() || !formData.path.trim()) {
      toast({ title: 'Preencha título e rota/destino', variant: 'destructive' })
      return
    }

    if (editingId) {
      // Edição
      setLocalShortcuts((prev) =>
        prev.map((s) =>
          s.id === editingId
            ? {
                ...s,
                title: formData.title.trim(),
                path: formData.path.trim(),
                icon: formData.icon,
                color: formData.color,
                isExternal: formData.isExternal,
                enabled: formData.enabled,
              }
            : s,
        ),
      )
      toast({ title: 'Atalho atualizado com sucesso!' })
    } else {
      // Criação de novo atalho
      const newId = `sc-${Date.now()}`
      const newShortcut: StudentShortcutItem = {
        id: newId,
        title: formData.title.trim(),
        path: formData.path.trim(),
        icon: formData.icon,
        color: formData.color,
        isExternal: formData.isExternal,
        enabled: formData.enabled,
        order: localShortcuts.length + 1,
      }
      setLocalShortcuts((prev) => [...prev, newShortcut])
      toast({ title: 'Novo atalho criado!' })
    }

    resetForm()
    setActiveTab('lista')
  }

  // Importar JSON
  const handleImportJson = () => {
    if (!importJsonText.trim()) {
      toast({ title: 'Cole o JSON de atalhos para importar', variant: 'destructive' })
      return
    }

    try {
      const parsed = JSON.parse(importJsonText.trim())
      if (!Array.isArray(parsed)) {
        throw new Error('O JSON deve ser uma lista (array) de atalhos.')
      }

      const formatted: StudentShortcutItem[] = parsed.map((item: any, idx: number) => ({
        id: item.id || `sc-import-${Date.now()}-${idx}`,
        title: String(item.title || item.titulo || `Atalho ${idx + 1}`),
        path: String(item.path || item.rota || item.url || '/aluno'),
        icon: String(item.icon || item.icone || 'Sparkles'),
        color: item.color || item.cor || '#7c3aed',
        isExternal: Boolean(item.isExternal ?? item.externo),
        enabled: item.enabled !== false,
        order: item.order || idx + 1,
      }))

      if (importMode === 'replace') {
        const reindexed = formatted.map((it, idx) => ({ ...it, order: idx + 1 }))
        setLocalShortcuts(reindexed)
        toast({ title: `${reindexed.length} atalho(s) importados (substituição)!` })
      } else {
        const startOrder = localShortcuts.length
        const reindexed = formatted.map((it, idx) => ({ ...it, order: startOrder + idx + 1 }))
        setLocalShortcuts((prev) => [...prev, ...reindexed])
        toast({ title: `${reindexed.length} atalho(s) adicionados com sucesso!` })
      }

      setImportJsonText('')
      setActiveTab('lista')
    } catch (err: any) {
      toast({
        title: 'Erro ao importar JSON',
        description: err?.message || 'Formato JSON inválido.',
        variant: 'destructive',
      })
    }
  }

  // Exemplo de JSON para colar
  const handleLoadSampleJson = () => {
    const sample = [
      {
        title: 'Central de Empregos',
        path: '/comunidade/carreiras',
        icon: 'Briefcase',
        color: '#3b82f6',
        enabled: true,
      },
      {
        title: 'Material Extra Conectinove',
        path: '/comunidade/materiais',
        icon: 'Bookmark',
        color: '#f59e0b',
        enabled: true,
      },
      {
        title: 'Ajuda no WhatsApp',
        path: 'https://wa.me/5569992680811',
        icon: 'Sparkles',
        color: '#10b981',
        isExternal: true,
        enabled: true,
      },
    ]
    setImportJsonText(JSON.stringify(sample, null, 2))
  }

  const handleExportJson = () => {
    const dataStr = JSON.stringify(localShortcuts, null, 2)
    const blob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `atalhos-portal-aluno-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast({ title: 'Exportação concluída!' })
  }

  // Concluir e Salvar
  const handleFinalSave = async () => {
    setSaving(true)
    try {
      await onSaveShortcuts(localShortcuts)
      if (isAdminMaster && onSaveMasterShortcuts) {
        await onSaveMasterShortcuts(localShortcuts)
      }
      toast({
        title: 'Atalhos salvos com sucesso! 🚀',
        description: isAdminMaster
          ? 'Preferências atualizadas no seu perfil e salvas no catálogo mestre global.'
          : 'Preferências salvas no seu perfil com sucesso.',
      })
      onOpenChange(false)
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar atalhos',
        description: err?.message || 'Falha na gravação.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col rounded-3xl border-violet-200 dark:border-zinc-800 p-0">
        <DialogHeader className="p-6 pb-3 border-b border-violet-100 dark:border-zinc-800 bg-gradient-to-r from-violet-500/10 via-fuchsia-500/5 to-transparent">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-600 text-white font-black shadow-sm">
                📌
              </div>
              <div>
                <DialogTitle className="text-lg font-black text-foreground">
                  Gerenciar Atalhos do Portal
                </DialogTitle>
                <p className="text-xs text-muted-foreground">
                  Reordene, ative/desative, crie, edite e importe atalhos em lote.
                </p>
              </div>
            </div>

            {isAdminMaster && (
              <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 font-extrabold text-[10px]">
                Admin Master: Edita, Cria, Exclui & Importa
              </Badge>
            )}
          </div>

          {/* Abas */}
          <div className="flex items-center justify-between gap-2 mt-4">
            <Tabs
              value={activeTab}
              onValueChange={(v) => {
                if (v === 'novo' && editingId) {
                  // mantém edição
                } else if (v === 'novo') {
                  resetForm()
                }
                setActiveTab(v as any)
              }}
              className="w-full"
            >
              <TabsList className="grid grid-cols-3 bg-violet-100/60 dark:bg-zinc-800/80 rounded-xl p-1">
                <TabsTrigger
                  value="lista"
                  className="text-xs font-bold rounded-lg data-[state=active]:bg-white data-[state=active]:text-violet-700 shadow-2xs"
                >
                  Lista ({localShortcuts.length})
                </TabsTrigger>
                <TabsTrigger
                  value="novo"
                  className="text-xs font-bold rounded-lg data-[state=active]:bg-white data-[state=active]:text-violet-700 shadow-2xs"
                >
                  {editingId ? 'Editar Atalho' : '+ Novo Atalho'}
                </TabsTrigger>
                <TabsTrigger
                  value="importar"
                  className="text-xs font-bold rounded-lg data-[state=active]:bg-white data-[state=active]:text-violet-700 shadow-2xs"
                >
                  📥 Importar / Exportar
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* TAB 1: LISTA REORDENÁVEL (DRAG-AND-DROP + TOUCH UP/DOWN) */}
          {activeTab === 'lista' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold px-1">
                <span>
                  💡 Arraste com o ícone <GripVertical className="inline h-3 w-3" /> ou use os
                  botões <MoveUp className="inline h-3 w-3" />{' '}
                  <MoveDown className="inline h-3 w-3" /> para organizar.
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    resetForm()
                    setActiveTab('novo')
                  }}
                  className="h-7 text-xs font-bold border-violet-200 text-violet-700 hover:bg-violet-50"
                >
                  <Plus className="h-3 w-3 mr-1" />
                  Criar Atalho
                </Button>
              </div>

              {localShortcuts.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-violet-200 rounded-2xl dark:border-zinc-800 space-y-2">
                  <p className="text-sm font-bold text-zinc-500">Nenhum atalho cadastrado.</p>
                  <Button
                    size="sm"
                    onClick={() => {
                      resetForm()
                      setActiveTab('novo')
                    }}
                    className="bg-violet-600 text-white"
                  >
                    Adicionar o primeiro
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  {localShortcuts.map((sc, index) => {
                    const isDragging = draggedIndex === index
                    const isOver = dragOverIndex === index
                    return (
                      <div
                        key={sc.id}
                        draggable
                        onDragStart={() => handleDragStart(index)}
                        onDragOver={(e) => handleDragOver(e, index)}
                        onDrop={() => handleDrop(index)}
                        className={`flex items-center justify-between p-3 rounded-2xl border transition-all duration-150 ${
                          sc.enabled
                            ? 'bg-white border-violet-200/90 dark:bg-zinc-900 dark:border-zinc-800 shadow-2xs'
                            : 'bg-zinc-50 border-zinc-200 opacity-60 dark:bg-zinc-950 dark:border-zinc-900'
                        } ${isDragging ? 'opacity-30 border-dashed border-violet-500' : ''} ${
                          isOver ? 'border-t-2 border-t-violet-600 scale-[1.01]' : ''
                        }`}
                      >
                        {/* Drag Handle & Info */}
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <button
                            type="button"
                            aria-label="Arrastar para reordenar"
                            className="cursor-grab active:cursor-grabbing text-zinc-400 hover:text-violet-600 p-1"
                          >
                            <GripVertical className="h-4 w-4" />
                          </button>

                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-2xs"
                            style={{
                              backgroundColor: `${sc.color || '#7c3aed'}15`,
                              color: sc.color || '#7c3aed',
                            }}
                          >
                            {renderShortcutIcon(sc.icon, 'h-4 w-4', sc.color)}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <h4
                                className={`text-xs font-black truncate ${
                                  sc.enabled
                                    ? 'text-zinc-900 dark:text-zinc-100'
                                    : 'text-zinc-400 line-through'
                                }`}
                              >
                                {sc.title}
                              </h4>
                              {sc.isExternal && (
                                <Badge
                                  variant="outline"
                                  className="text-[9px] font-bold py-0 h-4 border-blue-300 text-blue-600"
                                >
                                  Externo
                                </Badge>
                              )}
                            </div>
                            <p className="text-[11px] text-zinc-400 truncate font-mono">
                              {sc.path}
                            </p>
                          </div>
                        </div>

                        {/* Controles de Ação: Switch + Subir/Descer + Editar + Excluir */}
                        <div className="flex items-center gap-2 shrink-0 pl-2">
                          {/* Botões Touch de Subir/Descer */}
                          <div className="flex items-center border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden bg-zinc-50 dark:bg-zinc-900">
                            <button
                              type="button"
                              aria-label="Subir"
                              disabled={index === 0}
                              onClick={() => handleMove(index, 'up')}
                              className="p-1.5 text-zinc-500 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-zinc-800 disabled:opacity-30 disabled:hover:bg-transparent"
                            >
                              <MoveUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Descer"
                              disabled={index === localShortcuts.length - 1}
                              onClick={() => handleMove(index, 'down')}
                              className="p-1.5 text-zinc-500 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-zinc-800 disabled:opacity-30 disabled:hover:bg-transparent border-l border-zinc-200 dark:border-zinc-800"
                            >
                              <MoveDown className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <Switch
                            checked={sc.enabled}
                            onCheckedChange={() => handleToggleShortcut(sc.id)}
                            aria-label="Ativar ou desativar atalho"
                          />

                          {/* Editar */}
                          <button
                            type="button"
                            onClick={() => handleStartEdit(sc)}
                            className="p-1.5 text-zinc-400 hover:text-violet-600 hover:bg-violet-50 rounded-lg dark:hover:bg-zinc-800"
                            title="Editar"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>

                          {/* Excluir (Admin Master ou criados) */}
                          <button
                            type="button"
                            onClick={() => handleDeleteShortcut(sc.id)}
                            className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg dark:hover:bg-red-950/40"
                            title="Excluir"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: FORMULÁRIO DE CRIAR / EDITAR ATALHO */}
          {activeTab === 'novo' && (
            <form onSubmit={handleSaveForm} className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-violet-100 dark:border-zinc-800">
                <h4 className="text-sm font-black text-foreground">
                  {editingId ? 'Editar Atalho Existente' : 'Cadastrar Novo Atalho'}
                </h4>
                {editingId && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={resetForm}
                    className="h-7 text-xs font-bold text-zinc-500"
                  >
                    Cancelar edição
                  </Button>
                )}
              </div>

              <div>
                <Label htmlFor="sc-title" className="text-xs font-bold">
                  Título do Atalho *
                </Label>
                <Input
                  id="sc-title"
                  placeholder="Ex: Minha Sala VIP, Materiais, WhatsApp..."
                  value={formData.title}
                  onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="sc-path" className="text-xs font-bold">
                  Destino / Rota interna ou Link Externo *
                </Label>
                <Input
                  id="sc-path"
                  placeholder="Ex: /aluno?tab=jornada ou https://wa.me/..."
                  value={formData.path}
                  onChange={(e) => {
                    const val = e.target.value
                    const isExt = val.startsWith('http://') || val.startsWith('https://')
                    setFormData((p) => ({ ...p, path: val, isExternal: isExt }))
                  }}
                  required
                  className="mt-1 font-mono text-xs"
                />
                <p className="text-[11px] text-muted-foreground mt-1">
                  Rotas internas permanecem dentro da plataforma (ex: /aluno?tab=trilhas).
                </p>
              </div>

              {/* Escolha do Ícone */}
              <div>
                <Label className="text-xs font-bold">Ícone Representativo</Label>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 mt-2">
                  {AVAILABLE_SHORTCUT_ICONS.map((item) => {
                    const IconComp = item.icon
                    const isSelected = formData.icon === item.id
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setFormData((p) => ({ ...p, icon: item.id }))}
                        className={`flex flex-col items-center justify-center p-2.5 rounded-xl border transition ${
                          isSelected
                            ? 'border-violet-600 bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300 font-black shadow-xs'
                            : 'border-zinc-200 hover:border-violet-300 text-zinc-600 dark:border-zinc-800 dark:text-zinc-400'
                        }`}
                        title={item.label}
                      >
                        <IconComp className="h-5 w-5 mb-1" />
                        <span className="text-[9px] truncate max-w-full">{item.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Escolha da Cor de Destaque */}
              <div>
                <Label className="text-xs font-bold">Cor de Destaque</Label>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  {PRESET_COLORS.map((clr) => (
                    <button
                      key={clr.value}
                      type="button"
                      onClick={() => setFormData((p) => ({ ...p, color: clr.value }))}
                      className={`h-7 w-7 rounded-xl border-2 transition ${
                        formData.color === clr.value
                          ? 'border-zinc-900 dark:border-white scale-110 shadow-sm'
                          : 'border-transparent hover:scale-105'
                      }`}
                      style={{ backgroundColor: clr.value }}
                      title={clr.label}
                    />
                  ))}
                  <Input
                    type="color"
                    value={formData.color}
                    onChange={(e) => setFormData((p) => ({ ...p, color: e.target.value }))}
                    className="h-8 w-14 p-1 cursor-pointer rounded-xl ml-2"
                  />
                </div>
              </div>

              {/* Configurações adicionais */}
              <div className="flex flex-col sm:flex-row gap-4 pt-2">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold">
                  <Switch
                    checked={formData.isExternal}
                    onCheckedChange={(val) => setFormData((p) => ({ ...p, isExternal: val }))}
                  />
                  <span>Abrir em nova aba (Link externo)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold">
                  <Switch
                    checked={formData.enabled}
                    onCheckedChange={(val) => setFormData((p) => ({ ...p, enabled: val }))}
                  />
                  <span>Atalho ativo na tela</span>
                </label>
              </div>

              {/* Preview do Card */}
              <div className="pt-3 border-t border-violet-100 dark:border-zinc-800">
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  Pré-visualização do Card
                </p>
                <div className="flex items-center justify-between rounded-xl border border-violet-200 bg-white p-3.5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900 max-w-sm">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex h-8 w-8 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: `${formData.color}20`,
                        color: formData.color,
                      }}
                    >
                      {renderShortcutIcon(formData.icon, 'h-4 w-4', formData.color)}
                    </div>
                    <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                      {formData.title || 'Título do Atalho'}
                    </span>
                  </div>
                  {formData.isExternal && <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    resetForm()
                    setActiveTab('lista')
                  }}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  className="bg-violet-600 text-white hover:bg-violet-700 font-bold"
                >
                  {editingId ? 'Salvar Alterações' : 'Adicionar à Lista'}
                </Button>
              </div>
            </form>
          )}

          {/* TAB 3: IMPORTAR / EXPORTAR EM LOTE (JSON) */}
          {activeTab === 'importar' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-violet-200 bg-violet-50/60 p-4 dark:border-violet-900 dark:bg-violet-950/30">
                <h4 className="text-xs font-black text-violet-900 dark:text-violet-300 flex items-center gap-1.5 uppercase tracking-wider">
                  <Upload className="h-4 w-4" />
                  Importar atalhos em lote (JSON)
                </h4>
                <p className="text-xs text-violet-700 dark:text-violet-400 mt-1">
                  Cole uma lista de atalhos no formato JSON para acrescentar ou substituir os
                  atalhos existentes de uma só vez.
                </p>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 text-xs font-bold">
                  <span>Modo de importação:</span>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'append'}
                      onChange={() => setImportMode('append')}
                      className="text-violet-600"
                    />
                    <span>Acrescentar aos existentes</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-red-600">
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'replace'}
                      onChange={() => setImportMode('replace')}
                    />
                    <span>Substituir todos</span>
                  </label>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleLoadSampleJson}
                  className="h-7 text-xs font-bold text-violet-600 hover:bg-violet-50"
                >
                  Carregar Exemplo
                </Button>
              </div>

              <div>
                <Label htmlFor="json-input" className="text-xs font-bold">
                  Conteúdo JSON
                </Label>
                <Textarea
                  id="json-input"
                  placeholder='[
  {
    "title": "Central de Ajuda",
    "path": "/comunidade/materiais",
    "icon": "Bookmark",
    "color": "#f59e0b",
    "enabled": true
  }
]'
                  rows={8}
                  value={importJsonText}
                  onChange={(e) => setImportJsonText(e.target.value)}
                  className="mt-1 font-mono text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-violet-100 dark:border-zinc-800">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleExportJson}
                  className="text-xs font-bold border-violet-200 text-violet-700 hover:bg-violet-50"
                >
                  <Download className="mr-1.5 h-3.5 w-3.5" />
                  Exportar Backup em JSON
                </Button>

                <Button
                  type="button"
                  size="sm"
                  onClick={handleImportJson}
                  disabled={!importJsonText.trim()}
                  className="bg-violet-600 text-white hover:bg-violet-700 font-bold"
                >
                  <Upload className="mr-1.5 h-3.5 w-3.5" />
                  Processar Importação
                </Button>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="p-4 border-t border-violet-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 flex flex-row items-center justify-between sm:justify-between">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Fechar
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={handleFinalSave}
            disabled={saving}
            className="bg-violet-600 text-white hover:bg-violet-700 font-extrabold shadow-sm shadow-violet-500/20"
          >
            {saving ? 'Gravando no banco...' : 'Salvar Alterações'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
