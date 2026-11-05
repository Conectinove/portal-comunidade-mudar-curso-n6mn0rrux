// src/components/typing/TypingLabAiStudioModal.tsx
// Studio de IA Avançada para o Typing Lab (/typing-lab)
// Restrito a admin_master (geração de exercícios, diagnóstico pedagógico, preview editável, feedback)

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
  Info,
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
  generateTypingExerciseWithAi,
  analyzeTypingPerformanceWithAi,
  submitTypingAiFeedback,
  type GeneratedTypingExercise,
  type TypingPerformanceAnalysis,
} from '@/services/typingAiService'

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
  } | null
}

const TOPIC_PRESETS = [
  {
    label: 'Concursos Públicos',
    value: 'Concursos Públicos — Direito Constitucional e Administrativo',
  },
  { label: 'Redação & Português', value: 'Redação Formal, Conectivos e Coesão Textual' },
  { label: 'Informática & TI', value: 'Terminologia de Tecnologia, Redes e Computação' },
  { label: 'Atendimento & Vendas', value: 'Comunicação Comercial e Atendimento ao Cliente' },
  { label: 'Teclas Guia & Acentuação', value: 'Teclas Guia A S D F J K L Ç e Acentuação ABNT2' },
]

export function TypingLabAiStudioModal({
  open,
  onClose,
  onApplyExerciseToPractice,
  lastSessionData,
}: TypingLabAiStudioModalProps) {
  const [activeTab, setActiveTab] = useState<'gerador' | 'diagnostico'>('gerador')

  // Estado Gerador
  const [topic, setTopic] = useState('Concursos Públicos — Direito Constitucional e Administrativo')
  const [difficulty, setDifficulty] = useState<'iniciante' | 'intermediario' | 'avancado'>(
    'intermediario',
  )
  const [lengthType, setLengthType] = useState<'curto' | 'medio' | 'longo'>('medio')
  const [customPrompt, setCustomPrompt] = useState('')
  const [focusKeys, setFocusKeys] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)

  // Resultado do Gerador com preview editável
  const [generatedExercise, setGeneratedExercise] = useState<GeneratedTypingExercise | null>(null)
  const [editableTitle, setEditableTitle] = useState('')
  const [editableContent, setEditableContent] = useState('')
  const [exerciseFeedbackSent, setExerciseFeedbackSent] = useState<'useful' | 'not_useful' | null>(
    null,
  )

  // Estado Diagnóstico
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisResult, setAnalysisResult] = useState<TypingPerformanceAnalysis | null>(null)
  const [analysisFeedbackSent, setAnalysisFeedbackSent] = useState<'useful' | 'not_useful' | null>(
    null,
  )

  // Handlers
  const handleGenerate = async () => {
    setIsGenerating(true)
    setExerciseFeedbackSent(null)
    try {
      const result = await generateTypingExerciseWithAi({
        topic,
        difficulty,
        lengthType,
        prompt: customPrompt,
        focusKeys,
      })
      setGeneratedExercise(result)
      setEditableTitle(result.title)
      setEditableContent(result.content)
      toast.success('Exercício gerado pela IA com sucesso!')
    } catch (err) {
      toast.error('Erro ao gerar exercício com IA.')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleAnalyze = async () => {
    if (!lastSessionData) {
      toast.info('Nenhuma sessão de digitação recente encontrada para análise.')
      return
    }
    setIsAnalyzing(true)
    setAnalysisFeedbackSent(null)
    try {
      const result = await analyzeTypingPerformanceWithAi({
        wpm: lastSessionData.wpm,
        accuracy: lastSessionData.accuracy,
        errors: lastSessionData.errors,
        durationSeconds: lastSessionData.durationSeconds,
        lessonTitle: lastSessionData.lessonTitle,
        topMistakes: lastSessionData.topMistakes,
      })
      setAnalysisResult(result)
      toast.success('Diagnóstico pedagógico concluído!')
    } catch (err) {
      toast.error('Erro ao analisar desempenho com IA.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleApplyToLab = (contentToApply: string, titleToApply: string) => {
    if (!contentToApply.trim()) {
      toast.error('Conteúdo do exercício não pode estar vazio.')
      return
    }
    onApplyExerciseToPractice({
      title: titleToApply.trim() || 'Exercício IA',
      content: contentToApply.trim(),
      category: 'Exercício com IA',
    })
    toast.success('Exercício aplicado ao Lab de Digitação!', {
      description: 'O texto já está carregado para você ou seus alunos praticarem.',
    })
    onClose()
  }

  const handleFeedback = async (
    feature: 'exercise_generator' | 'performance_analysis',
    useful: boolean,
  ) => {
    if (feature === 'exercise_generator') {
      setExerciseFeedbackSent(useful ? 'useful' : 'not_useful')
    } else {
      setAnalysisFeedbackSent(useful ? 'useful' : 'not_useful')
    }

    await submitTypingAiFeedback({
      feature,
      useful,
      context: feature === 'exercise_generator' ? editableContent : analysisResult?.summary,
    })

    toast.success(
      useful ? 'Obrigado pelo feedback positivo!' : 'Feedback registrado para refinar a IA.',
    )
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0 bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-2xl">
        {/* Header com Gradiente Temático do Portal */}
        <div className="bg-gradient-to-r from-violet-600 via-indigo-600 to-pink-500 p-6 text-white rounded-t-2xl relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/15 backdrop-blur-xs rounded-xl border border-white/20">
                <Sparkles className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <DialogTitle className="text-xl font-black tracking-tight text-white">
                    Studio de IA Avançada · Typing Lab
                  </DialogTitle>
                  <Badge className="bg-amber-400 text-neutral-950 font-black text-[10px] uppercase tracking-wide">
                    Admin Master
                  </Badge>
                </div>
                <DialogDescription className="text-violet-100 text-xs mt-0.5">
                  Geração inteligente de exercícios, diagnósticos pedagógicos adaptativos e
                  calcanhares de Aquiles.
                </DialogDescription>
              </div>
            </div>
          </div>

          {/* Abas */}
          <div className="flex items-center gap-2 mt-6">
            <button
              type="button"
              onClick={() => setActiveTab('gerador')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === 'gerador'
                  ? 'bg-white text-violet-900 shadow-sm'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Gerador de Exercícios</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('diagnostico')
                if (!analysisResult && lastSessionData) {
                  handleAnalyze()
                }
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === 'diagnostico'
                  ? 'bg-white text-violet-900 shadow-sm'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Diagnóstico & Dicas</span>
              {lastSessionData && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </button>
          </div>
        </div>

        {/* Corpo do Modal */}
        <div className="p-6 space-y-6">
          {activeTab === 'gerador' && (
            <div className="space-y-6">
              {/* Presets Rápidos */}
              <div>
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-2">
                  Presets pedagógicos prontos:
                </label>
                <div className="flex flex-wrap gap-2">
                  {TOPIC_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setTopic(preset.value)}
                      className={`px-3 py-1.5 text-xs rounded-xl font-medium border transition ${
                        topic === preset.value
                          ? 'bg-violet-50 text-violet-700 border-violet-300 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-700 font-bold'
                          : 'bg-neutral-50 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700 hover:border-neutral-300'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Controles de Configuração */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                    Tema ou Disciplina
                  </label>
                  <Input
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Ex: Concursos, Informática, Direito..."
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

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                    Extensão do Texto
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { id: 'curto', label: '~40 pal.' },
                      { id: 'medio', label: '~75 pal.' },
                      { id: 'longo', label: '~120 pal.' },
                    ].map((len) => (
                      <button
                        key={len.id}
                        type="button"
                        onClick={() => setLengthType(len.id as any)}
                        className={`py-1.5 text-xs rounded-lg font-bold border transition ${
                          lengthType === len.id
                            ? 'bg-violet-600 text-white border-violet-600'
                            : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700'
                        }`}
                      >
                        {len.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Foco em Teclas Específicas / Prompt livre */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                    <Keyboard className="w-3.5 h-3.5 text-violet-500" />
                    <span>Teclas de foco (opcional)</span>
                  </label>
                  <Input
                    value={focusKeys}
                    onChange={(e) => setFocusKeys(e.target.value)}
                    placeholder="Ex: c, p, ç, ~, enter"
                    className="h-9 text-xs rounded-xl"
                  />
                  <p className="text-[11px] text-neutral-500">
                    A IA priorizará palavras que exercitam estas teclas.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                    <Bot className="w-3.5 h-3.5 text-violet-500" />
                    <span>Instrução adicional (opcional)</span>
                  </label>
                  <Input
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder="Ex: Usar pontuações ricas com vírgula e travessão..."
                    className="h-9 text-xs rounded-xl"
                  />
                  <p className="text-[11px] text-neutral-500">
                    Diretrizes pedagógicas extras para a geração.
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
                      <span>Gerando com IA...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Gerar Novo Exercício</span>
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
                      <span className="text-xs text-neutral-500">
                        {editableContent.split(/\s+/).filter(Boolean).length} palavras · Meta:{' '}
                        {generatedExercise.target_wpm} WPM
                      </span>
                    </div>

                    {/* Feedback Útil / Não Útil */}
                    <div className="flex items-center gap-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-xl px-2.5 py-1">
                      <span className="text-[11px] text-neutral-500 font-medium mr-1">
                        Esta geração foi útil?
                      </span>
                      <button
                        type="button"
                        onClick={() => handleFeedback('exercise_generator', true)}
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
                        onClick={() => handleFeedback('exercise_generator', false)}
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
                      Texto do Exercício (você pode editar antes de aplicar):
                    </label>
                    <Textarea
                      rows={5}
                      value={editableContent}
                      onChange={(e) => setEditableContent(e.target.value)}
                      className="text-xs leading-relaxed rounded-xl font-mono bg-white dark:bg-neutral-900"
                    />
                  </div>

                  {/* Foco Pedagógico */}
                  {generatedExercise.pedagogical_focus && (
                    <div className="flex items-start gap-2 text-xs text-violet-700 dark:text-violet-300 bg-violet-100/60 dark:bg-violet-950/40 p-3 rounded-xl">
                      <Lightbulb className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                      <span>
                        <strong>Foco Pedagógico:</strong> {generatedExercise.pedagogical_focus}
                      </span>
                    </div>
                  )}

                  {/* Ações de Aplicação */}
                  <div className="flex items-center justify-between pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (typeof navigator !== 'undefined' && navigator.clipboard) {
                          navigator.clipboard.writeText(editableContent)
                          toast.success('Texto copiado para a área de transferência!')
                        }
                      }}
                      className="rounded-xl text-xs gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar Texto</span>
                    </Button>

                    <Button
                      type="button"
                      onClick={() => handleApplyToLab(editableContent, editableTitle)}
                      className="rounded-xl font-bold bg-violet-600 hover:bg-violet-700 text-white gap-2 shadow-xs"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Aplicar ao Typing Lab Agora</span>
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'diagnostico' && (
            <div className="space-y-6">
              {/* Resumo da Última Sessão Realizada */}
              <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-violet-600" />
                    <h3 className="text-xs font-bold text-neutral-900 dark:text-white">
                      Dados da Sessão Atual
                    </h3>
                  </div>
                  {lastSessionData ? (
                    <p className="text-xs text-neutral-500 mt-1">
                      Lição: <strong>{lastSessionData.lessonTitle || 'Prática Livre'}</strong> ·{' '}
                      {lastSessionData.wpm} WPM · {lastSessionData.accuracy}% precisão ·{' '}
                      {lastSessionData.errors} erros · {lastSessionData.durationSeconds}s
                    </p>
                  ) : (
                    <p className="text-xs text-neutral-400 mt-1">
                      Conclua uma prática no Lab para ter dados ao vivo ou gere uma análise geral.
                    </p>
                  )}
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
                      <span>Analisando...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5" />
                      <span>Atualizar Análise</span>
                    </>
                  )}
                </Button>
              </div>

              {/* Resultado do Diagnóstico */}
              {analysisResult ? (
                <div className="space-y-5">
                  {/* Resumo Executivo e Classificação */}
                  <div className="p-5 rounded-2xl border border-violet-100 dark:border-violet-900/60 bg-gradient-to-br from-violet-50/60 to-white dark:from-neutral-800/80 dark:to-neutral-900 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-violet-600 text-white font-extrabold text-[11px]">
                          {analysisResult.classification}
                        </Badge>
                        <span className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                          Diagnóstico Pedagógico
                        </span>
                      </div>

                      {/* Feedback Útil / Não Útil */}
                      <div className="flex items-center gap-1.5 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl px-2.5 py-1">
                        <span className="text-[11px] text-neutral-500 font-medium mr-1">
                          Diagnóstico útil?
                        </span>
                        <button
                          type="button"
                          onClick={() => handleFeedback('performance_analysis', true)}
                          className={`p-1 rounded-lg transition ${
                            analysisFeedbackSent === 'useful'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'text-neutral-400 hover:text-emerald-600'
                          }`}
                          title="Útil"
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFeedback('performance_analysis', false)}
                          className={`p-1 rounded-lg transition ${
                            analysisFeedbackSent === 'not_useful'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : 'text-neutral-400 hover:text-rose-600'
                          }`}
                          title="Não útil"
                        >
                          <ThumbsDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-neutral-700 dark:text-neutral-200 leading-relaxed font-medium">
                      {analysisResult.summary}
                    </p>
                  </div>

                  {/* Pontos Fortes e Pontos de Atenção */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-2">
                      <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
                        <Check className="w-4 h-4" />
                        <span>Pontos Fortes Demonstrados</span>
                      </div>
                      <ul className="text-xs space-y-1.5 text-neutral-700 dark:text-neutral-300">
                        {analysisResult.strengths.map((str, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                            <span>{str}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 space-y-2">
                      <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-bold text-xs">
                        <Target className="w-4 h-4" />
                        <span>Calcanhares de Aquiles & Atenção</span>
                      </div>
                      <ul className="text-xs space-y-1.5 text-neutral-700 dark:text-neutral-300">
                        {analysisResult.weaknesses.map((weak, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                            <span>{weak}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Dicas Práticas Recomendadas */}
                  <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 space-y-2">
                    <div className="flex items-center gap-2 text-violet-700 dark:text-violet-300 font-bold text-xs">
                      <Lightbulb className="w-4 h-4 text-amber-500" />
                      <span>Dicas Práticas Imediatas</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {analysisResult.tips.map((tip, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-900 text-xs text-neutral-600 dark:text-neutral-300 border border-neutral-100 dark:border-neutral-800"
                        >
                          <span className="font-bold text-violet-600 mr-1.5">#{idx + 1}</span>
                          {tip}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Exercício Corretivo Recomendado com Ação de Carregar */}
                  {analysisResult.practice_text && (
                    <div className="p-4 rounded-2xl border-2 border-violet-200 dark:border-violet-900/60 bg-violet-50/50 dark:bg-neutral-800/80 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge className="bg-violet-600 text-white font-bold text-[10px]">
                            Treino Corretivo Adaptativo
                          </Badge>
                          <span className="text-xs text-neutral-500">
                            {analysisResult.recommended_drill}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs font-mono p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 leading-relaxed">
                        {analysisResult.practice_text}
                      </p>

                      <div className="flex justify-end">
                        <Button
                          type="button"
                          onClick={() =>
                            handleApplyToLab(
                              analysisResult.practice_text,
                              'Treino Corretivo Adaptativo — IA',
                            )
                          }
                          className="rounded-xl font-bold bg-violet-600 hover:bg-violet-700 text-white gap-2 shadow-xs"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          <span>Carregar Treino Corretivo no Lab</span>
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-10 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-violet-100 dark:bg-violet-950 flex items-center justify-center mx-auto text-violet-600">
                    <Activity className="w-6 h-6" />
                  </div>
                  <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                    Clique em <strong>Atualizar Análise</strong> para receber o relatório completo
                    de calcanhares de Aquiles, pontos fortes e treino corretivo.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
