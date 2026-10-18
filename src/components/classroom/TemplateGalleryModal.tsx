import React, { useEffect, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Sparkles,
  BookOpen,
  Layers,
  Check,
  Trash2,
  Clock,
  FlaskConical,
  HelpCircle,
  Video,
  FileText,
  Search,
  Download,
  Upload,
  Edit,
  Lock,
} from 'lucide-react'
import {
  listLessonTemplates,
  listModuleTemplates,
  createLessonTemplate,
  createModuleTemplate,
  deleteLessonTemplate,
  deleteModuleTemplate,
  type LessonTemplateRecord,
  type ModuleTemplateRecord,
} from '@/services/templatesService'
import { LessonTemplateEditorModal } from '@/components/classroom/LessonTemplateEditorModal'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/hooks/use-toast'

interface TemplateGalleryModalProps {
  open: boolean
  mode: 'lesson' | 'module'
  onClose: () => void
  onSelectLessonTemplate?: (template: LessonTemplateRecord) => void
  onSelectModuleTemplate?: (template: ModuleTemplateRecord) => void
  onCreateBlank?: () => void
}

export const TemplateGalleryModal: React.FC<TemplateGalleryModalProps> = ({
  open,
  mode,
  onClose,
  onSelectLessonTemplate,
  onSelectModuleTemplate,
  onCreateBlank,
}) => {
  const { toast } = useToast()
  const { user } = useAuth()
  const isAdminMaster = user?.role === 'admin_master'

  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('todos')
  const [lessonTemplates, setLessonTemplates] = useState<LessonTemplateRecord[]>([])
  const [moduleTemplates, setModuleTemplates] = useState<ModuleTemplateRecord[]>([])
  const [previewItem, setPreviewItem] = useState<
    LessonTemplateRecord | ModuleTemplateRecord | null
  >(null)
  const [importing, setImporting] = useState(false)
  const [editingLessonTemplate, setEditingLessonTemplate] = useState<LessonTemplateRecord | null>(
    null,
  )

  const loadTemplates = async () => {
    setLoading(true)
    try {
      if (mode === 'lesson') {
        const list = await listLessonTemplates()
        setLessonTemplates(list)
        if (list.length > 0 && !previewItem) {
          setPreviewItem(list[0])
        }
      } else {
        const list = await listModuleTemplates()
        setModuleTemplates(list)
        if (list.length > 0 && !previewItem) {
          setPreviewItem(list[0])
        }
      }
    } catch (err) {
      console.error('Erro ao buscar templates:', err)
      toast({
        title: 'Erro ao carregar modelos',
        description: 'Não foi possível carregar a biblioteca de templates.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) {
      setSearchTerm('')
      setSelectedCategory('todos')
      setPreviewItem(null)
      void loadTemplates()
    }
  }, [open, mode])

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!confirm('Deseja realmente remover este template da biblioteca?')) return
    try {
      if (mode === 'lesson') {
        await deleteLessonTemplate(id)
        setLessonTemplates((prev) => prev.filter((item) => item.id !== id))
      } else {
        await deleteModuleTemplate(id)
        setModuleTemplates((prev) => prev.filter((item) => item.id !== id))
      }
      if (previewItem?.id === id) {
        setPreviewItem(null)
      }
      toast({
        title: 'Modelo removido',
        description: 'Template removido da biblioteca com sucesso.',
      })
    } catch (err) {
      console.error('Erro ao excluir template:', err)
      toast({
        title: 'Erro ao excluir modelo',
        description: 'Não foi possível excluir o modelo.',
        variant: 'destructive',
      })
    }
  }

  // Exportar modelo selecionado como JSON
  const handleExportJson = (item: LessonTemplateRecord | ModuleTemplateRecord | null) => {
    if (!item) return
    try {
      const cleanData = { ...item }
      // remove id e timestamps para reimport limpo
      delete (cleanData as any).id
      delete (cleanData as any).created
      delete (cleanData as any).updated
      delete (cleanData as any).collectionId
      delete (cleanData as any).collectionName

      const exportPayload = {
        template_type: isLessonMode ? 'lesson' : 'module',
        exported_at: new Date().toISOString(),
        version: '1.0',
        data: cleanData,
      }

      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
        type: 'application/json;charset=utf-8',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const safeName = item.name
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '_')
        .slice(0, 30)
      a.href = url
      a.download = `template_${mode}_${safeName || 'export'}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast({
        title: 'Modelo exportado',
        description: `Arquivo JSON do modelo "${item.name}" baixado com sucesso!`,
      })
    } catch (err: any) {
      console.error('Erro ao exportar template JSON:', err)
      toast({
        title: 'Erro na exportação',
        description: 'Não foi possível gerar o arquivo JSON.',
        variant: 'destructive',
      })
    }
  }

  // Importar modelo externo a partir de arquivo JSON
  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setImporting(true)
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)

      // Suporta formato exportado ou objeto direto
      const rawData = parsed.data || parsed
      const targetType = parsed.template_type || mode

      if (!rawData.name) {
        throw new Error('O arquivo JSON não possui a propriedade "name" do modelo.')
      }

      if (targetType === 'lesson' || mode === 'lesson') {
        const created = await createLessonTemplate({
          name: rawData.name,
          description: rawData.description || '',
          category: rawData.category || 'personalizado',
          duration_minutes: rawData.duration_minutes || 15,
          tags: Array.isArray(rawData.tags) ? rawData.tags : ['Importado'],
          blocks: Array.isArray(rawData.blocks) ? rawData.blocks : [],
          content: rawData.content || '',
          lab_config: rawData.lab_config || { enabled: false },
          quiz_config: rawData.quiz_config || { enabled: false },
          embeds: Array.isArray(rawData.embeds) ? rawData.embeds : [],
          materials: Array.isArray(rawData.materials) ? rawData.materials : [],
          is_official: false,
        })
        setLessonTemplates((prev) => [created, ...prev])
        setPreviewItem(created)
        toast({
          title: 'Modelo de Aula importado!',
          description: `"${created.name}" adicionado à sua biblioteca com sucesso.`,
        })
      } else {
        const created = await createModuleTemplate({
          name: rawData.name,
          description: rawData.description || '',
          category: rawData.category || 'personalizado',
          icon: rawData.icon || '📚',
          badge_label: rawData.badge_label || 'Módulo',
          blocks: Array.isArray(rawData.blocks) ? rawData.blocks : [],
          lessons: Array.isArray(rawData.lessons) ? rawData.lessons : [],
          tecnica_text: rawData.tecnica_text || '',
          mercado_text: rawData.mercado_text || '',
          portfolio_text: rawData.portfolio_text || '',
          is_official: false,
        })
        setModuleTemplates((prev) => [created, ...prev])
        setPreviewItem(created)
        toast({
          title: 'Modelo de Módulo importado!',
          description: `"${created.name}" adicionado à sua biblioteca com sucesso.`,
        })
      }
    } catch (err: any) {
      console.error('Erro ao importar JSON:', err)
      toast({
        title: 'Falha na importação',
        description: err?.message || 'Arquivo JSON inválido para modelo didático.',
        variant: 'destructive',
      })
    } finally {
      setImporting(false)
      e.target.value = ''
    }
  }

  const isLessonMode = mode === 'lesson'
  const items = isLessonMode ? lessonTemplates : moduleTemplates

  const filteredItems = items.filter((item) => {
    const term = searchTerm.toLowerCase()
    const matchesSearch =
      item.name.toLowerCase().includes(term) ||
      (item.description && item.description.toLowerCase().includes(term))
    const matchesCat = selectedCategory === 'todos' || item.category === selectedCategory
    return matchesSearch && matchesCat
  })

  const categories = Array.from(new Set(items.map((i) => i.category).filter(Boolean))) as string[]

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-4xl w-[95vw] h-[88vh] max-h-[820px] p-0 overflow-hidden flex flex-col rounded-3xl border border-violet-200 dark:border-violet-900 shadow-2xl bg-slate-50 dark:bg-slate-950">
        {/* Top Header */}
        <DialogHeader className="px-6 py-4 border-b border-violet-100 dark:border-violet-900/40 bg-white/95 dark:bg-slate-900/90 flex flex-row items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-600 via-purple-600 to-pink-500 flex items-center justify-center text-white shadow-md shadow-violet-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-base sm:text-lg font-black text-slate-800 dark:text-white flex items-center gap-2">
                <span>
                  {isLessonMode ? 'Modelos & Templates de Aula' : 'Modelos & Templates de Módulo'}
                </span>
                <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300 font-extrabold text-[10px] uppercase">
                  Biblioteca Oficial
                </Badge>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {isLessonMode
                  ? 'Escolha um modelo didático pronto com quiz, vídeo e tarefas ou inicie do zero.'
                  : 'Selecione uma estrutura completa de módulo com grade de aulas planejadas.'}
              </DialogDescription>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAdminMaster && (
              <label className="cursor-pointer">
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportJson}
                  disabled={importing}
                  className="hidden"
                />
                <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-violet-50 transition shadow-2xs">
                  <Upload className="w-3.5 h-3.5 text-violet-600" />
                  <span>{importing ? 'Importando...' : 'Importar JSON'}</span>
                </span>
              </label>
            )}

            {onCreateBlank && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose()
                  onCreateBlank()
                }}
                className="text-xs font-bold border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 hover:bg-violet-50 rounded-xl"
              >
                Criar do Zero (Em Branco)
              </Button>
            )}
          </div>
        </DialogHeader>

        {/* Search & Filter Bar */}
        <div className="px-6 py-3 bg-white/60 dark:bg-slate-900/50 border-b border-violet-100 dark:border-violet-900/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar modelos por nome ou objetivo..."
              className="pl-9 h-8 text-xs rounded-xl border-violet-200 dark:border-violet-800"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedCategory('todos')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                selectedCategory === 'todos'
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 border border-violet-200 dark:border-violet-800 text-slate-700 dark:text-slate-300 hover:bg-violet-50'
              }`}
            >
              Todos ({items.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-800 border border-violet-200 dark:border-violet-800 text-slate-700 dark:text-slate-300 hover:bg-violet-50'
                }`}
              >
                {cat.replace(/_/g, ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Content Body: Split View (List on Left, Detailed Preview on Right) */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left: Cards List */}
          <div className="w-full sm:w-1/2 md:w-5/12 border-r border-violet-100 dark:border-violet-900/30 overflow-y-auto p-4 space-y-3">
            {loading ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Carregando modelos disponíveis...
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground border border-dashed rounded-2xl border-violet-200 dark:border-violet-800">
                Nenhum template encontrado nesta busca.
              </div>
            ) : (
              filteredItems.map((item) => {
                const isSelected = previewItem?.id === item.id
                return (
                  <div
                    key={item.id}
                    onClick={() => setPreviewItem(item)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer select-none space-y-2 relative ${
                      isSelected
                        ? 'border-violet-500 bg-violet-50/70 dark:bg-violet-950/40 ring-2 ring-violet-500/20 shadow-md'
                        : 'border-violet-100 dark:border-violet-900/40 bg-white dark:bg-slate-900 hover:border-violet-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xl shrink-0">
                          {isLessonMode ? '🎬' : (item as ModuleTemplateRecord).icon || '📚'}
                        </span>
                        <div className="min-w-0">
                          <h4 className="text-xs font-black text-slate-900 dark:text-white truncate">
                            {item.name}
                          </h4>
                          <span className="text-[10px] text-muted-foreground block truncate">
                            {item.category?.replace(/_/g, ' ') || 'Geral'}
                          </span>
                        </div>
                      </div>

                      {isAdminMaster && (
                        <div className="flex items-center gap-1 shrink-0">
                          {isLessonMode &&
                            (item.is_official ? (
                              <span
                                className="text-slate-300 dark:text-slate-600 p-1 cursor-not-allowed inline-flex items-center"
                                title="Modelo oficial do sistema — não editável"
                              >
                                <Lock className="w-3.5 h-3.5" />
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setEditingLessonTemplate(item as LessonTemplateRecord)
                                }}
                                className="text-slate-400 hover:text-violet-600 dark:hover:text-violet-400 p-1 rounded-md transition-colors"
                                title="Editar modelo"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                            ))}
                          <button
                            type="button"
                            onClick={(e) => handleDelete(item.id, e)}
                            className="text-slate-400 hover:text-red-500 p-1 rounded-md transition-colors"
                            title="Excluir este modelo da biblioteca"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                      {item.description || 'Modelo didático padronizado.'}
                    </p>

                    <div className="flex items-center gap-1.5 flex-wrap pt-1 text-[10px]">
                      {isLessonMode ? (
                        <>
                          <Badge variant="outline" className="text-[9px] py-0 px-1.5 font-bold">
                            <Clock className="w-2.5 h-2.5 mr-1" />
                            {(item as LessonTemplateRecord).duration_minutes || 15} min
                          </Badge>
                          {(item as LessonTemplateRecord).quiz_config?.enabled && (
                            <Badge className="bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 text-[9px] py-0 px-1.5 font-bold">
                              <HelpCircle className="w-2.5 h-2.5 mr-1" /> Quiz
                            </Badge>
                          )}
                          {(item as LessonTemplateRecord).lab_config?.enabled && (
                            <Badge className="bg-purple-600/10 text-purple-700 dark:text-purple-300 border border-purple-500/20 text-[9px] py-0 px-1.5 font-bold">
                              <FlaskConical className="w-2.5 h-2.5 mr-1" /> Lab
                            </Badge>
                          )}
                        </>
                      ) : (
                        <>
                          <Badge variant="outline" className="text-[9px] py-0 px-1.5 font-bold">
                            {(item as ModuleTemplateRecord).badge_label || 'Módulo'}
                          </Badge>
                          <Badge className="bg-violet-600/10 text-violet-700 dark:text-violet-300 border border-violet-500/20 text-[9px] py-0 px-1.5 font-bold">
                            {((item as ModuleTemplateRecord).lessons || []).length} aulas inclusas
                          </Badge>
                        </>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Right: Detailed Preview of Selected Item */}
          <div className="hidden sm:flex flex-1 flex-col overflow-y-auto p-6 bg-white dark:bg-slate-900/60">
            {previewItem ? (
              <div className="space-y-6 max-w-xl mx-auto w-full">
                {/* Header */}
                <div className="space-y-2 pb-4 border-b border-violet-100 dark:border-violet-900/30">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">
                      {isLessonMode ? '🎬' : (previewItem as ModuleTemplateRecord).icon || '📚'}
                    </span>
                    <div>
                      <h3 className="text-lg font-black text-slate-900 dark:text-white">
                        {previewItem.name}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {previewItem.category?.replace(/_/g, ' ') || 'Categoria Geral'}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                    {previewItem.description}
                  </p>
                </div>

                {/* Specific Details Preview */}
                {isLessonMode ? (
                  <div className="space-y-4">
                    <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                      Recursos Integrados neste Modelo de Aula:
                    </h4>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 rounded-xl border border-violet-100 dark:border-violet-900/40 bg-violet-50/40 dark:bg-violet-950/20">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-violet-700 dark:text-violet-300">
                          <Clock className="w-4 h-4" />
                          <span>Duração Recomendada</span>
                        </div>
                        <p className="text-sm font-black text-slate-900 dark:text-white mt-1">
                          {(previewItem as LessonTemplateRecord).duration_minutes || 15} minutos
                        </p>
                      </div>

                      <div className="p-3 rounded-xl border border-violet-100 dark:border-violet-900/40 bg-violet-50/40 dark:bg-violet-950/20">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-violet-700 dark:text-violet-300">
                          <BookOpen className="w-4 h-4" />
                          <span>Blocos MagicAuthor</span>
                        </div>
                        <p className="text-sm font-black text-slate-900 dark:text-white mt-1">
                          {((previewItem as LessonTemplateRecord).blocks || []).length} blocos
                          prontos
                        </p>
                      </div>

                      <div className="p-3 rounded-xl border border-violet-100 dark:border-violet-900/40 bg-violet-50/40 dark:bg-violet-950/20">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-violet-700 dark:text-violet-300">
                          <HelpCircle className="w-4 h-4" />
                          <span>Quiz Avaliativo</span>
                        </div>
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mt-1">
                          {(previewItem as LessonTemplateRecord).quiz_config?.enabled
                            ? `Ativo com ${(previewItem as LessonTemplateRecord).quiz_config?.questions?.length || 1} questão(ões)`
                            : 'Desativado por padrão'}
                        </p>
                      </div>

                      <div className="p-3 rounded-xl border border-violet-100 dark:border-violet-900/40 bg-violet-50/40 dark:bg-violet-950/20">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-violet-700 dark:text-violet-300">
                          <FlaskConical className="w-4 h-4" />
                          <span>Laboratório Prático</span>
                        </div>
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mt-1">
                          {(previewItem as LessonTemplateRecord).lab_config?.enabled
                            ? `Ativo com ${(previewItem as LessonTemplateRecord).lab_config?.tasks?.length || 1} tarefa(s)`
                            : 'Desativado por padrão'}
                        </p>
                      </div>
                    </div>

                    {(previewItem as LessonTemplateRecord).content && (
                      <div className="space-y-1.5">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                          Conteúdo didático pré-formatado:
                        </span>
                        <div
                          className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-700 dark:text-slate-300 max-h-36 overflow-y-auto"
                          dangerouslySetInnerHTML={{
                            __html: (previewItem as LessonTemplateRecord).content || '',
                          }}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                      Grade de Aulas inclusas no Modelo:
                    </h4>

                    <div className="space-y-2">
                      {((previewItem as ModuleTemplateRecord).lessons || []).map((l, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl border border-violet-100 dark:border-violet-900/40 bg-violet-50/30 dark:bg-violet-950/20 flex items-start gap-3"
                        >
                          <span className="w-6 h-6 rounded-lg bg-violet-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <h5 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {l.title}
                            </h5>
                            <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                              {l.description || 'Aula formatada'}
                            </p>
                          </div>
                          <span className="text-[10px] font-bold text-violet-700 dark:text-violet-300 shrink-0">
                            {l.duration_minutes || 15} min
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="p-3 rounded-xl border border-violet-200/80 bg-white dark:bg-slate-800/80 space-y-1.5">
                      <span className="text-xs font-black text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                        <span>⭐</span> Método Conectinove Integrado:
                      </span>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        <strong>Técnica:</strong>{' '}
                        {(previewItem as ModuleTemplateRecord).tecnica_text || 'Padrão'}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        <strong>Mercado:</strong>{' '}
                        {(previewItem as ModuleTemplateRecord).mercado_text || 'Padrão'}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        <strong>Portfólio:</strong>{' '}
                        {(previewItem as ModuleTemplateRecord).portfolio_text || 'Padrão'}
                      </p>
                    </div>
                  </div>
                )}

                {/* Choose button & Export */}
                <div className="pt-4 border-t border-violet-100 dark:border-violet-900/30 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleExportJson(previewItem)}
                      className="h-9 px-3 text-xs font-bold border-violet-200 dark:border-violet-800 text-slate-700 dark:text-slate-200 hover:bg-violet-50 rounded-xl gap-1.5"
                      title="Baixar cópia deste modelo em formato .JSON"
                    >
                      <Download className="w-3.5 h-3.5 text-violet-600" />
                      <span>Baixar JSON</span>
                    </Button>

                    {isAdminMaster &&
                      isLessonMode &&
                      (previewItem.is_official ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled
                          className="h-9 px-3 text-xs font-bold border-slate-200 text-slate-400 rounded-xl gap-1.5 opacity-60 cursor-not-allowed"
                          title="Modelo oficial do sistema — não editável"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Oficial (Bloqueado)</span>
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setEditingLessonTemplate(previewItem as LessonTemplateRecord)
                          }
                          className="h-9 px-3 text-xs font-bold border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 bg-amber-50/50 dark:bg-amber-950/30 hover:bg-amber-100 rounded-xl gap-1.5"
                          title="Editar este modelo existente"
                        >
                          <Edit className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                          <span>Editar Modelo</span>
                        </Button>
                      ))}
                  </div>

                  <Button
                    type="button"
                    size="default"
                    onClick={() => {
                      if (isLessonMode && onSelectLessonTemplate) {
                        onSelectLessonTemplate(previewItem as LessonTemplateRecord)
                      } else if (!isLessonMode && onSelectModuleTemplate) {
                        onSelectModuleTemplate(previewItem as ModuleTemplateRecord)
                      }
                      onClose()
                    }}
                    className="bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 hover:opacity-95 text-white font-black text-xs px-6 rounded-xl shadow-lg shadow-violet-600/30 gap-2"
                  >
                    <Check className="w-4 h-4" />
                    <span>Usar este Modelo Agora</span>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="m-auto text-center text-xs text-muted-foreground">
                Selecione um modelo à esquerda para ver a pré-visualização completa.
              </div>
            )}
          </div>
        </div>
      </DialogContent>

      {/* Modal de Edição Avançada do Modelo de Aula */}
      {editingLessonTemplate && (
        <LessonTemplateEditorModal
          open={Boolean(editingLessonTemplate)}
          template={editingLessonTemplate}
          onClose={() => setEditingLessonTemplate(null)}
          onSaved={(saved) => {
            // Atualiza na lista em memória e no previewItem
            setLessonTemplates((prev) => prev.map((t) => (t.id === saved.id ? saved : t)))
            if (previewItem?.id === saved.id) {
              setPreviewItem(saved)
            }
            // Recarrega lista completa do backend para garantir sincronização
            void loadTemplates()
          }}
        />
      )}
    </Dialog>
  )
}
