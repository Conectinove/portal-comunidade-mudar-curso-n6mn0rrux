// src/pages/LabAdvancedEditorPage.tsx
// Página de rota dedicada do Editor Avançado v2.0 (/typing-lab/editor-avancado).
// Isola a impressão (print root próprio) e encaminha o evento de importação de
// documentos complexos (DOCX/PDF) para o modal oficial do laboratório.

import React, { useEffect } from 'react'
import { toast } from 'sonner'
import { AdvancedEditorPage } from '@/components/typing/editor/AdvancedEditorPage'
import { LabDocumentImportModal } from '@/components/classroom/LabDocumentImportModal'
import './editor-print.css'

export default function LabAdvancedEditorPage() {
  const [fullImporterOpen, setFullImporterOpen] = React.useState(false)

  // O painel de importação pede o extrator completo para DOCX/PDF: abre o modal oficial.
  useEffect(() => {
    const handler = () => setFullImporterOpen(true)
    window.addEventListener('ctlabs:open-full-importer', handler)
    return () => window.removeEventListener('ctlabs:open-full-importer', handler)
  }, [])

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
