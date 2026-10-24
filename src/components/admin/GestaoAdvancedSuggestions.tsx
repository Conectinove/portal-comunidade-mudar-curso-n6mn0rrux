import React, { useState, useEffect, useCallback } from 'react'
import {
  Sparkles,
  AlertTriangle,
  CalendarCheck,
  BellRing,
  Award,
  ArrowRight,
  Loader2,
  RefreshCw,
  CheckCircle2,
  Target,
  Clock,
  Radio,
  FileQuestion,
  Users,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Surface } from '@/components/community/CommunityUI'
import pb from '@/lib/pocketbase/client'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

export type SuggestionType =
  | 'overdue_goals'
  | 'missing_attendance'
  | 'onboarding_missing'
  | 'quiz_no_attempts'

export interface AdvancedSuggestion {
  id: string
  type: SuggestionType
  title: string
  description: string
  tag: string
  badgeVariant?: 'rose' | 'amber' | 'violet' | 'emerald' | 'blue'
  icon: React.ComponentType<{ className?: string }>
  actionLabel: string
  payload: any
}

interface GestaoAdvancedSuggestionsProps {
  onNavigateToTab: (tab: string, subSection?: string) => void
  onSelectClassId?: (classId: string) => void
}

export function GestaoAdvancedSuggestions({
  onNavigateToTab,
  onSelectClassId,
}: GestaoAdvancedSuggestionsProps) {
  const [suggestions, setSuggestions] = useState<AdvancedSuggestion[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [executingId, setExecutingId] = useState<string | null>(null)
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set())

  const loadSuggestions = useCallback(async () => {
    try {
      setLoading(true)
      const list: AdvancedSuggestion[] = []
      const now = new Date()
      const nowIso = now.toISOString()

      // 1. Metas de alunos vencidas (student_goals com due_date no passado e status != completed)
      try {
        const overdueGoals = await pb.collection('student_goals').getList(1, 10, {
          filter: `due_date != '' && due_date < '${nowIso}' && status != 'concluida' && status != 'completed' && status != 'cancelada'`,
          expand: 'student',
          sort: 'due_date',
          requestKey: null,
        })

        if (overdueGoals.items.length > 0) {
          const sample = overdueGoals.items[0] as any
          const studentName =
            sample.expand?.student?.name || sample.expand?.student?.email || 'Aluno'
          const studentId = sample.student || sample.expand?.student?.id || ''
          const count = overdueGoals.totalItems || overdueGoals.items.length
          const dueDateFormatted = sample.due_date
            ? new Date(sample.due_date).toLocaleDateString('pt-BR')
            : 'Data passada'

          list.push({
            id: `goal-overdue-${sample.id}`,
            type: 'overdue_goals',
            title:
              count > 1
                ? `${count} Metas de alunos vencidas sem conclusão`
                : `Meta vencida: ${studentName}`,
            description: `Meta "${sample.description || sample.criteria || 'Estudo'}" venceu em ${dueDateFormatted}. Crie uma tarefa de acompanhamento imediato para a equipe pedagógica.`,
            tag: 'Metas & Retenção',
            badgeVariant: 'rose',
            icon: Target,
            actionLabel: 'Criar tarefa de acompanhamento',
            payload: {
              goalId: sample.id,
              studentId,
              studentName,
              description: sample.description,
              criteria: sample.criteria,
              count,
            },
          })
        }
      } catch (err) {
        console.warn('[GestaoSuggestions] Erro ao buscar student_goals:', err)
      }

      // 2. Aulas dos últimos 7 dias sem registro em attendance_records
      try {
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        const sevenDaysAgoIso = sevenDaysAgo.toISOString()

        const [recentLessonsRes, recentAttendanceRes, classesRes] = await Promise.allSettled([
          pb.collection('class_lessons').getList(1, 30, {
            filter: `created >= '${sevenDaysAgoIso}' || scheduled_date >= '${sevenDaysAgoIso.slice(0, 10)}'`,
            sort: '-created',
            requestKey: null,
          }),
          pb.collection('attendance_records').getList(1, 100, {
            filter: `date >= '${sevenDaysAgoIso.slice(0, 10)}' || created >= '${sevenDaysAgoIso}'`,
            requestKey: null,
          }),
          pb.collection('course_classes').getFullList({
            fields: 'id,name,status',
            requestKey: null,
          }),
        ])

        const lessons = recentLessonsRes.status === 'fulfilled' ? recentLessonsRes.value.items : []
        const attendance =
          recentAttendanceRes.status === 'fulfilled' ? recentAttendanceRes.value.items : []
        const allClasses = classesRes.status === 'fulfilled' ? (classesRes.value as any[]) : []

        const classesWithAttendance = new Set(attendance.map((a: any) => a.class).filter(Boolean))

        // Achar uma aula recente cujo class não tem registro de presença
        const lessonMissingAttendance = lessons.find(
          (l: any) => l.class && !classesWithAttendance.has(l.class),
        )

        if (lessonMissingAttendance) {
          const classObj = allClasses.find((c: any) => c.id === lessonMissingAttendance.class)
          const className = classObj?.name || 'Turma Ativa'

          list.push({
            id: `attendance-missing-${lessonMissingAttendance.id}`,
            type: 'missing_attendance',
            title: `Chamada pendente na turma "${className}"`,
            description: `A aula "${lessonMissingAttendance.title}" foi ministrada nos últimos 7 dias e ainda não possui registros na lista de presença.`,
            tag: 'Frequência Escolar',
            badgeVariant: 'amber',
            icon: CalendarCheck,
            actionLabel: 'Abrir chamada da turma',
            payload: {
              lessonId: lessonMissingAttendance.id,
              classId: lessonMissingAttendance.class,
              className,
              lessonTitle: lessonMissingAttendance.title,
            },
          })
        }
      } catch (err) {
        console.warn('[GestaoSuggestions] Erro ao buscar attendance_records / class_lessons:', err)
      }

      // 3. Matrículas ativas sem evento de onboarding
      try {
        const [activeEnrollmentsRes, onboardingEventsRes] = await Promise.allSettled([
          pb.collection('enrollments').getList(1, 20, {
            filter: `payment_status = 'paga'`,
            sort: '-created',
            requestKey: null,
          }),
          pb.collection('student_journey_events').getList(1, 50, {
            filter: `event_type ~ 'onboarding'`,
            requestKey: null,
          }),
        ])

        if (activeEnrollmentsRes.status === 'fulfilled') {
          const enrollments = activeEnrollmentsRes.value.items as any[]
          const onboardedStudentIds = new Set<string>()

          if (onboardingEventsRes.status === 'fulfilled') {
            onboardingEventsRes.value.items.forEach((ev: any) => {
              if (ev.person_id) onboardedStudentIds.add(ev.person_id)
            })
          }

          const missingStudentEnrollment = enrollments.find((enr) => {
            const sId = enr.student
            return sId && !onboardedStudentIds.has(sId)
          })

          if (missingStudentEnrollment) {
            const studentName =
              missingStudentEnrollment.student_name ||
              missingStudentEnrollment.student_email ||
              'Novo Aluno'

            list.push({
              id: `onboarding-missing-${missingStudentEnrollment.id}`,
              type: 'onboarding_missing',
              title: `Onboarding pendente: ${studentName}`,
              description: `Matrícula confirmada recente sem evento registrado de boas-vindas na jornada do aluno. Registre um alerta no outbox para acionar o disparo.`,
              tag: 'Jornada & Boas-Vindas',
              badgeVariant: 'violet',
              icon: BellRing,
              actionLabel: 'Disparar boas-vindas (Outbox)',
              payload: {
                enrollmentId: missingStudentEnrollment.id,
                studentId: missingStudentEnrollment.student,
                studentName,
                studentEmail: missingStudentEnrollment.student_email,
              },
            })
          }
        }
      } catch (err) {
        console.warn('[GestaoSuggestions] Erro ao verificar onboarding:', err)
      }

      // 4. Simulados publicados (quizzes, published, trilha SERPRÓ ou geral) sem tentativas
      try {
        const [quizzesRes, attemptsRes] = await Promise.allSettled([
          pb.collection('quizzes').getList(1, 20, {
            filter: `published = true`,
            sort: '-created',
            requestKey: null,
          }),
          pb.collection('quiz_attempts').getList(1, 100, {
            fields: 'id,quiz',
            requestKey: null,
          }),
        ])

        if (quizzesRes.status === 'fulfilled') {
          const quizzes = quizzesRes.value.items as any[]
          const attemptedQuizIds = new Set<string>()

          if (attemptsRes.status === 'fulfilled') {
            attemptsRes.value.items.forEach((at: any) => {
              if (at.quiz) attemptedQuizIds.add(at.quiz)
            })
          }

          // Priorizar simulado com menção a SERPRÓ ou concurso se houver, senão qualquer publicado sem tentativas
          const serproQuizNoAttempts = quizzes.find(
            (q) =>
              !attemptedQuizIds.has(q.id) &&
              (q.title?.toLowerCase().includes('serpró') ||
                q.title?.toLowerCase().includes('serpro') ||
                q.track?.toLowerCase().includes('concurso')),
          )

          const quizCandidate =
            serproQuizNoAttempts || quizzes.find((q) => !attemptedQuizIds.has(q.id))

          if (quizCandidate) {
            list.push({
              id: `quiz-no-attempts-${quizCandidate.id}`,
              type: 'quiz_no_attempts',
              title: `Simulado publicado sem tentativas: "${quizCandidate.title}"`,
              description: `O simulado (${quizCandidate.track || 'Geral'}) está ativo e ainda não recebeu respostas dos alunos. Destaque-o no feed da comunidade para gerar engajamento imediato.`,
              tag: 'Simulados & Gamificação',
              badgeVariant: 'blue',
              icon: Award,
              actionLabel: 'Destacar no Feed da Comunidade',
              payload: {
                quizId: quizCandidate.id,
                quizTitle: quizCandidate.title,
                track: quizCandidate.track,
                duration: quizCandidate.duration_minutes,
              },
            })
          }
        }
      } catch (err) {
        console.warn('[GestaoSuggestions] Erro ao verificar quizzes sem tentativas:', err)
      }

      setSuggestions(list.slice(0, 5))
    } catch (err) {
      console.error('[GestaoSuggestions] Erro geral ao compor sugestões:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadSuggestions()
  }, [loadSuggestions])

  // Executores reais das 4 ações acionáveis
  const handleExecuteSuggestion = async (sug: AdvancedSuggestion) => {
    setExecutingId(sug.id)
    try {
      if (sug.type === 'overdue_goals') {
        const { studentId, studentName, description, criteria, goalId } = sug.payload
        const currentUserId = pb.authStore.record?.id || ''

        // Inserir registro real na tabela staff_tasks
        await pb.collection('staff_tasks').create({
          student: studentId || null,
          assigned_to: currentUserId || null,
          title: `Acompanhar meta vencida: ${studentName}`,
          description: `A meta "${description || 'Meta pedagógica'}" (${criteria || 'Sem critérios informados'}) venceu sem comprovação. Fazer contato ativo com o aluno via WhatsApp/telefone.`,
          priority: 'P2',
          queue_name: 'sucesso_aluno',
          trigger_reason: 'meta_vencida_gestao',
          sla_hours: 48,
          status: 'aberta',
          metadata: {
            goal_id: goalId,
            origin: 'gestao_sugestoes_avancadas',
            created_by_agent: false,
          },
        })

        toast.success(
          `Tarefa de acompanhamento criada em staff_tasks para ${studentName}! Prioridade P2 atribuída.`,
        )
      } else if (sug.type === 'missing_attendance') {
        const { classId, className } = sug.payload
        if (classId && onSelectClassId) {
          onSelectClassId(classId)
        }
        onNavigateToTab('presenca')
        toast.info(`Navegando para o Painel de Chamada da turma "${className}".`)
      } else if (sug.type === 'onboarding_missing') {
        const { studentId, studentName, studentEmail, enrollmentId } = sug.payload

        // Inserir notificação real no outbox (student_notifications_outbox)
        await pb.collection('student_notifications_outbox').create({
          student: studentId || null,
          rule_key: 'welcome_onboarding_manual_trigger',
          title: `Boas-vindas à Comunidade MudarCurso, ${studentName}!`,
          message: `Sua matrícula foi confirmada com sucesso! Acesse sua área do aluno, conheça a trilha e preencha suas metas iniciais.`,
          channel: 'in_app',
          status: 'queued',
          priority: 'P1',
          deep_link: '/comunidade/dashboard',
          attempts: 0,
          metadata: {
            student_name: studentName,
            student_email: studentEmail,
            enrollment_id: enrollmentId,
            origin: 'gestao_sugestoes_avancadas',
          },
        })

        toast.success(
          `Alerta de onboarding enfileirado com sucesso no outbox de notificações para ${studentName}!`,
        )
      } else if (sug.type === 'quiz_no_attempts') {
        const { quizId, quizTitle, track } = sug.payload
        const currentUserId = pb.authStore.record?.id || ''

        // Criar post de anúncio real no feed (coleção posts)
        await pb.collection('posts').create({
          author: currentUserId || null,
          title: `🎯 Novo Simulado Disponível: ${quizTitle}`,
          content: `📢 Atenção estudantes da trilha **${track || 'Geral'}**! O simulado **"${quizTitle}"** está liberado na plataforma. Teste seus conhecimentos agora mesmo, ganhe pontos de XP e suba no ranking da comunidade! 🚀💡`,
          post_type: 'regular',
          status: 'publicado',
          pin_to_top: true,
          visibility: 'publico',
          summary: `Simulado oficial ${track || 'Geral'} liberado para treino com ranking e XP.`,
          blocks: [],
        })

        toast.success(`Simulado "${quizTitle}" destacado no feed da comunidade com post oficial!`)
      }

      // Remover sugestão da visualização após execução bem-sucedida
      setDismissedIds((prev) => new Set([...prev, sug.id]))
    } catch (err: any) {
      console.error('[GestaoSuggestions] Erro ao executar sugestão:', err)
      toast.error(err?.message || 'Erro ao executar ação da sugestão.')
    } finally {
      setExecutingId(null)
    }
  }

  const activeSuggestions = suggestions.filter((s) => !dismissedIds.has(s.id))

  if (loading) {
    return (
      <div className="rounded-3xl border border-violet-100/80 bg-white/70 p-4 sm:p-5 shadow-xs backdrop-blur-md dark:border-violet-900/40 dark:bg-card/70 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-500 to-pink-500 text-white animate-pulse">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-foreground">
              Consultando Sugestões Avançadas do Banco...
            </h3>
            <p className="text-xs text-muted-foreground">
              Cruzando dados de metas, presenças, matrículas e simulados em tempo real.
            </p>
          </div>
        </div>
        <Loader2 className="h-4 w-4 animate-spin text-violet-600" />
      </div>
    )
  }

  if (activeSuggestions.length === 0) {
    return (
      <div className="rounded-3xl border border-emerald-200/70 bg-gradient-to-r from-emerald-50/50 via-white to-emerald-50/30 p-4 sm:p-5 shadow-xs dark:border-emerald-900/50 dark:bg-card/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-xs">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full">
                Tudo em Dia
              </span>
              <h3 className="text-sm font-black text-foreground">Sugestões Avançadas Concluídas</h3>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Nenhuma pendência crítica encontrada no banco (metas vencidas, chamadas atrasadas ou
              simulados parados foram atendidos).
            </p>
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            setDismissedIds(new Set())
            void loadSuggestions()
          }}
          className="rounded-xl text-xs font-bold gap-1.5 h-9 shrink-0 border-emerald-200 hover:bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Reavaliar Banco
        </Button>
      </div>
    )
  }

  return (
    <div className="rounded-[28px] border border-violet-100/90 bg-gradient-to-br from-violet-50/40 via-white to-pink-50/30 p-4 sm:p-5 shadow-xs backdrop-blur-md dark:border-violet-900/50 dark:bg-card/90 space-y-3.5">
      {/* Cabeçalho do Painel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-violet-100/80 dark:border-violet-900/40 pb-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-pink-500 via-purple-600 to-violet-700 text-white shadow-md">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 bg-violet-100/80 dark:bg-violet-950/60 px-2.5 py-0.5 rounded-full">
                Painel de Inteligência Operacional
              </span>
              <Badge className="bg-pink-600 text-white text-[10px] font-black py-0">
                {activeSuggestions.length} ACIONÁVEIS
              </Badge>
            </div>
            <h2 className="text-base font-black tracking-tight text-foreground mt-0.5">
              Sugestões Avançadas em Tempo Real
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={loading}
            onClick={() => void loadSuggestions()}
            className="rounded-xl text-xs font-bold gap-1.5 h-8 text-muted-foreground hover:text-foreground"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            Atualizar
          </Button>
        </div>
      </div>

      {/* Grid de Cards de Sugestões */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {activeSuggestions.map((sug) => {
          const Icon = sug.icon
          const isExecuting = executingId === sug.id

          return (
            <Surface
              key={sug.id}
              className={cn(
                'p-4 flex flex-col justify-between rounded-2xl border transition-all duration-200 hover:shadow-md space-y-3',
                sug.badgeVariant === 'rose'
                  ? 'border-rose-200/80 bg-rose-50/20 dark:border-rose-900/40 dark:bg-rose-950/10'
                  : sug.badgeVariant === 'amber'
                    ? 'border-amber-200/80 bg-amber-50/20 dark:border-amber-900/40 dark:bg-amber-950/10'
                    : sug.badgeVariant === 'blue'
                      ? 'border-blue-200/80 bg-blue-50/20 dark:border-blue-900/40 dark:bg-blue-950/10'
                      : 'border-violet-200/80 bg-violet-50/20 dark:border-violet-900/40 dark:bg-violet-950/10',
              )}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full',
                      sug.badgeVariant === 'rose'
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                        : sug.badgeVariant === 'amber'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          : sug.badgeVariant === 'blue'
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                            : 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300',
                    )}
                  >
                    {sug.tag}
                  </span>

                  <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-background/80 shadow-2xs text-muted-foreground">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-black text-foreground leading-snug line-clamp-2">
                    {sug.title}
                  </h4>
                  <p className="text-[11px] text-muted-foreground mt-1 line-clamp-3 leading-relaxed">
                    {sug.description}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-border/40 flex items-center justify-between gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={isExecuting}
                  onClick={() => void handleExecuteSuggestion(sug)}
                  className={cn(
                    'w-full rounded-xl text-xs font-black h-9 shadow-xs gap-1.5 transition',
                    sug.badgeVariant === 'rose'
                      ? 'bg-gradient-to-r from-rose-600 to-pink-600 text-white hover:opacity-95'
                      : sug.badgeVariant === 'amber'
                        ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white hover:opacity-95'
                        : sug.badgeVariant === 'blue'
                          ? 'bg-gradient-to-r from-sky-600 to-blue-600 text-white hover:opacity-95'
                          : 'bg-gradient-to-r from-violet-600 to-purple-600 text-white hover:opacity-95',
                  )}
                >
                  {isExecuting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Executando no banco...</span>
                    </>
                  ) : (
                    <>
                      <span>{sug.actionLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    </>
                  )}
                </Button>
              </div>
            </Surface>
          )
        })}
      </div>
    </div>
  )
}
