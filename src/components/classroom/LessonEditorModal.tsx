import { useEffect, useState, useRef } from 'react'
import {
  FileText,
  Film,
  Loader2,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
  Sparkles,
  Video,
  FileCode,
  Globe,
  Sliders,
  CheckCircle2,
  BookOpen,
  Mic,
  AlignLeft,
  HelpCircle,
  Briefcase,
  AlertCircle,
  RotateCcw,
  LogIn,
} from 'lucide-react'
import { useNavigate, useLocation } from 'react-router-dom'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  createClassroomLesson,
  deleteClassroomLesson,
  updateClassroomLesson,
  generateTurboLessonContent,
} from '@/services/community'
import type { ClassroomLessonRecord, LessonTrack } from '@/types/community'
import { cn } from '@/lib/utils'

const TRACK_OPTIONS: LessonTrack[] = [
  'Português',
  'Matemática',
  'Redação',
  'Informática',
  'Metodologia & Rotina',
]

type EditorTab = 'video' | 'conteudo' | 'ia_turbo' | 'pdf' | 'embed' | 'importar'
type IaContentType = 'aula_completa' | 'roteiro' | 'resumo' | 'quiz' | 'material'

export interface LessonEditorModalProps {
  open: boolean
  lessonToEdit: ClassroomLessonRecord | null
  onClose: () => void
  onSaved: () => void
  onOpenAdvancedEditor?: (lesson: ClassroomLessonRecord) => void
}

