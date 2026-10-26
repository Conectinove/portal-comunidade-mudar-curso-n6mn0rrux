import { useState, useEffect, useMemo, useRef } from 'react'
import {
  HelpCircle,
  BarChart3,
  BookOpen,
  Share2,
  ExternalLink,
  Search,
  Plus,
  Check,
  Globe,
  Award,
  Layers,
  Sparkles,
  Link as LinkIcon,
  Image as ImageIcon,
  Upload,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { listQuizzes, listCourses, listNpsSurveys } from '@/services/community'
import type {
  PostBlockItem,
  QuizRecord,
  CourseRecord,
  NpsSurveyRecord,
  PostBlockIframeToolConfig,
} from '@/types/community'

export interface InteractiveBlockPickerProps {
  onInsertBlock: (block: PostBlockItem) => void
  className?: string
}

type TabCategory = 'todos' | 'imagem' | 'enquetes' | 'formularios' | 'indicacao' | 'cursos' | 'nps'

interface PresetIframeTool {
  id: string
  name: string
  domain: string
  icon: string
  defaultUrl: string
  description: string
  tool: PostBlockIframeToolConfig['tool']
}

const WHITELISTED_DOMAINS = [
  'ankiweb.net',
  'linkedin.com',
  'github.com',
  'drive.google.com',
  'docs.google.com',
]

const PRESET_IFRAME_TOOLS: PresetIframeTool[] = [
  {
    id: 'anki',
    name: 'Anki Web Flashcards',
    domain: 'ankiweb.net',
    icon: '📇',
    defaultUrl: 'https://ankiweb.net/shared/decks/',
    description: 'Decks de memorização ativa e repetição espaçada para concursos e informática.',
    tool: 'anki',
  },
  {
    id: 'linkedin',
    name: 'LinkedIn Post / Badge',
    domain: 'linkedin.com',
    icon: '💼',
    defaultUrl: 'https://www.linkedin.com/embed/feed/update/urn:li:share:0',
    description: 'Publicações de conquistas profissionais e certificações na rede corporativa.',
    tool: 'linkedin',
  },
  {
    id: 'github',
    name: 'GitHub Repositório & Gist',
    domain: 'github.com',
    icon: '🐙',
    defaultUrl: 'https://github.com',
    description: 'Códigos-fonte, exercícios práticos e portfólios técnicos de programação.',
    tool: 'github',
  },
  {
    id: 'gdrive',
    name: 'Google Drive Documento',
    domain: 'drive.google.com',
    icon: '📁',
    defaultUrl: 'https://drive.google.com/file/d/preview',
    description: 'Planilhas, apostilas e materiais complementares em PDF oficiais.',
    tool: 'gdrive',
  },
  {
    id: 'gslides',
    name: 'Google Slides Apresentação',
    domain: 'docs.google.com',
    icon: '📊',
    defaultUrl: 'https://docs.google.com/presentation/d/preview',
    description: 'Slides interativos das aulas magnas e seminários da semana.',
    tool: 'gslides',
  },
]

export function isDomainWhitelisted(url: string): boolean {
  try {
    const parsed = new URL(url.startsWith('http') ? url : `https://${url}`)
    const host = parsed.hostname.toLowerCase()
    return WHITELISTED_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`))
  } catch {
    return false
  }
}

export function InteractiveBlockPicker({
  onInsertBlock,
  className = '',
}: InteractiveBlockPickerProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<TabCategory>('todos')
  const [loading, setLoading] = useState(true)

  // Dados reais carregados do backend Skip Cloud
  const [quizzes, setQuizzes] = useState<QuizRecord[]>([])
  const [courses, setCourses] = useState<CourseRecord[]>([])
  const [npsSurveys, setNpsSurveys] = useState<NpsSurveyRecord[]>([])
  const [customIframeUrl, setCustomIframeUrl] = useState('')
  const [customIframeTitle, setCustomIframeTitle] = useState('')
  const [selectedIframeTool, setSelectedIframeTool] = useState<PresetIframeTool | null>(null)

  // Inserção de Imagem inline (Upload do computador ou URL)
  const [showImageInserter, setShowImageInserter] = useState(false)
  const [imageMode, setImageMode] = useState<'upload' | 'url'>('upload')
  const [imageBlockUrl, setImageBlockUrl] = useState('')
  const [imageBlockCaption, setImageBlockCaption] = useState('')
  const [imageBlockPreview, setImageBlockPreview] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let isMounted = true
    async function loadData() {
      setLoading(true)
      try {
        const [qRes, cRes, nRes] = await Promise.allSettled([
          listQuizzes(true),
          listCourses(),
          listNpsSurveys(false),
        ])

        if (!isMounted) return

        if (qRes.status === 'fulfilled') setQuizzes(qRes.value || [])
        if (cRes.status === 'fulfilled') setCourses(cRes.value || [])
        if (nRes.status === 'fulfilled') setNpsSurveys(nRes.value || [])
      } catch (err) {
        console.warn('Erro ao carregar itens para InteractiveBlockPicker:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    loadData()
    return () => {
      isMounted = false
    }
  }, [])

  // Contadores reais
  const counts = useMemo(() => {
    const enquetesCount = quizzes.length // quizzes atuam como enquetes e testes com contagem de votos
    const formulariosCount = npsSurveys.length + 1 // pesquisas NPS + formulário diagnóstico integrado
    const indicacaoCount = 2 // programa embaixador oficial + indicação amigo
    const coursesCount = courses.length // catálogo ~52 cursos
    const npsCount = npsSurveys.length
    const total =
      enquetesCount +
      formulariosCount +
      indicacaoCount +
      coursesCount +
      PRESET_IFRAME_TOOLS.length +
      1

    return {
      todos: total,
      imagem: 1,
      enquetes: enquetesCount,
      formularios: formulariosCount,
      indicacao: indicacaoCount,
      cursos: coursesCount,
      nps: npsCount,
    }
  }, [quizzes, courses, npsSurveys])

  // Filtragem unificada
  const filteredItems = useMemo(() => {
    const term = searchTerm.toLowerCase().trim()

    type UnifiedItem =
      | { kind: 'quiz'; data: QuizRecord; title: string; subtitle: string; badge: string }
      | { kind: 'course'; data: CourseRecord; title: string; subtitle: string; badge: string }
      | { kind: 'nps'; data: NpsSurveyRecord; title: string; subtitle: string; badge: string }
      | { kind: 'referral'; id: string; title: string; subtitle: string; badge: string }
      | { kind: 'form'; id: string; title: string; subtitle: string; badge: string }

    const list: UnifiedItem[] = []

    // 1. Quizzes/Enquetes
    if (selectedCategory === 'todos' || selectedCategory === 'enquetes') {
      quizzes.forEach((q) => {
        list.push({
          kind: 'quiz',
          data: q,
          title: q.title,
          subtitle: `${q.track || 'Geral'} · ${q.difficulty || 'Intermediário'} · ${q.xp_per_question ? `+${q.xp_per_question} XP/questão` : 'Enquete com votos'}`,
          badge: 'Enquete',
        })
      })
    }

    // 2. Cursos
    if (selectedCategory === 'todos' || selectedCategory === 'cursos') {
      courses.forEach((c) => {
        list.push({
          kind: 'course',
          data: c,
          title: c.title,
          subtitle: c.description
            ? c.description.slice(0, 85) + '...'
            : 'Formação profissional prática com certificado.',
          badge: 'Curso',
        })
      })
    }

    // 3. Pesquisas NPS
    if (
      selectedCategory === 'todos' ||
      selectedCategory === 'nps' ||
      selectedCategory === 'formularios'
    ) {
      npsSurveys.forEach((n) => {
        list.push({
          kind: 'nps',
          data: n,
          title: n.title,
          subtitle: n.question || 'Pesquisa de satisfação oficial com escala de 0 a 10.',
          badge: 'NPS',
        })
      })
    }

    // 4. Programa de Indicação
    if (selectedCategory === 'todos' || selectedCategory === 'indicacao') {
      list.push(
        {
          kind: 'referral',
          id: 'ref-ambassador',
          title: 'Programa Embaixador MudarCurso',
          subtitle:
            'Convide amigos com seu link exclusivo, acumule pontos e desbloqueie bolsas de estudo.',
          badge: 'Indicação',
        },
        {
          kind: 'referral',
          id: 'ref-friend',
          title: 'Bônus de Indicação Direta (R$ 50 OFF)',
          subtitle: 'Dê desconto na primeira mensalidade para seus indicados no Portal.',
          badge: 'Indicação',
        },
      )
    }

    // 5. Formulário Diagnóstico
    if (selectedCategory === 'todos' || selectedCategory === 'formularios') {
      list.push({
        kind: 'form',
        id: 'form-diagnostic',
        title: 'Diagnóstico Vocacional de Rotina & Estudos',
        subtitle: 'Questionário interativo para nivelamento de turmas e indicação de trilhas.',
        badge: 'Formulário',
      })
    }

    // 6. Blocos de Conteúdo Didático & Editorial (Texto, Estrutura, Mídias, CTA, Divisores)
    if (selectedCategory === 'todos' || selectedCategory === 'imagem') {
      list.unshift({
        kind: 'form' as any,
        id: 'block-image-action',
        title: '🖼 Inserir Imagem no Conteúdo',
        subtitle: 'Faça upload do computador ou cole uma URL externa para ilustrar sua publicação.',
        badge: 'Imagem',
      })
    }

    if (selectedCategory === 'todos') {
      list.unshift(
        {
          kind: 'form' as any,
          id: 'block-tpl-paragraph',
          title: '¶ Parágrafo de Texto',
          subtitle: 'Bloco de texto corrido explicativo com tipografia formatada.',
          badge: 'Texto',
        },
        {
          kind: 'form' as any,
          id: 'block-tpl-heading',
          title: '🔤 Subtítulo / Seção H2-H3',
          subtitle: 'Divisor de tópicos para hierarquizar a leitura do artigo.',
          badge: 'Texto',
        },
        {
          kind: 'form' as any,
          id: 'block-tpl-quote',
          title: '💬 Citação em Destaque',
          subtitle: 'Frase de impacto com linha lateral e menção ao autor.',
          badge: 'Texto',
        },
        {
          kind: 'form' as any,
          id: 'block-tpl-list',
          title: '📋 Lista de Itens Práticos',
          subtitle: 'Lista com marcadores ou passos didáticos sequenciais.',
          badge: 'Estrutura',
        },
        {
          kind: 'form' as any,
          id: 'block-tpl-cta',
          title: '⚡ Chamada para Ação (CTA)',
          subtitle: 'Card colorido com botão clicável para matrícula ou evento.',
          badge: 'CTA',
        },
        {
          kind: 'form' as any,
          id: 'block-tpl-divider',
          title: '➖ Divisor de Conteúdo',
          subtitle: 'Linha sutil para separar seções do conteúdo.',
          badge: 'Divisor',
        },
      )
    }

    if (!term) return list

    return list.filter(
      (item) =>
        item.title.toLowerCase().includes(term) ||
        item.subtitle.toLowerCase().includes(term) ||
        item.badge.toLowerCase().includes(term),
    )
  }, [quizzes, courses, npsSurveys, selectedCategory, searchTerm])

  // Ações de Inserção
  const handleInsertQuiz = (quiz: QuizRecord) => {
    const block: PostBlockItem = {
      id: `quiz-${Date.now()}-${quiz.id.slice(0, 6)}`,
      type: 'quiz',
      title: quiz.title,
      config: {
        quiz_id: quiz.id,
        poll_id: `poll-${quiz.id}`,
        title: quiz.title,
        description: quiz.description,
        track: quiz.track,
        difficulty: quiz.difficulty,
        xp_reward: (quiz.xp_per_question || 15) * 5,
      },
    }
    onInsertBlock(block)
    toast.success(`Enquete/Quiz "${quiz.title}" inserida com sucesso!`)
  }

  const handleInsertCourse = (course: CourseRecord) => {
    const block: PostBlockItem = {
      id: `course-${Date.now()}-${course.id.slice(0, 6)}`,
      type: 'course',
      title: course.title,
      config: {
        course_id: course.id,
        course_slug: course.slug,
        title: course.title,
        description: course.description,
        price: course.price,
        cover_image: course.course_cover,
        accent_color: course.accent_color || '#7C3AED',
      },
    }
    onInsertBlock(block)
    toast.success(`Card do curso "${course.title}" inserido!`)
  }

  const handleInsertNps = (survey: NpsSurveyRecord) => {
    const block: PostBlockItem = {
      id: `nps-${Date.now()}-${survey.id.slice(0, 6)}`,
      type: 'nps',
      title: survey.title,
      config: {
        survey_id: survey.id,
        title: survey.title,
        question: survey.question,
        category: survey.category,
        target_slug: survey.target_slug,
        avg_score: survey.avg_score || 9.5,
        responses_count: survey.responses_count || 20,
      },
    }
    onInsertBlock(block)
    toast.success(`Pesquisa NPS "${survey.title}" inserida!`)
  }

  const handleInsertReferral = (title: string, desc: string) => {
    const block: PostBlockItem = {
      id: `ref-${Date.now()}`,
      type: 'referral',
      title,
      config: {
        title,
        description: desc,
        reward_text: 'Ganhe +100 XP por amigo ativo e concorra a brindes',
        action_label: 'Pegar Meu Link de Indicação',
      },
    }
    onInsertBlock(block)
    toast.success('Widget de Indicação inserido!')
  }

  const handleInsertForm = (title: string, desc: string) => {
    const block: PostBlockItem = {
      id: `form-${Date.now()}`,
      type: 'nps', // reaproveita estrutura de formulário responsivo
      title,
      config: {
        title,
        question: 'Como você avalia sua rotina de estudos atual nesta semana?',
        category: 'geral',
        target_slug: 'diagnostico-vocacional',
        avg_score: 9.0,
      },
    }
    onInsertBlock(block)
    toast.success(`Formulário "${title}" inserido!`)
  }

  const handleSelectLocalImage = (file?: File) => {
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      toast.error('Formato não suportado. Use JPG, PNG, WebP ou GIF.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('A imagem deve ter no máximo 5MB.')
      return
    }

    const reader = new FileReader()
    reader.onload = (ev) => {
      const dataUri = ev.target?.result as string
      setImageBlockPreview(dataUri)
      setImageBlockUrl(dataUri)
    }
    reader.readAsDataURL(file)
  }

  const handleConfirmInsertImage = () => {
    const finalUrl = imageBlockUrl.trim()
    if (!finalUrl) {
      toast.error('Selecione um arquivo de imagem ou informe uma URL válida.')
      return
    }

    const block: PostBlockItem = {
      id: `img-${Date.now()}`,
      type: 'image',
      url: finalUrl,
      title: imageBlockCaption.trim() || 'Imagem incorporada',
      caption: imageBlockCaption.trim() || undefined,
      config: {
        url: finalUrl,
        caption: imageBlockCaption.trim() || undefined,
      },
    }

    onInsertBlock(block)
    toast.success('Bloco de imagem inserido no post! 🖼')
    setImageBlockUrl('')
    setImageBlockCaption('')
    setImageBlockPreview('')
    setShowImageInserter(false)
  }

  const handleInsertIframe = (toolDef?: PresetIframeTool) => {
    const tool = toolDef || selectedIframeTool
    const url = (tool ? customIframeUrl || tool.defaultUrl : customIframeUrl).trim()
    const title = customIframeTitle.trim() || (tool ? tool.name : 'Ferramenta Integrada')

    if (!url) {
      toast.error('Informe a URL do iframe.')
      return
    }

    if (!isDomainWhitelisted(url)) {
      toast.error(`Domínio não permitido. Domínios aceitos: ${WHITELISTED_DOMAINS.join(', ')}`)
      return
    }

    const block: PostBlockItem = {
      id: `iframe-${Date.now()}`,
      type: 'iframe_tool',
      title,
      url,
      config: {
        tool: tool ? tool.tool : 'custom',
        title,
        url,
        height: 480,
        description: tool ? tool.description : '',
      },
    }

    onInsertBlock(block)
    toast.success(`Iframe seguro de "${title}" inserido!`)
    setCustomIframeUrl('')
    setCustomIframeTitle('')
    setSelectedIframeTool(null)
  }

  return (
    <div
      className={`p-5 rounded-2xl border border-violet-200 dark:border-violet-900/60 bg-gradient-to-b from-violet-50/50 via-background to-background dark:from-violet-950/20 shadow-xs space-y-4 ${className}`}
    >
      {/* Cabeçalho Oficial */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-violet-100 dark:border-violet-900/40 pb-3">
        <div>
          <h3 className="text-sm font-black text-foreground flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-violet-600" />
            Inserir Blocos Interativos
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Pesquise e selecione enquetes, formulários, cursos, pesquisas NPS ou widgets de
            indicação para incorporar ao post.
          </p>
        </div>
        <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400 bg-violet-100/70 dark:bg-violet-950/60 px-2.5 py-1 rounded-full self-start sm:self-auto">
          {counts.todos} blocos disponíveis
        </span>
      </div>

      {/* Barra de Busca */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Buscar bloco por nome..."
          className="pl-9 h-10 rounded-xl text-xs bg-white dark:bg-black/20 border-violet-100 dark:border-white/10"
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => setSearchTerm('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground hover:text-foreground"
          >
            Limpar
          </button>
        )}
      </div>

      {/* Pílulas de Categoria com Contadores Reais */}
      <div className="flex flex-wrap items-center gap-1.5 pt-1">
        <button
          type="button"
          onClick={() => setSelectedCategory('todos')}
          className={`h-7 px-3 rounded-full text-xs font-bold transition flex items-center gap-1.5 ${
            selectedCategory === 'todos'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          <Layers className="h-3 w-3" />
          Todos ({counts.todos})
        </button>

        <button
          type="button"
          onClick={() => {
            setSelectedCategory('imagem')
            setShowImageInserter(true)
          }}
          className={`h-7 px-3 rounded-full text-xs font-bold transition flex items-center gap-1.5 ${
            selectedCategory === 'imagem'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          <ImageIcon className="h-3 w-3 text-pink-500" />🖼 Imagens ({counts.imagem})
        </button>

        <button
          type="button"
          onClick={() => setSelectedCategory('enquetes')}
          className={`h-7 px-3 rounded-full text-xs font-bold transition flex items-center gap-1.5 ${
            selectedCategory === 'enquetes'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          <HelpCircle className="h-3 w-3" />
          Enquetes ({counts.enquetes})
        </button>

        <button
          type="button"
          onClick={() => setSelectedCategory('formularios')}
          className={`h-7 px-3 rounded-full text-xs font-bold transition flex items-center gap-1.5 ${
            selectedCategory === 'formularios'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          <BarChart3 className="h-3 w-3" />
          Formulários ({counts.formularios})
        </button>

        <button
          type="button"
          onClick={() => setSelectedCategory('indicacao')}
          className={`h-7 px-3 rounded-full text-xs font-bold transition flex items-center gap-1.5 ${
            selectedCategory === 'indicacao'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          <Share2 className="h-3 w-3" />
          Indicação ({counts.indicacao})
        </button>

        <button
          type="button"
          onClick={() => setSelectedCategory('cursos')}
          className={`h-7 px-3 rounded-full text-xs font-bold transition flex items-center gap-1.5 ${
            selectedCategory === 'cursos'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          <BookOpen className="h-3 w-3" />
          Cursos ({counts.cursos})
        </button>

        <button
          type="button"
          onClick={() => setSelectedCategory('nps')}
          className={`h-7 px-3 rounded-full text-xs font-bold transition flex items-center gap-1.5 ${
            selectedCategory === 'nps'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          <Award className="h-3 w-3" />
          Pesquisas NPS ({counts.nps})
        </button>
      </div>

      {/* Painel Dedicado de Inserção de Imagem (Upload ou URL) */}
      {showImageInserter && (
        <div className="p-4 rounded-2xl border-2 border-violet-300 dark:border-violet-700 bg-card shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-border/60 pb-2">
            <span className="text-xs font-black text-foreground flex items-center gap-1.5">
              <ImageIcon className="h-4 w-4 text-violet-600" />
              Inserir Bloco de Imagem no Conteúdo
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setImageMode('upload')}
                className={`text-[11px] font-bold px-2 py-0.5 rounded-lg transition ${
                  imageMode === 'upload'
                    ? 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Upload do Computador
              </button>
              <button
                type="button"
                onClick={() => setImageMode('url')}
                className={`text-[11px] font-bold px-2 py-0.5 rounded-lg transition ${
                  imageMode === 'url'
                    ? 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Colar URL
              </button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowImageInserter(false)}
                className="h-6 w-6 text-muted-foreground hover:text-foreground ml-1"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {imageMode === 'upload' ? (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(e) => handleSelectLocalImage(e.target.files?.[0])}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-violet-200 bg-violet-50/50 p-4 text-xs font-bold text-[#7C3AED] hover:bg-violet-100/60 dark:border-white/10 dark:bg-white/[.02] h-auto"
              >
                <Upload className="h-4 w-4" />
                <span>
                  Clique para selecionar imagem do seu dispositivo (JPG, PNG, WebP máx 5MB)
                </span>
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="relative">
                <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="url"
                  placeholder="https://exemplo.com/imagem.png"
                  value={imageBlockUrl}
                  onChange={(e) => {
                    setImageBlockUrl(e.target.value)
                    setImageBlockPreview(e.target.value.trim())
                  }}
                  className="pl-9 h-9 text-xs rounded-xl"
                />
              </div>
            </div>
          )}

          {imageBlockPreview && (
            <div className="relative overflow-hidden rounded-xl border border-border max-h-48 bg-muted/20">
              <img
                src={imageBlockPreview}
                alt="Prévia"
                className="max-h-48 w-full object-contain mx-auto"
                onError={() => {
                  toast.error('URL da imagem não pôde ser carregada.')
                  setImageBlockPreview('')
                }}
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <Input
              placeholder="Legenda da imagem (opcional)..."
              value={imageBlockCaption}
              onChange={(e) => setImageBlockCaption(e.target.value)}
              className="h-8 text-xs rounded-xl"
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setImageBlockUrl('')
                  setImageBlockPreview('')
                  setImageBlockCaption('')
                  setShowImageInserter(false)
                }}
                className="h-8 text-xs"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleConfirmInsertImage}
                disabled={!imageBlockUrl.trim()}
                className="h-8 text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white rounded-xl gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" /> Inserir Bloco de Imagem
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Chips Rápidos de Iframe Seguro (Anki, LinkedIn, GitHub, Google Drive, Google Slides) */}
      <div className="p-3.5 rounded-xl border border-dashed border-violet-200 dark:border-violet-900 bg-violet-50/30 dark:bg-violet-950/20 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5 text-violet-600" />
            Chips de Ferramentas Externas (Iframe Seguro Sandbox)
          </span>
          <span className="text-[10px] text-muted-foreground">
            Whitelist: ankiweb, linkedin, github, google docs
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESET_IFRAME_TOOLS.map((preset) => {
            const isSelected = selectedIframeTool?.id === preset.id
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setSelectedIframeTool(isSelected ? null : preset)
                  setCustomIframeTitle(preset.name)
                  setCustomIframeUrl(preset.defaultUrl)
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border ${
                  isSelected
                    ? 'border-violet-600 bg-violet-600 text-white shadow-xs'
                    : 'border-violet-200 dark:border-white/10 bg-card hover:border-violet-400 text-foreground'
                }`}
              >
                <span>{preset.icon}</span>
                <span>{preset.name}</span>
              </button>
            )
          })}
        </div>

        {/* Painel do Iframe Selecionado */}
        {selectedIframeTool && (
          <div className="mt-2.5 p-3 rounded-xl bg-card border border-violet-200 dark:border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground">
                Configurar incorporação: {selectedIframeTool.name}
              </span>
              <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                ✓ Domínio Seguro ({selectedIframeTool.domain})
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input
                value={customIframeTitle}
                onChange={(e) => setCustomIframeTitle(e.target.value)}
                placeholder="Título do Iframe..."
                className="h-8 text-xs rounded-lg"
              />
              <Input
                value={customIframeUrl}
                onChange={(e) => setCustomIframeUrl(e.target.value)}
                placeholder={`URL do ${selectedIframeTool.domain}...`}
                className="h-8 text-xs rounded-lg font-mono"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setSelectedIframeTool(null)}
                className="h-7 text-xs"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => handleInsertIframe(selectedIframeTool)}
                className="h-7 text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white rounded-lg gap-1"
              >
                <Plus className="h-3 w-3" /> Inserir Iframe
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Lista de Itens com Botão "Inserir" */}
      <div className="max-h-72 overflow-y-auto space-y-2 pr-1 divide-y divide-border/40">
        {loading ? (
          <div className="text-center py-8 text-xs text-muted-foreground animate-pulse">
            Carregando catálogo de blocos interativos...
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="text-center py-8 text-xs text-muted-foreground">
            Nenhum bloco encontrado com o filtro aplicado.
          </div>
        ) : (
          filteredItems.map((item, idx) => (
            <div
              key={`${item.kind}-${idx}`}
              className="pt-2 first:pt-0 flex items-center justify-between gap-3 group hover:bg-muted/20 p-2 rounded-xl transition"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-foreground truncate">{item.title}</span>
                  <Badge
                    variant="outline"
                    className="text-[10px] font-bold px-1.5 py-0 h-4 border-violet-300 dark:border-violet-800 text-violet-700 dark:text-violet-300 shrink-0"
                  >
                    {item.badge}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                  {item.subtitle}
                </p>
              </div>

              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const itemId = (item as any).id
                  if (itemId === 'block-image-action') {
                    setShowImageInserter(true)
                  } else if (itemId === 'block-tpl-paragraph') {
                    onInsertBlock({
                      id: `blk-${Date.now()}`,
                      type: 'paragraph',
                      content: 'Insira o parágrafo explicativo da publicação...',
                    })
                    toast.success('Parágrafo inserido!')
                  } else if (itemId === 'block-tpl-heading') {
                    onInsertBlock({
                      id: `blk-${Date.now()}`,
                      type: 'heading',
                      title: 'Subtítulo da Seção',
                      content: 'Subtítulo da Seção',
                    })
                    toast.success('Subtítulo inserido!')
                  } else if (itemId === 'block-tpl-quote') {
                    onInsertBlock({
                      id: `blk-${Date.now()}`,
                      type: 'quote',
                      content: 'O conhecimento transforma quando colocado em prática diária.',
                      caption: 'Método MudarCurso',
                    })
                    toast.success('Citação inserida!')
                  } else if (itemId === 'block-tpl-list') {
                    onInsertBlock({
                      id: `blk-${Date.now()}`,
                      type: 'list',
                      items: [
                        'Passo 1: Fundamento',
                        'Passo 2: Prática guiada',
                        'Passo 3: Aplicação',
                      ],
                    })
                    toast.success('Lista inserida!')
                  } else if (itemId === 'block-tpl-cta') {
                    onInsertBlock({
                      id: `blk-${Date.now()}`,
                      type: 'cta',
                      title: 'Acesse o conteúdo completo',
                      content: 'Dê o próximo passo na sua formação com mentoria.',
                      buttonText: 'Acessar agora',
                      buttonUrl: 'https://mudarcurso.com.br',
                    })
                    toast.success('CTA inserido!')
                  } else if (itemId === 'block-tpl-divider') {
                    onInsertBlock({
                      id: `blk-${Date.now()}`,
                      type: 'divider',
                    })
                    toast.success('Divisor inserido!')
                  } else if (item.kind === 'quiz') handleInsertQuiz(item.data)
                  else if (item.kind === 'course') handleInsertCourse(item.data)
                  else if (item.kind === 'nps') handleInsertNps(item.data)
                  else if (item.kind === 'referral') handleInsertReferral(item.title, item.subtitle)
                  else if (item.kind === 'form') handleInsertForm(item.title, item.subtitle)
                }}
                className="h-7 px-3 text-xs font-bold rounded-lg bg-violet-600 text-white hover:bg-violet-700 shadow-xs shrink-0 gap-1"
              >
                <Plus className="h-3 w-3" />
                {(item as any).id === 'block-image-action' ? 'Configurar' : 'Inserir'}
              </Button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
