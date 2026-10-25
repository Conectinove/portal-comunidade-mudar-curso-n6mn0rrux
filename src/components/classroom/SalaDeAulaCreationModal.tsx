import { useState, useEffect, useMemo } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import client from '@/lib/pocketbase/client'
import { toast } from 'sonner'
import {
  Sparkles,
  BookOpen,
  Layers,
  GraduationCap,
  Check,
  ChevronRight,
  ChevronLeft,
  FileText,
  HelpCircle,
  Share2,
  AlertCircle,
  Rocket,
} from 'lucide-react'
import type { CourseRecord, CourseModuleRecord } from '@/types/community'

export type CreationStep = 1 | 2 | 3 | 4 | 5

interface SalaDeAulaCreationModalProps {
  open: boolean
  onClose: () => void
  onSuccess: (type: 'trilha' | 'curso' | 'modulo' | 'aula', newId?: string) => void
  availableCourses?: CourseRecord[]
  availableModules?: CourseModuleRecord[]
  defaultCourseId?: string
  defaultModuleId?: string
}

interface StepDefinition {
  step: CreationStep
  number: string
  title: string
  shortLabel: string
  description: string
  icon: any
}

const STEPS: StepDefinition[] = [
  {
    step: 1,
    number: '1',
    title: 'Módulo',
    shortLabel: '1. Módulo',
    description: 'Defina o curso e a estrutura do módulo temático',
    icon: Layers,
  },
  {
    step: 2,
    number: '2',
    title: 'Aulas',
    shortLabel: '2. Aulas',
    description: 'Cadastre as aulas da grade com título, tipo e duração',
    icon: BookOpen,
  },
  {
    step: 3,
    number: '3',
    title: 'Conteúdo',
    shortLabel: '3. Conteúdo',
    description: 'Adicione vídeo, materiais e roteiro didático prático',
    icon: FileText,
  },
  {
    step: 4,
    number: '4',
    title: 'Avaliação',
    shortLabel: '4. Avaliação',
    description: 'Configure critérios de fixação, simulado e nota mínima',
    icon: HelpCircle,
  },
  {
    step: 5,
    number: '5',
    title: 'Publicação',
    shortLabel: '5. Publicação',
    description: 'Revise o resumo completo e publique para os alunos',
    icon: Share2,
  },
]

