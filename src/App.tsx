import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { initAccessibilitySettings } from '@/lib/accessibility'

import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import Layout from '@/components/Layout'
import { AssistenteMudarCursoWidget } from '@/components/common/AssistenteMudarCursoWidget'
import { AuthProvider } from '@/contexts/AuthContext'
import { ThemeProvider } from '@/contexts/ThemeContext'
import { Suspense } from 'react'
import { lazyWithRetry as lazy } from '@/lib/lazyWithRetry'
import { RouteLoadingSkeleton } from '@/components/common/RouteLoadingSkeleton'
const Login = lazy(() => import('@/pages/Login'))
const Index = lazy(() => import('@/pages/Index'))
import NotFound from '@/pages/NotFound'

const SalaDeAula = lazy(() => import('@/pages/SalaDeAula'))
const CoursePortal = lazy(() => import('@/pages/CoursePortal'))
const Admin = lazy(() => import('@/pages/Admin'))
const Gestao = lazy(() => import('@/pages/Gestao'))
const Central = lazy(() => import('@/pages/Central'))
const Instructor = lazy(() => import('@/pages/Instructor'))
const Assistente = lazy(() => import('@/pages/Assistente'))
const Configuracoes = lazy(() => import('@/pages/Configuracoes'))
const Conquistas = lazy(() => import('@/pages/Conquistas'))
const Gamificacao = lazy(() => import('@/pages/Gamificacao'))
const Webinars = lazy(() => import('@/pages/Webinars'))
const Forum = lazy(() => import('@/pages/Forum'))
const Eventos = lazy(() => import('@/pages/Eventos'))
const Feed = lazy(() => import('@/pages/Feed'))
const Oi = lazy(() => import('@/pages/Oi'))
const MembroPerfil = lazy(() => import('@/pages/MembroPerfil'))
const CommunityChat = lazy(() => import('@/pages/CommunityChat'))
const ExploreCommunitiesPage = lazy(() => import('@/pages/ExploreCommunitiesPage'))
const Grupos = lazy(() => import('@/pages/Grupos'))
const Humor = lazy(() => import('@/pages/Humor'))
const Membros = lazy(() => import('@/pages/Membros'))
const Metas = lazy(() => import('@/pages/Metas'))
const Ranking = lazy(() => import('@/pages/Ranking'))
const Premium = lazy(() => import('@/pages/Premium'))
const Desafios = lazy(() => import('@/pages/Desafios'))
const Recompensas = lazy(() => import('@/pages/Recompensas'))
const Simulado = lazy(() => import('@/pages/Simulado'))
const Certificados = lazy(() => import('@/pages/Certificados'))
const TrilhasAprendizado = lazy(() => import('@/pages/TrilhasAprendizado'))
const ValidarCertificado = lazy(() => import('@/pages/ValidarCertificado'))
const CertificadoConclusao = lazy(() => import('@/pages/CertificadoConclusao'))
const InstructorMateriais = lazy(() => import('@/pages/InstructorMateriais'))
const InstructorNovoCurso = lazy(() => import('@/pages/InstructorNovoCurso'))
const InstructorMetrics = lazy(() => import('@/pages/InstructorMetrics'))
const ValidarContratoPublico = lazy(() =>
  import('@/pages/ValidarContratoPublico').then((m) => ({ default: m.ValidarContratoPublico })),
)
const AssinarContratoPublico = lazy(() =>
  import('@/pages/AssinarContratoPublico').then((m) => ({ default: m.AssinarContratoPublico })),
)
const Materiais = lazy(() => import('@/pages/Materiais'))
const Carreiras = lazy(() => import('@/pages/CarreirasComunidade'))
const CarreiraDetalhes = lazy(() => import('@/pages/CarreiraDetalhes'))
const Calendario = lazy(() => import('@/pages/Calendario'))
const Indicacoes = lazy(() => import('@/pages/Indicacoes'))
const DashboardAluno = lazy(() => import('@/pages/DashboardAluno'))
const MinhaConta = lazy(() => import('@/pages/MinhaConta'))
const TelaPublicaAluno = lazy(() => import('@/pages/TelaPublicaAluno'))
const CheckoutSerpro = lazy(() => import('@/pages/CheckoutSerpro'))
const CheckoutCurso = lazy(() => import('@/pages/CheckoutCurso'))

