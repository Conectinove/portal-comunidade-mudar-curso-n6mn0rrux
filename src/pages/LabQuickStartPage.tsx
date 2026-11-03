// src/pages/LabQuickStartPage.tsx
// Página dedicada da rota /typing-lab/inicio-rapido
// Renderiza o componente existente LabQuickStartBlock dentro da estrutura visual padrão do Typing Lab.

import { Link } from 'react-router-dom'
import { ArrowLeft, Compass, Keyboard, Share2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { LabSidebar } from '@/components/typing/LabSidebar'
import { LabQuickStartBlock } from '@/components/typing/LabQuickStartBlock'
import { useLabQuickStart } from '@/hooks/useLabQuickStart'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'

export default function LabQuickStartPage() {
  const { user } = useAuth()
  const { isProfessor, isAdminMaster } = getUserPermissions(user)
  const quickStart = useLabQuickStart()

  usePageMeta({
    title: 'Início Rápido — Lab de Digitação · MudarCurso',
    description:
      'Guia passo a passo com 4 lições interativas, flash cards, checkpoints e avaliação para começar sua jornada de digitação profissional no CtLabs.',
  })

  const handleShare = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href)
      toast.success('Link do Início Rápido copiado!')
    }
  }

  return (
    <div className="min-h-screen bg-neutral-50/60 dark:bg-neutral-950/40 flex flex-col">
      {/* Topo / Breadcrumb */}
      <header className="border-b border-neutral-200 dark:border-neutral-800 bg-white/90 dark:bg-neutral-900/90 backdrop-blur sticky top-0 z-20 px-4 py-2.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/typing-lab"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-600 dark:text-neutral-400 hover:text-violet-600 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar ao Lab</span>
          </Link>
          <span className="text-neutral-300">/</span>
          <span className="text-xs font-semibold text-neutral-900 dark:text-white flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-violet-600" />
            <span>Início Rápido</span>
          </span>
          <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px] font-bold">
            CtLabs
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleShare}
            className="text-xs h-8 rounded-xl gap-1.5 border-neutral-200 dark:border-neutral-700"
          >
            <Share2 className="w-3.5 h-3.5 text-neutral-500" />
            <span>Compartilhar</span>
          </Button>
          <Link to="/typing-lab">
            <Button
              size="sm"
              className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold h-8 rounded-xl gap-1.5 shadow-xs"
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span>Praticar Digitação</span>
            </Button>
          </Link>
        </div>
      </header>

      {/* Layout com Sidebar e Área Central */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        <LabSidebar isProfessor={isProfessor} isAdminMaster={isAdminMaster} />

        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto space-y-6 max-w-5xl mx-auto w-full">
          <LabQuickStartBlock
            completedLessons={quickStart.completedLessons}
            assessmentPassed={quickStart.assessmentPassed}
            loading={quickStart.loading}
            syncState={quickStart.syncState}
            onToggleLesson={quickStart.toggleLesson}
            onSubmitAssessment={quickStart.submitAssessment}
            onResetAssessment={quickStart.resetAssessment}
            attemptNumber={quickStart.attemptNumber}
            lastScore={quickStart.lastScore}
          />
        </main>
      </div>
    </div>
  )
}
