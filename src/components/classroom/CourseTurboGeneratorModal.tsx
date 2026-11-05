import React, { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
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
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Sparkles,
  Rocket,
  CheckCircle2,
  Clock,
  BookOpen,
  FileText,
  AlertTriangle,
  RefreshCw,
  Search,
  Loader2,
  Palette,
  PenTool,
  Network,
  Home,
  Layers,
  ChevronDown,
  ChevronUp,
  MoreVertical,
  Edit2,
  Trash2,
  Plus,
  Share2,
  Mail,
  MessageSquare,
  Eye,
  Calendar,
  Flame,
  Send,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  fetchTurboAiSuggestions,
  generateTurboCourse,
  generateTurboExtraModule,
  saveCourseHeaderSettings,
  type TurboSuggestionItem,
  type TurboGeneratedCourse,
  type TurboGeneratedModule,
} from '@/services/community'
import pb from '@/lib/pocketbase/client'
import { detectTrackForCourse } from './StandardizeCatalogModal'
import { cn } from '@/lib/utils'
import {
  promoteCourseOnFeed,
  promoteCourseByEmail,
  promoteCourseByWhatsApp,
  type CoursePromotionPayload,
} from '@/services/marketingPromotionService'

interface CourseTurboGeneratorModalProps {
  open: boolean
  onClose: () => void
  onCourseCreated?: () => void
  onOpenMagicAuthor?: (firstModuleId?: string) => void
  onOpenMindMap?: (courseTitle?: string, courseSlug?: string) => void
  onNavigateToCourseHome?: (courseSlug?: string) => void
}

export const NICHE_OPTIONS = [
  { value: 'Produtividade', label: '⚡ Produtividade e Gestão' },
  { value: 'Marketing Digital', label: '🚀 Marketing Digital' },
  { value: 'Design e Canva', label: '🎨 Design e Canva' },
  { value: 'Redação', label: '✍️ Redação e Textos' },
  { value: 'Concursos', label: '🏛️ Concursos Públicos' },
  { value: 'Informática', label: '💻 Informática Essencial' },
  { value: 'Tráfego Pago', label: '📈 Tráfego Pago (Ads)' },
  { value: 'Copywriting', label: '🎯 Copywriting e Conversão' },
  { value: 'E-commerce e Marketplace', label: '🛍️ E-commerce & Marketplaces' },
  { value: 'Afiliados', label: '🔗 Vendas como Afiliado' },
  { value: 'Social Media', label: '📱 Social Media e Conteúdo' },
  { value: 'Edição de Vídeo', label: '🎬 Edição de Vídeo (Reels/TikTok)' },
  { value: 'Vendas e Negociação', label: '🤝 Vendas e Fechamento' },
  { value: 'Finanças e Negócios', label: '💰 Finanças & Investimentos' },
  { value: 'Idiomas e Inglês', label: '🌎 Idiomas & Inglês Prático' },
  { value: 'IA para Profissionais', label: '🤖 IA Aplicada a Negócios' },
  { value: 'Fotografia Profissional', label: '📸 Fotografia e Iluminação' },
  { value: 'Oratória e Comunicação', label: '🎙️ Oratória & Apresentações' },
]

