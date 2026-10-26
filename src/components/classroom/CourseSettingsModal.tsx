import { useState, useMemo, useEffect } from 'react'
import {
  X,
  Sparkles,
  Upload,
  Link2,
  Palette,
  Compass,
  Layout as LayoutIcon,
  Puzzle,
  Save,
  CheckCircle2,
  RefreshCw,
  Eye,
  AlertCircle,
  HelpCircle,
  Undo2,
  Type,
  MoveVertical,
  Image as ImageIcon,
  GraduationCap,
  Rocket,
} from 'lucide-react'
import { UniversalOnboardingConfig } from './UniversalOnboardingConfig'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  CourseRecord,
  CourseHeaderSettings,
  CourseEnabledBlocksConfig,
  DEFAULT_ENABLED_BLOCKS_CONFIG,
} from '@/types/community'
import {
  generateCourseVisualWithAI,
  getCourseEnabledBlocks,
  saveCourseEnabledBlocks,
  saveCourseHeaderSettings,
} from '@/services/community'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface ReadyThemePreset {
  id: string
  name: string
  description: string
  accentColor: string
  fontFamily: string
  pageBgColor: string
  pageBgImage: string
  pageTextColor: string
  moduleTitleStyle: 'text' | 'banner'
  moduleBannerImage: string
  suggestedCover?: string
}

const PRESET_THEMES: ReadyThemePreset[] = [
  {
    id: 'conectinove-padrao',
    name: 'Roxo Conectinove (Padrão)',
    description: 'Identidade oficial Conectinove com Quicksand e banner gradiente',
    accentColor: '#8b5cf6',
    fontFamily: 'Quicksand',
    pageBgColor: '#ffffff',
    pageBgImage: '',
    pageTextColor: '#0f172a',
    moduleTitleStyle: 'banner',
    moduleBannerImage: 'https://img.usecurling.com/p/1200/400?q=abstract%20gradient%20mesh',
    suggestedCover: 'https://img.usecurling.com/p/1280/720?q=computer%20keyboard%20workspace',
  },
  {
    id: 'neon-escuro',
    name: 'Neon Escuro',
    description: 'Ciano elétrico, rede neural imersiva e contraste de alta performance',
    accentColor: '#06b6d4',
    fontFamily: 'Inter',
    pageBgColor: '#090d16',
    pageBgImage:
      'https://img.usecurling.com/p/1920/1080?q=digital%20neural%20network%20technology%20dark',
    pageTextColor: '#f8fafc',
    moduleTitleStyle: 'banner',
    moduleBannerImage: 'https://img.usecurling.com/p/1200/400?q=cyan%20neon%20technology%20banner',
    suggestedCover:
      'https://img.usecurling.com/p/1280/720?q=digital%20cyber%20neural%20network%20dark',
  },
  {
    id: 'corporativo-claro',
    name: 'Corporativo Claro',
    description: 'Azul executivo, Inter tipográfica e títulos limpos apenas texto',
    accentColor: '#2563eb',
    fontFamily: 'Inter',
    pageBgColor: '#f8fafc',
    pageBgImage: '',
    pageTextColor: '#0f172a',
    moduleTitleStyle: 'text',
    moduleBannerImage: '',
    suggestedCover: 'https://img.usecurling.com/p/1280/720?q=modern%20corporate%20office%20minimal',
  },
  {
    id: 'vibrante',
    name: 'Vibrante',
    description: 'Rosa vivo, tipografia Poppins jovem e banner de alto impacto',
    accentColor: '#ec4899',
    fontFamily: 'Poppins',
    pageBgColor: '#ffffff',
    pageBgImage: '',
    pageTextColor: '#0f172a',
    moduleTitleStyle: 'banner',
    moduleBannerImage:
      'https://img.usecurling.com/p/1200/400?q=vibrant%20magenta%20purple%20gradient',
    suggestedCover:
      'https://img.usecurling.com/p/1280/720?q=vibrant%20creative%20marketing%20design',
  },
  {
    id: 'minimalista',
    name: 'Minimalista',
    description: 'Monocromático sóbrio, fonte Lato equilibrada e títulos apenas texto',
    accentColor: '#18181b',
    fontFamily: 'Lato',
    pageBgColor: '#ffffff',
    pageBgImage: '',
    pageTextColor: '#09090b',
    moduleTitleStyle: 'text',
    moduleBannerImage: '',
    suggestedCover: 'https://img.usecurling.com/p/1280/720?q=minimalist%20clean%20architecture',
  },
  {
    id: 'floresta',
    name: 'Floresta',
    description: 'Esmeralda profunda, Montserrat elegante e paleta noturna natural',
    accentColor: '#10b981',
    fontFamily: 'Montserrat',
    pageBgColor: '#061a14',
    pageBgImage: '',
    pageTextColor: '#ecfdf5',
    moduleTitleStyle: 'banner',
    moduleBannerImage: 'https://img.usecurling.com/p/1200/400?q=dark%20emerald%20forest%20gradient',
    suggestedCover: 'https://img.usecurling.com/p/1280/720?q=emerald%20deep%20nature%20forest',
  },
]

interface CourseSettingsModalProps {
  open?: boolean
  isOpen?: boolean
  onClose: () => void
  settings?: CourseHeaderSettings
  course?: CourseRecord | null
  onSave?:
    | ((updated: Partial<CourseHeaderSettings>) => Promise<void>)
    | (() => void | Promise<void>)
  courseSlug?: string
}

const FONT_OPTIONS = [
  { id: 'Quicksand', name: 'Quicksand (Padrão)', font: "'Quicksand', sans-serif" },
  { id: 'Inter', name: 'Inter (Moderna & Clean)', font: "'Inter', sans-serif" },
  { id: 'Poppins', name: 'Poppins (Geométrica & Jovem)', font: "'Poppins', sans-serif" },
  { id: 'Montserrat', name: 'Montserrat (Elegante)', font: "'Montserrat', sans-serif" },
  { id: 'Lato', name: 'Lato (Equilibrada)', font: "'Lato', sans-serif" },
]

import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/contexts/AuthContext'
import { canAccessAdvancedEdition } from '@/lib/roles'
import { CourseContentBlocksEditor } from '@/components/classroom/CourseContentBlocksEditor'
import type { MagicAuthorBlock } from '@/types/community'

