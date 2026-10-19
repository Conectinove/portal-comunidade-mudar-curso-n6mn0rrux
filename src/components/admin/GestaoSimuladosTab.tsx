import React, { useState, useEffect } from 'react'
import {
  HelpCircle,
  Plus,
  Pencil,
  Trash2,
  ListOrdered,
  Clock,
  Sparkles,
  Trophy,
  Loader2,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { GestaoEmptyState } from '@/components/admin/GestaoEmptyState'
import { QuizQuestionsModal } from '@/components/admin/QuizQuestionsModal'
import { listQuizzes, createQuiz, updateQuiz, deleteQuiz } from '@/services/community'
import type { QuizRecord, QuizTrack } from '@/types/community'

const TRACKS: QuizTrack[] = [
  'Português',
  'Matemática',
  'Redação',
  'Informática',
  'Metodologia & Rotina',
  'Geral',
]

const DIFFICULTIES: NonNullable<QuizRecord['difficulty']>[] = [
  'Iniciante',
  'Intermediário',
  'Avançado',
]

export function GestaoSimuladosTab() {
  const [quizzes, setQuizzes] = useState<QuizRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedTrack, setSelectedTrack] = useState<string>('todas')

  // Modais
  const [formModalOpen, setFormModalOpen] = useState(false)
  const [editingQuiz, setEditingQuiz] = useState<QuizRecord | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Modal de Questões
  const [questionsModalOpen, setQuestionsModalOpen] = useState(false)
  const [selectedQuizForQuestions, setSelectedQuizForQuestions] = useState<QuizRecord | null>(null)

  // Dialog de Exclusão
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [quizToDelete, setQuizToDelete] = useState<QuizRecord | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Form State
  const [formTitle, setFormTitle] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formTrack, setFormTrack] = useState<QuizTrack>('Geral')
  const [formDifficulty, setFormDifficulty] =
    useState<NonNullable<QuizRecord['difficulty']>>('Iniciante')
  const [formDurationMinutes, setFormDurationMinutes] = useState(15)
  const [formXpPerQuestion, setFormXpPerQuestion] = useState(10)
  const [formBonusPerfectXp, setFormBonusPerfectXp] = useState(50)
  const [formPublished, setFormPublished] = useState(true)
  const [formWeeklyChallenge, setFormWeeklyChallenge] = useState(false)
  const [formChallengeBonusXp, setFormChallengeBonusXp] = useState(100)

  // Carregar lista de simulados
  const loadQuizzes = async () => {
    setLoading(true)
    try {
      const data = await listQuizzes(true)
      setQuizzes(data)
    } catch (err: any) {
      console.error('Erro ao carregar simulados:', err)
      toast.error('Erro ao listar simulados do portal.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadQuizzes()
  }, [])

  // Abrir modal de criação
  const handleOpenCreate = () => {
    setEditingQuiz(null)
    setFormTitle('')
    setFormDescription('')
    setFormTrack('Geral')
    setFormDifficulty('Iniciante')
    setFormDurationMinutes(15)
    setFormXpPerQuestion(10)
    setFormBonusPerfectXp(50)
    setFormPublished(true)
    setFormWeeklyChallenge(false)
    setFormChallengeBonusXp(100)
    setFormModalOpen(true)
  }

  // Abrir modal de edição
  const handleOpenEdit = (quiz: QuizRecord) => {
    setEditingQuiz(quiz)
    setFormTitle(quiz.title || '')
    setFormDescription(quiz.description || '')
    setFormTrack(quiz.track || 'Geral')
    setFormDifficulty(quiz.difficulty || 'Iniciante')
    setFormDurationMinutes(quiz.duration_minutes || 15)
    setFormXpPerQuestion(quiz.xp_per_question || 10)
    setFormBonusPerfectXp(quiz.bonus_perfect_xp || 50)
    setFormPublished(Boolean(quiz.published))
    setFormWeeklyChallenge(Boolean(quiz.is_weekly_challenge))
    setFormChallengeBonusXp(quiz.challenge_bonus_xp || 100)
    setFormModalOpen(true)
  }

  // Salvar formulário
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formTitle.trim()) {
      toast.error('Informe o título do simulado.')
      return
    }

    setSubmitting(true)
    try {
      if (editingQuiz) {
        const updated = await updateQuiz(editingQuiz.id, {
          title: formTitle.trim(),
          description: formDescription.trim(),
          track: formTrack,
          difficulty: formDifficulty,
          duration_minutes: Number(formDurationMinutes) || 15,
          xp_per_question: Number(formXpPerQuestion) || 10,
          bonus_perfect_xp: Number(formBonusPerfectXp) || 50,
          published: formPublished,
          is_weekly_challenge: formWeeklyChallenge,
          challenge_bonus_xp: formWeeklyChallenge ? Number(formChallengeBonusXp) || 100 : 0,
        })
        setQuizzes((prev) => prev.map((q) => (q.id === updated.id ? updated : q)))
        toast.success(`Simulado "${updated.title}" atualizado com sucesso!`)
      } else {
        const created = await createQuiz({
          title: formTitle.trim(),
          description: formDescription.trim(),
          track: formTrack,
          difficulty: formDifficulty,
          duration_minutes: Number(formDurationMinutes) || 15,
          xp_per_question: Number(formXpPerQuestion) || 10,
          bonus_perfect_xp: Number(formBonusPerfectXp) || 50,
          published: formPublished,
          is_weekly_challenge: formWeeklyChallenge,
          challenge_bonus_xp: formWeeklyChallenge ? Number(formChallengeBonusXp) || 100 : 0,
        })
        setQuizzes((prev) => [created, ...prev])
        toast.success(`Simulado "${created.title}" criado com sucesso!`)
      }
      setFormModalOpen(false)
    } catch (err: any) {
      console.error('Erro ao salvar simulado:', err)
      toast.error(err?.message || 'Erro ao gravar simulado no banco.')
    } finally {
      setSubmitting(false)
    }
  }

  // Confirmar exclusão
  const handleConfirmDelete = async () => {
    if (!quizToDelete) return
    setDeleting(true)
    try {
      await deleteQuiz(quizToDelete.id)
      setQuizzes((prev) => prev.filter((q) => q.id !== quizToDelete.id))
      toast.success(`Simulado "${quizToDelete.title}" excluído com sucesso!`)
      setDeleteConfirmOpen(false)
      setQuizToDelete(null)
    } catch (err: any) {
      console.error('Erro ao excluir simulado:', err)
      toast.error(err?.message || 'Erro ao remover simulado.')
    } finally {
      setDeleting(false)
    }
  }

  // Alternar publicado diretamente da lista
  const handleTogglePublish = async (quiz: QuizRecord) => {
    const nextStatus = !quiz.published
    try {
      const updated = await updateQuiz(quiz.id, { published: nextStatus })
      setQuizzes((prev) => prev.map((q) => (q.id === quiz.id ? updated : q)))
      toast.success(
        nextStatus
          ? `Simulado "${quiz.title}" publicado para os alunos!`
          : `Simulado "${quiz.title}" revertido para rascunho.`,
      )
    } catch (err) {
      toast.error('Erro ao alternar publicação do simulado.')
    }
  }

  // Filtragem
  const filteredQuizzes = quizzes.filter((q) => {
    const matchesSearch =
      q.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (q.description || '').toLowerCase().includes(searchTerm.toLowerCase())
    const matchesTrack = selectedTrack === 'todas' || q.track === selectedTrack
    return matchesSearch && matchesTrack
  })

  return (
    <div className="space-y-6">
      {/* Top Banner de Ações */}
      <div className="rounded-3xl border border-violet-100 dark:border-violet-900/60 bg-gradient-to-r from-violet-50/70 via-purple-50/40 to-pink-50/40 p-5 sm:p-6 dark:from-card dark:via-card/90 dark:to-violet-950/20 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6B03ED]/15 text-[#6B03ED] dark:text-violet-300">
              <HelpCircle className="h-5 w-5" />
            </span>
            <h2 className="text-base sm:text-lg font-black tracking-tight text-foreground">
              Gestão de Simulados & Desafios
            </h2>
          </div>
          <p className="mt-1 text-xs text-muted-foreground font-semibold">
            Crie, publique e gerencie simulados por trilha de aprendizagem com banco de questões e
            XP gamificado.
          </p>
        </div>

        <Button
          onClick={handleOpenCreate}
          className="rounded-2xl h-10 px-5 text-xs font-black bg-gradient-to-r from-[#6B03ED] via-[#8B18EB] to-[#b332dc] text-white shadow-md hover:opacity-95 hover:shadow-lg transition-all gap-1.5 self-start sm:self-auto shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Novo Simulado</span>
        </Button>
      </div>

      {/* Barra de Filtros e Pesquisa */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Pesquisar por título ou descrição..."
            className="pl-10 h-10 rounded-2xl text-xs bg-card border-violet-100 dark:border-violet-900"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground shrink-0 hidden sm:inline" />
          <Select value={selectedTrack} onValueChange={setSelectedTrack}>
            <SelectTrigger className="w-full sm:w-[200px] h-10 rounded-2xl text-xs bg-card border-violet-100 dark:border-violet-900">
              <SelectValue placeholder="Trilha" />
            </SelectTrigger>
            <SelectContent className="rounded-2xl">
              <SelectItem value="todas">Todas as Trilhas</SelectItem>
              {TRACKS.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Conteúdo / Listagem */}
      {loading ? (
        <div className="flex flex-col items-center justify-center p-12 text-center space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-[#6B03ED]" />
          <p className="text-xs font-bold text-muted-foreground">
            Carregando simulados cadastrados...
          </p>
        </div>
      ) : filteredQuizzes.length === 0 ? (
        <GestaoEmptyState
          icon={HelpCircle}
          title={
            searchTerm || selectedTrack !== 'todas'
              ? 'Nenhum simulado encontrado para este filtro'
              : 'Nenhum simulado cadastrado ainda'
          }
          description={
            searchTerm || selectedTrack !== 'todas'
              ? 'Tente ajustar os termos da busca ou selecionar outra trilha.'
              : 'Comece criando o primeiro simulado interativo para avaliar o aprendizado dos alunos.'
          }
          actionLabel="Criar Primeiro Simulado"
          onAction={handleOpenCreate}
          actionIcon={Plus}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredQuizzes.map((quiz) => {
            const isWeekly = Boolean(quiz.is_weekly_challenge)
            const isPublished = Boolean(quiz.published)

            return (
              <div
                key={quiz.id}
                className="group relative flex flex-col justify-between rounded-3xl border border-violet-100/90 dark:border-violet-900/40 bg-card p-5 shadow-xs hover:shadow-md hover:border-violet-300 dark:hover:border-violet-800 transition-all"
              >
                <div>
                  {/* Badges superiores */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[11px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/60 px-2.5 py-0.5 rounded-full border border-violet-200/60 dark:border-violet-800/60">
                      {quiz.track || 'Geral'}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {isWeekly && (
                        <Badge className="bg-amber-500 hover:bg-amber-600 text-white font-black text-[10px] gap-1 px-2 py-0.5 rounded-full">
                          <Trophy className="h-3 w-3" />
                          Desafio Semanal
                        </Badge>
                      )}

                      <button
                        type="button"
                        onClick={() => void handleTogglePublish(quiz)}
                        title={
                          isPublished
                            ? 'Publicado — clique para despublicar'
                            : 'Rascunho — clique para publicar'
                        }
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full border inline-flex items-center gap-1 transition ${
                          isPublished
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                            : 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700'
                        }`}
                      >
                        {isPublished ? (
                          <>
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Publicado
                          </>
                        ) : (
                          <>
                            <XCircle className="h-3 w-3 text-zinc-400" /> Rascunho
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Título & Descrição */}
                  <h3 className="font-black text-sm sm:text-base text-foreground line-clamp-2 leading-snug group-hover:text-[#6B03ED] transition">
                    {quiz.title}
                  </h3>

                  {quiz.description && (
                    <p className="mt-1.5 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {quiz.description}
                    </p>
                  )}

                  {/* Metadados / Informações da Prova */}
                  <div className="mt-4 flex flex-wrap items-center gap-3 text-[11px] font-bold text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-violet-600" />
                      {quiz.duration_minutes || 15} min
                    </span>

                    <span className="flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5 text-pink-500" />
                      {quiz.xp_per_question || 10} XP / questão
                    </span>

                    {quiz.difficulty && (
                      <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px]">
                        {quiz.difficulty}
                      </span>
                    )}
                  </div>
                </div>

                {/* Rodapé de Ações */}
                <div className="mt-5 pt-3.5 border-t border-border/50 flex items-center justify-between gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelectedQuizForQuestions(quiz)
                      setQuestionsModalOpen(true)
                    }}
                    className="h-8 rounded-xl text-xs font-bold gap-1.5 border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40"
                    title="Gerenciar questões deste simulado"
                  >
                    <ListOrdered className="h-3.5 w-3.5" />
                    <span>Questões</span>
                  </Button>

                  <div className="flex items-center gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleOpenEdit(quiz)}
                      className="h-8 w-8 rounded-xl text-muted-foreground hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-950/40"
                      title="Editar detalhes do simulado"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>

                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        setQuizToDelete(quiz)
                        setDeleteConfirmOpen(true)
                      }}
                      className="h-8 w-8 rounded-xl text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      title="Excluir simulado"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal Criar / Editar Simulado */}
      <Dialog open={formModalOpen} onOpenChange={setFormModalOpen}>
        <DialogContent className="max-w-xl rounded-3xl border-violet-100 dark:border-violet-900 p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6B03ED]/15 text-[#6B03ED]">
                <HelpCircle className="h-5 w-5" />
              </span>
              <div>
                <DialogTitle className="text-base sm:text-lg font-black text-foreground">
                  {editingQuiz ? 'Editar Simulado' : 'Novo Simulado'}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Configure os parâmetros, pontuação em XP e visibilidade do simulado.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={handleSubmitForm} className="space-y-4 pt-2">
            {/* Título */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground">Título do Simulado *</label>
              <Input
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Ex: Simulado de Conhecimentos Gerais #1"
                className="h-10 rounded-2xl text-xs"
                required
              />
            </div>

            {/* Descrição */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-muted-foreground">
                Descrição / Instruções
              </label>
              <Textarea
                rows={2}
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Ex: Avaliação cronometrada para fixação do conteúdo da semana..."
                className="rounded-2xl text-xs resize-none"
              />
            </div>

            {/* Trilha & Dificuldade */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Trilha de Aprendizagem</label>
                <Select value={formTrack} onValueChange={(v) => setFormTrack(v as QuizTrack)}>
                  <SelectTrigger className="h-10 rounded-2xl text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl">
                    {TRACKS.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Nível de Dificuldade</label>
                <Select
                  value={formDifficulty}
                  onValueChange={(v) =>
                    setFormDifficulty(v as NonNullable<QuizRecord['difficulty']>)
                  }
                >
                  <SelectTrigger className="h-10 rounded-2xl text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl">
                    {DIFFICULTIES.map((d) => (
                      <SelectItem key={d} value={d}>
                        {d}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Duração & Pontuação XP */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Duração (minutos)</label>
                <Input
                  type="number"
                  min={1}
                  max={240}
                  value={formDurationMinutes}
                  onChange={(e) => setFormDurationMinutes(Number(e.target.value))}
                  className="h-10 rounded-2xl text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">XP por Questão</label>
                <Input
                  type="number"
                  min={0}
                  max={1000}
                  value={formXpPerQuestion}
                  onChange={(e) => setFormXpPerQuestion(Number(e.target.value))}
                  className="h-10 rounded-2xl text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Bônus Nota 100% (XP)</label>
                <Input
                  type="number"
                  min={0}
                  max={2000}
                  value={formBonusPerfectXp}
                  onChange={(e) => setFormBonusPerfectXp(Number(e.target.value))}
                  className="h-10 rounded-2xl text-xs"
                />
              </div>
            </div>

            {/* Toggles: Publicado & Desafio Semanal */}
            <div className="rounded-2xl border border-violet-100 dark:border-violet-900 bg-violet-50/40 dark:bg-violet-950/20 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <strong className="block text-xs font-bold text-foreground">
                    Publicado para os Alunos
                  </strong>
                  <span className="text-[11px] text-muted-foreground">
                    Quando ativo, o simulado aparece no catálogo dos alunos.
                  </span>
                </div>
                <Switch checked={formPublished} onCheckedChange={setFormPublished} />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-violet-200/40 dark:border-violet-800/40">
                <div>
                  <strong className="block text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Trophy className="h-3.5 w-3.5 text-amber-500" />
                    <span>Desafio Semanal</span>
                  </strong>
                  <span className="text-[11px] text-muted-foreground">
                    Destaca o simulado no ranking semanal com bônus extra.
                  </span>
                </div>
                <Switch checked={formWeeklyChallenge} onCheckedChange={setFormWeeklyChallenge} />
              </div>

              {formWeeklyChallenge && (
                <div className="pt-2">
                  <label className="text-xs font-bold text-foreground">XP Bônus do Desafio</label>
                  <Input
                    type="number"
                    min={0}
                    value={formChallengeBonusXp}
                    onChange={(e) => setFormChallengeBonusXp(Number(e.target.value))}
                    className="h-9 rounded-xl text-xs mt-1 bg-card"
                  />
                </div>
              )}
            </div>

            <DialogFooter className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-3 border-t border-border">
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => setFormModalOpen(false)}
                className="rounded-2xl text-xs font-bold h-10"
              >
                Cancelar
              </Button>

              <Button
                type="submit"
                disabled={submitting}
                className="rounded-2xl text-xs font-black h-10 px-5 text-white bg-gradient-to-r from-[#6B03ED] via-[#8B18EB] to-[#b332dc] shadow-md hover:opacity-95 gap-1.5"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Salvando...</span>
                  </>
                ) : (
                  <span>{editingQuiz ? 'Salvar Alterações' : 'Criar Simulado'}</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal de Questões Reutilizando QuizQuestionsModal.tsx */}
      {selectedQuizForQuestions && (
        <QuizQuestionsModal
          quiz={selectedQuizForQuestions}
          open={questionsModalOpen}
          onClose={() => {
            setQuestionsModalOpen(false)
            setSelectedQuizForQuestions(null)
          }}
          onQuestionsUpdated={() => void loadQuizzes()}
        />
      )}

      {/* AlertDialog de Confirmação para Excluir Simulado */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent className="rounded-3xl border-violet-100 dark:border-violet-900 max-w-md p-6">
          <AlertDialogHeader className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 shadow-xs">
                <Trash2 className="h-5 w-5" />
              </span>
              <div>
                <AlertDialogTitle className="text-base sm:text-lg font-black tracking-tight text-foreground">
                  Excluir Simulado
                </AlertDialogTitle>
                <AlertDialogDescription className="text-xs text-muted-foreground font-semibold">
                  Tem certeza que deseja excluir o simulado{' '}
                  <strong className="text-foreground">"{quizToDelete?.title}"</strong>?
                </AlertDialogDescription>
              </div>
            </div>
          </AlertDialogHeader>

          <p className="text-xs text-muted-foreground leading-relaxed pt-1">
            Esta ação removerá o simulado e suas questões do catálogo dos alunos. Esta operação não
            pode ser desfeita.
          </p>

          <AlertDialogFooter className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-3 border-t border-border mt-2">
            <AlertDialogCancel disabled={deleting} className="rounded-2xl text-xs font-bold h-10">
              Cancelar
            </AlertDialogCancel>

            <AlertDialogAction
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault()
                void handleConfirmDelete()
              }}
              className="rounded-2xl text-xs font-black h-10 px-5 text-white bg-rose-600 hover:bg-rose-700 shadow-md gap-1.5"
            >
              {deleting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Excluindo...</span>
                </>
              ) : (
                <>
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Confirmar Exclusão</span>
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
