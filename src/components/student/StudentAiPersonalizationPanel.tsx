// src/components/student/StudentAiPersonalizationPanel.tsx
import React, { useState } from 'react'
import { Sparkles, Wand2, Check, RefreshCw, Eye, Undo2, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  StudentPortalConfig,
  generateStudentPortalAiCopy,
  generateStudentRealRecommendations,
  saveStudentPortalConfig,
  StudentRealDataContext,
  fetchStudentRealContext,
} from '@/services/studentPortalConfigService'
import { useToast } from '@/hooks/use-toast'

interface StudentAiPersonalizationPanelProps {
  config: StudentPortalConfig
  onConfigChange: (newConfig: StudentPortalConfig) => void
  studentRealStats?: StudentRealDataContext
}

export const StudentAiPersonalizationPanel: React.FC<StudentAiPersonalizationPanelProps> = ({
  config,
  onConfigChange,
  studentRealStats,
}) => {
  const { toast } = useToast()
  const [prompt, setPrompt] = useState('')
  const [targetSection, setTargetSection] = useState<
    'hero' | 'planner' | 'typingLab' | 'simulados' | 'metas' | 'lembretes' | 'geral'
  >('hero')
  const [loading, setLoading] = useState(false)
  const [preview, setPreview] = useState<{
    title: string
    subtitle: string
    badge?: string
    explanation: string
  } | null>(null)
  const [isGeneratingRecs, setIsGeneratingRecs] = useState(false)

  const handleGenerateCopy = async (customPrompt?: string) => {
    const finalPrompt = customPrompt || prompt
    if (!finalPrompt.trim()) {
      toast({
        title: 'Digite uma instrução',
        description: 'Ex.: "reescreva o hero da Sala de Aula para focar em retenção de alunos"',
        variant: 'destructive',
      })
      return
    }

    setLoading(true)
    try {
      const result = await generateStudentPortalAiCopy({
        prompt: finalPrompt,
        targetSection,
        currentConfig: config,
      })
      setPreview(result)
      toast({
        title: 'Sugestão gerada pela IA!',
        description: 'Revise a pré-visualização abaixo e clique em "Aplicar" para atualizar.',
      })
    } catch {
      toast({
        title: 'Erro ao gerar',
        description: 'Não foi possível completar a sugestão da IA.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleApplyPreview = async () => {
    if (!preview) return

    let nextConfig: StudentPortalConfig = { ...config }

    if (targetSection === 'hero') {
      nextConfig = {
        ...nextConfig,
        heroGreetingPrefix: preview.title,
        heroCustomMessage: preview.subtitle,
        heroBadge: preview.badge || nextConfig.heroBadge,
      }
    } else if (targetSection === 'planner') {
      nextConfig = {
        ...nextConfig,
        plannerTitle: preview.title,
        plannerSubtitle: preview.subtitle,
        plannerBadge: preview.badge || nextConfig.plannerBadge,
      }
    } else if (targetSection === 'typingLab') {
      nextConfig = {
        ...nextConfig,
        typingLabTitle: preview.title,
        typingLabSubtitle: preview.subtitle,
      }
    } else if (targetSection === 'simulados') {
      nextConfig = {
        ...nextConfig,
        simuladosTitle: preview.title,
        simuladosSubtitle: preview.subtitle,
      }
    } else if (targetSection === 'metas') {
      nextConfig = {
        ...nextConfig,
        metasTitle: preview.title,
        metasSubtitle: preview.subtitle,
      }
    } else if (targetSection === 'lembretes') {
      nextConfig = {
        ...nextConfig,
        lembretesTitle: preview.title,
        lembretesSubtitle: preview.subtitle,
      }
    }

    onConfigChange(nextConfig)
    await saveStudentPortalConfig(nextConfig)

    toast({
      title: 'Aplicado com sucesso!',
      description: 'O novo texto foi inserido na página e salvo na nuvem.',
    })
    setPreview(null)
    setPrompt('')
  }

  const handleGenerateStudentRecommendations = async () => {
    setIsGeneratingRecs(true)
    try {
      // Carrega dados reais do banco se não fornecido com aulas/simulados
      let effectiveStats = studentRealStats
      if (!effectiveStats || !effectiveStats.pendingLessons) {
        effectiveStats = await fetchStudentRealContext()
      }

      const realCards = generateStudentRealRecommendations(effectiveStats)
      const nextConfig: StudentPortalConfig = {
        ...config,
        aiRecommendations: {
          ...config.aiRecommendations,
          visible: true,
          cards: realCards,
          generatedAt: new Date().toISOString(),
          lastFocusPrompt: `Baseado em métricas reais: ${effectiveStats?.frequency ?? 0}% presença, ${effectiveStats?.simulationsAverage ?? 0} simulados, ${effectiveStats?.typingWpm ?? 0} WPM`,
        },
      }

      onConfigChange(nextConfig)
      await saveStudentPortalConfig(nextConfig)

      toast({
        title: 'Recomendações geradas com dados reais!',
        description: `Criadas ${realCards.length} recomendações citando aulas pendentes, simulados, trilhas e métricas reais do aluno.`,
      })
    } finally {
      setIsGeneratingRecs(false)
    }
  }

  const handleTogglePublishRecs = async () => {
    const nextConfig: StudentPortalConfig = {
      ...config,
      aiRecommendations: {
        ...config.aiRecommendations,
        publishedForStudents: !config.aiRecommendations?.publishedForStudents,
      },
    }
    onConfigChange(nextConfig)
    await saveStudentPortalConfig(nextConfig)

    toast({
      title: nextConfig.aiRecommendations?.publishedForStudents
        ? 'Recomendações Publicadas!'
        : 'Recomendações Ocultadas do Aluno',
      description: nextConfig.aiRecommendations?.publishedForStudents
        ? 'Os alunos matriculados agora visualizam a seção de Recomendações IA.'
        : 'Apenas administradores master conseguem visualizar a seção.',
    })
  }

  return (
    <div className="rounded-3xl border-2 border-violet-400 bg-linear-to-br from-violet-50 via-white to-purple-50 p-5 sm:p-6 dark:border-violet-700 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-950 shadow-md transition">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-violet-200 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-2xl bg-linear-to-tr from-violet-600 to-fuchsia-600 text-white shadow-sm shadow-violet-500/30">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-black text-zinc-900 dark:text-white uppercase tracking-wider">
                Personalização IA Avançada
              </h2>
              <Badge className="bg-fuchsia-600 text-white font-extrabold text-[10px]">
                Admin Master Exclusivo
              </Badge>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
              Peça em linguagem natural para a IA reescrever textos e gerar diagnósticos pedagógicos
              reais.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleTogglePublishRecs}
            className={`text-xs font-bold h-8 border-violet-300 dark:border-zinc-700 ${
              config.aiRecommendations?.publishedForStudents
                ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
            }`}
          >
            <Eye className="w-3.5 h-3.5 mr-1" />
            {config.aiRecommendations?.publishedForStudents
              ? 'Publicado p/ Aluno'
              : 'Oculto p/ Aluno'}
          </Button>

          <Button
            size="sm"
            onClick={handleGenerateStudentRecommendations}
            disabled={isGeneratingRecs}
            className="text-xs font-black h-8 bg-linear-to-r from-violet-600 to-indigo-600 text-white hover:from-violet-700 hover:to-indigo-700 shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isGeneratingRecs ? 'animate-spin' : ''}`} />
            Gerar Diagnóstico Real
          </Button>
        </div>
      </div>

      {/* ÁREA DE PROMPTS E REFINAMENTO DE TEXTOS */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
              Seção Alvo:
            </span>
            {(
              [
                { id: 'hero', label: 'Hero Principal' },
                { id: 'planner', label: 'Planner 360' },
                { id: 'typingLab', label: 'Typing Lab' },
                { id: 'simulados', label: 'Simulados' },
                { id: 'metas', label: 'Metas' },
              ] as const
            ).map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setTargetSection(sec.id)}
                className={`px-2.5 py-1 text-xs font-extrabold rounded-lg transition ${
                  targetSection === sec.id
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-violet-200 dark:border-zinc-700 hover:bg-violet-50'
                }`}
              >
                {sec.label}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <Input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ex: 'Reescreva o hero da Sala de Aula para focar em retenção e concurso'"
              className="text-xs h-9 bg-white dark:bg-zinc-900 border-violet-300 dark:border-zinc-700 font-medium"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleGenerateCopy()
                }
              }}
            />
            <Button
              size="sm"
              onClick={() => handleGenerateCopy()}
              disabled={loading}
              className="bg-violet-600 text-white hover:bg-violet-700 h-9 font-bold text-xs shrink-0 px-3"
            >
              {loading ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <>
                  <Wand2 className="w-3.5 h-3.5 mr-1" /> Gerar IA
                </>
              )}
            </Button>
          </div>

          {/* Atalhos rápidos de prompts */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[10px] text-zinc-500 font-bold">Atalhos rápidos:</span>
            {[
              {
                label: 'Foco em retenção',
                prompt: 'Reescreva para reter o aluno valorizando tempo e dedicação diária',
              },
              {
                label: 'Mais disciplina',
                prompt: 'Estimular ofensiva diária e constância de estudos',
              },
              {
                label: 'Concurso SERPRÓ',
                prompt: 'Adaptar o tom para concurseiros focados em aprovação rápida',
              },
            ].map((shortcut, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setPrompt(shortcut.prompt)
                  handleGenerateCopy(shortcut.prompt)
                }}
                className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-violet-100 text-violet-800 hover:bg-violet-200 dark:bg-zinc-800 dark:text-violet-300 transition"
              >
                {shortcut.label}
              </button>
            ))}
          </div>
        </div>

        {/* PREVIEW DO RESULTADO GERADO */}
        <div className="lg:col-span-5">
          {preview ? (
            <div className="rounded-2xl border border-violet-300 bg-white p-3.5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
              <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800">
                <span className="text-[10px] font-black uppercase text-violet-600 dark:text-violet-400">
                  Pré-visualização da Sugestão
                </span>
                {preview.badge && (
                  <Badge className="bg-violet-600 text-[10px] text-white">{preview.badge}</Badge>
                )}
              </div>
              <div className="mt-2 space-y-1">
                <p className="text-xs font-black text-zinc-900 dark:text-white">{preview.title}</p>
                <p className="text-xs text-zinc-600 dark:text-zinc-300">{preview.subtitle}</p>
                <p className="text-[10px] text-zinc-400 italic mt-1">💡 {preview.explanation}</p>
              </div>
              <div className="mt-3 pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-end gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setPreview(null)}
                  className="text-xs h-7 text-zinc-500 font-bold"
                >
                  <Undo2 className="w-3 h-3 mr-1" /> Descartar
                </Button>
                <Button
                  size="sm"
                  onClick={handleApplyPreview}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-7 font-black px-3"
                >
                  <Check className="w-3 h-3 mr-1" /> Aplicar na Página
                </Button>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center rounded-2xl border-2 border-dashed border-violet-200 p-4 dark:border-zinc-800 text-center">
              <div>
                <Sparkles className="w-5 h-5 mx-auto text-violet-400 mb-1" />
                <p className="text-[11px] font-bold text-zinc-500">
                  O preview do texto gerado pela IA aparecerá aqui para você aprovar antes de
                  salvar.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RESUMO DOS DADOS REAIS DO ALUNO UTILIZADOS NO DIAGNÓSTICO */}
      <div className="mt-4 pt-3 border-t border-violet-200/60 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-zinc-500">Métricas Reais Carregadas:</span>
          <Badge
            variant="outline"
            className="text-[10px] font-bold border-violet-300 text-violet-700 dark:text-violet-300"
          >
            Frequência: {Math.round(studentRealStats?.frequency ?? 0)}%
          </Badge>
          <Badge
            variant="outline"
            className="text-[10px] font-bold border-violet-300 text-violet-700 dark:text-violet-300"
          >
            Simulados: {(studentRealStats?.simulationsAverage ?? 0).toFixed(1)}
          </Badge>
          <Badge
            variant="outline"
            className="text-[10px] font-bold border-violet-300 text-violet-700 dark:text-violet-300"
          >
            Typing: {studentRealStats?.typingWpm ?? 0} WPM ({studentRealStats?.typingAccuracy ?? 0}
            %)
          </Badge>
          <Badge
            variant="outline"
            className="text-[10px] font-bold border-violet-300 text-violet-700 dark:text-violet-300"
          >
            {studentRealStats?.xp ?? 0} XP
          </Badge>
        </div>

        <span className="text-[10px] text-zinc-400 flex items-center gap-1">
          Zero mocks: citando dados consolidados do banco <ArrowRight className="w-2.5 h-2.5" />
        </span>
      </div>
    </div>
  )
}
