// src/components/typing/TypingLabAiStudioModal.tsx
// Studio de IA Avançada para o Typing Lab (/typing-lab)
// Restrito a admin_master (geração de exercícios por tipo, diagnóstico detalhado por tecla e hesitação, plano em fases, sugestões de conteúdo e feedback)

import React, { useState } from 'react'
import {
  Sparkles,
  Bot,
  Wand2,
  ThumbsUp,
  ThumbsDown,
  Check,
  Copy,
  Play,
  RotateCcw,
  BookOpen,
  Target,
  Zap,
  Activity,
  Lightbulb,
  Keyboard,
  FileText,
  Binary,
  Code2,
  Hash,
  Compass,
  ArrowRight,
  TrendingUp,
  Clock,
  Send,
  Users,
  AlertTriangle,
  Save,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import {
  generateTypingExercise,
  analyzeTypingPerformance,
  getTypingContentSuggestions,
  sendAiFeedback,
  type ExerciseCategory,
  type ExerciseDifficulty,
  type GeneratedExercise,
  type PerformanceDiagnosis,
  type ContentSuggestions,
  type KeyDiagnosticItem,
  type HesitationPatternItem,
  type TrainingPlanPhase,
} from '@/services/typingAiService'
import { saveTypingText } from '@/services/typingTextsService'

export interface TypingLabAiStudioModalProps {
  open: boolean
  onClose: () => void
  onApplyExerciseToPractice: (exercise: {
    title: string
    content: string
    category?: string
  }) => void
  lastSessionData?: {
    wpm: number
    accuracy: number
    errors: number
    durationSeconds: number
    lessonTitle?: string
    topMistakes?: Array<{ key: string; count: number }>
    keyDiagnostics?: KeyDiagnosticItem[]
    hesitationPatterns?: HesitationPatternItem[]
    sessionHistory?: unknown[]
  } | null
}

const CATEGORY_TABS: Array<{
  id: ExerciseCategory
  label: string
  icon: React.ReactNode
  desc: string
}> = [
  {
    id: 'texto',
    label: 'Texto Corrido',
    icon: <FileText className="w-3.5 h-3.5" />,
    desc: 'Artigos, redação e fluência geral',
  },
  {
    id: 'ditado',
    label: 'Ditado',
    icon: <VolumeIcon className="w-3.5 h-3.5" />,
    desc: 'Atendimento, atas e fluxo de fala',
  },
  {
    id: 'transcricao',
    label: 'Transcrição Numérica',
    icon: <Binary className="w-3.5 h-3.5" />,
    desc: 'Contratos, datas, notas e documentos',
  },
  {
    id: 'codigo',
    label: 'Código & Snippets',
    icon: <Code2 className="w-3.5 h-3.5" />,
    desc: 'JavaScript, operadores e lógica',
  },
  {
    id: 'pontuacao',
    label: 'Pontuação & Símbolos',
    icon: <Hash className="w-3.5 h-3.5" />,
    desc: 'Acentuação ABNT2, aspas e sinais',
  },
]

function VolumeIcon(props: { className?: string }) {
  return (
    <svg
      className={props.className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  )
}

const TOPIC_PRESETS = [
  {
    label: 'Concursos Públicos',
    value: 'Concursos Públicos — Direito Constitucional e Administrativo',
    category: 'texto' as const,
  },
  {
    label: 'Redação & Conectivos',
    value: 'Redação Formal, Conectivos Argumentativos e Coesão',
    category: 'texto' as const,
  },
  {
    label: 'Transcrição Fiscal',
    value: 'Contratos, CNPJ, Protocolos e Valores Monetários',
    category: 'transcricao' as const,
  },
  {
    label: 'Código Web Dev',
    value: 'JavaScript moderno, funções, condicionais e objetos',
    category: 'codigo' as const,
  },
  {
    label: 'Atendimento ao Cliente',
    value: 'Ditado de scripts de SAC, suporte e ouvidoria',
    category: 'ditado' as const,
  },
  {
    label: 'Teclado ABNT2 Pontuação',
    value: 'Travessão, ponto e vírgula, aspas e porcentagem',
    category: 'pontuacao' as const,
  },
]

export function TypingLabAiStudioModal({
  open,
  onClose,
  onApplyExerciseToPractice,
  lastSessionData,
}: TypingLabAiStudioModalProps) {
  const [activeStudioTab, setActiveStudioTab] = useState<'gerador' | 'diagnostico' | 'conteudo'>(
    'gerador',
  )

  // Estado Gerador
  const [category, setCategory] = useState<ExerciseCategory>('texto')
  const [difficulty, setDifficulty] = useState<ExerciseDifficulty>('intermediario')
  const [theme, setTheme] = useState('Concursos Públicos — Direito Constitucional e Administrativo')
  const [customPrompt, setCustomPrompt] = useState('')
  const [targetKeysInput, setTargetKeysInput] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)

  // Resultado do Gerador com preview editável
  const [generatedExercise, setGeneratedExercise] = useState<GeneratedExercise | null>(null)
  const [editableTitle, setEditableTitle] = useState('')
  const [editableContent, setEditableContent] = useState('')
  const [isSavingText, setIsSavingText] = useState(false)
  const [savedTextId, setSavedTextId] = useState<string | null>(null)
  const [exerciseFeedbackSent, setExerciseFeedbackSent] = useState<'useful' | 'not_useful' | null>(
    null,
  )

  // Estado Diagnóstico
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [diagnosisResult, setDiagnosisResult] = useState<PerformanceDiagnosis | null>(null)
  const [diagnosisFeedbackSent, setDiagnosisFeedbackSent] = useState<
    'useful' | 'not_useful' | null
  >(null)

  // Estado Conteúdo Avançado
  const [isLoadingContent, setIsLoadingContent] = useState(false)
  const [contentSuggestions, setContentSuggestions] = useState<ContentSuggestions | null>(null)
  const [contentFeedbackSent, setContentFeedbackSent] = useState<'useful' | 'not_useful' | null>(
    null,
  )

  // Handlers do Gerador
  const handleGenerate = async () => {
    setIsGenerating(true)
    setExerciseFeedbackSent(null)
    const splittedKeys = targetKeysInput
      .split(/[,;\s]+/)
      .map((k) => k.trim())
      .filter(Boolean)

    try {
      const result = await generateTypingExercise({
        category,
        difficulty,
        theme,
        customPrompt,
        targetKeys: splittedKeys,
      })
      setGeneratedExercise(result)
      setEditableTitle(result.title)
      setEditableContent(result.text)
      setSavedTextId(null)
      toast.success('Exercício gerado pela IA com sucesso!')
    } catch {
      toast.error('Erro ao gerar exercício com IA.')
    } finally {
      setIsGenerating(false)
    }
  }

  // Handlers do Diagnóstico Aprofundado
  const handleAnalyze = async () => {
    setIsAnalyzing(true)
    setDiagnosisFeedbackSent(null)
    try {
      const stats = {
        wpm: lastSessionData?.wpm || 38,
        wpm_peak: Math.round((lastSessionData?.wpm || 38) * 1.15),
        accuracy: lastSessionData?.accuracy || 94,
        errors: lastSessionData?.errors || 2,
        duration_seconds: lastSessionData?.durationSeconds || 60,
      }

      // Constrói itens de diagnóstico por tecla a partir dos dados reais da sessão ou fallback
      const keyDiags: KeyDiagnosticItem[] =
        lastSessionData?.keyDiagnostics ||
        (lastSessionData?.topMistakes && lastSessionData.topMistakes.length > 0
          ? lastSessionData.topMistakes.map((m) => ({
              key: m.key,
              errorCount: m.count,
              totalAttempts: Math.max(m.count * 3, 10),
              errorRatePercent: Math.min(
                100,
                Math.round((m.count / Math.max(m.count * 2, 8)) * 100),
              ),
              speedVsAvgPercent: -22,
              verdict: `A tecla "${m.key}" gerou ${m.count} desvios na sessão recente.`,
            }))
          : [
              {
                key: 'c',
                errorCount: 4,
                totalAttempts: 18,
                errorRatePercent: 22,
                speedVsAvgPercent: -28,
                verdict: 'Desvio ao descer o dedo médio da linha guia.',
              },
              {
                key: 'p',
                errorCount: 3,
                totalAttempts: 12,
                errorRatePercent: 25,
                speedVsAvgPercent: -34,
                verdict: 'Extensão lenta do dedo mínimo direito ao canto superior.',
              },
            ])

      const hesitations: HesitationPatternItem[] = lastSessionData?.hesitationPatterns || [
        {
          triggerSequence: 'qu / pr',
          pauseDurationMs: 420,
          description: 'Hesitação na combinação de duas teclas da mão esquerda',
        },
        {
          triggerSequence: '19 / 20',
          pauseDurationMs: 510,
          description: 'Desaceleração acentuada na transição para a fileira numérica superior',
        },
      ]

      const result = await analyzeTypingPerformance(
        stats,
        keyDiags,
        hesitations,
        lastSessionData?.sessionHistory || [],
      )
      setDiagnosisResult(result)
      toast.success('Diagnóstico pedagógico aprofundado concluído!')
    } catch {
      toast.error('Erro ao processar diagnóstico.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  // Handlers das Sugestões de Conteúdo
  const handleLoadContentSuggestions = async () => {
    setIsLoadingContent(true)
    setContentFeedbackSent(null)
    try {
      const res = await getTypingContentSuggestions({
        aggregateStats: {
          avg_wpm: lastSessionData?.wpm || 35,
          avg_accuracy: lastSessionData?.accuracy || 92,
        },
        commonWeakKeys: diagnosisResult?.problematic_keys_analysis?.map((p) => p.key) || [
          'c',
          'p',
          'b',
          'q',
        ],
      })
      setContentSuggestions(res)
      toast.success('Sugestões de conteúdo pedagógico geradas!')
    } catch {
      toast.error('Erro ao gerar sugestões de conteúdo.')
    } finally {
      setIsLoadingContent(false)
    }
  }

  // Salva o exercício gerado na Gestão de Textos (coleção typing_texts)
  const handleSaveToTextLibrary = async () => {
    if (!editableContent.trim() || !editableTitle.trim()) {
      toast.error('Preencha o título e o conteúdo antes de salvar na Gestão de Textos.')
      return
    }
    setIsSavingText(true)
    try {
      const saved = await saveTypingText({
        title: editableTitle.trim(),
        content: editableContent.trim(),
        difficulty,
        topic: theme.trim() || `Exercício IA — ${generatedExercise?.category || 'texto'}`,
        language: 'pt-BR',
        active: true,
        order: 1,
      })
      setSavedTextId(saved?.id || 'salvo')
      toast.success('Exercício salvo na Gestão de Textos!', {
        description: 'Ele já está disponível na aba de textos do Typing Lab.',
      })
    } catch (err: any) {
      console.error('[TypingLabAiStudio] Erro ao salvar na Gestão de Textos:', err)
      toast.error(err?.message || 'Falha ao salvar o exercício na Gestão de Textos.')
    } finally {
      setIsSavingText(false)
    }
  }

  const handleApplyToPractice = (
    textToApply: string,
    titleToApply: string,
    exerciseCategory?: string,
  ) => {
    if (!textToApply.trim()) {
      toast.error('Conteúdo do exercício não pode estar vazio.')
      return
    }
    onApplyExerciseToPractice({
      title: titleToApply.trim() || 'Exercício IA',
      content: textToApply.trim(),
      category: exerciseCategory || 'Exercício com IA',
    })
    toast.success('Exercício aplicado ao Lab de Digitação!', {
      description: 'O texto foi carregado para você e seus alunos praticarem agora.',
    })
    onClose()
  }

  const handleApplyPhase = (phase: TrainingPlanPhase) => {
    onApplyExerciseToPractice({
      title: phase.phase,
      content:
        phase.exercise_prompt ||
        `Treino prático focado nas teclas ${phase.target_keys.join(' ')} com cadência contínua.`,
      category: 'Plano de Treino IA',
    })
    toast.success(`Fase carregada: ${phase.phase}`)
    onClose()
  }

  const handleFeedback = async (
    type: 'exercise' | 'diagnosis' | 'content',
    rating: 'positive' | 'negative',
  ) => {
    if (type === 'exercise')
      setExerciseFeedbackSent(rating === 'positive' ? 'useful' : 'not_useful')
    if (type === 'diagnosis')
      setDiagnosisFeedbackSent(rating === 'positive' ? 'useful' : 'not_useful')
    if (type === 'content') setContentFeedbackSent(rating === 'positive' ? 'useful' : 'not_useful')

    await sendAiFeedback({
      suggestionType: type,
      rating,
      context: {
        theme,
        category,
        wpm: lastSessionData?.wpm,
      },
    })
    toast.success(
      rating === 'positive'
        ? 'Obrigado pelo feedback positivo!'
        : 'Feedback registrado para refinar o modelo de IA.',
    )
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto p-0 bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-2xl">
        {/* Header do Studio com Gradiente */}
        <div className="bg-gradient-to-r from-violet-600 via-indigo-600 to-pink-500 p-6 text-white rounded-t-2xl relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/15 backdrop-blur-xs rounded-xl border border-white/20">
                <Sparkles className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <DialogTitle className="text-xl font-black tracking-tight text-white">
                    Studio de IA Master · Typing Lab
                  </DialogTitle>
                  <Badge className="bg-amber-400 text-neutral-950 font-black text-[10px] uppercase tracking-wide">
                    Admin Master
                  </Badge>
                </div>
                <DialogDescription className="text-violet-100 text-xs mt-0.5">
                  Gerador multimodal de exercícios, diagnósticos profundos por tecla, hesitações e
                  sugestões de conteúdo para a comunidade.
                </DialogDescription>
              </div>
            </div>
          </div>

          {/* Abas Principais */}
          <div className="flex items-center gap-2 mt-6 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveStudioTab('gerador')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeStudioTab === 'gerador'
                  ? 'bg-white text-violet-900 shadow-sm'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Gerador de Exercícios ({CATEGORY_TABS.length} tipos)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveStudioTab('diagnostico')
                if (!diagnosisResult) handleAnalyze()
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeStudioTab === 'diagnostico'
                  ? 'bg-white text-violet-900 shadow-sm'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Diagnóstico Avançado & Plano em Fases</span>
              {lastSessionData && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveStudioTab('conteudo')
                if (!contentSuggestions) handleLoadContentSuggestions()
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeStudioTab === 'conteudo'
                  ? 'bg-white text-violet-900 shadow-sm'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Sugestões de Conteúdo & Comunidade</span>
            </button>
          </div>
        </div>

        {/* Corpo do Modal */}
        <div className="p-6 space-y-6">
          {/* ============================================================== */}
          {/* ABA 1: GERADOR MULTIMODAL DE EXERCÍCIOS                       */}
          {/* ============================================================== */}
          {activeStudioTab === 'gerador' && (
            <div className="space-y-6">
              {/* Seleção do Tipo de Exercício */}
              <div>
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-2">
                  Tipo de Exercício para a IA Gerar:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                  {CATEGORY_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCategory(tab.id)}
                      className={`p-3 rounded-xl border text-left transition flex flex-col justify-between gap-1.5 ${
                        category === tab.id
                          ? 'bg-violet-50 text-violet-900 border-violet-400 dark:bg-violet-950/60 dark:text-violet-200 dark:border-violet-600 ring-2 ring-violet-500/20'
                          : 'bg-neutral-50 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700 hover:border-neutral-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className={`p-1.5 rounded-lg ${category === tab.id ? 'bg-violet-600 text-white' : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300'}`}
                        >
                          {tab.icon}
                        </div>
                        <span className="text-xs font-bold">{tab.label}</span>
                      </div>
                      <span className="text-[10px] text-neutral-500 leading-tight">{tab.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Presets Rápidos */}
              <div>
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-2">
                  Presets Rápidos Prontos:
                </label>
                <div className="flex flex-wrap gap-2">
                  {TOPIC_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setTheme(preset.value)
                        setCategory(preset.category)
                      }}
                      className={`px-3 py-1.5 text-xs rounded-xl font-medium border transition ${
                        theme === preset.value
                          ? 'bg-violet-100 text-violet-800 border-violet-400 dark:bg-violet-950 dark:text-violet-200 font-bold'
                          : 'bg-neutral-50 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700 hover:border-neutral-300'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Controles de Configuração: Tema, Dificuldade e Teclas */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                    Tema, Cenário ou Contexto Pedagógico
                  </label>
                  <Input
                    value={theme}
                    onChange={(e) => setTheme(e.target.value)}
                    placeholder="Ex: Artigo de Redação, Relatório Financeiro, Concursos..."
                    className="h-9 text-xs rounded-xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                    Nível de Dificuldade
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {(['iniciante', 'intermediario', 'avancado'] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setDifficulty(lvl)}
                        className={`py-1.5 text-xs rounded-lg font-bold capitalize border transition ${
                          difficulty === lvl
                            ? 'bg-violet-600 text-white border-violet-600'
                            : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700'
                        }`}
                      >
                        {lvl.slice(0, 4)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Foco em Teclas Específicas e Instruções Extras */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                    <Keyboard className="w-3.5 h-3.5 text-violet-500" />
                    <span>Teclas Alvo Prioritárias (separadas por vírgula)</span>
                  </label>
                  <Input
                    value={targetKeysInput}
                    onChange={(e) => setTargetKeysInput(e.target.value)}
                    placeholder="Ex: c, p, ç, ~, enter, 0-9"
                    className="h-9 text-xs rounded-xl"
                  />
                  <p className="text-[11px] text-neutral-500">
                    A IA intensificará palavras que exercitem a memória muscular dessas teclas.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                    <Bot className="w-3.5 h-3.5 text-violet-500" />
                    <span>Instruções ou Diretrizes Especiais (opcional)</span>
                  </label>
                  <Input
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder="Ex: Incluir datas por extenso, usar termos de Direito Civil..."
                    className="h-9 text-xs rounded-xl"
                  />
                  <p className="text-[11px] text-neutral-500">
                    Orientações de tom, vocabulário ou formato.
                  </p>
                </div>
              </div>

              {/* Botão de Disparo */}
              <div className="flex justify-end">
                <Button
                  type="button"
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className="rounded-xl h-10 px-6 font-bold bg-gradient-to-r from-violet-600 to-pink-500 hover:from-violet-700 hover:to-pink-600 text-white shadow-md gap-2"
                >
                  {isGenerating ? (
                    <>
                      <RotateCcw className="w-4 h-4 animate-spin" />
                      <span>Gerando Exercício com IA...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Gerar Exercício ({category})</span>
                    </>
                  )}
                </Button>
              </div>

              {/* Preview Editável do Exercício Gerado */}
              {generatedExercise && (
                <div className="rounded-2xl border-2 border-violet-200 dark:border-violet-900/60 bg-violet-50/40 dark:bg-neutral-800/60 p-5 space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-violet-100 dark:border-neutral-700">
                    <div className="flex items-center gap-2">
                      <Badge className="bg-emerald-500 text-white font-bold text-[10px]">
                        Preview Editável
                      </Badge>
                      <Badge
                        variant="outline"
                        className="text-violet-700 dark:text-violet-300 border-violet-300 text-[10px] capitalize"
                      >
                        {generatedExercise.category} · {generatedExercise.difficulty}
                      </Badge>
                      <span className="text-xs text-neutral-500">
                        {editableContent.split(/\s+/).filter(Boolean).length} palavras · Meta
                        mínima: {generatedExercise.min_wpm} WPM ({generatedExercise.min_accuracy}%)
                      </span>
                    </div>

                    {/* Feedback Útil / Não Útil */}
                    <div className="flex items-center gap-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-xl px-2.5 py-1">
                      <span className="text-[11px] text-neutral-500 font-medium mr-1">
                        Esta geração foi útil?
                      </span>
                      <button
                        type="button"
                        onClick={() => handleFeedback('exercise', 'positive')}
                        className={`p-1 rounded-lg transition ${
                          exerciseFeedbackSent === 'useful'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'text-neutral-400 hover:text-emerald-600'
                        }`}
                        title="Útil"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFeedback('exercise', 'negative')}
                        className={`p-1 rounded-lg transition ${
                          exerciseFeedbackSent === 'not_useful'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                            : 'text-neutral-400 hover:text-rose-600'
                        }`}
                        title="Não útil"
                      >
                        <ThumbsDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Edição do Título */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-neutral-600 dark:text-neutral-400">
                      Título do Exercício:
                    </label>
                    <Input
                      value={editableTitle}
                      onChange={(e) => setEditableTitle(e.target.value)}
                      className="h-9 text-xs font-bold rounded-xl bg-white dark:bg-neutral-900"
                    />
                  </div>

                  {/* Edição do Conteúdo */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-neutral-600 dark:text-neutral-400">
                      Texto do Exercício (você pode editar livremente antes de carregar na prática):
                    </label>
                    <Textarea
                      rows={5}
                      value={editableContent}
                      onChange={(e) => setEditableContent(e.target.value)}
                      className="text-xs leading-relaxed rounded-xl font-mono bg-white dark:bg-neutral-900"
                    />
                  </div>

                  {generatedExercise.instructions && (
                    <div className="flex items-start gap-2 text-xs text-violet-700 dark:text-violet-300 bg-violet-100/60 dark:bg-violet-950/40 p-3 rounded-xl">
                      <Lightbulb className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                      <span>
                        <strong>Instruções Pedagógicas:</strong> {generatedExercise.instructions}
                      </span>
                    </div>
                  )}

                  {/* Ações */}
                  <div className="flex items-center justify-between pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (typeof navigator !== 'undefined' && navigator.clipboard) {
                          navigator.clipboard.writeText(editableContent)
                          toast.success('Texto copiado!')
                        }
                      }}
                      className="rounded-xl text-xs gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar Texto</span>
                    </Button>

                    {/* Salvar na Gestão de Textos (coleção typing_texts) */}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleSaveToTextLibrary}
                      disabled={isSavingText || savedTextId !== null}
                      className="rounded-xl text-xs gap-1.5"
                    >
                      {isSavingText ? (
                        <>
                          <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                          <span>Salvando…</span>
                        </>
                      ) : savedTextId ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Salvo</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" />
                          <span>Salvar na Gestão de Textos</span>
                        </>
                      )}
                    </Button>

                    <Button
                      type="button"
                      onClick={() =>
                        handleApplyToPractice(
                          editableContent,
                          editableTitle,
                          `Exercício ${generatedExercise.category}`,
                        )
                      }
                      className="rounded-xl font-bold bg-violet-600 hover:bg-violet-700 text-white gap-2 shadow-xs"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Carregar no Typing Lab Agora</span>
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* ABA 2: DIAGNÓSTICO PROFUNDO POR TECLA, HESITAÇÕES E PLANO    */}
          {/* ============================================================== */}
          {activeStudioTab === 'diagnostico' && (
            <div className="space-y-6">
              {/* Header do Diagnóstico */}
              <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-violet-600" />
                    <h3 className="text-xs font-bold text-neutral-900 dark:text-white">
                      Métricas da Sessão Atual para Diagnóstico
                    </h3>
                  </div>
                  <p className="text-xs text-neutral-500 mt-1">
                    {lastSessionData?.wpm || 38} WPM · {lastSessionData?.accuracy || 94}% precisão ·{' '}
                    {lastSessionData?.errors || 2} erros · {lastSessionData?.durationSeconds || 60}s
                    de prática
                  </p>
                </div>

                <Button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={isAnalyzing}
                  size="sm"
                  className="rounded-xl font-bold bg-violet-600 hover:bg-violet-700 text-white gap-2"
                >
                  {isAnalyzing ? (
                    <>
                      <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                      <span>Analisando Teclas & Hesitações...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5" />
                      <span>Atualizar Diagnóstico da IA</span>
                    </>
                  )}
                </Button>
              </div>

              {diagnosisResult && (
                <div className="space-y-5">
                  {/* Resumo Executivo e Diagnóstico Motor */}
                  <div className="p-5 rounded-2xl border border-violet-100 dark:border-violet-900/60 bg-gradient-to-br from-violet-50/60 to-white dark:from-neutral-800/80 dark:to-neutral-900 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-violet-600 text-white font-extrabold text-[11px]">
                          Diagnóstico Pedagógico Motor
                        </Badge>
                        <span className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                          {diagnosisResult.motor_diagnosis}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl px-2.5 py-1">
                        <span className="text-[11px] text-neutral-500 font-medium mr-1">
                          Diagnóstico útil?
                        </span>
                        <button
                          type="button"
                          onClick={() => handleFeedback('diagnosis', 'positive')}
                          className={`p-1 rounded-lg transition ${
                            diagnosisFeedbackSent === 'useful'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'text-neutral-400 hover:text-emerald-600'
                          }`}
                          title="Útil"
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFeedback('diagnosis', 'negative')}
                          className={`p-1 rounded-lg transition ${
                            diagnosisFeedbackSent === 'not_useful'
                              ? 'bg-rose-100 text-rose-700'
                              : 'text-neutral-400 hover:text-rose-600'
                          }`}
                          title="Não útil"
                        >
                          <ThumbsDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-neutral-700 dark:text-neutral-200 leading-relaxed font-medium">
                      {diagnosisResult.summary}
                    </p>
                  </div>

                  {/* 1) ANÁLISE POR TECLA (Taxa de Erro e Velocidade Comparada) */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-neutral-800 dark:text-neutral-200">
                      <Keyboard className="w-4 h-4 text-violet-600" />
                      <span>Análise Profunda por Tecla Problemática vs Média</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {diagnosisResult.problematic_keys_analysis.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-950 bg-rose-50/40 dark:bg-rose-950/20 space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="w-7 h-7 rounded-lg bg-rose-500 text-white font-mono font-black text-sm flex items-center justify-center uppercase shadow-xs">
                                {item.key}
                              </span>
                              <span className="text-xs font-bold text-neutral-900 dark:text-white">
                                Tecla "{item.key}"
                              </span>
                            </div>
                            <Badge
                              variant="outline"
                              className="text-rose-700 dark:text-rose-300 border-rose-300 text-[10px] font-bold"
                            >
                              Erro: {item.error_rate}
                            </Badge>
                          </div>
                          <div className="text-[11px] text-neutral-600 dark:text-neutral-400 flex items-center justify-between">
                            <span>Velocidade vs Média:</span>
                            <span className="font-bold text-amber-600 dark:text-amber-400">
                              {item.speed_vs_avg}
                            </span>
                          </div>
                          <p className="text-[11px] text-neutral-600 dark:text-neutral-300 leading-tight">
                            {item.verdict}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 2) DETECÇÃO DE HESITAÇÕES E EVOLUÇÃO COMPARADA */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 space-y-2">
                      <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-bold text-xs">
                        <Clock className="w-4 h-4" />
                        <span>Detecção de Padrões de Hesitação (Pausas)</span>
                      </div>
                      <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">
                        {diagnosisResult.hesitation_insights}
                      </p>
                    </div>

                    <div className="p-4 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 space-y-2">
                      <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300 font-bold text-xs">
                        <TrendingUp className="w-4 h-4" />
                        <span>Evolução Histórica Comparada</span>
                      </div>
                      <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">
                        {diagnosisResult.historical_evolution}
                      </p>
                    </div>
                  </div>

                  {/* 3) PLANO DE TREINO EM FASES GERADO PELA IA */}
                  <div className="p-4 rounded-2xl border-2 border-violet-200 dark:border-violet-900/60 bg-violet-50/30 dark:bg-neutral-800/80 space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-violet-600 text-white font-bold text-[10px]">
                          Plano de Treino Adaptativo em Fases
                        </Badge>
                        <span className="text-xs text-neutral-500">
                          Desenvolvido para superar os calcanhares de Aquiles
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {diagnosisResult.training_plan.map((phase, pIdx) => (
                        <div
                          key={pIdx}
                          className="p-3.5 rounded-xl border border-violet-200 dark:border-violet-900/80 bg-white dark:bg-neutral-900 flex flex-col justify-between gap-3 shadow-xs"
                        >
                          <div className="space-y-1.5">
                            <span className="text-[11px] font-black text-violet-600 dark:text-violet-400 uppercase tracking-wide">
                              {phase.phase}
                            </span>
                            <p className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
                              {phase.focus}
                            </p>
                            <div className="flex flex-wrap gap-1 pt-1">
                              {phase.target_keys.map((k, kidx) => (
                                <span
                                  key={kidx}
                                  className="px-1.5 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-[10px] font-mono font-bold text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700"
                                >
                                  {k}
                                </span>
                              ))}
                            </div>
                            <span className="text-[10px] text-neutral-500 block pt-1">
                              Recomendado: {phase.recommended_daily_minutes} min/dia
                            </span>
                          </div>

                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleApplyPhase(phase)}
                            className="w-full rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white gap-1.5 shadow-2xs"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Aplicar Esta Fase</span>
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Exercício Corretivo Geral */}
                  {diagnosisResult.recommended_exercise && (
                    <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-violet-700 dark:text-violet-300 font-bold text-xs">
                          <Target className="w-4 h-4 text-violet-600" />
                          <span>Treino Corretivo Imediato Recomendado</span>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            handleApplyToPractice(
                              diagnosisResult.recommended_exercise.text,
                              diagnosisResult.recommended_exercise.title,
                              'Treino Corretivo IA',
                            )
                          }
                          className="rounded-xl font-bold bg-violet-600 hover:bg-violet-700 text-white gap-1.5"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Carregar no Lab</span>
                        </Button>
                      </div>
                      <p className="text-xs font-mono p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900 border text-neutral-800 dark:text-neutral-200">
                        {diagnosisResult.recommended_exercise.text}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* ABA 3: SUGESTÕES DE CONTEÚDO AVANÇADO (POSTS, TURMAS, TRILHAS) */}
          {/* ============================================================== */}
          {activeStudioTab === 'conteudo' && (
            <div className="space-y-6">
              <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Compass className="w-4 h-4 text-violet-600" />
                    <h3 className="text-xs font-bold text-neutral-900 dark:text-white">
                      Curadoria de Conteúdo Orientada por Dados Reais
                    </h3>
                  </div>
                  <p className="text-xs text-neutral-500 mt-1">
                    A IA analisa a média dos alunos e sugere temas de posts para o feed, exercícios
                    de reforço curricular e turmas temáticas.
                  </p>
                </div>

                <Button
                  type="button"
                  onClick={handleLoadContentSuggestions}
                  disabled={isLoadingContent}
                  size="sm"
                  className="rounded-xl font-bold bg-violet-600 hover:bg-violet-700 text-white gap-2"
                >
                  {isLoadingContent ? (
                    <>
                      <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                      <span>Gerando Sugestões...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Atualizar Sugestões</span>
                    </>
                  )}
                </Button>
              </div>

              {contentSuggestions && (
                <div className="space-y-6">
                  {/* Seção 1: Temas de Posts para o Feed da Comunidade */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-neutral-800 dark:text-neutral-200">
                      <Send className="w-4 h-4 text-violet-600" />
                      <span>Temas de Posts Sugeridos para o Feed da Comunidade</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {contentSuggestions.community_post_ideas.map((post, pIdx) => (
                        <div
                          key={pIdx}
                          className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex flex-col justify-between gap-3 shadow-xs"
                        >
                          <div className="space-y-1.5">
                            <Badge className="bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300 text-[10px] font-bold">
                              {post.theme}
                            </Badge>
                            <h4 className="text-xs font-bold text-neutral-900 dark:text-white">
                              {post.title}
                            </h4>
                            <p className="text-[11px] text-neutral-600 dark:text-neutral-400 leading-relaxed">
                              {post.suggested_copy}
                            </p>
                            <div className="p-2 rounded-lg bg-neutral-50 dark:bg-neutral-800/80 border text-[10px] text-neutral-500 font-medium">
                              <strong>CTA:</strong> {post.call_to_action}
                            </div>
                          </div>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              if (typeof navigator !== 'undefined' && navigator.clipboard) {
                                navigator.clipboard.writeText(
                                  `${post.title}\n\n${post.suggested_copy}\n\n${post.call_to_action}`,
                                )
                                toast.success('Texto do post copiado para a área de transferência!')
                              }
                            }}
                            className="rounded-xl text-xs gap-1.5 border-neutral-300"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copiar para o Feed</span>
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Seção 2: Exercícios Sugeridos para a Trilha Pedagógica */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-neutral-800 dark:text-neutral-200">
                      <BookOpen className="w-4 h-4 text-violet-600" />
                      <span>Exercícios Curriculares Recomendados por Perfil de Erro</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {contentSuggestions.curriculum_exercises.map((ex, eIdx) => (
                        <div
                          key={eIdx}
                          className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex flex-col justify-between gap-3 shadow-xs"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <Badge
                                variant="outline"
                                className="text-violet-700 dark:text-violet-300 border-violet-300 text-[10px] capitalize"
                              >
                                {ex.category} · {ex.difficulty}
                              </Badge>
                            </div>
                            <h4 className="text-xs font-bold text-neutral-900 dark:text-white">
                              {ex.title}
                            </h4>
                            <p className="text-[11px] text-neutral-500 italic">
                              Motivo: {ex.rationale}
                            </p>
                            <p className="text-[11px] font-mono p-2 rounded-lg bg-neutral-50 dark:bg-neutral-800 border text-neutral-700 dark:text-neutral-300 line-clamp-3">
                              {ex.suggested_text}
                            </p>
                          </div>

                          <Button
                            type="button"
                            size="sm"
                            onClick={() =>
                              handleApplyToPractice(
                                ex.suggested_text,
                                ex.title,
                                `Exercício ${ex.category}`,
                              )
                            }
                            className="rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white gap-1.5"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Carregar na Prática</span>
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Seção 3: Sugestões de Turmas e Oficinas de Reforço */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-neutral-800 dark:text-neutral-200">
                      <Users className="w-4 h-4 text-violet-600" />
                      <span>Turmas & Trilhas Temáticas de Reforço Recomendadas</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {contentSuggestions.recommended_cohorts.map((cohort, cIdx) => (
                        <div
                          key={cIdx}
                          className="p-4 rounded-xl border border-violet-200 dark:border-violet-900/60 bg-gradient-to-r from-violet-50/40 to-white dark:from-neutral-800/80 dark:to-neutral-900 space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-violet-900 dark:text-violet-300">
                              {cohort.title}
                            </h4>
                            <Badge className="bg-emerald-500 text-white text-[10px]">
                              {cohort.duration}
                            </Badge>
                          </div>
                          <p className="text-xs text-neutral-700 dark:text-neutral-300">
                            <strong>Foco:</strong> {cohort.focus}
                          </p>
                          <p className="text-[11px] text-neutral-500">
                            <strong>Público:</strong> {cohort.target_level}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
