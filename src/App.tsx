import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { initAccessibilitySettings } from '@/lib/accessibility'

import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import Layout from '@/components/Layout'
import { AuthProvider } from '@/contexts/AuthContext'
import Assistente from '@/pages/Assistente'
import Configuracoes from '@/pages/Configuracoes'
import Conquistas from '@/pages/Conquistas'
import Eventos from '@/pages/Eventos'
import Feed from '@/pages/Feed'
import Grupos from '@/pages/Grupos'
import Humor from '@/pages/Humor'
import Index from '@/pages/Index'
import Admin from '@/pages/Admin'
import Login from '@/pages/Login'
import Membros from '@/pages/Membros'
import NotFound from '@/pages/NotFound'
import Metas from '@/pages/Metas'
import Ranking from '@/pages/Ranking'
import Recompensas from '@/pages/Recompensas'
import SalaDeAula from '@/pages/SalaDeAula'
import Simulado from '@/pages/Simulado'
import Certificados from '@/pages/Certificados'
import ValidarCertificado from '@/pages/ValidarCertificado'
import { ValidarContratoPublico } from '@/pages/ValidarContratoPublico'
import { AssinarContratoPublico } from '@/pages/AssinarContratoPublico'
import Materiais from '@/pages/Materiais'
import Carreiras from '@/pages/Carreiras'
import Calendario from '@/pages/Calendario'
import Indicacoes from '@/pages/Indicacoes'
import Gestao from '@/pages/Gestao'
import DashboardAluno from '@/pages/DashboardAluno'
import MinhaConta from '@/pages/MinhaConta'
import TelaPublicaAluno from '@/pages/TelaPublicaAluno'
import CheckoutSerpro from '@/pages/CheckoutSerpro'
import CursoSerpro from '@/pages/CursoSerpro'
import PostPublicView from '@/pages/PostPublicView'
import LandingPagePublicView from '@/pages/LandingPagePublicView'
import SeriesPublicView from '@/pages/SeriesPublicView'
import CoursePublicLandingView from '@/pages/CoursePublicLandingView'
import Catalogo from '@/pages/Catalogo'
import Perfil from '@/pages/Perfil'
import Notificacoes from '@/pages/Notificacoes'

function RouteTitleManager() {
  const location = useLocation()

  useEffect(() => {
    const path = location.pathname
    const brand = 'Portal MudarCurso.com.br'

    let pageTitle = brand
    if (path === '/login') pageTitle = `Entrar · ${brand}`
    else if (path === '/catalogo') pageTitle = `Catálogo de Cursos — MudarCurso · ${brand}`
    else if (path.startsWith('/cursos/')) pageTitle = `Curso Oficial · ${brand}`
    else if (path.startsWith('/portfolio/')) pageTitle = `Portfólio Profissional · ${brand}`
    else if (path.startsWith('/p/') || path.startsWith('/comunidade/post/'))
      pageTitle = `Artigo · ${brand}`
    else if (path.startsWith('/validar-contrato') || path.startsWith('/contrato/validar'))
      pageTitle = `Validação de Contrato · ${brand}`
    else if (path.startsWith('/assinar-contrato') || path.startsWith('/contrato/assinar'))
      pageTitle = `Assinatura Eletrônica de Contrato · ${brand}`
    else if (path.startsWith('/validar') || path.startsWith('/certificado'))
      pageTitle = `Validação de Certificado · ${brand}`
    else if (path === '/curso/serpro') pageTitle = `Formação SERPRÓ Planner 360 · ${brand}`
    else if (path.startsWith('/matricula')) pageTitle = `Matrícula Online Segura · ${brand}`
    else if (path === '/dashboard' || path === '/comunidade/dashboard')
      pageTitle = `Dashboard do Aluno · ${brand}`
    else if (path === '/comunidade' || path === '/') pageTitle = `Comunidade de Alunos · ${brand}`
    else if (path === '/gestao' || path === '/comunidade/gestao')
      pageTitle = `Gestão Acadêmica & Matrículas · ${brand}`
    else if (path === '/comunidade/feed') pageTitle = `Feed da Comunidade · ${brand}`
    else if (path === '/comunidade/sala-de-aula') pageTitle = `Sala de Aula · ${brand}`
    else if (path === '/comunidade/carreiras') pageTitle = `Trilhas & Carreiras · ${brand}`
    else if (path === '/comunidade/metas') pageTitle = `Metas de Estudo · ${brand}`
    else if (path === '/comunidade/simulado') pageTitle = `Simulados & Desafios · ${brand}`
    else if (path === '/comunidade/certificados') pageTitle = `Meus Certificados · ${brand}`
    else if (path === '/comunidade/eventos') pageTitle = `Aulas & Eventos · ${brand}`
    else if (path === '/comunidade/materiais') pageTitle = `Materiais de Apoio · ${brand}`
    else if (path === '/comunidade/calendario') pageTitle = `Calendário de Estudos · ${brand}`
    else if (path === '/comunidade/indicacoes') pageTitle = `Indique & Ganhe · ${brand}`
    else if (path === '/comunidade/ranking') pageTitle = `Ranking de Pontos · ${brand}`
    else if (path === '/comunidade/recompensas') pageTitle = `Loja de Recompensas · ${brand}`
    else if (path === '/comunidade/conquistas') pageTitle = `Conquistas & Badges · ${brand}`
    else if (path === '/comunidade/assistente') pageTitle = `Donna Simpática (IA) · ${brand}`
    else if (path === '/comunidade/perfil') pageTitle = `Meu Perfil · ${brand}`
    else if (path === '/comunidade/notificacoes') pageTitle = `Tipos de Notificações · ${brand}`
    else if (path === '/comunidade/configuracoes') pageTitle = `Configurações da Conta · ${brand}`
    else if (path.includes('/minha-conta')) pageTitle = `Minha Conta · ${brand}`
    else if (path === '/comunidade/admin') pageTitle = `Painel Administrativo · ${brand}`
    else if (path === '/typing-lab') pageTitle = `Laboratório Prático de Digitação · ${brand}`

    document.title = pageTitle
  }, [location.pathname])

  return null
}

