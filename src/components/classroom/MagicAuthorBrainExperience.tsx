import React, { useState, useEffect } from 'react'
import { X, Layers, Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { MagicAuthorSidebar } from './MagicAuthorSidebar'
import { MagicAuthorBrainHome } from './MagicAuthorBrainHome'
import { MagicAuthorConnectPanel } from './MagicAuthorConnectPanel'
import { MagicAuthorChatPreview } from './MagicAuthorChatPreview'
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
  /** lessonId presente quando o item do Segundo Cérebro corresponde a uma aula real (lesson-<id>) */
  onSaveLessonToCourse?: (title: string, htmlContent: string, lessonId?: string) => void
  /** Gate do MagicAuthor: só quem pode criar conteúdo conversa/salva aulas pelo agente */
  canCreateContent?: boolean
  /** Contexto do curso/trilha repassado ao prompt do agente */
  courseTitle?: string
  courseSlug?: string
  /** Aula-alvo: novos itens do cérebro ficam vinculados a ela (reabrem no contexto certo) */
  targetLessonId?: string
}

export function MagicAuthorBrainExperience({
  open,
  onClose,
  lessons = [],
  modules: _modules = [],
  onOpenLegacyEditor,
  onSaveLessonToCourse,
  canCreateContent = true,
  courseTitle,
  courseSlug,
  targetLessonId,
}: MagicAuthorBrainExperienceProps) {
  // Visão ativa: 'home' (Segundo Cérebro) ou 'editor' (Chat + Preview ao vivo)
  const [currentScreen, setCurrentScreen] = useState<'home' | 'editor'>('home')

  // Item selecionado para edição
  const [activeItem, setActiveItem] = useState<MagicAuthorBrainItem | null>(null)
  const [initialPrompt, setInitialPrompt] = useState<string | undefined>()
  const [initialIntensity, setInitialIntensity] = useState<ModelIntensity>('Ultra')

  // Lista de itens recentes
  const [items, setItems] = useState<MagicAuthorBrainItem[]>([])

  // Sidebar e layout responsivo
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [activeSidebarView, setActiveSidebarView] = useState<string>('home')

  // Contextos pedagógicos anexados globalmente
  const [globalContexts, setGlobalContexts] = useState<MagicAuthorContextAttachment[]>([])
  const [connectPanelOpen, setConnectPanelOpen] = useState(false)

  // Carregar itens recentes ao abrir
  useEffect(() => {
    if (open) {
      const loaded = loadBrainItems(lessons, { courseSlug, lessonId: targetLessonId })
      setItems(loaded)
    }
  }, [open, lessons, courseSlug, targetLessonId])

  if (!open) return null

  // Abrir item recente no editor
  const handleOpenItem = (item: MagicAuthorBrainItem) => {
    setActiveItem(item)
    setInitialPrompt(undefined)
    setCurrentScreen('editor')
  }

  // 1. "Nova nota" (.md) / Nova aula em branco
  const handleNewBlankLesson = () => {
    const blank: MagicAuthorBrainItem = {
      id: `blank-${Date.now()}`,
      title: 'Nova Nota.md',
      location: 'Meu Drive · Notas particulares',
      type: 'md',
      createdBy: 'Ronaldo Barreto',
      createdAt: new Date().toISOString(),
      modifiedAt:
        'Hoje ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      courseSlug,
      lessonId: targetLessonId,
      contentHtml: `<div class="max-w-3xl mx-auto p-8 rounded-3xl bg-slate-900 text-white font-sans border border-zinc-700">
        <h2 class="text-2xl font-bold text-white"># Nova Nota em Branco</h2>
        <p class="text-xs text-slate-300 mt-2">Escreva livremente suas ideias, estruture tópicos ou use a IA à esquerda para expandir.</p>
      </div>`,
    }
    saveBrainItem(blank)
    setItems((prev) => [blank, ...prev])
    setActiveItem(blank)
    setInitialPrompt(undefined)
    setCurrentScreen('editor')
    setMobileDrawerOpen(false)
  }

  // 2. "Nova pasta"
  const handleNewFolder = () => {
    toast.info('Pastas ainda não existem no Segundo Cérebro. Use "Nova página" ou "Upload".')
  }

  // 3 e 4. Upload de arquivos / pasta
  const handleUploadFiles = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.multiple = true
    input.accept = '.pdf,.docx,.xlsx,.pptx,.txt,.md,.jsx,.tsx'
    input.onchange = (e: any) => {
      const fileList = Array.from(e.target.files || []) as File[]
      if (fileList.length > 0) {
        fileList.forEach((file) => {
          const extension = file.name.split('.').pop()?.toLowerCase() || 'docx'
          const newItem: MagicAuthorBrainItem = {
            id: `upload-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: file.name,
            location: 'Meu Drive',
            type: extension as any,
            createdBy: 'Ronaldo Barreto',
            createdAt: new Date().toISOString(),
            modifiedAt:
              'Hoje ' +
              new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
            source: 'drive',
            courseSlug,
            lessonId: targetLessonId,
          }
          saveBrainItem(newItem)
          setItems((prev) => [newItem, ...prev])
          handleAttachContext({
            id: 'file-' + Date.now(),
            title: file.name,
            type: 'arquivo',
            sizeOrSource: `${Math.round(file.size / 1024)} KB`,
          })
        })
        toast.success(`${fileList.length} arquivo(s) carregado(s) com sucesso no seu cérebro!`)
      }
    }
    input.click()
    setMobileDrawerOpen(false)
  }

  // 5. AI Docs (.docx)
  const handleAiDocs = () => {
    handleNewAiLesson('Criar documento estruturado AI Docs', 'Ultra', 'docx')
  }

  // 6. AI Sheets (.xlsx)
  const handleAiSheets = () => {
    handleNewAiLesson('Criar planilha analítica de aula AI Sheets', 'Pro', 'xlsx')
  }

  // 7. AI Slides (.pptx)
  const handleAiSlides = () => {
    handleNewAiLesson('Criar apresentação de slides interativos AI Slides', 'Ultra', 'pptx')
  }

  // 8. AI PDF (.pdf)
  const handleAiPdf = () => {
    handleNewAiLesson('Gerar apostila pedagógica em formato AI PDF', 'Ultra', 'pdf')
  }

  // 9. AI Markdown (.md)
  const handleAiMarkdown = () => {
    handleNewAiLesson('Criar documentação e notas didáticas em AI Markdown', 'Padrão', 'md')
  }

  // Criar nova aula com prompt inicial e intensidade de IA
  const handleNewAiLesson = (
    promptText?: string,
    intensity: ModelIntensity = 'Ultra',
    fileType: 'aula' | 'docx' | 'pptx' | 'xlsx' | 'pdf' | 'md' = 'aula',
  ) => {
    const ext =
      fileType === 'docx'
        ? '.docx'
        : fileType === 'pptx'
          ? '.pptx'
          : fileType === 'xlsx'
            ? '.xlsx'
            : fileType === 'pdf'
              ? '.pdf'
              : fileType === 'md'
                ? '.md'
                : '.html'
    const newAiItem: MagicAuthorBrainItem = {
      id: `ai-${Date.now()}`,
      title: promptText ? `${promptText.substring(0, 30)}${ext}` : `Novo Material${ext}`,
      location: 'Meu Drive · IA Studio',
      type: fileType,
      createdBy: 'MudarCurso IA',
      createdAt: new Date().toISOString(),
      modifiedAt:
        'Hoje ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      source: 'drive',
      courseSlug,
      lessonId: targetLessonId,
    }
    saveBrainItem(newAiItem)
    setItems((prev) => [newAiItem, ...prev])
    setActiveItem(newAiItem)
    setInitialPrompt(promptText)
    setInitialIntensity(intensity)
    setCurrentScreen('editor')
    setMobileDrawerOpen(false)
  }

  // Duplicar item
  const handleDuplicateItem = (itemId: string) => {
    const cloned = duplicateBrainItem(itemId)
    if (cloned) {
      setItems((prev) => [cloned, ...prev])
      toast.success('Material duplicado com sucesso!')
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
        createdBy: 'Ronaldo Barreto',
        createdAt: new Date().toISOString(),
      }),
      title: title.endsWith('.html') || title.includes('.') ? title : `${title}.html`,
      contentHtml: htmlContent,
      modifiedAt:
        'Hoje ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      courseSlug,
      lessonId: activeItem?.lessonId || targetLessonId,
    }
    saveBrainItem(updated)
    setItems((prev) => [updated, ...prev.filter((i) => i.id !== updated.id)])
    setActiveItem(updated)

    if (onSaveLessonToCourse) {
      onSaveLessonToCourse(title, htmlContent, activeItem?.lessonId)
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
    <div className="fixed inset-0 z-50 flex bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 overflow-hidden animate-in fade-in duration-200">
      {/* 1. SIDEBAR DESKTOP & TABLET: CLARA/BRANCA COM ITENS PRETOS (COLAPSÁVEL PARA RAIL) */}
      <div className="hidden md:flex shrink-0 h-full">
        <MagicAuthorSidebar
          activeView={activeSidebarView}
          onSelectView={(v) => {
            setActiveSidebarView(v)
            if (v === 'home') setCurrentScreen('home')
          }}
          onNewBlankNote={handleNewBlankLesson}
          onNewFolder={handleNewFolder}
          onUploadFiles={handleUploadFiles}
          onUploadFolder={handleUploadFiles}
          onAiDocs={handleAiDocs}
          onAiSheets={handleAiSheets}
          onAiSlides={handleAiSlides}
          onAiPdf={handleAiPdf}
          onAiMarkdown={handleAiMarkdown}
          onOpenGmail={() => setConnectPanelOpen(true)}
          onConnectMore={() => setConnectPanelOpen(true)}
          onOpenProfile={() => toast.info('Perfil do Segundo Cérebro: Ronaldo Barreto')}
          onOpenSettings={() => toast.info('Preferências de Memória e IA do MagicAuthor ativas.')}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        />
      </div>

      {/* 2. DRAWER MOBILE: ABERTO PELO BOTÃO "≡" NO TOPO */}
      <Sheet open={mobileDrawerOpen} onOpenChange={setMobileDrawerOpen}>
        <SheetContent
          side="left"
          className="p-0 w-72 max-w-[85vw] border-r border-zinc-200 dark:border-zinc-800"
        >
          <MagicAuthorSidebar
            activeView={activeSidebarView}
            onSelectView={(v) => {
              setActiveSidebarView(v)
              if (v === 'home') setCurrentScreen('home')
              setMobileDrawerOpen(false)
            }}
            onNewBlankNote={handleNewBlankLesson}
            onNewFolder={handleNewFolder}
            onUploadFiles={handleUploadFiles}
            onUploadFolder={handleUploadFiles}
            onAiDocs={handleAiDocs}
            onAiSheets={handleAiSheets}
            onAiSlides={handleAiSlides}
            onAiPdf={handleAiPdf}
            onAiMarkdown={handleAiMarkdown}
            onOpenGmail={() => {
              setMobileDrawerOpen(false)
              setConnectPanelOpen(true)
            }}
            onConnectMore={() => {
              setMobileDrawerOpen(false)
              setConnectPanelOpen(true)
            }}
            collapsed={false}
          />
        </SheetContent>
      </Sheet>

      <MagicAuthorConnectPanel open={connectPanelOpen} onOpenChange={setConnectPanelOpen} />

      {/* 3. ÁREA DE CONTEÚDO PRINCIPAL */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[#fafafa] dark:bg-zinc-950">
        {/* Barra superior fina e minimalista como na referência */}
        <div className="h-10 border-b border-zinc-200/80 dark:border-zinc-800/80 px-3 sm:px-4 flex items-center justify-between bg-white dark:bg-zinc-900 shrink-0">
          <div className="flex items-center gap-2">
            {/* Botão de Menu para Celular */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 md:hidden"
              title="Abrir menu lateral"
            >
              <Menu className="w-4 h-4" />
            </button>

            <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 hidden sm:inline">
              Segundo Cérebro · MagicAuthor
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Alternar para o Editor de Blocos Clássico se desejado */}
            {onOpenLegacyEditor && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onOpenLegacyEditor}
                className="h-7 px-2 text-xs font-medium gap-1 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                title="Abrir editor de blocos tradicional do MagicAuthor"
              >
                <Layers className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Editor de Blocos</span>
              </Button>
            )}

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="h-7 w-7 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg"
              title="Fechar MagicAuthor"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* TELA: HOME (SEGUNDO CÉREBRO IDÊNTICO À CAPTURA) */}
        {currentScreen === 'home' && (
          <div className="flex-1 overflow-y-auto">
            <MagicAuthorBrainHome
              items={items}
              onOpenItem={handleOpenItem}
              onNewBlankLesson={handleNewBlankLesson}
              onNewAiLesson={handleNewAiLesson}
              onUploadMaterial={handleUploadFiles}
              onDuplicateItem={handleDuplicateItem}
              onDeleteItem={handleDeleteItem}
              onAttachContext={handleAttachContext}
              attachedContexts={globalContexts}
              onRemoveContext={handleRemoveContext}
            />
          </div>
        )}

        {/* TELA: CHAT + PRÉ-VISUALIZAÇÃO AO VIVO */}
        {currentScreen === 'editor' && (
          <div className="flex-1 overflow-hidden flex flex-col">
            <MagicAuthorChatPreview
              initialItem={activeItem}
              initialPrompt={initialPrompt}
              initialIntensity={initialIntensity}
              canCreateContent={canCreateContent}
              courseTitle={courseTitle}
              courseSlug={courseSlug}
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
                        <title>${title} · Segundo Cérebro</title>
                        <script src="https://cdn.tailwindcss.com"></script>
                      </head>
                      <body class="bg-zinc-950 text-white min-h-screen flex items-center justify-center p-6">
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