export function SalaDeAulaCreationModal({
  open,
  onClose,
  onSuccess,
  availableCourses = [],
  availableModules = [],
  defaultCourseId = '',
  defaultModuleId = '',
}: SalaDeAulaCreationModalProps) {
  const [currentStep, setCurrentStep] = useState<CreationStep>(1)
  const [loading, setLoading] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)

  // ==========================================
  // ESTADO GLOBAL DO WIZARD (PERSISTENTE ENTRE ETAPAS)
  // ==========================================

  // ETAPA 1: MÓDULO & CURSO
  const [courseId, setCourseId] = useState<string>(defaultCourseId || '')
  const [modTitle, setModTitle] = useState<string>('')
  const [modDesc, setModDesc] = useState<string>('')
  const [modOrder, setModOrder] = useState<number>(1)
  const [modIcon, setModIcon] = useState<string>('💻')
  const [modBadge, setModBadge] = useState<string>('Módulo 1')
  const [modUnlockAll, setModUnlockAll] = useState<boolean>(false)

  // ETAPA 2: AULAS
  const [lessonTitle, setLessonTitle] = useState<string>('')
  const [lessonType, setLessonType] = useState<'video' | 'texto' | 'pratica' | 'simulado'>('video')
  const [lessonDuration, setLessonDuration] = useState<string>('15')
  const [lessonOrder, setLessonOrder] = useState<number>(1)
  const [lessonTag, setLessonTag] = useState<string>('Básico')

  // ETAPA 3: CONTEÚDO
  const [lessonVideoUrl, setLessonVideoUrl] = useState<string>('')
  const [lessonContent, setLessonContent] = useState<string>('')
  const [lessonMaterials, setLessonMaterials] = useState<string>('')

  // ETAPA 4: AVALIAÇÃO
  const [assessmentEnabled, setAssessmentEnabled] = useState<boolean>(true)
  const [assessmentMinScore, setAssessmentMinScore] = useState<number>(70)
  const [assessmentQuestion, setAssessmentQuestion] = useState<string>('')
  const [assessmentAnswerA, setAssessmentAnswerA] = useState<string>('')
  const [assessmentAnswerB, setAssessmentAnswerB] = useState<string>('')
  const [assessmentCorrect, setAssessmentCorrect] = useState<'a' | 'b'>('a')

  // ETAPA 5: PUBLICAÇÃO
  const [publishImmediately, setPublishImmediately] = useState<boolean>(true)
  const [strictSequential, setStrictSequential] = useState<boolean>(true)

  // Atualizar seleção default quando o modal abrir ou props mudarem
  useEffect(() => {
    if (defaultCourseId) {
      setCourseId(defaultCourseId)
    } else if (availableCourses.length > 0 && !courseId) {
      setCourseId(availableCourses[0].id)
    }
  }, [defaultCourseId, availableCourses, courseId])

  useEffect(() => {
    if (defaultModuleId && availableModules.length > 0) {
      const found = availableModules.find((m) => m.id === defaultModuleId)
      if (found) {
        setModTitle(found.title || '')
        setModDesc(found.description || '')
        setModOrder(found.order || 1)
        setModIcon(found.icon || '💻')
        setModBadge(found.badge_label || `Módulo ${found.order || 1}`)
        setModUnlockAll(Boolean(found.unlock_all_lessons))
      }
    }
  }, [defaultModuleId, availableModules])

  // Identificar curso ativo e cor de identidade
  const activeCourse = useMemo(() => {
    return availableCourses.find((c) => c.id === courseId) || availableCourses[0] || null
  }, [availableCourses, courseId])

  const accentColor = activeCourse?.accent_color || '#8b5cf6'

  // ==========================================
  // VALIDAÇÕES POR ETAPA
  // ==========================================
  const validateStep = (step: CreationStep): { valid: boolean; message: string | null } => {
    switch (step) {
      case 1:
        if (!courseId && availableCourses.length === 0) {
          return { valid: false, message: 'Nenhum curso disponível no momento.' }
        }
        if (!courseId) {
          return { valid: false, message: 'Selecione um curso para vincular o módulo.' }
        }
        if (!modTitle.trim()) {
          return { valid: false, message: 'Dê um nome ao módulo para continuar.' }
        }
        return { valid: true, message: null }

      case 2:
        if (!lessonTitle.trim()) {
          return { valid: false, message: 'Dê um título para a aula para continuar.' }
        }
        if (!lessonDuration || Number(lessonDuration) <= 0) {
          return { valid: false, message: 'Informe uma duração válida em minutos (ex: 15).' }
        }
        return { valid: true, message: null }

      case 3:
        if (lessonType === 'video' && !lessonVideoUrl.trim() && !lessonContent.trim()) {
          return {
            valid: false,
            message: 'Insira a URL do vídeo ou o roteiro explicativo da aula.',
          }
        }
        if (!lessonContent.trim() && !lessonVideoUrl.trim()) {
          return {
            valid: false,
            message: 'Preencha o roteiro ou link do material para prosseguir.',
          }
        }
        return { valid: true, message: null }

      case 4:
        if (assessmentEnabled && !assessmentQuestion.trim()) {
          return {
            valid: false,
            message: 'Digite uma pergunta de fixação ou desative a avaliação nesta etapa.',
          }
        }
        return { valid: true, message: null }

      case 5:
        return { valid: true, message: null }

      default:
        return { valid: true, message: null }
    }
  }

  // Verifica se cada etapa foi satisfeita
  const isStepCompleted = (step: CreationStep): boolean => {
    return validateStep(step).valid
  }

  // Permissão de navegação para a etapa alvo
  const canGoToStep = (targetStep: CreationStep): boolean => {
    if (targetStep === currentStep) return true
    if (targetStep < currentStep) return true
    // Para ir para etapa futura, todas as intermediárias devem ser válidas
    for (let s = 1; s < targetStep; s++) {
      if (!validateStep(s as CreationStep).valid) {
        return false
      }
    }
    return true
  }

  const handleNextStep = () => {
    const currentValidation = validateStep(currentStep)
    if (!currentValidation.valid) {
      setValidationError(currentValidation.message)
      return
    }
    setValidationError(null)
    if (currentStep < 5) {
      setCurrentStep((prev) => (prev + 1) as CreationStep)
    }
  }

  const handlePrevStep = () => {
    setValidationError(null)
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as CreationStep)
    }
  }

  const handleDirectStepClick = (targetStep: CreationStep) => {
    if (!canGoToStep(targetStep)) {
      const firstInvalid = [1, 2, 3, 4].find((s) => !validateStep(s as CreationStep).valid)
      if (firstInvalid) {
        setValidationError(validateStep(firstInvalid as CreationStep).message)
      }
      return
    }
    setValidationError(null)
    setCurrentStep(targetStep)
  }

  // Submissão final: Criação no banco PocketBase
  const handleFinalSubmit = async () => {
    // Validar todas as etapas antes de enviar
    for (let s = 1; s <= 4; s++) {
      const val = validateStep(s as CreationStep)
      if (!val.valid) {
        setCurrentStep(s as CreationStep)
        setValidationError(val.message)
        return
      }
    }

    setLoading(true)
    setValidationError(null)

    try {
      const targetCourseId = courseId || availableCourses[0]?.id
      if (!targetCourseId) {
        throw new Error('Nenhum curso selecionado para vincular.')
      }

      // 1. Criar ou Vincular Módulo
      let createdModuleId = defaultModuleId || ''
      if (!createdModuleId) {
        const newMod = await client.collection('course_modules').create({
          course: targetCourseId,
          title: modTitle.trim(),
          description: modDesc.trim() || undefined,
          order: Number(modOrder) || 1,
          icon: modIcon.trim() || '💻',
          badge_label: modBadge.trim() || `Módulo ${modOrder}`,
          unlock_all_lessons: modUnlockAll,
          status: publishImmediately ? 'publicado' : 'rascunho',
        })
        createdModuleId = newMod.id
      }

      // 2. Preparar Questão do Quiz se houver
      let quizConfig: Record<string, any> | undefined = undefined
      if (assessmentEnabled && assessmentQuestion.trim()) {
        quizConfig = {
          enabled: true,
          min_score: assessmentMinScore || 70,
          questions: [
            {
              id: 'q-1',
              statement: assessmentQuestion.trim(),
              options: [
                { id: 'opt-a', text: assessmentAnswerA.trim() || 'Opção A (Correta)' },
                { id: 'opt-b', text: assessmentAnswerB.trim() || 'Opção B' },
              ],
              correct_option: assessmentCorrect === 'a' ? 'opt-a' : 'opt-b',
              explanation: 'Pergunta de fixação respondida.',
              points: 10,
            },
          ],
        }
      }

      // 3. Montar Tags
      const tagsList = ['Sala de Aula']
      if (lessonType === 'simulado') tagsList.push('Simulado', 'Avaliação')
      if (lessonType === 'pratica') tagsList.push('Prática', 'Laboratório')
      if (lessonTag.trim()) tagsList.push(lessonTag.trim())

      // 4. Criar a Aula na Coleção classroom_lessons
      const newLesson = await client.collection('classroom_lessons').create({
        title: lessonTitle.trim(),
        description: lessonContent ? lessonContent.slice(0, 160) : undefined,
        content: lessonContent.trim() || undefined,
        video_url: lessonVideoUrl.trim() || undefined,
        duration_minutes: Number(lessonDuration) || 15,
        course_id: targetCourseId,
        module_id: createdModuleId || null,
        posicao: Number(lessonOrder) || 1,
        track: activeCourse?.title || 'Informática',
        tags: tagsList,
        published: publishImmediately,
        quiz_config: quizConfig,
        admin_notes: lessonMaterials.trim() ? `Materiais: ${lessonMaterials.trim()}` : undefined,
      })

      // 5. Atualizar configuração sequencial do curso se solicitado
      if (strictSequential && targetCourseId) {
        try {
          await client.collection('courses').update(targetCourseId, {
            navigation_settings: {
              progression_mode: 'sequential',
              show_durations: true,
              show_progress_bar: true,
              show_next_module_button: true,
            },
          })
        } catch (patchErr) {
          console.warn('Nota sobre navigation_settings no curso:', patchErr)
        }
      }

      toast.success(`Módulo e Aula "${lessonTitle}" criados com sucesso na Sala de Aula! 🎓`)
      onSuccess('aula', newLesson.id)
      onClose()
    } catch (err: any) {
      console.error(err)
      toast.error('Erro ao salvar na Sala de Aula: ' + (err.message || 'Verifique as permissões.'))
    } finally {
      setLoading(false)
    }
  }

  // Progresso em porcentagem (20% a 100%)
  const progressPercent = Math.round((currentStep / 5) * 100)

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border-violet-200 dark:border-violet-900 shadow-2xl p-5 sm:p-7">
        <DialogHeader className="space-y-1 pb-2 border-b border-border/70">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2" style={{ color: accentColor }}>
              <Sparkles className="h-5 w-5" />
              <DialogTitle className="text-lg sm:text-xl font-black tracking-tight text-foreground">
                Criador Guiado da Sala de Aula
              </DialogTitle>
            </div>
            <span
              className="text-[11px] font-black px-2.5 py-0.5 rounded-full text-white shadow-2xs"
              style={{ backgroundColor: accentColor }}
            >
              Passo {currentStep} de 5
            </span>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            Siga a sequência lógica em 5 etapas para estruturar novos módulos, aulas e avaliações.
          </DialogDescription>
        </DialogHeader>

        {/* =========================================================
            BARRA DE PROGRESSO & STEPPER VISUAL NO TOPO DO MODAL
            ========================================================= */}
        <div className="pt-2 space-y-3">
          {/* Barra de Progresso Fina */}
          <div className="w-full bg-muted/60 h-1.5 rounded-full overflow-hidden">
            <div
              className="h-full transition-all duration-300 rounded-full"
              style={{
                width: `${progressPercent}%`,
                backgroundColor: accentColor,
              }}
            />
          </div>

          {/* Stepper Clicável com Números, Títulos e Status */}
          <div className="grid grid-cols-5 gap-1 sm:gap-2">
            {STEPS.map((s) => {
              const isCurrent = currentStep === s.step
              const isDone = s.step < currentStep && isStepCompleted(s.step)
              const canClick = canGoToStep(s.step)
              const StepIcon = s.icon

              return (
                <button
                  key={s.step}
                  type="button"
                  disabled={!canClick}
                  onClick={() => handleDirectStepClick(s.step)}
                  className={`group flex flex-col items-center justify-center p-2 rounded-xl transition-all text-center ${
                    isCurrent
                      ? 'bg-violet-500/10 dark:bg-violet-900/30 ring-1 shadow-2xs'
                      : canClick
                        ? 'hover:bg-muted/50 cursor-pointer'
                        : 'opacity-40 cursor-not-allowed'
                  }`}
                  style={{
                    borderColor: isCurrent ? accentColor : undefined,
                  }}
                  title={
                    canClick
                      ? `Ir para ${s.title}`
                      : `Conclua as etapas anteriores para destravar ${s.title}`
                  }
                >
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-black transition-all ${
                      isCurrent
                        ? 'text-white shadow-xs'
                        : isDone
                          ? 'bg-emerald-500 text-white shadow-2xs'
                          : 'bg-muted text-muted-foreground'
                    }`}
                    style={{
                      backgroundColor: isCurrent ? accentColor : undefined,
                    }}
                  >
                    {isDone ? (
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    ) : (
                      <span>{s.number}</span>
                    )}
                  </div>
                  <span
                    className={`text-[11px] font-bold mt-1.5 truncate max-w-full hidden xs:block ${
                      isCurrent ? 'text-foreground font-black' : 'text-muted-foreground'
                    }`}
                    style={{
                      color: isCurrent ? accentColor : undefined,
                    }}
                  >
                    {s.title}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* ALERTA DE VALIDAÇÃO INLINE SE HOUVER ERRO */}
        {validationError && (
          <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-200 animate-in fade-in">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>{validationError}</span>
          </div>
        )}

        {/* =========================================================
            CORPO DA ETAPA ATUAL (1 A 5)
            ========================================================= */}
        <div className="py-2 space-y-4 min-h-[300px]">
          {/* =========================================================
              ETAPA 1: MÓDULO & CURSO
              ========================================================= */}
          {currentStep === 1 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="space-y-1">
                <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                  <Layers className="h-4 w-4" style={{ color: accentColor }} />
                  <span>Etapa 1: Estruturação do Módulo</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Selecione o curso de vinculação e nomeie a fase de aprendizagem.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Curso de Vinculação *</Label>
                <select
                  value={courseId}
                  onChange={(e) => {
                    setCourseId(e.target.value)
                    setValidationError(null)
                  }}
                  className="w-full h-10 px-3 text-xs rounded-xl border border-input bg-background font-medium"
                >
                  <option value="">Selecione o Curso...</option>
                  {availableCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.slug})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="mod-title" className="text-xs font-bold">
                    Título do Módulo *
                  </Label>
                  <Input
                    id="mod-title"
                    placeholder="Ex: Introdução ao Windows 11 & Configurações"
                    value={modTitle}
                    onChange={(e) => {
                      setModTitle(e.target.value)
                      setValidationError(null)
                    }}
                    className="rounded-xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="mod-order" className="text-xs font-bold">
                    Ordem / Posição
                  </Label>
                  <Input
                    id="mod-order"
                    type="number"
                    min="1"
                    value={modOrder}
                    onChange={(e) => setModOrder(Number(e.target.value) || 1)}
                    className="rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="mod-badge" className="text-xs font-bold">
                    Etiqueta (Badge)
                  </Label>
                  <Input
                    id="mod-badge"
                    placeholder="Ex: Módulo 1"
                    value={modBadge}
                    onChange={(e) => setModBadge(e.target.value)}
                    className="rounded-xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="mod-icon" className="text-xs font-bold">
                    Ícone Emoji
                  </Label>
                  <Input
                    id="mod-icon"
                    placeholder="💻"
                    value={modIcon}
                    onChange={(e) => setModIcon(e.target.value)}
                    className="rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mod-desc" className="text-xs font-bold">
                  Objetivo Pedagógico do Módulo (opcional)
                </Label>
                <Textarea
                  id="mod-desc"
                  placeholder="Resuma o que o estudante será capaz de realizar após concluir este módulo."
                  value={modDesc}
                  onChange={(e) => setModDesc(e.target.value)}
                  rows={2}
                  className="rounded-xl resize-none"
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/40 border border-border">
                <div className="space-y-0.5">
                  <Label className="text-xs font-bold cursor-pointer">
                    Liberar todas as aulas sem trava de cadeado
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Desative para manter a sequência obrigatória aula por aula (recomendado).
                  </p>
                </div>
                <Switch
                  checked={modUnlockAll}
                  onCheckedChange={setModUnlockAll}
                  className="data-[state=checked]:bg-emerald-600"
                />
              </div>
            </div>
          )}

          {/* =========================================================
              ETAPA 2: AULAS
              ========================================================= */}
          {currentStep === 2 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="space-y-1">
                <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                  <BookOpen className="h-4 w-4" style={{ color: accentColor }} />
                  <span>Etapa 2: Cadastro da Aula</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Identifique a aula, o tipo de experiência e a duração esperada.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lesson-title" className="text-xs font-bold">
                  Título da Aula *
                </Label>
                <Input
                  id="lesson-title"
                  placeholder="Ex: Conhecendo o Menu Iniciar e Barra de Tarefas"
                  value={lessonTitle}
                  onChange={(e) => {
                    setLessonTitle(e.target.value)
                    setValidationError(null)
                  }}
                  className="rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Tipo da Aula</Label>
                  <select
                    value={lessonType}
                    onChange={(e) => setLessonType(e.target.value as any)}
                    className="w-full h-10 px-3 text-xs rounded-xl border border-input bg-background font-medium"
                  >
                    <option value="video">Vídeo Aula</option>
                    <option value="pratica">Prática Guiada</option>
                    <option value="simulado">Simulado / Prova</option>
                    <option value="texto">Leitura / Artigo</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lesson-duration" className="text-xs font-bold">
                    Duração (minutos) *
                  </Label>
                  <Input
                    id="lesson-duration"
                    type="number"
                    min="1"
                    value={lessonDuration}
                    onChange={(e) => {
                      setLessonDuration(e.target.value)
                      setValidationError(null)
                    }}
                    className="rounded-xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lesson-order" className="text-xs font-bold">
                    Ordem na Grade
                  </Label>
                  <Input
                    id="lesson-order"
                    type="number"
                    min="1"
                    value={lessonOrder}
                    onChange={(e) => setLessonOrder(Number(e.target.value) || 1)}
                    className="rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lesson-tag" className="text-xs font-bold">
                  Tag ou Nível de Dificuldade
                </Label>
                <Input
                  id="lesson-tag"
                  placeholder="Ex: Básico, Essencial, Avançado, Prática"
                  value={lessonTag}
                  onChange={(e) => setLessonTag(e.target.value)}
                  className="rounded-xl"
                />
              </div>
            </div>
          )}

          {/* =========================================================
              ETAPA 3: CONTEÚDO
              ========================================================= */}
          {currentStep === 3 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="space-y-1">
                <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                  <FileText className="h-4 w-4" style={{ color: accentColor }} />
                  <span>Etapa 3: Mídia e Conteúdo Prático</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Insira o link do vídeo, o roteiro didático e materiais de apoio para download.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lesson-video" className="text-xs font-bold">
                  URL do Vídeo (YouTube, Vimeo ou Skip Cloud)
                </Label>
                <Input
                  id="lesson-video"
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={lessonVideoUrl}
                  onChange={(e) => {
                    setLessonVideoUrl(e.target.value)
                    setValidationError(null)
                  }}
                  className="rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lesson-content" className="text-xs font-bold">
                  Roteiro Prático & Instruções Didáticas (Markdown) *
                </Label>
                <Textarea
                  id="lesson-content"
                  placeholder="Descreva o passo a passo da aula, exercícios práticos e orientações de tela..."
                  value={lessonContent}
                  onChange={(e) => {
                    setLessonContent(e.target.value)
                    setValidationError(null)
                  }}
                  rows={4}
                  className="rounded-xl resize-none font-mono text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lesson-materials" className="text-xs font-bold">
                  Links de Materiais de Apoio (PDFs, Planilhas, Apostilas)
                </Label>
                <Input
                  id="lesson-materials"
                  placeholder="Ex: https://drive.google.com/... ou apostila oficial"
                  value={lessonMaterials}
                  onChange={(e) => setLessonMaterials(e.target.value)}
                  className="rounded-xl"
                />
              </div>
            </div>
          )}

          {/* =========================================================
              ETAPA 4: AVALIAÇÃO
              ========================================================= */}
          {currentStep === 4 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="space-y-1">
                <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                  <HelpCircle className="h-4 w-4" style={{ color: accentColor }} />
                  <span>Etapa 4: Critérios de Avaliação & Fixação</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Adicione perguntas rápidas de fixação para validar a retenção de aprendizado.
                </p>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-muted/40 border border-border">
                <div className="space-y-0.5">
                  <Label className="text-xs font-bold cursor-pointer">
                    Habilitar Avaliação de Fixação Nesta Aula
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Exige resposta correta do aluno antes de liberar a conclusão e o XP.
                  </p>
                </div>
                <Switch
                  checked={assessmentEnabled}
                  onCheckedChange={setAssessmentEnabled}
                  className="data-[state=checked]:bg-emerald-600"
                />
              </div>

              {assessmentEnabled && (
                <div className="space-y-3.5 p-4 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/50">
                  <div className="space-y-1.5">
                    <Label htmlFor="quiz-score" className="text-xs font-bold">
                      Aproveitamento Mínimo para Aprovação (%)
                    </Label>
                    <Input
                      id="quiz-score"
                      type="number"
                      min="50"
                      max="100"
                      value={assessmentMinScore}
                      onChange={(e) => setAssessmentMinScore(Number(e.target.value) || 70)}
                      className="rounded-xl max-w-[140px]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="quiz-question" className="text-xs font-bold">
                      Pergunta de Fixação *
                    </Label>
                    <Input
                      id="quiz-question"
                      placeholder="Ex: Qual o atalho padrão do Windows para abrir o menu Iniciar?"
                      value={assessmentQuestion}
                      onChange={(e) => {
                        setAssessmentQuestion(e.target.value)
                        setValidationError(null)
                      }}
                      className="rounded-xl"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="quiz-a" className="text-xs font-bold">
                        Opção A
                      </Label>
                      <Input
                        id="quiz-a"
                        placeholder="Ex: Pressionar a tecla Windows"
                        value={assessmentAnswerA}
                        onChange={(e) => setAssessmentAnswerA(e.target.value)}
                        className="rounded-xl"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="quiz-b" className="text-xs font-bold">
                        Opção B
                      </Label>
                      <Input
                        id="quiz-b"
                        placeholder="Ex: Ctrl + Alt + Del"
                        value={assessmentAnswerB}
                        onChange={(e) => setAssessmentAnswerB(e.target.value)}
                        className="rounded-xl"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <Label className="text-xs font-bold">Qual é a resposta correta?</Label>
                    <div className="flex items-center gap-4 text-xs font-bold">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="correct-opt"
                          checked={assessmentCorrect === 'a'}
                          onChange={() => setAssessmentCorrect('a')}
                          className="accent-violet-600"
                        />
                        <span>Opção A é a Correta</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="correct-opt"
                          checked={assessmentCorrect === 'b'}
                          onChange={() => setAssessmentCorrect('b')}
                          className="accent-violet-600"
                        />
                        <span>Opção B é a Correta</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =========================================================
              ETAPA 5: PUBLICAÇÃO & RESUMO FINAL RECAPITULANDO TUDO
              ========================================================= */}
          {currentStep === 5 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="space-y-1">
                <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                  <Rocket className="h-4 w-4" style={{ color: accentColor }} />
                  <span>Etapa 5: Resumo e Publicação</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Revise o resumo completo do fluxo antes de confirmar a criação oficial.
                </p>
              </div>

              {/* CARD DE RESUMO CONSOLIDADO */}
              <div className="p-4 rounded-2xl bg-card border border-border shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-border/60">
                  <span className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <GraduationCap className="h-3.5 w-3.5" style={{ color: accentColor }} />
                    {activeCourse?.title || 'Curso Selecionado'}
                  </span>
                  <span className="text-[11px] font-mono font-bold text-muted-foreground">
                    {activeCourse?.slug || 'curso'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-muted/30 space-y-1">
                    <strong className="text-[10px] uppercase font-black text-muted-foreground block">
                      Módulo (Etapa 1)
                    </strong>
                    <p className="font-bold text-foreground">
                      {modIcon} {modTitle || 'Sem título'}
                    </p>
                    <span className="text-[11px] text-muted-foreground block">
                      Badge: {modBadge} · Ordem: #{modOrder}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-muted/30 space-y-1">
                    <strong className="text-[10px] uppercase font-black text-muted-foreground block">
                      Aula & Tipo (Etapa 2)
                    </strong>
                    <p className="font-bold text-foreground">{lessonTitle || 'Sem título'}</p>
                    <span className="text-[11px] text-muted-foreground block">
                      {lessonType.toUpperCase()} · {lessonDuration} min · Tag: {lessonTag}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-muted/30 space-y-1">
                    <strong className="text-[10px] uppercase font-black text-muted-foreground block">
                      Conteúdo & Vídeo (Etapa 3)
                    </strong>
                    <p className="text-[11px] text-foreground truncate">
                      {lessonVideoUrl ? `Vídeo: ${lessonVideoUrl}` : 'Sem vídeo cadastrado'}
                    </p>
                    <p className="text-[11px] text-muted-foreground line-clamp-2">
                      Roteiro: {lessonContent || 'Sem instruções'}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-muted/30 space-y-1">
                    <strong className="text-[10px] uppercase font-black text-muted-foreground block">
                      Avaliação & Fixação (Etapa 4)
                    </strong>
                    <p className="font-bold text-foreground">
                      {assessmentEnabled ? 'Ativa (Fixação obrigatória)' : 'Desativada'}
                    </p>
                    {assessmentEnabled && (
                      <span className="text-[11px] text-muted-foreground block">
                        Nota mínima: {assessmentMinScore}% · Pergunta configurada
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* OPÇÕES DE PUBLICAÇÃO */}
              <div className="space-y-2">
                <div className="flex items-center justify-between p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold cursor-pointer text-emerald-900 dark:text-emerald-200">
                      Publicar Imediatamente na Sala de Aula
                    </Label>
                    <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80">
                      Disponibiliza as aulas para alunos matriculados na sequência didática.
                    </p>
                  </div>
                  <Switch
                    checked={publishImmediately}
                    onCheckedChange={setPublishImmediately}
                    className="data-[state=checked]:bg-emerald-600"
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/40 border border-border">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold cursor-pointer">
                      Garantir Sequência Estrita com Cadeados
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Alunos devem assistir e concluir cada aula antes de liberar a próxima.
                    </p>
                  </div>
                  <Switch
                    checked={strictSequential}
                    onCheckedChange={setStrictSequential}
                    className="data-[state=checked]:bg-violet-600"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* =========================================================
            RODAPÉ COM BOTÕES DE NAVEGAÇÃO E SUBMISSÃO FINAL
            ========================================================= */}
        <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={currentStep === 1 ? onClose : handlePrevStep}
            disabled={loading}
            className="rounded-xl text-xs font-bold gap-1"
          >
            {currentStep > 1 && <ChevronLeft className="h-3.5 w-3.5" />}
            <span>{currentStep === 1 ? 'Cancelar' : 'Voltar'}</span>
          </Button>

          <div className="flex items-center gap-2">
            {currentStep < 5 ? (
              <Button
                type="button"
                onClick={handleNextStep}
                disabled={loading}
                className="rounded-xl text-white font-bold text-xs gap-1.5 shadow-sm"
                style={{ backgroundColor: accentColor }}
              >
                <span>Avançar para {STEPS[currentStep].title}</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleFinalSubmit}
                disabled={loading}
                className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs gap-1.5 shadow-md px-5"
              >
                <Check className="h-4 w-4" />
                <span>{loading ? 'Publicando...' : 'Confirmar e Publicar Aula'}</span>
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
