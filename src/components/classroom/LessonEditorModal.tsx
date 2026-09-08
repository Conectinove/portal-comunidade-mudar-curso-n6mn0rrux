import { useEffect, useState } from 'react'
import { FileText, Film, Loader2, Plus, Save, Trash2, Upload, X } from 'lucide-react'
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
} from '@/services/community'
import type { ClassroomLessonRecord, LessonTrack } from '@/types/community'

const TRACK_OPTIONS: LessonTrack[] = [
  'Português',
  'Matemática',
  'Redação',
  'Informática',
  'Metodologia & Rotina',
]

interface LessonEditorModalProps {
  open: boolean
  lessonToEdit: ClassroomLessonRecord | null
  onClose: () => void
  onSaved: () => void
}

export function LessonEditorModal({
  open,
  lessonToEdit,
  onClose,
  onSaved,
}: LessonEditorModalProps) {
  const isEditing = Boolean(lessonToEdit)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [track, setTrack] = useState<LessonTrack>('Português')
  const [order, setOrder] = useState<number>(1)
  const [durationMinutes, setDurationMinutes] = useState<number>(30)
  const [videoUrl, setVideoUrl] = useState('')
  const [materialUrl, setMaterialUrl] = useState('')
  const [published, setPublished] = useState(true)

  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [pdfFile, setPdfFile] = useState<File | null>(null)

  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (lessonToEdit) {
      setTitle(lessonToEdit.title || '')
      setDescription(lessonToEdit.description || '')
      setTrack(lessonToEdit.track || 'Português')
      setOrder(lessonToEdit.order ?? 1)
      setDurationMinutes(lessonToEdit.duration_minutes ?? 30)
      setVideoUrl(lessonToEdit.video_url || '')
      setMaterialUrl(lessonToEdit.material_url || '')
      setPublished(lessonToEdit.published ?? true)
    } else {
      setTitle('')
      setDescription('')
      setTrack('Português')
      setOrder(1)
      setDurationMinutes(30)
      setVideoUrl('')
      setMaterialUrl('')
      setPublished(true)
    }
    setVideoFile(null)
    setPdfFile(null)
  }, [lessonToEdit, open])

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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-black">
            {isEditing ? 'Editar Aula' : 'Nova Aula na Sala de Aula'}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Edite as informações da aula, reordene, publique ou envie novos arquivos.'
              : 'Cadastre uma nova aula para os membros da Comunidade MudarCurso.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Título */}
          <div className="space-y-1.5">
            <Label htmlFor="lesson-title" className="text-xs font-bold">
              Título da Aula *
            </Label>
            <Input
              id="lesson-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Interpretação de Texto: Identificando a Tese Central"
              required
            />
          </div>

          {/* Descrição */}
          <div className="space-y-1.5">
            <Label htmlFor="lesson-desc" className="text-xs font-bold">
              Descrição / Resumo
            </Label>
            <Textarea
              id="lesson-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva o que o aluno vai aprender nesta aula..."
              rows={3}
            />
          </div>

          {/* Trilha, Ordem e Duração */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Trilha / Disciplina</Label>
              <Select value={track} onValueChange={(v) => setTrack(v as LessonTrack)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TRACK_OPTIONS.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lesson-order" className="text-xs font-bold">
                Ordem na Trilha
              </Label>
              <Input
                id="lesson-order"
                type="number"
                min={1}
                value={order}
                onChange={(e) => setOrder(Number(e.target.value))}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lesson-duration" className="text-xs font-bold">
                Duração (minutos)
              </Label>
              <Input
                id="lesson-duration"
                type="number"
                min={1}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
              />
            </div>
          </div>

          {/* Seção de Mídia e Arquivos: Upload de Vídeo e PDF */}
          <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-4 dark:border-violet-900/40 dark:bg-violet-950/20 space-y-4">
            <p className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
              Arquivos de Mídia e Material de Apoio
            </p>

            {/* Upload de Vídeo */}
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5 text-xs font-bold">
                <Film className="h-4 w-4 text-violet-600" />
                Arquivo de Vídeo (upload direto MP4/WebM)
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  type="file"
                  accept="video/mp4,video/webm,video/ogg,video/quicktime"
                  onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                  className="cursor-pointer bg-white text-xs dark:bg-background"
                />
                {videoFile && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setVideoFile(null)}
                    title="Remover anexo selecionado"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
              {lessonToEdit?.video_file && !videoFile && (
                <p className="text-[11px] text-muted-foreground">
                  Vídeo atual já cadastrado:{' '}
                  <span className="font-semibold">{lessonToEdit.video_file}</span>
                </p>
              )}
            </div>

            {/* URL externa de vídeo (alternativa/complementar) */}
            <div className="space-y-1.5">
              <Label htmlFor="lesson-video-url" className="text-xs font-bold">
                Ou Link de Vídeo Externo (YouTube, Vimeo, etc.)
              </Label>
              <Input
                id="lesson-video-url"
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="bg-white dark:bg-background"
              />
            </div>

            {/* Upload de PDF */}
            <div className="space-y-2 pt-2 border-t border-violet-100 dark:border-violet-900/40">
              <Label className="flex items-center gap-1.5 text-xs font-bold">
                <FileText className="h-4 w-4 text-pink-600" />
                Material em PDF (apostila, resumo, mapa mental)
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                  className="cursor-pointer bg-white text-xs dark:bg-background"
                />
                {pdfFile && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setPdfFile(null)}
                    title="Remover anexo selecionado"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
              {lessonToEdit?.pdf_file && !pdfFile && (
                <p className="text-[11px] text-muted-foreground">
                  PDF atual cadastrado:{' '}
                  <span className="font-semibold">{lessonToEdit.pdf_file}</span>
                </p>
              )}
            </div>

            {/* URL externa de material complementar */}
            <div className="space-y-1.5">
              <Label htmlFor="lesson-mat-url" className="text-xs font-bold">
                Ou Link de Material Externo / Drive
              </Label>
              <Input
                id="lesson-mat-url"
                type="url"
                value={materialUrl}
                onChange={(e) => setMaterialUrl(e.target.value)}
                placeholder="https://www.mudarcurso.com.br/planner-360.html"
                className="bg-white dark:bg-background"
              />
            </div>
          </div>

          {/* Status de Publicação */}
          <div className="flex items-center justify-between rounded-xl border border-violet-100 p-3 dark:border-violet-900/40">
            <div>
              <p className="text-xs font-bold">Publicar Aula para os Membros</p>
              <p className="text-[11px] text-muted-foreground">
                Se desativado, ficará como rascunho visível apenas para administradores.
              </p>
            </div>
            <Switch checked={published} onCheckedChange={setPublished} />
          </div>

          <DialogFooter className="mt-4 flex flex-row items-center justify-between gap-2 sm:justify-between">
            {isEditing ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={saving || deleting}
                onClick={handleDelete}
                className="rounded-full text-xs font-bold"
              >
                {deleting ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                )}
                Excluir Aula
              </Button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClose}
                disabled={saving || deleting}
                className="rounded-full text-xs"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={saving || deleting}
                className="gradient-button rounded-full px-5 text-xs font-black shadow-sm"
              >
                {saving ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <Save className="mr-1.5 h-3.5 w-3.5" />
                    {isEditing ? 'Salvar Alterações' : 'Criar Aula'}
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
