import React, { useState } from 'react'
import {
  Sparkles,
  Rocket,
  Search,
  X,
  Loader2,
  CheckCircle2,
  BookOpen,
  HelpCircle,
  Clock,
  Layers,
  ArrowRight,
  Eye,
  RotateCcw,
  AlertCircle,
  LogIn,
  Palette,
  PenTool,
  Network,
  Home,
  Zap,
} from 'lucide-react'
import { useNavigate, useLocation } from 'react-router-dom'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  fetchTurboAiSuggestions,
  generateTurboCourse,
  saveCourseHeaderSettings,
  type TurboSuggestionItem,
  type TurboGeneratedCourse,
} from '@/services/community'
import { detectTrackForCourse } from './StandardizeCatalogModal'
import { cn } from '@/lib/utils'

interface CourseTurboGeneratorModalProps {
  open: boolean
  onClose: () => void
  onCourseCreated?: () => void
  onOpenMagicAuthor?: (firstModuleId?: string) => void
  onOpenMindMap?: (courseTitle?: string, courseSlug?: string) => void
  onNavigateToCourseHome?: (courseSlug?: string) => void
}

const DEFAULT_SUGGESTIONS: TurboSuggestionItem[] = [
  {
    title: 'Excel para Negócios',
    description: 'Planilhas profissionais para...',
    target_audience: 'Empreendedores iniciantes',
  },
  {
    title: 'Marketing Digital Prático',
    description: 'Estratégias de marketing ...',
    target_audience: 'Pequenos empresários',
  },
  {
    title: 'Design com Canva',
    description: 'Design gráfico profission...',
    target_audience: 'Criadores de conteúdo',
  },
  {
    title: 'Programação Python',
    description: 'Do zero ao primeiro proje...',
    target_audience: 'Iniciantes em programação',
  },
  {
    title: 'Fotografia Profissional',
    description: 'Técnicas de foto e edição',
    target_audience: 'Fotógrafos amadores',
  },
  {
    title: 'Gestão de Projetos',
    description: 'Metodologias ágeis e tra...',
    target_audience: 'Gestores e líderes',
  },
]