function CheckoutSlugRedirect() {
  const { slug } = useParams<{ slug?: string }>()
  const search = slug ? `?curso=${encodeURIComponent(slug)}` : ''
  return <Navigate to={`/matricula/serpro${search}`} replace />
}
const CursoSerpro = lazy(() => import('@/pages/CursoSerpro'))
const PostPublicView = lazy(() => import('@/pages/PostPublicView'))
const LandingPagePublicView = lazy(() => import('@/pages/LandingPagePublicView'))
const PesquisaPublicaView = lazy(() => import('@/pages/PesquisaPublicaView'))
const SeriesPublicView = lazy(() => import('@/pages/SeriesPublicView'))
const CoursePublicLandingView = lazy(() => import('@/pages/CoursePublicLandingView'))
const Catalogo = lazy(() => import('@/pages/Catalogo'))
const PlanosECursos = lazy(() => import('@/pages/PlanosECursos'))
const CursosPublicos = lazy(() => import('@/pages/CursosPublicos'))
const CourseDetail = lazy(() => import('@/pages/CourseDetail'))
const Avaliacoes = lazy(() => import('@/pages/Avaliacoes'))
const PublicInstructorProfile = lazy(() => import('@/pages/PublicInstructorProfile'))
const LandingMarketplaceDigital = lazy(() => import('@/pages/LandingMarketplaceDigital'))
const LandingAfiliados = lazy(() => import('@/pages/LandingAfiliados'))
const LandingLancamento = lazy(() => import('@/pages/LandingLancamento'))
const LandingWebinar = lazy(() => import('@/pages/LandingWebinar'))
const LandingVendaCursos = lazy(() => import('@/pages/LandingVendaCursos'))
const Portais = lazy(() => import('@/pages/Portais'))
const Perfil = lazy(() => import('@/pages/Perfil'))
const Notificacoes = lazy(() => import('@/pages/Notificacoes'))
const ResultadosSociosPublicPage = lazy(() => import('@/pages/ResultadosSociosPublicPage'))

import { getPageSeoOverrides } from '@/services/marketingSeoService'
import { trackPageView } from '@/services/portalAnalyticsService'
import { AnalyticsScriptInjector } from '@/components/common/AnalyticsScriptInjector'
import { WaLinkClickInterceptor } from '@/components/common/WaLinkClickInterceptor'

