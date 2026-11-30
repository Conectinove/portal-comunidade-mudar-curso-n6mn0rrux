// src/pages/LabAdvancedEditorPage.tsx
// Página de rota dedicada do Editor Avançado v2.0 (/typing-lab/editor-avancado).
// Isola a impressão (print root próprio) e encaminha o evento de importação de
// documentos complexos (DOCX/PDF) para o modal oficial do laboratório.
// Acesso restrito ao mesmo público da LabSidebar: Professor ou Admin Master.
// Ponte com o Typing Lab: consome consumeEditorOpenPayload na montagem (modelo
// da galeria textos-exercicios abre já carregado) e oferece "Voltar ao Typing
// Lab", que devolve o texto editado como payload de prática (sendTextToTypingLab).

import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Keyboard, ArrowLeft, Undo2 } from 'lucide-react'
import { toast } from 'sonner'
import { AdvancedEditorPage } from '@/components/typing/editor/AdvancedEditorPage'
import { LabDocumentImportModal } from '@/components/classroom/LabDocumentImportModal'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import { consumeEditorOpenPayload, sendTextToTypingLab } from '@/services/typingLabBridge'
import './editor-print.css'

export default function LabAdvancedEditorPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { isAdminMaster, isProfessor } = getUserPermissions(user)
  const canAccess = isProfessor || isAdminMaster

  const [fullImporterOpen, setFullImporterOpen] = React.useState(false)
  // Título do modelo recebido pela ponte (quando houve): habilita o botão de
  // volta ao lab e dá nome ao texto devolvido para prática.
  const [labModelTitle, setLabModelTitle] = React.useState<string | null>(null)

  // PONTE modelo → editor: consome o payload na montagem e injeta o texto no
  // canvas. Reinjeta durante a janela inicial de carregamento para garantir que
  // loadEditorDocumentState (assíncrono) não sobrescreva o modelo recebido;
  // depois de ~3s para de forçar para nunca descartar edições do usuário.
  useEffect(() => {
    if (!canAccess) return
    const payload = consumeEditorOpenPayload()
    if (!payload?.text) return
    setLabModelTitle(payload.title)
    let attempts = 0
    let toasted = false
    const timer = window.setInterval(() => {
      attempts += 1
      const canvas = document.querySelector<HTMLDivElement>('.editor-v2-canvas')
      if (!canvas) {
        if (attempts > 40) window.clearInterval(timer)
        return
      }
      if (attempts <= 12) {
        canvas.innerText = payload.text
        canvas.dispatchEvent(new Event('input', { bubbles: true }))
        if (!toasted) {
          toasted = true
          toast.success(`Modelo "${payload.title}" carregado do Typing Lab.`)
        }
      } else {
        window.clearInterval(timer)
      }
    }, 250)
    return () => window.clearInterval(timer)
  }, [canAccess])

  // Devolve o texto do editor para prática no laboratório (ponte editor → lab).
  const handleBackToLab = () => {
    const canvas = document.querySelector<HTMLDivElement>('.editor-v2-canvas')
    const text = (canvas?.innerText || '').trim()
    if (!text) {
      toast.error('O editor está vazio — escreva ou carregue um modelo antes de voltar.')
      return
    }
    sendTextToTypingLab({
      title: labModelTitle || 'Texto do Editor Avançado',
      text,
      source: 'editor-avancado',
    })
    toast.success('Texto enviado para prática no Typing Lab!')
    navigate(`/typing-lab/${'digitacao'}`)
  }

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

      {/* Botão flutuante da ponte: devolve o texto editado para o Typing Lab */}
      <Button
        type="button"
        onClick={handleBackToLab}
        className="fixed bottom-5 right-5 z-50 shadow-lg gap-2 rounded-xl font-bold text-xs sm:text-sm"
        title="Enviar este texto para prática no Typing Lab"
      >
        <Undo2 className="h-4 w-4" />
        Voltar ao Typing Lab
      </Button>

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