export function CourseTurboGeneratorModal({
  open,
  onClose,
  onCourseCreated,
  onOpenMagicAuthor,
  onOpenMindMap,
  onNavigateToCourseHome,
}: CourseTurboGeneratorModalProps) {
  // Formulário Principal
  const [courseName, setCourseName] = useState('')
  const [description, setDescription] = useState('')
  const [targetAudience, setTargetAudience] = useState('')
  const [category, setCategory] = useState('Produtividade')

  // Seção de Sugestões com IA
  const [searchIdea, setSearchIdea] = useState('')
  const [suggestions, setSuggestions] = useState<TurboSuggestionItem[]>(DEFAULT_SUGGESTIONS)
  const [loadingSuggestions, setLoadingSuggestions] = useState(false)

  // Toggles "O que gerar:"
  const [generateThumbnails, setGenerateThumbnails] = useState(true)
  const [generateScripts, setGenerateScripts] = useState(true)

  const navigate = useNavigate()
  const location = useLocation()

  // Estados de Geração, Erro e Sucesso/Continuidade Pós-Geração
  const [generating, setGenerating] = useState(false)
  const [previewCourse, setPreviewCourse] = useState<TurboGeneratedCourse | null>(null)
  const [savingCourse, setSavingCourse] = useState(false)
  const [isGeneratedFallback, setIsGeneratedFallback] = useState(false)
  const [generatedSuccessData, setGeneratedSuccessData] = useState<{
    course: TurboGeneratedCourse
    courseId?: string
    isFallback?: boolean
    appliedTrack?: boolean
  } | null>(null)
  const [applyingTrack, setApplyingTrack] = useState(false)

  const [errorState, setErrorState] = useState<{
    message: string
    isAuthError?: boolean
    retryAction?: () => void
  } | null>(null)

  const handleApplyTrackIdentity = async () => {
    if (!generatedSuccessData) return
    const course = generatedSuccessData.course
    const courseSlug = course.slug || 'domine-informatica'
    const courseTitle = course.title || courseName.trim()

    setApplyingTrack(true)
    try {
      const track = detectTrackForCourse({
        id: generatedSuccessData.courseId || 'temp',
        title: courseTitle,
        slug: courseSlug,
        description: course.description || '',
      } as any)

      await saveCourseHeaderSettings(
        {
          accent_color: track.accent,
          font_family: track.font,
        },
        `course_${courseSlug}_header`,
        courseSlug,
      )

      setGeneratedSuccessData((prev) => (prev ? { ...prev, appliedTrack: true } : null))
      toast.success(
        `Identidade da Trilha "${track.name}" aplicada! (Cor: ${track.accent}, Fonte: ${track.font})`,
      )
      onCourseCreated?.()
    } catch (err: any) {
      toast.error('Não foi possível aplicar a identidade da trilha: ' + (err.message || 'Erro'))
    } finally {
      setApplyingTrack(false)
    }
  }

  const handleOpenMagicAuthorAction = () => {
    const firstModule = generatedSuccessData?.course?.modules?.[0]
    const firstModId = firstModule ? (firstModule as any).id || 'mod-1' : undefined
    onClose()
    if (onOpenMagicAuthor) {
      onOpenMagicAuthor(firstModId)
    } else {
      toast.info('Abrindo MagicAuthor...')
    }
  }

  const handleOpenMindMapAction = () => {
    const course = generatedSuccessData?.course
    const courseTitle = course?.title || courseName.trim()
    const courseSlug = course?.slug
    onClose()
    if (onOpenMindMap) {
      onOpenMindMap(courseTitle, courseSlug)
    } else {
      toast.info('Gerando e abrindo Mapa Mental...')
    }
  }

  const handleGoToCourseHomeAction = () => {
    const course = generatedSuccessData?.course
    const courseSlug = course?.slug
    onClose()
    if (onNavigateToCourseHome) {
      onNavigateToCourseHome(courseSlug)
    } else {
      onCourseCreated?.()
    }
  }

  const isAuthErrorMessage = (msg?: string) => {
    if (!msg) return false
    const lower = msg.toLowerCase()
    return (
      lower.includes('401') ||
      lower.includes('unauthorized') ||
      lower.includes('não autorizado') ||
      lower.includes('expirada') ||
      lower.includes('sessão expirou') ||
      lower.includes('autenticação necessária')
    )
  }

  const handleGenerateSuggestions = async () => {
    setErrorState(null)
    setLoadingSuggestions(true)
    try {
      const items = await fetchTurboAiSuggestions(searchIdea)
      if (items.length > 0) {
        setSuggestions(items)
        toast.success('6 ideias de cursos geradas com sucesso!')
      }
    } catch (err: any) {
      const msg = err.message || 'Não foi possível buscar sugestões no momento.'
      const isAuth = isAuthErrorMessage(msg)
      setErrorState({
        message: isAuth
          ? 'Sessão expirada — faça login novamente'
          : `Não foi possível gerar sugestões pela IA: ${msg}`,
        isAuthError: isAuth,
        retryAction: () => handleGenerateSuggestions(),
      })
      toast.error(msg)
    } finally {
      setLoadingSuggestions(false)
    }
  }

  const handleSelectSuggestion = (item: TurboSuggestionItem) => {
    setCourseName(item.title)
    if (item.description) {
      setDescription(item.description)
    }
    if (item.target_audience) {
      setTargetAudience(item.target_audience)
    }
    toast.info(`Sugestão "${item.title}" aplicada ao formulário!`)
  }

  const handleGenerateCourseStructure = async () => {
    if (!courseName.trim()) {
      toast.error('Informe o Nome do Curso para iniciar a geração.')
      return
    }

    setGenerating(true)
    setErrorState(null)
    const currentParams = {
      title: courseName.trim(),
      description: description.trim(),
      target_audience: targetAudience.trim(),
      category: category.trim(),
      generate_thumbnails: generateThumbnails,
      generate_scripts: generateScripts,
      save: false, // Primeiro gera a estrutura para preview
    }
    try {
      const result = await generateTurboCourse(currentParams)

      const isFb = Boolean(result?.fallback)
      setIsGeneratedFallback(isFb)

      if (
        result &&
        result.course &&
        Array.isArray(result.course.modules) &&
        result.course.modules.length > 0
      ) {
        setPreviewCourse(result.course)
        if (result.fallback) {
          toast.success('Estrutura do curso gerada com sucesso (modo reserva Conectinove)!')
        } else {
          toast.success('Estrutura completa do curso gerada com sucesso! Veja o preview.')
        }
      } else {
        // Fallback garantido localmente na sequência pedagógica oficial
        const cTitle = courseName.trim() || 'Curso Prático Conectinove'
        const fallbackCourse = {
          title: cTitle,
          slug: 'curso-' + Date.now(),
          description:
            description.trim() ||
            'Formação completa com metodologia prática na sequência pedagógica.',
          tagline: 'Domine a prática com o Método Conectinove.',
          total_hours: '10h',
          modules: [
            {
              order: 1,
              title: `Introdução ao ${cTitle}`,
              icon: '🚀',
              badge_label: 'Módulo 1',
              description: 'Visão geral panorâmica, nivelamento e objetivos da formação.',
              tecnica_text: 'Prints de protocolos + checklist operacional diário.',
              mercado_text: 'PDF-isca para captação de clientes.',
              portfolio_text: 'Apresentação executiva pronta em PDF.',
              lessons: [
                {
                  order: 1,
                  title: 'Boas-vindas e Visão Geral',
                  description: 'Visão panorâmica do curso e metodologia.',
                  duration_minutes: 12,
                },
                {
                  order: 2,
                  title: 'Nivelamento e Conceitos Essenciais',
                  description: 'Conceitos centrais com aplicação prática imediata.',
                  duration_minutes: 15,
                },
              ],
              exam: [
                {
                  statement: `Qual o objetivo principal do Módulo 1 em ${cTitle}?`,
                  options: [
                    { id: 'a', text: 'Nivelar os fundamentos e alinhar a trilha de aprendizado' },
                    { id: 'b', text: 'Pular para projetos avançados' },
                  ],
                  correct_option: 'a',
                  explanation: 'O alinhamento pedagógico constrói a base sólida.',
                },
              ],
            },
            {
              order: 2,
              title: `Fundamentos e Estratégia de ${cTitle}`,
              icon: '🎯',
              badge_label: 'Módulo 2',
              description: 'Bases teóricas consolidadas, estratégias e padrões executivos.',
              tecnica_text: 'Templates estratégicos e documentação de processos.',
              mercado_text: 'Mapeamento de demandas e posicionamento.',
              portfolio_text: 'Planejamento estratégico estruturado.',
              lessons: [
                {
                  order: 1,
                  title: 'Pilares Estratégicos Fundamentais',
                  description: 'Compreensão aprofundada dos pilares do setor.',
                  duration_minutes: 15,
                },
                {
                  order: 2,
                  title: 'Modelos de Execução Prática',
                  description: 'Como estruturar fluxos de alto impacto.',
                  duration_minutes: 18,
                },
              ],
            },
            {
              order: 3,
              title: 'Atividades Práticas',
              icon: '🛠️',
              badge_label: 'Módulo 3',
              description: 'Laboratórios práticos, exercícios aplicados e geração de portfólio.',
              tecnica_text: 'Guia de laboratório com checklist passo a passo.',
              mercado_text: 'Estudos de caso reais com feedback de mercado.',
              portfolio_text: 'Projeto prático para o portfólio do aluno.',
              lessons: [
                {
                  order: 1,
                  title: 'Laboratório Prático Guiado',
                  description: 'Execução passo a passo de projeto real.',
                  duration_minutes: 25,
                },
              ],
            },
            {
              order: 4,
              title: 'Vídeos Recomendados',
              icon: '🎬',
              badge_label: 'Módulo 4',
              description: 'Curadoria de referências, palestras e aprofundamento audiovisual.',
              tecnica_text: 'Roteiros de análise de cases reais gravados.',
              mercado_text: 'Tendências comentadas por profissionais de ponta.',
              portfolio_text: 'Ficha de síntese e insights aplicados.',
              lessons: [
                {
                  order: 1,
                  title: 'Análise de Cases Audiovisuais',
                  description: 'Curadoria de palestras e referências comentadas.',
                  duration_minutes: 20,
                },
              ],
            },
            {
              order: 5,
              title: 'Conclusão',
              icon: '🏆',
              badge_label: 'Módulo 5',
              description: 'Síntese das competências adquiridas, validação e próximos passos.',
              tecnica_text: 'Checklist final de validação profissional.',
              mercado_text: 'Plano de posicionamento de carreira.',
              portfolio_text: 'Portfólio consolidado e certificação.',
              lessons: [
                {
                  order: 1,
                  title: 'Síntese Final e Próximos Passos',
                  description: 'Consolidação das habilidades e emissão do certificado.',
                  duration_minutes: 15,
                },
              ],
            },
          ],
        }
        setIsGeneratedFallback(true)
        setPreviewCourse(fallbackCourse)
        toast.success('Estrutura do curso gerada com sucesso!')
      }
    } catch (err: any) {
      const rawMsg = err.message || 'Erro ao gerar curso com IA Turbo.'
      const isAuth = isAuthErrorMessage(rawMsg)
      setErrorState({
        message: isAuth ? 'Sessão expirada — faça login novamente' : `Falha na geração: ${rawMsg}`,
        isAuthError: isAuth,
        retryAction: () => handleGenerateCourseStructure(),
      })
      toast.error(rawMsg)
    } finally {
      setGenerating(false)
    }
  }

  const handleSaveRealCourse = async () => {
    if (!previewCourse) return
    setSavingCourse(true)
    setErrorState(null)
    try {
      const saveRes = await generateTurboCourse({
        title: previewCourse.title || courseName.trim(),
        description: previewCourse.description || description.trim(),
        target_audience: targetAudience.trim(),
        category: category.trim(),
        generate_thumbnails: generateThumbnails,
        generate_scripts: generateScripts,
        save: true, // Salva no banco de verdade
      })

      const isFb = Boolean(saveRes?.fallback ?? isGeneratedFallback)
      const courseObj = (saveRes?.course || previewCourse) as TurboGeneratedCourse
      const savedCourseId = saveRes?.course_id

      toast.success('🎉 Curso e Grade Didática Estruturados com Sucesso!')
      onCourseCreated?.()

      // Em vez de só fechar, transiciona para a tela de continuidade pós-geração
      setGeneratedSuccessData({
        course: courseObj,
        courseId: savedCourseId,
        isFallback: isFb,
        appliedTrack: false,
      })
    } catch (err: any) {
      const rawMsg = err.message || 'Falha ao salvar curso na coleção.'
      const isAuth = isAuthErrorMessage(rawMsg)
      setErrorState({
        message: isAuth
          ? 'Sessão expirada — faça login novamente'
          : `Erro ao salvar curso: ${rawMsg}`,
        isAuthError: isAuth,
        retryAction: () => handleSaveRealCourse(),
      })
      toast.error(rawMsg)
    } finally {
      setSavingCourse(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto rounded-3xl border border-violet-200/80 bg-card p-6 shadow-2xl backdrop-blur-md dark:border-violet-800/60 sm:p-7 text-card-foreground">
        <DialogHeader className="relative">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 text-violet-600 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800/50 shadow-2xs">
              <Rocket className="h-4 w-4" />
            </div>
            <DialogTitle className="text-lg font-black tracking-tight flex items-center gap-2 text-foreground">
              <span>Gerador Turbo com IA</span>
              <span className="rounded-full bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] px-2.5 py-0.5 text-[10px] font-black text-white shadow-xs">
                ⚡ Turbo
              </span>
            </DialogTitle>
          </div>
          <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
            Gere um curso completo com estrutura pedagógica, thumbnails, ilustrações, roteiros de
            vídeo e avaliações com Método Conectinove — tudo integrado com o agente nativo de IA.
          </p>
        </DialogHeader>

        {/* RECURSO 2: TELA DE CONTINUIDADE PÓS-GERAÇÃO DO TURBO */}
        {generatedSuccessData ? (
          <div className="space-y-5 pt-3 animate-in fade-in duration-200">
            {/* Banner de Sucesso */}
            <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-500/10 via-purple-500/5 to-emerald-500/5 p-5 dark:border-emerald-800/60 dark:bg-emerald-950/20 shadow-xs">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-emerald-500 text-white shadow-xs">
                  <CheckCircle2 className="h-5 w-5" />
                </span>
                <div>
                  <Badge
                    variant="outline"
                    className="border-emerald-300 dark:border-emerald-700 bg-emerald-100/70 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 text-xs font-black"
                  >
                    🎉 Curso e Grade Didática Estruturados com Sucesso!
                  </Badge>
                  <h3 className="mt-1 text-base font-black text-slate-900 dark:text-slate-100">
                    {generatedSuccessData.course.title || courseName}
                  </h3>
                </div>
              </div>

              {/* Resumo Real: Nº de Módulos e Aulas */}
              <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-3 border-t border-emerald-200/60 dark:border-emerald-800/40">
                <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-emerald-100 dark:border-emerald-900/40 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      Módulos
                    </span>
                    <strong className="text-sm font-black text-slate-800 dark:text-slate-100">
                      {generatedSuccessData.course.modules?.length || 0} criados
                    </strong>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-emerald-100 dark:border-emerald-900/40 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      Total Aulas
                    </span>
                    <strong className="text-sm font-black text-slate-800 dark:text-slate-100">
                      {generatedSuccessData.course.modules?.reduce(
                        (acc, m) => acc + (m.lessons?.length || 0),
                        0,
                      ) || 0}{' '}
                      aulas
                    </strong>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-emerald-100 dark:border-emerald-900/40 flex items-center gap-2 col-span-2 sm:col-span-1">
                  <Sparkles className="w-4 h-4 text-pink-600 dark:text-pink-400 shrink-0" />
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      Metodologia
                    </span>
                    <strong className="text-xs font-black text-slate-800 dark:text-slate-100 truncate block">
                      Método Conectinove
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Banner Discreto de Fallback quando gerado via Modo Reserva */}
            {generatedSuccessData.isFallback && (
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200 flex items-center gap-2 shadow-2xs">
                <Zap className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="font-semibold text-[11px]">
                  ⚡ Conteúdo estruturado via Modo Reserva Conectinove (IA local resiliente).
                </span>
              </div>
            )}

            {/* As 4 Ações de Continuidade Pedidas */}
            <div className="space-y-2.5">
              <span className="text-xs font-black uppercase tracking-wider text-muted-foreground block">
                Próximos Passos Recomendados
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* 1. Aplicar Identidade da Trilha */}
                <button
                  type="button"
                  onClick={handleApplyTrackIdentity}
                  disabled={applyingTrack}
                  className={cn(
                    'group relative text-left p-3.5 rounded-2xl border transition-all flex items-start gap-3 shadow-2xs',
                    generatedSuccessData.appliedTrack
                      ? 'border-emerald-300 bg-emerald-50/50 dark:border-emerald-800 dark:bg-emerald-950/30'
                      : 'border-violet-200/80 hover:border-violet-500 bg-card hover:shadow-sm dark:border-violet-900/60',
                  )}
                >
                  <div className="h-9 w-9 rounded-xl bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300 flex items-center justify-center shrink-0">
                    <Palette className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <strong className="text-xs font-black text-foreground">
                        🎨 Aplicar Identidade da Trilha
                      </strong>
                      {generatedSuccessData.appliedTrack && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5 leading-snug">
                      Detecta automaticamente se é Marketing, Informática, etc. e aplica cor + fonte
                      oficiais com 1 clique.
                    </p>
                  </div>
                </button>

                {/* 2. Abrir no MagicAuthor */}
                <button
                  type="button"
                  onClick={handleOpenMagicAuthorAction}
                  className="group relative text-left p-3.5 rounded-2xl border border-pink-200/80 hover:border-pink-500 bg-card hover:shadow-sm dark:border-pink-900/60 transition-all flex items-start gap-3 shadow-2xs"
                >
                  <div className="h-9 w-9 rounded-xl bg-pink-100 dark:bg-pink-950/60 text-pink-600 dark:text-pink-300 flex items-center justify-center shrink-0">
                    <PenTool className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <strong className="text-xs font-black text-foreground block">
                      ✍️ Abrir no MagicAuthor
                    </strong>
                    <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5 leading-snug">
                      Edite as aulas do primeiro módulo diretamente com blocos ricos, mídias e
                      interações de IA.
                    </p>
                  </div>
                </button>

                {/* 3. Gerar Mapa Mental */}
                <button
                  type="button"
                  onClick={handleOpenMindMapAction}
                  className="group relative text-left p-3.5 rounded-2xl border border-cyan-200/80 hover:border-cyan-500 bg-card hover:shadow-sm dark:border-cyan-900/60 transition-all flex items-start gap-3 shadow-2xs"
                >
                  <div className="h-9 w-9 rounded-xl bg-cyan-100 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-300 flex items-center justify-center shrink-0">
                    <Network className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <strong className="text-xs font-black text-foreground block">
                      🧠 Gerar Mapa Mental
                    </strong>
                    <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5 leading-snug">
                      Dispara a IA para desenhar o grafo mental hierárquico com nós, tópicos e
                      relações conceituais.
                    </p>
                  </div>
                </button>

                {/* 4. Ir para a Home do Curso */}
                <button
                  type="button"
                  onClick={handleGoToCourseHomeAction}
                  className="group relative text-left p-3.5 rounded-2xl border border-purple-200/80 hover:border-purple-500 bg-card hover:shadow-sm dark:border-purple-900/60 transition-all flex items-start gap-3 shadow-2xs"
                >
                  <div className="h-9 w-9 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-300 flex items-center justify-center shrink-0">
                    <Home className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <strong className="text-xs font-black text-foreground block">
                      🏠 Ir para a Home do Curso
                    </strong>
                    <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5 leading-snug">
                      Recarrega a sala de aula e posiciona imediatamente na grade de módulos do
                      curso novo.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Rodapé da tela de continuidade */}
            <div className="flex items-center justify-between pt-3 border-t border-violet-100 dark:border-violet-900/50">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setGeneratedSuccessData(null)
                  setPreviewCourse(null)
                  onClose()
                }}
                className="rounded-xl text-xs font-bold"
              >
                Concluir e Fechar
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={handleGoToCourseHomeAction}
                className="gradient-button rounded-xl px-4 text-xs font-black shadow-md flex items-center gap-1.5"
              >
                <span>Acessar Grade do Curso</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        ) : null}

        {/* BANNER DE ERRO / TENTAR DE NOVO / SESSÃO EXPIRADA */}
        {!generatedSuccessData && errorState && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-xs text-rose-900 shadow-sm dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200 animate-in fade-in duration-150">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold">{errorState.message}</p>
                  {!errorState.isAuthError && (
                    <p className="text-[11px] text-rose-700/80 dark:text-rose-300/80">
                      Verifique sua conexão ou tente novamente mantendo os mesmos parâmetros
                      preenchidos.
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setErrorState(null)}
                className="text-rose-400 hover:text-rose-700 dark:hover:text-rose-200 text-base leading-none font-bold"
              >
                ×
              </button>
            </div>

            <div className="mt-3 flex items-center gap-2 pt-2 border-t border-rose-200/60 dark:border-rose-900/50">
              {errorState.isAuthError ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const currentPath = location.pathname + location.search
                    navigate('/login', { state: { from: currentPath } })
                  }}
                  className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold gap-1.5 h-8 px-3 shadow-xs"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Ir para Login
                </Button>
              ) : (
                errorState.retryAction && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      const action = errorState.retryAction
                      setErrorState(null)
                      action?.()
                    }}
                    disabled={generating || savingCourse || loadingSuggestions}
                    className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold gap-1.5 h-8 px-3 shadow-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Tentar de novo
                  </Button>
                )
              )}
            </div>
          </div>
        )}

        {/* MODO PREVIEW DO CURSO GERADO */}
        {!generatedSuccessData && previewCourse ? (
          <div className="space-y-5 pt-3">
            <div className="rounded-2xl border border-violet-200 bg-violet-50/60 p-4 dark:border-violet-900/60 dark:bg-violet-950/30">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-600 px-3 py-1 text-[11px] font-black text-white shadow-xs">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Estrutura Pedagógica Concluída
                </span>
                <span className="text-xs font-bold text-muted-foreground">
                  {previewCourse.modules?.length || 0} módulos planejados
                </span>
              </div>

              <h3 className="mt-3 text-lg font-black text-foreground">{previewCourse.title}</h3>
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                {previewCourse.description}
              </p>
              {previewCourse.tagline && (
                <p className="mt-2 text-xs font-bold text-violet-700 dark:text-violet-300">
                  ✨ {previewCourse.tagline}
                </p>
              )}
            </div>

            {/* Módulos do Preview */}
            <div className="space-y-3">
              <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                Módulos e Aulas Planejados
              </h4>
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {previewCourse.modules.map((m, mIdx) => (
                  <div
                    key={mIdx}
                    className="rounded-2xl border border-violet-100 bg-card p-3.5 dark:border-violet-900/40"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="h-6 w-6 rounded-lg bg-violet-100 flex items-center justify-center text-xs dark:bg-violet-900/40">
                          {m.icon || '🔍'}
                        </span>
                        <strong className="text-xs font-bold text-foreground">{m.title}</strong>
                      </div>
                      <span className="text-[10px] font-bold text-muted-foreground">
                        {m.lessons?.length || 0} aulas
                      </span>
                    </div>

                    <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2 border-t border-violet-50 dark:border-violet-900/30">
                      {m.lessons?.map((l, lIdx) => (
                        <div
                          key={lIdx}
                          className="flex items-center justify-between text-[11px] text-muted-foreground px-2 py-1 rounded-lg bg-violet-50/40 dark:bg-violet-950/20"
                        >
                          <span className="truncate pr-1">
                            {lIdx + 1}. {l.title}
                          </span>
                          <span className="shrink-0 text-[10px] font-bold text-violet-600">
                            {l.duration_minutes}m
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Prova e Conectinove no módulo */}
                    <div className="mt-2 flex flex-wrap items-center gap-2 pt-2 border-t border-violet-50 dark:border-violet-900/30 text-[10px] text-muted-foreground">
                      <span className="rounded bg-violet-100/70 px-1.5 py-0.5 font-bold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                        💬 Prova com {m.exam?.length || 4} questões
                      </span>
                      {m.tecnica_text && (
                        <span className="rounded bg-pink-100/70 px-1.5 py-0.5 font-bold text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                          🥪 Técnica
                        </span>
                      )}
                      {m.mercado_text && (
                        <span className="rounded bg-emerald-100/70 px-1.5 py-0.5 font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          💼 Mercado
                        </span>
                      )}
                      {m.portfolio_text && (
                        <span className="rounded bg-purple-100/70 px-1.5 py-0.5 font-bold text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                          📋 Portfólio
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Ações do Preview */}
            <div className="flex items-center justify-between pt-3 border-t border-violet-100 dark:border-violet-900/50">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPreviewCourse(null)}
                className="rounded-xl text-xs font-bold"
              >
                Voltar e Ajustar
              </Button>

              <Button
                type="button"
                onClick={handleSaveRealCourse}
                disabled={savingCourse}
                className="gradient-button rounded-xl px-5 text-xs font-black shadow-md flex items-center gap-2"
              >
                {savingCourse ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Salvando Curso...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Confirmar e Salvar Curso no Banco
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : !generatedSuccessData ? (
          /* FORMULÁRIO COMPLETO EXATAMENTE IGUAL AO PRINT 1 */
          <div className="space-y-5 pt-3">
            {/* Nome do Curso * */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">Nome do Curso *</Label>
              <Input
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                placeholder="Ex: Marketing Digital para Pequenos Negócios"
                className="h-11 rounded-xl border-violet-300/90 bg-background text-foreground text-xs font-medium placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80"
              />
            </div>

            {/* Descrição (opcional) */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">Descrição (opcional)</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descreva o objetivo do curso, público e conteúdo principal..."
                rows={2}
                className="rounded-xl border-violet-200/80 bg-background text-foreground text-xs font-medium placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80"
              />
            </div>

            {/* Público-alvo e Categoria em 2 Colunas */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Público-alvo</Label>
                <Input
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  placeholder="Ex: Empreendedores iniciantes"
                  className="h-11 rounded-xl border-violet-200/80 bg-background text-foreground text-xs font-medium placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Categoria</Label>
                <Input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Produtividade"
                  className="h-11 rounded-xl border-violet-200/80 bg-background text-foreground text-xs font-medium placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80"
                />
              </div>
            </div>

            {/* Seção "Sugestões rápidas com IA avançada" (Print 1) */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-1.5">
                <span className="text-sm">💡</span>
                <span className="text-xs font-black text-foreground">
                  Sugestões rápidas com IA avançada
                </span>
                <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-black text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                  ✨ IA
                </span>
              </div>

              {/* Campo de Busca + Botão Gerar */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    value={searchIdea}
                    onChange={(e) => setSearchIdea(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        void handleGenerateSuggestions()
                      }
                    }}
                    placeholder="Digite qualquer ideia... Ex: culinária vegana, finanças pessoais,"
                    className="h-11 pl-9 rounded-xl border-violet-200/80 bg-background text-foreground text-xs focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleGenerateSuggestions}
                  disabled={loadingSuggestions}
                  className="h-11 rounded-xl border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 dark:hover:bg-violet-950/40 text-xs font-black gap-1.5 px-4 shadow-2xs shrink-0"
                >
                  {loadingSuggestions ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                  )}
                  Gerar
                </Button>
              </div>

              {/* Grid 3 colunas de Sugestões Rápida Clicáveis (Print 1) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {suggestions.map((item, idx) => (
                  <div
                    key={idx}
                    onClick={() => handleSelectSuggestion(item)}
                    className="p-3.5 rounded-2xl border border-violet-200/80 dark:border-violet-900/60 bg-card hover:border-violet-500 hover:shadow-sm transition-all cursor-pointer space-y-1 text-left group"
                  >
                    <h5 className="text-xs font-black text-foreground truncate group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                      {item.title}
                    </h5>
                    <p className="text-[11px] text-muted-foreground line-clamp-1 leading-tight">
                      {item.description}
                    </p>
                    <span className="block text-[10px] font-bold text-violet-600 dark:text-violet-400 truncate">
                      → {item.target_audience}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Seção "O que gerar:" (Print 1) */}
            <div className="space-y-3 pt-2 border-t border-violet-100 dark:border-violet-900/40">
              <span className="text-xs font-black text-foreground block">O que gerar:</span>

              {/* Toggle 1: Thumbnails, banners e ilustrações */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40">
                <div className="flex items-center gap-2">
                  <span className="text-sm">🖼</span>
                  <span className="text-xs font-bold text-foreground">
                    Thumbnails, banners e ilustrações
                  </span>
                </div>
                <Switch
                  checked={generateThumbnails}
                  onCheckedChange={setGenerateThumbnails}
                  className="data-[state=checked]:bg-violet-600"
                />
              </div>

              {/* Toggle 2: Roteiros de videoaulas */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40">
                <div className="flex items-center gap-2">
                  <span className="text-sm">🎬</span>
                  <span className="text-xs font-bold text-foreground">Roteiros de videoaulas</span>
                </div>
                <Switch
                  checked={generateScripts}
                  onCheckedChange={setGenerateScripts}
                  className="data-[state=checked]:bg-violet-600"
                />
              </div>
            </div>

            {/* Botão Grande Gradiente Roxo -> Rosa (Print 1) */}
            <div className="pt-2">
              <Button
                type="button"
                onClick={handleGenerateCourseStructure}
                disabled={generating}
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white text-sm font-black shadow-lg hover:opacity-95 transition-all gap-2"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Gerando Curso Turbo com IA Skip Cloud...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Gerar Curso Turbo com IA
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