function RouteTitleManager() {
  const location = useLocation()

  useEffect(() => {
    let isCancelled = false
    const path = location.pathname.replace(/\/+$/, '') || '/'
    const brand = 'Portal MudarCurso.com.br'

    let defaultTitle = brand
    if (path === '/login') defaultTitle = `Entrar · ${brand}`
    else if (path === '/carreiras-criativas' || path === '/industrias-criativas')
      defaultTitle = `Carreiras Criativas & Indústrias Criativas — Descubra seu Lugar · ${brand}`
    else if (path === '/explorar-carreiras' || path === '/profissoes-criativas')
      defaultTitle = `Explorar 107+ Profissões Criativas & Digitais · ${brand}`
    else if (path === '/home' || path === '/inicio')
      defaultTitle = `MudarCurso — Cursos Profissionalizantes & Formação SERPRÓ · ${brand}`
    else if (path === '/quiz-carreira')
      defaultTitle = `Quiz Vocacional & Teste de Carreira — 101 Profissões · ${brand}`
    else if (path === '/catalogo') defaultTitle = `Catálogo de Cursos — MudarCurso · ${brand}`
    else if (path === '/planos-e-cursos') defaultTitle = `Planos e Cursos — MudarCurso · ${brand}`
    else if (path === '/cursos') defaultTitle = `Cursos Publicados — MudarCurso · ${brand}`
    else if (path === '/cursos') defaultTitle = `Cursos Publicados — MudarCurso · ${brand}`
    else if (path === '/portais') defaultTitle = `Portais Mudar Curso · ${brand}`
    else if (path.startsWith('/curso/')) defaultTitle = `Detalhes do Curso · ${brand}`
    else if (path.startsWith('/cursos/')) defaultTitle = `Curso Oficial · ${brand}`
    else if (path.startsWith('/portfolio/')) defaultTitle = `Portfólio Profissional · ${brand}`
    else if (path.startsWith('/p/') || path.startsWith('/comunidade/post/'))
      defaultTitle = `Artigo · ${brand}`
    else if (path.startsWith('/paginas/') || path.startsWith('/minha-pagina/'))
      defaultTitle = `Página · ${brand}`
    else if (path.startsWith('/validar-contrato') || path.startsWith('/contrato/validar'))
      defaultTitle = `Validação de Contrato · ${brand}`
    else if (path.startsWith('/assinar-contrato') || path.startsWith('/contrato/assinar'))
      defaultTitle = `Assinatura Eletrônica de Contrato · ${brand}`
    else if (
      path.startsWith('/verificar-certificado') ||
      path.startsWith('/validar') ||
      path.startsWith('/certificado')
    )
      defaultTitle = `Verificação de Certificado · ${brand}`
    else if (path === '/curso/serpro') defaultTitle = `Formação SERPRÓ Planner 360 · ${brand}`
    else if (path.startsWith('/matricula')) defaultTitle = `Matrícula Online Segura · ${brand}`
    else if (path === '/dashboard' || path === '/comunidade/dashboard')
      defaultTitle = `Dashboard do Aluno · ${brand}`
    else if (path === '/comunidade') defaultTitle = `Comunidade de Alunos · ${brand}`
    else if (path === '/instructor' || path === '/comunidade/instructor')
      defaultTitle = `Painel do Instrutor · ${brand}`
    else if (path === '/consultor' || path === '/comunidade/consultor')
      defaultTitle = `Painel do Consultor Comercial · ${brand}`
    else if (path === '/gestao' || path === '/comunidade/gestao')
      defaultTitle = `Gestão Acadêmica & Matrículas · ${brand}`
    else if (path.startsWith('/comunidade/central') || path.startsWith('/central'))
      defaultTitle = `Central de Comando · ${brand}`
    else if (path === '/comunidade/feed') defaultTitle = `Feed da Comunidade · ${brand}`
    else if (path === '/comunidade/chat') defaultTitle = `Chat da Comunidade Ao Vivo · ${brand}`
    else if (path === '/comunidade/explorar') defaultTitle = `Explorar Comunidades · ${brand}`
    else if (path === '/comunidade/sala-de-aula') defaultTitle = `Sala de Aula · ${brand}`
    else if (path === '/comunidade/trilhas') defaultTitle = `Trilhas de Aprendizado · ${brand}`
    else if (path === '/comunidade/carreiras')
      defaultTitle = `Carreiras nas Indústrias Criativas & Tech · ${brand}`
    else if (path.startsWith('/comunidade/carreiras/'))
      defaultTitle = `Guia de Carreira Detalhado · ${brand}`
    else if (path === '/comunidade/metas') defaultTitle = `Metas de Estudo · ${brand}`
    else if (path === '/comunidade/desafios') defaultTitle = `Desafios & Recompensas XP · ${brand}`
    else if (path === '/comunidade/simulado') defaultTitle = `Simulados & Desafios · ${brand}`
    else if (path === '/comunidade/certificados') defaultTitle = `Meus Certificados · ${brand}`
    else if (path === '/comunidade/eventos') defaultTitle = `Aulas & Eventos · ${brand}`
    else if (path === '/comunidade/materiais') defaultTitle = `Materiais de Apoio · ${brand}`
    else if (path === '/comunidade/calendario') defaultTitle = `Calendário de Estudos · ${brand}`
    else if (path === '/comunidade/indicacoes') defaultTitle = `Indique & Ganhe · ${brand}`
    else if (path === '/comunidade/ranking') defaultTitle = `Ranking de Pontos · ${brand}`
    else if (path === '/comunidade/recompensas') defaultTitle = `Loja de Recompensas · ${brand}`
    else if (path === '/comunidade/conquistas') defaultTitle = `Conquistas & Badges · ${brand}`
    else if (path === '/comunidade/assistente') defaultTitle = `Donna Simpática (IA) · ${brand}`
    else if (path === '/comunidade/perfil') defaultTitle = `Meu Perfil · ${brand}`
    else if (path.startsWith('/comunidade/aluno/'))
      defaultTitle = `Perfil Público do Aluno · ${brand}`
    else if (path === '/comunidade/notificacoes') defaultTitle = `Tipos de Notificações · ${brand}`
    else if (path === '/comunidade/configuracoes')
      defaultTitle = `Configurações da Conta · ${brand}`
    else if (path.includes('/minha-conta')) defaultTitle = `Minha Conta · ${brand}`
    else if (path === '/comunidade/admin' || path.startsWith('/admin/marketing-seo'))
      defaultTitle = `Marketing & SEO · Painel Administrativo · ${brand}`
    else if (path === '/typing-lab') defaultTitle = `Laboratório Prático de Digitação · ${brand}`
    else if (path === '/aluno/onboarding') defaultTitle = `Primeiros Passos · Onboarding · ${brand}`
    else if (path === '/aluno/playbook') defaultTitle = `Playbook · Método MUDAR · ${brand}`
    else if (path === '/aluno' || path.startsWith('/aluno'))
      defaultTitle = `Sala do Aluno · ${brand}`

    // Prioriza override persistido de SEO se existir
    getPageSeoOverrides()
      .then((overrides) => {
        if (isCancelled) return
        const match = overrides[path] || overrides[`${path}/`]
        if (match?.title) {
          const finalTitle = match.title.includes('MudarCurso')
            ? match.title
            : `${match.title} · ${brand}`
          document.title = finalTitle
        } else {
          document.title = defaultTitle
        }
        if (match?.description) {
          let descMeta = document.querySelector('meta[name="description"]')
          if (!descMeta) {
            descMeta = document.createElement('meta')
            descMeta.setAttribute('name', 'description')
            document.head.appendChild(descMeta)
          }
          descMeta.setAttribute('content', match.description)
        }
      })
      .catch(() => {
        if (!isCancelled) document.title = defaultTitle
      })

    // Rastreamento automático de mudança de rota (page_view) para GA4
    trackPageView(path, document.title || defaultTitle)

    return () => {
      isCancelled = true
    }
  }, [location.pathname])

  return null
}

