import React, { useState } from 'react'
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Play,
  Pause,
  RotateCcw,
  X,
  Layers,
  Check,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ClassroomLessonRecord, LessonLabConfig } from '@/types/community'
import {
  generateTurboLab,
  saveClassroomLabHistory,
  updateClassroomLessonFull,
} from '@/services/community'
import { toast } from 'sonner'

export interface LabBatchModalProps {
  open: boolean
  onClose: () => void
  currentLesson: ClassroomLessonRecord
  allLessons: ClassroomLessonRecord[]
  onLessonUpdated?: (updatedLesson: ClassroomLessonRecord) => void
}

interface BatchItemProgress {
  lessonId: string
  lessonTitle: string
  status: 'pending' | 'running' | 'done' | 'fallback' | 'failed'
  message?: string
}

export const LabBatchModal: React.FC<LabBatchModalProps> = ({
  open,
  onClose,
  currentLesson,
  allLessons,
  onLessonUpdated,
}) => {
  // Aulas selecionadas para o lote (por padrão, da mesma trilha ou mesmo curso)
  const initialSelection = React.useMemo(() => {
    return allLessons.filter(
      (l) =>
        (currentLesson.course_id && l.course_id === currentLesson.course_id) ||
        l.track === currentLesson.track,
    )
  }, [allLessons, currentLesson])

  const [selectedLessonIds, setSelectedLessonIds] = useState<string[]>(() =>
    initialSelection.map((l) => l.id),
  )
  const [isRunning, setIsRunning] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [batchProgress, setBatchProgress] = useState<Record<string, BatchItemProgress>>({})
  const [extraPrompt, setExtraPrompt] = useState('')
  const [useLocalFallbackOnFail, setUseLocalFallbackOnFail] = useState(true)

  // Referência para controlar pausa sem perder loop
  const isPausedRef = React.useRef(false)
  const isRunningRef = React.useRef(false)
  isPausedRef.current = isPaused
  isRunningRef.current = isRunning

  if (!open) return null

  const handleToggleSelectAll = () => {
    if (selectedLessonIds.length === initialSelection.length) {
      setSelectedLessonIds([])
    } else {
      setSelectedLessonIds(initialSelection.map((l) => l.id))
    }
  }

  const handleToggleLesson = (id: string) => {
    setSelectedLessonIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  const handleStartBatch = async () => {
    if (selectedLessonIds.length === 0) {
      toast.error('Selecione ao menos uma aula para gerar em lote.')
      return
    }

    setIsRunning(true)
    setIsPaused(false)
    setCurrentIndex(0)

    // Inicializar mapa de progresso
    const initialMap: Record<string, BatchItemProgress> = {}
    selectedLessonIds.forEach((id) => {
      const lessonObj = allLessons.find((l) => l.id === id)
      initialMap[id] = {
        lessonId: id,
        lessonTitle: lessonObj?.title || 'Aula',
        status: 'pending',
      }
    })
    setBatchProgress(initialMap)

    let successCount = 0
    let fallbackCount = 0
    let failCount = 0

    for (let i = 0; i < selectedLessonIds.length; i++) {
      // Checar se o usuário parou ou pausou
      while (isPausedRef.current) {
        await new Promise((r) => setTimeout(r, 400))
      }
      if (!isRunningRef.current) {
        break
      }

      setCurrentIndex(i)
      const lessonId = selectedLessonIds[i]
      const targetLesson = allLessons.find((l) => l.id === lessonId)
      if (!targetLesson) continue

      setBatchProgress((prev) => ({
        ...prev,
        [lessonId]: {
          ...prev[lessonId],
          status: 'running',
          message: 'Processando com Agente Turbo...',
        },
      }))

      try {
        const res = await generateTurboLab({
          lesson_title: targetLesson.title,
          track: targetLesson.track,
          custom_prompt: extraPrompt.trim() || undefined,
        })

        if (res && res.lab) {
          const generatedLab: LessonLabConfig = {
            enabled: true,
            title: res.lab.title || `Laboratório: ${targetLesson.title}`,
            description: res.lab.description || '',
            instructions: res.lab.instructions || '',
            estimated_minutes: res.lab.estimated_minutes || 25,
            tasks: Array.isArray(res.lab.tasks) ? res.lab.tasks : [],
            starter_code_or_data: res.lab.starter_code_or_data || '',
            solution_notes: res.lab.solution_notes || '',
            technical_skills: res.lab.technical_skills,
            commercial_application: res.lab.commercial_application,
            portfolio_asset: res.lab.portfolio_asset,
            scripts_templates: res.lab.scripts_templates,
            weekly_pace: res.lab.weekly_pace,
            bonus_content: res.lab.bonus_content,
            advanced_content: res.lab.advanced_content,
          }

          // Grava na aula em classroom_lessons
          const updated = await updateClassroomLessonFull(targetLesson.id, {
            lab_config: generatedLab,
          })

          // Snapshot no histórico
          await saveClassroomLabHistory({
            lesson: targetLesson.id,
            type: 'geracao_lote',
            prompt: extraPrompt || undefined,
            summary: `Geração em lote: ${generatedLab.tasks?.length || 0} tarefas práticas (${res.fallback ? 'Fallback Conectinove' : 'IA Remota'})`,
            lab_config_snapshot: generatedLab,
          })

          if (onLessonUpdated) {
            onLessonUpdated(updated)
          }

          const wasFallback = Boolean(res.fallback)
          if (wasFallback) {
            fallbackCount++
          } else {
            successCount++
          }

          setBatchProgress((prev) => ({
            ...prev,
            [lessonId]: {
              ...prev[lessonId],
              status: wasFallback ? 'fallback' : 'done',
              message: wasFallback ? 'Concluído com contingência' : 'Concluído com sucesso',
            },
          }))

          toast.success(`Lab gerado: ${targetLesson.title}`)
        } else {
          throw new Error('Retorno vazio da IA')
        }
      } catch (err: any) {
        console.error(`Erro ao gerar lab da aula ${targetLesson.title}:`, err)
        failCount++
        setBatchProgress((prev) => ({
          ...prev,
          [lessonId]: {
            ...prev[lessonId],
            status: 'failed',
            message: err.message || 'Falha ao processar aula',
          },
        }))
        toast.error(`Falha ao gerar lab: ${targetLesson.title}`)
      }

      // Pequena pausa entre requisições
      await new Promise((r) => setTimeout(r, 300))
    }

    setIsRunning(false)
    setIsPaused(false)
    setCurrentIndex(selectedLessonIds.length)

    toast.success(
      `Geração em lote finalizada! Sucessos: ${successCount}, Contingências: ${fallbackCount}, Falhas: ${failCount}`,
    )
  }

  const handlePauseResume = () => {
    setIsPaused((prev) => !prev)
  }

  const handleStop = () => {
    isRunningRef.current = false
    setIsRunning(false)
    setIsPaused(false)
  }

  const totalSelected = selectedLessonIds.length
  const progressPercent = totalSelected > 0 ? Math.round((currentIndex / totalSelected) * 100) : 0

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-violet-200 max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden text-neutral-800">
        {/* Cabeçalho */}
        <div className="p-5 border-b border-neutral-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-violet-600 text-white flex items-center justify-center font-bold text-sm shadow-sm">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-neutral-900">Gerar Laboratórios em Lote</h3>
                <Badge className="bg-violet-600 text-white text-[10px] font-bold">
                  Método Conectinove
                </Badge>
              </div>
              <p className="text-[11px] text-neutral-500">
                Gere laboratórios práticos completos para várias aulas do curso sequencialmente.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isRunning}
            className="text-neutral-400 hover:text-neutral-700 p-1.5 rounded-lg hover:bg-neutral-100 transition disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corpo */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {/* Instruções adicionais opcionais */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-neutral-700">
              Instruções e Foco Adicional para o Lote (opcional)
            </label>
            <input
              type="text"
              value={extraPrompt}
              onChange={(e) => setExtraPrompt(e.target.value)}
              disabled={isRunning}
              placeholder="Ex: Focar em estudos de caso para pequenas empresas, ritmo semanal de 2h..."
              className="w-full text-xs h-9 px-3 rounded-lg border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-neutral-50/50 disabled:opacity-60"
            />
          </div>

          {/* Toggle de política de fallback */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-violet-50/60 border border-violet-100 text-xs">
            <div className="space-y-0.5">
              <span className="font-bold text-violet-900">
                Política de Resiliência (Fallback Local Automático)
              </span>
              <p className="text-[11px] text-violet-700">
                Garante 100% das aulas preenchidas mesmo se o provedor remoto de IA oscilar.
              </p>
            </div>
            <input
              type="checkbox"
              checked={useLocalFallbackOnFail}
              onChange={(e) => setUseLocalFallbackOnFail(e.target.checked)}
              disabled={isRunning}
              className="h-4 w-4 rounded border-violet-300 text-violet-600 focus:ring-violet-500 cursor-pointer"
            />
          </div>

          {/* Barra de Progresso quando ativo */}
          {isRunning && (
            <div className="p-4 rounded-xl bg-neutral-900 text-white space-y-2 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-violet-300">
                  {isPaused
                    ? '⏸ Em pausa...'
                    : `Gerando aula ${currentIndex + 1} de ${totalSelected}`}
                </span>
                <span className="text-white font-mono">{progressPercent}%</span>
              </div>
              <Progress value={progressPercent} className="h-2 bg-neutral-800" />
            </div>
          )}

          {/* Seleção de Aulas */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-neutral-800">
                Selecione as Aulas ({selectedLessonIds.length} de {initialSelection.length})
              </span>
              <button
                type="button"
                onClick={handleToggleSelectAll}
                disabled={isRunning}
                className="text-xs text-violet-600 hover:text-violet-700 font-semibold disabled:opacity-40"
              >
                {selectedLessonIds.length === initialSelection.length
                  ? 'Desmarcar Todas'
                  : 'Selecionar Todas'}
              </button>
            </div>

            <div className="border border-neutral-200 rounded-xl divide-y divide-neutral-100 max-h-52 overflow-y-auto bg-white">
              {initialSelection.map((l, idx) => {
                const isSelected = selectedLessonIds.includes(l.id)
                const statusInfo = batchProgress[l.id]
                return (
                  <div
                    key={l.id}
                    onClick={() => !isRunning && handleToggleLesson(l.id)}
                    className={`p-2.5 flex items-center justify-between text-xs transition cursor-pointer ${
                      isSelected ? 'bg-violet-50/40' : 'hover:bg-neutral-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}}
                        disabled={isRunning}
                        className="h-4 w-4 rounded border-neutral-300 text-violet-600 focus:ring-violet-500 cursor-pointer"
                      />
                      <span className="w-5 h-5 rounded bg-neutral-100 text-neutral-600 flex items-center justify-center font-mono text-[10px] shrink-0 font-bold">
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-neutral-800 truncate">{l.title}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {statusInfo ? (
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-bold ${
                            statusInfo.status === 'done'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : statusInfo.status === 'fallback'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : statusInfo.status === 'failed'
                                  ? 'bg-red-50 text-red-700 border-red-200'
                                  : statusInfo.status === 'running'
                                    ? 'bg-violet-100 text-violet-700 border-violet-200 animate-pulse'
                                    : 'bg-neutral-50 text-neutral-600'
                          }`}
                        >
                          {statusInfo.status === 'done' && '✓ IA Concluída'}
                          {statusInfo.status === 'fallback' && '⚠ Fallback'}
                          {statusInfo.status === 'failed' && '✕ Falhou'}
                          {statusInfo.status === 'running' && '⚙ Gerando...'}
                          {statusInfo.status === 'pending' && 'Pendente'}
                        </Badge>
                      ) : (
                        <span className="text-[11px] text-neutral-400">
                          {l.lab_config?.enabled ? 'Lab ativo' : 'Sem lab'}
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Rodapé com Ações */}
        <div className="p-4 border-t border-neutral-100 bg-neutral-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isRunning && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handlePauseResume}
                  className="text-xs h-8 font-semibold border-violet-200"
                >
                  {isPaused ? (
                    <>
                      <Play className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                      Retomar
                    </>
                  ) : (
                    <>
                      <Pause className="w-3.5 h-3.5 mr-1 text-amber-600" />
                      Pausar
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleStop}
                  className="text-xs h-8 text-red-600 hover:text-red-700 hover:bg-red-50 font-semibold"
                >
                  Interromper
                </Button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isRunning}
              className="text-xs border-neutral-300"
            >
              Fechar
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleStartBatch}
              disabled={isRunning || selectedLessonIds.length === 0}
              className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold h-9 px-4 rounded-xl shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
              {isRunning
                ? `Gerando (${currentIndex}/${totalSelected})...`
                : `Iniciar Geração em Lote (${totalSelected})`}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
