import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import {
  Copy,
  ArrowUp,
  ArrowDown,
  Trash2,
  Save,
  Loader2,
  Calendar,
  Clock,
  Link as LinkIcon,
  Video,
  FileText,
  AlertCircle,
} from 'lucide-react'
import {
  updateClassLesson,
  createClassLesson,
  deleteClassLesson,
  listClassLessons,
} from '@/services/community'
import type { ClassLessonRecord } from '@/types/community'

interface ModalEditarAulaProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  lesson: ClassLessonRecord | null
  classId: string
  className?: string
  allLessons?: ClassLessonRecord[]
  onLessonCreated?: (created: ClassLessonRecord) => void
  onLessonUpdated?: (updated: ClassLessonRecord) => void
  onLessonDuplicated?: (newLesson: ClassLessonRecord) => void
  onLessonsReordered?: (refreshedLessons: ClassLessonRecord[]) => void
  onLessonDeleted?: (deletedId: string) => void
}

export function ModalEditarAula({
  open,
  onOpenChange,
  lesson,
  classId,
  className,
  allLessons = [],
  onLessonCreated,
  onLessonUpdated,
  onLessonDuplicated,
  onLessonsReordered,
  onLessonDeleted,
}: ModalEditarAulaProps) {
  const { toast } = useToast()

  const isCreating = !lesson

  // Lista filtrada: um item null na prop allLessons (aula deletada / fetch parcial) não pode quebrar o modal
  const safeAllLessons = (allLessons || []).filter(
    (l): l is ClassLessonRecord => !!l && typeof l === 'object',
  )

  const [title, setTitle] = useState('')
  const [order, setOrder] = useState<number>(1)
  const [durationMinutes, setDurationMinutes] = useState<number>(90)
  const [scheduledDate, setScheduledDate] = useState('')
  const [status, setStatus] = useState<'agendada' | 'em_andamento' | 'concluida'>('agendada')
  const [summary, setSummary] = useState('')
  const [materialUrl, setMaterialUrl] = useState('')
  const [recordingUrl, setRecordingUrl] = useState('')

  const [saving, setSaving] = useState(false)
  const [duplicating, setDuplicating] = useState(false)
  const [reordering, setReordering] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (open) {
      if (lesson) {
        setTitle(lesson.title || '')
        setOrder(typeof lesson.order === 'number' ? lesson.order : 1)
        setDurationMinutes(
          typeof lesson.duration_minutes === 'number' ? lesson.duration_minutes : 90,
        )
        // Formata data ISO para YYYY-MM-DDTHH:mm se presente
        if (lesson.scheduled_date) {
          try {
            const d = new Date(lesson.scheduled_date)
            if (!isNaN(d.getTime())) {
              // ISO slice(0, 16) ajustado para fuso local se possível
              const tzOffset = d.getTimezoneOffset() * 60000
              const localISOTime = new Date(d.getTime() - tzOffset).toISOString().slice(0, 16)
              setScheduledDate(localISOTime)
            } else {
              setScheduledDate('')
            }
          } catch {
            setScheduledDate('')
          }
        } else {
          setScheduledDate('')
        }
        setStatus(lesson.status || 'agendada')
        setSummary(lesson.summary || '')
        setMaterialUrl(lesson.material_url || '')
        setRecordingUrl(lesson.recording_url || '')
      } else {
        // Modo criação: calcula próxima ordem na turma
        const nextOrder =
          safeAllLessons.length > 0
            ? Math.max(...safeAllLessons.map((l) => Number(l.order) || 0)) + 1
            : 1
        setTitle('')
        setOrder(nextOrder)
        setDurationMinutes(90)
        setScheduledDate('')
        setStatus('agendada')
        setSummary('')
        setMaterialUrl('')
        setRecordingUrl('')
      }
    }
  }, [lesson, open, allLessons])

  if (!open) return null

  // Ordena aulas da turma por 'order'
  const currentClassLessons = safeAllLessons.slice().sort((a, b) => (a.order || 0) - (b.order || 0))

  // lesson pode ser null (modo criação) — comparar sem acessar .id de null
  const currentIndex = currentClassLessons.findIndex((l) => l?.id === lesson?.id)
  const canMoveUp = currentIndex > 0
  const canMoveDown = currentIndex >= 0 && currentIndex < currentClassLessons.length - 1

  // Salvar alterações ou criar nova lição
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      toast({
        title: 'Título obrigatório',
        description: 'Por favor informe o título da aula.',
        variant: 'destructive',
      })
      return
    }

    if (isCreating && !classId) {
      toast({
        title: 'Turma não selecionada',
        description: 'Selecione uma turma para vincular a lição.',
        variant: 'destructive',
      })
      return
    }

    setSaving(true)
    try {
      let isoDate: string | undefined = undefined
      if (scheduledDate) {
        const parsed = new Date(scheduledDate)
        if (!isNaN(parsed.getTime())) {
          isoDate = parsed.toISOString()
        }
      }

      if (isCreating) {
        const created = await createClassLesson({
          class: classId,
          title: title.trim(),
          order: Number(order) || 1,
          duration_minutes: Number(durationMinutes) || 90,
          scheduled_date: isoDate,
          status,
          summary: summary.trim() || undefined,
          material_url: materialUrl.trim() || undefined,
          recording_url: recordingUrl.trim() || undefined,
        })

        toast({
          title: 'Lição criada com sucesso!',
          description: `"${created.title}" adicionada à grade da turma.`,
        })

        onLessonCreated?.(created)
        onOpenChange(false)
      } else {
        const updated = await updateClassLesson(lesson.id, {
          title: title.trim(),
          order: Number(order) || 1,
          duration_minutes: Number(durationMinutes) || 0,
          scheduled_date: isoDate,
          status,
          summary: summary.trim(),
          material_url: materialUrl.trim() || undefined,
          recording_url: recordingUrl.trim() || undefined,
        })

        toast({
          title: 'Aula atualizada!',
          description: `"${updated.title}" foi salva com sucesso.`,
        })

        onLessonUpdated?.(updated)
        onOpenChange(false)
      }
    } catch (err: any) {
      console.error('Erro ao salvar aula:', err)
      toast({
        title: 'Erro ao salvar',
        description: err?.message || 'Não foi possível salvar a aula.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  // Duplicar aula
  const handleDuplicate = async () => {
    if (!lesson) return
    setDuplicating(true)
    try {
      const targetClassId = lesson.class || classId
      const newOrder = (lesson.order || 0) + 1

      const duplicated = await createClassLesson({
        class: targetClassId,
        title: `${lesson.title} (cópia)`,
        order: newOrder,
        duration_minutes: lesson.duration_minutes || 90,
        status: 'agendada',
        summary: lesson.summary || '',
        material_url: lesson.material_url || undefined,
        recording_url: lesson.recording_url || undefined,
      })

      toast({
        title: 'Aula duplicada com sucesso!',
        description: `"${duplicated.title}" foi criada na turma.`,
      })

      onLessonDuplicated?.(duplicated)
      onOpenChange(false)
    } catch (err: any) {
      console.error('Erro ao duplicar aula:', err)
      toast({
        title: 'Erro ao duplicar',
        description: err?.message || 'Falha ao criar cópia da aula.',
        variant: 'destructive',
      })
    } finally {
      setDuplicating(false)
    }
  }

  // Reordenar (subir ou descer)
  const handleReorder = async (direction: 'up' | 'down') => {
    if (!lesson || currentIndex === -1) return
    const swapIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1
    const swapLesson = currentClassLessons[swapIndex]
    if (!swapLesson) return

    setReordering(true)
    try {
      const currentOrderVal = lesson.order || currentIndex + 1
      const swapOrderVal = swapLesson.order || swapIndex + 1

      // Troca a ordem entre os dois
      const newOrderForCurrent = swapOrderVal
      const newOrderForSwap =
        currentOrderVal === swapOrderVal
          ? direction === 'up'
            ? swapOrderVal + 1
            : swapOrderVal - 1
          : currentOrderVal

      const [updatedCurrent, updatedSwap] = await Promise.all([
        updateClassLesson(lesson.id, { order: newOrderForCurrent }),
        updateClassLesson(swapLesson.id, { order: newOrderForSwap }),
      ])

      setOrder(newOrderForCurrent)

      // Atualiza lista local
      const refreshed = await listClassLessons(lesson.class || classId)
      onLessonsReordered?.(refreshed)
      onLessonUpdated?.(updatedCurrent)

      toast({
        title: 'Ordem atualizada!',
        description: `A aula "${lesson.title}" agora é a posição #${newOrderForCurrent}.`,
      })
    } catch (err: any) {
      console.error('Erro ao reordenar aula:', err)
      toast({
        title: 'Erro ao reordenar',
        description: err?.message || 'Falha ao reordenar as aulas.',
        variant: 'destructive',
      })
    } finally {
      setReordering(false)
    }
  }

  // Excluir aula
  const handleDelete = async () => {
    if (
      !confirm(
        `Deseja realmente excluir a aula "${lesson.title}"? Esta ação não pode ser desfeita.`,
      )
    ) {
      return
    }
    setDeleting(true)
    try {
      await deleteClassLesson(lesson.id)
      toast({
        title: 'Aula excluída',
        description: `"${lesson.title}" foi removida da turma.`,
      })
      onLessonDeleted?.(lesson.id)
      onOpenChange(false)
    } catch (err: any) {
      console.error('Erro ao excluir aula:', err)
      toast({
        title: 'Erro ao excluir',
        description: err?.message || 'Não foi possível excluir a aula.',
        variant: 'destructive',
      })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border-violet-100 dark:border-violet-900/50 p-6 sm:p-7 shadow-2xl">
        <DialogHeader className="space-y-1.5 pb-2 border-b border-border">
          <div className="flex items-center justify-between gap-3">
            <DialogTitle className="text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-sm text-sm">
                #{order}
              </span>
              {isCreating ? 'Nova Lição na Turma' : 'Edição Avançada da Aula'}
            </DialogTitle>
            <Badge
              variant="outline"
              className={
                status === 'concluida'
                  ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30'
                  : status === 'em_andamento'
                    ? 'border-pink-500 text-pink-600 dark:text-pink-400 bg-pink-50 dark:bg-pink-950/30 animate-pulse'
                    : 'border-violet-500 text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/30'
              }
            >
              {status === 'concluida'
                ? 'Concluída'
                : status === 'em_andamento'
                  ? 'Ao Vivo / Andamento'
                  : 'Agendada'}
            </Badge>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            {className ? `Turma: ${className} · ` : ''}
            {isCreating
              ? 'Preencha os campos abaixo para cadastrar uma nova lição na grade pedagógica.'
              : 'Configure os detalhes pedagógicos, links de gravação e cronograma desta aula.'}
          </DialogDescription>
        </DialogHeader>

        {/* Barra de Ações Rápidas: Reordenar / Duplicar (apenas quando editando aula existente) */}
        {!isCreating && (
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/40">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-muted-foreground mr-1">Reordenar:</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!canMoveUp || reordering}
                onClick={() => handleReorder('up')}
                className="h-8 rounded-xl text-xs gap-1 font-bold border-violet-200 dark:border-violet-800"
                title="Mover aula para cima"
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
                title="Mover aula para baixo"
              >
                <ArrowDown className="h-3.5 w-3.5" /> Descer
              </Button>
            </div>

            <div className="flex items-center gap-2">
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
        )}

        {/* Formulário Principal */}
        <form onSubmit={handleSave} className="space-y-4 pt-1">
          {/* Título */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center justify-between">
              <span>Título da Aula *</span>
              <span className="text-[11px] text-muted-foreground font-normal">
                Nome visível no cronograma
              </span>
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Resolução de Questões SERPRÓ e Nuvem"
              className="rounded-2xl h-11 text-sm font-semibold border-violet-100 dark:border-violet-900 focus:ring-violet-500"
              required
            />
          </div>

          {/* Grid: Ordem, Duração, Status */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Ordem / Posição</label>
              <Input
                type="number"
                min={1}
                value={order}
                onChange={(e) => setOrder(Number(e.target.value))}
                className="rounded-2xl h-10 text-sm font-bold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-violet-500" /> Duração (minutos)
              </label>
              <Input
                type="number"
                min={0}
                step={5}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="rounded-2xl h-10 text-sm font-bold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Status da Aula</label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as 'agendada' | 'em_andamento' | 'concluida')
                }
                className="h-10 w-full rounded-2xl border border-input bg-background px-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                <option value="agendada">📅 Agendada</option>
                <option value="em_andamento">🔴 Ao Vivo / Em Andamento</option>
                <option value="concluida">✅ Concluída</option>
              </select>
            </div>
          </div>

          {/* Data Agendada */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-violet-500" />
              Data e Horário Agendado (opcional)
            </label>
            <Input
              type="datetime-local"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="rounded-2xl h-10 text-xs font-medium"
            />
          </div>

          {/* Resumo / Ementa */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-violet-500" />
              Ementa / Resumo dos Tópicos (summary)
            </label>
            <Textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Descreva os tópicos abordados nesta aula, roteiro de exercícios, objetivos pedagógicos..."
              rows={4}
              className="rounded-2xl text-xs resize-y min-h-[90px] border-violet-100 dark:border-violet-900"
            />
          </div>

          {/* Links: Material e Gravação */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <LinkIcon className="h-3.5 w-3.5 text-pink-500" />
                Material de Apoio (URL / PDF / Drive)
              </label>
              <Input
                type="url"
                value={materialUrl}
                onChange={(e) => setMaterialUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="rounded-2xl h-10 text-xs font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Video className="h-3.5 w-3.5 text-violet-500" />
                Gravação da Aula (URL YouTube / Vimeo / Nuvem)
              </label>
              <Input
                type="url"
                value={recordingUrl}
                onChange={(e) => setRecordingUrl(e.target.value)}
                placeholder="https://youtu.be/... ou https://vimeo.com/..."
                className="rounded-2xl h-10 text-xs font-medium"
              />
            </div>
          </div>

          {/* Dica Informativa */}
          <div className="p-3 rounded-2xl bg-muted/60 text-[11px] text-muted-foreground flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-violet-500 mt-0.5" />
            <span>
              Ao salvar, as alterações sincronizam imediatamente com a base de dados em tempo real.
              A gravação e os materiais ficam disponíveis na sala do aluno e no dashboard.
            </span>
          </div>

          {/* Rodapé / Botões */}
          <DialogFooter className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-2 border-t border-border">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => onOpenChange(false)}
              className="rounded-2xl text-xs font-bold h-10"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="gradient-button rounded-2xl text-xs font-bold h-10 gap-2 shadow-md hover:shadow-lg"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {isCreating ? 'Criando Lição...' : 'Salvando Aula...'}
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  {isCreating ? 'Criar Lição' : 'Salvar Alterações'}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
