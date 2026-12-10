import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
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
  Send,
  Zap,
  PlayCircle,
  HelpCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { BrandLogo } from '@/components/common/BrandLogo'
import {
  getHomePageSections,
  getHomePageSeo,
  getHomePageHistorias,
  type HomePageSectionItem,
  type HomePageSeoConfig,
  type HistoriaItem,
  DEFAULT_SEO_CONFIG,
  DEFAULT_HISTORIAS,
} from '@/services/homePage'
import { listCourses } from '@/services/community'
import type { CourseRecord } from '@/types/community'
import { FeaturedTestimonialsSection } from '@/components/home/FeaturedTestimonialsSection'
import { TopRatedCoursesSection } from '@/components/home/TopRatedCoursesSection'

export default function HomePublica() {
  const [sections, setSections] = useState<HomePageSectionItem[]>([])
  const [seoConfig, setSeoConfig] = useState<HomePageSeoConfig>(DEFAULT_SEO_CONFIG)
  const [courses, setCourses] = useState<CourseRecord[]>([])
  const [historias, setHistorias] = useState<HistoriaItem[]>(DEFAULT_HISTORIAS)
  const [loading, setLoading] = useState(true)
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [newsletterSent, setNewsletterSent] = useState(false)

  useEffect(() => {
    let mounted = true

    Promise.all([
      getHomePageSections(),
      getHomePageSeo(),
      listCourses().catch(() => []),
      getHomePageHistorias().catch(() => DEFAULT_HISTORIAS),
    ])
      .then(([sectionsData, seoData, coursesData, historiasData]) => {
        if (!mounted) return
        if (sectionsData && sectionsData.length > 0) {
          setSections(sectionsData)
        }
        if (seoData) {
          setSeoConfig(seoData)
          // Atualiza SEO da página
          if (seoData.title) {
            document.title = `${seoData.title} Cursos Profissionalizantes & Comunidade`
          }
          if (seoData.description) {
            let metaDesc = document.querySelector("meta[name='description']")
            if (!metaDesc) {
              metaDesc = document.createElement('meta')
              metaDesc.setAttribute('name', 'description')
              document.head.appendChild(metaDesc)
            }
            metaDesc.setAttribute('content', seoData.description)
          }
        }
        if (coursesData && coursesData.length > 0) {
          setCourses(coursesData.filter((c) => c.active !== false))
        }
        if (historiasData && historiasData.length > 0) {
          setHistorias(historiasData)
        }
      })
      .catch((err) => {
        console.warn('Erro ao carregar dados da home pública:', err)
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [])

  // Filtra apenas as seções PUBLICADAS e ordena pela ordem configurada
  const activeSections = sections
    .filter((s) => s.status === 'Publicada')
    .sort((a, b) => a.order - b.order)

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newsletterEmail || !newsletterEmail.includes('@')) {
      toast.error('Por favor, informe um e-mail válido.')
      return
    }
    setNewsletterSent(true)
    toast.success('Inscrição confirmada! Você receberá nossos melhores conteúdos.')
    setNewsletterEmail('')
  }

  return (
    <div className="min-h-screen bg-[#faf8ff] text-slate-900 selection:bg-violet-600 selection:text-white">
      {/* 1. Header do Portal Oficial */}
      <header className="sticky top-0 z-50 border-b border-violet-100/80 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 group">
            <BrandLogo variant="responsive" size="md" interactive={true} />
            <span className="hidden lg:block text-[10px] font-bold text-muted-foreground -mt-4 tracking-wide border-l pl-2.5">
              SERPRÓ · Turmas ao Vivo & Práticas
            </span>
          </Link>

          {/* Links Centrais */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-bold text-slate-600">
            <Link
              to="/carreiras-criativas"
              className="text-violet-700 hover:text-violet-800 transition flex items-center gap-1 font-extrabold"
            >
              <span>Carreiras Criativas</span>
              <span className="rounded-full bg-pink-100 text-pink-700 px-1.5 py-0.2 text-[9px] font-black">
                Novo
              </span>
            </Link>
            <Link to="/catalogo" className="hover:text-violet-600 transition">
              Cursos & Trilhas
            </Link>
            <Link
              to="/quiz-carreira"
              className="hover:text-violet-600 transition flex items-center gap-1"
            >
              <span>Quiz Vocacional</span>
              <span className="rounded-full bg-violet-100 px-1.5 py-0.2 text-[9px] font-black text-violet-700">
                Novo
              </span>
            </Link>
            <Link to="/curso/serpro" className="hover:text-violet-600 transition">
              Método SERPRÓ
            </Link>
            <Link to="/comunidade/feed" className="hover:text-violet-600 transition">
              Comunidade
            </Link>
          </nav>

          {/* Ações Direitas */}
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
            <Link to="/comunidade">
              <Button
                size="sm"
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black shadow-xs gap-1.5"
              >
                <span>Portal do Aluno</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* 2. RENDERIZADOR DINÂMICO DAS SEÇÕES PUBLICADAS (NA ORDEM DO GERENCIADOR) */}
      <main className="space-y-16 sm:space-y-24 py-8 sm:py-12">
        {loading ? (
          <div className="py-24 text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-violet-600 border-t-transparent" />
            <p className="mt-3 text-xs font-bold text-muted-foreground">
              Carregando a melhor experiência da MudarCurso...
            </p>
          </div>
        ) : activeSections.length === 0 ? (
          <div className="mx-auto max-w-md text-center py-24 px-4">
            <div className="mx-auto h-12 w-12 grid place-items-center rounded-2xl bg-violet-100 text-violet-700">
              <Compass className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-lg font-black text-violet-950">
              Nenhuma seção publicada no momento
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Acesse o Gerenciador da Home Page no painel administrativo para publicar suas seções
              favoritas.
            </p>
            <Link to="/comunidade/admin" className="mt-4 inline-block">
              <Button size="sm" className="rounded-xl bg-violet-600 text-white text-xs font-bold">
                Ir para o Admin
              </Button>
            </Link>
          </div>
        ) : (
          activeSections.map((section) => {
            switch (section.id) {
              case 'sec-hero-principal':
              case 'sec-hero-marca':
                return (
                  <HeroSection
                    key={section.id}
                    title={section.title}
                    description={section.description}
                    variante={section.variante}
                  />
                )

              case 'sec-como-funciona':
                return <ComoFuncionaSection key={section.id} variante={section.variante} />

              case 'sec-cursos-destaque':
                return (
                  <CursosDestaqueSection
                    key={section.id}
                    courses={courses}
                    variante={section.variante}
                  />
                )

              case 'sec-descubra-carreiras':
                return <DescubraCarreirasSection key={section.id} variante={section.variante} />

              case 'sec-teste-vocacional':
              case 'sec-teste-vocacional-bento':
                return (
                  <TesteVocacionalCtaSection
                    key={section.id}
                    variante={section.variante}
                    url={section.url || '/quiz-carreira'}
                  />
                )

              case 'sec-mudarcurso-numeros':
                return <MudarcursoNumerosSection key={section.id} variante={section.variante} />

              case 'sec-depoimentos':
              case 'sec-custom-historias-brasil':
                return (
                  <HistoriasSection
                    key={section.id}
                    historias={historias}
                    title={section.title}
                    description={section.description}
                    variante={section.variante}
                  />
                )

              case 'sec-por-que-escolher':
              case 'sec-diferenciais-bento':
              case 'sec-vantagens-mercado':
                return <PorQueEscolherSection key={section.id} variante={section.variante} />

              case 'sec-promocao-destaque':
              case 'sec-banner-promo':
                return (
                  <PromocaoDestaqueSection
                    key={section.id}
                    title={section.title}
                    description={section.description}
                    variante={section.variante}
                  />
                )

              case 'sec-pronto-mudar-curso':
                return <ProntoMudarCursoSection key={section.id} variante={section.variante} />

              case 'sec-newsletter':
                return (
                  <NewsletterSection
                    key={section.id}
                    variante={section.variante}
                    email={newsletterEmail}
                    sent={newsletterSent}
                    onChange={setNewsletterEmail}
                    onSubmit={handleNewsletterSubmit}
                  />
                )

              default:
                if (section.title?.toLowerCase().includes('depoimentos de alunos')) {
                  return <FeaturedTestimonialsSection key={section.id} />
                }
                if (section.title?.toLowerCase().includes('histórias de quem estuda')) {
                  return (
                    <HistoriasSection
                      key={section.id}
                      historias={historias}
                      title={section.title}
                      description={section.description}
                      variante={section.variante}
                    />
                  )
                }
                if (section.title?.toLowerCase().includes('promoção em destaque')) {
                  return (
                    <PromocaoDestaqueSection
                      key={section.id}
                      title={section.title}
                      description={section.description}
                      variante={section.variante}
                    />
                  )
                }
                if (section.title?.toLowerCase().includes('por que escolher')) {
                  return <PorQueEscolherSection key={section.id} variante={section.variante} />
                }
                if (section.title?.toLowerCase().includes('mudarcurso em números')) {
                  return <MudarcursoNumerosSection key={section.id} variante={section.variante} />
                }
                // Se for Custom com link ou outra Nativa
                return <GenericSectionBlock key={section.id} section={section} />
            }
          })
        )}

        {/* Frente 4 — Ranking de cursos por nota (só renderiza com avaliações reais). */}
        <TopRatedCoursesSection />

        {/* Frente 2 — Depoimentos reais de avaliações aprovadas (course_reviews).
           A seção só renderiza quando existem avaliações com comentário. */}
        <FeaturedTestimonialsSection />
      </main>

      {/* 3. Rodapé Oficial */}
      <footer className="border-t border-violet-100 bg-white py-12 text-xs text-muted-foreground">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              <BrandLogo variant="square" size="sm" interactive={true} href="/" />
              <span className="text-base font-black text-violet-950">MudarCurso</span>
            </div>
            <p className="text-xs leading-relaxed max-w-sm text-slate-600">
              {seoConfig.description}
            </p>
            <p className="text-[11px] text-slate-400">
              © {new Date().getFullYear()} MudarCurso Educação & Tecnologia Ltda. Todos os direitos
              reservados.
            </p>
          </div>

          <div>
            <h4 className="font-black text-slate-900 uppercase tracking-wider text-[11px] mb-3">
              Cursos Populares
            </h4>
            <ul className="space-y-2">
              <li>
                <Link to="/catalogo" className="hover:text-violet-600 transition">
                  Informática Essencial
                </Link>
              </li>
              <li>
                <Link to="/catalogo" className="hover:text-violet-600 transition">
                  Excel para Negócios
                </Link>
              </li>
              <li>
                <Link to="/catalogo" className="hover:text-violet-600 transition">
                  Web Design & Front-end
                </Link>
              </li>
              <li>
                <Link to="/catalogo" className="hover:text-violet-600 transition">
                  Design Gráfico Comercial
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-black text-slate-900 uppercase tracking-wider text-[11px] mb-3">
              Navegação
            </h4>
            <ul className="space-y-2">
              <li>
                <Link
                  to="/carreiras-criativas"
                  className="text-violet-600 font-bold hover:underline"
                >
                  Carreiras Criativas (Landing)
                </Link>
              </li>
              <li>
                <Link to="/explorar-carreiras" className="hover:text-violet-600 transition">
                  Explorar 107+ Carreiras
                </Link>
              </li>
              <li>
                <Link to="/quiz-carreira" className="hover:text-violet-600 transition">
                  Quiz de Carreira
                </Link>
              </li>
              <li>
                <Link to="/comunidade/carreiras" className="hover:text-violet-600 transition">
                  101 Profissões
                </Link>
              </li>
              <li>
                <Link to="/validar" className="hover:text-violet-600 transition">
                  Validar Certificado
                </Link>
              </li>
              <li>
                <Link to="/comunidade/feed" className="hover:text-violet-600 transition">
                  Feed de Alunos
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-black text-slate-900 uppercase tracking-wider text-[11px] mb-3">
              Suporte & Atendimento
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed mb-3">
              Segunda a sexta das 08h às 19h. Atendimento humano via WhatsApp e e-mail.
            </p>
            <Link to="/curso/serpro">
              <Button
                size="sm"
                variant="outline"
                className="w-full rounded-xl border-violet-200 text-violet-700 text-xs font-bold hover:bg-violet-50"
              >
                Falar com Consultor
              </Button>
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

/* =====================================================================
   COMPONENTES DAS SEÇÕES INDIVIDUAIS
   ===================================================================== */

function HeroSection({
  title,
  description,
  variante,
}: {
  title: string
  description: string
  variante: string
}) {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl sm:rounded-[2.5rem] bg-gradient-to-br from-violet-950 via-purple-900 to-indigo-950 px-6 py-16 sm:px-12 sm:py-24 text-white shadow-2xl">
        {/* Glow de fundo */}
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-violet-600/30 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-fuchsia-600/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-extrabold text-violet-200 backdrop-blur-md border border-white/15">
            <Sparkles className="h-3.5 w-3.5 text-pink-400" />
            <span>Transformação Profissional SERPRÓ</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1]">
            {title === 'Hero principal' ? 'Mude de curso. Mude de vida.' : title}
          </h1>

          <p className="text-base sm:text-xl text-violet-100/90 leading-relaxed font-medium">
            {description.includes('Mude de curso')
              ? 'Cursos profissionalizantes com turmas ao vivo, projetos práticos de mercado e certificado com validade nacional. Dê o primeiro passo para conquistar um salário melhor.'
              : description}
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
            <Link to="/catalogo">
              <Button
                size="lg"
                className="w-full sm:w-auto rounded-2xl bg-gradient-to-r from-pink-500 to-violet-500 hover:from-pink-600 hover:to-violet-600 text-white font-black text-sm px-8 shadow-lg shadow-pink-500/25 h-12"
              >
                Conhecer os Cursos
              </Button>
            </Link>
            <Link to="/quiz-carreira">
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

          <div className="pt-6 border-t border-white/10 flex flex-wrap items-center gap-6 text-xs text-violet-200/80">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>Aulas ao vivo & gravadas</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>Certificado reconhecido</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>Garantia de 7 dias</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function ComoFuncionaSection({ variante }: { variante: string }) {
  const passos = [
    {
      num: '01',
      titulo: 'Escolha seu curso ou trilha',
      desc: 'Explore nosso catálogo de 101 profissões e encontre a área ideal para o seu objetivo.',
    },
    {
      num: '02',
      titulo: 'Aulas práticas e dinâmicas',
      desc: 'Assista turmas ao vivo com professores experientes ou reveja gravações quando quiser.',
    },
    {
      num: '03',
      titulo: 'Crie projetos para portfólio',
      desc: 'Desenvolva exercícios reais para apresentar em entrevistas de emprego e clientes.',
    },
    {
      num: '04',
      titulo: 'Emita seu certificado',
      desc: 'Receba certificado digital com código de validação pública e carga horária oficial.',
    },
  ]

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="text-xs font-black uppercase tracking-wider text-violet-600">
          Metodologia Descomplicada
        </span>
        <h2 className="text-2xl sm:text-4xl font-black text-violet-950 tracking-tight mt-1">
          Do cadastro ao certificado em 4 passos
        </h2>
        <p className="mt-2 text-xs sm:text-sm text-muted-foreground">
          Uma rota clara e direta para você sair do zero e ingressar no mercado de trabalho.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {passos.map((p) => (
          <div
            key={p.num}
            className="rounded-3xl border border-violet-100 bg-white p-6 shadow-sm hover:shadow-md transition hover:border-violet-300 relative overflow-hidden"
          >
            <span className="text-3xl font-black text-violet-200/80">{p.num}</span>
            <h3 className="mt-2 text-base font-black text-violet-950">{p.titulo}</h3>
            <p className="mt-2 text-xs text-muted-foreground leading-relaxed">{p.desc}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

function CursosDestaqueSection({
  courses,
  variante,
}: {
  courses: CourseRecord[]
  variante: string
}) {
  const displayCourses =
    courses.length > 0
      ? courses.slice(0, 4)
      : [
          {
            id: 'c1',
            title: 'Informática Essencial Completa',
            description: 'Domine Windows, Word, Excel, digitação profissional e internet do zero.',
            price: 297,
            slug: 'informatica-essencial',
          },
          {
            id: 'c2',
            title: 'Excel do Básico aos Dashboards',
            description:
              'Fórmulas avançadas, PROCV, tabela dinâmica e gráficos interativos para empresas.',
            price: 197,
            slug: 'excel-essencial-para-o-trabalho',
          },
          {
            id: 'c3',
            title: 'Web Design & Front-end Moderno',
            description: 'Construa páginas comerciais, portfólios e layouts responsivos.',
            price: 397,
            slug: 'web-designer',
          },
          {
            id: 'c4',
            title: 'Design Gráfico Comercial',
            description:
              'Crie artes profissionais para redes sociais e comunicação visual de marcas.',
            price: 247,
            slug: 'designer-grafico',
          },
        ]

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <span className="text-xs font-black uppercase tracking-wider text-violet-600">
            Formações em Alta
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-violet-950 tracking-tight mt-1">
            Cursos mais procurados da MudarCurso
          </h2>
        </div>
        <Link to="/catalogo">
          <Button
            variant="outline"
            size="sm"
            className="rounded-xl border-violet-200 text-xs font-bold text-violet-700 hover:bg-violet-50 gap-1"
          >
            Ver todos no catálogo <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {displayCourses.map((c: any) => (
          <div
            key={c.id}
            className="rounded-3xl border border-violet-100 bg-white p-5 shadow-sm hover:shadow-md transition hover:border-violet-300 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-black text-violet-700">
                  Certificado Incluso
                </span>
                <span className="flex items-center text-amber-500 text-xs font-bold gap-0.5">
                  <Star className="h-3 w-3 fill-amber-500" /> 4.9
                </span>
              </div>
              <h3 className="text-base font-black text-violet-950 line-clamp-2">{c.title}</h3>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed line-clamp-3">
                {c.description || 'Formação completa com projeto prático e acompanhamento.'}
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-violet-100/70 flex items-center justify-between">
              <div>
                <span className="block text-[10px] text-muted-foreground font-medium">
                  A partir de
                </span>
                <strong className="text-base font-black text-violet-950">
                  {c.price ? `R$ ${c.price}` : 'Grátis'}
                </strong>
              </div>
              <Link to={`/cursos/${c.slug || c.id}`}>
                <Button
                  size="sm"
                  className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black"
                >
                  Matricular
                </Button>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function DescubraCarreirasSection({ variante }: { variante: string }) {
  const carreiras = [
    { title: 'Marketing Digital', vagas: '1.400+ vagas', salario: 'R$ 2.000 a R$ 15.000' },
    { title: 'Design & Criatividade', vagas: '850+ vagas', salario: 'R$ 2.200 a R$ 9.000' },
    { title: 'Tecnologia & Web', vagas: '2.100+ vagas', salario: 'R$ 3.000 a R$ 14.000' },
    { title: 'Administração & Negócios', vagas: '3.000+ vagas', salario: 'R$ 1.800 a R$ 8.000' },
  ]

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="rounded-3xl bg-gradient-to-br from-violet-50/70 via-purple-50/40 to-pink-50/60 p-8 sm:p-12 border border-violet-100">
        <div className="max-w-2xl mb-8">
          <span className="text-xs font-black uppercase tracking-wider text-violet-600">
            Mercado de Trabalho
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-violet-950 tracking-tight mt-1">
            Descubra carreiras com alta demanda
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-muted-foreground">
            Conectamos suas habilidades com as áreas que mais contratam profissionais no modelo
            presencial e remoto.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {carreiras.map((c) => (
            <div
              key={c.title}
              className="rounded-2xl bg-white p-5 shadow-2xs border border-violet-100"
            >
              <h4 className="text-sm font-black text-violet-950">{c.title}</h4>
              <p className="text-xs text-violet-600 font-bold mt-1">{c.vagas}</p>
              <p className="text-[11px] text-muted-foreground mt-2">Média: {c.salario}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function TesteVocacionalCtaSection({ variante, url }: { variante: string; url: string }) {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="rounded-3xl bg-gradient-to-r from-violet-600 to-indigo-600 p-8 sm:p-12 text-white shadow-xl flex flex-col lg:flex-row items-center justify-between gap-6">
        <div className="space-y-3 max-w-xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-black text-white backdrop-blur-sm">
            <Compass className="h-3.5 w-3.5" /> Quiz Interativo
          </div>
          <h2 className="text-2xl sm:text-4xl font-black tracking-tight">
            Em dúvida de qual profissão seguir?
          </h2>
          <p className="text-xs sm:text-sm text-violet-100 leading-relaxed">
            Faça nosso teste vocacional gratuito em menos de 2 minutos. Descubra as carreiras mais
            compatíveis com seus interesses e salários de mercado.
          </p>
        </div>

        <Link to={url || '/quiz-carreira'}>
          <Button
            size="lg"
            className="rounded-2xl bg-white hover:bg-violet-50 text-violet-950 font-black text-sm px-8 shadow-md h-12 gap-2 shrink-0"
          >
            Iniciar Quiz Vocacional <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>
    </section>
  )
}

function MudarcursoNumerosSection({ variante }: { variante: string }) {
  const stats = [
    { num: '+15.000', label: 'Alunos Impactados' },
    { num: '+32.000', label: 'Certificados Emitidos' },
    { num: '98%', label: 'Satisfação dos Estudantes' },
    { num: '101', label: 'Carreiras Mapeadas' },
  ]

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="text-center max-w-xl mx-auto mb-10">
        <span className="text-xs font-black uppercase tracking-wider text-violet-600">
          Resultados Reais
        </span>
        <h2 className="text-2xl sm:text-3xl font-black text-violet-950 tracking-tight mt-1">
          A MudarCurso em números
        </h2>
      </div>

      <div className="grid gap-6 grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-3xl border border-violet-100 bg-white p-6 text-center shadow-sm"
          >
            <span className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-violet-600 to-fuchsia-600 bg-clip-text text-transparent">
              {s.num}
            </span>
            <p className="mt-2 text-xs font-bold text-slate-700">{s.label}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

function HistoriasSection({
  historias,
  title,
  description,
  variante,
}: {
  historias: HistoriaItem[]
  title?: string
  description?: string
  variante: string
}) {
  const displayHistorias = historias && historias.length > 0 ? historias : DEFAULT_HISTORIAS

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="text-xs font-black uppercase tracking-wider text-violet-600">
          Comunidade & Depoimentos Reais
        </span>
        <h2 className="text-2xl sm:text-3xl font-black text-violet-950 tracking-tight mt-1">
          {title || 'Histórias de quem estuda no Brasil'}
        </h2>
        <p className="mt-2 text-xs sm:text-sm text-muted-foreground">
          {description && !description.includes('Histórias de quem estuda')
            ? description
            : 'Conheça estudantes reais que transformaram sua rotina e carreira com os cursos práticos da MudarCurso.'}
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {displayHistorias.map((h, idx) => {
          const hasSalario = Boolean(
            (h.salarioAntes && h.salarioAntes.trim()) ||
            (h.salarioDepois && h.salarioDepois.trim()),
          )

          const initials = (h.nome || 'MC')
            .split(' ')
            .map((p) => p[0])
            .filter(Boolean)
            .slice(0, 2)
            .join('')
            .toUpperCase()

          return (
            <div
              key={h.id || idx}
              className="rounded-3xl border border-violet-100 bg-white p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition hover:border-violet-300"
            >
              <div>
                <div className="flex items-center gap-1 text-amber-500 mb-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-amber-500" />
                  ))}
                </div>
                <p className="text-xs text-slate-700 leading-relaxed italic">"{h.depoimento}"</p>
              </div>

              <div className="mt-6 pt-4 border-t border-violet-100 space-y-3">
                {/* Salário exibido elegantemente APENAS se preenchido */}
                {hasSalario && (
                  <div className="flex items-center justify-between text-[11px] bg-emerald-50 text-emerald-800 font-bold px-2.5 py-1.5 rounded-xl border border-emerald-100">
                    <span className="text-muted-foreground font-normal">
                      {h.salarioAntes || 'Início'}
                    </span>
                    <span>→</span>
                    <span>{h.salarioDepois}</span>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  {h.fotoUrl ? (
                    <img
                      src={h.fotoUrl}
                      alt={h.nome}
                      className="h-10 w-10 rounded-full object-cover ring-2 ring-violet-200"
                      onError={(e) => {
                        // Fallback em caso de erro na imagem
                        ;(e.target as HTMLElement).style.display = 'none'
                      }}
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-violet-600 to-purple-600 text-white font-black text-xs ring-2 ring-violet-200 shrink-0">
                      {initials}
                    </div>
                  )}
                  <div className="min-w-0">
                    <strong className="block text-xs font-black text-violet-950 truncate">
                      {h.nome}
                    </strong>
                    <span className="block text-[11px] text-violet-700 font-bold truncate">
                      {h.curso}
                    </span>
                    <span className="block text-[10px] text-muted-foreground truncate">
                      {h.cidade}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function PromocaoDestaqueSection({
  title,
  description,
  variante,
}: {
  title?: string
  description?: string
  variante: string
}) {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl sm:rounded-[2.5rem] bg-gradient-to-r from-pink-600 via-rose-600 to-amber-600 p-8 sm:p-12 text-white shadow-xl">
        <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl text-center lg:text-left">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3.5 py-1 text-xs font-black text-white backdrop-blur-md">
              <Flame className="h-4 w-4 text-amber-300" />
              <span>OFERTA ESPECIAL POR TEMPO LIMITADO</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight">
              {title || '🔥 Promoção em destaque: Transforme sua Carreira'}
            </h2>
            <p className="text-xs sm:text-sm text-pink-50 leading-relaxed max-w-xl">
              {description && !description.includes('Promoção em destaque')
                ? description
                : 'Garanta sua matrícula com até 50% de desconto no Método SERPRÓ Conectinove. Acesso vitalício a materiais exclusivos, certificados reconhecidos e comunidade interativa de alunos.'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
            <Link to="/curso/serpro">
              <Button
                size="lg"
                className="rounded-2xl bg-white hover:bg-pink-50 text-pink-900 font-black text-sm px-8 shadow-lg h-12 gap-2"
              >
                Aproveitar Desconto <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/catalogo">
              <Button
                size="lg"
                variant="outline"
                className="rounded-2xl border-white/30 bg-white/10 text-white hover:bg-white/20 font-bold text-sm px-6 h-12 backdrop-blur-sm"
              >
                Ver Todas as Ofertas
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

function PorQueEscolherSection({ variante }: { variante: string }) {
  const diferenciais = [
    {
      titulo: 'Método SERPRÓ Exclusivo',
      desc: 'Ensino baseado em projetos e rotinas corporativas de alta demanda.',
    },
    {
      titulo: 'Certificado com Validação Online',
      desc: 'QR Code e código verificador para comprovar horas em faculdades e concursos.',
    },
    {
      titulo: 'Comunidade & Networking',
      desc: 'Troque experiências com milhares de colegas e participe de duelos de XP semanais.',
    },
  ]

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="rounded-3xl border border-violet-100 bg-white p-8 sm:p-12 shadow-sm">
        <div className="text-center max-w-xl mx-auto mb-10">
          <span className="text-xs font-black uppercase tracking-wider text-violet-600">
            Diferenciais de Verdade
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-violet-950 tracking-tight mt-1">
            Por que escolher a MudarCurso?
          </h2>
        </div>

        <div className="grid gap-6 sm:grid-cols-3">
          {diferenciais.map((d) => (
            <div key={d.titulo} className="space-y-2 text-center sm:text-left">
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-violet-100 text-violet-700 mx-auto sm:mx-0">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-black text-violet-950">{d.titulo}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{d.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function ProntoMudarCursoSection({ variante }: { variante: string }) {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="rounded-3xl sm:rounded-[2.5rem] bg-gradient-to-br from-violet-900 to-purple-900 p-8 sm:p-16 text-center text-white shadow-xl space-y-6">
        <h2 className="text-2xl sm:text-4xl font-black tracking-tight max-w-2xl mx-auto">
          Pronto para mudar de curso e transformar o seu futuro?
        </h2>
        <p className="text-xs sm:text-sm text-violet-100/90 max-w-xl mx-auto leading-relaxed">
          Matricule-se hoje mesmo com condições especiais de lançamento e comece a estudar na mesma
          hora.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link to="/catalogo">
            <Button
              size="lg"
              className="rounded-2xl bg-gradient-to-r from-pink-500 to-violet-500 hover:from-pink-600 hover:to-violet-600 text-white font-black text-sm px-8 shadow-lg h-12"
            >
              Começar Agora
            </Button>
          </Link>
          <Link to="/quiz-carreira">
            <Button
              size="lg"
              variant="outline"
              className="rounded-2xl border-white/20 bg-white/10 text-white hover:bg-white/20 font-bold text-sm px-6 h-12"
            >
              Fazer Teste Vocacional
            </Button>
          </Link>
        </div>
      </div>
    </section>
  )
}

function NewsletterSection({
  variante,
  email,
  sent,
  onChange,
  onSubmit,
}: {
  variante: string
  email: string
  sent: boolean
  onChange: (v: string) => void
  onSubmit: (e: React.FormEvent) => void
}) {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="rounded-3xl border border-violet-100 bg-white p-6 sm:p-10 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-1 text-center md:text-left">
          <span className="text-[10px] font-black uppercase tracking-wider text-violet-600">
            Fique por Dentro
          </span>
          <h3 className="text-lg font-black text-violet-950">
            Receba novidades e vagas da semana no seu e-mail
          </h3>
          <p className="text-xs text-muted-foreground">
            Sem spam. Dicas práticas de carreira e cupons exclusivos da MudarCurso.
          </p>
        </div>

        <form onSubmit={onSubmit} className="flex items-center gap-2 w-full md:w-auto">
          <Input
            type="email"
            value={email}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Seu melhor e-mail..."
            className="rounded-xl border-violet-200 text-xs h-10 w-full md:w-64"
          />
          <Button
            type="submit"
            className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black h-10 px-4 shrink-0"
          >
            {sent ? 'Inscrito!' : 'Inscrever-se'}
          </Button>
        </form>
      </div>
    </section>
  )
}

function GenericSectionBlock({ section }: { section: HomePageSectionItem }) {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="rounded-3xl border border-violet-100 bg-white p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{section.emoji || '✨'}</span>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-violet-950">{section.title}</h3>
              <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-black text-violet-600">
                {section.tipo}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">{section.description}</p>
          </div>
        </div>

        {section.url && (
          <Link to={section.url}>
            <Button
              size="sm"
              className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold gap-1"
            >
              Acessar Conteúdo <ArrowRight className="h-3 w-3" />
            </Button>
          </Link>
        )}
      </div>
    </section>
  )
}