export function CourseSettingsModal({
  open,
  isOpen,
  onClose,
  settings,
  course,
  onSave,
  courseSlug,
}: CourseSettingsModalProps) {
  const { user } = useAuth()
  const isMasterAdmin = canAccessAdvancedEdition(user)
  const isModalOpen = open ?? isOpen ?? false
  const effectiveCourseSlug =
    courseSlug || course?.slug || (course?.id ? `curso-${course.id}` : 'domine-informatica')
  const effectiveSettings: CourseHeaderSettings = useMemo(() => {
    if (settings) return settings
    return {
      title: course?.title || 'Curso',
      subtitle: course?.description || '',
      tagline: course?.description || '',
      course_cover:
        (course as any)?.course_cover ||
        (course as any)?.cover_image ||
        'https://img.usecurling.com/p/1280/720?q=computer%20keyboard%20workspace',
      accent_color: (course as any)?.accent_color || '#ec4899',
      font_family: (course as any)?.font_family || 'Quicksand',
      page_bg_color: (course as any)?.page_bg_color || '#ffffff',
      page_text_color: (course as any)?.page_text_color || '#0f172a',
    } as CourseHeaderSettings
  }, [settings, course])
  // Aba ativa
  const [activeTab, setActiveTab] = useState<
    'visual' | 'onboarding' | 'navigation' | 'layout' | 'addons' | 'advanced_content'
  >('visual')

  // Estado dos blocos de conteúdo avançado do curso (content_blocks)
  const [courseContentBlocks, setCourseContentBlocks] = useState<MagicAuthorBlock[]>(() => {
    const raw = (course as any)?.content_blocks
    if (Array.isArray(raw)) return raw
    if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) return parsed
      } catch (e) {
        // ignora
      }
    }
    return []
  })

  // Sincroniza blocos caso o curso mude
  useEffect(() => {
    if (!course) return
    const raw = (course as any)?.content_blocks
    if (Array.isArray(raw)) {
      setCourseContentBlocks(raw)
    } else if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) setCourseContentBlocks(parsed)
      } catch (e) {
        setCourseContentBlocks([])
      }
    } else {
      setCourseContentBlocks([])
    }
  }, [course])

  // Estado do formulário - Aba VISUAL
  const [courseCover, setCourseCover] = useState<string>(
    effectiveSettings.course_cover ||
      'https://img.usecurling.com/p/1280/720?q=computer%20keyboard%20workspace',
  )
  const [accentColor, setAccentColor] = useState<string>(
    effectiveSettings.accent_color || '#ec4899',
  )
  const [fontFamily, setFontFamily] = useState<string>(effectiveSettings.font_family || 'Quicksand')
  const [pageBgColor, setPageBgColor] = useState<string>(
    effectiveSettings.page_bg_color || '#ffffff',
  )
  const [pageBgImage, setPageBgImage] = useState<string>(effectiveSettings.page_bg_image || '')
  const [pageTextColor, setPageTextColor] = useState<string>(
    effectiveSettings.page_text_color || '#0f172a',
  )
  const [moduleTitleStyle, setModuleTitleStyle] = useState<'text' | 'banner'>(
    (effectiveSettings.module_title_style as any) || 'banner',
  )
  const [moduleBannerImage, setModuleBannerImage] = useState<string>(
    effectiveSettings.module_banner_image ||
      'https://img.usecurling.com/p/1200/400?q=abstract%20gradient%20mesh',
  )

  // Modos de entrada de imagem para Capa, Fundo e Banner: 'url' | 'upload' | 'ai'
  const [coverInputMode, setCoverInputMode] = useState<'url' | 'upload' | 'ai'>('url')
  const [bgInputMode, setBgInputMode] = useState<'url' | 'upload' | 'ai'>('url')
  const [bannerInputMode, setBannerInputMode] = useState<'url' | 'upload' | 'ai'>('url')

  // Prompts customizados para geração de IA
  const [coverAiPrompt, setCoverAiPrompt] = useState('')
  const [bgAiPrompt, setBgAiPrompt] = useState('')
  const [bannerAiPrompt, setBannerAiPrompt] = useState('')
  const [loadingAi, setLoadingAi] = useState<string | null>(null)

  // Estado do formulário - Aba NAVEGAÇÃO
  const [progressionMode, setProgressionMode] = useState<'free' | 'sequential'>(
    effectiveSettings.navigation_settings?.progression_mode || 'sequential',
  )
  const [showDurations, setShowDurations] = useState<boolean>(
    effectiveSettings.navigation_settings?.show_durations ?? true,
  )
  const [showProgressBar, setShowProgressBar] = useState<boolean>(
    effectiveSettings.navigation_settings?.show_progress_bar ?? true,
  )
  const [showNextModuleButton, setShowNextModuleButton] = useState<boolean>(
    effectiveSettings.navigation_settings?.show_next_module_button ?? true,
  )

  // Estado do formulário - Aba LAYOUT
  const [density, setDensity] = useState<'comfortable' | 'compact'>(
    effectiveSettings.layout_settings?.density || 'comfortable',
  )
  const [showStats, setShowStats] = useState<boolean>(
    effectiveSettings.layout_settings?.show_stats ?? true,
  )
  const [sectionsOrder, setSectionsOrder] = useState<
    Array<'continue' | 'modules' | 'bonus' | 'included'>
  >(
    effectiveSettings.layout_settings?.sections_order || [
      'continue',
      'modules',
      'bonus',
      'included',
    ],
  )

  // Estado do formulário - Aba ADD-ONS
  const [enableMindmap, setEnableMindmap] = useState<boolean>(
    effectiveSettings.addons_settings?.enable_mindmap ?? true,
  )
  const [enableMagiccast, setEnableMagiccast] = useState<boolean>(
    effectiveSettings.addons_settings?.enable_magiccast ?? true,
  )
  const [enableMagicvideo, setEnableMagicvideo] = useState<boolean>(
    effectiveSettings.addons_settings?.enable_magicvideo ?? true,
  )
  const [enablePolls, setEnablePolls] = useState<boolean>(
    effectiveSettings.addons_settings?.enable_polls ?? true,
  )
  const [enableQuiz, setEnableQuiz] = useState<boolean>(
    effectiveSettings.addons_settings?.enable_quiz ?? true,
  )
  const [enableCertificate, setEnableCertificate] = useState<boolean>(
    effectiveSettings.addons_settings?.enable_certificate ?? true,
  )

  // Configuração dos 19 blocos do MagicAuthor
  const [enabledBlocks, setEnabledBlocks] = useState<Required<CourseEnabledBlocksConfig>>({
    ...DEFAULT_ENABLED_BLOCKS_CONFIG,
  })
  const [loadingBlocksConfig, setLoadingBlocksConfig] = useState(false)
  const [blocksWarning, setBlocksWarning] = useState<string | null>(null)

  // Carregar blocos habilitados salvos
  useEffect(() => {
    if (!isModalOpen) return
    let isMounted = true
    const loadBlocks = async () => {
      try {
        setLoadingBlocksConfig(true)
        const config = await getCourseEnabledBlocks(effectiveCourseSlug)
        if (isMounted && config) {
          setEnabledBlocks({
            ...DEFAULT_ENABLED_BLOCKS_CONFIG,
            ...config,
          })
        }
      } catch (err) {
        console.warn('Erro ao carregar blocos habilitados:', err)
      } finally {
        if (isMounted) setLoadingBlocksConfig(false)
      }
    }
    void loadBlocks()
    return () => {
      isMounted = false
    }
  }, [isModalOpen, effectiveCourseSlug])

  // Contagem de blocos ativos
  const activeBlocksCount = useMemo(() => {
    return Object.values(enabledBlocks).filter((v) => v === true).length
  }, [enabledBlocks])

  // Alternar um tipo de bloco com garantia de mínimo 1 ativo
  const handleToggleBlock = (key: keyof CourseEnabledBlocksConfig, nextVal: boolean) => {
    setBlocksWarning(null)
    if (!nextVal) {
      if (activeBlocksCount <= 1 && enabledBlocks[key]) {
        setBlocksWarning('É obrigatório manter ao menos 1 tipo de bloco ativo no curso.')
        return
      }
    }
    setEnabledBlocks((prev) => ({
      ...prev,
      [key]: nextVal,
    }))
  }

  // Alternar todos (habilitar todos / desabilitar quase todos mantendo ao menos 'paragraph')
  const handleToggleAllBlocks = (enableAll: boolean) => {
    setBlocksWarning(null)
    if (enableAll) {
      setEnabledBlocks({ ...DEFAULT_ENABLED_BLOCKS_CONFIG })
    } else {
      // Se desabilitar todos, regra de negócio: mantém o bloco básico de texto 'paragraph' ativo
      const mostlyDisabled = Object.keys(DEFAULT_ENABLED_BLOCKS_CONFIG).reduce((acc, k) => {
        acc[k as keyof CourseEnabledBlocksConfig] = false
        return acc
      }, {} as Required<CourseEnabledBlocksConfig>)
      mostlyDisabled.paragraph = true
      setEnabledBlocks(mostlyDisabled)
      setBlocksWarning(
        'Todos os blocos secundários foram desativados. Parágrafo mantido como base obrigatória.',
      )
    }
  }

  const [saving, setSaving] = useState(false)
  const [successToast, setSuccessToast] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Diálogo de confirmação para substituição de capa ao aplicar tema
  const [coverConfirmOpen, setCoverConfirmOpen] = useState(false)
  const [pendingTheme, setPendingTheme] = useState<ReadyThemePreset | null>(null)

  // Aplicação de tema pronto com respeito à regra de capa
  const applyThemeValues = (theme: ReadyThemePreset, overwriteCover: boolean) => {
    setAccentColor(theme.accentColor)
    setFontFamily(theme.fontFamily)
    setPageBgColor(theme.pageBgColor)
    setPageBgImage(theme.pageBgImage)
    setPageTextColor(theme.pageTextColor)
    setModuleTitleStyle(theme.moduleTitleStyle)
    if (theme.moduleBannerImage) {
      setModuleBannerImage(theme.moduleBannerImage)
    }
    if (overwriteCover && theme.suggestedCover) {
      setCourseCover(theme.suggestedCover)
    }
    setErrorMessage(null)
  }

  const handleApplyTheme = (theme: ReadyThemePreset) => {
    // Se o tema sugere uma capa diferente e o usuário já tem uma capa configurada
    if (theme.suggestedCover && theme.suggestedCover !== courseCover) {
      setPendingTheme(theme)
      setCoverConfirmOpen(true)
    } else {
      applyThemeValues(theme, false)
    }
  }

  const handleConfirmCoverOverwrite = () => {
    if (pendingTheme) {
      applyThemeValues(pendingTheme, true)
    }
    setCoverConfirmOpen(false)
    setPendingTheme(null)
  }

  const handleRejectCoverOverwrite = () => {
    if (pendingTheme) {
      applyThemeValues(pendingTheme, false)
    }
    setCoverConfirmOpen(false)
    setPendingTheme(null)
  }

  // Helper para simular upload / leitura de arquivo real em Base64 Data URL para visual imediato
  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void,
  ) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Por favor, selecione um arquivo de imagem válido (PNG, JPG, WebP).')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setter(reader.result)
        setErrorMessage(null)
      }
    }
    reader.readAsDataURL(file)
  }

  // Helper para geração com IA resiliente
  const handleGenerateAI = async (
    type: 'cover' | 'background' | 'module_banner',
    setter: (val: string) => void,
    promptText: string,
  ) => {
    try {
      setLoadingAi(type)
      setErrorMessage(null)
      const res = await generateCourseVisualWithAI({
        type,
        course_title: effectiveSettings.title,
        course_slug: effectiveCourseSlug,
        prompt: promptText,
      })
      if (res?.image_url) {
        setter(res.image_url)
      }
    } catch (err: any) {
      setErrorMessage(
        'Não foi possível gerar com IA no momento. Tente novamente ou use URL/Upload.',
      )
    } finally {
      setLoadingAi(null)
    }
  }

  // Salvar persistindo tudo
  const handleSubmit = async () => {
    try {
      setSaving(true)
      setErrorMessage(null)

      const updatedPayload: Partial<CourseHeaderSettings> = {
        course_cover: courseCover,
        accent_color: accentColor,
        font_family: fontFamily,
        page_bg_color: pageBgColor,
        page_bg_image: pageBgImage,
        page_text_color: pageTextColor,
        module_title_style: moduleTitleStyle,
        module_banner_image: moduleBannerImage,
        navigation_settings: {
          progression_mode: progressionMode,
          show_durations: showDurations,
          show_progress_bar: showProgressBar,
          show_next_module_button: showNextModuleButton,
        },
        layout_settings: {
          density,
          sections_order: sectionsOrder,
          show_stats: showStats,
        },
        addons_settings: {
          enable_mindmap: enableMindmap,
          enable_magiccast: enableMagiccast,
          enable_magicvideo: enableMagicvideo,
          enable_polls: enablePolls,
          enable_quiz: enableQuiz,
          enable_certificate: enableCertificate,
        },
        // Compatibilidade de bloqueio sequencial
        requireSequentialProgress: progressionMode === 'sequential',
      }

      // 1. Salva as configurações visuais/layout/add-ons do curso
      if (onSave) {
        await (onSave as any)(updatedPayload)
      } else {
        await saveCourseHeaderSettings(updatedPayload, undefined, effectiveCourseSlug)
      }

      // Se for Admin Master e tiver ID de curso, persiste content_blocks na coleção courses
      if (isMasterAdmin && course?.id) {
        try {
          await pb.collection('courses').update(course.id, {
            content_blocks: courseContentBlocks,
          })
        } catch (cErr) {
          console.warn('Erro ao atualizar content_blocks do curso:', cErr)
        }
      }

      // 2. Salva os 19 blocos habilitados via saveCourseEnabledBlocks
      await saveCourseEnabledBlocks(enabledBlocks, effectiveCourseSlug)

      setSuccessToast(true)
      setTimeout(() => {
        setSuccessToast(false)
        onClose()
      }, 700)
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erro ao salvar configurações do curso')
    } finally {
      setSaving(false)
    }
  }

  // Mapeamento de identidade visual por trilha
  const TRACK_IDENTITIES = [
    {
      id: 'marketing',
      name: 'Marketing & Vendas',
      accent: '#ec4899',
      accentName: 'Rosa',
      font: 'Poppins',
      keywords: [
        'marketing',
        'vendas',
        'tráfego',
        'trafego',
        'social media',
        'afiliado',
        'closer',
        'sdr',
        'growth',
        'anúncio',
        'ads',
        'seo',
        'e-commerce',
        'ecommerce',
        'marketplace',
        'checkout',
        'upsell',
        'live commerce',
      ],
    },
    {
      id: 'informatica',
      name: 'Informática / Tecnologia',
      accent: '#6366f1',
      accentName: 'Índigo',
      font: 'Inter',
      keywords: [
        'informática',
        'informatica',
        'tecnologia',
        'computador',
        'programação',
        'programacao',
        'desenvolvedor',
        'software',
        'dados',
        'bi',
        'excel',
        'ia',
        'no-code',
        'zapier',
        'make',
        'automação',
        'suporte ti',
        'sistemas',
        'front-end',
        'react',
        'ux/ui',
      ],
    },
    {
      id: 'redacao',
      name: 'Redação / Comunicação',
      accent: '#f59e0b',
      accentName: 'Âmbar',
      font: 'Lato',
      keywords: [
        'redação',
        'redacao',
        'copywriter',
        'copywriting',
        'comunicação',
        'comunicacao',
        'jornalismo',
        'roteiro',
        'revisor',
        'escrita',
      ],
    },
    {
      id: 'concursos',
      name: 'Concursos / ENEM',
      accent: '#0ea5e9',
      accentName: 'Azul Celeste',
      font: 'Montserrat',
      keywords: [
        'concurso',
        'enem',
        'oab',
        'serpró',
        'serpro',
        'edital',
        'tribunal',
        'carreira pública',
        'carreira publica',
        'vestibular',
      ],
    },
    {
      id: 'metodologia',
      name: 'Metodologia / Rotina',
      accent: '#8b5cf6',
      accentName: 'Roxo Elétrico',
      font: 'Quicksand',
      keywords: [
        'planner',
        'rotina',
        'hábitos',
        'habitos',
        'foco',
        'produtividade',
        'metodologia',
        'estudos',
        'organização',
      ],
    },
  ]

  // Detecta a trilha recomendada com base no título e slug do curso
  const suggestedTrack = useMemo(() => {
    const text = `${effectiveSettings?.title || ''} ${effectiveCourseSlug || ''}`.toLowerCase()
    for (const track of TRACK_IDENTITIES) {
      if (track.keywords.some((kw) => text.includes(kw))) {
        return track
      }
    }
    // Demais cursos: Metodologia / Rotina (Quicksand + #8b5cf6)
    return TRACK_IDENTITIES[4]
  }, [effectiveSettings?.title, effectiveCourseSlug])

  const handleApplyTrackIdentity = () => {
    setAccentColor(suggestedTrack.accent)
    setFontFamily(suggestedTrack.font)
  }

  // Predefinições rápidas de cor de destaque
  const PRESET_ACCENTS = [
    { label: 'Rosa Pink', hex: '#ec4899' },
    { label: 'Roxo Elétrico', hex: '#8b5cf6' },
    { label: 'Índigo Tech', hex: '#6366f1' },
    { label: 'Azul Concursos', hex: '#0ea5e9' },
    { label: 'Âmbar Dourado', hex: '#f59e0b' },
    { label: 'Coral Vivo', hex: '#f43f5e' },
  ]

  if (!isModalOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-purple-900/10 via-pink-900/10 to-transparent">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-md font-bold"
              style={{ backgroundColor: accentColor || '#ec4899' }}
            >
              ⚙️
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Configurações do Curso
                </h2>
                <Badge
                  variant="outline"
                  className="text-xs uppercase font-semibold border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/40"
                >
                  Edição Avançada
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Personalize aparência visual, fluxo de navegação, layout e ferramentas ativas para
                os alunos
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Notificações de Sucesso ou Erro */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-300 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
        {successToast && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-sm flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>Configurações salvas e aplicadas com sucesso!</span>
          </div>
        )}

        {/* Abas Principais */}
        <Tabs
          value={activeTab}
          onValueChange={(v: any) => setActiveTab(v)}
          className="flex-1 flex flex-col overflow-hidden"
        >
          <div className="px-6 pt-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
            <TabsList
              className={`grid w-full h-10 p-1 bg-slate-200/60 dark:bg-slate-800/80 rounded-xl ${
                isMasterAdmin ? 'grid-cols-6 max-w-3xl' : 'grid-cols-5 max-w-2xl'
              }`}
            >
              <TabsTrigger
                value="visual"
                className="gap-1.5 text-xs font-semibold data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:shadow-sm rounded-lg"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Visual</span>
              </TabsTrigger>
              <TabsTrigger
                value="onboarding"
                className="gap-1.5 text-xs font-semibold data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:shadow-sm rounded-lg text-primary"
              >
                <Rocket className="w-3.5 h-3.5 text-primary" />
                <span>Onboarding</span>
              </TabsTrigger>
              <TabsTrigger
                value="navigation"
                className="gap-1.5 text-xs font-semibold data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:shadow-sm rounded-lg"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Navegação</span>
              </TabsTrigger>
              <TabsTrigger
                value="layout"
                className="gap-1.5 text-xs font-semibold data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:shadow-sm rounded-lg"
              >
                <LayoutIcon className="w-3.5 h-3.5" />
                <span>Layout</span>
              </TabsTrigger>
              <TabsTrigger
                value="addons"
                className="gap-1.5 text-xs font-semibold data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:shadow-sm rounded-lg"
              >
                <Puzzle className="w-3.5 h-3.5" />
                <span>Add-ons</span>
              </TabsTrigger>

              {/* Aba Conteúdo Avançado — Visível SOMENTE para Admin Master */}
              {isMasterAdmin && (
                <TabsTrigger
                  value="advanced_content"
                  className="gap-1.5 text-xs font-black data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-pink-600 data-[state=active]:text-white data-[state=active]:shadow-sm rounded-lg text-violet-700 dark:text-violet-300"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Conteúdo Avançado</span>
                </TabsTrigger>
              )}
            </TabsList>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
            {/* ============================================================== */}
            {/* ABA ONBOARDING: NOVO SISTEMA UNIFICADO DE ONBOARDING DO CURSO */}
            {/* ============================================================== */}
            <TabsContent value="onboarding" className="mt-0 space-y-4 focus-visible:outline-none">
              <div className="p-4 rounded-xl border border-border bg-card/70">
                <UniversalOnboardingConfig
                  scopeType="course"
                  scopeId={effectiveCourseSlug || 'domine-informatica'}
                  scopeTitle={effectiveSettings?.title || 'Curso'}
                  scopeSubtitle={effectiveSettings?.subtitle || 'Formação Completa'}
                />
              </div>
            </TabsContent>

            {/* ============================================================== */}
            {/* ABA 1: VISUAL (Todos os itens solicitados com fidelidade 100%) */}
            {/* ============================================================== */}
            <TabsContent value="visual" className="mt-0 space-y-6 focus-visible:outline-none">
              {/* Galeria de Temas Prontos */}
              <div className="p-4 rounded-xl border border-purple-200/80 dark:border-purple-900/60 bg-gradient-to-b from-purple-50/50 via-white to-slate-50/40 dark:from-purple-950/20 dark:via-slate-900 dark:to-slate-900/40 space-y-3 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-gradient-to-br from-purple-600 to-pink-600 text-white shadow-xs">
                      <Sparkles className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <Label className="text-sm font-black text-slate-900 dark:text-slate-100">
                          Temas Prontos (1 Clique)
                        </Label>
                        <Badge
                          variant="outline"
                          className="text-[10px] font-bold border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 bg-purple-100/50 dark:bg-purple-950/60"
                        >
                          6 Estilos Oficiais
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Selecione um tema completo para aplicar paleta, tipografia, fundo e banner
                        automaticamente. Ajustes finos continuam disponíveis abaixo.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Grid 6 temas com prévia miniatura do hero */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                  {PRESET_THEMES.map((theme) => {
                    const isSelected =
                      accentColor.toLowerCase() === theme.accentColor.toLowerCase() &&
                      fontFamily === theme.fontFamily

                    return (
                      <div
                        key={theme.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleApplyTheme(theme)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            handleApplyTheme(theme)
                          }
                        }}
                        className={`group relative text-left rounded-xl border p-3 transition-all cursor-pointer overflow-hidden flex flex-col justify-between ${
                          isSelected
                            ? 'border-purple-600 bg-purple-50/60 dark:bg-purple-950/40 ring-2 ring-purple-600/60 shadow-md'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-purple-400 dark:hover:border-purple-600 hover:shadow-sm'
                        }`}
                      >
                        {/* Miniatura do Hero com paleta do tema */}
                        <div
                          className="relative h-20 w-full rounded-lg overflow-hidden border border-black/10 dark:border-white/10 p-2 flex flex-col justify-between"
                          style={{
                            backgroundColor: theme.pageBgColor,
                            backgroundImage: theme.pageBgImage
                              ? `url(${theme.pageBgImage})`
                              : undefined,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                            color: theme.pageTextColor,
                          }}
                        >
                          <div className="absolute inset-0 bg-black/25 pointer-events-none" />
                          <div className="relative z-10 flex items-center justify-between">
                            <span
                              className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded shadow-2xs"
                              style={{
                                backgroundColor: theme.accentColor,
                                color: '#ffffff',
                              }}
                            >
                              {theme.moduleTitleStyle === 'banner' ? 'Banner' : 'Texto'}
                            </span>
                            <span
                              className="w-3 h-3 rounded-full border border-white/60 shadow-xs"
                              style={{ backgroundColor: theme.accentColor }}
                            />
                          </div>

                          <div className="relative z-10">
                            <p
                              className="text-[11px] font-bold leading-tight truncate drop-shadow-xs"
                              style={{
                                fontFamily:
                                  FONT_OPTIONS.find((f) => f.id === theme.fontFamily)?.font ||
                                  'sans-serif',
                                color: theme.pageTextColor,
                              }}
                            >
                              {theme.name}
                            </p>
                            <span className="text-[9px] opacity-80 truncate block">
                              {theme.fontFamily} • {theme.accentColor}
                            </span>
                          </div>
                        </div>

                        {/* Detalhes do Tema e Botão Aplicar */}
                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                                {theme.name}
                              </span>
                              {isSelected && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                              )}
                            </div>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1">
                              {theme.description}
                            </p>
                          </div>

                          <Button
                            type="button"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleApplyTheme(theme)
                            }}
                            className={`h-7 px-2.5 rounded-lg text-[10px] font-bold shrink-0 transition ${
                              isSelected
                                ? 'bg-purple-600 text-white'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {isSelected ? 'Ativo' : 'Aplicar'}
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* 1. Imagem de Capa */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm font-bold text-slate-800 dark:text-slate-200">
                      Imagem de Capa
                    </Label>
                    <p className="text-xs text-slate-500">
                      Capa principal do curso exibida no topo do hero e listagens (proporção
                      recomendada 16:9)
                    </p>
                  </div>
                  <div className="flex items-center gap-1 bg-slate-200 dark:bg-slate-800 p-0.5 rounded-lg text-xs">
                    <button
                      type="button"
                      onClick={() => setCoverInputMode('url')}
                      className={`px-2 py-1 rounded-md font-medium transition ${
                        coverInputMode === 'url'
                          ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Link2 className="w-3 h-3 inline mr-1" /> URL
                    </button>
                    <button
                      type="button"
                      onClick={() => setCoverInputMode('upload')}
                      className={`px-2 py-1 rounded-md font-medium transition ${
                        coverInputMode === 'upload'
                          ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Upload className="w-3 h-3 inline mr-1" /> Upload
                    </button>
                    <button
                      type="button"
                      onClick={() => setCoverInputMode('ai')}
                      className={`px-2 py-1 rounded-md font-medium transition ${
                        coverInputMode === 'ai'
                          ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-sm'
                          : 'text-purple-600 dark:text-purple-400'
                      }`}
                    >
                      <Sparkles className="w-3 h-3 inline mr-1" /> Gerar com IA
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                  <div className="md:col-span-2 space-y-3">
                    {coverInputMode === 'url' && (
                      <div className="space-y-1">
                        <Label className="text-xs text-slate-600 dark:text-slate-400">
                          Cole a URL da Imagem de Capa
                        </Label>
                        <Input
                          value={courseCover}
                          onChange={(e) => setCourseCover(e.target.value)}
                          placeholder="https://..."
                          className="h-9 text-xs"
                        />
                      </div>
                    )}

                    {coverInputMode === 'upload' && (
                      <div className="space-y-1">
                        <Label className="text-xs text-slate-600 dark:text-slate-400">
                          Selecione o arquivo de imagem do seu dispositivo
                        </Label>
                        <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg p-3 text-center hover:bg-slate-100/50 dark:hover:bg-slate-800/50 transition cursor-pointer relative">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleFileUpload(e, setCourseCover)}
                            className="absolute inset-0 opacity-0 cursor-pointer"
                          />
                          <Upload className="w-5 h-5 mx-auto text-slate-400 mb-1" />
                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            Clique ou arraste a imagem de capa aqui
                          </p>
                          <span className="text-[10px] text-slate-400">PNG, JPG, WEBP até 5MB</span>
                        </div>
                      </div>
                    )}

                    {coverInputMode === 'ai' && (
                      <div className="space-y-2 p-3 bg-purple-50/50 dark:bg-purple-950/30 rounded-lg border border-purple-200/50 dark:border-purple-800/40">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-pink-500" />
                          <span className="text-xs font-semibold text-purple-900 dark:text-purple-200">
                            Gerador Turbo IA de Capa
                          </span>
                        </div>
                        <Input
                          value={coverAiPrompt}
                          onChange={(e) => setCoverAiPrompt(e.target.value)}
                          placeholder="Ex: Sala de aula moderna de informática, foco, tecnologia..."
                          className="h-8 text-xs bg-white dark:bg-slate-900"
                        />
                        <Button
                          type="button"
                          size="sm"
                          disabled={loadingAi === 'cover'}
                          onClick={() => handleGenerateAI('cover', setCourseCover, coverAiPrompt)}
                          className="w-full text-xs bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold hover:opacity-90"
                        >
                          {loadingAi === 'cover' ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 mr-1 animate-spin" /> Gerando Capa
                              com IA...
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3.5 h-3.5 mr-1" /> Gerar Capa 16:9
                            </>
                          )}
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Preview 16:9 */}
                  <div className="space-y-1">
                    <Label className="text-xs text-slate-500 flex items-center gap-1">
                      <Eye className="w-3 h-3" /> Preview Capa (16:9)
                    </Label>
                    <div className="relative aspect-video w-full rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-900/50 shadow-inner group">
                      {courseCover ? (
                        <img
                          src={courseCover}
                          alt="Preview Capa"
                          className="w-full h-full object-cover transition duration-300 group-hover:scale-105"
                          onError={(e) => {
                            ;(e.target as HTMLImageElement).src =
                              'https://img.usecurling.com/p/1280/720?q=computer%20workspace'
                          }}
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full text-xs text-slate-400">
                          Sem capa
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-2">
                        <span className="text-[10px] text-white/90 font-medium truncate">
                          {effectiveSettings?.title || 'Curso'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sugestão de Identidade Visual da Trilha */}
              <div className="p-3.5 rounded-xl border border-purple-200 dark:border-purple-800/60 bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-transparent flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-xs shrink-0 font-bold"
                    style={{ backgroundColor: suggestedTrack.accent }}
                  >
                    ✨
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-slate-900 dark:text-slate-100">
                        Identidade da Trilha Sugerida:
                      </span>
                      <Badge
                        variant="secondary"
                        className="text-[10px] font-bold"
                        style={{
                          backgroundColor: `${suggestedTrack.accent}20`,
                          color: suggestedTrack.accent,
                          borderColor: `${suggestedTrack.accent}40`,
                        }}
                      >
                        {suggestedTrack.name}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      Par recomendado:{' '}
                      <strong className="font-semibold">
                        {suggestedTrack.accentName} ({suggestedTrack.accent})
                      </strong>{' '}
                      + <strong className="font-semibold">{suggestedTrack.font}</strong>
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  size="sm"
                  onClick={handleApplyTrackIdentity}
                  className="rounded-xl font-bold text-xs shadow-xs text-white hover:opacity-95 shrink-0"
                  style={{ backgroundColor: suggestedTrack.accent }}
                >
                  <Sparkles className="w-3.5 h-3.5 mr-1.5" />✨ Identidade da Trilha
                </Button>
              </div>

              {/* 2. Cor de Destaque & Fonte */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Cor de Destaque */}
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 space-y-3">
                  <div>
                    <Label className="text-sm font-bold text-slate-800 dark:text-slate-200">
                      Cor de Destaque
                    </Label>
                    <p className="text-xs text-slate-500">
                      Aplicada aos botões, barras de progresso finas de 3px e detalhes do curso
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="w-10 h-10 rounded-lg cursor-pointer border border-slate-300 dark:border-slate-700 p-0.5 bg-white dark:bg-slate-800"
                    />
                    <Input
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      placeholder="#ec4899"
                      className="font-mono text-xs uppercase h-9 w-32"
                    />
                    <div
                      className="flex-1 h-9 rounded-lg flex items-center justify-center text-xs font-bold text-white shadow-sm"
                      style={{ backgroundColor: accentColor }}
                    >
                      Amostra
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {PRESET_ACCENTS.map((item) => (
                      <button
                        key={item.hex}
                        type="button"
                        onClick={() => setAccentColor(item.hex)}
                        className={`text-[11px] px-2 py-0.5 rounded-md border flex items-center gap-1 transition ${
                          accentColor.toLowerCase() === item.hex.toLowerCase()
                            ? 'border-slate-900 dark:border-white font-bold'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full inline-block"
                          style={{ backgroundColor: item.hex }}
                        />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Seletor de Fonte */}
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 space-y-3">
                  <div>
                    <Label className="text-sm font-bold text-slate-800 dark:text-slate-200">
                      Fonte do Curso
                    </Label>
                    <p className="text-xs text-slate-500">
                      Tipografia aplicada na home do curso e cabeçalhos
                    </p>
                  </div>
                  <select
                    value={fontFamily}
                    onChange={(e) => setFontFamily(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {FONT_OPTIONS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                  <div
                    className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-700 dark:text-slate-300"
                    style={{
                      fontFamily:
                        FONT_OPTIONS.find((f) => f.id === fontFamily)?.font ||
                        "'Quicksand', sans-serif",
                    }}
                  >
                    <p className="font-bold text-sm mb-0.5">Pré-visualização da Tipografia</p>
                    <p className="text-xs opacity-90">
                      O rápido desenvolvimento exige foco, rotina digital e tecnologia de ponta.
                    </p>
                  </div>
                </div>
              </div>

              {/* 3. Fundo da Página (Cor de Fundo + Imagem de Fundo + Cor do Texto) */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 space-y-4">
                <div>
                  <Label className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    Customização de Fundo & Cores da Página
                  </Label>
                  <p className="text-xs text-slate-500">
                    Defina cor de fundo, imagem com transparência e contraste do texto
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Cor de Fundo */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Cor de Fundo da Página
                    </Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={pageBgColor}
                        onChange={(e) => setPageBgColor(e.target.value)}
                        className="w-8 h-8 rounded-lg cursor-pointer border border-slate-300 dark:border-slate-700 p-0.5"
                      />
                      <Input
                        value={pageBgColor}
                        onChange={(e) => setPageBgColor(e.target.value)}
                        placeholder="#ffffff"
                        className="font-mono text-xs uppercase h-8"
                      />
                    </div>
                  </div>

                  {/* Cor do Texto da Página */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Cor do Texto da Página
                    </Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={pageTextColor}
                        onChange={(e) => setPageTextColor(e.target.value)}
                        className="w-8 h-8 rounded-lg cursor-pointer border border-slate-300 dark:border-slate-700 p-0.5"
                      />
                      <Input
                        value={pageTextColor}
                        onChange={(e) => setPageTextColor(e.target.value)}
                        placeholder="#0f172a"
                        className="font-mono text-xs uppercase h-8"
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 italic">
                      "Escolha a cor do texto que melhor contrasta com seu fundo."
                    </p>
                  </div>
                </div>

                {/* Imagem de Fundo da Página */}
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Imagem de Fundo da Página
                      </Label>
                      <p className="text-[11px] text-slate-500 italic">
                        "A imagem de fundo será aplicada sobre a cor de fundo selecionada.
                        Recomendamos usar imagens sutis ou com transparência."
                      </p>
                    </div>
                    <div className="flex items-center gap-1 bg-slate-200 dark:bg-slate-800 p-0.5 rounded-lg text-xs">
                      <button
                        type="button"
                        onClick={() => setBgInputMode('url')}
                        className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                          bgInputMode === 'url'
                            ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <Link2 className="w-2.5 h-2.5 inline mr-1" /> URL
                      </button>
                      <button
                        type="button"
                        onClick={() => setBgInputMode('upload')}
                        className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                          bgInputMode === 'upload'
                            ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <Upload className="w-2.5 h-2.5 inline mr-1" /> Upload
                      </button>
                      <button
                        type="button"
                        onClick={() => setBgInputMode('ai')}
                        className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                          bgInputMode === 'ai'
                            ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-sm'
                            : 'text-purple-600 dark:text-purple-400'
                        }`}
                      >
                        <Sparkles className="w-2.5 h-2.5 inline mr-1" /> IA
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
                    <div className="md:col-span-2">
                      {bgInputMode === 'url' && (
                        <div className="flex items-center gap-2">
                          <Input
                            value={pageBgImage}
                            onChange={(e) => setPageBgImage(e.target.value)}
                            placeholder="https://... (ou deixe vazio para fundo liso)"
                            className="h-8 text-xs flex-1"
                          />
                          {pageBgImage && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setPageBgImage('')}
                              className="h-8 text-xs text-slate-400 hover:text-red-500"
                            >
                              Remover
                            </Button>
                          )}
                        </div>
                      )}

                      {bgInputMode === 'upload' && (
                        <div className="border border-dashed border-slate-300 dark:border-slate-700 rounded-lg p-2 text-center relative cursor-pointer hover:bg-slate-100/50 dark:hover:bg-slate-800/50">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleFileUpload(e, setPageBgImage)}
                            className="absolute inset-0 opacity-0 cursor-pointer"
                          />
                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            Selecionar imagem de fundo sutil
                          </p>
                        </div>
                      )}

                      {bgInputMode === 'ai' && (
                        <div className="flex gap-2">
                          <Input
                            value={bgAiPrompt}
                            onChange={(e) => setBgAiPrompt(e.target.value)}
                            placeholder="Textura sutil geométrica abstrata..."
                            className="h-8 text-xs flex-1"
                          />
                          <Button
                            type="button"
                            size="sm"
                            disabled={loadingAi === 'background'}
                            onClick={() =>
                              handleGenerateAI('background', setPageBgImage, bgAiPrompt)
                            }
                            className="h-8 text-xs bg-purple-600 hover:bg-purple-700 text-white"
                          >
                            {loadingAi === 'background' ? (
                              <RefreshCw className="w-3 h-3 animate-spin" />
                            ) : (
                              'Gerar'
                            )}
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Preview do fundo com texto sobreposto */}
                    <div
                      className="h-14 rounded-lg border border-slate-300 dark:border-slate-700 flex items-center justify-center text-xs font-semibold shadow-inner overflow-hidden relative"
                      style={{
                        backgroundColor: pageBgColor,
                        backgroundImage: pageBgImage ? `url(${pageBgImage})` : 'none',
                        backgroundSize: 'cover',
                        color: pageTextColor,
                      }}
                    >
                      <div className="absolute inset-0 bg-white/20 dark:bg-black/20" />
                      <span className="relative z-10 px-2 text-center text-[11px]">
                        Contraste do texto sobre o fundo
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. Estilo do Título dos Módulos & Imagem de Banner */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 space-y-4">
                <div>
                  <Label className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    Estilo do Título dos Módulos
                  </Label>
                  <p className="text-xs text-slate-500">
                    Escolha a apresentação visual do cabeçalho de cada módulo na grade
                  </p>
                </div>

                <RadioGroup
                  value={moduleTitleStyle}
                  onValueChange={(val: 'text' | 'banner') => setModuleTitleStyle(val)}
                  className="grid grid-cols-1 md:grid-cols-2 gap-3"
                >
                  <label
                    htmlFor="style-text"
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
                      moduleTitleStyle === 'text'
                        ? 'border-purple-600 bg-purple-50/60 dark:bg-purple-950/40 ring-1 ring-purple-600'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <RadioGroupItem value="text" id="style-text" className="mt-0.5" />
                    <div className="space-y-1">
                      <div className="font-semibold text-xs text-slate-900 dark:text-slate-100">
                        Apenas Texto
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        "Título simples sem imagem de fundo"
                      </div>
                    </div>
                  </label>

                  <label
                    htmlFor="style-banner"
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
                      moduleTitleStyle === 'banner'
                        ? 'border-purple-600 bg-purple-50/60 dark:bg-purple-950/40 ring-1 ring-purple-600'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <RadioGroupItem value="banner" id="style-banner" className="mt-0.5" />
                    <div className="space-y-1">
                      <div className="font-semibold text-xs text-slate-900 dark:text-slate-100">
                        Banner (Texto + Imagem de Fundo)
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        "Título com imagem de fundo e efeito de gradiente"
                      </div>
                    </div>
                  </label>
                </RadioGroup>

                {/* Imagem de Fundo do Banner */}
                {moduleTitleStyle === 'banner' && (
                  <div className="p-3 rounded-lg border border-purple-200 dark:border-purple-900/50 bg-white dark:bg-slate-950 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          Imagem de Fundo do Banner
                        </Label>
                        <p className="text-[11px] text-slate-500 italic">
                          "Esta imagem será usada nos banners de todos os módulos"
                        </p>
                      </div>
                      <div className="flex items-center gap-1 bg-slate-200 dark:bg-slate-800 p-0.5 rounded-lg text-xs">
                        <button
                          type="button"
                          onClick={() => setBannerInputMode('url')}
                          className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                            bannerInputMode === 'url'
                              ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <Link2 className="w-2.5 h-2.5 inline mr-1" /> URL
                        </button>
                        <button
                          type="button"
                          onClick={() => setBannerInputMode('upload')}
                          className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                            bannerInputMode === 'upload'
                              ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <Upload className="w-2.5 h-2.5 inline mr-1" /> Upload
                        </button>
                        <button
                          type="button"
                          onClick={() => setBannerInputMode('ai')}
                          className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                            bannerInputMode === 'ai'
                              ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-sm'
                              : 'text-purple-600 dark:text-purple-400'
                          }`}
                        >
                          <Sparkles className="w-2.5 h-2.5 inline mr-1" /> IA
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
                      <div className="md:col-span-2">
                        {bannerInputMode === 'url' && (
                          <Input
                            value={moduleBannerImage}
                            onChange={(e) => setModuleBannerImage(e.target.value)}
                            placeholder="https://..."
                            className="h-8 text-xs"
                          />
                        )}
                        {bannerInputMode === 'upload' && (
                          <div className="border border-dashed border-slate-300 dark:border-slate-700 rounded-lg p-2 text-center relative cursor-pointer hover:bg-slate-100/50">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleFileUpload(e, setModuleBannerImage)}
                              className="absolute inset-0 opacity-0 cursor-pointer"
                            />
                            <p className="text-xs text-slate-600 dark:text-slate-400">
                              Upload de imagem panorâmica de banner
                            </p>
                          </div>
                        )}
                        {bannerInputMode === 'ai' && (
                          <div className="flex gap-2">
                            <Input
                              value={bannerAiPrompt}
                              onChange={(e) => setBannerAiPrompt(e.target.value)}
                              placeholder="Gradiente tecnológico panorâmico..."
                              className="h-8 text-xs flex-1"
                            />
                            <Button
                              type="button"
                              size="sm"
                              disabled={loadingAi === 'module_banner'}
                              onClick={() =>
                                handleGenerateAI(
                                  'module_banner',
                                  setModuleBannerImage,
                                  bannerAiPrompt,
                                )
                              }
                              className="h-8 text-xs bg-purple-600 hover:bg-purple-700 text-white"
                            >
                              {loadingAi === 'module_banner' ? (
                                <RefreshCw className="w-3 h-3 animate-spin" />
                              ) : (
                                'Gerar'
                              )}
                            </Button>
                          </div>
                        )}
                      </div>

                      {/* Preview do banner de módulo */}
                      <div
                        className="h-16 rounded-lg relative overflow-hidden border border-slate-200 dark:border-slate-700 flex items-center px-3"
                        style={{
                          backgroundImage: `url(${moduleBannerImage})`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        }}
                      >
                        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/50 to-transparent" />
                        <div className="relative z-10 text-white">
                          <span className="text-[10px] uppercase tracking-wider text-pink-400 font-bold">
                            Módulo 01
                          </span>
                          <p className="text-xs font-bold leading-tight">Exemplo com Banner</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* ============================================================== */}
            {/* ABA 2: NAVEGAÇÃO                                               */}
            {/* ============================================================== */}
            <TabsContent value="navigation" className="mt-0 space-y-5 focus-visible:outline-none">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 space-y-4">
                <div>
                  <Label className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    Regra de Progressão dos Alunos
                  </Label>
                  <p className="text-xs text-slate-500">
                    Defina se as aulas são liberadas livremente ou se exigem conclusão anterior
                  </p>
                </div>

                <RadioGroup
                  value={progressionMode}
                  onValueChange={(val: 'free' | 'sequential') => setProgressionMode(val)}
                  className="grid grid-cols-1 md:grid-cols-2 gap-3"
                >
                  <label
                    htmlFor="prog-free"
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
                      progressionMode === 'free'
                        ? 'border-purple-600 bg-purple-50/60 dark:bg-purple-950/40 ring-1 ring-purple-600'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <RadioGroupItem value="free" id="prog-free" className="mt-0.5" />
                    <div>
                      <div className="font-semibold text-xs text-slate-900 dark:text-slate-100">
                        Navegação Livre
                      </div>
                      <p className="text-[11px] text-slate-500">
                        O aluno pode pular para qualquer aula ou módulo a qualquer momento sem
                        bloqueios.
                      </p>
                    </div>
                  </label>

                  <label
                    htmlFor="prog-sequential"
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
                      progressionMode === 'sequential'
                        ? 'border-purple-600 bg-purple-50/60 dark:bg-purple-950/40 ring-1 ring-purple-600'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <RadioGroupItem value="sequential" id="prog-sequential" className="mt-0.5" />
                    <div>
                      <div className="font-semibold text-xs text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <span>Ordem Sequencial</span>
                        <Badge
                          variant="outline"
                          className="text-[10px] py-0 border-pink-400 text-pink-600"
                        >
                          Recomendado
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Bloqueia a próxima aula até que o aluno conclua a aula anterior (garante
                        retenção pedagógica).
                      </p>
                    </div>
                  </label>
                </RadioGroup>
              </div>

              {/* Toggles de Navegação */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 space-y-4">
                <Label className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  Elementos de Controle de Navegação
                </Label>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div>
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        Mostrar Barra de Progresso Geral
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Exibe a barra de 3px e porcentagem de avanço no topo da sala de aula
                      </p>
                    </div>
                    <Switch checked={showProgressBar} onCheckedChange={setShowProgressBar} />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div>
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        Mostrar Durações das Aulas
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Exibe o tempo estimado (ex: "15 min") em cada item da listagem
                      </p>
                    </div>
                    <Switch checked={showDurations} onCheckedChange={setShowDurations} />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div>
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        Botão "Próximo Módulo" no Player
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Permite saltar direto para o próximo módulo ao finalizar a última aula
                      </p>
                    </div>
                    <Switch
                      checked={showNextModuleButton}
                      onCheckedChange={setShowNextModuleButton}
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* ============================================================== */}
            {/* ABA 3: LAYOUT                                                  */}
            {/* ============================================================== */}
            <TabsContent value="layout" className="mt-0 space-y-5 focus-visible:outline-none">
              {/* Densidade */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 space-y-4">
                <div>
                  <Label className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    Densidade da Home do Curso
                  </Label>
                  <p className="text-xs text-slate-500">
                    Ajuste o espaçamento dos cards de módulos e aulas na tela
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDensity('comfortable')}
                    className={`p-3.5 rounded-xl border text-left transition ${
                      density === 'comfortable'
                        ? 'border-purple-600 bg-purple-50/60 dark:bg-purple-950/40 ring-1 ring-purple-600'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1">
                      Confortável (Padrão)
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Espaçamento amplo, perfeito para foco e telas grandes
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDensity('compact')}
                    className={`p-3.5 rounded-xl border text-left transition ${
                      density === 'compact'
                        ? 'border-purple-600 bg-purple-50/60 dark:bg-purple-950/40 ring-1 ring-purple-600'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1">
                      Compacta (Densa)
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Mais itens visíveis sem precisar rolar tanto a página
                    </p>
                  </button>
                </div>
              </div>

              {/* Estatísticas e Seções */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 space-y-4">
                <Label className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  Exibição de Seções & Estatísticas
                </Label>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div>
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        Exibir Bloco de Estatísticas do Curso
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Contador de horas (6h), módulos (11), aulas práticas (24) e certificado
                      </p>
                    </div>
                    <Switch checked={showStats} onCheckedChange={setShowStats} />
                  </div>

                  <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Ordem das Seções na Home
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Estrutura recomendada para a melhor jornada de aprendizado do aluno
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                      <div className="p-2 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-300 text-center">
                        1. Continuar Aula
                      </div>
                      <div className="p-2 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-300 text-center">
                        2. Grade de Módulos
                      </div>
                      <div className="p-2 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-300 text-center">
                        3. Bônus Exclusivos
                      </div>
                      <div className="p-2 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-300 text-center">
                        4. O Que Está Incluso
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* ============================================================== */}
            {/* ABA 4: ADD-ONS (Toggles funcionais solicitados)                */}
            {/* ============================================================== */}
            <TabsContent value="addons" className="mt-0 space-y-4 focus-visible:outline-none">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 space-y-3">
                <div>
                  <Label className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    Recursos Interativos & IA do Curso
                  </Label>
                  <p className="text-xs text-slate-500">
                    Ative ou desative ferramentas na barra de ação da home do curso e no player
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  {/* Mapa Mental */}
                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <span>🗺️ Habilitar Mapa Mental</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Árvore sinóptica interativa de conceitos
                      </p>
                    </div>
                    <Switch checked={enableMindmap} onCheckedChange={setEnableMindmap} />
                  </div>

                  {/* MagicCast */}
                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <span>🎙️ Habilitar MagicCast</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Podcast pedagógico em áudio com IA
                      </p>
                    </div>
                    <Switch checked={enableMagiccast} onCheckedChange={setEnableMagiccast} />
                  </div>

                  {/* MagicVideo */}
                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <span>🎬 Habilitar MagicVideo</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Vídeo-resumos e roteiros automatizados
                      </p>
                    </div>
                    <Switch checked={enableMagicvideo} onCheckedChange={setEnableMagicvideo} />
                  </div>

                  {/* Enquetes */}
                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <span>📊 Habilitar Enquetes</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Votações e perguntas interativas por aula
                      </p>
                    </div>
                    <Switch checked={enablePolls} onCheckedChange={setEnablePolls} />
                  </div>

                  {/* Quiz */}
                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <span>📝 Habilitar Quiz</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Avaliações de múltipla escolha com pontuação
                      </p>
                    </div>
                    <Switch checked={enableQuiz} onCheckedChange={setEnableQuiz} />
                  </div>

                  {/* Certificado */}
                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <span>🎓 Habilitar Certificado</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Emissão de certificado oficial em PDF com QR Code
                      </p>
                    </div>
                    <Switch checked={enableCertificate} onCheckedChange={setEnableCertificate} />
                  </div>
                </div>
              </div>

              {/* SEÇÃO: 🎨 Tipos de Blocos habilitados (19 toggles em 6 categorias) */}
              <div className="p-4 rounded-xl border border-purple-200 dark:border-purple-900/60 bg-white dark:bg-slate-950 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Label className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <span>🎨 Tipos de Blocos habilitados</span>
                      </Label>
                      <Badge
                        variant="secondary"
                        className="text-[10px] font-bold bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800"
                      >
                        {activeBlocksCount} de 19 ativos
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Controle quais elementos didáticos ficam visíveis e podem ser criados pelos
                      autores no MagicAuthor.
                    </p>
                  </div>

                  {/* Botões mestres */}
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleAllBlocks(true)}
                      className="h-7 px-2.5 text-[11px] font-semibold rounded-lg hover:bg-purple-50 dark:hover:bg-purple-950/40 text-purple-600 dark:text-purple-300 border-purple-200 dark:border-purple-800"
                    >
                      Habilitar todos
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleAllBlocks(false)}
                      className="h-7 px-2.5 text-[11px] font-semibold rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
                    >
                      Desabilitar todos
                    </Button>
                  </div>
                </div>

                {/* Aviso inline quando o usuário tenta desabilitar o último tipo */}
                {blocksWarning && (
                  <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs flex items-center gap-2 animate-in fade-in">
                    <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <span>{blocksWarning}</span>
                  </div>
                )}

                {loadingBlocksConfig ? (
                  <div className="py-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin text-purple-600" />
                    Carregando configuração de blocos...
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Categoria 1: IA (Inteligência Artificial) */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-fuchsia-600 dark:text-fuchsia-400">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Inteligência Artificial (IA)</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                              ✨ Gerar Texto com IA
                            </span>
                            <p className="text-[10px] text-slate-500">
                              Parágrafos e sínteses didáticas automáticas
                            </p>
                          </div>
                          <Switch
                            checked={enabledBlocks.magic_ai_text}
                            onCheckedChange={(val) => handleToggleBlock('magic_ai_text', val)}
                          />
                        </div>
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                              🤖 Tópicos Automáticos
                            </span>
                            <p className="text-[10px] text-slate-500">
                              Divisão e tópicos pedagógicos gerados por IA
                            </p>
                          </div>
                          <Switch
                            checked={enabledBlocks.magic_ai_topics}
                            onCheckedChange={(val) => handleToggleBlock('magic_ai_topics', val)}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Categoria 2: Texto */}
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
                        <Type className="w-3.5 h-3.5" />
                        <span>Texto & Tipografia</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              ¶ Parágrafo
                            </span>
                            <p className="text-[10px] text-slate-500">
                              Texto corrido e orientações teóricas
                            </p>
                          </div>
                          <Switch
                            checked={enabledBlocks.paragraph}
                            onCheckedChange={(val) => handleToggleBlock('paragraph', val)}
                          />
                        </div>
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              H Título / Subtítulo
                            </span>
                            <p className="text-[10px] text-slate-500">
                              Cabeçalhos hierárquicos H1, H2 e H3
                            </p>
                          </div>
                          <Switch
                            checked={enabledBlocks.heading}
                            onCheckedChange={(val) => handleToggleBlock('heading', val)}
                          />
                        </div>
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              💬 Citação em Destaque
                            </span>
                            <p className="text-[10px] text-slate-500">
                              Blockquote estilizado com autor e método
                            </p>
                          </div>
                          <Switch
                            checked={enabledBlocks.quote}
                            onCheckedChange={(val) => handleToggleBlock('quote', val)}
                          />
                        </div>
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              📋 Lista com Marcadores / Numerada
                            </span>
                            <p className="text-[10px] text-slate-500">
                              Passo a passo sequencial e bullets
                            </p>
                          </div>
                          <Switch
                            checked={enabledBlocks.list}
                            onCheckedChange={(val) => handleToggleBlock('list', val)}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Categoria 3: Divisores */}
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400">
                        <MoveVertical className="w-3.5 h-3.5" />
                        <span>Divisores & Espaçamento</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              ─ Linha Simples
                            </span>
                            <p className="text-[10px] text-slate-500">Linha divisória sutil</p>
                          </div>
                          <Switch
                            checked={enabledBlocks.divider}
                            onCheckedChange={(val) => handleToggleBlock('divider', val)}
                          />
                        </div>
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              ↕️ Espaçador Vertical
                            </span>
                            <p className="text-[10px] text-slate-500">Respiro ajustável</p>
                          </div>
                          <Switch
                            checked={enabledBlocks.spacer}
                            onCheckedChange={(val) => handleToggleBlock('spacer', val)}
                          />
                        </div>
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              🔖 Divisor com Título
                            </span>
                            <p className="text-[10px] text-slate-500">Linha com etiqueta</p>
                          </div>
                          <Switch
                            checked={enabledBlocks.divider_title}
                            onCheckedChange={(val) => handleToggleBlock('divider_title', val)}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Categoria 4: Mídias */}
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-pink-600 dark:text-pink-400">
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>Mídias & Recursos Visuais</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              🖼️ Imagem
                            </span>
                            <p className="text-[10px] text-slate-500">Foto ou infográfico</p>
                          </div>
                          <Switch
                            checked={enabledBlocks.image}
                            onCheckedChange={(val) => handleToggleBlock('image', val)}
                          />
                        </div>
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              🎬 Vídeo / YouTube
                            </span>
                            <p className="text-[10px] text-slate-500">Player integrado</p>
                          </div>
                          <Switch
                            checked={enabledBlocks.video}
                            onCheckedChange={(val) => handleToggleBlock('video', val)}
                          />
                        </div>
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              🎙️ Áudio / Podcast
                            </span>
                            <p className="text-[10px] text-slate-500">Narração ou MP3</p>
                          </div>
                          <Switch
                            checked={enabledBlocks.audio}
                            onCheckedChange={(val) => handleToggleBlock('audio', val)}
                          />
                        </div>
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              📸 Galeria de Fotos
                            </span>
                            <p className="text-[10px] text-slate-500">Grid de imagens</p>
                          </div>
                          <Switch
                            checked={enabledBlocks.gallery}
                            onCheckedChange={(val) => handleToggleBlock('gallery', val)}
                          />
                        </div>
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              🔗 Embed Geral
                            </span>
                            <p className="text-[10px] text-slate-500">iFrame externo</p>
                          </div>
                          <Switch
                            checked={enabledBlocks.embed}
                            onCheckedChange={(val) => handleToggleBlock('embed', val)}
                          />
                        </div>
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              🎠 Carrossel de Slides
                            </span>
                            <p className="text-[10px] text-slate-500">Slides navegáveis</p>
                          </div>
                          <Switch
                            checked={enabledBlocks.carousel}
                            onCheckedChange={(val) => handleToggleBlock('carousel', val)}
                          />
                        </div>
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 col-span-1 sm:col-span-2 md:col-span-3">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              ✨ MagicVideo com Avatar IA
                            </span>
                            <p className="text-[10px] text-slate-500">
                              Apresentação interativa com narração sintética
                            </p>
                          </div>
                          <Switch
                            checked={enabledBlocks.magicvideo}
                            onCheckedChange={(val) => handleToggleBlock('magicvideo', val)}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Categoria 5: Interações */}
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Interações & Engajamento</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              📊 Enquete Interativa
                            </span>
                            <p className="text-[10px] text-slate-500">Votação em tempo real</p>
                          </div>
                          <Switch
                            checked={enabledBlocks.poll}
                            onCheckedChange={(val) => handleToggleBlock('poll', val)}
                          />
                        </div>
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              💡 Aviso / Callout
                            </span>
                            <p className="text-[10px] text-slate-500">
                              Card info, alerta ou sucesso
                            </p>
                          </div>
                          <Switch
                            checked={enabledBlocks.callout}
                            onCheckedChange={(val) => handleToggleBlock('callout', val)}
                          />
                        </div>
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              🎯 Botão CTA
                            </span>
                            <p className="text-[10px] text-slate-500">Chamada para ação externa</p>
                          </div>
                          <Switch
                            checked={enabledBlocks.cta}
                            onCheckedChange={(val) => handleToggleBlock('cta', val)}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Categoria 6: Avaliações */}
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-purple-600 dark:text-purple-400">
                        <GraduationCap className="w-3.5 h-3.5" />
                        <span>Avaliações & Entregas</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              📝 Quiz da Aula
                            </span>
                            <p className="text-[10px] text-slate-500">
                              Múltipla escolha com feedback e XP
                            </p>
                          </div>
                          <Switch
                            checked={enabledBlocks.quiz}
                            onCheckedChange={(val) => handleToggleBlock('quiz', val)}
                          />
                        </div>
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              📤 Tarefa / Entrega Prática
                            </span>
                            <p className="text-[10px] text-slate-500">
                              Submissão de texto/link pelo aluno com nota
                            </p>
                          </div>
                          <Switch
                            checked={enabledBlocks.assignment}
                            onCheckedChange={(val) => handleToggleBlock('assignment', val)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* ============================================================== */}
            {/* ABA CONTEÚDO AVANÇADO (SOMENTE Admin Master) */}
            {/* ============================================================== */}
            {isMasterAdmin && (
              <TabsContent
                value="advanced_content"
                className="mt-0 space-y-4 focus-visible:outline-none"
              >
                <CourseContentBlocksEditor
                  blocks={courseContentBlocks}
                  onChange={setCourseContentBlocks}
                  disabled={saving}
                />
              </TabsContent>
            )}
          </div>
        </Tabs>

        {/* Diálogo de confirmação para substituição de capa do curso */}
        <Dialog open={coverConfirmOpen} onOpenChange={(v) => !v && handleRejectCoverOverwrite()}>
          <DialogContent className="max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 p-6 bg-white dark:bg-slate-900 shadow-2xl">
            <DialogHeader className="space-y-2 text-left">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-300">
                  <Sparkles className="w-5 h-5" />
                </span>
                <DialogTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Substituir Capa do Curso?
                </DialogTitle>
              </div>
              <DialogDescription className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Deseja substituir a capa atual do curso pela capa sugerida pelo tema{' '}
                <strong>"{pendingTheme?.name}"</strong>? Se recusado, a capa atual será mantida
                intacta e apenas as cores, tipografia, fundo e banners serão atualizados.
              </DialogDescription>
            </DialogHeader>

            {/* Prévia da capa sugerida */}
            {pendingTheme?.suggestedCover && (
              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 aspect-video relative my-1">
                <img
                  src={pendingTheme.suggestedCover}
                  alt={pendingTheme.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-2.5">
                  <span className="text-[11px] font-semibold text-white drop-shadow-sm">
                    Capa sugerida para {pendingTheme.name}
                  </span>
                </div>
              </div>
            )}

            <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRejectCoverOverwrite}
                className="text-xs font-semibold rounded-xl"
              >
                Manter Capa Atual
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleConfirmCoverOverwrite}
                className="text-xs font-semibold rounded-xl bg-purple-600 hover:bg-purple-700 text-white shadow-sm"
              >
                Substituir Capa
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Rodapé com Ações */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: accentColor || '#ec4899' }}
            />
            <span className="text-xs text-slate-500">
              Tema ativo: <strong>{fontFamily}</strong> • <strong>{accentColor}</strong>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={saving}
              className="text-xs"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSubmit}
              disabled={saving}
              className="text-xs font-semibold text-white shadow-md hover:opacity-95"
              style={{
                backgroundColor: accentColor || '#ec4899',
              }}
            >
              {saving ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Salvando...
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5 mr-1.5" /> Salvar Configurações
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
