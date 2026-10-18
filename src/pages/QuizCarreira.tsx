import React, { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Compass,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  RotateCcw,
  CheckCircle2,
  Share2,
  Briefcase,
  TrendingUp,
  DollarSign,
  Award,
  LogIn,
  ChevronRight,
  History,
  ShieldCheck,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/hooks/use-toast'
import type { CareerRecord } from '@/services/careers'
import {
  QUIZ_QUESTIONS,
  AREA_METADATA,
  calculateQuizScores,
  fetchSuggestedCareers,
  saveQuizResult,
  getLatestUserQuizResult,
  type CareerAreaName,
  type AreaScoreItem,
  type CareerQuizResultRecord,
} from '@/services/careerQuizService'
import { GuestAuthDialog } from '@/components/community/GuestAuthDialog'

export default function QuizCarreira() {
  const { user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  // Estado do fluxo
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [isFinished, setIsFinished] = useState<boolean>(false)
  const [isSaving, setIsSaving] = useState<boolean>(false)
  const [hasSaved, setHasSaved] = useState<boolean>(false)
  const [previousResult, setPreviousResult] = useState<CareerQuizResultRecord | null>(null)
  const [suggestedCareers, setSuggestedCareers] = useState<CareerRecord[]>([])
  const [loadingCareers, setLoadingCareers] = useState<boolean>(false)
  const [showHistoryModal, setShowHistoryModal] = useState<boolean>(false)
  const [guestDialogOpen, setGuestDialogOpen] = useState<boolean>(false)

  // Total de perguntas
  const totalQuestions = QUIZ_QUESTIONS.length
  const currentQuestion = QUIZ_QUESTIONS[currentQuestionIndex]
  const progressPct = Math.round(((currentQuestionIndex + 1) / totalQuestions) * 100)

  // Carrega histórico se usuário estiver logado
  useEffect(() => {
    let mounted = true
    if (user?.id) {
      getLatestUserQuizResult(user.id).then((prev) => {
        if (mounted && prev) {
          setPreviousResult(prev)
        }
      })
    }
    return () => {
      mounted = false
    }
  }, [user?.id])

  // Cálculo de pontuação quando finalizado
  const quizScores = useMemo(() => {
    return calculateQuizScores(answers)
  }, [answers])

  // Quando finalizar o quiz, busca as carreiras reais no PocketBase e salva se logado
  const handleFinishQuiz = async (finalAnswers: Record<number, string>) => {
    setIsFinished(true)
    setLoadingCareers(true)

    const scores = calculateQuizScores(finalAnswers)
    const topAreaNames = scores.topAreas.map((t) => t.area)

    try {
      const careers = await fetchSuggestedCareers(topAreaNames, 6)
      setSuggestedCareers(careers)

      // Se logado, salva no PocketBase
      if (user?.id) {
        setIsSaving(true)
        const areaScoresMap: Record<string, number> = {}
        scores.allScores.forEach((s) => {
          areaScoresMap[s.area] = s.score
        })

        const answersStringMap: Record<string, string> = {}
        Object.entries(finalAnswers).forEach(([k, v]) => {
          answersStringMap[String(k)] = String(v)
        })

        const saveRes = await saveQuizResult({
          userId: user.id,
          answers: answersStringMap,
          dominantArea: scores.dominantArea,
          dominantAreaEmoji: AREA_METADATA[scores.dominantArea]?.emoji,
          areaScores: areaScoresMap,
          topAreas: topAreaNames,
          suggestedCareerSlugs: careers.map((c) => c.slug),
        })

        if (saveRes.success) {
          setHasSaved(true)
          if (saveRes.record) {
            setPreviousResult(saveRes.record)
          }
          if (saveRes.isFirstCompletion && saveRes.xpAwarded > 0) {
            toast({
              title: '✨ Conquista Desbloqueada!',
              description: `Parabéns! Você concluiu o Quiz de Carreira e ganhou +${saveRes.xpAwarded} XP e a insígnia "Explorador Vocacional"!`,
            })
          }
        }
      }
    } catch (err) {
      console.warn('Erro ao finalizar e calcular resultados do quiz:', err)
    } finally {
      setLoadingCareers(false)
      setIsSaving(false)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  // Seleciona uma opção da pergunta atual
  const handleSelectOption = (optionId: string) => {
    const updatedAnswers = {
      ...answers,
      [currentQuestion.id]: optionId,
    }
    setAnswers(updatedAnswers)

    // Se não for a última, avança suavemente
    if (currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex((prev) => prev + 1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      // Última pergunta respondida -> Finaliza o quiz
      handleFinishQuiz(updatedAnswers)
    }
  }

  // Voltar para pergunta anterior
  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex((prev) => prev - 1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  // Refazer quiz
  const handleRestartQuiz = () => {
    setAnswers({})
    setCurrentQuestionIndex(0)
    setIsFinished(false)
    setHasSaved(false)
    setSuggestedCareers([])
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Compartilhar resultado
  const handleShareResult = () => {
    const dominant = quizScores.dominantArea
    const emoji = AREA_METADATA[dominant]?.emoji || '✨'
    const shareText = `Fiz o Quiz de Carreira da MudarCurso e meu perfil dominante é ${emoji} ${dominant}! Descubra o seu também:`
    const shareUrl = window.location.origin + '/quiz-carreira'

    if (navigator.share) {
      navigator
        .share({
          title: 'Meu Perfil Vocacional MudarCurso',
          text: shareText,
          url: shareUrl,
        })
        .catch(() => {})
    } else {
      navigator.clipboard.writeText(`${shareText} ${shareUrl}`)
      toast({
        title: 'Link copiado!',
        description: 'Texto e link do teste copiados para sua área de transferência.',
      })
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between selection:bg-violet-500 selection:text-white">
      {/* =========================================================
          CABEÇALHO OFICIAL COM IDENTIDADE MUDARCURSO
          ========================================================= */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/comunidade/carreiras" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 via-purple-600 to-pink-500 text-white shadow-md shadow-violet-500/20 group-hover:scale-105 transition-transform">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-black tracking-tight text-foreground">
                  Mudar<span className="text-violet-600 dark:text-violet-400">Curso</span>
                </span>
                <span className="rounded-full bg-violet-100 dark:bg-violet-950/80 px-2 py-0.5 text-[10px] font-black text-violet-700 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800">
                  Quiz Vocacional
                </span>
              </div>
              <span className="block text-[11px] font-medium text-muted-foreground -mt-0.5">
                Portal Comunidade & Indústrias Criativas
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            {previousResult && !isFinished && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowHistoryModal(true)}
                className="rounded-xl border-violet-200 dark:border-violet-800 text-xs font-bold gap-1.5"
              >
                <History className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                <span className="hidden sm:inline">Ver Último Resultado</span>
                <span className="sm:hidden">Histórico</span>
              </Button>
            )}

            <Link to="/comunidade/carreiras">
              <Button
                variant="ghost"
                size="sm"
                className="rounded-xl text-xs font-bold hover:bg-violet-50 dark:hover:bg-violet-950/50"
              >
                Hub de Carreiras
              </Button>
            </Link>

            {!user && (
              <Button
                size="sm"
                onClick={() => setGuestDialogOpen(true)}
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold shadow-xs gap-1.5"
              >
                <LogIn className="h-3.5 w-3.5" />
                Entrar
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* =========================================================
          CONTEÚDO PRINCIPAL (QUIZ ATIVO OU TELA DE RESULTADOS)
          ========================================================= */}
      <main className="mx-auto max-w-4xl w-full px-4 py-6 sm:px-6 sm:py-10 flex-1">
        {!isFinished ? (
          /* =========================================================
              FLUXO DE PERGUNTAS (8 ETAPAS, UMA POR VEZ COM PROGRESSO)
              ========================================================= */
          <div className="space-y-6">
            {/* Topo informativo & Barra de Progresso */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 text-violet-600 dark:text-violet-400 font-black">
                  <Sparkles className="h-3.5 w-3.5" />
                  Pergunta {currentQuestionIndex + 1} de {totalQuestions}
                </span>
                <span>{progressPct}% concluído</span>
              </div>

              <Progress
                value={progressPct}
                className="h-2 rounded-full bg-violet-100 dark:bg-violet-950/60 [&>div]:bg-gradient-to-r [&>div]:from-violet-600 [&>div]:via-purple-600 [&>div]:to-pink-500 transition-all duration-300"
              />
            </div>

            {/* Card Principal da Pergunta */}
            <div className="rounded-3xl border border-border/70 bg-card p-6 sm:p-8 shadow-sm space-y-6 transition-all">
              <div className="space-y-2">
                <Badge
                  variant="outline"
                  className="bg-violet-50 dark:bg-violet-950/60 border-violet-200/60 dark:border-violet-800 text-violet-700 dark:text-violet-300 text-[11px] font-black"
                >
                  Etapa Vocacional {currentQuestionIndex + 1}
                </Badge>
                <h1 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight text-foreground leading-snug">
                  {currentQuestion.title}
                </h1>
                {currentQuestion.subtitle && (
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {currentQuestion.subtitle}
                  </p>
                )}
              </div>

              {/* Grid de Alternativas */}
              <div className="grid grid-cols-1 gap-3 pt-2">
                {currentQuestion.options.map((opt) => {
                  const isSelected = answers[currentQuestion.id] === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectOption(opt.id)}
                      className={`w-full text-left p-4 sm:p-5 rounded-2xl border transition-all duration-200 flex items-center justify-between gap-4 group cursor-pointer ${
                        isSelected
                          ? 'border-violet-600 bg-violet-50/70 dark:bg-violet-950/40 ring-2 ring-violet-500/20 shadow-xs'
                          : 'border-border/80 bg-card hover:border-violet-300 dark:hover:border-violet-700 hover:bg-violet-50/30 dark:hover:bg-violet-950/20'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {opt.icon && (
                          <span className="h-10 w-10 shrink-0 rounded-xl bg-violet-100/80 dark:bg-violet-900/40 text-xl flex items-center justify-center group-hover:scale-105 transition-transform">
                            {opt.icon}
                          </span>
                        )}
                        <div className="min-w-0">
                          <span className="text-sm sm:text-base font-bold text-foreground block group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                            {opt.text}
                          </span>
                          {opt.description && (
                            <span className="text-xs text-muted-foreground block mt-0.5">
                              {opt.description}
                            </span>
                          )}
                        </div>
                      </div>

                      <div
                        className={`h-6 w-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'border-violet-600 bg-violet-600 text-white'
                            : 'border-muted-foreground/30 group-hover:border-violet-400'
                        }`}
                      >
                        {isSelected && <div className="h-2 w-2 rounded-full bg-white" />}
                      </div>
                    </button>
                  )
                })}
              </div>

              {/* Botões de Navegação */}
              <div className="flex items-center justify-between pt-4 border-t border-border/50">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={currentQuestionIndex === 0}
                  onClick={handlePreviousQuestion}
                  className="rounded-xl text-xs font-bold gap-1 text-muted-foreground hover:text-foreground"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Voltar
                </Button>

                <span className="text-xs text-muted-foreground">
                  Selecione uma resposta para avançar
                </span>
              </div>
            </div>

            {/* Dica amigável no rodapé */}
            <div className="p-4 rounded-2xl bg-muted/40 border border-border/60 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="text-xl">💡</span>
              <p>
                Não existem respostas certas ou erradas. Responda com sinceridade de acordo com seus
                gostos e momentos de maior satisfação pessoal.
              </p>
            </div>
          </div>
        ) : (
          /* =========================================================
              TELA DE RESULTADO DO QUIZ (PERFIL + AFINIDADES + CARREIRAS REAIS)
              ========================================================= */
          <div className="space-y-8 animate-in fade-in duration-300">
            {/* Hero do Perfil Dominante */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-600 via-purple-700 to-indigo-900 text-white p-6 sm:p-10 shadow-lg space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-bold tracking-wide uppercase">
                  <Sparkles className="h-3.5 w-3.5" />
                  Seu Perfil Vocacional MudarCurso
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleShareResult}
                    className="bg-white/10 hover:bg-white/20 text-white border-white/30 text-xs font-bold gap-1.5"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Compartilhar
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRestartQuiz}
                    className="bg-white/10 hover:bg-white/20 text-white border-white/30 text-xs font-bold gap-1.5"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Refazer Quiz
                  </Button>
                </div>
              </div>

              {/* Título com Emoji Gigante e Descrição Acolhedora */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
                <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-3xl bg-white/15 backdrop-blur-md border border-white/30 flex items-center justify-center text-4xl sm:text-5xl shadow-md shrink-0">
                  {AREA_METADATA[quizScores.dominantArea]?.emoji || '💼'}
                </div>

                <div className="space-y-1.5 min-w-0">
                  <span className="text-violet-200 text-xs font-black uppercase tracking-wider">
                    Área de Maior Afinidade
                  </span>
                  <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                    {quizScores.dominantArea}
                  </h1>
                  <p className="text-white/90 text-sm sm:text-base leading-relaxed max-w-2xl">
                    {AREA_METADATA[quizScores.dominantArea]?.description}
                  </p>
                </div>
              </div>

              {/* Mensagem motivacional no tom acolhedor da MudarCurso */}
              <div className="p-4 sm:p-5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-xs sm:text-sm text-white/95 leading-relaxed space-y-1">
                <span className="font-bold block text-white flex items-center gap-1.5">
                  <Zap className="h-4 w-4 text-amber-300 fill-amber-300" />
                  Um caminho sob medida para sua história:
                </span>
                <p>
                  Suas respostas apontam uma forte vocação para projetos práticos, visão criativa e
                  resolução inteligente de problemas na área de{' '}
                  <strong className="text-white underline decoration-white/40">
                    {quizScores.dominantArea}
                  </strong>
                  . A jornada de transição de carreira começa descobrindo o que você ama fazer — e
                  nossa comunidade está pronta para te guiar em cada passo!
                </p>
              </div>

              {/* Selo de Conquista / Gamificação se Logado */}
              {user ? (
                <div className="pt-2 border-t border-white/20 flex flex-wrap items-center justify-between gap-3 text-xs text-white/80">
                  <span className="flex items-center gap-1.5 font-bold text-white">
                    <Award className="h-4 w-4 text-amber-300" />
                    {hasSaved ? 'Resultado gravado em seu perfil!' : 'Salvando no seu histórico...'}
                  </span>
                  <span className="bg-white/20 px-2.5 py-0.5 rounded-full font-black text-amber-300">
                    +25 XP pela Conclusão
                  </span>
                </div>
              ) : (
                <div className="pt-2 border-t border-white/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                  <span className="text-white/80">
                    Quer salvar este resultado e acumular +25 XP na comunidade?
                  </span>
                  <Button
                    size="sm"
                    onClick={() => setGuestDialogOpen(true)}
                    className="bg-white text-violet-950 hover:bg-white/90 font-black text-xs h-8 px-3 rounded-xl shadow-xs"
                  >
                    Entrar para Salvar
                  </Button>
                </div>
              )}
            </div>

            {/* =========================================================
                GRÁFICO DE AFINIDADE POR ÁREA (TOP 3 E TODAS AS ÁREAS)
                ========================================================= */}
            <div className="rounded-3xl border border-border/70 bg-card p-6 sm:p-8 shadow-sm space-y-6">
              <div className="space-y-1">
                <h2 className="text-lg sm:text-xl font-black tracking-tight text-foreground flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                  Mapa de Afinidade pelas 10 Áreas Criativas & Tecnológicas
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Veja como sua pontuação foi distribuída entre as principais indústrias mapeadas
                  pelo portal.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {quizScores.allScores.map((item, idx) => {
                  const isTop = idx < 3
                  return (
                    <div
                      key={item.area}
                      className={`p-3.5 sm:p-4 rounded-2xl border transition-all ${
                        isTop
                          ? 'border-violet-300/80 bg-violet-50/40 dark:border-violet-800/80 dark:bg-violet-950/20 shadow-2xs'
                          : 'border-border/60 bg-muted/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-lg">{item.emoji}</span>
                          <span className="text-xs sm:text-sm font-bold text-foreground truncate">
                            {item.area}
                          </span>
                          {idx === 0 && (
                            <span className="rounded-full bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 text-[10px] font-black px-1.5 py-0.2 shrink-0">
                              Top 1
                            </span>
                          )}
                        </div>
                        <span className="text-xs sm:text-sm font-black text-violet-700 dark:text-violet-300">
                          {item.percentage}%
                        </span>
                      </div>

                      {/* Barra de Progresso Visual */}
                      <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-violet-600 to-pink-500"
                          style={{ width: `${Math.max(4, item.percentage)}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* =========================================================
                CARREIRAS REAIS SUGERIDAS (DO BANCO POCKETBASE)
                ========================================================= */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
                    <Briefcase className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                    Carreiras Ideais para Seu Perfil
                  </h2>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    Profissões mapeadas na coleção oficial da MudarCurso com maior afinidade aos
                    seus talentos.
                  </p>
                </div>

                <Link to="/comunidade/carreiras">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-xl text-xs font-bold text-violet-600 hover:text-violet-700 dark:text-violet-400 gap-1 px-2"
                  >
                    Ver todas as profissões <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>

              {/* Grid de Cards de Carreira Reais Clicáveis */}
              {loadingCareers ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="p-5 rounded-2xl border border-border/60 bg-card animate-pulse space-y-3"
                    >
                      <div className="h-5 bg-muted rounded-md w-1/3" />
                      <div className="h-6 bg-muted rounded-md w-3/4" />
                      <div className="h-10 bg-muted rounded-md w-full" />
                    </div>
                  ))}
                </div>
              ) : suggestedCareers.length === 0 ? (
                <div className="p-8 rounded-2xl border border-dashed border-border/80 text-center space-y-2">
                  <p className="text-sm font-bold text-foreground">
                    Carregando profissões da base oficial...
                  </p>
                  <Link to="/comunidade/carreiras">
                    <Button variant="outline" size="sm" className="rounded-xl mt-2">
                      Explorar no Hub de Carreiras
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {suggestedCareers.map((career) => (
                    <Link
                      key={career.id || career.slug}
                      to={`/comunidade/carreiras/${career.slug}`}
                      className="group p-5 rounded-3xl border border-border/70 bg-card hover:border-violet-400 dark:hover:border-violet-700 hover:shadow-md transition-all flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        {/* Topo do card */}
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1 font-bold text-muted-foreground">
                            <span>{career.emoji || '💼'}</span>
                            <span>{career.area}</span>
                          </span>

                          {career.featured && (
                            <span className="rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-black px-2 py-0.5 border border-amber-500/20">
                              Destaque
                            </span>
                          )}
                        </div>

                        {/* Nome da Carreira */}
                        <h3 className="text-base sm:text-lg font-black text-foreground group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                          {career.name}
                        </h3>

                        {/* Descrição resumida */}
                        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                          {career.description}
                        </p>
                      </div>

                      {/* Rodapé do card: Salário + Nível + Botão Ver Guia */}
                      <div className="pt-3 mt-3 border-t border-border/50 space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-muted-foreground flex items-center gap-1">
                            <DollarSign className="h-3 w-3 text-emerald-600" />
                            {career.salary_display || 'A combinar'}
                          </span>
                          <span className="text-muted-foreground">{career.level}</span>
                        </div>

                        <div className="flex items-center justify-between text-xs font-black text-violet-600 dark:text-violet-400 pt-1 group-hover:translate-x-0.5 transition-transform">
                          <span>Ver guia completo</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* =========================================================
                CALL TO ACTION FINAL DE FORMAÇÃO
                ========================================================= */}
            <div className="rounded-3xl border border-violet-200 dark:border-violet-900/60 bg-gradient-to-r from-violet-500/10 via-purple-500/10 to-pink-500/10 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-5">
              <div className="space-y-1.5 text-center sm:text-left">
                <h3 className="text-base sm:text-lg font-black text-foreground">
                  Pronto para dar o primeiro passo?
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground max-w-xl">
                  Conheça os cursos e trilhas de formação da Sala de Aula MudarCurso voltados para o
                  seu perfil vocacional.
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <Button
                  variant="outline"
                  onClick={handleRestartQuiz}
                  className="rounded-xl border-violet-300 dark:border-violet-700 text-xs font-bold h-9"
                >
                  <RotateCcw className="h-3.5 w-3.5 mr-1" />
                  Refazer
                </Button>

                <Link to="/comunidade/sala-de-aula">
                  <Button className="rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 text-white text-xs font-black shadow-xs h-9 px-4">
                    Ir para Sala de Aula
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* =========================================================
          MODAL DE HISTÓRICO ANTERIOR
          ========================================================= */}
      {showHistoryModal && previousResult && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={() => setShowHistoryModal(false)}
        >
          <div
            className="w-full max-w-md p-6 rounded-3xl border border-violet-200 dark:border-violet-800 bg-card shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-border/50">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                <h3 className="text-base font-black text-foreground">Último Quiz Concluído</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="h-7 w-7 rounded-full bg-muted flex items-center justify-center text-xs font-bold hover:opacity-80"
              >
                ✕
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-violet-50/70 dark:bg-violet-950/40 border border-violet-200/60 dark:border-violet-800 space-y-2">
              <div className="flex items-center gap-3">
                <span className="text-3xl">
                  {previousResult.dominant_area_emoji ||
                    AREA_METADATA[previousResult.dominant_area as CareerAreaName]?.emoji ||
                    '💼'}
                </span>
                <div>
                  <span className="text-[10px] font-black uppercase text-violet-600 dark:text-violet-400 block">
                    Área Dominante
                  </span>
                  <span className="text-lg font-black text-foreground">
                    {previousResult.dominant_area}
                  </span>
                </div>
              </div>

              {previousResult.created && (
                <p className="text-[11px] text-muted-foreground pt-1">
                  Realizado em {new Date(previousResult.created).toLocaleDateString('pt-BR')} às{' '}
                  {new Date(previousResult.created).toLocaleTimeString('pt-BR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowHistoryModal(false)}
                className="rounded-xl text-xs font-bold"
              >
                Fechar
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setShowHistoryModal(false)
                  handleRestartQuiz()
                }}
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black shadow-xs gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Refazer Novo Teste
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Dialog de autenticação para visitantes */}
      <GuestAuthDialog
        open={guestDialogOpen}
        onOpenChange={setGuestDialogOpen}
        customTitle="Entre para salvar seu Quiz de Carreira"
        customDescription="Conecte-se com sua conta para salvar seu resultado vocacional permanente, desbloquear +25 XP e a conquista Explorador Vocacional!"
      />

      {/* Rodapé discreto */}
      <footer className="border-t border-border/50 py-4 text-center text-xs text-muted-foreground">
        <p>
          © {new Date().getFullYear()} MudarCurso · Teste Vocacional e Diagnóstico das Indústrias
          Criativas & Tecnológicas
        </p>
      </footer>
    </div>
  )
}
