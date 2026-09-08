import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  FileQuestion,
  LoaderCircle,
  Pencil,
  Plus,
  Trash2,
  XCircle,
  HelpCircle,
} from 'lucide-react'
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
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Surface } from '@/components/community/CommunityUI'
import {
  createQuizQuestion,
  deleteQuizQuestion,
  listQuizQuestions,
  updateQuizQuestion,
} from '@/services/community'
import type { QuizQuestionRecord, QuizRecord } from '@/types/community'

interface QuizQuestionsModalProps {
  quiz: QuizRecord | null
  open: boolean
  onClose: () => void
  onQuestionsUpdated?: () => void
}

type QuestionFormData = {
  statement: string
  optionA: string
  optionB: string
  optionC: string
  optionD: string
  correct_option: string
  explanation: string
  order: number
}

const defaultFormData: QuestionFormData = {
  statement: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  correct_option: 'a',
  explanation: '',
  order: 1,
}

export function QuizQuestionsModal({
  quiz,
  open,
  onClose,
  onQuestionsUpdated,
}: QuizQuestionsModalProps) {
  const [questions, setQuestions] = useState<QuizQuestionRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [editingQuestion, setEditingQuestion] = useState<QuizQuestionRecord | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [formData, setFormData] = useState<QuestionFormData>(defaultFormData)
  const [saving, setSaving] = useState(false)

  const loadQuestions = async () => {
    if (!quiz) return
    setLoading(true)
    try {
      const list = await listQuizQuestions(quiz.id)
      setQuestions(list)
    } catch {
      toast.error('Erro ao carregar questões do simulado.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open && quiz) {
      void loadQuestions()
      setIsFormOpen(false)
      setEditingQuestion(null)
    }
  }, [open, quiz])

  const openNewQuestion = () => {
    setEditingQuestion(null)
    setFormData({
      ...defaultFormData,
      order: questions.length + 1,
    })
    setIsFormOpen(true)
  }

  const openEditQuestion = (q: QuizQuestionRecord) => {
    setEditingQuestion(q)
    const optMap: Record<string, string> = {}
    ;(q.options || []).forEach((opt) => {
      optMap[opt.id] = opt.text
    })

    setFormData({
      statement: q.statement,
      optionA: optMap['a'] || '',
      optionB: optMap['b'] || '',
      optionC: optMap['c'] || '',
      optionD: optMap['d'] || '',
      correct_option: q.correct_option || 'a',
      explanation: q.explanation || '',
      order: q.order || 1,
    })
    setIsFormOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Deseja excluir esta questão do simulado?')) return
    try {
      await deleteQuizQuestion(id)
      setQuestions((prev) => prev.filter((q) => q.id !== id))
      toast.success('Questão excluída com sucesso!')
      onQuestionsUpdated?.()
    } catch {
      toast.error('Erro ao excluir questão.')
    }
  }

  const handleSaveQuestion = async () => {
    if (!quiz) return
    if (!formData.statement.trim()) {
      toast.error('O enunciado da questão é obrigatório.')
      return
    }
    if (
      !formData.optionA.trim() ||
      !formData.optionB.trim() ||
      !formData.optionC.trim() ||
      !formData.optionD.trim()
    ) {
      toast.error('Preencha todas as 4 alternativas (A, B, C e D).')
      return
    }

    setSaving(true)
    const options = [
      { id: 'a', text: formData.optionA.trim() },
      { id: 'b', text: formData.optionB.trim() },
      { id: 'c', text: formData.optionC.trim() },
      { id: 'd', text: formData.optionD.trim() },
    ]

    try {
      if (editingQuestion) {
        const updated = await updateQuizQuestion(editingQuestion.id, {
          statement: formData.statement.trim(),
          options,
          correct_option: formData.correct_option,
          explanation: formData.explanation.trim(),
          order: formData.order,
        })
        setQuestions((prev) => prev.map((q) => (q.id === updated.id ? updated : q)))
        toast.success('Questão atualizada!')
      } else {
        const created = await createQuizQuestion({
          quiz: quiz.id,
          statement: formData.statement.trim(),
          options,
          correct_option: formData.correct_option,
          explanation: formData.explanation.trim(),
          order: formData.order,
        })
        setQuestions((prev) => [...prev, created])
        toast.success('Questão adicionada ao simulado!')
      }
      setIsFormOpen(false)
      onQuestionsUpdated?.()
    } catch {
      toast.error('Não foi possível salvar a questão.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl border-violet-100 sm:max-w-3xl dark:border-violet-900">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-900/60 dark:text-violet-300">
              <FileQuestion className="h-4 w-4" />
            </span>
            <div>
              <DialogTitle className="text-lg font-black">
                Questões do Simulado: {quiz?.title}
              </DialogTitle>
              <DialogDescription className="text-xs">
                Trilha: <strong className="text-foreground">{quiz?.track}</strong> · Cadastre e
                organize o enunciado, as 4 opções e o gabarito comentado.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {isFormOpen ? (
          /* Formulário de Questão */
          <div className="space-y-4 py-2">
            <div className="flex items-center justify-between border-b border-violet-100 pb-2 dark:border-white/10">
              <span className="text-xs font-black uppercase text-violet-600 dark:text-violet-400">
                {editingQuestion ? 'Editar Questão' : 'Nova Questão'}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsFormOpen(false)}
                className="h-7 rounded-full text-xs"
              >
                Cancelar
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-3">
                <label className="text-xs font-bold text-muted-foreground block mb-1">
                  Enunciado da Questão *
                </label>
                <Textarea
                  value={formData.statement}
                  onChange={(e) => setFormData({ ...formData, statement: e.target.value })}
                  placeholder="Escreva a pergunta ou caso prático..."
                  className="min-h-[85px] rounded-2xl text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">Ordem</label>
                <Input
                  type="number"
                  min={1}
                  value={formData.order}
                  onChange={(e) =>
                    setFormData({ ...formData, order: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className="rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-muted-foreground block">
                Alternativas e Gabarito Correto *
              </label>

              {[
                { id: 'a', label: 'A', field: 'optionA' as const },
                { id: 'b', label: 'B', field: 'optionB' as const },
                { id: 'c', label: 'C', field: 'optionC' as const },
                { id: 'd', label: 'D', field: 'optionD' as const },
              ].map((opt) => (
                <div
                  key={opt.id}
                  className={`flex items-center gap-2.5 rounded-2xl border p-2.5 transition ${
                    formData.correct_option === opt.id
                      ? 'border-emerald-400 bg-emerald-50/50 dark:border-emerald-700 dark:bg-emerald-950/30'
                      : 'border-violet-100 bg-card dark:border-white/5'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, correct_option: opt.id })}
                    title={`Marcar ${opt.label} como correta`}
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs font-black transition ${
                      formData.correct_option === opt.id
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-violet-100 text-violet-800 hover:bg-violet-200 dark:bg-white/10 dark:text-muted-foreground'
                    }`}
                  >
                    {opt.label}
                  </button>
                  <Input
                    value={formData[opt.field]}
                    onChange={(e) => setFormData({ ...formData, [opt.field]: e.target.value })}
                    placeholder={`Texto da alternativa ${opt.label}...`}
                    className="h-8 rounded-xl text-xs border-0 bg-transparent focus-visible:ring-1"
                  />
                  {formData.correct_option === opt.id && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-600 dark:text-emerald-400 shrink-0 pr-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Correta
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div>
              <label className="text-xs font-bold text-muted-foreground block mb-1">
                Explicação / Gabarito Comentado
              </label>
              <Textarea
                value={formData.explanation}
                onChange={(e) => setFormData({ ...formData, explanation: e.target.value })}
                placeholder="Explique o motivo da alternativa correta para orientar o estudante na revisão..."
                className="min-h-[70px] rounded-2xl text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsFormOpen(false)}
                className="rounded-full text-xs font-bold"
              >
                Voltar
              </Button>
              <Button
                size="sm"
                disabled={saving}
                onClick={handleSaveQuestion}
                className="gradient-button rounded-full text-xs font-black px-5"
              >
                {saving
                  ? 'Salvando...'
                  : editingQuestion
                    ? 'Atualizar Questão'
                    : 'Adicionar Questão'}
              </Button>
            </div>
          </div>
        ) : (
          /* Lista de Questões */
          <div className="space-y-4 py-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">
                Total de Questões: {questions.length}
              </span>
              <Button
                size="sm"
                onClick={openNewQuestion}
                className="gradient-button rounded-full text-xs font-black shadow-sm"
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Nova Questão
              </Button>
            </div>

            {loading ? (
              <div className="grid min-h-40 place-items-center">
                <LoaderCircle className="h-6 w-6 animate-spin text-violet-500" />
              </div>
            ) : questions.length === 0 ? (
              <Surface className="p-8 text-center space-y-2">
                <HelpCircle className="mx-auto h-8 w-8 text-muted-foreground" />
                <h4 className="text-sm font-bold">Nenhuma questão cadastrada</h4>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Este simulado ainda não tem questões. Clique no botão acima para adicionar a
                  primeira questão com suas alternativas e gabarito.
                </p>
              </Surface>
            ) : (
              <div className="space-y-3">
                {questions.map((q, idx) => (
                  <Surface key={q.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-100 text-xs font-black text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                          {q.order || idx + 1}
                        </span>
                        <span className="text-xs font-bold text-muted-foreground">
                          Gabarito:{' '}
                          <strong className="text-emerald-600 uppercase font-black">
                            {q.correct_option}
                          </strong>
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditQuestion(q)}
                          className="h-7 w-7 p-0 rounded-full text-muted-foreground hover:text-violet-600"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(q.id)}
                          className="h-7 w-7 p-0 rounded-full text-muted-foreground hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    <p className="text-xs font-bold text-foreground leading-relaxed">
                      {q.statement}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                      {(q.options || []).map((opt) => {
                        const isCorrect =
                          String(opt.id).toLowerCase() === String(q.correct_option).toLowerCase()
                        return (
                          <div
                            key={opt.id}
                            className={`flex items-start gap-1.5 p-2 rounded-xl text-[11px] ${
                              isCorrect
                                ? 'bg-emerald-50 text-emerald-900 font-bold dark:bg-emerald-950/40 dark:text-emerald-200'
                                : 'bg-violet-50/50 text-muted-foreground dark:bg-white/[0.02]'
                            }`}
                          >
                            <span className="uppercase font-black shrink-0">{opt.id})</span>
                            <span className="line-clamp-2">{opt.text}</span>
                          </div>
                        )
                      })}
                    </div>

                    {q.explanation && (
                      <div className="rounded-xl bg-violet-50/50 p-2 text-[11px] text-muted-foreground dark:bg-white/[0.02] border border-violet-100/50 dark:border-white/5">
                        <strong className="text-violet-700 dark:text-violet-300">
                          Comentário:
                        </strong>{' '}
                        {q.explanation}
                      </div>
                    )}
                  </Surface>
                ))}
              </div>
            )}
          </div>
        )}

        <DialogFooter className="pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            className="rounded-full text-xs font-bold"
          >
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
