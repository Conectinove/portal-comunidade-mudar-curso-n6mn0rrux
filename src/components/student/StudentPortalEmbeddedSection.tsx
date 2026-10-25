import React, { Suspense } from 'react'
import { Loader2 } from 'lucide-react'

// Import lazy components to keep /aluno lightweight and prevent bundle bloat
const StudentPlaybookPage = React.lazy(() => import('@/pages/StudentPlaybook'))
const CarreirasPage = React.lazy(() => import('@/pages/Carreiras'))
const CatalogoPage = React.lazy(() => import('@/pages/Catalogo'))
const MateriaisPage = React.lazy(() => import('@/pages/Materiais'))
const RankingPage = React.lazy(() => import('@/pages/Ranking'))
const CertificadosPage = React.lazy(() => import('@/pages/Certificados'))
const SimuladoPage = React.lazy(() => import('@/pages/Simulado'))
const PerfilPage = React.lazy(() => import('@/pages/Perfil'))
const LearningTracksView = React.lazy(() =>
  import('@/components/classroom/LearningTracksView').then((m) => ({
    default: m.LearningTracksView,
  })),
)

interface EmbeddedTabProps {
  tabId: string
  studentId?: string
  studentName?: string
  studentEmail?: string
}

function SectionLoader({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[360px] py-16 text-center space-y-3 bg-white/60 dark:bg-zinc-900/40 rounded-3xl border border-violet-100 dark:border-zinc-800">
      <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
      <span className="text-xs font-bold text-zinc-500">Carregando {label}...</span>
    </div>
  )
}

export function StudentPortalEmbeddedSection({
  tabId,
  studentId,
  studentName,
  studentEmail,
}: EmbeddedTabProps) {
  switch (tabId) {
    case 'playbook':
      return (
        <Suspense fallback={<SectionLoader label="Playbook" />}>
          <div className="rounded-3xl overflow-hidden border border-violet-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900 shadow-xs">
            <StudentPlaybookPage />
          </div>
        </Suspense>
      )

    case 'trilhas':
      return (
        <Suspense fallback={<SectionLoader label="Trilhas de Aprendizagem" />}>
          <div className="space-y-4">
            <LearningTracksView />
          </div>
        </Suspense>
      )

    case 'trilha-adaptativa':
    case 'avaliacoes':
      return (
        <Suspense fallback={<SectionLoader label="Simulados & Avaliações Adaptativas" />}>
          <div className="rounded-3xl overflow-hidden border border-violet-200/80 bg-white p-2 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs">
            <SimuladoPage />
          </div>
        </Suspense>
      )

    case 'cursos':
      return (
        <Suspense fallback={<SectionLoader label="Catálogo de Cursos" />}>
          <div className="rounded-3xl overflow-hidden border border-violet-200/80 bg-white p-2 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs">
            <CatalogoPage />
          </div>
        </Suspense>
      )

    case 'carreiras':
      return (
        <Suspense fallback={<SectionLoader label="Guia de Carreiras" />}>
          <div className="rounded-3xl overflow-hidden border border-violet-200/80 bg-white p-2 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs">
            <CarreirasPage />
          </div>
        </Suspense>
      )

    case 'recursos-salvos':
      return (
        <Suspense fallback={<SectionLoader label="Recursos Salvos & Materiais" />}>
          <div className="rounded-3xl overflow-hidden border border-violet-200/80 bg-white p-2 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs">
            <MateriaisPage />
          </div>
        </Suspense>
      )

    case 'ranking':
      return (
        <Suspense fallback={<SectionLoader label="Ranking da Comunidade" />}>
          <div className="rounded-3xl overflow-hidden border border-violet-200/80 bg-white p-2 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs">
            <RankingPage />
          </div>
        </Suspense>
      )

    case 'portfolio':
      return (
        <Suspense fallback={<SectionLoader label="Portfólio Profissional" />}>
          <div className="rounded-3xl overflow-hidden border border-violet-200/80 bg-white p-2 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs">
            <PerfilPage />
          </div>
        </Suspense>
      )

    case 'certificados':
      return (
        <Suspense fallback={<SectionLoader label="Meus Certificados" />}>
          <div className="rounded-3xl overflow-hidden border border-violet-200/80 bg-white p-2 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs">
            <CertificadosPage />
          </div>
        </Suspense>
      )

    case 'perfil':
      return (
        <Suspense fallback={<SectionLoader label="Meu Perfil" />}>
          <div className="rounded-3xl overflow-hidden border border-violet-200/80 bg-white p-2 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs">
            <PerfilPage />
          </div>
        </Suspense>
      )

    default:
      return null
  }
}