import { initMenuLayout } from '@/services/portfolio'
import pb from '@/lib/pocketbase/client'
const PortfolioPublicView = lazy(() => import('@/pages/PortfolioPublicView'))
const TypingLabPage = lazy(() => import('@/pages/TypingLab'))
const LabCustomPageView = lazy(() => import('@/pages/LabCustomPageView'))
const LabQuickStartPage = lazy(() => import('@/pages/LabQuickStartPage'))
const LabCanvasPage = lazy(() => import('@/pages/LabCanvasPage'))
const LabAdvancedEditorPage = lazy(() => import('@/pages/LabAdvancedEditorPage'))
const Autorizacoes = lazy(() => import('@/pages/Autorizacoes'))
const SitemapRedirect = lazy(() => import('@/pages/SitemapRedirect'))
const RobotsTxtView = lazy(() => import('@/pages/RobotsTxtView'))
const HomePublica = lazy(() => import('@/pages/HomePublica'))
const QuizCarreira = lazy(() => import('@/pages/QuizCarreira'))
const CarreirasCriativasLanding = lazy(() => import('@/pages/CarreirasCriativasLanding'))
const ExplorarCarreirasPublica = lazy(() => import('@/pages/ExplorarCarreirasPublica'))
const CentralDashboard = lazy(() => import('@/pages/CentralDashboard'))
const CentralAdNetwork = lazy(() => import('@/pages/CentralAdNetwork'))
const CentralPostsList = lazy(() => import('@/pages/CentralPostsList'))
const CentralPostAdvancedEditor = lazy(() => import('@/pages/CentralPostAdvancedEditor'))
const CentralPostPublicView = lazy(() => import('@/pages/CentralPostPublicView'))
const CentralPlaceholderPage = lazy(() => import('@/pages/CentralPlaceholderPage'))
const PortalCustomPagePublicView = lazy(() => import('@/pages/PortalCustomPagePublicView'))
const ConsultorPage = lazy(() => import('@/pages/Consultor'))
const StudentOnboarding = lazy(() => import('@/pages/StudentOnboarding'))
const StudentPortal = lazy(() => import('@/pages/StudentPortal'))
const StudentPlaybook = lazy(() => import('@/pages/StudentPlaybook'))
const PublicStudentProfile = lazy(() => import('@/pages/PublicStudentProfile'))
const Obrigado = lazy(() => import('@/pages/Obrigado'))

