import React, { useState } from 'react'
import {
  HelpCircle,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Sparkles,
  Trophy,
} from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Surface, Confetti } from '@/components/community/CommunityUI'
import { Progress } from '@/components/ui/progress'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

export interface QuizQuestionItem {
  id?: string
  statement: string
  options: Array<{ id: string; text: string }> | string[]
  correct_option: string
  explanation?: string
}

interface ModuleExamModalProps {
  open: boolean
  onClose: () => void
  moduleTitle: string
  questions: QuizQuestionItem[]
  onPassedExam: () => void
}

export function ModuleExamModal({
  open,
  onClose,
  moduleTitle,
  questions,
  onPassedExam,
}: ModuleExamModalProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({})
  const [submitted, setSubmitted] = useState(false)
  const [confetti, setConfetti] = useState(false)

  // Perguntas fallback caso nenhuma venha do banco
  const examQuestions: QuizQuestionItem[] =
    questions.length > 0
      ? questions
      : [
          {
            statement:
              'Qual é o procedimento correto para desligar o computador no Windows sem danificar os arquivos?',
            options: [
              { id: 'a', text: 'Pressionar e segurar o botão de ligar até a tela apagar' },
              { id: 'b', text: 'Puxar diretamente o cabo de energia da tomada' },
              { id: 'c', text: 'Clicar no menu Iniciar > botão Ligar/Desligar > Desligar' },
              { id: 'd', text: 'Apenas fechar o monitor ou abaixar a tampa' },
            ],
            correct_option: 'c',
            explanation:
              'O encerramento via menu Iniciar permite que o sistema operacional encerre os processos e salve as informações em disco com total integridade.',
          },
          {
            statement:
              'Qual atalho de teclado é utilizado para COPIAR um texto ou arquivo selecionado?',
            options: [
              { id: 'a', text: 'Ctrl + V' },
              { id: 'b', text: 'Ctrl + C' },
              { id: 'c', text: 'Ctrl + X' },
              { id: 'd', text: 'Ctrl + Z' },
            ],
            correct_option: 'b',
            explanation:
              'Ctrl + C copia o item para a Área de Transferência sem remover o original.',
          },
          {
            statement:
              'Qual a função do botão direito do mouse na área de trabalho ou sobre um arquivo?',
            options: [
              { id: 'a', text: 'Excluir o arquivo instantaneamente' },
              { id: 'b', text: 'Abrir o menu de contexto com opções e propriedades' },
              { id: 'c', text: 'Reiniciar o sistema operacional' },
              { id: 'd', text: 'Fazer download automático da internet' },
            ],
            correct_option: 'b',
            explanation:
              'O clique com botão direito exibe o menu contextual referente ao item selecionado.',
          },
          {
            statement:
              'O que acontece ao clicar duas vezes com o botão esquerdo (duplo clique) em um ícone de pasta?',
            options: [
              { id: 'a', text: 'A pasta é excluída permanentemente' },
              { id: 'b', text: 'A pasta é aberta para visualização dos arquivos internos' },
              { id: 'c', text: 'A pasta é renomeada para "Nova Pasta"' },
              { id: 'd', text: 'É feita uma cópia da pasta na Área de Trabalho' },
            ],
            correct_option: 'b',
            explanation:
              'O duplo clique esquerdo é o comando padrão de execução e abertura no Windows.',
          },
        ]

  const totalQuestions = examQuestions.length
  const currentQuestion = examQuestions[currentIndex]

  // Formatar opções para aceitar tanto strings quanto objetos {id, text}
  const formattedOptions = (currentQuestion.options || []).map((opt, idx) => {
    if (typeof opt === 'string') {
      const letters = ['a', 'b', 'c', 'd', 'e']
      return { id: letters[idx] || String(idx), text: opt }
    }
    return opt
  })

  const handleSelectOption = (optId: string) => {
    if (submitted) return
    setSelectedAnswers((prev) => ({ ...prev, [currentIndex]: optId }))
  }

  const handleNext = () => {
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex((prev) => prev + 1)
    }
  }

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1)
    }
  }

  const calculateScore = () => {
    let correct = 0
    examQuestions.forEach((q, idx) => {
      const chosen = selectedAnswers[idx]
      const correctOpt = q.correct_option?.toLowerCase().trim()
      if (chosen && chosen.toLowerCase() === correctOpt) {
        correct++
      }
    })
    return correct
  }

  const handleSubmit = () => {
    setSubmitted(true)
    const score = calculateScore()
    const pct = Math.round((score / totalQuestions) * 100)

    if (pct >= 80) {
      setConfetti(true)
      toast.success(
        `Parabéns! Você acertou ${score} de ${totalQuestions} questões (${pct}%)! Prova Aprovada pelo Método Conectinove! 🎓`,
      )
      onPassedExam()
    } else {
      toast.error(
        `Você acertou ${score} de ${totalQuestions} questões (${pct}%). Pelo Método Conectinove é necessário pelo menos 80% de aproveitamento para aprovação. Tente novamente!`,
      )
    }
  }

  const handleReset = () => {
    setSelectedAnswers({})
    setSubmitted(false)
    setCurrentIndex(0)
  }

  const correctAnswersCount = calculateScore()
  const scorePct = Math.round((correctAnswersCount / totalQuestions) * 100)
  const isPassed = scorePct >= 80

  return (
    <>
      <Confetti active={confetti} onDone={() => setConfetti(false)} />
      <Dialog open={open} onOpenChange={(val) => !val && onClose()}>
        <DialogContent className="max-w-2xl rounded-3xl border border-violet-200/80 bg-card text-card-foreground p-6 shadow-2xl backdrop-blur-md dark:border-violet-800/60">
          <DialogHeader>
            <DialogTitle className="text-lg font-black tracking-tight flex items-center justify-between">
              <span className="flex items-center gap-2 text-foreground">
                <HelpCircle className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                Prova do Módulo — {moduleTitle}
              </span>
              <span className="text-xs font-bold text-muted-foreground">
                {currentIndex + 1} de {totalQuestions} questões (Mínimo 80%)
              </span>
            </DialogTitle>
          </DialogHeader>

          {!submitted ? (
            <div className="space-y-5 pt-2">
              {/* Barra de progresso da prova */}
              <Progress
                value={((currentIndex + 1) / totalQuestions) * 100}
                className="h-2 rounded-full bg-violet-100 dark:bg-violet-950 [&>div]:bg-gradient-to-r [&>div]:from-purple-600 [&>div]:to-violet-500"
              />

              {/* Enunciado da Questão */}
              <Surface className="p-5 rounded-2xl border border-violet-100 dark:border-violet-900/40 space-y-4">
                <p className="text-xs font-bold text-violet-600 dark:text-violet-400 uppercase tracking-wider">
                  Questão #{currentIndex + 1} · Método Conectinove
                </p>
                <h4 className="text-sm sm:text-base font-extrabold text-foreground leading-snug">
                  {currentQuestion.statement}
                </h4>

                {/* Alternativas */}
                <div className="space-y-2 pt-2">
                  {formattedOptions.map((opt) => {
                    const isSelected = selectedAnswers[currentIndex] === opt.id
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectOption(opt.id)}
                        className={cn(
                          'w-full text-left p-3.5 rounded-2xl border text-xs font-semibold flex items-center gap-3 transition-all',
                          isSelected
                            ? 'border-violet-600 bg-gradient-to-r from-violet-500/10 to-fuchsia-500/10 text-foreground font-bold dark:border-violet-400 dark:bg-violet-950/60 shadow-xs'
                            : 'border-violet-100 dark:border-violet-900/40 hover:bg-violet-50/50 dark:hover:bg-violet-950/20 text-foreground',
                        )}
                      >
                        <span
                          className={cn(
                            'h-6 w-6 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 uppercase',
                            isSelected
                              ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-2xs'
                              : 'bg-violet-100 dark:bg-violet-900 text-violet-700 dark:text-violet-300',
                          )}
                        >
                          {opt.id}
                        </span>
                        <span className="flex-1">{opt.text}</span>
                      </button>
                    )
                  })}
                </div>
              </Surface>

              {/* Controles de Navegação */}
              <div className="flex items-center justify-between pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={currentIndex === 0}
                  onClick={handlePrev}
                  className="rounded-xl text-xs font-bold border-violet-200 dark:border-violet-800"
                >
                  Anterior
                </Button>

                <div className="flex items-center gap-2">
                  {currentIndex < totalQuestions - 1 ? (
                    <Button
                      type="button"
                      onClick={handleNext}
                      disabled={!selectedAnswers[currentIndex]}
                      className="bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] hover:opacity-95 text-white rounded-xl text-xs font-black px-4 shadow-sm"
                    >
                      Próxima
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      onClick={handleSubmit}
                      disabled={Object.keys(selectedAnswers).length < totalQuestions}
                      className="bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] hover:opacity-95 text-white rounded-xl text-xs font-black px-5 shadow-md"
                    >
                      Finalizar Prova
                      <CheckCircle2 className="ml-1.5 h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* Resultado da Prova */
            <div className="space-y-5 pt-2 text-center">
              <Surface
                className={cn(
                  'p-6 rounded-3xl border space-y-4',
                  isPassed
                    ? 'border-emerald-200 bg-emerald-50/30 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                    : 'border-rose-200 bg-rose-50/30 dark:border-rose-900/50 dark:bg-rose-950/20',
                )}
              >
                <div
                  className={cn(
                    'h-16 w-16 mx-auto rounded-full flex items-center justify-center shadow-lg',
                    isPassed
                      ? 'bg-emerald-500 text-white shadow-emerald-500/20'
                      : 'bg-rose-500 text-white shadow-rose-500/20',
                  )}
                >
                  {isPassed ? <Trophy className="h-8 w-8" /> : <XCircle className="h-8 w-8" />}
                </div>

                <div>
                  <h3 className="text-xl font-black tracking-tight">
                    {isPassed ? 'Parabéns! Módulo Validado!' : 'Quase lá! Tente Novamente'}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
                    {isPassed
                      ? 'Você demonstrou domínio das competências práticas e operacionais deste módulo conforme o Método Conectinove (regra dos 80%). O próximo módulo está liberado!'
                      : 'Revise os conteúdos e as aulas práticas com calma para refazer a prova e atingir pelo menos 80% de acertos (Método Conectinove).'}
                  </p>
                </div>

                <div className="flex justify-center gap-6 pt-2 text-sm font-bold">
                  <div>
                    <span className="text-[11px] text-muted-foreground block uppercase">
                      Acertos
                    </span>
                    <span
                      className={
                        isPassed
                          ? 'text-emerald-600 font-black text-lg'
                          : 'text-rose-600 font-black text-lg'
                      }
                    >
                      {correctAnswersCount} / {totalQuestions}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-muted-foreground block uppercase">
                      Aproveitamento
                    </span>
                    <span
                      className={
                        isPassed
                          ? 'text-emerald-600 font-black text-lg'
                          : 'text-rose-600 font-black text-lg'
                      }
                    >
                      {scorePct}%
                    </span>
                  </div>
                </div>
              </Surface>

              {/* Botões de Ação Final */}
              <div className="flex items-center justify-center gap-3 pt-2">
                {!isPassed && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleReset}
                    className="rounded-2xl text-xs font-bold gap-1.5"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Tentar Novamente
                  </Button>
                )}
                <Button
                  type="button"
                  onClick={onClose}
                  className="bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] hover:opacity-95 text-white rounded-2xl text-xs font-black px-6 shadow-md"
                >
                  {isPassed ? 'Continuar Estudos' : 'Fechar'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
