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
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sparkles,
  Save,
  Clock,
  BookOpen,
  HelpCircle,
  FlaskConical,
  Video,
  FileText,
  Tag,
  Plus,
  Trash2,
  ExternalLink,
  Info,
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { updateLessonTemplate, type LessonTemplateRecord } from '@/services/templatesService'

interface LessonTemplateEditorModalProps {
  open: boolean
  template: LessonTemplateRecord | null
  onClose: () => void
  onSaved: (updated: LessonTemplateRecord) => void
}

type EditorTab = 'geral' | 'conteudo' | 'video_embeds' | 'quiz' | 'lab' | 'materiais' | 'tags'

export const LessonTemplateEditorModal: React.FC<LessonTemplateEditorModalProps> = ({
  open,
  template,
  onClose,
  onSaved,
}) => {
  const { toast } = useToast()

  const [activeTab, setActiveTab] = useState<EditorTab>('geral')
  const [saving, setSaving] = useState(false)

  // Campos principais
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('personalizado')
  const [durationMinutes, setDurationMinutes] = useState<number>(20)
  const [content, setContent] = useState('')

  // Tags
  const [tags, setTags] = useState<string[]>([])
  const [newTagInput, setNewTagInput] = useState('')

  // Embeds / Vídeos
  const [embeds, setEmbeds] = useState<
    Array<{ id?: string; title: string; url: string; type?: string }>
  >([])
  const [newEmbedTitle, setNewEmbedTitle] = useState('')
  const [newEmbedUrl, setNewEmbedUrl] = useState('')
  const [newEmbedType, setNewEmbedType] = useState('youtube')

  // Materiais de apoio
  const [materials, setMaterials] = useState<
    Array<{ id?: string; title: string; url: string; type?: string }>
  >([])
  const [newMaterialTitle, setNewMaterialTitle] = useState('')
  const [newMaterialUrl, setNewMaterialUrl] = useState('')
  const [newMaterialType, setNewMaterialType] = useState('pdf')

  // Quiz Config
  const [quizEnabled, setQuizEnabled] = useState(false)
  const [quizPassingScore, setQuizPassingScore] = useState(75)
  const [quizQuestions, setQuizQuestions] = useState<
    Array<{
      id?: string
      statement: string
      options: Array<{ id: string; text: string }>
      correct_option: string
      explanation?: string
    }>
  >([])

  // Lab Config
  const [labEnabled, setLabEnabled] = useState(false)
  const [labTitle, setLabTitle] = useState('')
  const [labDescription, setLabDescription] = useState('')
  const [labInstructions, setLabInstructions] = useState('')
  const [labMinutes, setLabMinutes] = useState(20)
  const [labTasks, setLabTasks] = useState<
    Array<{
      id?: string
      title: string
      instruction?: string
      expected_result?: string
      points?: number
    }>
  >([])

  useEffect(() => {
    if (template && open) {
      setName(template.name || '')
      setDescription(template.description || '')
      setCategory(template.category || 'personalizado')
      setDurationMinutes(template.duration_minutes || 20)
      setContent(template.content || '')

      setTags(Array.isArray(template.tags) ? [...template.tags] : [])
      setEmbeds(Array.isArray(template.embeds) ? JSON.parse(JSON.stringify(template.embeds)) : [])
      setMaterials(
        Array.isArray(template.materials) ? JSON.parse(JSON.stringify(template.materials)) : [],
      )

      // Quiz
      const rawQuiz = template.quiz_config || {}
      setQuizEnabled(Boolean(rawQuiz.enabled))
      setQuizPassingScore(rawQuiz.passing_score_percent || 75)
      setQuizQuestions(
        Array.isArray(rawQuiz.questions) ? JSON.parse(JSON.stringify(rawQuiz.questions)) : [],
      )

      // Lab
      const rawLab = template.lab_config || {}
      setLabEnabled(Boolean(rawLab.enabled))
      setLabTitle(rawLab.title || '')
      setLabDescription(rawLab.description || '')
      setLabInstructions(rawLab.instructions || '')
      setLabMinutes(rawLab.estimated_minutes || 20)
      setLabTasks(Array.isArray(rawLab.tasks) ? JSON.parse(JSON.stringify(rawLab.tasks)) : [])

      setActiveTab('geral')
    }
  }, [template, open])

  if (!open || !template) return null

  // Adicionar Tag
  const handleAddTag = () => {
    const trimmed = newTagInput.trim()
    if (!trimmed) return
    if (!tags.includes(trimmed)) {
      setTags((prev) => [...prev, trimmed])
    }
    setNewTagInput('')
  }

  const handleRemoveTag = (tagToRemove: string) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove))
  }

  // Adicionar Embed
  const handleAddEmbed = () => {
    if (!newEmbedTitle.trim() || !newEmbedUrl.trim()) {
      toast({
        title: 'Dados incompletos',
        description: 'Informe o título e a URL do vídeo/mídia incorporada.',
        variant: 'destructive',
      })
      return
    }
    setEmbeds((prev) => [
      ...prev,
      {
        id: `emb_${Date.now()}`,
        title: newEmbedTitle.trim(),
        url: newEmbedUrl.trim(),
        type: newEmbedType,
      },
    ])
    setNewEmbedTitle('')
    setNewEmbedUrl('')
  }

  const handleRemoveEmbed = (index: number) => {
    setEmbeds((prev) => prev.filter((_, idx) => idx !== index))
  }

  // Adicionar Material
  const handleAddMaterial = () => {
    if (!newMaterialTitle.trim() || !newMaterialUrl.trim()) {
      toast({
        title: 'Dados incompletos',
        description: 'Informe o título e a URL do material de apoio.',
        variant: 'destructive',
      })
      return
    }
    setMaterials((prev) => [
      ...prev,
      {
        id: `mat_${Date.now()}`,
        title: newMaterialTitle.trim(),
        url: newMaterialUrl.trim(),
        type: newMaterialType,
      },
    ])
    setNewMaterialTitle('')
    setNewMaterialUrl('')
  }

  const handleRemoveMaterial = (index: number) => {
    setMaterials((prev) => prev.filter((_, idx) => idx !== index))
  }

  // Quiz: Questões
  const handleAddQuestion = () => {
    setQuizQuestions((prev) => [
      ...prev,
      {
        id: `q_${Date.now()}`,
        statement: 'Nova pergunta do quiz',
        options: [
          { id: 'a', text: 'Opção A' },
          { id: 'b', text: 'Opção B' },
          { id: 'c', text: 'Opção C' },
          { id: 'd', text: 'Opção D' },
        ],
        correct_option: 'a',
        explanation: '',
      },
    ])
  }

  const handleUpdateQuestion = (index: number, field: string, val: any) => {
    setQuizQuestions((prev) => {
      const copy = [...prev]
      copy[index] = { ...copy[index], [field]: val }
      return copy
    })
  }

  const handleUpdateOption = (qIdx: number, optIdx: number, text: string) => {
    setQuizQuestions((prev) => {
      const copy = [...prev]
      const opts = [...copy[qIdx].options]
      opts[optIdx] = { ...opts[optIdx], text }
      copy[qIdx] = { ...copy[qIdx], options: opts }
      return copy
    })
  }

  const handleRemoveQuestion = (index: number) => {
    setQuizQuestions((prev) => prev.filter((_, idx) => idx !== index))
  }

  // Lab: Tarefas
  const handleAddTask = () => {
    setLabTasks((prev) => [
      ...prev,
      {
        id: `task_${Date.now()}`,
        title: `Tarefa #${prev.length + 1}`,
        instruction: 'Descreva o procedimento que o aluno deve realizar.',
        expected_result: 'Resultado prático esperado.',
        points: 25,
      },
    ])
  }

  const handleUpdateTask = (index: number, field: string, val: any) => {
    setLabTasks((prev) => {
      const copy = [...prev]
      copy[index] = { ...copy[index], [field]: val }
      return copy
    })
  }

  const handleRemoveTask = (index: number) => {
    setLabTasks((prev) => prev.filter((_, idx) => idx !== index))
  }

  // Salvar
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast({
        title: 'Nome obrigatório',
        description: 'Por favor, informe o nome do modelo de aula.',
        variant: 'destructive',
      })
      return
    }

    setSaving(true)
    try {
      const updatedQuizConfig = {
        enabled: quizEnabled,
        passing_score_percent: quizPassingScore,
        questions: quizQuestions,
      }

      const updatedLabConfig = {
        enabled: labEnabled,
        title: labTitle || name.trim(),
        description: labDescription,
        instructions: labInstructions,
        estimated_minutes: labMinutes,
        tasks: labTasks,
      }

      const payload: Partial<LessonTemplateRecord> = {
        name: name.trim(),
        description: description.trim(),
        category,
        duration_minutes: Number(durationMinutes) || 15,
        content,
        tags,
        embeds,
        materials,
        quiz_config: updatedQuizConfig,
        lab_config: updatedLabConfig,
      }

      const saved = await updateLessonTemplate(template.id, payload)

      toast({
        title: 'Modelo de aula atualizado!',
        description: `As alterações em "${saved.name}" foram salvas com sucesso.`,
      })

      onSaved(saved)
      onClose()
    } catch (err: any) {
      console.error('Erro ao atualizar modelo de aula:', err)
      toast({
        title: 'Falha ao salvar modelo',
        description: err?.message || 'Não foi possível salvar as alterações.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-4xl w-[96vw] max-h-[90vh] p-0 overflow-hidden flex flex-col rounded-3xl border border-violet-200 dark:border-violet-900 shadow-2xl bg-slate-50 dark:bg-slate-950">
        {/* Header */}
        <DialogHeader className="px-6 py-4 border-b border-violet-100 dark:border-violet-900/40 bg-white/95 dark:bg-slate-900/90 flex flex-row items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-600 via-purple-600 to-pink-500 flex items-center justify-center text-white shadow-md shadow-violet-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-base sm:text-lg font-black text-slate-800 dark:text-white flex items-center gap-2">
                <span>Editar Modelo de Aula</span>
                <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-extrabold text-[10px] uppercase">
                  Personalizado
                </Badge>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Edite os textos, vídeos, quiz e laboratório deste modelo salvo na biblioteca.
              </DialogDescription>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="rounded-xl text-xs font-bold border-slate-300"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              disabled={saving}
              className="bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 hover:opacity-95 text-white font-black text-xs px-4 rounded-xl shadow-md gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Salvando...' : 'Salvar Alterações'}</span>
            </Button>
          </div>
        </DialogHeader>

        {/* Abas de Navegação */}
        <div className="px-6 py-2.5 bg-white/70 dark:bg-slate-900/50 border-b border-violet-100 dark:border-violet-900/30 flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0">
          {[
            { id: 'geral', label: 'Geral & Resumo', icon: FileText },
            { id: 'conteudo', label: 'Conteúdo Didático', icon: BookOpen },
            { id: 'video_embeds', label: `Vídeos & Embeds (${embeds.length})`, icon: Video },
            { id: 'quiz', label: `Quiz (${quizQuestions.length})`, icon: HelpCircle },
            { id: 'lab', label: `Laboratório (${labTasks.length})`, icon: FlaskConical },
            { id: 'materiais', label: `Materiais (${materials.length})`, icon: ExternalLink },
            { id: 'tags', label: `Tags (${tags.length})`, icon: Tag },
          ].map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as EditorTab)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  isActive
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-800 border border-violet-200 dark:border-violet-800/80 text-slate-700 dark:text-slate-300 hover:bg-violet-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Corpo de Formulário */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* ABA GERAL */}
          {activeTab === 'geral' && (
            <div className="space-y-4 max-w-2xl mx-auto">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">
                  Nome do Modelo de Aula *
                </Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Aula Padrão Conectinove"
                  className="rounded-xl"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground">Categoria</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger className="rounded-xl">
                      <SelectValue placeholder="Selecione a categoria" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="teorica">Teórica</SelectItem>
                      <SelectItem value="video_quiz">Vídeo + Quiz</SelectItem>
                      <SelectItem value="pratica_lab">Prática e Laboratório</SelectItem>
                      <SelectItem value="prova_cronometrada">Prova / Simulado</SelectItem>
                      <SelectItem value="personalizado">Personalizado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-violet-600" />
                    <span>Duração Estimada (minutos)</span>
                  </Label>
                  <Input
                    type="number"
                    min={1}
                    max={360}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value) || 15)}
                    className="rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">
                  Descrição / Objetivo Pedagógico do Modelo
                </Label>
                <Textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Explique o que este modelo ensina e em quais situações deve ser aplicado..."
                  className="rounded-xl text-xs resize-none"
                />
              </div>

              <div className="p-4 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-violet-50/50 dark:bg-violet-950/20 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-3">
                <Info className="w-4 h-4 text-violet-600 shrink-0 mt-0.5" />
                <p>
                  As alterações salvas neste modelo atualizarão o registro da biblioteca sem afetar
                  aulas já criadas com ele no passado. Novas aulas criadas a partir deste template
                  herdarão os textos atualizados.
                </p>
              </div>
            </div>
          )}

          {/* ABA CONTEUDO */}
          {activeTab === 'conteudo' && (
            <div className="space-y-3 max-w-3xl mx-auto">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-xs font-bold text-foreground">
                    Texto / HTML Didático do Modelo
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Aceita formatação HTML (títulos &lt;h2&gt;, listas &lt;ul&gt;, parágrafos
                    &lt;p&gt; e ênfases).
                  </p>
                </div>
              </div>

              <Textarea
                rows={14}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="<h2>Bem-vindo à Aula</h2><p>Escreva aqui o conteúdo padrão formatado...</p>"
                className="rounded-2xl font-mono text-xs leading-relaxed"
              />

              {content && (
                <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
                  <span className="text-xs font-bold text-violet-700 dark:text-violet-300">
                    Pré-visualização do Conteúdo Renderizado:
                  </span>
                  <div
                    className="prose prose-sm dark:prose-invert max-w-none text-xs"
                    dangerouslySetInnerHTML={{ __html: content }}
                  />
                </div>
              )}
            </div>
          )}

          {/* ABA VIDEO & EMBEDS */}
          {activeTab === 'video_embeds' && (
            <div className="space-y-5 max-w-2xl mx-auto">
              <div className="p-4 rounded-2xl border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-900 space-y-3">
                <h4 className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-2">
                  <Video className="w-4 h-4 text-violet-600" />
                  <span>Adicionar Vídeo ou Mídia ao Modelo</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2 space-y-1">
                    <Label className="text-[11px] font-bold">Título da Videoaula</Label>
                    <Input
                      value={newEmbedTitle}
                      onChange={(e) => setNewEmbedTitle(e.target.value)}
                      placeholder="Ex: Videoaula Completa da Aula"
                      className="rounded-xl h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-bold">Plataforma</Label>
                    <Select value={newEmbedType} onValueChange={setNewEmbedType}>
                      <SelectTrigger className="rounded-xl h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="youtube">YouTube</SelectItem>
                        <SelectItem value="vimeo">Vimeo</SelectItem>
                        <SelectItem value="drive">Google Drive</SelectItem>
                        <SelectItem value="generic">Outro Link</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] font-bold">URL do Vídeo</Label>
                  <Input
                    value={newEmbedUrl}
                    onChange={(e) => setNewEmbedUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="rounded-xl h-9 text-xs"
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAddEmbed}
                  className="rounded-xl bg-violet-600 text-white text-xs font-bold gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Adicionar à Lista</span>
                </Button>
              </div>

              {/* Lista de Embeds existentes */}
              <div className="space-y-2">
                <Label className="text-xs font-bold text-foreground">
                  Vídeos Configurados no Modelo ({embeds.length})
                </Label>
                {embeds.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted-foreground border border-dashed rounded-2xl border-violet-200 dark:border-violet-800">
                    Nenhum vídeo vinculado a este modelo.
                  </div>
                ) : (
                  embeds.map((emb, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-white dark:bg-slate-900 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-[10px] uppercase font-bold">
                            {emb.type || 'youtube'}
                          </Badge>
                          <span className="text-xs font-bold text-slate-800 dark:text-white truncate">
                            {emb.title}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                          {emb.url}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveEmbed(idx)}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ABA QUIZ */}
          {activeTab === 'quiz' && (
            <div className="space-y-5 max-w-3xl mx-auto">
              <div className="p-4 rounded-2xl border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-900 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-violet-600" />
                    <span>Quiz Avaliativo do Modelo</span>
                  </h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Habilite para incluir perguntas de fixação no template da aula.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <label className="text-xs font-bold flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={quizEnabled}
                      onChange={(e) => setQuizEnabled(e.target.checked)}
                      className="rounded border-violet-300 text-violet-600 focus:ring-violet-500 h-4 w-4"
                    />
                    <span>Quiz Ativo</span>
                  </label>
                </div>
              </div>

              {quizEnabled && (
                <>
                  <div className="p-4 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-violet-50/50 dark:bg-violet-950/20 flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <Label className="text-xs font-bold text-foreground">
                        Nota de Corte para Aprovação (%)
                      </Label>
                      <p className="text-[11px] text-muted-foreground">
                        Percentual mínimo de acertos necessário para passar no quiz.
                      </p>
                    </div>
                    <Input
                      type="number"
                      min={10}
                      max={100}
                      value={quizPassingScore}
                      onChange={(e) => setQuizPassingScore(Number(e.target.value) || 75)}
                      className="w-24 rounded-xl text-center font-bold"
                    />
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold text-foreground">
                        Questões ({quizQuestions.length})
                      </Label>
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleAddQuestion}
                        className="rounded-xl bg-violet-600 text-white text-xs font-bold gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Adicionar Questão</span>
                      </Button>
                    </div>

                    {quizQuestions.length === 0 ? (
                      <div className="p-6 text-center text-xs text-muted-foreground border border-dashed rounded-2xl border-violet-200 dark:border-violet-800">
                        Nenhuma questão configurada no quiz deste modelo.
                      </div>
                    ) : (
                      quizQuestions.map((q, qIdx) => (
                        <div
                          key={q.id || qIdx}
                          className="p-4 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-white dark:bg-slate-900 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="w-6 h-6 rounded-lg bg-violet-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                              {qIdx + 1}
                            </span>
                            <div className="flex-1 space-y-1">
                              <Input
                                value={q.statement}
                                onChange={(e) =>
                                  handleUpdateQuestion(qIdx, 'statement', e.target.value)
                                }
                                placeholder="Enunciado da questão..."
                                className="rounded-xl text-xs font-bold"
                              />
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveQuestion(qIdx)}
                              className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0 rounded-lg shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                            {q.options.map((opt, optIdx) => (
                              <div
                                key={opt.id || optIdx}
                                className={`p-2 rounded-xl border flex items-center gap-2 ${
                                  q.correct_option === opt.id
                                    ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20'
                                    : 'border-slate-200 dark:border-slate-800'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={`correct_${qIdx}`}
                                  checked={q.correct_option === opt.id}
                                  onChange={() =>
                                    handleUpdateQuestion(qIdx, 'correct_option', opt.id)
                                  }
                                  className="text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                                  title="Marcar como alternativa correta"
                                />
                                <span className="text-xs font-bold uppercase text-muted-foreground w-4">
                                  {opt.id})
                                </span>
                                <Input
                                  value={opt.text}
                                  onChange={(e) => handleUpdateOption(qIdx, optIdx, e.target.value)}
                                  placeholder={`Alternativa ${opt.id.toUpperCase()}`}
                                  className="h-7 text-xs rounded-lg border-0 bg-transparent focus-visible:ring-1"
                                />
                              </div>
                            ))}
                          </div>

                          <div className="space-y-1 pt-1">
                            <Label className="text-[11px] font-bold text-muted-foreground">
                              Explicação pedagógica da resposta
                            </Label>
                            <Input
                              value={q.explanation || ''}
                              onChange={(e) =>
                                handleUpdateQuestion(qIdx, 'explanation', e.target.value)
                              }
                              placeholder="Explicação exibida para o aluno após responder..."
                              className="rounded-xl text-xs h-8"
                            />
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* ABA LAB */}
          {activeTab === 'lab' && (
            <div className="space-y-5 max-w-3xl mx-auto">
              <div className="p-4 rounded-2xl border border-purple-200 dark:border-purple-800 bg-white dark:bg-slate-900 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-2">
                    <FlaskConical className="w-4 h-4 text-purple-600" />
                    <span>Laboratório Prático (Tarefas Guiadas)</span>
                  </h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Habilite para incluir tarefas práticas passo a passo neste modelo.
                  </p>
                </div>
                <label className="text-xs font-bold flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={labEnabled}
                    onChange={(e) => setLabEnabled(e.target.checked)}
                    className="rounded border-purple-300 text-purple-600 focus:ring-purple-500 h-4 w-4"
                  />
                  <span>Laboratório Ativo</span>
                </label>
              </div>

              {labEnabled && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-foreground">
                        Título do Laboratório
                      </Label>
                      <Input
                        value={labTitle}
                        onChange={(e) => setLabTitle(e.target.value)}
                        placeholder="Ex: Laboratório de Digitação e Prática"
                        className="rounded-xl text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-foreground">
                        Tempo Estimado (minutos)
                      </Label>
                      <Input
                        type="number"
                        min={5}
                        max={180}
                        value={labMinutes}
                        onChange={(e) => setLabMinutes(Number(e.target.value) || 20)}
                        className="rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-foreground">
                      Instruções Gerais do Laboratório
                    </Label>
                    <Textarea
                      rows={3}
                      value={labInstructions}
                      onChange={(e) => setLabInstructions(e.target.value)}
                      placeholder="1. Abra o arquivo base.\n2. Execute os passos descritos...\n3. Envie para avaliação."
                      className="rounded-xl text-xs resize-none"
                    />
                  </div>

                  {/* Tarefas Guiadas */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold text-foreground">
                        Tarefas do Laboratório ({labTasks.length})
                      </Label>
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleAddTask}
                        className="rounded-xl bg-purple-600 text-white text-xs font-bold gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Adicionar Tarefa</span>
                      </Button>
                    </div>

                    {labTasks.length === 0 ? (
                      <div className="p-6 text-center text-xs text-muted-foreground border border-dashed rounded-2xl border-purple-200 dark:border-purple-800">
                        Nenhuma tarefa prática configurada.
                      </div>
                    ) : (
                      labTasks.map((t, tIdx) => (
                        <div
                          key={t.id || tIdx}
                          className="p-4 rounded-2xl border border-purple-100 dark:border-purple-900/40 bg-white dark:bg-slate-900 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="w-6 h-6 rounded-lg bg-purple-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                              {tIdx + 1}
                            </span>
                            <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <Input
                                value={t.title}
                                onChange={(e) => handleUpdateTask(tIdx, 'title', e.target.value)}
                                placeholder="Título da tarefa..."
                                className="sm:col-span-2 rounded-xl text-xs font-bold h-8"
                              />
                              <div className="flex items-center gap-1.5">
                                <Label className="text-[11px] font-bold text-muted-foreground whitespace-nowrap">
                                  Pontos:
                                </Label>
                                <Input
                                  type="number"
                                  min={1}
                                  max={100}
                                  value={t.points || 25}
                                  onChange={(e) =>
                                    handleUpdateTask(tIdx, 'points', Number(e.target.value) || 25)
                                  }
                                  className="rounded-xl text-xs h-8 text-center"
                                />
                              </div>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveTask(tIdx)}
                              className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0 rounded-lg shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>

                          <div className="space-y-1">
                            <Label className="text-[11px] font-bold text-muted-foreground">
                              Instrução da Tarefa
                            </Label>
                            <Input
                              value={t.instruction || ''}
                              onChange={(e) =>
                                handleUpdateTask(tIdx, 'instruction', e.target.value)
                              }
                              placeholder="Ex: Formate as células com moeda e aplique bordas..."
                              className="rounded-xl text-xs h-8"
                            />
                          </div>

                          <div className="space-y-1">
                            <Label className="text-[11px] font-bold text-muted-foreground">
                              Resultado Esperado (Critério de Avaliação)
                            </Label>
                            <Input
                              value={t.expected_result || ''}
                              onChange={(e) =>
                                handleUpdateTask(tIdx, 'expected_result', e.target.value)
                              }
                              placeholder="Ex: Tabela com cabeçalho azul e total calculado na célula D10."
                              className="rounded-xl text-xs h-8"
                            />
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ABA MATERIAIS */}
          {activeTab === 'materiais' && (
            <div className="space-y-5 max-w-2xl mx-auto">
              <div className="p-4 rounded-2xl border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-900 space-y-3">
                <h4 className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-2">
                  <ExternalLink className="w-4 h-4 text-violet-600" />
                  <span>Adicionar Material de Apoio ao Modelo</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2 space-y-1">
                    <Label className="text-[11px] font-bold">Título do Material</Label>
                    <Input
                      value={newMaterialTitle}
                      onChange={(e) => setNewMaterialTitle(e.target.value)}
                      placeholder="Ex: Planner 360 ou Apostila PDF"
                      className="rounded-xl h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-bold">Tipo</Label>
                    <Select value={newMaterialType} onValueChange={setNewMaterialType}>
                      <SelectTrigger className="rounded-xl h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pdf">Arquivo PDF</SelectItem>
                        <SelectItem value="link">Link Externo</SelectItem>
                        <SelectItem value="doc">Documento</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] font-bold">URL do Material</Label>
                  <Input
                    value={newMaterialUrl}
                    onChange={(e) => setNewMaterialUrl(e.target.value)}
                    placeholder="https://..."
                    className="rounded-xl h-9 text-xs"
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAddMaterial}
                  className="rounded-xl bg-violet-600 text-white text-xs font-bold gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Adicionar à Lista</span>
                </Button>
              </div>

              {/* Lista de Materiais */}
              <div className="space-y-2">
                <Label className="text-xs font-bold text-foreground">
                  Materiais de Apoio Vinculados ({materials.length})
                </Label>
                {materials.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted-foreground border border-dashed rounded-2xl border-violet-200 dark:border-violet-800">
                    Nenhum material de apoio configurado neste modelo.
                  </div>
                ) : (
                  materials.map((mat, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-white dark:bg-slate-900 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-[10px] uppercase font-bold">
                            {mat.type || 'pdf'}
                          </Badge>
                          <span className="text-xs font-bold text-slate-800 dark:text-white truncate">
                            {mat.title}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                          {mat.url}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveMaterial(idx)}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ABA TAGS */}
          {activeTab === 'tags' && (
            <div className="space-y-5 max-w-2xl mx-auto">
              <div className="p-4 rounded-2xl border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-900 space-y-3">
                <h4 className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-2">
                  <Tag className="w-4 h-4 text-violet-600" />
                  <span>Gerenciar Tags do Modelo</span>
                </h4>
                <div className="flex items-center gap-2">
                  <Input
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddTag()
                      }
                    }}
                    placeholder="Digite uma tag (ex: Conectinove, Vídeo, Simulado)..."
                    className="rounded-xl h-9 text-xs flex-1"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleAddTag}
                    className="rounded-xl bg-violet-600 text-white text-xs font-bold gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Adicionar</span>
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold text-foreground">
                  Tags Ativas ({tags.length})
                </Label>
                <div className="flex flex-wrap gap-2 pt-1">
                  {tags.length === 0 ? (
                    <span className="text-xs text-muted-foreground italic">
                      Nenhuma tag adicionada.
                    </span>
                  ) : (
                    tags.map((t) => (
                      <Badge
                        key={t}
                        className="bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300 font-bold text-xs py-1 px-3 rounded-xl flex items-center gap-1.5"
                      >
                        <span>{t}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveTag(t)}
                          className="hover:text-red-500 transition-colors ml-1"
                          title="Remover tag"
                        >
                          ×
                        </button>
                      </Badge>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </form>
      </DialogContent>
    </Dialog>
  )
}