export default function App() {
  useEffect(() => {
    initAccessibilitySettings()
    initMenuLayout()
  }, [])

  return (
    <BrowserRouter>
      <RouteTitleManager />
      <AnalyticsScriptInjector />
      <WaLinkClickInterceptor />
      <TooltipProvider>
        <ThemeProvider>
          <AuthProvider>
            <Toaster />
            <Sonner position="bottom-right" richColors closeButton />
            <Suspense
              fallback={
                <div className="min-h-screen bg-background py-8">
                  <RouteLoadingSkeleton message="Carregando portal MudarCurso..." />
                </div>
              }
            >
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/verificar-certificado/:codigo" element={<ValidarCertificado />} />
                <Route path="/verificar-certificado" element={<ValidarCertificado />} />
                <Route path="/validar/:codigo" element={<ValidarCertificado />} />
                <Route path="/validar" element={<ValidarCertificado />} />
                {/* Certificado de conclusão do aluno (imprimível) — registrada ANTES de /certificado/:codigo:
                    com score idêntico no React Router v6, a rota definida primeiro vence, e o link
                    /certificado/:courseId (perfil, StudentCertificateAction) precisa abrir a página do aluno.
                    Códigos de validação pública usam /verificar-certificado/:code, não /certificado/:codigo. */}
                <Route path="/certificado/conclusao/:courseId" element={<CertificadoConclusao />} />
                <Route path="/certificado/:courseId" element={<CertificadoConclusao />} />
                <Route path="/certificado/:codigo" element={<ValidarCertificado />} />
                <Route path="/contrato/validar/:codigo" element={<ValidarContratoPublico />} />
                <Route path="/validar-contrato/:codigo" element={<ValidarContratoPublico />} />
                <Route path="/contrato/assinar/:token" element={<AssinarContratoPublico />} />
                <Route path="/assinar-contrato/:token" element={<AssinarContratoPublico />} />
                {/* Rotas autenticadas do Portal do Aluno */}
                <Route path="/aluno" element={<StudentPortal />} />
                <Route path="/aluno/onboarding" element={<StudentOnboarding />} />
                <Route path="/aluno/playbook" element={<StudentPlaybook />} />
                <Route path="/sala-do-aluno" element={<Navigate to="/aluno" replace />} />
                <Route path="/aluno/:codigo" element={<TelaPublicaAluno />} />
                <Route path="/catalogo" element={<Catalogo />} />
                <Route path="/planos-e-cursos" element={<PlanosECursos />} />
                {/* Página pública de cursos publicados (sem login) */}
                <Route path="/cursos" element={<CursosPublicos />} />
                <Route path="/portais" element={<Portais />} />
                <Route path="/marketplace-digital" element={<LandingMarketplaceDigital />} />
                <Route path="/afiliados" element={<LandingAfiliados />} />
                <Route path="/lancamento" element={<LandingLancamento />} />
                <Route path="/webinar" element={<LandingWebinar />} />
                <Route path="/venda-cursos" element={<LandingVendaCursos />} />
                <Route path="/curso/serpro" element={<CursoSerpro />} />
                <Route path="/cursos/:slug" element={<CoursePublicLandingView />} />
                {/* Página pública de avaliações (sem login) — antes de /curso/:id por clareza de rotas */}
                <Route path="/avaliacoes" element={<Avaliacoes />} />
                <Route path="/comunidade/instrutor/:slug" element={<PublicInstructorProfile />} />
                <Route path="/curso/:id" element={<CourseDetail />} />
                <Route path="/cursos/detalhe/:id" element={<CourseDetail />} />
                <Route path="/comunidade/curso/:id" element={<CoursePortal />} />
                <Route path="/checkout/:slug" element={<CheckoutSlugRedirect />} />
                <Route path="/comprar/:slug" element={<CheckoutSlugRedirect />} />
                <Route path="/matricula/serpro" element={<CheckoutSerpro />} />
                <Route path="/matricula/:slug" element={<CheckoutSerpro />} />
                <Route path="/portfolio/:username" element={<PortfolioPublicView />} />
                <Route path="/obrigado" element={<Obrigado />} />
                {/* Página pública de vendas (landing) — /obrigado antes por clareza de rotas */}
                <Route path="/lp/:slug" element={<LandingPagePublicView />} />
                <Route path="/sitemap" element={<SitemapRedirect />} />
                <Route path="/sitemap.xml" element={<SitemapRedirect />} />
                <Route path="/robots" element={<RobotsTxtView />} />
                <Route path="/robots.txt" element={<RobotsTxtView />} />
                <Route path="/pesquisa/:id" element={<PesquisaPublicaView />} />
                <Route path="/resultados" element={<ResultadosSociosPublicPage />} />
                <Route path="/p/:slug" element={<PostPublicView />} />
                {/* Página personalizada publicada pelo hub /portais (coleção portal_custom_pages) */}
                <Route path="/paginas/:slug" element={<PortalCustomPagePublicView />} />
                {/* Atalho canônico /minha-pagina — mesma view pública (usa ?slug= para escolher a página) */}
                <Route path="/minha-pagina" element={<PortalCustomPagePublicView />} />
                <Route path="/minha-pagina/:slug" element={<PortalCustomPagePublicView />} />
                <Route path="/comunidade/post/:slug" element={<PostPublicView />} />
                <Route path="/typing-lab" element={<TypingLabPage />} />
                <Route path="/typing-lab/inicio-rapido" element={<LabQuickStartPage />} />
                <Route path="/typing-lab/canvas-artes" element={<LabCanvasPage />} />
                <Route path="/typing-lab/editor-avancado" element={<LabAdvancedEditorPage />} />
                <Route path="/typing-lab/:slug" element={<LabCustomPageView />} />
                <Route path="/series" element={<SeriesPublicView />} />
                <Route path="/blog/series" element={<SeriesPublicView />} />
                <Route path="/comunidade/series" element={<SeriesPublicView />} />
                <Route path="/carreiras-criativas" element={<CarreirasCriativasLanding />} />
                <Route
                  path="/industrias-criativas"
                  element={<Navigate to="/carreiras-criativas" replace />}
                />
                <Route path="/explorar-carreiras" element={<ExplorarCarreirasPublica />} />
                <Route
                  path="/profissoes-criativas"
                  element={<Navigate to="/explorar-carreiras" replace />}
                />
                <Route path="/home" element={<HomePublica />} />
                <Route path="/inicio" element={<HomePublica />} />
                <Route path="/quiz-carreira" element={<QuizCarreira />} />
                {/* Visualização Pública de Posts da Central (Web e Zap, acessível sem login se publicado) */}
                <Route
                  path="/comunidade/central/posts/:id/visualizar"
                  element={<CentralPostPublicView />}
                />
                <Route path="/p/:id" element={<CentralPostPublicView />} />
                {/* Editor Avançado de Posts com Canvas Roxo e barra superior própria estilo beehiiv */}
                <Route
                  path="/comunidade/central/posts/:id/editor"
                  element={<CentralPostAdvancedEditor />}
                />
                <Route
                  path="/comunidade/central/posts/novo/editor"
                  element={<CentralPostAdvancedEditor />}
                />
                <Route element={<Layout />}>
                  {' '}
                  <Route path="/dashboard" element={<DashboardAluno />} />
                  <Route path="/comunidade/dashboard" element={<DashboardAluno />} />
                  <Route path="/comunidade" element={<Index />} />
                  <Route path="/instructor" element={<Instructor />} />
                  <Route path="/comunidade/instructor" element={<Instructor />} />
                  <Route path="/instrutor/metricas" element={<InstructorMetrics />} />
                  <Route path="/instrutor" element={<InstructorMateriais />} />
                  <Route path="/instrutor/novo-curso" element={<InstructorNovoCurso />} />
                  <Route path="/consultor" element={<ConsultorPage />} />
                  <Route path="/comunidade/consultor" element={<ConsultorPage />} />
                  <Route path="/gestao" element={<Gestao />} />
                  <Route path="/comunidade/gestao" element={<Gestao />} />
                  <Route path="/central" element={<CentralDashboard />} />
                  <Route path="/comunidade/central" element={<CentralDashboard />} />
                  <Route path="/comunidade/central/painel" element={<CentralDashboard />} />
                  <Route path="/comunidade/central/anuncios" element={<CentralAdNetwork />} />
                  <Route path="/comunidade/central/posts" element={<CentralPostsList />} />
                  <Route path="/comunidade/central/configuracoes" element={<Central />} />
                  <Route path="/comunidade/central/:section" element={<CentralPlaceholderPage />} />
                  <Route path="/comunidade/feed" element={<Feed />} />{' '}
                  <Route path="/oi" element={<Oi />} />{' '}
                  <Route path="/membro/:id" element={<MembroPerfil />} />
                  <Route path="/comunidade/chat" element={<CommunityChat />} />
                  <Route path="/comunidade/explorar" element={<ExploreCommunitiesPage />} />
                  <Route path="/comunidade/sala-de-aula" element={<SalaDeAula />} />
                  <Route path="/comunidade/carreiras" element={<Carreiras />} />
                  <Route path="/comunidade/carreiras/:slug" element={<CarreiraDetalhes />} />
                  <Route path="/comunidade/metas" element={<Metas />} />
                  <Route path="/comunidade/simulado" element={<Simulado />} />
                  <Route path="/comunidade/trilhas" element={<TrilhasAprendizado />} />
                  <Route path="/comunidade/certificados" element={<Certificados />} />
                  <Route path="/comunidade/eventos" element={<Eventos />} />
                  <Route path="/comunidade/materiais" element={<Materiais />} />
                  <Route path="/comunidade/calendario" element={<Calendario />} />
                  <Route path="/comunidade/indicacoes" element={<Indicacoes />} />
                  <Route path="/comunidade/grupos" element={<Grupos />} />
                  <Route path="/comunidade/ranking" element={<Ranking />} />
                  {/* Frente 1 — Assinatura Premium */}
                  <Route path="/comunidade/premium" element={<Premium />} />
                  <Route path="/comunidade/desafios" element={<Desafios />} />
                  <Route path="/comunidade/recompensas" element={<Recompensas />} />
                  <Route path="/comunidade/conquistas" element={<Conquistas />} />
                  <Route path="/comunidade/gamificacao" element={<Gamificacao />} />
                  <Route path="/comunidade/webinars" element={<Webinars />} />
                  <Route path="/comunidade/forum" element={<Forum />} />
                  <Route path="/comunidade/assistente" element={<Assistente />} />
                  <Route path="/comunidade/humor" element={<Humor />} />
                  <Route path="/comunidade/membros" element={<Membros />} />
                  <Route path="/comunidade/perfil" element={<Perfil />} />
                  <Route path="/comunidade/aluno/:id" element={<PublicStudentProfile />} />
                  <Route path="/comunidade/notificacoes" element={<Notificacoes />} />
                  <Route path="/comunidade/configuracoes" element={<Configuracoes />} />
                  <Route path="/comunidade/minha-conta" element={<MinhaConta />} />
                  <Route
                    path="/minha-conta"
                    element={<Navigate to="/comunidade/minha-conta" replace />}
                  />
                  <Route path="/perfil" element={<Navigate to="/comunidade/perfil" replace />} />
                  <Route
                    path="/notificacoes"
                    element={<Navigate to="/comunidade/notificacoes" replace />}
                  />
                  <Route path="/comunidade/autorizacoes" element={<Autorizacoes />} />
                  <Route path="/comunidade/admin" element={<Admin />} />
                  <Route path="/admin/marketing-seo" element={<Admin />} />
                </Route>
                <Route path="/" element={<Navigate to="/comunidade/feed" replace />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
            {/* Widget flutuante do Assistente MudarCurso (canto inferior direito em /comunidade e carreiras) */}
            <AssistenteMudarCursoWidget />
          </AuthProvider>
        </ThemeProvider>
      </TooltipProvider>
    </BrowserRouter>
  )
}
