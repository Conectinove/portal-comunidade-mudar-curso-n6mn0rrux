// Ações do autor sobre a própria avaliação (Frente 1): editar e excluir.
// As regras da coleção course_reviews permitem update/delete pelo record owner
// (user = @request.auth.id) — persistência via SDK direto, sem hook backend.

import { useState } from 'react'
import { Loader2, Pencil, Star, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { deleteCourseReview, updateCourseReview } from '@/services/courseReviewsService'

export function MyReviewActions({
  reviewId,
  courseId,
  onChanged,
  onEdit,
  editing,
}: {
  reviewId: string
  courseId: string
  onChanged: (next: { rating: number; comment: string } | null) => void
  onEdit: () => void
  editing?: boolean
}) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  async function handleDelete() {
    setDeleting(true)
    try {
      await deleteCourseReview(reviewId, courseId)
      toast.success('Avaliação excluída.')
      onChanged(null)
    } catch {
      toast.error('Não foi possível excluir sua avaliação. Tente novamente.')
    } finally {
      setDeleting(false)
      setConfirmOpen(false)
    }
  }

  return (
    <div className="mt-2 flex items-center gap-1">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className={
          editing ? 'gap-1.5 text-primary' : 'gap-1.5 text-muted-foreground hover:text-foreground'
        }
        onClick={onEdit}
        aria-pressed={editing}
      >
        {editing ? (
          <Loader2 className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {editing ? 'Editando…' : 'Editar'}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="gap-1.5 text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
        onClick={() => setConfirmOpen(true)}
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        Excluir
      </Button>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir avaliação?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. Sua avaliação sai da lista e a média do curso é
              recalculada.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault()
                void handleDelete()
              }}
              className="bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-600"
            >
              {deleting ? (
                <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="mr-1 h-4 w-4" aria-hidden="true" />
              )}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/**
 * Modo de edição inline da avaliação do autor. O pai decide quando ativá-lo;
 * ao salvar, chama updateCourseReview e devolve o resultado por onSaved.
 */
export function MyReviewEditForm({
  initialRating,
  initialComment,
  saving,
  onSave,
  onCancel,
}: {
  initialRating: number
  initialComment: string
  saving?: boolean
  onSave: (next: { rating: number; comment: string }) => void
  onCancel: () => void
}) {
  const [rating, setRating] = useState(initialRating)
  const [comment, setComment] = useState(initialComment)

  return (
    <div className="mt-3 space-y-2 rounded-lg border bg-muted/20 p-3">
      <Label className="text-xs font-bold">Editar sua avaliação</Label>
      <div className="flex items-center gap-1" role="radiogroup" aria-label="Editar sua nota">
        {[1, 2, 3, 4, 5].map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={rating === s}
            aria-label={`${s} ${s === 1 ? 'estrela' : 'estrelas'}`}
            onClick={() => setRating(s)}
            className="rounded-md p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Star
              className={
                'h-5 w-5 ' +
                (s <= rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40')
              }
            />
          </button>
        ))}
      </div>
      <Textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Conte como foi sua experiência (opcional)"
        rows={3}
        maxLength={1000}
        aria-label="Editar seu comentário"
      />
      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          disabled={saving || rating < 1}
          onClick={() => onSave({ rating, comment })}
        >
          {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          Salvar alterações
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={saving}>
          Cancelar
        </Button>
      </div>
    </div>
  )
}