import { initMenuLayout } from '@/services/portfolio'
import PortfolioPublicView from '@/pages/PortfolioPublicView'
import TypingLabPage from '@/pages/TypingLab'

export default function App() {
  useEffect(() => {
    initAccessibilitySettings()
    initMenuLayout()
  }, [])

  return (
    <BrowserRouter>
      <RouteTitleManager />
      <TooltipProvider>
        <AuthProvider>
          <Toaster />
          <Sonner position="bottom-right" richColors closeButton />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/validar/:codigo" element={<ValidarCertificado />} />
            <Route path="/validar" element={<ValidarCertificado />} />
            <Route path="/certificado/:codigo" element={<ValidarCertificado />} />
            <Route path="/contrato/validar/:codigo" element={<ValidarContratoPublico />} />
            <Route path="/validar-contrato/:codigo" element={<ValidarContratoPublico />} />
            <Route path="/contrato/assinar/:token" element={<AssinarContratoPublico />} />
            <Route path="/assinar-contrato/:token" element={<AssinarContratoPublico />} />
            <Route path="/aluno/:codigo" element={<TelaPublicaAluno />} />
            <Route path="/catalogo" element={<Catalogo />} />
            <Route path="/curso/serpro" element={<CursoSerpro />} />
            <Route path="/cursos/:slug" element={<CoursePublicLandingView />} />
            <Route path="/matricula/serpro" element={<CheckoutSerpro />} />
            <Route path="/matricula/:slug" element={<CheckoutSerpro />} />
            <Route path="/portfolio/:username" element={<PortfolioPublicView />} />
            <Route path="/lp/:slug" element={<LandingPagePublicView />} />
            <Route path="/p/:slug" element={<PostPublicView />} />
            <Route path="/comunidade/post/:slug" element={<PostPublicView />} />
            <Route path="/typing-lab" element={<TypingLabPage />} />
            <Route path="/series" element={<SeriesPublicView />} />
            <Route path="/blog/series" element={<SeriesPublicView />} />
            <Route path="/comunidade/series" element={<SeriesPublicView />} />
            <Route element={<Layout />}>
              <Route path="/dashboard" element={<DashboardAluno />} />
              <Route path="/comunidade/dashboard" element={<DashboardAluno />} />
              <Route path="/comunidade" element={<Index />} />
              <Route path="/gestao" element={<Gestao />} />
              <Route path="/comunidade/gestao" element={<Gestao />} />
              <Route path="/comunidade/feed" element={<Feed />} />
              <Route path="/comunidade/sala-de-aula" element={<SalaDeAula />} />
              <Route path="/comunidade/carreiras" element={<Carreiras />} />
              <Route path="/comunidade/metas" element={<Metas />} />
              <Route path="/comunidade/simulado" element={<Simulado />} />
              <Route path="/comunidade/certificados" element={<Certificados />} />
              <Route path="/comunidade/eventos" element={<Eventos />} />
              <Route path="/comunidade/materiais" element={<Materiais />} />
              <Route path="/comunidade/calendario" element={<Calendario />} />
              <Route path="/comunidade/indicacoes" element={<Indicacoes />} />
              <Route path="/comunidade/grupos" element={<Grupos />} />
              <Route path="/comunidade/ranking" element={<Ranking />} />
              <Route path="/comunidade/recompensas" element={<Recompensas />} />
              <Route path="/comunidade/conquistas" element={<Conquistas />} />
              <Route path="/comunidade/assistente" element={<Assistente />} />
              <Route path="/comunidade/humor" element={<Humor />} />
              <Route path="/comunidade/membros" element={<Membros />} />
              <Route path="/comunidade/perfil" element={<Perfil />} />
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
              <Route path="/comunidade/admin" element={<Admin />} />
            </Route>
            <Route path="/" element={<Navigate to="/comunidade" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </TooltipProvider>
    </BrowserRouter>
  )
}