const DEFAULT_SUGGESTIONS: TurboSuggestionItem[] = [
  {
    title: 'Excel para Negócios',
    description: 'Planilhas profissionais e automação comercial',
    target_audience: 'Empreendedores e analistas',
  },
  {
    title: 'Marketing Digital Prático',
    description: 'Estratégias de atração e vendas nas redes sociais',
    target_audience: 'Pequenos empresários e autônomos',
  },
  {
    title: 'Design com Canva',
    description: 'Criação de marcas, posts e apresentações de impacto',
    target_audience: 'Criadores de conteúdo e profissionais',
  },
  {
    title: 'Programação Python',
    description: 'Do zero ao primeiro projeto de dados e automação',
    target_audience: 'Iniciantes em tecnologia',
  },
  {
    title: 'Fotografia Profissional',
    description: 'Técnicas de composição, luz e edição no celular',
    target_audience: 'Fotógrafos amadores e criadores',
  },
  {
    title: 'Gestão de Projetos Ágeis',
    description: 'Metodologias Scrum e Kanban para entregas rápidas',
    target_audience: 'Gestores, líderes e equipes',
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
  const currentAuthUser = pb.authStore.record
  const isAdminMaster =
    currentAuthUser?.role === 'admin_master' ||
    (currentAuthUser as any)?.is_admin_master ||
    currentAuthUser?.role === 'admin'

  const [courseName, setCourseName] = useState('')
  const [description, setDescription] = useState('')
  const [targetAudience, setTargetAudience] = useState('')
  const [category, setCategory] = useState('Produtividade')

  const [searchIdea, setSearchIdea] = useState('')
  const [suggestions, setSuggestions] = useState<TurboSuggestionItem[]>(DEFAULT_SUGGESTIONS)
  const [loadingSuggestions, setLoadingSuggestions] = useState(false)

  const [generateThumbnails, setGenerateThumbnails] = useState(true)
  const [generateScripts, setGenerateScripts] = useState(true)

  const navigate = useNavigate()
  const location = useLocation()

  const [generating, setGenerating] = useState(false)
  const [previewCourse, setPreviewCourse] = useState<TurboGeneratedCourse | null>(null)
  const [savedCourseId, setSavedCourseId] = useState<string | undefined>(undefined)
  const [savingCourse, setSavingCourse] = useState(false)
  const [isGeneratedFallback, setIsGeneratedFallback] = useState(false)

  const [openModules, setOpenModules] = useState<Record<number, boolean>>({
    0: true,
    1: false,
    2: false,
    3: false,
  })

  const [editingModuleIdx, setEditingModuleIdx] = useState<number | null>(null)
  const [editingModuleTitle, setEditingModuleTitle] = useState('')
  const [generatingExtraModule, setGeneratingExtraModule] = useState(false)
  const [marketingLoading, setMarketingLoading] = useState<string | null>(null)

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

  const toggleModuleCollapse = (idx: number) => {
    setOpenModules((prev) => ({ ...prev, [idx]: !prev[idx] }))
  }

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
      )

      toast.success(
        `Identidade da Trilha "${track.name}" aplicada! Cor: ${track.accent}, Fonte: ${track.font}`,
      )
      setGeneratedSuccessData((prev) => (prev ? { ...prev, appliedTrack: true } : null))
    } catch (err: any) {
      toast.error('Erro ao salvar identidade da trilha: ' + (err.message || 'Tente novamente'))
    } finally {
      setApplyingTrack(false)
    }
  }

  const handleOpenMagicAuthorAction = () => {
    if (!generatedSuccessData) return
    const firstModule = generatedSuccessData.course.modules?.[0]
    const firstModuleId = firstModule?.title || 'modulo-1'
    onClose()
    if (onOpenMagicAuthor) {
      onOpenMagicAuthor(firstModuleId)
    } else {
      navigate(`/comunidade/sala-de-aula?magicAuthor=true&modulo=${firstModuleId}`)
    }
  }

  const handleOpenMindMapAction = () => {
    if (!generatedSuccessData) return
    const course = generatedSuccessData.course
    onClose()
    if (onOpenMindMap) {
      onOpenMindMap(course.title, course.slug)
    } else {
      navigate(`/comunidade/sala-de-aula?mindmap=true&curso=${course.slug}`)
    }
  }

  const handleGoToCourseHomeAction = () => {
    if (!generatedSuccessData) return
    const course = generatedSuccessData.course
    onClose()
    if (onNavigateToCourseHome) {
      onNavigateToCourseHome(course.slug)
    } else {
      navigate(`/comunidade/sala-de-aula?curso=${course.slug}`)
    }
  }

  const isAuthErrorMessage = (msg: string) => {
    const lower = msg.toLowerCase()
    return (
      lower.includes('sessão expirada') ||
      lower.includes('login') ||
      lower.includes('autenticação') ||
      lower.includes('unauthorized') ||
      lower.includes('token')
    )
  }

  const handleGenerateSuggestions = async () => {
    setLoadingSuggestions(true)
    setErrorState(null)
    try {
      const res = await fetchTurboAiSuggestions(searchIdea.trim())
      if (Array.isArray(res) && res.length > 0) {
        setSuggestions(res)
        toast.success('6 sugestões de alta conversão geradas com sucesso!')
      } else {
        toast.error('Não foi possível gerar novas sugestões no momento.')
      }
    } catch (err: any) {
      const msg = err.message || 'Falha ao buscar sugestões'
      const isAuth = isAuthErrorMessage(msg)
      setErrorState({
        message: isAuth ? 'Sessão expirada — faça login novamente' : msg,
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
    if (item.description) setDescription(item.description)
    if (item.target_audience) setTargetAudience(item.target_audience)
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
      save: true,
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
        if (result.course_id) {
          setSavedCourseId(result.course_id)
        }
        onCourseCreated?.()
        if (result.fallback) {
          toast.success('Curso gerado com sucesso (modo reserva estruturado)!')
        } else {
          toast.success('Curso completo gerado e salvo com sucesso!')
        }
      } else {
        toast.error('Não foi possível gerar a estrutura do curso. Tente novamente.')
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
        save: true,
      })

      const isFb = Boolean(saveRes?.fallback ?? isGeneratedFallback)
      const courseObj = (saveRes?.course || previewCourse) as TurboGeneratedCourse
      const savedId = saveRes?.course_id || savedCourseId

      toast.success('🎉 Curso e Grade Didática Estruturados com Sucesso!')
      onCourseCreated?.()

      setGeneratedSuccessData({
        course: courseObj,
        courseId: savedId,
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

  const handleDeleteModule = (idx: number) => {
    if (!previewCourse) return
    const newMods = [...previewCourse.modules]
    newMods.splice(idx, 1)
    setPreviewCourse({
      ...previewCourse,
      modules: newMods,
    })
    toast.success(`Módulo ${idx + 1} removido da estrutura.`)
  }

  const handleStartEditModule = (idx: number, currentTitle: string) => {
    setEditingModuleIdx(idx)
    setEditingModuleTitle(currentTitle)
  }

  const handleSaveEditModule = (idx: number) => {
    if (!previewCourse || !editingModuleTitle.trim()) return
    const newMods = [...previewCourse.modules]
    newMods[idx] = {
      ...newMods[idx],
      title: editingModuleTitle.trim(),
    }
    setPreviewCourse({
      ...previewCourse,
      modules: newMods,
    })
    setEditingModuleIdx(null)
    toast.success('Título do módulo atualizado!')
  }

  const handleAddNewManualModule = () => {
    if (!previewCourse) return
    const nextOrder = previewCourse.modules.length + 1
    const newModule: TurboGeneratedModule = {
      title: `Módulo ${nextOrder}: Aplicação Avançada e Casos Reais`,
      icon: '🚀',
      order: nextOrder,
      description: `Módulo avançado de aplicação prática e casos reais para consolidação de portfólio.`,
      lessons: [
        {
          order: 1,
          title: 'Estudo de Caso Prático e Métricas',
          description: 'Análise de métricas reais e tomada de decisão orientada.',
          duration_minutes: 15,
        },
        {
          order: 2,
          title: 'Otimização com Ferramentas e IA',
          description: 'Automações e uso de inteligência artificial para escala.',
          duration_minutes: 20,
        },
        {
          order: 3,
          title: 'Checklist de Implementação Comercial',
          description: 'Fechamento da entrega para uso profissional imediato.',
          duration_minutes: 25,
        },
      ],
      exam: [
        {
          statement: 'Qual o principal fator de sucesso na implementação do projeto?',
          options: [
            { id: 'opt_1', text: 'Aplicação imediata com feedback' },
            { id: 'opt_2', text: 'Apenas estudo teórico' },
            { id: 'opt_3', text: 'Pular etapas' },
            { id: 'opt_4', text: 'Ignorar métricas' },
          ],
          correct_option: 'opt_1',
          explanation:
            'A prática com ciclos curtos de feedback consolida a competência profissional.',
        },
      ],
      tecnica_text: 'Técnica de Sprint Ágil',
      mercado_text: 'Validação de Mercado',
      portfolio_text: 'Documentação do Case',
    }

    setPreviewCourse({
      ...previewCourse,
      modules: [...previewCourse.modules, newModule],
    })
    setOpenModules((prev) => ({ ...prev, [nextOrder - 1]: true }))
    toast.success(`+ Novo Módulo M${nextOrder} adicionado com sucesso!`)
  }

  const handleGenerateExtraModuleAi = async () => {
    if (!previewCourse) return
    setGeneratingExtraModule(true)
    try {
      const res = await generateTurboExtraModule({
        course_title: previewCourse.title,
        existing_modules_count: previewCourse.modules.length,
        topic: category || 'Produtividade',
        course_id: savedCourseId,
        save: true,
      })

      if (res && res.module) {
        const nextOrder = previewCourse.modules.length + 1
        const modToAdd = { ...res.module, order: nextOrder }
        setPreviewCourse({
          ...previewCourse,
          modules: [...previewCourse.modules, modToAdd],
        })
        setOpenModules((prev) => ({ ...prev, [nextOrder - 1]: true }))
        toast.success(`Módulo extra gerado com sucesso pela IA Turbo!`)
      } else {
        toast.error('Não foi possível gerar módulo extra no momento.')
      }
    } catch (err: any) {
      toast.error('Erro ao gerar módulo extra: ' + (err.message || 'Tente novamente'))
    } finally {
      setGeneratingExtraModule(false)
    }
  }

  const getPromotionPayload = (): CoursePromotionPayload => {
    const course = previewCourse || generatedSuccessData?.course
    return {
      courseId: savedCourseId || generatedSuccessData?.courseId,
      courseTitle: course?.title || courseName,
      courseSlug: course?.slug || 'curso-turbo',
      courseDescription: course?.description || description,
      category: category,
      targetAudience: targetAudience,
      totalHours: course?.total_hours || '12h',
      durationWeeks: course?.duration_weeks || '6 semanas',
      positioning: course?.positioning || (course as any)?.final_delivery?.positioning,
      modulesCount: course?.modules?.length || 4,
      finalDeliveryTitle: (course as any)?.final_delivery?.title || 'Mini Portfólio',
    }
  }

  const handlePromoteFeed = async () => {
    setMarketingLoading('feed')
    try {
      const res = await promoteCourseOnFeed(getPromotionPayload())
      if (res.success) {
        toast.success('Publicação de lançamento criada no Feed da Comunidade!')
      } else {
        toast.error(res.error || 'Falha ao publicar no feed')
      }
    } catch (err: any) {
      toast.error('Erro ao divulgar no feed: ' + err.message)
    } finally {
      setMarketingLoading(null)
    }
  }

  const handlePromoteEmail = async () => {
    setMarketingLoading('email')
    try {
      const res = await promoteCourseByEmail(getPromotionPayload(), false)
      if (res.success) {
        toast.success(
          'Campanha de E-mail Marketing salva como rascunho em Admin > E-mail Marketing!',
        )
      } else {
        toast.error(res.error || 'Falha ao criar campanha de e-mail')
      }
    } catch (err: any) {
      toast.error('Erro ao criar campanha de e-mail: ' + err.message)
    } finally {
      setMarketingLoading(null)
    }
  }

  const handlePromoteWhatsApp = async () => {
    setMarketingLoading('whatsapp')
    try {
      const res = await promoteCourseByWhatsApp(getPromotionPayload())
      if (res.success) {
        toast.success('Notificação WhatsApp enviada via Suri!')
      } else {
        toast.error(res.error || 'Falha no disparo WhatsApp')
      }
    } catch (err: any) {
      toast.error('Erro ao disparar WhatsApp: ' + err.message)
    } finally {
      setMarketingLoading(null)
    }
  }

  const activeCourse = previewCourse || generatedSuccessData?.course
  const finalDelivery = (activeCourse as any)?.final_delivery || {
    title: 'Mini Portfólio',
    positioning:
      activeCourse?.positioning ||
      'Transformo conhecimento em soluções práticas para profissionais e empresas.',
    items: [
      '1 Apresentação profissional do tema',
      '2 Guia PDF com funções essenciais',
      '3 Proposta de serviço editável',
      '4 Vídeo pitch 60s',
      "5 Case 'antes/depois'",
    ],
  }

  const weeklyPace = (activeCourse as any)?.weekly_pace || {
    sprint_1: {
      title: 'Sprint 1: Habilidade (45 min)',
      description: 'Estudar + praticar os conceitos técnicos',
    },
    sprint_2: {
      title: 'Sprint 2: Comercial (45 min)',
      description: 'Publicar + ofertar + fazer 5 abordagens diretas',
    },
    weekly_goals: ['1 ativo novo no portfólio', '1 oferta publicada', '5 abordagens diretas'],
  }

  const statCardsData = [
    {
      label: 'Módulos',
      value: activeCourse?.modules?.length || 4,
      desc: 'M1 ao M4 estruturados',
      icon: Layers,
      color:
        'from-violet-500/10 to-purple-500/5 text-violet-700 dark:text-violet-300 border-violet-200/80',
    },
    {
      label: 'Aulas',
      value: activeCourse?.modules?.reduce((acc, m) => acc + (m.lessons?.length || 0), 0) || 12,
      desc: 'Aulas práticas gravadas',
      icon: BookOpen,
      color:
        'from-emerald-500/10 to-teal-500/5 text-emerald-700 dark:text-emerald-300 border-emerald-200/80',
    },
    {
      label: 'Documentos',
      value: 5,
      desc: 'Guias e modelos entregues',
      icon: FileText,
      color: 'from-blue-500/10 to-cyan-500/5 text-blue-700 dark:text-blue-300 border-blue-200/80',
    },
    {
      label: 'Duração',
      value: activeCourse?.duration_weeks || '6 semanas',
      desc: `${activeCourse?.total_hours || '12h'} de dedicação`,
      icon: Clock,
      color:
        'from-amber-500/10 to-orange-500/5 text-amber-700 dark:text-amber-300 border-amber-200/80',
    },
  ]

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto rounded-3xl border border-violet-200/80 bg-card p-6 shadow-2xl backdrop-blur-md dark:border-violet-800/60 sm:p-7 text-card-foreground">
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
          <DialogDescription className="text-xs text-muted-foreground leading-relaxed mt-1">
            Gere um curso completo com estrutura pedagógica (4 módulos × 3 aulas), entrega final,
            ritmo semanal, posicionamento de mercado e metas práticas com o Método Conectinove.
          </DialogDescription>
        </DialogHeader>

        {errorState && (
          <div className="rounded-2xl border border-rose-200/80 bg-rose-50/80 p-4 text-xs text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200 space-y-2.5 shadow-2xs">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="flex-1 space-y-1">
                <strong className="font-black text-rose-800 dark:text-rose-300 block">
                  {errorState.isAuthError
                    ? 'Autenticação necessária'
                    : 'Não foi possível concluir a ação'}
                </strong>
                <p className="text-[11px] leading-relaxed text-rose-700 dark:text-rose-300">
                  {errorState.message}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1 border-t border-rose-200/60 dark:border-rose-800/50">
              {errorState.isAuthError ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const returnTo = encodeURIComponent(location.pathname + location.search)
                    navigate(`/login?redirect=${returnTo}`)
                  }}
                  className="h-8 rounded-xl bg-rose-600 text-white hover:bg-rose-700 text-xs font-bold shadow-2xs"
                >
                  Fazer Login Novamente
                </Button>
              ) : (
                errorState.retryAction && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const action = errorState.retryAction
                      setErrorState(null)
                      action?.()
                    }}
                    className="h-8 rounded-xl border-rose-300 text-rose-800 hover:bg-rose-100 dark:border-rose-800 dark:text-rose-200 dark:hover:bg-rose-900/50 text-xs font-bold gap-1.5"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Tentar Novamente
                  </Button>
                )
              )}
            </div>
          </div>
        )}

        {generatedSuccessData ? (
          <div className="space-y-5 pt-3 animate-in fade-in duration-200">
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

            <div className="space-y-2.5">
              <span className="text-xs font-black uppercase tracking-wider text-muted-foreground block">
                Próximos Passos Recomendados
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                      Aplica cor e tipografia recomendadas de acordo com o nicho do curso.
                    </p>
                  </div>
                </button>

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
                      Edite as aulas do primeiro módulo diretamente com blocos ricos e interações.
                    </p>
                  </div>
                </button>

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
                      Gera o mapa conceitual hierárquico com tópicos e conexões entre aulas.
                    </p>
                  </div>
                </button>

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
                      Abre a sala de aula posicionado imediatamente na grade do curso.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-violet-100 dark:border-violet-900/50">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setGeneratedSuccessData(null)
                  setPreviewCourse(null)
                }}
                className="rounded-xl text-xs font-bold"
              >
                Gerar Outro Curso
              </Button>

              <Button
                type="button"
                onClick={onClose}
                className="gradient-button rounded-xl px-5 text-xs font-black shadow-md"
              >
                Concluir
              </Button>
            </div>
          </div>
        ) : previewCourse ? (
          <div className="space-y-5 pt-3 animate-in fade-in duration-200">
            <div className="rounded-2xl border border-violet-500/40 bg-gradient-to-r from-[#7c3aed] via-[#9333ea] to-[#c026d3] p-5 text-white shadow-lg relative overflow-hidden">
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-0.5 text-[11px] font-black uppercase tracking-wider text-white backdrop-blur-sm">
                    <Sparkles className="h-3 w-3" />
                    Estrutura Turbo Gerada com IA
                  </div>
                  <h3 className="text-xl font-black text-white tracking-tight">
                    {previewCourse.title}
                  </h3>
                  {previewCourse.tagline && (
                    <p className="text-xs text-white/90 font-medium italic">
                      "{previewCourse.tagline}"
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      toast.info(`Visualizando prévia pedagógica de "${previewCourse.title}"`)
                    }}
                    className="h-9 rounded-xl bg-white text-violet-900 hover:bg-white/90 font-black text-xs shadow-md gap-1.5"
                  >
                    <Eye className="h-3.5 w-3.5 text-violet-700" />
                    Preview
                  </Button>

                  {isAdminMaster && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          size="sm"
                          className="h-9 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-xs backdrop-blur-sm gap-1.5"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                          Divulgar
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-56 rounded-2xl p-1.5">
                        <DropdownMenuItem
                          onClick={handlePromoteFeed}
                          disabled={marketingLoading === 'feed'}
                          className="cursor-pointer rounded-xl text-xs font-bold gap-2 p-2.5"
                        >
                          <Send className="h-4 w-4 text-violet-600" />
                          <span>Publicar no Feed</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={handlePromoteEmail}
                          disabled={marketingLoading === 'email'}
                          className="cursor-pointer rounded-xl text-xs font-bold gap-2 p-2.5"
                        >
                          <Mail className="h-4 w-4 text-fuchsia-600" />
                          <span>Campanha de E-mail</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={handlePromoteWhatsApp}
                          disabled={marketingLoading === 'whatsapp'}
                          className="cursor-pointer rounded-xl text-xs font-bold gap-2 p-2.5"
                        >
                          <MessageSquare className="h-4 w-4 text-emerald-600" />
                          <span>Disparo WhatsApp (Suri)</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
              </div>

              {previewCourse.description && (
                <p className="mt-3 text-xs text-white/80 line-clamp-2 leading-relaxed border-t border-white/15 pt-2.5">
                  {previewCourse.description}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {statCardsData.map((stat, idx) => {
                const IconComponent = stat.icon
                return (
                  <div
                    key={idx}
                    className={cn(
                      'p-3.5 rounded-2xl border bg-gradient-to-br transition-all flex flex-col justify-between',
                      stat.color,
                    )}
                  >
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[10px] font-black uppercase tracking-wider">
                        {stat.label}
                      </span>
                      <IconComponent className="h-3.5 w-3.5" />
                    </div>
                    <div className="mt-2">
                      <strong className="text-xl font-black block tracking-tight">
                        {stat.value}
                      </strong>
                      <span className="text-[10px] font-medium text-muted-foreground block truncate">
                        {stat.desc}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-violet-600" />
                  Grade de Módulos (M1..M{previewCourse.modules.length})
                </h4>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddNewManualModule}
                    className="h-7 rounded-xl text-[11px] font-bold gap-1 border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300"
                  >
                    <Plus className="h-3 w-3" />
                    Novo Módulo
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleGenerateExtraModuleAi}
                    disabled={generatingExtraModule}
                    className="h-7 rounded-xl text-[11px] font-bold gap-1 border-fuchsia-200 text-fuchsia-700 hover:bg-fuchsia-50 dark:border-fuchsia-800 dark:text-fuchsia-300"
                  >
                    {generatingExtraModule ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Sparkles className="h-3 w-3 text-fuchsia-600" />
                    )}
                    Gerar com IA
                  </Button>
                </div>
              </div>

              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {previewCourse.modules.map((m, mIdx) => {
                  const isOpen = Boolean(openModules[mIdx])
                  const isEditing = editingModuleIdx === mIdx

                  return (
                    <div
                      key={mIdx}
                      className="rounded-2xl border border-violet-200/80 bg-card overflow-hidden transition-all shadow-2xs dark:border-violet-900/50"
                    >
                      <div className="p-3.5 bg-violet-50/40 dark:bg-violet-950/20 flex items-center justify-between gap-2 border-b border-violet-100/60 dark:border-violet-900/30">
                        <button
                          type="button"
                          onClick={() => toggleModuleCollapse(mIdx)}
                          className="flex-1 flex items-center gap-2.5 text-left"
                        >
                          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-200/80 text-[11px] font-black text-violet-800 dark:bg-violet-900 dark:text-violet-200 shrink-0">
                            M{mIdx + 1}
                          </span>

                          <div className="flex-1 min-w-0">
                            {isEditing ? (
                              <div
                                className="flex items-center gap-1.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Input
                                  value={editingModuleTitle}
                                  onChange={(e) => setEditingModuleTitle(e.target.value)}
                                  className="h-7 text-xs font-bold py-0"
                                />
                                <Button
                                  type="button"
                                  size="sm"
                                  onClick={() => handleSaveEditModule(mIdx)}
                                  className="h-7 px-2 text-[10px] font-black rounded-lg"
                                >
                                  Salvar
                                </Button>
                              </div>
                            ) : (
                              <strong className="text-xs font-bold text-foreground block truncate">
                                {m.title}
                              </strong>
                            )}
                          </div>

                          <Badge
                            variant="outline"
                            className="text-[10px] font-bold border-violet-300 text-violet-700 dark:border-violet-800 dark:text-violet-300 shrink-0"
                          >
                            {m.lessons?.length || 0} aulas
                          </Badge>

                          {isOpen ? (
                            <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                          )}
                        </button>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground shrink-0"
                            >
                              <MoreVertical className="h-3.5 w-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40 rounded-xl p-1">
                            <DropdownMenuItem
                              onClick={() => handleStartEditModule(mIdx, m.title)}
                              className="cursor-pointer text-xs font-bold gap-2 rounded-lg"
                            >
                              <Edit2 className="h-3.5 w-3.5 text-violet-600" />
                              <span>Editar Módulo</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDeleteModule(mIdx)}
                              className="cursor-pointer text-xs font-bold gap-2 text-rose-600 rounded-lg hover:text-rose-700"
                            >
                              <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                              <span>Excluir Módulo</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      {isOpen && (
                        <div className="p-3.5 space-y-2 bg-card">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {m.lessons?.map((l, lIdx) => (
                              <div
                                key={lIdx}
                                className="p-2.5 rounded-xl border border-violet-100 dark:border-violet-900/40 bg-violet-50/30 dark:bg-violet-950/10 flex flex-col justify-between"
                              >
                                <div className="flex items-start justify-between gap-1">
                                  <span className="text-[10px] font-black text-violet-600">
                                    Aula {lIdx + 1}
                                  </span>
                                  <span className="text-[10px] font-bold text-muted-foreground flex items-center gap-0.5">
                                    <Clock className="h-2.5 w-2.5" /> {l.duration_minutes}m
                                  </span>
                                </div>
                                <strong className="text-[11px] font-bold text-foreground mt-1 line-clamp-2">
                                  {l.title}
                                </strong>
                              </div>
                            ))}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-violet-50 dark:border-violet-900/20 text-[10px]">
                            {m.tecnica_text && (
                              <span className="rounded-md bg-pink-100/80 px-2 py-0.5 font-bold text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                                🥪 Técnica: {m.tecnica_text}
                              </span>
                            )}
                            {m.mercado_text && (
                              <span className="rounded-md bg-emerald-100/80 px-2 py-0.5 font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                💼 Mercado: {m.mercado_text}
                              </span>
                            )}
                            {m.portfolio_text && (
                              <span className="rounded-md bg-purple-100/80 px-2 py-0.5 font-bold text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                                📋 Portfólio: {m.portfolio_text}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-purple-200/80 bg-purple-50/50 p-4 dark:border-purple-900/50 dark:bg-purple-950/20 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-purple-600 text-white font-black text-xs shadow-2xs">
                    🏆
                  </span>
                  <div>
                    <h4 className="text-xs font-black text-foreground">
                      Entrega Final ({finalDelivery.title || 'Mini Portfólio'})
                    </h4>
                    <p className="text-[10px] text-muted-foreground">
                      Ativos concretos que o aluno constrói e leva para o mercado
                    </p>
                  </div>
                </div>
                <Badge className="bg-purple-200 text-purple-800 dark:bg-purple-900 dark:text-purple-200 text-[10px] font-black">
                  5 Entregáveis
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {(finalDelivery.items || []).map((item: string, iIdx: number) => (
                  <div
                    key={iIdx}
                    className="flex items-center gap-2 p-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-purple-100 dark:border-purple-900/40 text-xs font-semibold text-foreground shadow-2xs"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-purple-100 text-purple-700 text-[10px] font-black shrink-0">
                      {iIdx + 1}
                    </span>
                    <span className="truncate">{item.replace(/^\d+\s*/, '')}</span>
                  </div>
                ))}
              </div>

              {(finalDelivery.positioning || activeCourse?.positioning) && (
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-purple-200/60 dark:border-purple-900/40 text-xs text-purple-950 dark:text-purple-200">
                  <span className="font-black text-[10px] uppercase text-purple-600 block mb-0.5 tracking-wider">
                    Posicionamento Profissional
                  </span>
                  <p className="italic font-medium leading-snug">
                    "{finalDelivery.positioning || activeCourse?.positioning}"
                  </p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-violet-200/80 bg-violet-50/40 p-4 dark:border-violet-900/50 dark:bg-violet-950/20 space-y-2.5">
                <span className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                  <Flame className="h-3.5 w-3.5" />
                  Ritmo Semanal
                </span>

                <div className="space-y-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-card border border-violet-100 dark:border-violet-900/40">
                    <strong className="text-violet-700 dark:text-violet-300 font-black block">
                      {weeklyPace.sprint_1?.title || 'Sprint 1: Habilidade (45 min)'}
                    </strong>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {weeklyPace.sprint_1?.description ||
                        'Estudar + praticar os conceitos técnicos'}
                    </p>
                  </div>

                  <div className="p-2.5 rounded-xl bg-card border border-violet-100 dark:border-violet-900/40">
                    <strong className="text-fuchsia-700 dark:text-fuchsia-300 font-black block">
                      {weeklyPace.sprint_2?.title || 'Sprint 2: Comercial (45 min)'}
                    </strong>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {weeklyPace.sprint_2?.description ||
                        'Publicar + ofertar + fazer 5 abordagens diretas'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20 space-y-2.5">
                <span className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  Metas Semanais
                </span>

                <div className="space-y-1.5">
                  {(
                    weeklyPace.weekly_goals || [
                      '1 ativo novo no portfólio',
                      '1 oferta publicada',
                      '5 abordagens diretas',
                    ]
                  ).map((goal: string, gIdx: number) => (
                    <div
                      key={gIdx}
                      className="flex items-center gap-2 p-2 rounded-xl bg-card border border-emerald-100 dark:border-emerald-900/40 text-xs font-medium text-foreground"
                    >
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white text-[10px] font-black shrink-0">
                        {gIdx + 1}
                      </span>
                      <span>{goal}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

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
        ) : (
          <div className="space-y-5 pt-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">Nome do Curso *</Label>
              <Input
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                placeholder="Ex: Marketing Digital para Pequenos Negócios"
                className="h-11 rounded-xl border-violet-300/90 bg-background text-foreground text-xs font-medium placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80"
              />
            </div>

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
                <Label className="text-xs font-bold text-foreground flex items-center justify-between">
                  <span>Categoria / Nicho</span>
                  <span className="text-[10px] text-violet-600 font-bold">18 opções</span>
                </Label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-11 w-full rounded-xl border border-violet-200/80 bg-background text-foreground text-xs font-medium px-3 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80 cursor-pointer"
                >
                  {NICHE_OPTIONS.map((n) => (
                    <option key={n.value} value={n.value}>
                      {n.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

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

            <div className="space-y-3 pt-2 border-t border-violet-100 dark:border-violet-900/40">
              <span className="text-xs font-black text-foreground block">O que gerar:</span>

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
        )}
      </DialogContent>
    </Dialog>
  )
}
