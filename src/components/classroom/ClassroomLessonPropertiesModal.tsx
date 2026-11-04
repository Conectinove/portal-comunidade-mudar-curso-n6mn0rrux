import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { LessonVideoFeedbacksPanel } from './LessonVideoFeedbacksPanel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import {
  Copy,
  ArrowUp,
  ArrowDown,
  Trash2,
  Save,
  Loader2,
  Clock,
  Sparkles,
  Video,
  FileText,
  HelpCircle,
  ExternalLink,
  Music,
  BarChart2,
  Layers,
  Code2,
  Paperclip,
  Image as ImageIcon,
  Upload,
  Subtitles,
  Volume2,
} from 'lucide-react'
import {
  updateClassroomLesson,
  deleteClassroomLesson,
  duplicateClassroomLesson,
  reorderClassroomLessons,
} from '@/services/community'
import pb from '@/lib/pocketbase/client'
import type { ClassroomLessonRecord, CourseModuleRecord } from '@/types/community'

interface ClassroomLessonPropertiesModalProps {
  open: boolean
  onClose: () => void
  lesson: ClassroomLessonRecord | null
  module?: CourseModuleRecord | null
  allModuleLessons?: ClassroomLessonRecord[]
  onSaved?: (updated: ClassroomLessonRecord) => void
  onDuplicated?: (duplicated: ClassroomLessonRecord) => void
  onReordered?: () => void
  onDeleted?: (deletedId: string) => void
  onOpenMagicAuthor?: (lesson: ClassroomLessonRecord) => void
}

