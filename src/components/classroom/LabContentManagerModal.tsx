import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import {
  Layers,
  BookOpen,
  Plus,
  Trash2,
  Edit2,
  Save,
  RefreshCw,
  Search,
  CheckCircle2,
  Sparkles,
  FileText,
  SlidersHorizontal,
} from 'lucide-react'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import {
  listLabPrograms,
  listLabPracticeMaterials,
  saveLabPracticeMaterial,
  deleteLabPracticeMaterial,
  LabProgramRecord,
  LabPracticeMaterialRecord,
} from '@/services/labConfig'

interface LabContentManagerModalProps {
  open: boolean
  onClose: () => void
  labSlug?: string
  onContentChanged?: () => void
}

type TabType = 'licoes' | 'trilhas'

export const LabContentManagerModal: React.FC<LabContentManagerModalProps> = ({
  open,
  onClose,
  labSlug = 'digitacao',
  onContentChanged,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('licoes')
  const [isLoading, setIsLoading] = useState(false)

  // Programs state
  const [programs, setPrograms] = useState<LabProgramRecord[]>([])
  const [editingProgram, setEditingProgram] = useState<Partial<LabProgramRecord> | null>(null)
  const [isSavingProgram, setIsSavingProgram] = useState(false)

  // Materials / Lessons state
  const [materials, setMaterials] = useState<LabPracticeMaterialRecord[]>([])
  const [searchMaterial, setSearchMaterial] = useState('')
  const [selectedProgramFilter, setSelectedProgramFilter] = useState('all')
  const [editingMaterial, setEditingMaterial] = useState<Partial<LabPracticeMaterialRecord> | null>(
    null,
  )
  const [isSavingMaterial, setIsSavingMaterial] = useState(false)

  const loadAll = async () => {
    setIsLoading(true)
    try {
      const [progs, mats] = await Promise.all([
        listLabPrograms(labSlug),
        listLabPracticeMaterials(labSlug, false),
      ])
      setPrograms(progs)
      setMaterials(mats)
    } catch (err) {
      console.error('Erro ao carregar conteúdo do laboratório:', err)
      toast.error('Erro ao carregar dados do laboratório.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (open) {
      loadAll()
    }
  }, [open, labSlug])

  // ===================== CRUD TRILHAS / PROGRAMAS =====================
  const handleSaveProgram = async () => {
    if (!editingProgram?.name?.trim()) {
      toast.error('Informe o nome da trilha / programa.')
      return
    }

    setIsSavingProgram(true)
    try {
      const payload = {
        lab_slug: labSlug,
        name: editingProgram.name.trim(),
        total_modules: Number(editingProgram.total_modules) || 1,
        lessons_count: Number(editingProgram.lessons_count) || 1,
        active: editingProgram.active !== false,
        order: Number(editingProgram.order) || programs.length + 1,
      }

      if (editingProgram.id) {
        await pb.collection('lab_programs').update(editingProgram.id, payload)
        toast.success(`Trilha "${payload.name}" atualizada com sucesso!`)
      } else {
        await pb.collection('lab_programs').create(payload)
        toast.success(`Trilha "${payload.name}" criada com sucesso!`)
      }

      setEditingProgram(null)
      await loadAll()
      onContentChanged?.()
    } catch (err: any) {
      console.error('Erro ao salvar programa:', err)
      toast.error('Falha ao salvar trilha: ' + (err?.message || 'erro desconhecido'))
    } finally {
      setIsSavingProgram(false)
    }
  }

  const handleDeleteProgram = async (id: string, name: string) => {
    if (!window.confirm(`Excluir a trilha "${name}" e todos os seus vínculos?`)) return
    try {
      await pb.collection('lab_programs').delete(id)
      toast.success(`Trilha "${name}" excluída.`)
      await loadAll()
      onContentChanged?.()
    } catch (err: any) {
      toast.error('Erro ao excluir trilha: ' + (err?.message || ''))
    }
  }

  // ===================== CRUD LIÇÕES / MATERIAIS =====================
  const handleSaveMaterial = async () => {
    if (!editingMaterial?.title?.trim()) {
      toast.error('Informe o título do exercício.')
      return
    }
    if (!editingMaterial?.content?.trim()) {
      toast.error('O texto para digitação é obrigatório.')
      return
    }

    setIsSavingMaterial(true)
    try {
      await saveLabPracticeMaterial({
        id: editingMaterial.id,
        lab_slug: labSlug,
        title: editingMaterial.title.trim(),
        content: editingMaterial.content.trim(),
        level: editingMaterial.level || 'iniciante',
        category: editingMaterial.category || 'Material do Curso',
        program_name: editingMaterial.program_name || programs[0]?.name || 'Linha Guia',
        min_wpm: Number(editingMaterial.min_wpm) || 20,
        min_accuracy: Number(editingMaterial.min_accuracy) || 90,
        active: editingMaterial.active !== false,
        order: Number(editingMaterial.order) || materials.length + 1,
      })

      toast.success(
        editingMaterial.id
          ? `Lição "${editingMaterial.title}" atualizada!`
          : `Nova lição "${editingMaterial.title}" criada com sucesso!`,
      )
      setEditingMaterial(null)
      await loadAll()
      onContentChanged?.()
    } catch (err: any) {
      console.error('Erro ao salvar material de prática:', err)
      toast.error('Erro ao salvar lição: ' + (err?.message || ''))
    } finally {
      setIsSavingMaterial(false)
    }
  }

  const handleDeleteMaterial = async (id: string, title: string) => {
    if (!window.confirm(`Excluir a lição "${title}" do laboratório?`)) return
    try {
      await deleteLabPracticeMaterial(id)
      toast.success(`Lição "${title}" excluída.`)
      await loadAll()
      onContentChanged?.()
    } catch (err: any) {
      toast.error('Erro ao excluir lição: ' + (err?.message || ''))
    }
  }

  const filteredMaterials = materials.filter((m) => {
    const matchesSearch =
      !searchMaterial ||
      m.title.toLowerCase().includes(searchMaterial.toLowerCase()) ||
      m.content.toLowerCase().includes(searchMaterial.toLowerCase())
    const matchesProgram =
      selectedProgramFilter === 'all' ||
      m.program_name?.toLowerCase() === selectedProgramFilter.toLowerCase()
    return matchesSearch && matchesProgram
  })

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-4xl w-[95vw] max-h-[92vh] flex flex-col p-0 overflow-hidden bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl shadow-2xl">
        {/* Top Header */}
        <DialogHeader className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/80 flex flex-row items-center justify-between space-y-0 shrink-0">
          <div>
            <DialogTitle className="text-base sm:text-lg font-black text-neutral-900 dark:text-white flex items-center gap-2">
              <SlidersHorizontal className="w-5 h-5 text-violet-600" />
              <span>Gerenciar Conteúdo do Laboratório</span>
              <Badge className="bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300 border-0 text-[11px]">
                CtLabs
              </Badge>
            </DialogTitle>
            <DialogDescription className="text-xs text-neutral-500 mt-0.5">
              Cadastre, edite e organize trilhas, módulos e lições de digitação com persistência no
              banco de dados.
            </DialogDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={loadAll}
            disabled={isLoading}
            className="rounded-xl h-8 px-2.5 text-xs text-neutral-600 dark:text-neutral-300 gap-1"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Recarregar</span>
          </Button>
        </DialogHeader>

        {/* Tab Navigation */}
        <div className="px-6 pt-3 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('licoes')
              setEditingMaterial(null)
            }}
            className={`flex items-center gap-2 px-4 py-2.5 border-b-2 text-xs font-bold transition ${
              activeTab === 'licoes'
                ? 'border-violet-600 text-violet-600 dark:text-violet-400'
                : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Lições & Textos de Prática</span>
            <Badge variant="outline" className="text-[10px] ml-1">
              {materials.length}
            </Badge>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('trilhas')
              setEditingProgram(null)
            }}
            className={`flex items-center gap-2 px-4 py-2.5 border-b-2 text-xs font-bold transition ${
              activeTab === 'trilhas'
                ? 'border-violet-600 text-violet-600 dark:text-violet-400'
                : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Trilhas & Programas</span>
            <Badge variant="outline" className="text-[10px] ml-1">
              {programs.length}
            </Badge>
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* ======================= ABA LIÇÕES ======================= */}
          {activeTab === 'licoes' && (
            <div className="space-y-4">
              {/* Form de Criação/Edição de Lição */}
              {editingMaterial ? (
                <div className="p-5 rounded-2xl border border-violet-200 dark:border-violet-800/80 bg-violet-50/40 dark:bg-violet-950/20 space-y-4">
                  <div className="flex items-center justify-between border-b border-violet-200/60 dark:border-violet-800/60 pb-3">
                    <h3 className="text-sm font-bold text-violet-950 dark:text-violet-200 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-violet-600" />
                      <span>{editingMaterial.id ? 'Editar Lição' : 'Cadastrar Nova Lição'}</span>
                    </h3>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditingMaterial(null)}
                      className="text-xs h-7 px-2 text-neutral-500 hover:text-neutral-800"
                    >
                      Cancelar
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    <div className="space-y-1 sm:col-span-2">
                      <Label className="text-xs font-bold">Título da Lição *</Label>
                      <Input
                        value={editingMaterial.title || ''}
                        onChange={(e) =>
                          setEditingMaterial((prev) => ({ ...prev, title: e.target.value }))
                        }
                        placeholder="Ex: Manifesto — Por que existimos"
                        className="text-xs h-9 bg-white dark:bg-neutral-900"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs font-bold">Trilha / Programa</Label>
                      <select
                        value={editingMaterial.program_name || programs[0]?.name || 'Linha Guia'}
                        onChange={(e) =>
                          setEditingMaterial((prev) => ({ ...prev, program_name: e.target.value }))
                        }
                        className="w-full h-9 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 text-xs font-bold"
                      >
                        {programs.map((p) => (
                          <option key={p.id} value={p.name}>
                            {p.name}
                          </option>
                        ))}
                        <option value="Manifesto & Movimento">Manifesto & Movimento</option>
                        <option value="Linha Guia">Linha Guia</option>
                        <option value="Linha Superior e Inferior">Linha Superior e Inferior</option>
                        <option value="Números e Símbolos ABNT2">Números e Símbolos ABNT2</option>
                        <option value="Aceleração & Resistência">Aceleração & Resistência</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs font-bold">Categoria</Label>
                      <Input
                        value={editingMaterial.category || 'Material do Curso'}
                        onChange={(e) =>
                          setEditingMaterial((prev) => ({ ...prev, category: e.target.value }))
                        }
                        placeholder="Ex: Textos Inspirados"
                        className="text-xs h-9 bg-white dark:bg-neutral-900"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs font-bold">Nível de Dificuldade</Label>
                      <select
                        value={editingMaterial.level || 'iniciante'}
                        onChange={(e) =>
                          setEditingMaterial((prev) => ({ ...prev, level: e.target.value as any }))
                        }
                        className="w-full h-9 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 text-xs font-bold"
                      >
                        <option value="iniciante">Iniciante</option>
                        <option value="intermediario">Intermediário</option>
                        <option value="avancado">Avançado</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs font-bold">Meta WPM</Label>
                        <Input
                          type="number"
                          min={10}
                          max={200}
                          value={editingMaterial.min_wpm ?? 25}
                          onChange={(e) =>
                            setEditingMaterial((prev) => ({
                              ...prev,
                              min_wpm: Number(e.target.value),
                            }))
                          }
                          className="text-xs h-9 bg-white dark:bg-neutral-900"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-bold">Precisão %</Label>
                        <Input
                          type="number"
                          min={50}
                          max={100}
                          value={editingMaterial.min_accuracy ?? 90}
                          onChange={(e) =>
                            setEditingMaterial((prev) => ({
                              ...prev,
                              min_accuracy: Number(e.target.value),
                            }))
                          }
                          className="text-xs h-9 bg-white dark:bg-neutral-900"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold">Texto para Digitação *</Label>
                      <span className="text-[11px] font-mono text-neutral-500">
                        {editingMaterial.content?.length || 0} caracteres
                      </span>
                    </div>
                    <Textarea
                      rows={5}
                      value={editingMaterial.content || ''}
                      onChange={(e) =>
                        setEditingMaterial((prev) => ({ ...prev, content: e.target.value }))
                      }
                      placeholder="Cole ou digite o texto exato que o aluno deverá digitar no laboratório..."
                      className="text-xs font-sans leading-relaxed bg-white dark:bg-neutral-900"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={editingMaterial.active !== false}
                        onCheckedChange={(val) =>
                          setEditingMaterial((prev) => ({ ...prev, active: val }))
                        }
                      />
                      <Label className="text-xs font-semibold cursor-pointer">
                        Lição ativa e visível para os alunos
                      </Label>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingMaterial(null)}
                        className="text-xs h-8 rounded-xl"
                      >
                        Cancelar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={isSavingMaterial}
                        onClick={handleSaveMaterial}
                        className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-8 px-4 rounded-xl gap-1.5 shadow-sm"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{isSavingMaterial ? 'Salvando...' : 'Salvar Lição'}</span>
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 flex-1">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-neutral-400" />
                      <Input
                        value={searchMaterial}
                        onChange={(e) => setSearchMaterial(e.target.value)}
                        placeholder="Buscar por título ou trecho..."
                        className="pl-8 text-xs h-9 bg-white dark:bg-neutral-900 rounded-xl"
                      />
                    </div>
                    <select
                      value={selectedProgramFilter}
                      onChange={(e) => setSelectedProgramFilter(e.target.value)}
                      className="h-9 px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-medium"
                    >
                      <option value="all">Todas as Trilhas</option>
                      {programs.map((p) => (
                        <option key={p.id} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    onClick={() =>
                      setEditingMaterial({
                        title: '',
                        content: '',
                        level: 'iniciante',
                        category: 'Material do Curso',
                        program_name: programs[0]?.name || 'Linha Guia',
                        min_wpm: 25,
                        min_accuracy: 90,
                        active: true,
                        order: materials.length + 1,
                      })
                    }
                    className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-9 px-3.5 rounded-xl gap-1.5 shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Nova Lição</span>
                  </Button>
                </div>
              )}

              {/* Lista de Lições */}
              <div className="space-y-2">
                {filteredMaterials.length === 0 ? (
                  <div className="p-8 text-center border border-dashed rounded-2xl text-neutral-400 text-xs space-y-1">
                    <FileText className="w-8 h-8 mx-auto text-neutral-300" />
                    <p className="font-semibold text-neutral-600 dark:text-neutral-300">
                      Nenhuma lição encontrada
                    </p>
                    <p className="text-[11px]">
                      Cadastre a primeira lição para alimentar o laboratório de digitação.
                    </p>
                  </div>
                ) : (
                  filteredMaterials.map((mat, idx) => (
                    <div
                      key={mat.id || idx}
                      className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 hover:border-violet-300 dark:hover:border-violet-700 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
                    >
                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-xs text-neutral-900 dark:text-white truncate">
                            {mat.title}
                          </span>
                          <Badge
                            className={`text-[10px] font-bold uppercase ${
                              mat.level === 'iniciante'
                                ? 'bg-emerald-100 text-emerald-800'
                                : mat.level === 'intermediario'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-purple-100 text-purple-800'
                            }`}
                          >
                            {mat.level}
                          </Badge>
                          {mat.program_name && (
                            <span className="text-[11px] font-medium text-neutral-500">
                              · {mat.program_name}
                            </span>
                          )}
                          {!mat.active && (
                            <Badge
                              variant="outline"
                              className="text-[10px] text-amber-600 border-amber-300"
                            >
                              Inativo
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-1 italic">
                          "{mat.content}"
                        </p>
                        <div className="flex items-center gap-3 text-[11px] text-neutral-400">
                          <span>
                            Meta: <strong>{mat.min_wpm || 20} WPM</strong>
                          </span>
                          <span>·</span>
                          <span>
                            Precisão: <strong>{mat.min_accuracy || 90}%</strong>
                          </span>
                          <span>·</span>
                          <span>{mat.content?.length || 0} caracteres</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingMaterial(mat)}
                          className="h-8 px-2.5 text-xs rounded-xl gap-1 text-neutral-700 dark:text-neutral-200"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteMaterial(mat.id, mat.title)}
                          className="h-8 px-2 text-xs rounded-xl text-neutral-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                          title="Excluir lição"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ======================= ABA TRILHAS ======================= */}
          {activeTab === 'trilhas' && (
            <div className="space-y-4">
              {editingProgram ? (
                <div className="p-5 rounded-2xl border border-violet-200 dark:border-violet-800/80 bg-violet-50/40 dark:bg-violet-950/20 space-y-4">
                  <div className="flex items-center justify-between border-b border-violet-200/60 dark:border-violet-800/60 pb-3">
                    <h3 className="text-sm font-bold text-violet-950 dark:text-violet-200 flex items-center gap-2">
                      <Layers className="w-4 h-4 text-violet-600" />
                      <span>{editingProgram.id ? 'Editar Trilha' : 'Nova Trilha / Programa'}</span>
                    </h3>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditingProgram(null)}
                      className="text-xs h-7 px-2 text-neutral-500"
                    >
                      Cancelar
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1 sm:col-span-3">
                      <Label className="text-xs font-bold">Nome da Trilha *</Label>
                      <Input
                        value={editingProgram.name || ''}
                        onChange={(e) =>
                          setEditingProgram((prev) => ({ ...prev, name: e.target.value }))
                        }
                        placeholder="Ex: Aceleração & Digitação Profissional"
                        className="text-xs h-9 bg-white dark:bg-neutral-900"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs font-bold">Total de Módulos</Label>
                      <Input
                        type="number"
                        min={1}
                        value={editingProgram.total_modules || 1}
                        onChange={(e) =>
                          setEditingProgram((prev) => ({
                            ...prev,
                            total_modules: Number(e.target.value),
                          }))
                        }
                        className="text-xs h-9 bg-white dark:bg-neutral-900"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs font-bold">Qtd. Lições Previstas</Label>
                      <Input
                        type="number"
                        min={1}
                        value={editingProgram.lessons_count || 4}
                        onChange={(e) =>
                          setEditingProgram((prev) => ({
                            ...prev,
                            lessons_count: Number(e.target.value),
                          }))
                        }
                        className="text-xs h-9 bg-white dark:bg-neutral-900"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs font-bold">Ordem de Exibição</Label>
                      <Input
                        type="number"
                        min={1}
                        value={editingProgram.order || 1}
                        onChange={(e) =>
                          setEditingProgram((prev) => ({
                            ...prev,
                            order: Number(e.target.value),
                          }))
                        }
                        className="text-xs h-9 bg-white dark:bg-neutral-900"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={editingProgram.active !== false}
                        onCheckedChange={(val) =>
                          setEditingProgram((prev) => ({ ...prev, active: val }))
                        }
                      />
                      <Label className="text-xs font-semibold cursor-pointer">
                        Trilha ativa no laboratório
                      </Label>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingProgram(null)}
                        className="text-xs h-8 rounded-xl"
                      >
                        Cancelar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={isSavingProgram}
                        onClick={handleSaveProgram}
                        className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-8 px-4 rounded-xl gap-1.5 shadow-sm"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{isSavingProgram ? 'Salvando...' : 'Salvar Trilha'}</span>
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <p className="text-xs text-neutral-500">
                    Defina a estrutura de etapas e módulos da jornada do aluno no Lab de Digitação.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() =>
                      setEditingProgram({
                        name: '',
                        total_modules: 3,
                        lessons_count: 12,
                        active: true,
                        order: programs.length + 1,
                      })
                    }
                    className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-9 px-3.5 rounded-xl gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Adicionar Trilha</span>
                  </Button>
                </div>
              )}

              {/* Lista de Trilhas */}
              <div className="space-y-2">
                {programs.map((prog, idx) => {
                  const progMatsCount = materials.filter(
                    (m) =>
                      m.program_name?.toLowerCase() === prog.name.toLowerCase() ||
                      m.category?.toLowerCase() === prog.name.toLowerCase(),
                  ).length

                  return (
                    <div
                      key={prog.id || idx}
                      className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 font-extrabold text-xs flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-extrabold text-xs sm:text-sm text-neutral-900 dark:text-white">
                              {prog.name}
                            </h4>
                            {!prog.active && (
                              <Badge
                                variant="outline"
                                className="text-[10px] text-amber-600 border-amber-300"
                              >
                                Inativa
                              </Badge>
                            )}
                          </div>
                          <p className="text-[11px] text-neutral-500 mt-0.5">
                            {prog.total_modules || 1} módulos · {prog.lessons_count || 4} exercícios
                            planejados ·{' '}
                            <strong className="text-violet-600">
                              {progMatsCount} lição(ões) cadastradas
                            </strong>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 self-end sm:self-center">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingProgram(prog)}
                          className="h-8 px-2.5 text-xs rounded-xl gap-1 text-neutral-700 dark:text-neutral-200"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteProgram(prog.id, prog.name)}
                          className="h-8 px-2 text-xs rounded-xl text-neutral-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                          title="Excluir trilha"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/80 flex items-center justify-between text-xs shrink-0">
          <span className="text-neutral-500 font-medium">
            Slug atual: <strong className="font-mono text-violet-600">{labSlug}</strong>
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="rounded-xl h-8 px-4 text-xs font-bold"
          >
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
