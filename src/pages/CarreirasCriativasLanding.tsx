import React, { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Compass,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Star,
  Users,
  Award,
  BookOpen,
  TrendingUp,
  ShieldCheck,
  ChevronRight,
  Flame,
  Zap,
  HelpCircle,
  Briefcase,
  PlayCircle,
  Video,
  Calendar,
  Layers,
  FileText,
  Download,
  Building2,
  Code,
  Film,
  Gamepad2,
  Music,
  ShoppingBag,
  Palette,
  BarChart3,
  Brain,
  Lightbulb,
  ExternalLink,
  Loader2,
  Clock,
  Laptop,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { BrandLogo } from '@/components/common/BrandLogo'
import { listCourses } from '@/services/community'
import { listCareers, type CareerRecord } from '@/services/careers'
import pb from '@/lib/pocketbase/client'
import type { CourseRecord } from '@/types/community'
import { submitCreativeLead } from '@/services/creativeLeadsService'
import {
  trackCtaClick,
  trackCareerInterestChip,
  trackCareerCombination,
  trackCareerSuggestedClick,
} from '@/services/portalAnalyticsService'
import {
  CompanyRegistrationModal,
  type ModalType,
} from '@/components/landing/CompanyRegistrationModal'

// Interface de Post real para a aba Notícias / Posts
interface RealPostItem {
  id: string
  title?: string
  summary?: string
  content?: string
  slug?: string
  created: string
  post_type?: string
}

// Chips de Interesses para o Buscador Interativo (Seção 9)
const AVAILABLE_INTERESTS = [
  'Design Gráfico',
  'UX/UI',
  'Programação',
  'Marketing Digital',
  'Produção de Vídeo',
  'Fotografia',
  'Música',
  'Games',
  'Moda',
  'Arquitetura',
  'Escrita Criativa',
  'Animação',
  'Social Media',
  'Branding',
  'Dados & Analytics',
  'IA Aplicada',
]

// Mapeamento de Carreiras Sugeridas conforme interesses
const CAREER_SUGGESTION_RULES: Record<string, string[]> = {
  'Design Gráfico': [
    'Designer Gráfico',
    'Diretor de Arte',
    'Brand Designer',
    'Motion Designer',
    'Ilustrador Digital',
  ],
  'UX/UI': [
    'Product Designer',
    'UX Researcher',
    'UI Designer',
    'Design System Lead',
    'Arquiteto de Informação',
  ],
  Programação: [
    'Front-end Developer',
    'Desenvolvedor de Games',
    'Creative Technologist',
    'Full-stack Developer',
    'Engenheiro de Machine Learning',
  ],
  'Marketing Digital': [
    'Growth Hacker',
    'Social Media Manager',
    'Copywriter',
    'Gestor de Tráfego',
    'Brand Manager',
  ],
  'Produção de Vídeo': [
    'Editor de Vídeo',
    'Videomaker',
    'Diretor de Fotografia',
    'Colorista',
    'Roteirista',
  ],
  Fotografia: [
    'Fotógrafo Comercial',
    'Retocador Digital',
    'Diretor de Fotografia',
    'Produtor Visual',
  ],
  Música: ['Produtor Musical', 'Sound Designer', 'Engenheiro de Áudio', 'Compositor de Trilha'],
  Games: [
    'Game Designer',
    'Desenvolvedor de Games',
    'Level Designer',
    'Artista 3D para Games',
    'Streamer',
  ],
  Moda: ['Designer de Moda', 'Stylist de Moda', 'Visual Merchandiser', 'Fashion Content Creator'],
  Arquitetura: [
    'Arquiteto de Interiores',
    'Visualizador 3D (ArchViz)',
    'Cenógrafo',
    'Lighting Designer',
  ],
  'Escrita Criativa': [
    'Copywriter',
    'Roteirista',
    'Criador de Conteúdo',
    'Ghostwriter',
    'UX Writer',
  ],
  Animação: ['Animador 2D', 'Animador 3D', 'Motion Designer', 'Modelador 3D', 'Rigger'],
  'Social Media': [
    'Social Media Manager',
    'Community Manager',
    'Criador de Conteúdo',
    'Influencer',
    'Estrategista de Mídia',
  ],
  Branding: ['Brand Strategist', 'Brand Designer', 'Diretor Criativo', 'Consultor de Marca'],
  'Dados & Analytics': [
    'Data Analyst Criativo',
    'Growth Specialist',
    'Pesquisador de Mercado',
    'Engenheiro de Métricas',
  ],
  'IA Aplicada': [
    'Prompt Engineer Criativo',
    'Artista de IA Generativa',
    'Engenheiro de Machine Learning',
    'Arquiteto de Soluções com IA',
  ],
}

// Planos de aula do usuário (Seção 14)
const PLANOS_DE_AULA = [
  {
    tag: 'Introdução',
    titulo: 'Descobrindo as Indústrias Criativas',
    duracao: '2 aulas · 50 min',
    objetivos:
      'Apresentar o ecossistema criativo, áreas de atuação e despertar o interesse vocacional com dinâmicas em grupo.',
    publicos: ['Fundamental II', 'Médio', 'EJA', 'Projetos Sociais'],
    formato: 'PDF Pronto para Imprimir',
    pdfId: 'plano-01',
  },
  {
    tag: 'Design & Marketing',
    titulo: 'Projeto de Marca Pessoal',
    duracao: '4 aulas · 50 min',
    objetivos:
      'Criação de identidade visual, briefing, posicionamento e apresentação de portfólio inicial para o mercado.',
    publicos: ['Médio', 'EJA', 'Projetos Sociais'],
    formato: 'PDF + Slides Didáticos',
    pdfId: 'plano-02',
  },
  {
    tag: 'Empreendedorismo',
    titulo: 'Pesquisa de Mercado na Prática',
    duracao: '3 aulas · 50 min',
    objetivos:
      'Entrevistas reais, validação de nicho criativo, precificação justa de serviços e análise de concorrentes.',
    publicos: ['Médio', 'EJA', 'Faculdades'],
    formato: 'PDF + Planilhas de Exercício',
    pdfId: 'plano-03',
  },
  {
    tag: 'Audiovisual & Marketing',
    titulo: 'Produção de Conteúdo para Redes Sociais',
    duracao: '3 aulas · 50 min',
    objetivos:
      'Roteirização para celular, técnicas práticas de gravação, edição descomplicada e estratégia de engajamento.',
    publicos: ['Fundamental II', 'Médio', 'Projetos Sociais'],
    formato: 'PDF + Roteiro Modelo',
    pdfId: 'plano-04',
  },
  {
    tag: 'Gastronomia',
    titulo: 'Gastronomia Criativa e Empreendedorismo',
    duracao: '3 aulas · 50 min',
    objetivos:
      'Ficha técnica, engenharia de cardápio, apresentação visual de pratos e comercialização pelo WhatsApp.',
    publicos: ['EJA', 'Projetos Sociais', 'Médio'],
    formato: 'PDF + Ficha Técnica Editável',
    pdfId: 'plano-05',
  },
  {
    tag: 'Tecnologia',
    titulo: 'Tecnologia e Prototipagem Digital',
    duracao: '2 aulas · 50 min',
    objetivos:
      'Wireframing no papel, prototipagem básica no Figma e testes rápidos de usabilidade com colegas de turma.',
    publicos: ['Fundamental II', 'Médio', 'Faculdades'],
    formato: 'PDF + Template Figma',
    pdfId: 'plano-06',
  },
]

export default function CarreirasCriativasLanding() {
  const navigate = useNavigate()

  // Estados de dados dinâmicos do portal
  const [courses, setCourses] = useState<CourseRecord[]>([])
  const [posts, setPosts] = useState<RealPostItem[]>([])
  const [careersList, setCareersList] = useState<CareerRecord[]>([])
  const [loadingData, setLoadingData] = useState(true)

  // Estados do formulário de materiais gratuitos (Seção 4)
  const [leadNome, setLeadNome] = useState('')
  const [leadWhatsApp, setLeadWhatsApp] = useState('')
  const [leadFormato, setLeadFormato] = useState('Guia Completo em PDF')
  const [leadSubmitting, setLeadSubmitting] = useState(false)
  const [leadSuccess, setLeadSuccess] = useState(false)

  // Estados do Buscador de Carreiras (Seção 9)
  const [selectedInterests, setSelectedInterests] = useState<string[]>([])

  // Modal para empresas/oportunidades/embaixador/parceria (Seções 13, 14, 16)
  const [modalType, setModalType] = useState<ModalType>(null)
  const [modalOpen, setModalOpen] = useState(false)

  // SEO: Schema JSON-LD e títulos
  useEffect(() => {
    document.title =
      'Carreiras Criativas & Indústrias Criativas — Descubra seu Lugar · Portal MudarCurso'

    let metaDesc = document.querySelector("meta[name='description']")
    if (!metaDesc) {
      metaDesc = document.createElement('meta')
      metaDesc.setAttribute('name', 'description')
      document.head.appendChild(metaDesc)
    }
    metaDesc.setAttribute(
      'content',
      'Descubra seu lugar nas Indústrias Criativas com o Portal MudarCurso. Mais de 50.000 profissionais, 200+ trilhas de carreira, 15+ setores, materiais gratuitos e cursos com validação de certificado.',
    )

    // Adiciona Schema JSON-LD duplo: EducationalOrganization + FAQPage (rich snippet para Google)
    const scriptId = 'json-ld-carreiras-criativas'
    let jsonLdScript = document.getElementById(scriptId) as HTMLScriptElement | null
    if (!jsonLdScript) {
      jsonLdScript = document.createElement('script')
      jsonLdScript.id = scriptId
      jsonLdScript.type = 'application/ld+json'
      document.head.appendChild(jsonLdScript)
    }
    const schemaData = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'EducationalOrganization',
          name: 'Comunidade MudarCurso — Programa de Carreiras Criativas',
          url: 'https://comunidade.mudarcurso.com.br/carreiras-criativas',
          logo: 'https://comunidade.mudarcurso.com.br/og-image.png',
          description:
            'Portal educacional brasileiro dedicado à formação profissional nas indústrias criativas: design, tecnologia, audiovisual, games, música, moda e negócios.',
          areaServed: 'BR',
          sameAs: [
            'https://www.instagram.com/mudarcurso',
            'https://www.linkedin.com/company/mudarcurso',
          ],
          offers: {
            '@type': 'Offer',
            category: 'Formação Profissionalizante',
            price: '0',
            priceCurrency: 'BRL',
          },
        },
        {
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: 'O que são as Indústrias Criativas?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'As indústrias criativas movimentam bilhões e combinam arte, tecnologia, comunicação e estratégia em negócios de alto crescimento. Abrangem Design, Tecnologia Criativa, Audiovisual, Games, Música, Moda, Marketing Digital e Negócios Criativos.',
              },
            },
            {
              '@type': 'Question',
              name: 'Precisa ser bom em arte ou saber desenhar para trabalhar com criatividade?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Não! Existem verticais para pessoas de exatas (Data Analytics, Dev de Games, Growth), pessoas de humanas (Copywriting, Roteiro, UX Research) e de negócios (Product Management, Empreendedorismo).',
              },
            },
            {
              '@type': 'Question',
              name: 'Como funciona a validação de certificados do MudarCurso?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Cada certificado gerado na conclusão dos módulos e trilhas conta com código hash único e autenticador público em /validar-certificado.',
              },
            },
          ],
        },
      ],
    }
    jsonLdScript.textContent = JSON.stringify(schemaData)

    return () => {
      const el = document.getElementById(scriptId)
      if (el) el.remove()
    }
  }, [])

  // Carrega cursos e posts reais do banco PocketBase
  useEffect(() => {
    let mounted = true

    async function fetchData() {
      try {
        const [coursesRes, postsRes, careersRes] = await Promise.all([
          listCourses().catch(() => []),
          pb
            .collection('posts')
            .getList(1, 6, {
              filter: "status='publicado'",
              sort: '-created',
            })
            .catch(() => ({ items: [] })),
          listCareers({ perPage: 120 }).catch(() => ({ items: [] })),
        ])

        if (!mounted) return

        if (coursesRes && coursesRes.length > 0) {
          setCourses(coursesRes.filter((c) => c.active !== false))
        }
        if (postsRes && postsRes.items) {
          setPosts(postsRes.items as unknown as RealPostItem[])
        }
        if (careersRes && careersRes.items) {
          setCareersList(careersRes.items)
        }
      } catch (err) {
        console.warn('Erro ao carregar dados dinâmicos da landing:', err)
      } finally {
        if (mounted) setLoadingData(false)
      }
    }

    void fetchData()
    return () => {
      mounted = false
    }
  }, [])

  // Handler de seleção de interesses (máximo 5)
  const toggleInterest = (interest: string) => {
    if (selectedInterests.includes(interest)) {
      const next = selectedInterests.filter((i) => i !== interest)
      setSelectedInterests(next)
      trackCareerCombination(next, suggestedCareers.length)
    } else {
      if (selectedInterests.length >= 5) {
        toast.info('Você já selecionou o limite máximo de 5 interesses.')
        return
      }
      const next = [...selectedInterests, interest]
      setSelectedInterests(next)
      trackCareerInterestChip(interest, next.length)
      trackCareerCombination(next, suggestedCareers.length)
    }
  }

  // Carreiras sugeridas baseadas na seleção de interesses (até 5)
  const suggestedCareers = useMemo(() => {
    if (selectedInterests.length === 0) return []
    const setOfCareers = new Set<string>()
    for (const interest of selectedInterests) {
      const match = CAREER_SUGGESTION_RULES[interest] || []
      for (const c of match) {
        setOfCareers.add(c)
      }
    }
    return Array.from(setOfCareers).slice(0, 5)
  }, [selectedInterests])

  // Submissão do formulário de materiais gratuitos
  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!leadNome.trim() || !leadWhatsApp.trim()) {
      toast.error('Por favor, informe seu nome e WhatsApp.')
      return
    }

    setLeadSubmitting(true)
    try {
      await submitCreativeLead({
        nome: leadNome.trim(),
        whatsapp: leadWhatsApp.trim(),
        material_interesse: leadFormato,
        origem: 'secao_materiais_gratuitos',
      })
      setLeadSuccess(true)
      toast.success('Material liberado com sucesso! Entraremos em contato via WhatsApp.')
    } catch {
      toast.error('Erro ao enviar seus dados. Tente novamente.')
    } finally {
      setLeadSubmitting(false)
    }
  }

  const openCompanyModal = (type: NonNullable<ModalType>) => {
    setModalType(type)
    setModalOpen(true)
  }

  return (
    <div className="min-h-screen bg-[#faf8ff] text-slate-900 selection:bg-violet-600 selection:text-white font-sans">
      {/* =====================================================================
          HEADER PÚBLICO COM IDENTIDADE VIOLETA MUDARCURSO
          ===================================================================== */}
      <header className="sticky top-0 z-50 border-b border-violet-100/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 group">
            <BrandLogo variant="responsive" size="md" interactive={true} />
            <span className="hidden lg:block text-[10px] font-bold text-muted-foreground -mt-4 tracking-wide border-l pl-2.5">
              Indústrias Criativas · MudarCurso
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-bold text-slate-600">
            <Link
              to="/carreiras-criativas"
              className="text-violet-700 font-black border-b-2 border-violet-600 pb-0.5"
            >
              Carreiras Criativas
            </Link>
            <Link to="/explorar-carreiras" className="hover:text-violet-600 transition">
              Explorar Profissões
            </Link>
            <Link
              to="/quiz-carreira"
              className="hover:text-violet-600 transition flex items-center gap-1"
            >
              <span>Quiz de Carreira</span>
              <span className="rounded-full bg-violet-100 px-1.5 py-0.2 text-[9px] font-black text-violet-700">
                Grátis
              </span>
            </Link>
            <Link to="/catalogo" className="hover:text-violet-600 transition">
              Cursos
            </Link>
            <Link to="/comunidade/feed" className="hover:text-violet-600 transition">
              Comunidade
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link to="/login">
              <Button
                variant="ghost"
                size="sm"
                className="rounded-xl text-xs font-bold text-slate-700 hover:text-violet-700 hover:bg-violet-50"
              >
                Entrar
              </Button>
            </Link>
            <Link to="/quiz-carreira">
              <Button
                size="sm"
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black shadow-xs gap-1.5"
              >
                <span>Fazer Quiz</span>
                <Sparkles className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="space-y-16 sm:space-y-24 py-8 sm:py-12">
        {/* =====================================================================
            1. HERO
            ===================================================================== */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl sm:rounded-[2.5rem] bg-gradient-to-br from-violet-950 via-purple-900 to-indigo-950 px-6 py-14 sm:px-12 sm:py-20 text-white shadow-2xl">
            {/* Glows de ambientação */}
            <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-violet-500/25 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-fuchsia-500/20 blur-3xl pointer-events-none" />

            <div className="relative z-10 max-w-3xl space-y-6">
              {/* Badge Hero */}
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-extrabold text-violet-200 backdrop-blur-md border border-white/15">
                <Sparkles className="h-3.5 w-3.5 text-pink-400" />
                <span>Existe uma carreira criativa com a sua cara</span>
              </div>

              {/* Título Hero */}
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] font-display">
                Descubra seu lugar nas{' '}
                <span className="bg-gradient-to-r from-pink-400 via-purple-300 to-violet-300 bg-clip-text text-transparent">
                  Indústrias Criativas
                </span>
              </h1>

              {/* Parágrafo Hero */}
              <p className="text-base sm:text-xl text-violet-100/95 leading-relaxed font-medium">
                De quem cria conteúdo no celular até quem programa, projeta, pesquisa e vende. Não
                importa se você está começando, trocando de área ou voltando pro mercado.
              </p>

              {/* Botão Hero */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Link
                  to="/explorar-carreiras"
                  onClick={() =>
                    trackCtaClick('Explorar Carreiras', 'Hero Landing', '/explorar-carreiras')
                  }
                >
                  <Button
                    size="lg"
                    className="w-full sm:w-auto rounded-2xl bg-gradient-to-r from-pink-500 to-violet-600 hover:from-pink-600 hover:to-violet-700 text-white font-black text-sm px-8 shadow-lg shadow-pink-500/25 h-12 gap-2"
                  >
                    <span>Explorar Carreiras</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link
                  to="/quiz-carreira"
                  onClick={() =>
                    trackCtaClick('Fazer Quiz Vocacional', 'Hero Landing', '/quiz-carreira')
                  }
                >
                  <Button
                    size="lg"
                    variant="outline"
                    className="w-full sm:w-auto rounded-2xl border-white/20 bg-white/10 text-white hover:bg-white/20 font-bold text-sm px-6 h-12 backdrop-blur-md gap-2"
                  >
                    <Compass className="h-4 w-4" />
                    Fazer Quiz Vocacional
                  </Button>
                </Link>
              </div>

              {/* Faixa "Como Funciona" com stats */}
              <div className="pt-8 border-t border-white/15 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-xs">
                  <span className="block text-xl sm:text-2xl font-black text-white">50.000+</span>
                  <span className="text-xs text-violet-200/90 font-medium">
                    Profissionais Criativos
                  </span>
                </div>
                <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-xs">
                  <span className="block text-xl sm:text-2xl font-black text-white">200+</span>
                  <span className="text-xs text-violet-200/90 font-medium">
                    Trilhas de Carreira
                  </span>
                </div>
                <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-xs">
                  <span className="block text-xl sm:text-2xl font-black text-white">15+</span>
                  <span className="text-xs text-violet-200/90 font-medium">Setores Criativos</span>
                </div>
              </div>

              {/* Chips de setores com emoji */}
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-white">
                  🎨 Design
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-white">
                  💻 Tecnologia
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-white">
                  🎬 Audiovisual
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-white">
                  🎮 Games
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-white">
                  🎵 Música
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-white">
                  📱 Marketing
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-pink-500/25 border border-pink-400/40 text-xs font-bold text-pink-200">
                  🚀 +2.500 Vagas este mês
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-xs font-bold text-emerald-200">
                  ✨ Trilhas 100% Online e Práticas
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            2. "NÚMEROS QUE IMPRESSIONAM — O PORTAL QUE TRANSFORMA CARREIRAS"
            ===================================================================== */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-black uppercase tracking-wider text-violet-600">
              Impacto no Mercado
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-violet-950 tracking-tight mt-1 font-display">
              Números que Impressionam
            </h2>
            <p className="mt-2 text-sm text-muted-foreground font-medium">
              O Portal que Transforma Carreiras
            </p>
          </div>

          <div className="grid gap-4 sm:gap-6 grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-3xl border border-violet-100 bg-white p-5 text-center shadow-xs">
              <span className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent">
                50.000+
              </span>
              <p className="mt-2 text-xs font-bold text-slate-700">Profissionais Criativos</p>
            </div>
            <div className="rounded-3xl border border-violet-100 bg-white p-5 text-center shadow-xs">
              <span className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent">
                200+
              </span>
              <p className="mt-2 text-xs font-bold text-slate-700">Trilhas de Carreira</p>
            </div>
            <div className="rounded-3xl border border-violet-100 bg-white p-5 text-center shadow-xs">
              <span className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent">
                8.700+
              </span>
              <p className="mt-2 text-xs font-bold text-slate-700">Certificados Emitidos</p>
            </div>
            <div className="rounded-3xl border border-violet-100 bg-white p-5 text-center shadow-xs">
              <span className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent">
                15+
              </span>
              <p className="mt-2 text-xs font-bold text-slate-700">Setores Criativos</p>
            </div>
            <div className="rounded-3xl border border-violet-100 bg-white p-5 text-center shadow-xs">
              <span className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent">
                340%
              </span>
              <p className="mt-2 text-xs font-bold text-slate-700">Crescimento Anual</p>
            </div>
            <div className="rounded-3xl border border-violet-100 bg-white p-5 text-center shadow-xs">
              <span className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent">
                4.9/5
              </span>
              <p className="mt-2 text-xs font-bold text-slate-700">Avaliação Média</p>
            </div>
          </div>
        </section>

        {/* =====================================================================
            3. "PASSO A PASSO — COMO FUNCIONA"
            ===================================================================== */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-black uppercase tracking-wider text-violet-600">
              Passo a Passo
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-violet-950 tracking-tight mt-1 font-display">
              Como Funciona
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Em 3 passos simples, você sai de "não sei o que fazer" para uma carreira criativa de
              verdade.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            {/* Passo 01 */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 sm:p-8 shadow-xs hover:shadow-md transition flex flex-col justify-between">
              <div>
                <span className="text-4xl font-black text-violet-200">01</span>
                <h3 className="mt-3 text-lg font-black text-violet-950">Descubra sua Carreira</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Use nosso buscador inteligente ou faça o quiz de personalidade para mapear seu
                  perfil exato.
                </p>
                <div className="flex flex-wrap gap-1.5 mt-4">
                  <Badge
                    variant="outline"
                    className="text-[10px] border-violet-200 text-violet-700"
                  >
                    Quiz de Personalidade
                  </Badge>
                  <Badge
                    variant="outline"
                    className="text-[10px] border-violet-200 text-violet-700"
                  >
                    107+ Profissões
                  </Badge>
                  <Badge
                    variant="outline"
                    className="text-[10px] border-violet-200 text-violet-700"
                  >
                    10 Setores
                  </Badge>
                </div>
              </div>
              <div className="mt-6 pt-4 border-t border-violet-100">
                <Link to="/explorar-carreiras">
                  <Button
                    size="sm"
                    className="w-full rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold"
                  >
                    Explorar Carreiras
                  </Button>
                </Link>
              </div>
            </div>

            {/* Passo 02 */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 sm:p-8 shadow-xs hover:shadow-md transition flex flex-col justify-between">
              <div>
                <span className="text-4xl font-black text-violet-200">02</span>
                <h3 className="mt-3 text-lg font-black text-violet-950">Aprenda na Prática</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Acesse videoaulas em HD, exercícios com gabarito e projetos do mundo real com
                  acompanhamento.
                </p>
                <div className="flex flex-wrap gap-1.5 mt-4">
                  <Badge
                    variant="outline"
                    className="text-[10px] border-violet-200 text-violet-700"
                  >
                    Videoaulas HD
                  </Badge>
                  <Badge
                    variant="outline"
                    className="text-[10px] border-violet-200 text-violet-700"
                  >
                    Projetos Reais
                  </Badge>
                  <Badge
                    variant="outline"
                    className="text-[10px] border-violet-200 text-violet-700"
                  >
                    Materiais Extras
                  </Badge>
                </div>
              </div>
              <div className="mt-6 pt-4 border-t border-violet-100">
                <Link to="/catalogo">
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full rounded-xl border-violet-300 text-violet-700 hover:bg-violet-50 text-xs font-bold"
                  >
                    Ver Cursos
                  </Button>
                </Link>
              </div>
            </div>

            {/* Passo 03 */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 sm:p-8 shadow-xs hover:shadow-md transition flex flex-col justify-between">
              <div>
                <span className="text-4xl font-black text-violet-200">03</span>
                <h3 className="mt-3 text-lg font-black text-violet-950">Lance sua Carreira</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Monte um portfólio digital comprovado, emita certificado aceito no mercado e
                  conecte-se com clientes.
                </p>
                <div className="flex flex-wrap gap-1.5 mt-4">
                  <Badge
                    variant="outline"
                    className="text-[10px] border-violet-200 text-violet-700"
                  >
                    Portfólio Digital
                  </Badge>
                  <Badge
                    variant="outline"
                    className="text-[10px] border-violet-200 text-violet-700"
                  >
                    Certificado com QR
                  </Badge>
                  <Badge
                    variant="outline"
                    className="text-[10px] border-violet-200 text-violet-700"
                  >
                    Networking
                  </Badge>
                </div>
              </div>
              <div className="mt-6 pt-4 border-t border-violet-100">
                <Link to="/comunidade">
                  <Button
                    size="sm"
                    className="w-full rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold"
                  >
                    Começar Agora
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* Bloco "Ainda em dúvida?" */}
          <div className="mt-8 rounded-3xl bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 p-6 sm:p-8 text-white shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-violet-200">
                Ainda em dúvida?
              </span>
              <h4 className="text-lg sm:text-xl font-black mt-0.5">
                Faça nosso quiz e descubra sua carreira ideal
              </h4>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <Link to="/quiz-carreira">
                <Button
                  size="sm"
                  className="rounded-xl bg-white text-violet-950 hover:bg-violet-50 font-black text-xs h-10 px-5 gap-1.5 shadow-sm"
                >
                  <Sparkles className="h-3.5 w-3.5 text-pink-500" />
                  <span>Fazer Quiz Grátis</span>
                </Button>
              </Link>
              <Link to="/login?mode=signup">
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-xl border-white/30 text-white hover:bg-white/10 font-bold text-xs h-10 px-4"
                >
                  Comece Grátis
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* =====================================================================
            4. "MATERIAIS GRATUITOS PARA VOCÊ" + FORMULÁRIO POCKETBASE
            ===================================================================== */}
        <section id="materiais-gratuitos" className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="rounded-3xl sm:rounded-[2.5rem] border border-violet-100 bg-white p-6 sm:p-12 shadow-sm">
            <div className="text-center max-w-2xl mx-auto mb-8">
              <span className="text-xs font-black uppercase tracking-wider text-violet-600">
                Acesso 100% Livre
              </span>
              <h2 className="text-2xl sm:text-4xl font-black text-violet-950 tracking-tight mt-1 font-display">
                Materiais Gratuitos para Você
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-muted-foreground">
                Materiais gratuitos para você começar sua jornada nas indústrias criativas. Escolha
                o formato que melhor se adapta ao seu estilo de aprendizado.
              </p>
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-violet-50 border border-violet-200 px-3.5 py-1 text-xs font-bold text-violet-700">
                <span>
                  ✨ Todos os materiais são 100% gratuitos. Basta informar seu nome e WhatsApp.
                </span>
              </div>
            </div>

            {/* Cards de Formatos */}
            <div className="grid gap-4 sm:grid-cols-3 mb-8">
              <div
                onClick={() => setLeadFormato('Guia Completo em PDF')}
                className={`cursor-pointer rounded-2xl p-5 border transition ${
                  leadFormato === 'Guia Completo em PDF'
                    ? 'border-violet-600 bg-violet-50/70 shadow-xs'
                    : 'border-slate-200 hover:border-violet-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <FileText className="h-6 w-6 text-violet-600" />
                  <span className="text-[10px] font-black uppercase tracking-wide bg-violet-100 text-violet-700 px-2 py-0.5 rounded-full">
                    PDF 48 págs
                  </span>
                </div>
                <h4 className="text-sm font-black text-violet-950">Guia de Carreiras Criativas</h4>
                <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                  Panorama completo com salários reais no Brasil, habilidades exigidas e rotina.
                </p>
              </div>

              <div
                onClick={() => setLeadFormato('Mapa Mental de Carreiras')}
                className={`cursor-pointer rounded-2xl p-5 border transition ${
                  leadFormato === 'Mapa Mental de Carreiras'
                    ? 'border-violet-600 bg-violet-50/70 shadow-xs'
                    : 'border-slate-200 hover:border-violet-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Compass className="h-6 w-6 text-pink-500" />
                  <span className="text-[10px] font-black uppercase tracking-wide bg-pink-100 text-pink-700 px-2 py-0.5 rounded-full">
                    Visual & Ágil
                  </span>
                </div>
                <h4 className="text-sm font-black text-violet-950">Mapa Mental das Indústrias</h4>
                <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                  Visualização das conexões entre Design, Tech, Áudio, Moda e Marketing.
                </p>
              </div>

              <div
                onClick={() => setLeadFormato('Checklist de Transição de Carreira')}
                className={`cursor-pointer rounded-2xl p-5 border transition ${
                  leadFormato === 'Checklist de Transição de Carreira'
                    ? 'border-violet-600 bg-violet-50/70 shadow-xs'
                    : 'border-slate-200 hover:border-violet-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                  <span className="text-[10px] font-black uppercase tracking-wide bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                    Passo a Passo
                  </span>
                </div>
                <h4 className="text-sm font-black text-violet-950">Checklist de Transição</h4>
                <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                  Plano prático de 30 dias para preparar currículo, portfólio e primeiros clientes.
                </p>
              </div>
            </div>

            {/* Formulário Real Gravando em creative_leads */}
            <div className="max-w-xl mx-auto rounded-3xl bg-slate-50 border border-violet-100/80 p-6 sm:p-8">
              {leadSuccess ? (
                <div className="text-center py-4 space-y-3">
                  <div className="h-12 w-12 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h4 className="text-base font-black text-violet-950">
                    Material Enviado para seu WhatsApp!
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Recebemos seus dados. Você receberá o download de <strong>{leadFormato}</strong>{' '}
                    diretamente no número informado.
                  </p>
                  <Button
                    onClick={() => setLeadSuccess(false)}
                    variant="outline"
                    size="sm"
                    className="rounded-xl border-violet-200 text-xs font-bold text-violet-700"
                  >
                    Baixar outro formato
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleLeadSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-700">
                        Seu Nome Completo
                      </label>
                      <Input
                        required
                        type="text"
                        placeholder="Ex.: Mariana Santos"
                        value={leadNome}
                        onChange={(e) => setLeadNome(e.target.value)}
                        className="rounded-xl border-slate-200 text-xs h-10 bg-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-700">Seu WhatsApp</label>
                      <Input
                        required
                        type="tel"
                        placeholder="Ex.: (11) 98765-4321"
                        value={leadWhatsApp}
                        onChange={(e) => setLeadWhatsApp(e.target.value)}
                        className="rounded-xl border-slate-200 text-xs h-10 bg-white"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
                    <span>
                      Formato selecionado: <strong>{leadFormato}</strong>
                    </span>
                    <span>100% Gratuito</span>
                  </div>

                  <Button
                    type="submit"
                    disabled={leadSubmitting}
                    className="w-full rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-11 shadow-sm gap-2"
                  >
                    {leadSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Liberando Acesso Grátis...
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4" />
                        Baixar Gratuitamente via WhatsApp
                      </>
                    )}
                  </Button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* =====================================================================
            5. "SELECIONADOS PARA VOCÊ — CURSOS EM DESTAQUE" & "ÚLTIMAS POSTAGENS"
            ===================================================================== */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <Tabs defaultValue="cursos" className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-xs font-black uppercase tracking-wider text-violet-600">
                  Conteúdo do Portal
                </span>
                <h2 className="text-2xl sm:text-4xl font-black text-violet-950 tracking-tight mt-1 font-display">
                  Selecionados para Você
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
                  Cursos selecionados para ajudar você a começar sua jornada
                </p>
              </div>

              <div className="flex items-center gap-3">
                <TabsList className="bg-violet-100/80 p-1 rounded-2xl">
                  <TabsTrigger
                    value="cursos"
                    className="rounded-xl text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-violet-700"
                  >
                    Cursos em Destaque
                  </TabsTrigger>
                  <TabsTrigger
                    value="postagens"
                    className="rounded-xl text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-violet-700"
                  >
                    Últimas Postagens
                  </TabsTrigger>
                </TabsList>
              </div>
            </div>

            {/* Aba 1: Cursos em Destaque */}
            <TabsContent value="cursos" className="space-y-6">
              <div className="flex justify-end">
                <Link to="/catalogo">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-xl border-violet-200 text-xs font-bold text-violet-700 hover:bg-violet-50 gap-1"
                  >
                    Ver Todos <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>

              {loadingData ? (
                <div className="py-16 text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-violet-600 mx-auto" />
                  <p className="mt-2 text-xs text-muted-foreground">Carregando cursos...</p>
                </div>
              ) : courses.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-violet-200 bg-white p-12 text-center max-w-md mx-auto">
                  <BookOpen className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm font-bold text-slate-700">
                    Nenhum curso disponível no momento.
                  </p>
                </div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {courses.slice(0, 4).map((c) => (
                    <div
                      key={c.id}
                      className="rounded-3xl border border-violet-100 bg-white p-5 shadow-xs hover:shadow-md transition hover:border-violet-300 flex flex-col justify-between"
                    >
                      <div>
                        {c.course_cover ? (
                          <img
                            src={c.course_cover}
                            alt={c.title}
                            className="w-full h-36 rounded-2xl object-cover mb-4"
                          />
                        ) : (
                          <div className="w-full h-36 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white mb-4">
                            <BookOpen className="h-8 w-8 opacity-80" />
                          </div>
                        )}
                        <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-black text-violet-700">
                          Certificado Incluso
                        </span>
                        <h3 className="text-base font-black text-violet-950 mt-2 line-clamp-2">
                          {c.title}
                        </h3>
                        <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed line-clamp-2">
                          {c.description ||
                            'Formação prática com certificação nacional e projetos para portfólio.'}
                        </p>
                      </div>

                      <div className="mt-6 pt-4 border-t border-violet-100 flex items-center justify-between">
                        <div>
                          <span className="block text-[10px] text-muted-foreground">Valor</span>
                          <strong className="text-sm font-black text-violet-950">
                            {c.price && c.price > 0 ? `R$ ${c.price}` : 'Grátis'}
                          </strong>
                        </div>
                        <Link to={`/cursos/${c.slug || c.id}`}>
                          <Button
                            size="sm"
                            className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold"
                          >
                            Ver Curso
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Aba 2: Últimas Postagens */}
            <TabsContent value="postagens" className="space-y-6">
              <div className="flex justify-end">
                <Link to="/comunidade/feed">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-xl border-violet-200 text-xs font-bold text-violet-700 hover:bg-violet-50 gap-1"
                  >
                    Ver Todas as Notícias <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>

              {loadingData ? (
                <div className="py-16 text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-violet-600 mx-auto" />
                  <p className="mt-2 text-xs text-muted-foreground">Carregando postagens...</p>
                </div>
              ) : posts.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-violet-200 bg-white p-12 text-center max-w-md mx-auto">
                  <FileText className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm font-bold text-slate-700">
                    Nenhuma postagem disponível no momento.
                  </p>
                </div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {posts.slice(0, 3).map((p) => (
                    <div
                      key={p.id}
                      className="rounded-3xl border border-violet-100 bg-white p-6 shadow-xs hover:shadow-md transition flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-3">
                          <span className="rounded-full bg-pink-100 text-pink-700 text-[10px] font-black px-2.5 py-0.5">
                            Em Destaque
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            {new Date(p.created).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                        <h3 className="text-base font-black text-violet-950 line-clamp-2">
                          {p.title || 'Novidade na Comunidade MudarCurso'}
                        </h3>
                        <p className="mt-2 text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                          {p.summary ||
                            p.content?.slice(0, 140) ||
                            'Confira as novidades do ecossistema criativo da MudarCurso.'}
                        </p>
                      </div>

                      <div className="mt-6 pt-4 border-t border-violet-100 flex items-center justify-between">
                        <Link
                          to={p.slug ? `/p/${p.slug}` : `/comunidade/feed`}
                          className="text-xs font-bold text-violet-700 hover:underline flex items-center gap-1"
                        >
                          Ler post completo <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </section>

        {/* =====================================================================
            6. "POR QUE NOS ESCOLHER — VANTAGENS DO MERCADO CRIATIVO" (6 CARDS EXATOS)
            ===================================================================== */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-black uppercase tracking-wider text-violet-600">
              Por que nos Escolher
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-violet-950 tracking-tight mt-1 font-display">
              Vantagens do Mercado Criativo
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Estrutura pedagógica completa desenhada para colocar você no mercado de trabalho.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {/* Card 1 */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 sm:p-8 shadow-xs hover:shadow-md transition">
              <div className="h-12 w-12 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center mb-4">
                <Zap className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-black text-violet-950">Resultados Rápidos</h3>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                Comece a aplicar o conhecimento desde a primeira aula com projetos direcionados.
              </p>
              <div className="mt-4 pt-3 border-t border-violet-100 flex flex-wrap gap-1.5 text-[11px] font-bold text-violet-700">
                <span className="bg-violet-50 px-2 py-0.5 rounded-md">Projetos reais</span>
                <span className="bg-violet-50 px-2 py-0.5 rounded-md">Portfólio pronto</span>
                <span className="bg-violet-50 px-2 py-0.5 rounded-md">Feedback imediato</span>
              </div>
            </div>

            {/* Card 2 */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 sm:p-8 shadow-xs hover:shadow-md transition">
              <div className="h-12 w-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-black text-violet-950">Garantia de 30 Dias</h3>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                Não gostou? Devolvemos 100% do seu investimento sem burocracia.
              </p>
              <div className="mt-4 pt-3 border-t border-violet-100 flex flex-wrap gap-1.5 text-[11px] font-bold text-emerald-700">
                <span className="bg-emerald-50 px-2 py-0.5 rounded-md">Sem perguntas</span>
                <span className="bg-emerald-50 px-2 py-0.5 rounded-md">Reembolso total</span>
                <span className="bg-emerald-50 px-2 py-0.5 rounded-md">Processo simples</span>
              </div>
            </div>

            {/* Card 3 */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 sm:p-8 shadow-xs hover:shadow-md transition">
              <div className="h-12 w-12 rounded-2xl bg-pink-100 text-pink-700 flex items-center justify-center mb-4">
                <Award className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-black text-violet-950">Certificado Reconhecido</h3>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                Certificados com QR Code verificável aceitos pelas principais empresas.
              </p>
              <div className="mt-4 pt-3 border-t border-violet-100 flex flex-wrap gap-1.5 text-[11px] font-bold text-pink-700">
                <span className="bg-pink-50 px-2 py-0.5 rounded-md">Validação online</span>
                <span className="bg-pink-50 px-2 py-0.5 rounded-md">Currículo turbinado</span>
                <span className="bg-pink-50 px-2 py-0.5 rounded-md">Credibilidade</span>
              </div>
            </div>

            {/* Card 4 */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 sm:p-8 shadow-xs hover:shadow-md transition">
              <div className="h-12 w-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center mb-4">
                <Clock className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-black text-violet-950">Acesso Vitalício</h3>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                Estude no seu ritmo e reveja as aulas quantas vezes quiser.
              </p>
              <div className="mt-4 pt-3 border-t border-violet-100 flex flex-wrap gap-1.5 text-[11px] font-bold text-purple-700">
                <span className="bg-purple-50 px-2 py-0.5 rounded-md">Sem prazo limite</span>
                <span className="bg-purple-50 px-2 py-0.5 rounded-md">Atualizações grátis</span>
                <span className="bg-purple-50 px-2 py-0.5 rounded-md">Suporte contínuo</span>
              </div>
            </div>

            {/* Card 5 */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 sm:p-8 shadow-xs hover:shadow-md transition">
              <div className="h-12 w-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-black text-violet-950">Comunidade Exclusiva</h3>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                Conecte-se com milhares de profissionais e faça networking real.
              </p>
              <div className="mt-4 pt-3 border-t border-violet-100 flex flex-wrap gap-1.5 text-[11px] font-bold text-amber-700">
                <span className="bg-amber-50 px-2 py-0.5 rounded-md">Fóruns ativos</span>
                <span className="bg-amber-50 px-2 py-0.5 rounded-md">Eventos online</span>
                <span className="bg-amber-50 px-2 py-0.5 rounded-md">Parcerias</span>
              </div>
            </div>

            {/* Card 6 */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 sm:p-8 shadow-xs hover:shadow-md transition">
              <div className="h-12 w-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center mb-4">
                <GraduationCap className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-black text-violet-950">Metodologia Comprovada</h3>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                Aprenda com quem já transformou milhares de carreiras no mercado.
              </p>
              <div className="mt-4 pt-3 border-t border-violet-100 flex flex-wrap gap-1.5 text-[11px] font-bold text-blue-700">
                <span className="bg-blue-50 px-2 py-0.5 rounded-md">95% aprovação</span>
                <span className="bg-blue-50 px-2 py-0.5 rounded-md">Cases de sucesso</span>
                <span className="bg-blue-50 px-2 py-0.5 rounded-md">Mentoria</span>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            7. CTA
            ===================================================================== */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="rounded-3xl sm:rounded-[2.5rem] bg-gradient-to-r from-violet-900 via-purple-900 to-indigo-900 p-8 sm:p-14 text-center text-white shadow-xl space-y-5">
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight font-display">
              Comece sua transformação
            </h2>
            <p className="text-sm sm:text-base text-violet-100/90 max-w-xl mx-auto font-medium">
              Junte-se a mais de 50.000 profissionais criativos
            </p>
            <div className="pt-2">
              <Link to="/catalogo">
                <Button
                  size="lg"
                  className="rounded-2xl bg-gradient-to-r from-pink-500 to-violet-500 hover:from-pink-600 hover:to-violet-600 text-white font-black text-sm px-8 shadow-lg h-12"
                >
                  Explorar Cursos
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* =====================================================================
            8. DEPOIMENTOS "HISTÓRIAS DE TRANSFORMAÇÃO"
            ===================================================================== */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-black uppercase tracking-wider text-violet-600">
              Histórias Reais
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-violet-950 tracking-tight mt-1 font-display">
              Histórias de Transformação
            </h2>
          </div>

          <div className="max-w-3xl mx-auto rounded-3xl border border-violet-100 bg-white p-8 sm:p-12 shadow-sm text-center relative overflow-hidden">
            <div className="flex justify-center items-center gap-1 text-amber-500 mb-6">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="h-5 w-5 fill-amber-500" />
              ))}
            </div>

            <blockquote className="text-base sm:text-xl text-slate-800 leading-relaxed font-medium italic">
              "Mudei completamente minha carreira depois dos cursos. Saí de um emprego que não me
              realizava para montar meu próprio estúdio. Em 6 meses já estava faturando mais do que
              antes!"
            </blockquote>

            <div className="mt-8 pt-6 border-t border-violet-100 flex flex-col sm:flex-row items-center justify-center gap-4">
              <div className="h-14 w-14 rounded-full bg-gradient-to-tr from-pink-500 to-violet-600 text-white font-black flex items-center justify-center text-lg ring-4 ring-violet-100">
                MS
              </div>
              <div className="text-center sm:text-left">
                <strong className="block text-base font-black text-violet-950">
                  Mariana Santos
                </strong>
                <span className="block text-xs text-muted-foreground font-semibold">
                  Designer Gráfica · Studio Criativo
                </span>
              </div>
              <div className="sm:ml-4 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 text-xs font-extrabold">
                +340% na renda
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            9. BUSCADOR DE CARREIRAS "DESCUBRA PARA ONDE SEUS INTERESSES PODEM TE LEVAR"
            ===================================================================== */}
        <section id="buscador-carreiras" className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="rounded-3xl sm:rounded-[2.5rem] bg-gradient-to-br from-violet-50/80 via-purple-50/50 to-pink-50/60 p-6 sm:p-12 border border-violet-100 shadow-xs">
            <div className="max-w-2xl mb-8">
              <span className="text-xs font-black uppercase tracking-wider text-violet-600">
                Buscador Inteligente
              </span>
              <h2 className="text-2xl sm:text-4xl font-black text-violet-950 tracking-tight mt-1 font-display">
                Descubra para onde seus interesses podem te levar
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Escolha até 5 áreas, interesses ou habilidades nas quais você gosta de mergulhar,
                recebe elogios ou sente curiosidade de aprender.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <span className="text-xs font-black text-violet-800 bg-violet-100 px-3 py-1 rounded-full">
                  Seus Interesses {selectedInterests.length}/5 selecionados
                </span>
                {selectedInterests.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedInterests([])}
                    className="text-xs text-muted-foreground hover:text-violet-600 underline font-semibold"
                  >
                    Limpar
                  </button>
                )}
              </div>
            </div>

            {/* Chips Selecionáveis */}
            <div className="flex flex-wrap gap-2 mb-8">
              {AVAILABLE_INTERESTS.map((interest) => {
                const isSelected = selectedInterests.includes(interest)
                return (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => toggleInterest(interest)}
                    className={`rounded-2xl px-4 py-2 text-xs font-bold transition-all ${
                      isSelected
                        ? 'bg-violet-600 text-white shadow-sm ring-2 ring-violet-300 scale-[1.02]'
                        : 'bg-white hover:bg-violet-50 text-slate-700 border border-violet-200/80'
                    }`}
                  >
                    {interest}
                  </button>
                )
              })}
            </div>

            {/* Painel "Carreiras Sugeridas" */}
            <div className="rounded-2xl bg-white border border-violet-100 p-6 shadow-xs">
              <h3 className="text-sm font-black text-violet-950 uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-pink-500" />
                Carreiras Sugeridas
              </h3>

              {suggestedCareers.length === 0 ? (
                <p className="mt-3 text-xs text-muted-foreground italic">
                  Selecione seus interesses para ver sugestões de carreiras
                </p>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {suggestedCareers.map((cName) => (
                    <div
                      key={cName}
                      className="rounded-xl bg-violet-50/60 border border-violet-100 p-4 flex items-center justify-between"
                    >
                      <div>
                        <strong className="block text-sm font-black text-violet-950">
                          {cName}
                        </strong>
                        <span className="text-[11px] text-violet-700 font-semibold">
                          Compatibilidade Alta
                        </span>
                      </div>
                      <Link
                        to="/explorar-carreiras"
                        onClick={() =>
                          trackCareerSuggestedClick(cName, selectedInterests.join(', '))
                        }
                      >
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 text-xs font-bold text-violet-700 hover:bg-violet-100 rounded-lg gap-1"
                        >
                          Ver <ChevronRight className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* =====================================================================
            10. "O QUE SÃO AS INDÚSTRIAS CRIATIVAS?" (TEXTO VERBATIM + 8 CARDS)
            ===================================================================== */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-xs font-black uppercase tracking-wider text-violet-600">
              Visão de Ecossistema
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-violet-950 tracking-tight mt-1 font-display">
              O que são as Indústrias Criativas?
            </h2>
            <p className="mt-3 text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
              Quando falamos em "criativo", não é só pintura e palco: as indústrias criativas
              movimentam bilhões e combinam arte, tecnologia, comunicação e estratégia em negócios
              de alto crescimento.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {/* Card 1 */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 shadow-xs hover:shadow-md transition">
              <div className="flex items-center gap-2 mb-3">
                <Palette className="h-5 w-5 text-violet-600" />
                <h3 className="text-base font-black text-violet-950">Design & Artes Visuais</h3>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-600 mb-4">
                <li>• Designer Gráfico</li>
                <li>• Ilustrador</li>
                <li>• Fotógrafo</li>
                <li className="text-[11px] text-violet-700 font-bold">+1 mais carreiras</li>
              </ul>
            </div>

            {/* Card 2 */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 shadow-xs hover:shadow-md transition">
              <div className="flex items-center gap-2 mb-3">
                <Code className="h-5 w-5 text-indigo-600" />
                <h3 className="text-base font-black text-violet-950">Tecnologia Criativa</h3>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-600 mb-4">
                <li>• UX Designer</li>
                <li>• Front-end Dev</li>
                <li>• Product Designer</li>
                <li className="text-[11px] text-violet-700 font-bold">+1 mais carreiras</li>
              </ul>
            </div>

            {/* Card 3 */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 shadow-xs hover:shadow-md transition">
              <div className="flex items-center gap-2 mb-3">
                <Film className="h-5 w-5 text-pink-600" />
                <h3 className="text-base font-black text-violet-950">Audiovisual</h3>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-600 mb-4">
                <li>• Editor de Vídeo</li>
                <li>• Diretor</li>
                <li>• Roteirista</li>
                <li className="text-[11px] text-violet-700 font-bold">+1 mais carreiras</li>
              </ul>
            </div>

            {/* Card 4 */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 shadow-xs hover:shadow-md transition">
              <div className="flex items-center gap-2 mb-3">
                <Gamepad2 className="h-5 w-5 text-purple-600" />
                <h3 className="text-base font-black text-violet-950">Games & Entretenimento</h3>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-600 mb-4">
                <li>• Game Designer</li>
                <li>• Dev de Games</li>
                <li>• Streamer</li>
                <li className="text-[11px] text-violet-700 font-bold">+1 mais carreiras</li>
              </ul>
            </div>

            {/* Card 5 */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 shadow-xs hover:shadow-md transition">
              <div className="flex items-center gap-2 mb-3">
                <Music className="h-5 w-5 text-amber-600" />
                <h3 className="text-base font-black text-violet-950">Música & Áudio</h3>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-600 mb-4">
                <li>• Produtor Musical</li>
                <li>• Sound Designer</li>
                <li>• Podcaster</li>
                <li className="text-[11px] text-violet-700 font-bold">+1 mais carreiras</li>
              </ul>
            </div>

            {/* Card 6 */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 shadow-xs hover:shadow-md transition">
              <div className="flex items-center gap-2 mb-3">
                <ShoppingBag className="h-5 w-5 text-rose-600" />
                <h3 className="text-base font-black text-violet-950">Moda & Lifestyle</h3>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-600 mb-4">
                <li>• Designer de Moda</li>
                <li>• Stylist</li>
                <li>• Influencer</li>
                <li className="text-[11px] text-violet-700 font-bold">+1 mais carreiras</li>
              </ul>
            </div>

            {/* Card 7 */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 shadow-xs hover:shadow-md transition">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="h-5 w-5 text-emerald-600" />
                <h3 className="text-base font-black text-violet-950">Marketing Digital</h3>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-600 mb-4">
                <li>• Social Media</li>
                <li>• Copywriter</li>
                <li>• Brand Manager</li>
                <li className="text-[11px] text-violet-700 font-bold">+1 mais carreiras</li>
              </ul>
            </div>

            {/* Card 8 */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 shadow-xs hover:shadow-md transition">
              <div className="flex items-center gap-2 mb-3">
                <Briefcase className="h-5 w-5 text-blue-600" />
                <h3 className="text-base font-black text-violet-950">Negócios Criativos</h3>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-600 mb-4">
                <li>• Empreendedor</li>
                <li>• Consultor</li>
                <li>• Gestor de Projetos</li>
                <li className="text-[11px] text-violet-700 font-bold">+1 mais carreiras</li>
              </ul>
            </div>
          </div>

          <div className="text-center mt-8">
            <Link to="/explorar-carreiras">
              <Button
                size="lg"
                className="rounded-2xl bg-violet-600 hover:bg-violet-700 text-white font-black text-xs px-8 shadow-sm gap-2"
              >
                <span>Explorar Todas as Áreas</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </section>

        {/* =====================================================================
            11. "PARA JOVENS E QUEM ESTÁ RECOMEÇANDO"
            ===================================================================== */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="rounded-3xl sm:rounded-[2.5rem] bg-gradient-to-br from-purple-950 via-violet-900 to-indigo-950 p-8 sm:p-14 text-white shadow-xl space-y-10">
            <div className="max-w-2xl">
              <span className="text-xs font-black uppercase tracking-wider text-pink-300">
                Início e Transição
              </span>
              <h2 className="text-2xl sm:text-4xl font-black tracking-tight mt-1 font-display">
                Para Jovens e Quem Está Recomeçando
              </h2>
              <p className="mt-2 text-sm text-violet-100/90 font-medium">
                Quer uma carreira nas Indústrias Criativas?
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl bg-white/10 border border-white/15 p-6 backdrop-blur-xs space-y-2">
                <span className="text-2xl">🔍</span>
                <h3 className="text-base font-black">Descubra Funções</h3>
                <p className="text-xs text-violet-100/80 leading-relaxed">
                  Conheça profissões que você talvez nunca tenha ouvido falar, mas que combinam com
                  o que você ama fazer no dia a dia.
                </p>
              </div>

              <div className="rounded-2xl bg-white/10 border border-white/15 p-6 backdrop-blur-xs space-y-2">
                <span className="text-2xl">📊</span>
                <h3 className="text-base font-black">Entenda o Mercado</h3>
                <p className="text-xs text-violet-100/80 leading-relaxed">
                  Salários reais praticados, modalidades de trabalho (CLT, PJ, freela) e ritmo de
                  crescimento no Brasil.
                </p>
              </div>

              <div className="rounded-2xl bg-white/10 border border-white/15 p-6 backdrop-blur-xs space-y-2">
                <span className="text-2xl">🎓</span>
                <h3 className="text-base font-black">Encontre Formação</h3>
                <p className="text-xs text-violet-100/80 leading-relaxed">
                  Cursos práticos e acessíveis para você não perder tempo com teorias vazias e
                  construir repertório sólido.
                </p>
              </div>

              <div className="rounded-2xl bg-white/10 border border-white/15 p-6 backdrop-blur-xs space-y-2">
                <span className="text-2xl">🚀</span>
                <h3 className="text-base font-black">Construa Experiência</h3>
                <p className="text-xs text-violet-100/80 leading-relaxed">
                  Exercícios práticos que viram peças de portfólio para você comprovar sua
                  capacidade logo na largada.
                </p>
              </div>
            </div>

            <div className="flex justify-center sm:justify-start">
              <Link to="/quiz-carreira">
                <Button
                  size="lg"
                  className="rounded-2xl bg-pink-500 hover:bg-pink-600 text-white font-black text-xs px-8 shadow-md h-12"
                >
                  Começar Minha Jornada
                </Button>
              </Link>
            </div>

            {/* Bloco Sentindo-se Inspirado(a)? */}
            <div className="rounded-3xl bg-white/10 border border-white/15 p-6 sm:p-8 backdrop-blur-md space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-amber-300" />
                <h3 className="text-base sm:text-lg font-black">Sentindo-se Inspirado(a)?</h3>
              </div>
              <p className="text-xs sm:text-sm text-violet-100/90 leading-relaxed font-medium">
                Existem muitas maneiras acessíveis e econômicas de entrar nas Indústrias Criativas:
              </p>
              <ul className="grid gap-2 sm:grid-cols-2 text-xs text-violet-100/80">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Aulas gravadas e ao vivo com professores atuantes no mercado.</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>
                    Softwares gratuitos e de código aberto para treinar no seu computador.
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Comunidades ativas para tirar dúvidas e receber feedbacks honestos.</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>
                    Oportunidades de freelas e estágios de nível inicial divulgadas toda semana.
                  </span>
                </li>
              </ul>
              <div className="pt-2 border-t border-white/10 text-xs text-amber-300 font-extrabold">
                Transforme o hobby de hoje na carreira (ou renda extra) de amanhã
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            12. "CRIATIVIDADE NÃO É SÓ SABER DESENHAR — PRECISA SER 'BOM EM ARTE'? NÃO!"
            ===================================================================== */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-black uppercase tracking-wider text-violet-600">
              Desmistificando o Talento
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-violet-950 tracking-tight mt-1 font-display">
              Criatividade não é só saber desenhar
            </h2>
            <p className="mt-2 text-base font-black text-violet-700">
              Precisa ser "bom em arte"? Não!
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            {/* Gente de Exatas */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 sm:p-8 shadow-xs hover:shadow-md transition">
              <div className="h-12 w-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center mb-4">
                <BarChart3 className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-black text-violet-950">Gente de Exatas</h3>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                Raciocínio lógico, métricas e estruturação combinados à inovação.
              </p>
              <ul className="mt-4 space-y-1.5 text-xs text-slate-700 font-bold border-t border-violet-100 pt-3">
                <li>• Data Analyst</li>
                <li>• Dev de Games</li>
                <li>• Growth Hacker</li>
                <li>• Engenheiro de Áudio</li>
              </ul>
            </div>

            {/* Gente de Humanas */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 sm:p-8 shadow-xs hover:shadow-md transition">
              <div className="h-12 w-12 rounded-2xl bg-pink-100 text-pink-700 flex items-center justify-center mb-4">
                <Brain className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-black text-violet-950">Gente de Humanas</h3>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                Empatia, storytelling, pesquisa comportamental e comunicação.
              </p>
              <ul className="mt-4 space-y-1.5 text-xs text-slate-700 font-bold border-t border-violet-100 pt-3">
                <li>• Copywriter</li>
                <li>• Roteirista</li>
                <li>• UX Researcher</li>
                <li>• Community Manager</li>
              </ul>
            </div>

            {/* Gente de Negócios */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 sm:p-8 shadow-xs hover:shadow-md transition">
              <div className="h-12 w-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
                <Lightbulb className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-black text-violet-950">Gente de Negócios</h3>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                Visão de viabilidade, liderança executiva e monetização sustentável.
              </p>
              <ul className="mt-4 space-y-1.5 text-xs text-slate-700 font-bold border-t border-violet-100 pt-3">
                <li>• Product Manager</li>
                <li>• Produtor Executivo</li>
                <li>• Account Manager</li>
                <li>• Empreendedor</li>
              </ul>
            </div>
          </div>

          <div className="mt-8 rounded-2xl bg-violet-50 border border-violet-200/80 p-5 text-center max-w-2xl mx-auto text-xs sm:text-sm font-bold text-violet-950">
            Combinar talento criativo com raciocínio analítico ou visão de negócios é exatamente o
            que muitas empresas procuram hoje.
          </div>
        </section>

        {/* =====================================================================
            13. "PARA EMPRESAS E EMPREGADORES — INSPIRE E DESENVOLVA NOVOS TALENTOS"
            ===================================================================== */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="rounded-3xl sm:rounded-[2.5rem] border border-violet-100 bg-white p-8 sm:p-14 shadow-sm space-y-10">
            <div className="max-w-2xl">
              <span className="text-xs font-black uppercase tracking-wider text-violet-600">
                Conexão Corporativa
              </span>
              <h2 className="text-2xl sm:text-4xl font-black text-violet-950 tracking-tight mt-1 font-display">
                Para Empresas e Empregadores
              </h2>
              <p className="mt-2 text-sm text-muted-foreground font-medium">
                Inspire e desenvolva novos talentos
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl bg-violet-50/70 border border-violet-100 p-6 space-y-2">
                <Video className="h-6 w-6 text-violet-600" />
                <h3 className="text-base font-black text-violet-950">Palestras Online</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Apresente os bastidores da sua empresa e cases reais para milhares de alunos em
                  formação.
                </p>
              </div>

              <div className="rounded-2xl bg-violet-50/70 border border-violet-100 p-6 space-y-2">
                <Users className="h-6 w-6 text-indigo-600" />
                <h3 className="text-base font-black text-violet-950">Rodas de Conversa</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Espaço intimista com seus profissionais seniores respondendo dúvidas de transição
                  de carreira.
                </p>
              </div>

              <div className="rounded-2xl bg-violet-50/70 border border-violet-100 p-6 space-y-2">
                <Flame className="h-6 w-6 text-pink-600" />
                <h3 className="text-base font-black text-violet-950">Desafios Reais</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Proponha briefings práticos da sua empresa como desafios avaliados com premiações
                  e reconhecimento.
                </p>
              </div>

              <div className="rounded-2xl bg-violet-50/70 border border-violet-100 p-6 space-y-2">
                <Briefcase className="h-6 w-6 text-emerald-600" />
                <h3 className="text-base font-black text-violet-950">Vagas e Estágios</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Divulgue processos seletivos diretamente para um banco de talentos engajado e
                  pré-qualificado.
                </p>
              </div>
            </div>

            {/* Bloco "Mês MudarCurso de Carreiras Criativas" */}
            <div className="rounded-3xl bg-gradient-to-r from-violet-900 to-purple-900 p-6 sm:p-10 text-white space-y-6">
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-pink-300">
                  Iniciativa Anual
                </span>
                <h3 className="text-xl sm:text-2xl font-black mt-1 font-display">
                  Mês MudarCurso de Carreiras Criativas
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-violet-100/90 leading-relaxed max-w-2xl">
                  Uma iniciativa anual que conecta empresas, escolas e pessoas em transição de
                  carreira através de feiras virtuais, mentorias e workshops.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3 pt-2">
                <Button
                  onClick={() => openCompanyModal('empresa')}
                  className="rounded-2xl bg-white hover:bg-violet-50 text-violet-950 font-black text-xs h-12 shadow-sm"
                >
                  Cadastrar Minha Empresa
                </Button>

                <Button
                  onClick={() => openCompanyModal('oportunidade')}
                  className="rounded-2xl bg-pink-500 hover:bg-pink-600 text-white font-black text-xs h-12 shadow-sm"
                >
                  Cadastrar Oportunidades
                </Button>

                <Button
                  onClick={() => openCompanyModal('embaixador')}
                  variant="outline"
                  className="rounded-2xl border-white/30 text-white hover:bg-white/10 font-bold text-xs h-12"
                >
                  Ser Embaixador(a)
                </Button>
              </div>
              <p className="text-[11px] text-violet-200/80">
                * Oportunidades para Jovens 16+: divulgue estágios, bootcamps, hackathons e vagas de
                nível inicial.
              </p>
            </div>
          </div>
        </section>

        {/* =====================================================================
            14. "PROGRAMA DE CARREIRAS CRIATIVAS — PREPARE SEUS ALUNOS PARA CARREIRAS QUE EXISTEM DE VERDADE"
            ===================================================================== */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="text-xs font-black uppercase tracking-wider text-violet-600">
              Solução Educacional Completa
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-violet-950 tracking-tight mt-1 font-display">
              Programa de Carreiras Criativas
            </h2>
            <p className="mt-1 text-sm font-bold text-violet-700">
              Prepare seus alunos para carreiras que existem de verdade
            </p>
            <p className="mt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Um programa completo com planos de aula, vídeos, eventos e módulos online feito para
              escolas, EJA, projetos sociais, institutos e faculdades de todo o Brasil.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
              <Button
                onClick={() => openCompanyModal('parceria_institucional')}
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-10 px-6 shadow-xs"
              >
                Conhecer o Programa Completo
              </Button>
              <Button
                onClick={() => openCompanyModal('parceria_institucional')}
                variant="outline"
                className="rounded-xl border-violet-200 text-violet-700 hover:bg-violet-50 font-bold text-xs h-10 px-6"
              >
                Falar com a Equipe
              </Button>
            </div>
          </div>

          {/* 4 Selos Institucionais */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-10">
            <div className="rounded-2xl border border-violet-100 bg-white p-5 shadow-xs">
              <span className="text-xs font-black text-violet-700 uppercase tracking-wide">
                Pronto para usar
              </span>
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                Materiais estruturados passo a passo para o professor aplicar em sala sem
                sobrecarga.
              </p>
            </div>

            <div className="rounded-2xl border border-violet-100 bg-white p-5 shadow-xs">
              <span className="text-xs font-black text-violet-700 uppercase tracking-wide">
                Conectado ao mercado
              </span>
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                Demandas atuais de profissões digitais e novos formatos de remuneração.
              </p>
            </div>

            <div className="rounded-2xl border border-violet-100 bg-white p-5 shadow-xs">
              <span className="text-xs font-black text-violet-700 uppercase tracking-wide">
                Alinhado à BNCC
              </span>
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                Competências gerais de projeto de vida, pensamento crítico e cultura digital.
              </p>
            </div>

            <div className="rounded-2xl border border-violet-100 bg-white p-5 shadow-xs">
              <span className="text-xs font-black text-violet-700 uppercase tracking-wide">
                Para todos os públicos
              </span>
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                Adaptações pensadas para Ensino Fundamental II, Médio, EJA e programas sociais.
              </p>
            </div>
          </div>

          {/* Stats do Programa */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 rounded-3xl bg-violet-50/70 border border-violet-100 p-6 text-center mb-10">
            <div>
              <span className="text-2xl sm:text-3xl font-black text-violet-950">6+</span>
              <p className="text-xs font-bold text-slate-600">Planos de Aula</p>
            </div>
            <div>
              <span className="text-2xl sm:text-3xl font-black text-violet-950">7+</span>
              <p className="text-xs font-bold text-slate-600">Vídeos Didáticos</p>
            </div>
            <div>
              <span className="text-2xl sm:text-3xl font-black text-violet-950">5</span>
              <p className="text-xs font-bold text-slate-600">Eventos ao Vivo</p>
            </div>
            <div>
              <span className="text-2xl sm:text-3xl font-black text-violet-950">6</span>
              <p className="text-xs font-bold text-slate-600">Módulos E-learning</p>
            </div>
          </div>

          {/* TABS: Planos de Aula / Vídeos / Eventos / E-learning */}
          <Tabs defaultValue="planos" className="space-y-6">
            <div className="flex justify-center">
              <TabsList className="bg-white border border-violet-100 p-1 rounded-2xl shadow-xs">
                <TabsTrigger
                  value="planos"
                  className="rounded-xl text-xs font-bold data-[state=active]:bg-violet-600 data-[state=active]:text-white"
                >
                  Planos de Aula
                </TabsTrigger>
                <TabsTrigger
                  value="videos"
                  className="rounded-xl text-xs font-bold data-[state=active]:bg-violet-600 data-[state=active]:text-white"
                >
                  Vídeos
                </TabsTrigger>
                <TabsTrigger
                  value="eventos"
                  className="rounded-xl text-xs font-bold data-[state=active]:bg-violet-600 data-[state=active]:text-white"
                >
                  Eventos
                </TabsTrigger>
                <TabsTrigger
                  value="elearning"
                  className="rounded-xl text-xs font-bold data-[state=active]:bg-violet-600 data-[state=active]:text-white"
                >
                  E-learning
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Aba Planos de Aula com os 6 planos do usuário */}
            <TabsContent value="planos" className="space-y-6">
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {PLANOS_DE_AULA.map((plano) => (
                  <div
                    key={plano.titulo}
                    className="rounded-3xl border border-violet-100 bg-white p-6 shadow-xs hover:shadow-md transition flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="rounded-full bg-violet-100 text-violet-700 text-[10px] font-black px-2.5 py-0.5">
                          {plano.tag}
                        </span>
                        <span className="text-[11px] text-muted-foreground font-semibold">
                          {plano.duracao}
                        </span>
                      </div>
                      <h4 className="text-base font-black text-violet-950 mt-1">{plano.titulo}</h4>
                      <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                        {plano.objetivos}
                      </p>

                      <div className="mt-4 pt-3 border-t border-violet-100 space-y-2">
                        <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                          Públicos recomendados
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {plano.publicos.map((pub) => (
                            <Badge
                              key={pub}
                              variant="secondary"
                              className="text-[10px] bg-slate-100 text-slate-700"
                            >
                              {pub}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-violet-100 flex items-center justify-between">
                      <span className="text-[11px] text-violet-700 font-bold">{plano.formato}</span>
                      <Button
                        size="sm"
                        onClick={() => openCompanyModal('parceria_institucional')}
                        className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold gap-1"
                      >
                        <Download className="h-3 w-3" />
                        Acessar
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>

            {/* Aba Vídeos */}
            <TabsContent value="videos">
              <div className="rounded-3xl border border-violet-100 bg-white p-8 sm:p-12 text-center max-w-2xl mx-auto space-y-4">
                <Video className="h-12 w-12 text-violet-600 mx-auto" />
                <h3 className="text-lg font-black text-violet-950">
                  7+ Vídeos Didáticos de Carreiras Criativas
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Entrevistas de campo com profissionais de Design, Games, Áudio e Negócios Digitais
                  mostrando rotina de estúdios e salários.
                </p>
                <Button
                  onClick={() => openCompanyModal('parceria_institucional')}
                  className="rounded-xl bg-violet-600 text-white text-xs font-bold"
                >
                  Liberar Acesso Institucional
                </Button>
              </div>
            </TabsContent>

            {/* Aba Eventos */}
            <TabsContent value="eventos">
              <div className="rounded-3xl border border-violet-100 bg-white p-8 sm:p-12 text-center max-w-2xl mx-auto space-y-4">
                <Calendar className="h-12 w-12 text-pink-500 mx-auto" />
                <h3 className="text-lg font-black text-violet-950">
                  5 Rodadas de Mentoria e Feira Virtual
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Eventos ao vivo integrados ao calendário da sua escola com palestrantes convidados
                  da indústria.
                </p>
                <Button
                  onClick={() => openCompanyModal('parceria_institucional')}
                  className="rounded-xl bg-violet-600 text-white text-xs font-bold"
                >
                  Agendar para Minha Escola
                </Button>
              </div>
            </TabsContent>

            {/* Aba E-learning */}
            <TabsContent value="elearning">
              <div className="rounded-3xl border border-violet-100 bg-white p-8 sm:p-12 text-center max-w-2xl mx-auto space-y-4">
                <Laptop className="h-12 w-12 text-indigo-600 mx-auto" />
                <h3 className="text-lg font-black text-violet-950">6 Módulos Online Interativos</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Aulas assíncronas com quizes automáticos e acompanhamento pedagógico do progresso
                  de cada turma.
                </p>
                <Button
                  onClick={() => openCompanyModal('parceria_institucional')}
                  className="rounded-xl bg-violet-600 text-white text-xs font-bold"
                >
                  Solicitar Demonstração
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </section>

        {/* =====================================================================
            15. "VISÃO COMPARATIVA — COMO CADA RECURSO TRANSFORMA A EXPERIÊNCIA"
            ===================================================================== */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-black uppercase tracking-wider text-violet-600">
              Mesa Comparativa
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-violet-950 tracking-tight mt-1 font-display">
              Visão Comparativa
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Como cada recurso transforma a experiência pedagógica
            </p>
          </div>

          <div className="overflow-x-auto rounded-3xl border border-violet-100 bg-white shadow-xs">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-violet-50/70 border-b border-violet-100 text-violet-950 font-black">
                  <th className="p-4 sm:p-5">Recurso</th>
                  <th className="p-4 sm:p-5">Função</th>
                  <th className="p-4 sm:p-5">Para o Aluno</th>
                  <th className="p-4 sm:p-5">Para a Instituição</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-violet-100">
                <tr className="hover:bg-violet-50/40 transition">
                  <td className="p-4 sm:p-5 font-black text-violet-950">Planos de Aula</td>
                  <td className="p-4 sm:p-5 text-slate-700">
                    Estrutura pedagógica completa para aplicação direta pelo educador
                  </td>
                  <td className="p-4 sm:p-5 text-slate-600">
                    Aulas dinâmicas, debates práticos e exercícios reais em equipe
                  </td>
                  <td className="p-4 sm:p-5 text-slate-600">
                    Facilidade de implementação sem sobrecarga para o corpo docente
                  </td>
                </tr>
                <tr className="hover:bg-violet-50/40 transition">
                  <td className="p-4 sm:p-5 font-black text-violet-950">Vídeos</td>
                  <td className="p-4 sm:p-5 text-slate-700">
                    Imersão audiovisual com profissionais em estúdios e empresas
                  </td>
                  <td className="p-4 sm:p-5 text-slate-600">
                    Visualização clara do dia a dia e desmistificação das profissões
                  </td>
                  <td className="p-4 sm:p-5 text-slate-600">
                    Material multimídia atraente que retém a atenção dos estudantes
                  </td>
                </tr>
                <tr className="hover:bg-violet-50/40 transition">
                  <td className="p-4 sm:p-5 font-black text-violet-950">Eventos</td>
                  <td className="p-4 sm:p-5 text-slate-700">
                    Encontros ao vivo com especialistas, rodas de mentoria e feiras
                  </td>
                  <td className="p-4 sm:p-5 text-slate-600">
                    Networking real e possibilidade de tirar dúvidas diretamente
                  </td>
                  <td className="p-4 sm:p-5 text-slate-600">
                    Fortalecimento da marca da instituição como polo de inovação
                  </td>
                </tr>
                <tr className="hover:bg-violet-50/40 transition">
                  <td className="p-4 sm:p-5 font-black text-violet-950">E-learning</td>
                  <td className="p-4 sm:p-5 text-slate-700">
                    Ambiente digital autônomo com trilhas, quizes e certificados
                  </td>
                  <td className="p-4 sm:p-5 text-slate-600">
                    Aprendizado no próprio ritmo com comprovação de horas complementares
                  </td>
                  <td className="p-4 sm:p-5 text-slate-600">
                    Relatórios consolidados de engajamento e taxa de conclusão por turma
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* =====================================================================
            16. "PARCERIA INSTITUCIONAL — QUER LEVAR O PROGRAMA PARA SUA INSTITUIÇÃO?"
            ===================================================================== */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="rounded-3xl sm:rounded-[2.5rem] bg-gradient-to-br from-violet-950 via-purple-900 to-indigo-950 p-8 sm:p-14 text-white shadow-xl space-y-8">
            <div className="max-w-3xl space-y-3">
              <span className="text-xs font-black uppercase tracking-wider text-pink-400">
                Parceria Institucional
              </span>
              <h2 className="text-2xl sm:text-4xl font-black tracking-tight font-display">
                Quer levar o programa para sua instituição?
              </h2>
              <p className="text-sm sm:text-base text-violet-100/90 leading-relaxed font-medium">
                Entre em contato conosco para personalizar os materiais e o cronograma para sua
                escola ou projeto social.
              </p>
              <p className="text-xs sm:text-sm text-violet-200/80 leading-relaxed">
                Atendemos escolas públicas e privadas, EJA, projetos sociais, institutos federais e
                faculdades em todo o Brasil.
              </p>
            </div>

            <div className="pt-2">
              <Button
                size="lg"
                onClick={() => openCompanyModal('parceria_institucional')}
                className="rounded-2xl bg-gradient-to-r from-pink-500 to-violet-500 hover:from-pink-600 hover:to-violet-600 text-white font-black text-sm px-8 shadow-lg h-12"
              >
                Solicitar Parceria
              </Button>
            </div>

            {/* 5 Selos Institucionais do Rodapé */}
            <div className="pt-8 border-t border-white/15 grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 text-left">
              <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-xs">
                <strong className="block text-xs font-black text-white">Explorar Cursos</strong>
                <span className="text-[11px] text-violet-200/80">Trilhas práticas</span>
              </div>
              <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-xs">
                <strong className="block text-xs font-black text-white">Materiais Validados</strong>
                <span className="text-[11px] text-violet-200/80">Pedagógicos e práticos</span>
              </div>
              <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-xs">
                <strong className="block text-xs font-black text-white">Suporte Dedicado</strong>
                <span className="text-[11px] text-violet-200/80">Para sua equipe</span>
              </div>
              <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-xs">
                <strong className="block text-xs font-black text-white">100% Brasileiro</strong>
                <span className="text-[11px] text-violet-200/80">Contexto local</span>
              </div>
              <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-xs">
                <strong className="block text-xs font-black text-white">Resultados Reais</strong>
                <span className="text-[11px] text-violet-200/80">Métricas de impacto</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* =====================================================================
          RODAPÉ OFICIAL DA LANDING MUDARCURSO
          ===================================================================== */}
      <footer className="border-t border-violet-100 bg-white py-12 text-xs text-muted-foreground mt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <BrandLogo variant="square" size="sm" interactive={true} href="/" />
              <span className="text-base font-black text-violet-950">MudarCurso</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              Portal educacional brasileiro de formação prática nas Indústrias Criativas e
              Tecnologia.
            </p>
            <p className="text-[11px] text-slate-400">
              © {new Date().getFullYear()} MudarCurso Educação & Tecnologia Ltda.
            </p>
          </div>

          <div>
            <h4 className="font-black text-slate-900 uppercase tracking-wider text-[11px] mb-3">
              Indústrias Criativas
            </h4>
            <ul className="space-y-2">
              <li>
                <Link to="/explorar-carreiras" className="hover:text-violet-600 transition">
                  107+ Carreiras Criativas
                </Link>
              </li>
              <li>
                <Link to="/quiz-carreira" className="hover:text-violet-600 transition">
                  Quiz Vocacional Grátis
                </Link>
              </li>
              <li>
                <a href="#materiais-gratuitos" className="hover:text-violet-600 transition">
                  Materiais em PDF
                </a>
              </li>
              <li>
                <a href="#buscador-carreiras" className="hover:text-violet-600 transition">
                  Buscador de Interesses
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-black text-slate-900 uppercase tracking-wider text-[11px] mb-3">
              Institucional
            </h4>
            <ul className="space-y-2">
              <li>
                <button
                  type="button"
                  onClick={() => openCompanyModal('parceria_institucional')}
                  className="hover:text-violet-600 transition text-left"
                >
                  Programa para Escolas
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openCompanyModal('empresa')}
                  className="hover:text-violet-600 transition text-left"
                >
                  Para Empresas e Empregadores
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openCompanyModal('embaixador')}
                  className="hover:text-violet-600 transition text-left"
                >
                  Programa de Embaixadores
                </button>
              </li>
              <li>
                <Link to="/validar" className="hover:text-violet-600 transition">
                  Validar Certificados
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-black text-slate-900 uppercase tracking-wider text-[11px] mb-3">
              Acesso & Comunidade
            </h4>
            <ul className="space-y-2">
              <li>
                <Link to="/login" className="hover:text-violet-600 transition">
                  Área do Aluno (Login)
                </Link>
              </li>
              <li>
                <Link to="/catalogo" className="hover:text-violet-600 transition">
                  Catálogo Completo
                </Link>
              </li>
              <li>
                <Link to="/comunidade/feed" className="hover:text-violet-600 transition">
                  Feed da Comunidade
                </Link>
              </li>
              <li>
                <Link to="/curso/serpro" className="hover:text-violet-600 transition">
                  Método SERPRÓ
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </footer>

      {/* Modal Reutilizável de Cadastro Institucional / Empresa */}
      <CompanyRegistrationModal type={modalType} open={modalOpen} onOpenChange={setModalOpen} />
    </div>
  )
}