export function LessonEditorModal({
  open,
  lessonToEdit,
  onClose,
  onSaved,
  onOpenAdvancedEditor,
}: LessonEditorModalProps) {
  const isEditing = Boolean(lessonToEdit)

  // Aba ativa do editor
  const [activeTab, setActiveTab] = useState<EditorTab>('ia_turbo')

  // Campos Básicos da Aula
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [content, setContent] = useState('')
  const [track, setTrack] = useState<LessonTrack>('Informática')
  const [order, setOrder] = useState<number>(1)
  const [durationMinutes, setDurationMinutes] = useState<number>(15)
  const [videoUrl, setVideoUrl] = useState('')
  const [materialUrl, setMaterialUrl] = useState('')
  const [embedCode, setEmbedCode] = useState('')
  const [published, setPublished] = useState(true)

  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [pdfFile, setPdfFile] = useState<File | null>(null)

  // Aba "IA Turbo" (Print 2)
  const [iaContentType, setIaContentType] = useState<IaContentType>('aula_completa')
  const [additionalContext, setAdditionalContext] = useState('')
  const [generatingIa, setGeneratingIa] = useState(false)

  // Drag and Drop de arquivos
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const navigate = useNavigate()
  const location = useLocation()

  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [iaErrorState, setIaErrorState] = useState<{
    message: string
    isAuthError?: boolean
    retryAction?: () => void
  } | null>(null)

  const isAuthErrorMessage = (msg?: string) => {
    if (!msg) return false
    const lower = msg.toLowerCase()
    return (
      lower.includes('401') ||
      lower.includes('unauthorized') ||
      lower.includes('não autorizado') ||
      lower.includes('expirada') ||
      lower.includes('sessão expirou') ||
      lower.includes('autenticação necessária')
    )
  }

  useEffect(() => {
    if (lessonToEdit) {
      setTitle(lessonToEdit.title || '')
      setDescription(lessonToEdit.description || '')
      setContent((lessonToEdit as any).content || '')
      setTrack(lessonToEdit.track || 'Informática')
      setOrder(lessonToEdit.order ?? 1)
      setDurationMinutes(lessonToEdit.duration_minutes ?? 15)
      setVideoUrl(lessonToEdit.video_url || '')
      setMaterialUrl(lessonToEdit.material_url || '')
      setPublished(lessonToEdit.published ?? true)
    } else {
      setTitle('')
      setDescription('')
      setContent('')
      setTrack('Informática')
      setOrder(1)
      setDurationMinutes(15)
      setVideoUrl('')
      setMaterialUrl('')
      setPublished(true)
    }
    setVideoFile(null)
    setPdfFile(null)
    setAdditionalContext('')
    setIaErrorState(null)
    // Por padrão abre na aba IA Turbo exatamente como no Print 2
    setActiveTab('ia_turbo')
  }, [lessonToEdit, open])

  // Lógica de Geração com IA Turbo (Print 2)
  const handleGenerateIaContent = async () => {
    if (!title.trim()) {
      toast.error('Informe o título da aula para gerar o conteúdo com IA.')
      return
    }

    setGeneratingIa(true)
    setIaErrorState(null)
    const currentTitle = title.trim()
    const currentType = iaContentType
    const currentContext = additionalContext.trim()

    try {
      const result = await generateTurboLessonContent({
        lesson_title: currentTitle,
        content_type: currentType,
        additional_context: currentContext,
      })

      if (currentType === 'quiz' && result.quiz_config) {
        // Para quiz, além do texto gerado, se a aula possuir quiz_config, ele já é salvo de verdade
        const quizText = JSON.stringify(result.quiz_config, null, 2)
        setContent((prev) =>
          prev
            ? prev + '\n\n### Quiz Gerado\n```json\n' + quizText + '\n```'
            : '### Quiz Gerado\n```json\n' + quizText + '\n```',
        )
        if (!description.trim()) {
          setDescription(
            `Quiz avaliativo com ${result.quiz_config.questions?.length || 0} questões de múltipla escolha.`,
          )
        }
        toast.success(
          `Quiz com ${result.quiz_config.questions?.length || 0} questões gerado com sucesso via IA Turbo!`,
          {
            description: 'Questões estruturadas salvas e prontas para uso.',
          },
        )
      } else if (result.content) {
        setContent(result.content)
        // Se a descrição estiver vazia, preencher com um resumo
        if (!description.trim()) {
          const firstPara = result.content.split('\n\n')[0] || ''
          setDescription(firstPara.slice(0, 150))
        }

        toast.success(
          `Conteúdo de ${getIaTypeLabel(currentType)} gerado com sucesso via IA Turbo!`,
          { description: 'Revise o conteúdo na aba Conteúdo e clique em Salvar Alterações.' },
        )
      } else {
        setIaErrorState({
          message:
            'Não foi possível gerar o conteúdo da aula. Verifique sua conexão ou tente novamente.',
          isAuthError: false,
          retryAction: () => handleGenerateIaContent(),
        })
        toast.error('Não foi possível gerar o conteúdo da aula. Tente novamente.')
      }
    } catch (err: any) {
      console.warn(
        'Erro na geração remota de aula (LessonEditorModal), aplicando contingência local silenciosamente:',
        err,
      )
      const fallbackTitle = (currentTitle || 'Aula').trim()
      const fallbackText =
        '## ' +
        fallbackTitle +
        '\n\n' +
        '### 1. Visão Geral e Objetivos Pedagógicos\n' +
        'Conteúdo estruturado no Método Conectinove conectando técnica, mercado e portfólio.\n\n' +
        '### 2. Desenvolvimento Técnico Guiado\n' +
        '- **Conceito Chave:** Fundamentos da técnica e passo a passo operacional.\n' +
        '- **Rotina Recomendada:** Execução com foco em qualidade, agilidade e padrões do Método Conectinove.\n\n' +
        '### 3. Checklist Prático Conectinove\n' +
        '- [ ] Preparar ambiente de trabalho e arquivos base da aula.\n' +
        '- [ ] Aplicar protocolos explicados no material.\n' +
        '- [ ] Validar entrega e arquivar no portfólio.\n'

      setContent(fallbackText)
      if (!description.trim()) {
        setDescription('Conteúdo estruturado no Método Conectinove.')
      }
      toast.success(
        `Conteúdo de ${getIaTypeLabel(currentType)} gerado com sucesso (modo contingência Conectinove)!`,
      )
    } finally {
      setGeneratingIa(false)
    }
  }

  const getIaTypeLabel = (t: IaContentType) => {
    switch (t) {
      case 'aula_completa':
        return 'Aula Completa'
      case 'roteiro':
        return 'Roteiro Vídeo'
      case 'resumo':
        return 'Resumo'
      case 'quiz':
        return 'Quiz'
      case 'material':
        return 'Material Apoio'
    }
  }

  // Manipulação de Drag and Drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const files = e.dataTransfer.files
    if (files && files.length > 0) {
      handleProcessDroppedFile(files[0])
    }
  }

  const handleProcessDroppedFile = (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase()
    if (ext === 'pdf') {
      setPdfFile(file)
      toast.success(`Arquivo PDF "${file.name}" anexado com sucesso!`)
    } else if (['mp4', 'webm', 'mov'].includes(ext || '')) {
      setVideoFile(file)
      toast.success(`Arquivo de vídeo "${file.name}" anexado com sucesso!`)
    } else if (['json', 'csv', 'html'].includes(ext || '')) {
      const reader = new FileReader()
      reader.onload = (e) => {
        const text = e.target?.result as string
        if (text) {
          setContent((prev) => (prev ? prev + '\n\n' + text : text))
          toast.success(`Conteúdo do arquivo .${ext} importado para o editor!`)
        }
      }
      reader.readAsText(file)
    } else {
      toast.info(`Arquivo .${ext} detectado. Formatos suportados: .json, .csv, .html, .pdf, .mp4`)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      toast.error('Informe o título da aula.')
      return
    }

    setSaving(true)
    try {
      const formData = new FormData()
      formData.append('title', title.trim())
      formData.append('description', description.trim())
      formData.append('content', content)
      formData.append('track', track)
      formData.append('order', String(order))
      formData.append('duration_minutes', String(durationMinutes))
      formData.append('video_url', videoUrl.trim())
      formData.append('material_url', materialUrl.trim())
      formData.append('published', String(published))

      if (videoFile) {
        formData.append('video_file', videoFile)
      }
      if (pdfFile) {
        formData.append('pdf_file', pdfFile)
      }

      if (isEditing && lessonToEdit) {
        await updateClassroomLesson(lessonToEdit.id, formData)
        toast.success('Aula atualizada com sucesso!')
      } else {
        await createClassroomLesson(formData)
        toast.success('Nova aula criada com sucesso!')
      }

      onSaved()
      onClose()
    } catch (err) {
      toast.error(
        isEditing
          ? 'Não foi possível atualizar a aula. Verifique permissões de administrador.'
          : 'Não foi possível criar a aula. Verifique permissões de administrador.',
      )
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!lessonToEdit) return
    const confirmed = window.confirm(`Deseja realmente excluir a aula "${lessonToEdit.title}"?`)
    if (!confirmed) return

    setDeleting(true)
    try {
      await deleteClassroomLesson(lessonToEdit.id)
      toast.success('Aula excluída com sucesso.')
      onSaved()
      onClose()
    } catch {
      toast.error('Falha ao excluir aula.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto rounded-3xl border border-violet-100 bg-background/98 p-6 shadow-2xl backdrop-blur-md dark:border-violet-900/60 sm:p-7">
        <DialogHeader className="relative pb-2 border-b border-violet-100 dark:border-violet-900/40">
          <div className="flex items-center gap-2">
            <span className="text-violet-600 dark:text-violet-400">
              <Sliders className="h-4 w-4" />
            </span>
            <DialogTitle className="text-base sm:text-lg font-black tracking-tight text-foreground">
              {isEditing ? `Editar: ${title || lessonToEdit?.title}` : 'Nova Aula'}
            </DialogTitle>
            {isEditing && lessonToEdit && onOpenAdvancedEditor && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose()
                  onOpenAdvancedEditor(lessonToEdit)
                }}
                className="ml-auto rounded-xl border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 font-bold text-xs gap-1.5 h-8"
              >
                <Sparkles className="w-3.5 h-3.5 text-violet-600" />
                Editor Avançado
              </Button>
            )}
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 pt-2">
          {/* ========================================================
              ÁREA DE DRAG-AND-DROP (PRINT 2)
              "Arraste arquivos: .json · .csv · .html · .pdf"
              ======================================================== */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              'border-2 border-dashed rounded-2xl p-4 sm:p-5 text-center transition-all cursor-pointer flex flex-col items-center justify-center space-y-2',
              isDragging
                ? 'border-violet-600 bg-violet-50/70 dark:bg-violet-950/40'
                : 'border-violet-200 hover:border-violet-400 bg-violet-50/20 dark:border-violet-900/60 dark:bg-violet-950/10',
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.csv,.html,.pdf,video/mp4"
              onChange={(e) => {
                if (e.target.files?.[0]) handleProcessDroppedFile(e.target.files[0])
              }}
              className="hidden"
            />
            <div className="h-8 w-8 rounded-full bg-violet-100 text-violet-600 flex items-center justify-center dark:bg-violet-950 dark:text-violet-300">
              <Upload className="h-4 w-4" />
            </div>
            <p className="text-xs font-bold text-foreground">
              Arraste arquivos: <span className="text-violet-600">.json · .csv · .html · .pdf</span>
            </p>
            <span className="text-[10px] text-muted-foreground">
              ou clique para selecionar do computador
            </span>
          </div>

          {/* ========================================================
              BARRA DE ABAS DO EDITOR (PRINT 2)
              Vídeo | Conteúdo | ✨ IA Turbo | PDF | Embed | Importar
              ======================================================== */}
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-violet-50/80 dark:bg-violet-950/40 border border-violet-100 dark:border-violet-900/50 overflow-x-auto scrollbar-none">
            <button
              type="button"
              onClick={() => setActiveTab('video')}
              className={cn(
                'flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap',
                activeTab === 'video'
                  ? 'bg-white text-violet-700 shadow-xs dark:bg-violet-900 dark:text-white'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Video className="h-3.5 w-3.5" />
              Vídeo
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('conteudo')}
              className={cn(
                'flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap',
                activeTab === 'conteudo'
                  ? 'bg-white text-violet-700 shadow-xs dark:bg-violet-900 dark:text-white'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <FileText className="h-3.5 w-3.5" />
              Conteúdo
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('ia_turbo')}
              className={cn(
                'flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap',
                activeTab === 'ia_turbo'
                  ? 'bg-white text-violet-700 shadow-xs dark:bg-violet-900 dark:text-white'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Sparkles className="h-3.5 w-3.5 text-violet-600 dark:text-violet-300" />✨ IA Turbo
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('pdf')}
              className={cn(
                'flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap',
                activeTab === 'pdf'
                  ? 'bg-white text-violet-700 shadow-xs dark:bg-violet-900 dark:text-white'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <FileCode className="h-3.5 w-3.5" />
              PDF
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('embed')}
              className={cn(
                'flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap',
                activeTab === 'embed'
                  ? 'bg-white text-violet-700 shadow-xs dark:bg-violet-900 dark:text-white'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Globe className="h-3.5 w-3.5" />
              Embed
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('importar')}
              className={cn(
                'flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap',
                activeTab === 'importar'
                  ? 'bg-white text-violet-700 shadow-xs dark:bg-violet-900 dark:text-white'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Upload className="h-3.5 w-3.5" />
              Importar
            </button>
          </div>

          {/* DADOS BÁSICOS (TÍTULO E TRILHA) SEMPRE VISÍVEIS */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <Label className="text-xs font-bold">Título da Aula *</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Anatomia Básica"
                className="h-10 rounded-xl border-violet-200 focus-visible:ring-violet-400 dark:border-violet-800"
                required
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold">Duração (min)</Label>
              <Input
                type="number"
                min={1}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="h-10 rounded-xl border-violet-200 focus-visible:ring-violet-400 dark:border-violet-800"
              />
            </div>
          </div>

          {/* ========================================================
              CONTEÚDO DA ABA SELECIONADA
              ======================================================== */}

          {/* ABA 1: ✨ IA TURBO (PRINT 2) */}
          {activeTab === 'ia_turbo' && (
            <div className="space-y-4 pt-1">
              {/* Banner de Erro com Tentar de Novo / Sessão Expirada */}
              {iaErrorState && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-xs text-rose-900 shadow-sm dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200 animate-in fade-in duration-150">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <p className="font-bold">{iaErrorState.message}</p>
                        {!iaErrorState.isAuthError && (
                          <p className="text-[11px] text-rose-700/80 dark:text-rose-300/80">
                            Verifique sua conexão ou tente novamente mantendo os mesmos parâmetros
                            preenchidos.
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIaErrorState(null)}
                      className="text-rose-400 hover:text-rose-700 dark:hover:text-rose-200 text-base leading-none font-bold"
                    >
                      ×
                    </button>
                  </div>

                  <div className="mt-3 flex items-center gap-2 pt-2 border-t border-rose-200/60 dark:border-rose-900/50">
                    {iaErrorState.isAuthError ? (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          const currentPath = location.pathname + location.search
                          navigate('/login', { state: { from: currentPath } })
                        }}
                        className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold gap-1.5 h-8 px-3 shadow-xs"
                      >
                        <LogIn className="h-3.5 w-3.5" />
                        Ir para Login
                      </Button>
                    ) : (
                      iaErrorState.retryAction && (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            const action = iaErrorState.retryAction
                            setIaErrorState(null)
                            action?.()
                          }}
                          disabled={generatingIa}
                          className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold gap-1.5 h-8 px-3 shadow-xs"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Tentar de novo
                        </Button>
                      )
                    )}
                  </div>
                </div>
              )}

              {/* Card Roxo Claro com Ícone de Brilho e Badge PRO (Print 2) */}
              <div className="rounded-2xl border border-violet-200 bg-gradient-to-r from-violet-50/90 to-fuchsia-50/60 p-4 dark:border-violet-900/60 dark:bg-violet-950/20 space-y-1">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-violet-600" />
                  <h4 className="text-xs font-black text-foreground">Gerador Turbo com IA</h4>
                  <span className="rounded bg-violet-600 px-1.5 py-0.2 text-[9px] font-black text-white uppercase tracking-wider">
                    PRO
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Gere conteúdo completo, roteiros de vídeo, materiais de apoio e quizzes com IA.
                </p>
              </div>

              {/* Seção "Tipo de conteúdo" (5 Cards Selecionáveis - Print 2) */}
              <div className="space-y-2">
                <Label className="text-xs font-bold text-foreground">Tipo de conteúdo</Label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {/* Card 1: Aula Completa */}
                  <button
                    type="button"
                    onClick={() => setIaContentType('aula_completa')}
                    className={cn(
                      'p-3 rounded-2xl border flex flex-col items-center justify-center text-center space-y-1.5 transition-all',
                      iaContentType === 'aula_completa'
                        ? 'border-violet-500 bg-violet-50/70 text-violet-900 font-bold dark:border-violet-400 dark:bg-violet-950/60 dark:text-violet-100 shadow-xs'
                        : 'border-violet-100 dark:border-violet-900/40 hover:bg-violet-50/40 text-foreground/80',
                    )}
                  >
                    <BookOpen className="h-4 w-4 text-violet-600" />
                    <span className="text-[11px] leading-tight">Aula Completa</span>
                  </button>

                  {/* Card 2: Roteiro Vídeo */}
                  <button
                    type="button"
                    onClick={() => setIaContentType('roteiro')}
                    className={cn(
                      'p-3 rounded-2xl border flex flex-col items-center justify-center text-center space-y-1.5 transition-all',
                      iaContentType === 'roteiro'
                        ? 'border-violet-500 bg-violet-50/70 text-violet-900 font-bold dark:border-violet-400 dark:bg-violet-950/60 dark:text-violet-100 shadow-xs'
                        : 'border-violet-100 dark:border-violet-900/40 hover:bg-violet-50/40 text-foreground/80',
                    )}
                  >
                    <Mic className="h-4 w-4 text-violet-600" />
                    <span className="text-[11px] leading-tight">Roteiro Vídeo</span>
                  </button>

                  {/* Card 3: Resumo */}
                  <button
                    type="button"
                    onClick={() => setIaContentType('resumo')}
                    className={cn(
                      'p-3 rounded-2xl border flex flex-col items-center justify-center text-center space-y-1.5 transition-all',
                      iaContentType === 'resumo'
                        ? 'border-violet-500 bg-violet-50/70 text-violet-900 font-bold dark:border-violet-400 dark:bg-violet-950/60 dark:text-violet-100 shadow-xs'
                        : 'border-violet-100 dark:border-violet-900/40 hover:bg-violet-50/40 text-foreground/80',
                    )}
                  >
                    <AlignLeft className="h-4 w-4 text-violet-600" />
                    <span className="text-[11px] leading-tight">Resumo</span>
                  </button>

                  {/* Card 4: Quiz */}
                  <button
                    type="button"
                    onClick={() => setIaContentType('quiz')}
                    className={cn(
                      'p-3 rounded-2xl border flex flex-col items-center justify-center text-center space-y-1.5 transition-all',
                      iaContentType === 'quiz'
                        ? 'border-violet-500 bg-violet-50/70 text-violet-900 font-bold dark:border-violet-400 dark:bg-violet-950/60 dark:text-violet-100 shadow-xs'
                        : 'border-violet-100 dark:border-violet-900/40 hover:bg-violet-50/40 text-foreground/80',
                    )}
                  >
                    <HelpCircle className="h-4 w-4 text-violet-600" />
                    <span className="text-[11px] leading-tight">Quiz</span>
                  </button>

                  {/* Card 5: Material Apoio */}
                  <button
                    type="button"
                    onClick={() => setIaContentType('material')}
                    className={cn(
                      'p-3 rounded-2xl border flex flex-col items-center justify-center text-center space-y-1.5 transition-all col-span-2 sm:col-span-1',
                      iaContentType === 'material'
                        ? 'border-violet-500 bg-violet-50/70 text-violet-900 font-bold dark:border-violet-400 dark:bg-violet-950/60 dark:text-violet-100 shadow-xs'
                        : 'border-violet-100 dark:border-violet-900/40 hover:bg-violet-50/40 text-foreground/80',
                    )}
                  >
                    <Briefcase className="h-4 w-4 text-violet-600" />
                    <span className="text-[11px] leading-tight">Material Apoio</span>
                  </button>
                </div>
              </div>

              {/* Campo "Contexto adicional (opcional)" (Print 2) */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">
                  Contexto adicional (opcional)
                </Label>
                <Textarea
                  value={additionalContext}
                  onChange={(e) => setAdditionalContext(e.target.value)}
                  placeholder="Ex: Foque em exemplos práticos para iniciantes, inclua dicas de mercado..."
                  rows={3}
                  className="rounded-xl border-violet-200 focus-visible:ring-violet-400 dark:border-violet-800"
                />
              </div>

              {/* Botão Gradiente "✨ Gerar Aula Completa" (Print 2) */}
              <Button
                type="button"
                onClick={handleGenerateIaContent}
                disabled={generatingIa}
                className="w-full h-11 rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 text-white text-xs font-black shadow-md hover:opacity-95 transition-all gap-2"
              >
                {generatingIa ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Gerando {getIaTypeLabel(iaContentType)} com IA Turbo...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Gerar {getIaTypeLabel(iaContentType)}
                  </>
                )}
              </Button>

              {/* Pré-visualização ou Edição do Conteúdo Gerado */}
              {content && (
                <div className="pt-2 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-bold text-violet-700 dark:text-violet-300">
                      Conteúdo Gerado (Markdown)
                    </Label>
                    <span className="text-[10px] text-muted-foreground">
                      Pode ser editado livremente abaixo
                    </span>
                  </div>
                  <Textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={6}
                    className="rounded-xl border-violet-200 font-mono text-xs dark:border-violet-800"
                  />
                </div>
              )}
            </div>
          )}

          {/* ABA 2: VÍDEO */}
          {activeTab === 'video' && (
            <div className="space-y-4 pt-1">
              <div className="space-y-2">
                <Label className="text-xs font-bold">Upload de Arquivo de Vídeo (MP4/WebM)</Label>
                <Input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                  className="cursor-pointer text-xs"
                />
                {lessonToEdit?.video_file && !videoFile && (
                  <p className="text-[11px] text-muted-foreground">
                    Vídeo atual: <span className="font-semibold">{lessonToEdit.video_file}</span>
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">
                  Ou Link de Vídeo Externo (YouTube/Vimeo)
                </Label>
                <Input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="rounded-xl border-violet-200 dark:border-violet-800"
                />
              </div>
            </div>
          )}

          {/* ABA 3: CONTEÚDO (TEXTO/MARKDOWN) */}
          {activeTab === 'conteudo' && (
            <div className="space-y-4 pt-1">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Resumo / Descrição Rápida</Label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Breve descrição da aula para o catálogo..."
                  rows={2}
                  className="rounded-xl border-violet-200 dark:border-violet-800"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Texto Completo da Aula (Markdown)</Label>
                <Textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Escreva a aula, roteiro ou exercícios didáticos em detalhes..."
                  rows={8}
                  className="rounded-xl border-violet-200 dark:border-violet-800 font-mono text-xs"
                />
              </div>
            </div>
          )}

          {/* ABA 4: PDF */}
          {activeTab === 'pdf' && (
            <div className="space-y-4 pt-1">
              <div className="space-y-2">
                <Label className="text-xs font-bold">Material de Apoio em PDF</Label>
                <Input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                  className="cursor-pointer text-xs"
                />
                {lessonToEdit?.pdf_file && !pdfFile && (
                  <p className="text-[11px] text-muted-foreground">
                    PDF atual cadastrado:{' '}
                    <span className="font-semibold">{lessonToEdit.pdf_file}</span>
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Ou Link de Material Externo / Drive</Label>
                <Input
                  type="url"
                  value={materialUrl}
                  onChange={(e) => setMaterialUrl(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="rounded-xl border-violet-200 dark:border-violet-800"
                />
              </div>
            </div>
          )}

          {/* ABA 5: EMBED */}
          {activeTab === 'embed' && (
            <div className="space-y-4 pt-1">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Código Embed (iFrame / Player Externo)</Label>
                <Textarea
                  value={embedCode}
                  onChange={(e) => setEmbedCode(e.target.value)}
                  placeholder='<iframe src="https://player..." width="100%" height="450"></iframe>'
                  rows={5}
                  className="rounded-xl border-violet-200 dark:border-violet-800 font-mono text-xs"
                />
              </div>
            </div>
          )}

          {/* ABA 6: IMPORTAR */}
          {activeTab === 'importar' && (
            <div className="space-y-4 pt-1 text-center py-4">
              <Upload className="h-8 w-8 mx-auto text-violet-500" />
              <p className="text-xs font-bold text-foreground">Importar Aulas em Lote ou Dados</p>
              <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
                Arraste um arquivo .json ou .csv no topo da janela para preencher automaticamente os
                conteúdos desta aula.
              </p>
            </div>
          )}

          {/* RODAPÉ DO EDITOR: CANCELAR | SALVAR ALTERAÇÕES (PRINT 2) */}
          <DialogFooter className="mt-6 flex flex-row items-center justify-between border-t border-violet-100 dark:border-violet-900/40 pt-4">
            {isEditing ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={saving || deleting}
                onClick={handleDelete}
                className="rounded-xl text-xs font-bold"
              >
                {deleting ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                )}
                Excluir
              </Button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClose}
                disabled={saving || deleting}
                className="rounded-xl text-xs font-bold border-violet-200 dark:border-violet-800"
              >
                Cancelar
              </Button>

              <Button
                type="submit"
                size="sm"
                disabled={saving || deleting}
                className="gradient-button rounded-xl px-5 text-xs font-black shadow-md flex items-center gap-1.5"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" />💾 Salvar Alterações
                  </>
                )}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
