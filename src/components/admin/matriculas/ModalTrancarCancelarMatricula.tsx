import React, { useState } from 'react'
import { AlertCircle, FileText, Lock, UserX, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { trancarOuCancelarMatricula } from '@/services/community'
import type { EnrollmentRecord } from '@/types/community'

interface ModalTrancarCancelarMatriculaProps {
  enrollment: EnrollmentRecord | null
  open: boolean
  onClose: () => void
  onSuccess?: (updated: EnrollmentRecord) => void
  initialTipo?: 'cancelada' | 'trancada'
}

export function ModalTrancarCancelarMatricula({
  enrollment,
  open,
  onClose,
  onSuccess,
  initialTipo = 'cancelada',
}: ModalTrancarCancelarMatriculaProps) {
  const [tipo, setTipo] = useState<'cancelada' | 'trancada'>(initialTipo)
  const [justificativa, setJustificativa] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [touched, setTouched] = useState(false)

  // Sincronizar tipo inicial ao abrir
  React.useEffect(() => {
    if (open) {
      setTipo(initialTipo)
      setJustificativa('')
      setTouched(false)
    }
  }, [open, initialTipo])

  if (!enrollment) return null

  const studentName = enrollment.student_name || enrollment.expand?.student?.name || 'Aluno'

  const trimmedJustificativa = justificativa.trim()
  const isValid = trimmedJustificativa.length >= 10
  const charsRemaining = Math.max(0, 10 - trimmedJustificativa.length)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!isValid) return

    setSubmitting(true)
    try {
      const updated = await trancarOuCancelarMatricula(enrollment.id, tipo, trimmedJustificativa)
      const labelAcao = tipo === 'trancada' ? 'trancada' : 'cancelada'
      toast.success(`Matrícula de ${studentName} foi ${labelAcao} com sucesso!`)
      onSuccess?.(updated)
      onClose()
    } catch (err: any) {
      console.error('Erro ao trancar/cancelar matrícula:', err)
      toast.error(
        err?.message ||
          'Erro ao registrar alteração de matrícula. Verifique os dados e tente novamente.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md rounded-3xl border-violet-100 dark:border-violet-900 p-6 shadow-2xl">
        <DialogHeader className="space-y-2">
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-2xl shadow-xs ${
                tipo === 'trancada'
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                  : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
              }`}
            >
              {tipo === 'trancada' ? <Lock className="h-5 w-5" /> : <UserX className="h-5 w-5" />}
            </span>
            <div>
              <DialogTitle className="text-base sm:text-lg font-black tracking-tight text-foreground">
                {tipo === 'trancada' ? 'Trancar Matrícula' : 'Cancelar Matrícula'}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground font-semibold">
                Aluno: <strong className="text-foreground font-black">{studentName}</strong> ·
                Código: <span className="font-mono">{enrollment.access_code || enrollment.id}</span>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Seletor de Tipo (Trancar vs Cancelar) */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground">Ação a ser executada:</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTipo('trancada')}
                className={`flex items-center justify-center gap-2 rounded-2xl p-2.5 text-xs font-black transition border ${
                  tipo === 'trancada'
                    ? 'border-amber-400 bg-amber-50 text-amber-900 shadow-xs dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200'
                    : 'border-border bg-card text-muted-foreground hover:bg-muted/40'
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Trancar</span>
              </button>

              <button
                type="button"
                onClick={() => setTipo('cancelada')}
                className={`flex items-center justify-center gap-2 rounded-2xl p-2.5 text-xs font-black transition border ${
                  tipo === 'cancelada'
                    ? 'border-rose-400 bg-rose-50 text-rose-900 shadow-xs dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-200'
                    : 'border-border bg-card text-muted-foreground hover:bg-muted/40'
                }`}
              >
                <UserX className="h-3.5 w-3.5" />
                <span>Cancelar</span>
              </button>
            </div>
          </div>

          {/* Box Informativo */}
          <div
            className={`rounded-2xl p-3 text-xs space-y-1 border ${
              tipo === 'trancada'
                ? 'bg-amber-50/70 border-amber-200 text-amber-900 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200'
                : 'bg-rose-50/70 border-rose-200 text-rose-900 dark:bg-rose-950/30 dark:border-rose-800 dark:text-rose-200'
            }`}
          >
            <div className="flex items-center gap-1.5 font-bold">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>
                {tipo === 'trancada' ? 'Efeito do Trancamento:' : 'Efeito do Cancelamento:'}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed">
              {tipo === 'trancada'
                ? 'A matrícula fica suspensa temporariamente. O aluno não terá acesso às novas aulas até a reativação pela coordenação.'
                : 'O acesso do aluno será revogado e a vaga liberada. O registro financeiro e o histórico pedagógico são preservados com a justificativa gravada.'}
            </p>
          </div>

          {/* Campo de Justificativa Obrigatória */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="justificativa-matricula"
                className="text-xs font-bold text-foreground flex items-center gap-1.5"
              >
                <FileText className="h-3.5 w-3.5 text-violet-600" />
                <span>Justificativa Obrigatória *</span>
              </label>
              <span
                className={`text-[11px] font-bold ${
                  charsRemaining > 0
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {charsRemaining > 0
                  ? `Faltam ${charsRemaining} caractere(s)`
                  : `${trimmedJustificativa.length} caracteres (Válido)`}
              </span>
            </div>

            <Textarea
              id="justificativa-matricula"
              rows={3}
              value={justificativa}
              onChange={(e) => {
                setJustificativa(e.target.value)
                if (!touched) setTouched(true)
              }}
              onBlur={() => setTouched(true)}
              placeholder="Descreva o motivo informado pelo aluno (ex.: mudança de cidade, incompatibilidade de horário, problemas de saúde)..."
              className="rounded-2xl text-xs resize-none focus-visible:ring-violet-500 min-h-[90px]"
            />

            {touched && !isValid && (
              <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1 mt-1">
                <AlertCircle className="h-3 w-3 shrink-0" />
                A justificativa deve conter no mínimo 10 caracteres para fins de registro e
                auditoria.
              </p>
            )}
          </div>

          <DialogFooter className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-2 border-t border-border">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={onClose}
              className="rounded-2xl text-xs font-bold h-10"
            >
              Voltar
            </Button>

            <Button
              type="submit"
              disabled={!isValid || submitting}
              className={`rounded-2xl text-xs font-black h-10 px-4 text-white shadow-md gap-1.5 transition ${
                tipo === 'trancada'
                  ? 'bg-amber-600 hover:bg-amber-700 disabled:opacity-50'
                  : 'bg-rose-600 hover:bg-rose-700 disabled:opacity-50'
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Gravando...</span>
                </>
              ) : (
                <>
                  {tipo === 'trancada' ? (
                    <Lock className="h-3.5 w-3.5" />
                  ) : (
                    <UserX className="h-3.5 w-3.5" />
                  )}
                  <span>Confirmar {tipo === 'trancada' ? 'Trancamento' : 'Cancelamento'}</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
