import React, { useState } from 'react'
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lock,
  Award,
  Brain,
  Briefcase,
  Target,
  Sparkles,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { toast } from '@/hooks/use-toast'
import type { ClassroomLessonRecord, CourseLabTaskRecord } from '@/types/community'
import { toggleCourseLabTask } from '@/services/courseForumLabService'
import pb from '@/lib/pocketbase/client'

interface CourseLabViewProps {
  courseId: string
  courseTitle: string
  accentColor: string
  lessons: ClassroomLessonRecord[]
  tasks: CourseLabTaskRecord[]
  onTaskChange: (updatedTask: CourseLabTaskRecord) => void
  isEnrolled: boolean
}

// 8 tarefas padrão divididas nas 3 seções essenciais por aula
interface TaskDefinition {
  key: string
  label: string
}

interface SectionDefinition {
  id: 'tecnica' | 'comercial' | 'portfolio'
  title: string
  icon: typeof Brain
  badge: string
  meta: string
  description: string
  tasks: TaskDefinition[]
}

const DEFAULT_SECTIONS: SectionDefinition[] = [
  {
    id: 'tecnica',
    title: '🧠 Habilidade Técnica',
    icon: Brain,
    badge: 'TÉCNICA',
    meta: '🎯 Meta: Dominar a ferramenta, atalhos e boas práticas de execução.',
    description:
      'Exercício prático guiado pelo Professor IA e materiais de apoio com execução passo a passo.',
    tasks: [
      { key: 'tec_1', label: 'Configurar ambiente e ferramentas necessárias' },
      { key: 'tec_2', label: 'Executar exercício prático da aula do início ao fim' },
      { key: 'tec_3', label: 'Validar atalhos e padrões com o Professor IA' },
    ],
  },
  {
    id: 'comercial',
    title: '💼 Aplicação Comercial',
    icon: Briefcase,
    badge: 'COMERCIAL',
    meta: '✅ Meta: Transformar o conhecimento em serviço vendável e proposta comercial.',
    description:
      'Aplicação direta para precificação, propostas, atendimento e fechamento com clientes reais.',
    tasks: [
      { key: 'com_1', label: 'Definir escopo de entrega e tabela de preços do serviço' },
      { key: 'com_2', label: 'Adaptar modelo de proposta e script de abordagem' },
      { key: 'com_3', label: 'Simular envio de orçamento para cliente potencial' },
    ],
  },
  {
    id: 'portfolio',
    title: '🎯 Ativo de Portfólio',
    icon: Target,
    badge: 'PORTFÓLIO',
    meta: '🎯 Meta: Criar uma peça visual ou documento pronto para apresentar a contratantes.',
    description:
      'Produção do ativo comprobatório que valida sua autoridade no mercado de trabalho.',
    tasks: [
      {
        key: 'port_1',
        label: 'Exportar arquivo final em formato profissional (PDF / Imagem / Link)',
      },
      { key: 'port_2', label: 'Publicar ou salvar no portfólio pessoal com ficha técnica' },
    ],
  },
]

