import React, { useState, useEffect } from 'react'
import { X, Sparkles, Layers, ArrowLeft, SlidersHorizontal, FolderOpen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MagicAuthorSidebar } from './MagicAuthorSidebar'
import { MagicAuthorBrainHome } from './MagicAuthorBrainHome'
import { MagicAuthorChatPreview } from './MagicAuthorChatPreview'
import { MagicAuthorConnectorsBar } from './MagicAuthorConnectorsBar'
import {
  loadBrainItems,
  saveBrainItem,
  deleteBrainItem,
  duplicateBrainItem,
} from '@/services/magicAuthorBrainService'
import type {
  MagicAuthorBrainItem,
  MagicAuthorContextAttachment,
  ModelIntensity,
} from '@/types/magicAuthorBrain'
import type { ClassroomLessonRecord, CourseModuleRecord } from '@/types/community'
import { toast } from 'sonner'

export interface MagicAuthorBrainExperienceProps {
  open: boolean
  onClose: () => void
  lessons?: ClassroomLessonRecord[]
  modules?: CourseModuleRecord[]
  onOpenLegacyEditor?: () => void
  onSaveLessonToCourse?: (title: string, htmlContent: string) => void
}

export function MagicAuthorBrainExperience({
  open,
  onClose,
  lessons = [],
  modules = [],
  onOpenLegacyEditor,
  onSaveLessonToCourse,
}: MagicAuthorBrainExperienceProps) {
  // Visão ativa: 'home' (Segundo Cérebro) ou 'editor' (Chat + Preview ao vivo)
  const [currentScreen, setCurrentScreen] = useState<'home' | 'editor'>('home')

  // Item selecionado para edição
  const [activeItem, setActiveItem] = useState<MagicAuthorBrainItem | null>(null)
  const [initialPrompt, setInitialPrompt] = useState<string | undefined>()
  const [initialIntensity, setInitialIntensity] = useState<ModelIntensity>('Ultra')

  // Lista de itens recentes
  const [items, setItems] = useState<MagicAuthorBrainItem[]>([])

  // Sidebar e layout
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [activeSidebarView, setActiveSidebarView] = useState<
    'home' | 'turmas' | 'mapa' | 'drive' | 'historico'
  >('home')

  // Contextos pedagógicos anexados globalmente
  const [globalContexts, setGlobalContexts] = useState<MagicAuthorContextAttachment[]>([])

  // Carregar itens recentes ao abrir
  useEffect(() => {
    if (open) {
      const loaded = loadBrainItems(lessons)
      setItems(loaded)
    }
  }, [open, lessons])

  if (!open) return null

  // Abrir item recente no editor
  const handleOpenItem = (item: MagicAuthorBrainItem) => {
    setActiveItem(item)
    setInitialPrompt(undefined)
    setCurrentScreen('editor')
  }

  // Criar nova aula em branco
  const handleNewBlankLesson = () => {
    const blank: MagicAuthorBrainItem = {
      id: `blank-${Date.now()}`,
      title: 'Nova Aula Interativa.html',
      location: 'Meu Drive · Rascunhos',
      type: 'aula',
      createdBy: 'Professor',
      createdAt: new Date().toISOString(),
      modifiedAt:
        'Hoje ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      contentHtml: `<div class="max-w-3xl mx-auto p-8 rounded-3xl bg-slate-900 text-white font-sans border border-violet-500/30">
        <h2 class="text-2xl font-black text-violet-300">Nova Aula em Branco</h2>
        <p class="text-xs text-slate-300 mt-2">Comece a estruturar seus tópicos didáticos ou use o chat à esquerda para orientar a IA.</p>
      </div>`,
    }
    saveBrainItem(blank)
    setItems((prev) => [blank, ...prev])
    setActiveItem(blank)
    setInitialPrompt(undefined)
    setCurrentScreen('editor')
  }

  // Criar nova aula com prompt inicial e intensidade de IA
  const handleNewAiLesson = (promptText?: string, intensity: ModelIntensity = 'Ultra') => {
    const newAiItem: MagicAuthorBrainItem = {
      id: `ai-${Date.now()}`,
      title: promptText ? `${promptText.substring(0, 30)}.html` : 'Aula Gerada por IA.html',
      location: 'Meu Drive · IA Studio',
      type: 'aula',
      createdBy: 'MudarCurso IA',
      createdAt: new Date().toISOString(),
      modifiedAt:
        'Hoje ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    }
    saveBrainItem(newAiItem)
    setItems((prev) => [newAiItem, ...prev])
    setActiveItem(newAiItem)
    setInitialPrompt(promptText)
    setInitialIntensity(intensity)
    setCurrentScreen('editor')
  }

  // Duplicar item
  const handleDuplicateItem = (itemId: string) => {
    const cloned = duplicateBrainItem(itemId)
    if (cloned) {
      setItems((prev) => [cloned, ...prev])
      toast.success('Aula duplicada com sucesso!')
    }
  }

  // Excluir item
  const handleDeleteItem = (itemId: string) => {
    deleteBrainItem(itemId)
    setItems((prev) => prev.filter((i) => i.id !== itemId))
  }

  // Salvar aula
  const handleSaveLesson = (title: string, htmlContent: string) => {
    const updated: MagicAuthorBrainItem = {
      ...(activeItem || {
        id: `item-${Date.now()}`,
        type: 'aula',
        location: 'Meu Drive',
        createdBy: 'Professor',
        createdAt: new Date().toISOString(),
      }),
      title: title.endsWith('.html') ? title : `${title}.html`,
      contentHtml: htmlContent,
      modifiedAt:
        'Hoje ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    }
    saveBrainItem(updated)
    setItems((prev) => [updated, ...prev.filter((i) => i.id !== updated.id)])
    setActiveItem(updated)

    if (onSaveLessonToCourse) {
      onSaveLessonToCourse(title, htmlContent)
    }
  }

  // Gerenciamento de anexos de contexto
  const handleAttachContext = (att: MagicAuthorContextAttachment) => {
    setGlobalContexts((prev) => {
      if (prev.some((p) => p.id === att.id)) return prev
      return [...prev, att]
    })
  }

  const handleRemoveContext = (id: string) => {
    setGlobalContexts((prev) => prev.filter((p) => p.id !== id))
  }

  return (
    <div className="fixed inset-0 z-50 flex bg-background text-foreground overflow-hidden animate-in fade-in duration-200">
      {/* 1. BARRA LATERAL FINA ESCURA ESTILO GENSPARK (Responsiva) */}
      <div className="hidden md:flex shrink-0">
        <MagicAuthorSidebar
          activeView={activeSidebarView}
          onSelectView={(v) => {
            setActiveSidebarView(v)
            if (v === 'home') setCurrentScreen('home')
          }}
          onNewLessonClick={() => handleNewAiLesson('Criar aula interativa')}
          onOpenConnectorsModal={() => {
            toast.info('Abra a barra de conectores acima para conectar contas.')
          }}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        />
      </div>

      {/* 2. ÁREA DE CONTEÚDO PRINCIPAL (HOME OU CHAT + PREVIEW) */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Barra de controle rápida para fechar ou alternar modo */}
        <div className="h-12 border-b border-border px-4 flex items-center justify-between bg-card shrink-0">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-600 text-white font-black text-xs">
              ⚡
            </span>
            <span className="font-black text-xs text-foreground uppercase tracking-wider">
              MagicAuthor · Segundo Cérebro
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 font-bold border border-violet-200 dark:border-violet-800 hidden sm:inline">
              Inspiração Genspark
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Alternar para o Editor de Blocos Clássico se desejado */}
            {onOpenLegacyEditor && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onOpenLegacyEditor}
                className="h-7 px-2.5 text-xs font-bold gap-1 rounded-lg text-muted-foreground hover:text-foreground"
                title="Abrir editor de blocos tradicional do MagicAuthor"
              >
                <Layers className="w-3.5 h-3.5 text-violet-600" />
                <span className="hidden sm:inline">Editor de Blocos</span>
              </Button>
            )}

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="h-7 w-7 text-muted-foreground hover:text-foreground rounded-lg"
              title="Fechar MagicAuthor"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* TELA: HOME (SEGUNDO CÉREBRO) */}
        {currentScreen === 'home' && (
          <div className="flex-1 overflow-y-auto">
            <MagicAuthorBrainHome
              items={items}
              onOpenItem={handleOpenItem}
              onNewBlankLesson={handleNewBlankLesson}
              onNewAiLesson={handleNewAiLesson}
              onUploadMaterial={() => {
                const input = document.createElement('input')
                input.type = 'file'
                input.accept = '.pdf,.docx,.txt,.md,.pptx'
                input.onchange = (e: any) => {
                  const file = e.target.files?.[0]
                  if (file) {
                    handleAttachContext({
                      id: 'file-' + Date.now(),
                      title: file.name,
                      type: 'arquivo',
                      sizeOrSource: `${Math.round(file.size / 1024)} KB`,
                    })
                    toast.success(`"${file.name}" carregado como contexto pedagógico!`)
                    handleNewAiLesson(`Criar aula baseada no arquivo ${file.name}`)
                  }
                }
                input.click()
              }}
              onDuplicateItem={handleDuplicateItem}
              onDeleteItem={handleDeleteItem}
              onAttachContext={handleAttachContext}
              attachedContexts={globalContexts}
              onRemoveContext={handleRemoveContext}
            />
          </div>
        )}

        {/* TELA: CHAT + PRÉ-VISUALIZAÇÃO AO VIVO (SEGUNDA CAPTURA) */}
        {currentScreen === 'editor' && (
          <div className="flex-1 overflow-hidden flex flex-col">
            <MagicAuthorChatPreview
              initialItem={activeItem}
              initialPrompt={initialPrompt}
              initialIntensity={initialIntensity}
              onBackToHome={() => setCurrentScreen('home')}
              onSaveLesson={handleSaveLesson}
              onOpenAdvancedBlocksEditor={() => {
                if (onOpenLegacyEditor) {
                  onOpenLegacyEditor()
                } else {
                  toast.info('Modo de blocos avançados acionado.')
                }
              }}
              onPresentLesson={(title, html) => {
                const newWin = window.open('', '_blank')
                if (newWin) {
                  newWin.document.write(`
                    <!DOCTYPE html>
                    <html lang="pt-BR">
                      <head>
                        <meta charset="UTF-8" />
                        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                        <title>${title} · Apresentação MudarCurso</title>
                        <script src="https://cdn.tailwindcss.com"></script>
                      </head>
                      <body class="bg-slate-950 text-white min-h-screen flex items-center justify-center p-6">
                        ${html}
                      </body>
                    </html>
                  `)
                  newWin.document.close()
                } else {
                  toast.info('Apresentação iniciada em nova janela.')
                }
              }}
            />
          </div>
        )}
      </div>
    </div>
  )
}