export function ClassroomLessonPropertiesModal({
  open,
  onClose,
  lesson,
  module: activeModule,
  allModuleLessons = [],
  onSaved,
  onDuplicated,
  onReordered,
  onDeleted,
  onOpenMagicAuthor,
}: ClassroomLessonPropertiesModalProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [durationMinutes, setDurationMinutes] = useState<number>(15)
  const [order, setOrder] = useState<number>(1)
  const [published, setPublished] = useState<boolean>(true)
  const [lessonType, setLessonType] = useState<
    'video' | 'video_anexo' | 'audio' | 'texto' | 'quiz' | 'enquete' | 'flashcards' | 'codigo'
  >('video')
  const [videoUrl, setVideoUrl] = useState('')
  const [captionUrl, setCaptionUrl] = useState('')
  const [materialUrl, setMaterialUrl] = useState('')
  const [audioUrl, setAudioUrl] = useState('')
  const [pollQuestion, setPollQuestion] = useState('')
  const [pollOptionsText, setPollOptionsText] = useState('')
  const [flashcardsList, setFlashcardsList] = useState<
    Array<{
      id: string
      question: string
      answer: string
      image_url?: string
      audio_url?: string
      is_quiz?: boolean
      quiz_options?: string[]
      correct_option_index?: number
    }>
  >([
    {
      id: '1',
      question: '',
      answer: '',
      image_url: '',
      audio_url: '',
      is_quiz: false,
      quiz_options: ['', '', '', ''],
      correct_option_index: 0,
    },
  ])
  const fileInputFlashcardRef = React.useRef<HTMLInputElement | null>(null)
  const fileInputFlashcardAudioRef = React.useRef<HTMLInputElement | null>(null)
  const activeCardIndexForUpload = React.useRef<number | null>(null)
  const activeCardIndexForAudioUpload = React.useRef<number | null>(null)
  const [uploadingCardImage, setUploadingCardImage] = useState<number | null>(null)
  const [uploadingCardAudio, setUploadingCardAudio] = useState<number | null>(null)
  const [codeSnippet, setCodeSnippet] = useState('')
  const [codeLanguage, setCodeLanguage] = useState('javascript')

  const [saving, setSaving] = useState(false)
  const [duplicating, setDuplicating] = useState(false)
  const [reordering, setReordering] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (lesson && open) {
      setTitle(lesson.title || '')
      // Remove marcadores soltos de markdown tipo '## ' que possam ter vindo de testes livres
      const cleanDesc = (lesson.description || '').replace(/^#+\s*/g, '')
      setDescription(cleanDesc)
      setDurationMinutes(lesson.duration_minutes || 15)
      setOrder(typeof lesson.order === 'number' ? lesson.order : 1)
      setPublished(lesson.published ?? true)
      setVideoUrl(lesson.video_url || '')
      setCaptionUrl((lesson as any).caption_url || '')
      setMaterialUrl(lesson.material_url || '')

      // Carrega dados específicos dos novos tipos
      const pf = lesson.premium_features || {}
      const activeFeats = pf.active_features || []

      setPollQuestion(pf.enquete?.question || '')
      setPollOptionsText((pf.enquete?.options || []).join('\n'))

      if (pf.flashcards?.cards && pf.flashcards.cards.length > 0) {
        setFlashcardsList(
          pf.flashcards.cards.map((c) => ({
            id: c.id,
            question: c.question,
            answer: c.answer,
            image_url: c.image_url || '',
            audio_url: c.audio_url || '',
            is_quiz: Boolean(c.is_quiz),
            quiz_options: Array.isArray(c.quiz_options)
              ? c.quiz_options.map(String)
              : ['', '', '', ''],
            correct_option_index:
              typeof c.correct_option_index === 'number' ? c.correct_option_index : 0,
          })),
        )
      } else {
        setFlashcardsList([
          {
            id: '1',
            question: '',
            answer: '',
            image_url: '',
            audio_url: '',
            is_quiz: false,
            quiz_options: ['', '', '', ''],
            correct_option_index: 0,
          },
        ])
      }

      setCodeSnippet(pf.code_block?.code || pf.html_css?.code || '')
      setCodeLanguage(pf.code_block?.language || 'javascript')

      // Detecta áudio salvo em embeds ou link
      const existingAudioEmbed = (lesson.embeds || []).find((em) => em.type === 'audio')
      if (existingAudioEmbed) {
        setAudioUrl(existingAudioEmbed.url || '')
      } else {
        setAudioUrl('')
      }

      // Detecta tipo de aula selecionado
      if (
        activeFeats.includes('flashcards') ||
        (pf.flashcards?.cards && pf.flashcards.cards.length > 0)
      ) {
        setLessonType('flashcards')
      } else if (activeFeats.includes('code_block') || pf.code_block?.code) {
        setLessonType('codigo')
      } else if (activeFeats.includes('enquete') || pf.enquete?.question) {
        setLessonType('enquete')
      } else if (existingAudioEmbed) {
        setLessonType('audio')
      } else if (lesson.video_file) {
        setLessonType('video_anexo')
      } else if (lesson.quiz_config && Object.keys(lesson.quiz_config).length > 0) {
        setLessonType('quiz')
      } else if (lesson.content && !lesson.video_url) {
        setLessonType('texto')
      } else {
        setLessonType('video')
      }
    }
  }, [lesson, open])

  if (!lesson) return null

  // Aulas do módulo ordenadas
  const sorted = allModuleLessons.slice().sort((a, b) => (a.order || 0) - (b.order || 0))
  const currentIndex = sorted.findIndex((l) => l.id === lesson.id)
  const canMoveUp = currentIndex > 0
  const canMoveDown = currentIndex >= 0 && currentIndex < sorted.length - 1

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanTitle = title.trim()
    if (!cleanTitle) {
      toast.error('Informe o título da aula')
      return
    }

    // Sanitização de descrição: limpa cabeçalhos soltos de markdown '##'
    const cleanDescription = description.trim().replace(/^#+\s*/g, '')

    setSaving(true)
    try {
      // Monta premium_features mesclando existentes com as novidades
      const currentPf = lesson.premium_features || {}
      const activeFeaturesSet = new Set(currentPf.active_features || [])

      let updatedEnquete = currentPf.enquete
      let updatedFlashcards = currentPf.flashcards
      let updatedCodeBlock = currentPf.code_block

      if (lessonType === 'enquete') {
        activeFeaturesSet.add('enquete')
        const rawOptions = pollOptionsText
          .split(/[\n,]/)
          .map((s) => s.trim())
          .filter(Boolean)
        const options = rawOptions.length >= 2 ? rawOptions : ['Sim', 'Não']
        updatedEnquete = {
          question: pollQuestion.trim() || 'Qual é a sua opinião sobre este conteúdo?',
          options,
          poll_id: currentPf.enquete?.poll_id || lesson.id,
        }
      }

      if (lessonType === 'flashcards') {
        activeFeaturesSet.add('flashcards')
        const validCards = flashcardsList
          .filter(
            (c) =>
              c.question.trim() || c.answer.trim() || c.image_url?.trim() || c.audio_url?.trim(),
          )
          .map((c, idx) => ({
            id: c.id || String(idx + 1),
            question: c.question.trim() || `Pergunta ${idx + 1}`,
            answer: c.answer.trim() || 'Resposta',
            image_url: c.image_url?.trim() || undefined,
            audio_url: c.audio_url?.trim() || undefined,
            is_quiz: Boolean(c.is_quiz),
            quiz_options: c.is_quiz
              ? (c.quiz_options || []).map((o) => o.trim()).filter(Boolean)
              : undefined,
            correct_option_index: c.is_quiz ? (c.correct_option_index ?? 0) : undefined,
          }))
        updatedFlashcards = {
          title: cleanTitle,
          cards:
            validCards.length > 0
              ? validCards
              : [{ id: '1', question: 'Conceito chave', answer: 'Explicação' }],
        }
      }

      if (lessonType === 'codigo') {
        activeFeaturesSet.add('code_block')
        updatedCodeBlock = {
          code: codeSnippet.trim() || '// Digite seu código aqui',
          language: codeLanguage || 'javascript',
          title: cleanTitle,
        }
      }

      // Trata áudio nos embeds
      let updatedEmbeds = [...(lesson.embeds || [])]
      if (lessonType === 'audio' && audioUrl.trim()) {
        const audioIdx = updatedEmbeds.findIndex((em) => em.type === 'audio')
        const newAudioItem = {
          id: audioIdx >= 0 ? updatedEmbeds[audioIdx].id : `audio-${Date.now()}`,
          type: 'audio' as const,
          url: audioUrl.trim(),
          title: cleanTitle,
        }
        if (audioIdx >= 0) {
          updatedEmbeds[audioIdx] = newAudioItem
        } else {
          updatedEmbeds.push(newAudioItem)
        }
      }

      const updated = await updateClassroomLesson(lesson.id, {
        title: cleanTitle,
        description: cleanDescription,
        duration_minutes: Number(durationMinutes) || 15,
        order: Number(order) || lesson.order,
        published,
        video_url: videoUrl.trim() || undefined,
        caption_url: captionUrl.trim() || undefined,
        material_url: materialUrl.trim() || undefined,
        embeds: updatedEmbeds,
        premium_features: {
          ...currentPf,
          active_features: Array.from(activeFeaturesSet),
          enquete: updatedEnquete,
          flashcards: updatedFlashcards,
          code_block: updatedCodeBlock,
        },
      })

      toast.success('Propriedades da aula salvas com sucesso!')
      onSaved?.(updated)
      onClose()
    } catch (err: any) {
      console.error(err)
      toast.error(err?.message || 'Erro ao salvar propriedades da aula')
    } finally {
      setSaving(false)
    }
  }

  const handleDuplicate = async () => {
    setDuplicating(true)
    try {
      const cloned = await duplicateClassroomLesson(lesson.id)
      toast.success(`Aula "${cloned.title}" duplicada com sucesso!`)
      onDuplicated?.(cloned)
      onClose()
    } catch (err: any) {
      console.error(err)
      toast.error(err?.message || 'Falha ao duplicar aula')
    } finally {
      setDuplicating(false)
    }
  }

  const handleReorder = async (direction: 'up' | 'down') => {
    if (currentIndex === -1) return
    const targetIdx = direction === 'up' ? currentIndex - 1 : currentIndex + 1
    if (targetIdx < 0 || targetIdx >= sorted.length) return

    setReordering(true)
    try {
      const newSorted = [...sorted]
      const [moved] = newSorted.splice(currentIndex, 1)
      newSorted.splice(targetIdx, 0, moved)

      await reorderClassroomLessons(newSorted.map((l) => l.id))
      toast.success(`Ordem da aula atualizada! Posição #${targetIdx + 1} na sequência.`)
      onReordered?.()
      onClose()
    } catch (err: any) {
      console.error(err)
      toast.error('Erro ao reordenar aula')
    } finally {
      setReordering(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm(`Tem certeza que deseja excluir a aula "${lesson.title}"?`)) return
    setDeleting(true)
    try {
      await deleteClassroomLesson(lesson.id)
      toast.success(`Aula "${lesson.title}" excluída com sucesso!`)
      onDeleted?.(lesson.id)
      onClose()
    } catch (err: any) {
      console.error(err)
      toast.error('Erro ao excluir aula')
    } finally {
      setDeleting(false)
    }
  }

  const handleUploadFlashcardImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    const cardIdx = activeCardIndexForUpload.current
    if (!file || cardIdx === null || cardIdx === undefined) return

    setUploadingCardImage(cardIdx)
    try {
      let uploadedUrl = ''
      try {
        const formData = new FormData()
        formData.append('title', `flashcard-${Date.now()}`)
        formData.append('slide_images', file)
        const record = await (pb.collection('carrossel_slides') as any).create(formData)
        if (record?.slide_images?.[0]) {
          uploadedUrl = pb.files.getUrl(record, record.slide_images[0])
        }
      } catch (errUpload) {
        console.warn('Fallback para URL de objeto:', errUpload)
      }

      if (!uploadedUrl) {
        uploadedUrl = URL.createObjectURL(file)
      }

      setFlashcardsList((prev) =>
        prev.map((c, i) => (i === cardIdx ? { ...c, image_url: uploadedUrl } : c)),
      )
      toast.success('Imagem anexada ao flashcard com sucesso!')
    } catch {
      toast.error('Erro ao anexar imagem do flashcard')
    } finally {
      setUploadingCardImage(null)
      if (fileInputFlashcardRef.current) {
        fileInputFlashcardRef.current.value = ''
      }
    }
  }

  const handleUploadFlashcardAudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    const cardIdx = activeCardIndexForAudioUpload.current
    if (!file || cardIdx === null || cardIdx === undefined) return

    setUploadingCardAudio(cardIdx)
    try {
      let uploadedUrl = ''
      try {
        const formData = new FormData()
        formData.append('title', `flashcard-audio-${Date.now()}`)
        formData.append('audio_file', file)
        const record = await (pb.collection('classroom_lessons') as any).create(formData)
        if (record?.audio_file) {
          uploadedUrl = pb.files.getUrl(record, record.audio_file)
        }
      } catch (errUpload) {
        console.warn('Fallback para URL de objeto de áudio:', errUpload)
      }

      if (!uploadedUrl) {
        uploadedUrl = URL.createObjectURL(file)
      }

      setFlashcardsList((prev) =>
        prev.map((c, i) => (i === cardIdx ? { ...c, audio_url: uploadedUrl } : c)),
      )
      toast.success('Áudio anexado ao flashcard com sucesso!')
    } catch {
      toast.error('Erro ao anexar áudio do flashcard')
    } finally {
      setUploadingCardAudio(null)
      if (fileInputFlashcardAudioRef.current) {
        fileInputFlashcardAudioRef.current.value = ''
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <input
        ref={fileInputFlashcardRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handleUploadFlashcardImage(e)}
      />
      <input
        ref={fileInputFlashcardAudioRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={(e) => void handleUploadFlashcardAudio(e)}
      />
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border-violet-100 dark:border-violet-900/50 p-6 sm:p-7 shadow-2xl">
        <DialogHeader className="space-y-1.5 pb-2 border-b border-border">
          <div className="flex items-center justify-between gap-3">
            <DialogTitle className="text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 via-purple-600 to-pink-600 text-white shadow-sm text-sm font-black">
                #{order}
              </span>
              Edição Avançada da Aula
            </DialogTitle>
            <div className="flex items-center gap-2">
              {Array.isArray(lesson.tags) && lesson.tags.includes('MagicAuthor') && (
                <Badge className="bg-gradient-to-r from-violet-600/20 to-fuchsia-600/20 border-violet-400/40 text-violet-700 dark:text-violet-300 font-bold">
                  MagicAuthor
                </Badge>
              )}
              <Badge
                variant="outline"
                className={
                  published
                    ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 font-bold'
                    : 'border-amber-500 text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 font-bold'
                }
              >
                {published ? 'Publicada' : 'Oculta/Rascunho'}
              </Badge>
            </div>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            {activeModule ? `Módulo: ${activeModule.title} · ` : ''}Configure título, sequência,
            tipo, links de vídeo e materiais da aula.
          </DialogDescription>
        </DialogHeader>

        {/* Barra de Ações Rápidas: Reordenar / Duplicar / MagicAuthor / Excluir */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/40">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-muted-foreground mr-1">Sequência:</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!canMoveUp || reordering}
              onClick={() => handleReorder('up')}
              className="h-8 rounded-xl text-xs gap-1 font-bold border-violet-200 dark:border-violet-800"
              title="Mover aula para cima na sequência"
            >
              <ArrowUp className="h-3.5 w-3.5" /> Subir
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!canMoveDown || reordering}
              onClick={() => handleReorder('down')}
              className="h-8 rounded-xl text-xs gap-1 font-bold border-violet-200 dark:border-violet-800"
              title="Mover aula para baixo na sequência"
            >
              <ArrowDown className="h-3.5 w-3.5" /> Descer
            </Button>
          </div>

          <div className="flex items-center gap-2">
            {onOpenMagicAuthor && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  onClose()
                  onOpenMagicAuthor(lesson)
                }}
                className="h-8 rounded-xl text-xs gap-1.5 font-bold border-pink-200 text-pink-700 hover:bg-pink-50 dark:border-pink-800 dark:text-pink-300 shadow-2xs"
                title="Editar blocos com MagicAuthor"
              >
                <Sparkles className="h-3.5 w-3.5 text-pink-500" />
                MagicAuthor
              </Button>
            )}

            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={duplicating}
              onClick={handleDuplicate}
              className="h-8 rounded-xl text-xs gap-1.5 font-bold bg-white dark:bg-zinc-800 shadow-xs hover:bg-violet-100"
            >
              {duplicating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-violet-600" />
              )}
              Duplicar Aula
            </Button>

            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={deleting}
              onClick={handleDelete}
              className="h-8 rounded-xl text-xs gap-1 font-bold text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30"
            >
              <Trash2 className="h-3.5 w-3.5" /> Excluir
            </Button>
          </div>
        </div>

        {/* Formulário Principal */}
        <form onSubmit={handleSave} className="space-y-4 pt-1">
          {/* Título da Aula */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-foreground">Título da Aula *</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Células, Linhas, Colunas e Formatação Financeira"
              className="rounded-2xl h-11 text-sm font-semibold border-violet-100 dark:border-violet-900 focus:ring-violet-500"
              required
            />
          </div>

          {/* Grid: Ordem / Posição, Duração e Tipo */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">Ordem na Sequência</Label>
              <Input
                type="number"
                min={1}
                value={order}
                onChange={(e) => setOrder(Number(e.target.value) || 1)}
                className="rounded-xl h-10 text-xs border-violet-100 dark:border-violet-900 font-bold"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground flex items-center gap-1">
                <Clock className="h-3 w-3 text-muted-foreground" />
                <span>Duração (minutos)</span>
              </Label>
              <Input
                type="number"
                min={1}
                max={300}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value) || 15)}
                className="rounded-xl h-10 text-xs border-violet-100 dark:border-violet-900 font-bold"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">Tipo de Aula e Conteúdo</Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-0.5">
                <Button
                  type="button"
                  size="sm"
                  variant={lessonType === 'video' ? 'default' : 'outline'}
                  onClick={() => setLessonType('video')}
                  className={`h-8 px-2 rounded-xl text-[11px] font-bold ${
                    lessonType === 'video' ? 'bg-violet-600 text-white' : ''
                  }`}
                >
                  <Video className="h-3 w-3 mr-1 shrink-0" /> Vídeo URL
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={lessonType === 'video_anexo' ? 'default' : 'outline'}
                  onClick={() => setLessonType('video_anexo')}
                  className={`h-8 px-2 rounded-xl text-[11px] font-bold ${
                    lessonType === 'video_anexo' ? 'bg-violet-600 text-white' : ''
                  }`}
                >
                  <Paperclip className="h-3 w-3 mr-1 shrink-0" /> Vídeo Anexo
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={lessonType === 'audio' ? 'default' : 'outline'}
                  onClick={() => setLessonType('audio')}
                  className={`h-8 px-2 rounded-xl text-[11px] font-bold ${
                    lessonType === 'audio' ? 'bg-violet-600 text-white' : ''
                  }`}
                >
                  <Music className="h-3 w-3 mr-1 shrink-0" /> Áudio
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={lessonType === 'enquete' ? 'default' : 'outline'}
                  onClick={() => setLessonType('enquete')}
                  className={`h-8 px-2 rounded-xl text-[11px] font-bold ${
                    lessonType === 'enquete' ? 'bg-violet-600 text-white' : ''
                  }`}
                >
                  <BarChart2 className="h-3 w-3 mr-1 shrink-0" /> Enquete
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={lessonType === 'flashcards' ? 'default' : 'outline'}
                  onClick={() => setLessonType('flashcards')}
                  className={`h-8 px-2 rounded-xl text-[11px] font-bold ${
                    lessonType === 'flashcards' ? 'bg-violet-600 text-white' : ''
                  }`}
                >
                  <Layers className="h-3 w-3 mr-1 shrink-0" /> Flashcards
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={lessonType === 'codigo' ? 'default' : 'outline'}
                  onClick={() => setLessonType('codigo')}
                  className={`h-8 px-2 rounded-xl text-[11px] font-bold ${
                    lessonType === 'codigo' ? 'bg-violet-600 text-white' : ''
                  }`}
                >
                  <Code2 className="h-3 w-3 mr-1 shrink-0" /> Código
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={lessonType === 'texto' ? 'default' : 'outline'}
                  onClick={() => setLessonType('texto')}
                  className={`h-8 px-2 rounded-xl text-[11px] font-bold ${
                    lessonType === 'texto' ? 'bg-violet-600 text-white' : ''
                  }`}
                >
                  <FileText className="h-3 w-3 mr-1 shrink-0" /> Texto
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={lessonType === 'quiz' ? 'default' : 'outline'}
                  onClick={() => setLessonType('quiz')}
                  className={`h-8 px-2 rounded-xl text-[11px] font-bold ${
                    lessonType === 'quiz' ? 'bg-violet-600 text-white' : ''
                  }`}
                >
                  <HelpCircle className="h-3 w-3 mr-1 shrink-0" /> Quiz
                </Button>
              </div>
            </div>
          </div>

          {/* Status Publicação */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/40 border border-border/60">
            <div>
              <span className="text-xs font-bold text-foreground block">Publicação da Aula</span>
              <span className="text-[11px] text-muted-foreground block">
                {published
                  ? 'Visível para os alunos na trilha'
                  : 'Oculta para alunos (rascunho pedagógico)'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={published ? 'default' : 'outline'}
                onClick={() => setPublished(true)}
                className={`rounded-xl text-xs font-bold h-8 ${
                  published ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''
                }`}
              >
                Publicada
              </Button>
              <Button
                type="button"
                size="sm"
                variant={!published ? 'default' : 'outline'}
                onClick={() => setPublished(false)}
                className={`rounded-xl text-xs font-bold h-8 ${
                  !published ? 'bg-amber-600 hover:bg-amber-700 text-white' : ''
                }`}
              >
                Rascunho
              </Button>
            </div>
          </div>

          {/* Descrição / Resumo */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-foreground">Descrição da Aula</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Resumo objetivo dos tópicos ensinados nesta aula..."
              rows={2}
              className="rounded-2xl text-xs border-violet-100 dark:border-violet-900"
            />
          </div>

          {/* Configurações específicas conforme o tipo selecionado */}
          {lessonType === 'audio' && (
            <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 dark:bg-amber-950/20 dark:border-amber-900/40 space-y-2">
              <Label className="text-xs font-bold text-amber-950 dark:text-amber-300 flex items-center gap-1.5">
                <Music className="h-3.5 w-3.5 text-amber-600" />
                <span>URL do Áudio (MP3, Podcast ou Spotify)</span>
              </Label>
              <Input
                value={audioUrl}
                onChange={(e) => setAudioUrl(e.target.value)}
                placeholder="https://exemplo.com/aula-audio.mp3 ou link de podcast"
                className="rounded-xl h-9 text-xs bg-white dark:bg-neutral-900 font-mono"
              />
              <p className="text-[11px] text-amber-800 dark:text-amber-400">
                O aluno terá um player de áudio dedicado com controles de reprodução inline.
              </p>
            </div>
          )}

          {lessonType === 'video_anexo' && (
            <div className="p-3.5 rounded-2xl bg-violet-50/70 border border-violet-200 dark:bg-violet-950/20 dark:border-violet-900/40 space-y-2">
              <Label className="text-xs font-bold text-violet-950 dark:text-violet-300 flex items-center gap-1.5">
                <Paperclip className="h-3.5 w-3.5 text-violet-600" />
                <span>Vídeo Anexado ou URL Direta de MP4</span>
              </Label>
              <Input
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://cdn.exemplo.com/aula.mp4"
                className="rounded-xl h-9 text-xs bg-white dark:bg-neutral-900 font-mono"
              />
              <p className="text-[11px] text-violet-800 dark:text-violet-400">
                {lesson.video_file
                  ? `Arquivo já anexado no banco: ${lesson.video_file}. Para trocar o arquivo binário use o Editor Avançado.`
                  : 'Insira o link direto de arquivo de vídeo ou use o Editor Avançado para fazer upload do arquivo MP4.'}
              </p>
            </div>
          )}

          {lessonType === 'enquete' && (
            <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200 dark:bg-blue-950/20 dark:border-blue-900/40 space-y-2.5">
              <Label className="text-xs font-bold text-blue-950 dark:text-blue-300 flex items-center gap-1.5">
                <BarChart2 className="h-3.5 w-3.5 text-blue-600" />
                <span>Enquete Rápida da Aula</span>
              </Label>
              <div>
                <Label className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">
                  Pergunta:
                </Label>
                <Input
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  placeholder="Ex: Você já aplicou este conceito na sua rotina?"
                  className="rounded-xl h-9 text-xs bg-white dark:bg-neutral-900 mt-1"
                />
              </div>
              <div>
                <Label className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">
                  Opções de Resposta (uma por linha ou separadas por vírgula):
                </Label>
                <Textarea
                  value={pollOptionsText}
                  onChange={(e) => setPollOptionsText(e.target.value)}
                  placeholder="Sim, já utilizo&#10;Ainda não, vou começar&#10;Tenho dúvidas"
                  rows={3}
                  className="rounded-xl text-xs bg-white dark:bg-neutral-900 mt-1"
                />
              </div>
              <p className="text-[11px] text-blue-800 dark:text-blue-400">
                Os votos dos alunos são salvos na coleção{' '}
                <code className="font-mono">poll_votes</code> com apuração em tempo real.
              </p>
            </div>
          )}

          {lessonType === 'flashcards' && (
            <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-900/40 space-y-2.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-emerald-950 dark:text-emerald-300 flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Cartões de Memorização (Flashcards)</span>
                </Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setFlashcardsList((prev) => [
                      ...prev,
                      {
                        id: String(Date.now()),
                        question: '',
                        answer: '',
                        is_quiz: false,
                        quiz_options: ['', '', '', ''],
                        correct_option_index: 0,
                      },
                    ])
                  }
                  className="h-7 px-2 text-[11px] font-bold rounded-lg border-emerald-300 text-emerald-800 dark:text-emerald-300"
                >
                  + Adicionar Cartão
                </Button>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {flashcardsList.map((card, idx) => (
                  <div
                    key={card.id || idx}
                    className="p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-emerald-100 dark:border-emerald-900/50 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                        Cartão #{idx + 1}
                      </span>
                      {flashcardsList.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setFlashcardsList((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-[10px] font-bold text-rose-500 hover:text-rose-700"
                        >
                          Remover
                        </button>
                      )}
                    </div>
                    <Input
                      value={card.question}
                      onChange={(e) => {
                        const val = e.target.value
                        setFlashcardsList((prev) =>
                          prev.map((c, i) => (i === idx ? { ...c, question: val } : c)),
                        )
                      }}
                      placeholder="Frente: Pergunta ou conceito..."
                      className="rounded-lg h-8 text-xs"
                    />
                    <Input
                      value={card.answer}
                      onChange={(e) => {
                        const val = e.target.value
                        setFlashcardsList((prev) =>
                          prev.map((c, i) => (i === idx ? { ...c, answer: val } : c)),
                        )
                      }}
                      placeholder="Verso: Resposta ou explicação..."
                      className="rounded-lg h-8 text-xs"
                    />

                    {/* Campo de Imagem (URL ou Anexar Arquivo) */}
                    <div className="flex items-center gap-2 pt-0.5">
                      <div className="relative flex-1">
                        <Input
                          value={card.image_url || ''}
                          onChange={(e) => {
                            const val = e.target.value
                            setFlashcardsList((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, image_url: val } : c)),
                            )
                          }}
                          placeholder="URL da imagem ilustrativa (opcional)..."
                          className="rounded-lg h-7 text-[11px] pr-8"
                        />
                        {card.image_url && (
                          <button
                            type="button"
                            onClick={() =>
                              setFlashcardsList((prev) =>
                                prev.map((c, i) => (i === idx ? { ...c, image_url: '' } : c)),
                              )
                            }
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-rose-500 text-xs"
                            title="Remover imagem"
                          >
                            ×
                          </button>
                        )}
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={uploadingCardImage === idx}
                        onClick={() => {
                          activeCardIndexForUpload.current = idx
                          fileInputFlashcardRef.current?.click()
                        }}
                        className="h-7 px-2 text-[10px] font-bold rounded-lg shrink-0 gap-1 border-emerald-200 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/60"
                        title="Anexar arquivo de imagem do computador"
                      >
                        <Upload className="w-3 h-3" />
                        <span>{uploadingCardImage === idx ? 'Enviando...' : 'Anexar'}</span>
                      </Button>

                      {card.image_url && (
                        <div
                          className="w-7 h-7 rounded-md border border-emerald-300 overflow-hidden shrink-0 bg-neutral-100"
                          title="Preview da imagem do card"
                        >
                          <img
                            src={card.image_url}
                            alt={`Preview card ${idx + 1}`}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              ;(e.currentTarget as HTMLElement).style.display = 'none'
                            }}
                          />
                        </div>
                      )}
                    </div>

                    {/* Campo de Áudio do Card (URL ou Anexar Áudio) */}
                    <div className="flex items-center gap-2 pt-0.5">
                      <div className="relative flex-1">
                        <Input
                          value={card.audio_url || ''}
                          onChange={(e) => {
                            const val = e.target.value
                            setFlashcardsList((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, audio_url: val } : c)),
                            )
                          }}
                          placeholder="URL do áudio / pronúncia (opcional)..."
                          className="rounded-lg h-7 text-[11px] pr-8"
                        />
                        {card.audio_url && (
                          <button
                            type="button"
                            onClick={() =>
                              setFlashcardsList((prev) =>
                                prev.map((c, i) => (i === idx ? { ...c, audio_url: '' } : c)),
                              )
                            }
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-rose-500 text-xs"
                            title="Remover áudio"
                          >
                            ×
                          </button>
                        )}
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={uploadingCardAudio === idx}
                        onClick={() => {
                          activeCardIndexForAudioUpload.current = idx
                          fileInputFlashcardAudioRef.current?.click()
                        }}
                        className="h-7 px-2 text-[10px] font-bold rounded-lg shrink-0 gap-1 border-emerald-200 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/60"
                        title="Anexar arquivo de áudio (MP3/WAV/OGG)"
                      >
                        <Volume2 className="w-3 h-3" />
                        <span>{uploadingCardAudio === idx ? 'Enviando...' : 'Áudio'}</span>
                      </Button>
                    </div>

                    {/* Módulo de Mini-Quiz no Flashcard */}
                    <div className="mt-2 pt-2 border-t border-emerald-200/60 dark:border-emerald-800/40 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2 text-[11px] font-bold text-emerald-950 dark:text-emerald-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(card.is_quiz)}
                            onChange={(e) => {
                              const checked = e.target.checked
                              setFlashcardsList((prev) =>
                                prev.map((c, i) =>
                                  i === idx
                                    ? {
                                        ...c,
                                        is_quiz: checked,
                                        quiz_options:
                                          c.quiz_options && c.quiz_options.length >= 2
                                            ? c.quiz_options
                                            : ['', '', '', ''],
                                        correct_option_index: c.correct_option_index ?? 0,
                                      }
                                    : c,
                                ),
                              )
                            }}
                            className="rounded text-emerald-600 focus:ring-emerald-500 h-3.5 w-3.5"
                          />
                          <span>Transformar em Mini-Quiz (múltipla escolha interativa)</span>
                        </label>
                        {card.is_quiz && (
                          <span className="text-[10px] bg-emerald-200/80 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200 px-2 py-0.5 rounded-full font-bold">
                            Mini-Quiz Ativo
                          </span>
                        )}
                      </div>

                      {card.is_quiz && (
                        <div className="p-2.5 rounded-xl bg-white/80 dark:bg-neutral-900/80 border border-emerald-200 dark:border-emerald-800 space-y-1.5">
                          <p className="text-[10px] text-neutral-500 dark:text-neutral-400 font-medium">
                            Defina as alternativas e marque qual é a{' '}
                            <strong className="text-emerald-700 dark:text-emerald-300">
                              correta
                            </strong>
                            :
                          </p>
                          {(card.quiz_options || ['', '', '', '']).map((opt, optIdx) => {
                            const isCorrect = (card.correct_option_index ?? 0) === optIdx
                            return (
                              <div key={optIdx} className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setFlashcardsList((prev) =>
                                      prev.map((c, i) =>
                                        i === idx ? { ...c, correct_option_index: optIdx } : c,
                                      ),
                                    )
                                  }}
                                  className={`w-6 h-6 rounded-md text-[10px] font-black shrink-0 border transition ${
                                    isCorrect
                                      ? 'bg-emerald-600 text-white border-emerald-700 shadow-2xs'
                                      : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700 border-neutral-300'
                                  }`}
                                  title={isCorrect ? 'Opção correta' : 'Marcar como opção correta'}
                                >
                                  {String.fromCharCode(65 + optIdx)}
                                </button>
                                <Input
                                  value={opt}
                                  onChange={(e) => {
                                    const val = e.target.value
                                    setFlashcardsList((prev) =>
                                      prev.map((c, i) => {
                                        if (i !== idx) return c
                                        const nextOpts = [...(c.quiz_options || ['', '', '', ''])]
                                        nextOpts[optIdx] = val
                                        return { ...c, quiz_options: nextOpts }
                                      }),
                                    )
                                  }}
                                  placeholder={`Alternativa ${String.fromCharCode(65 + optIdx)}...`}
                                  className={`h-7 text-[11px] rounded-lg ${
                                    isCorrect
                                      ? 'border-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20'
                                      : ''
                                  }`}
                                />
                                {isCorrect && (
                                  <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-bold shrink-0">
                                    ✓ Correta
                                  </span>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {lessonType === 'codigo' && (
            <div className="p-3.5 rounded-2xl bg-neutral-900 border border-neutral-800 text-neutral-100 space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                  <Code2 className="h-3.5 w-3.5 text-purple-400" />
                  <span>Bloco de Código Didático</span>
                </Label>
                <select
                  value={codeLanguage}
                  onChange={(e) => setCodeLanguage(e.target.value)}
                  className="bg-neutral-800 text-neutral-200 text-[11px] rounded-lg px-2 py-1 border border-neutral-700 font-mono"
                >
                  <option value="javascript">JavaScript</option>
                  <option value="typescript">TypeScript</option>
                  <option value="python">Python</option>
                  <option value="html">HTML/CSS</option>
                  <option value="sql">SQL</option>
                  <option value="bash">Bash / Shell</option>
                  <option value="json">JSON</option>
                </select>
              </div>
              <Textarea
                value={codeSnippet}
                onChange={(e) => setCodeSnippet(e.target.value)}
                placeholder="// Cole ou escreva o código didático aqui..."
                rows={5}
                className="font-mono text-xs bg-neutral-950 border-neutral-800 text-neutral-200 rounded-xl"
              />
              <p className="text-[10px] text-neutral-400">
                O aluno verá o código em caixa monoespaçada estilizada com botão instantâneo de
                "Copiar código".
              </p>
            </div>
          )}

          {/* URLs de Vídeo, Legenda e Material (sempre disponíveis) */}
          <div className="space-y-3 pt-1">
            {lessonType !== 'video_anexo' && (
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Video className="h-3.5 w-3.5 text-violet-600" />
                  <span>URL do Vídeo / Player (YouTube, Vimeo, MP4 ou Embed)</span>
                </Label>
                <Input
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="rounded-xl h-10 text-xs border-violet-100 dark:border-violet-900 font-mono"
                />
              </div>
            )}

            {/* URL de Legenda (VTT) para Vídeo Externo ou Anexado */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Subtitles className="h-3.5 w-3.5 text-violet-600" />
                <span>URL da Legenda (WebVTT .vtt ou link de legendas)</span>
              </Label>
              <Input
                value={captionUrl}
                onChange={(e) => setCaptionUrl(e.target.value)}
                placeholder="https://exemplo.com/legendas-aula.vtt"
                className="rounded-xl h-10 text-xs border-violet-100 dark:border-violet-900 font-mono"
              />
              <p className="text-[11px] text-muted-foreground">
                Habilita o botão de legendas (CC) no player de vídeo e no vídeo anexado inline.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <ExternalLink className="h-3.5 w-3.5 text-pink-600" />
                <span>URL do Material de Apoio / Planilha / PDF</span>
              </Label>
              <Input
                value={materialUrl}
                onChange={(e) => setMaterialUrl(e.target.value)}
                placeholder="https://exemplo.com/material-apoio.pdf"
                className="rounded-xl h-10 text-xs border-violet-100 dark:border-violet-900 font-mono"
              />
            </div>

            {/* Painel de Feedbacks dos Alunos no Vídeo */}
            <LessonVideoFeedbacksPanel lessonId={lesson.id} />
          </div>

          {/* Botões do Rodapé */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl text-xs font-bold h-9"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:opacity-95 text-white text-xs font-black shadow-xs gap-1.5 h-9"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Salvar Aula
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