export const CourseLabView: React.FC<CourseLabViewProps> = ({
  courseId,
  courseTitle,
  accentColor,
  lessons,
  tasks,
  onTaskChange,
  isEnrolled,
}) => {
  const [expandedLessonId, setExpandedLessonId] = useState<string | null>(lessons[0]?.id || null)
  const [updatingTaskKey, setUpdatingTaskKey] = useState<string | null>(null)

  const currentUserId = pb.authStore.record?.id

  // Mapa de tarefas concluídas
  const completedTaskSet = new Set(tasks.filter((t) => t.completed).map((t) => t.task_key))

  // Total de tarefas no curso = lessons.length * 8
  const totalTasksPossible = Math.max(lessons.length * 8, 8)
  const totalTasksCompleted = completedTaskSet.size
  const overallPercentage = Math.min(
    100,
    Math.round((totalTasksCompleted / totalTasksPossible) * 100),
  )

  // Contadores por categoria
  const countTecnicas = tasks.filter((t) => t.completed && t.task_key.includes('_tec_')).length
  const countComerciais = tasks.filter((t) => t.completed && t.task_key.includes('_com_')).length
  const countPortfolio = tasks.filter((t) => t.completed && t.task_key.includes('_port_')).length

  const handleToggleTask = async (lessonId: string, taskBaseKey: string) => {
    if (!currentUserId) {
      toast({
        variant: 'destructive',
        title: 'Login necessário',
        description: 'Faça login na plataforma para salvar seu progresso no laboratório.',
      })
      return
    }

    const fullKey = `${lessonId}_${taskBaseKey}`
    const isCurrentlyDone = completedTaskSet.has(fullKey)
    const nextState = !isCurrentlyDone

    setUpdatingTaskKey(fullKey)
    try {
      const updated = await toggleCourseLabTask({
        course: courseId,
        user: currentUserId,
        lesson_id: lessonId,
        task_key: fullKey,
        completed: nextState,
      })
      onTaskChange(updated)
      toast({
        title: nextState ? 'Tarefa concluída! ✅' : 'Tarefa desmarcada',
        description: nextState
          ? 'Seu progresso foi registrado no laboratório prático.'
          : 'Status atualizado com sucesso.',
      })
    } catch {
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar tarefa',
        description: 'Não foi possível persistir sua marcação. Tente novamente.',
      })
    } finally {
      setUpdatingTaskKey(null)
    }
  }

  return (
    <div className="space-y-8">
      {/* Card Certificado de Laboratório Prático */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1E1B4B]/90 via-[#161233]/80 to-[#0F0B1F]/90 border border-indigo-900/60 p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-950/80 border border-indigo-800 text-indigo-300 text-xs font-bold">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span>Certificado de Laboratório Prático</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-white">
              Complete todas as tarefas para desbloquear seu certificado
            </h3>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              O Laboratório Prático comprova que você aplicou a técnica em projetos reais, gerou
              ativos comerciais e montou seu portfólio oficial no curso {courseTitle}.
            </p>

            {/* Contadores Técnicas / Comerciais / Portfólio */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Badge
                variant="outline"
                className="text-xs font-bold text-indigo-300 border-indigo-800 bg-indigo-950/40"
              >
                🧠 {countTecnicas} técnicas concluídas
              </Badge>
              <Badge
                variant="outline"
                className="text-xs font-bold text-emerald-300 border-emerald-800 bg-emerald-950/40"
              >
                💼 {countComerciais} comerciais concluídas
              </Badge>
              <Badge
                variant="outline"
                className="text-xs font-bold text-amber-300 border-amber-800 bg-amber-950/40"
              >
                🎯 {countPortfolio} ativos de portfólio
              </Badge>
            </div>
          </div>

          {/* Medidor circular / progresso geral */}
          <div className="shrink-0 flex flex-col items-center justify-center p-5 rounded-2xl bg-[#0D091B]/80 border border-indigo-950 min-w-[180px]">
            <span className="text-3xl sm:text-4xl font-black text-white">{overallPercentage}%</span>
            <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider mt-1">
              Progresso do Laboratório
            </span>
            <div className="w-full mt-3">
              <Progress value={overallPercentage} className="h-2 bg-indigo-950" />
            </div>
            <span className="text-[10px] text-neutral-500 mt-2 font-mono">
              {totalTasksCompleted} de {totalTasksPossible} tarefas
            </span>
          </div>
        </div>
      </div>

      {/* Lista de Aulas e Tarefas */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-lg font-black text-white">Módulos & Tarefas das Aulas</h4>
            <p className="text-xs text-neutral-400">
              Abra cada aula para visualizar suas 8 tarefas divididas em Técnica, Comercial e
              Portfólio.
            </p>
          </div>
          <Badge className="bg-indigo-950 text-indigo-300 border border-indigo-800 text-xs font-bold">
            {lessons.length} aulas estruturadas
          </Badge>
        </div>

        {lessons.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#1E1B4B]/30 border border-indigo-950 text-center text-xs text-neutral-400">
            Nenhuma aula cadastrada ainda para este curso. As tarefas aparecerão assim que a grade
            for publicada.
          </div>
        ) : (
          <div className="space-y-3">
            {lessons.map((ls, idx) => {
              const isExpanded = expandedLessonId === ls.id
              // Calcula quantas tarefas desta aula estão concluídas (0/8)
              const lessonTasksDone = DEFAULT_SECTIONS.reduce((acc, sec) => {
                return (
                  acc + sec.tasks.filter((t) => completedTaskSet.has(`${ls.id}_${t.key}`)).length
                )
              }, 0)

              return (
                <div
                  key={ls.id}
                  className="rounded-2xl border border-indigo-950 bg-[#1E1B4B]/40 overflow-hidden transition"
                >
                  {/* Cabeçalho da Aula */}
                  <button
                    type="button"
                    onClick={() => setExpandedLessonId(isExpanded ? null : ls.id)}
                    className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 hover:bg-indigo-950/30 transition"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-bold text-xs shrink-0"
                        style={{ backgroundColor: accentColor }}
                      >
                        {ls.posicao || idx + 1}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h5 className="text-sm font-bold text-white truncate">{ls.title}</h5>
                          {ls.id_da_aula && (
                            <span className="text-[10px] font-mono text-indigo-400">
                              #{ls.id_da_aula}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-neutral-400 truncate mt-0.5">
                          {ls.description || 'Laboratório guiado passo a passo'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <Badge
                        variant="outline"
                        className={`text-xs font-bold ${
                          lessonTasksDone === 8
                            ? 'text-emerald-400 border-emerald-800 bg-emerald-950/40'
                            : 'text-indigo-300 border-indigo-800 bg-indigo-950/40'
                        }`}
                      >
                        Progresso Geral ({lessonTasksDone}/8 tarefas)
                      </Badge>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-neutral-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-neutral-400" />
                      )}
                    </div>
                  </button>

                  {/* Conteúdo expandido da aula: 3 seções com checkboxes */}
                  {isExpanded && (
                    <div className="p-4 sm:p-6 border-t border-indigo-950/80 bg-[#0D091B]/60 space-y-6">
                      {!currentUserId && (
                        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-center gap-2">
                          <Lock className="w-4 h-4 shrink-0" />
                          <span>
                            Você está visualizando como visitante. Entre na sua conta para salvar
                            suas respostas e checkboxes permanentemente.
                          </span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {DEFAULT_SECTIONS.map((sec) => (
                          <div
                            key={sec.id}
                            className="rounded-2xl border border-indigo-900/60 bg-[#1E1B4B]/30 p-4 space-y-3 flex flex-col justify-between"
                          >
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-black text-indigo-300">
                                  {sec.title}
                                </span>
                                <Badge
                                  variant="outline"
                                  className="text-[9px] uppercase tracking-wider text-indigo-400 border-indigo-800"
                                >
                                  {sec.badge}
                                </Badge>
                              </div>
                              <p className="text-[11px] text-neutral-300 leading-relaxed">
                                {sec.description}
                              </p>
                              <div className="p-2 rounded-lg bg-indigo-950/60 border border-indigo-900/40 text-[10px] text-indigo-200 font-semibold leading-relaxed">
                                {sec.meta}
                              </div>
                            </div>

                            {/* Checkboxes da seção */}
                            <div className="space-y-2 pt-2 border-t border-indigo-950">
                              {sec.tasks.map((task) => {
                                const fullKey = `${ls.id}_${task.key}`
                                const isChecked = completedTaskSet.has(fullKey)
                                const isBusy = updatingTaskKey === fullKey

                                return (
                                  <label
                                    key={task.key}
                                    className={`flex items-start gap-2.5 p-2 rounded-xl text-xs cursor-pointer select-none transition ${
                                      isChecked
                                        ? 'bg-emerald-950/30 border border-emerald-800/60 text-emerald-200'
                                        : 'bg-[#120E24]/60 hover:bg-indigo-950/40 border border-indigo-950 text-neutral-300'
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      disabled={isBusy}
                                      onChange={() => void handleToggleTask(ls.id, task.key)}
                                      className="mt-0.5 rounded border-indigo-800 text-indigo-600 focus:ring-indigo-500 accent-indigo-600 cursor-pointer"
                                    />
                                    <span
                                      className={`text-[11px] leading-tight flex-1 ${
                                        isChecked
                                          ? 'line-through text-emerald-400/80 font-medium'
                                          : ''
                                      }`}
                                    >
                                      {task.label}
                                    </span>
                                  </label>
                                )
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
export default CourseLabView
