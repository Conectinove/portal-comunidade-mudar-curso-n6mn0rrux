// src/pages/LabAdvancedEditorPage.tsx
// Página de rota dedicada do Editor Avançado v2.0 (/typing-lab/editor-avancado).
// Isola a impressão (print root próprio) e encaminha o evento de importação de
// documentos complexos (DOCX/PDF) para o modal oficial do laboratório.
// Acesso restrito ao mesmo público da LabSidebar: Professor ou Admin Master.

import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Keyboard, ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { AdvancedEditorPage } from '@/components/typing/editor/AdvancedEditorPage'
import { LabDocumentImportModal } from '@/components/classroom/LabDocumentImportModal'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import './editor-print.css'

export default function LabAdvancedEditorPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { isAdminMaster, isProfessor } = getUserPermissions(user)
  const canAccess = isProfessor || isAdminMaster

  const [fullImporterOpen, setFullImporterOpen] = React.useState(false)

  // O painel de importação pede o extrator completo para DOCX/PDF: abre o modal oficial.
  useEffect(() => {
    const handler = () => setFullImporterOpen(true)
    window.addEventListener('ctlabs:open-full-importer', handler)
    return () => window.removeEventListener('ctlabs:open-full-importer', handler)
  }, [])

  if (!canAccess) {
    return (
      <div className="min-h-dvh bg-neutral-100 dark:bg-neutral-950 flex items-center justify-center p-6">
        <EmptyState
          icon={<Keyboard className="h-10 w-10" />}
          title="Acesso restrito"
          description="O Editor Avançado do Laboratório de Digitação é exclusivo para Professores e Admins Masters. Se você precisa de acesso, fale com a equipe pedagógica."
          action={
            <Button onClick={() => navigate('/typing-lab')}>
              <ArrowLeft className="w-4 h-4" />
              Voltar ao Laboratório
            </Button>
          }
          className="max-w-md"
        />
      </div>
    )
  }

  return (
    <div
      id="ctlabs-editor-v2-print-root"
      className="min-h-screen bg-neutral-100 dark:bg-neutral-950"
    >
      <AdvancedEditorPage labSlug="digitacao" />
      <LabDocumentImportModal
        open={fullImporterOpen}
        onOpenChange={setFullImporterOpen}
        labSlug="digitacao"
        lessonTitle="Documento do Editor Avançado"
        allowDirectSaveToLab={false}
        onTextImported={(text, title) => {
          // Aplica o texto extraído direto no canvas do editor avançado.
          const canvas = document.querySelector<HTMLDivElement>('.editor-v2-canvas')
          if (canvas) {
            canvas.innerText = text
            canvas.dispatchEvent(new Event('input', { bubbles: true }))
          }
          toast.success('Texto extraído e aplicado no Editor Avançado.')
          setFullImporterOpen(false)
        }}
      />
    </div>
  )
}
