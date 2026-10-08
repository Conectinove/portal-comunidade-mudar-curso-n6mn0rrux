import React, { useState, useEffect, useRef, useCallback } from 'react'
import {
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Plus,
  Copy,
  BookOpen,
  CheckCircle,
  FileText,
  Video,
  HelpCircle,
  Layers,
  Wand2,
  Check,
  X,
  Undo2,
  Redo2,
  Image as ImageIcon,
  Quote,
  AlignLeft,
  Heading as HeadingIcon,
  List,
  ListOrdered,
  Music,
  Maximize2,
  Minimize2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import type { CourseModuleRecord, ClassroomLessonRecord, MagicAuthorBlock } from '@/types/community'
import { MagicAuthorBlockItem } from '@/components/classroom/MagicAuthorBlockItem'
import {
  getCourseModuleBlocks,
  saveCourseModuleBlocks,
  updateClassroomLessonFull,
} from '@/services/community'

export interface MagicAuthorProps {
  open: boolean
  onClose: () => void
  modules: CourseModuleRecord[]
  lessons: ClassroomLessonRecord[]
  initialModuleIndex?: number
  onSave?: () => void
}

// Gera ID único estável
function generateBlockId(): string {
  return `block_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
}

// Blocos padrões para um módulo novo caso ainda não existam blocos
function createDefaultBlocksForModule(
  moduleTitle: string,
  moduleDesc?: string,
): MagicAuthorBlock[] {
  return [
    {
      id: generateBlockId(),
      type: 'heading',
      level: 1,
      title: moduleTitle || 'Objetivos de Aprendizagem',
      subtitle: moduleDesc || 'Metas e competências desenvolvidas nesta etapa.',
    },
    {
      id: generateBlockId(),
      type: 'paragraph',
      content:
        'Bem-vindo a este módulo! Aqui você encontra os fundamentos práticos, técnicas e exercícios do curso. Edite ou adicione novos blocos utilizando a barra de ferramentas inferior.',
    },
    {
      id: generateBlockId(),
      type: 'spacer',
      dividerVariant: 'gradient',
    },
  ]
}

export function MagicAuthorModal({
  open,
  onClose,
  modules = [],
  lessons = [],
  initialModuleIndex = 0,
  onSave,
}: MagicAuthorProps) {
  const [activeModuleIndex, setActiveModuleIndex] = useState(initialModuleIndex)
  const [copied, setCopied] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Mapa de blocos por id de módulo
  const [moduleBlocksMap, setModuleBlocksMap] = useState<Record<string, MagicAuthorBlock[]>>({})

  // Pilha de histórico de Desfazer (undo) e Refazer (redo) para o módulo ativo
  const [undoStack, setUndoStack] = useState<MagicAuthorBlock[][]>([])
  const [redoStack, setRedoStack] = useState<MagicAuthorBlock[][]>([])

  // Bloco selecionado para indicar ponto de inserção (fallback: final)
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null)

  // Controle de abertura dos popovers
  const [textPopoverOpen, setTextPopoverOpen] = useState(false)
  const [dividersPopoverOpen, setDividersPopoverOpen] = useState(false)
  const [mediasPopoverOpen, setMediasPopoverOpen] = useState(false)

  const activeModule = modules[activeModuleIndex] || {
    id: 'mock-1',
    title: 'Módulo 1: Introdução ao Ambiente Digital & Ferramentas Modernas',
    description:
      'Adicione conteúdos, tarefas práticas e avaliações modulares utilizando a barra inferior.',
    icon: '💻',
    order: 1,
  }

  const activeModuleId = activeModule.id || `mod-${activeModule.order || activeModuleIndex + 1}`

  // Carregar blocos persistidos ao abrir o modal
  useEffect(() => {
    if (!open) return
    let isMounted = true

    const loadBlocks = async () => {
      try {
        const stored = await getCourseModuleBlocks('domine-informatica')
        if (!isMounted) return

        const initialMap: Record<string, MagicAuthorBlock[]> = { ...stored }

        // Inicializar módulos que não têm blocos cadastrados
        modules.forEach((mod) => {
          const modKey = mod.id || `mod-${mod.order}`
          if (!initialMap[modKey] || initialMap[modKey].length === 0) {
            // Se existirem aulas do módulo com content em texto, retrocompatibilidade: converte em 1 bloco paragraph
            const relatedLessons = lessons.filter(
              (l) => l.course_id === mod.course || (l as any).module_id === mod.id,
            )
            const firstWithContent = relatedLessons.find((l) => !!l.content)

            if (firstWithContent && firstWithContent.content) {
              initialMap[modKey] = [
                {
                  id: generateBlockId(),
                  type: 'heading',
                  level: 1,
                  title: mod.title,
                  subtitle: mod.description,
                },
                {
                  id: generateBlockId(),
                  type: 'paragraph',
                  content:
                    firstWithContent.content.replace(/<[^>]*>?/gm, '').trim() ||
                    firstWithContent.content,
                },
              ]
            } else {
              initialMap[modKey] = createDefaultBlocksForModule(mod.title, mod.description)
            }
          }
        })

        setModuleBlocksMap(initialMap)
      } catch (err) {
        console.warn('Erro ao carregar blocos:', err)
      }
    }

    void loadBlocks()

    return () => {
      isMounted = false
    }
  }, [open, modules, lessons])

  // Resetar histórico ao trocar de módulo
  useEffect(() => {
    setUndoStack([])
    setRedoStack([])
    setSelectedBlockId(null)
  }, [activeModuleIndex])

  // Blocos do módulo atual
  const currentBlocks: MagicAuthorBlock[] = moduleBlocksMap[activeModuleId] || []

  // Atualiza blocos do módulo ativo salvando snapshot no histórico
  const updateCurrentBlocks = useCallback(
    (
      newBlocks: MagicAuthorBlock[] | ((prev: MagicAuthorBlock[]) => MagicAuthorBlock[]),
      recordUndo = true,
    ) => {
      setModuleBlocksMap((prevMap) => {
        const prevBlocks = prevMap[activeModuleId] || []
        const resolved = typeof newBlocks === 'function' ? newBlocks(prevBlocks) : newBlocks

        if (recordUndo) {
          setUndoStack((u) => [...u.slice(-20), prevBlocks])
          setRedoStack([]) // Limpa redo quando nova ação é feita
        }

        return {
          ...prevMap,
          [activeModuleId]: resolved,
        }
      })
    },
    [activeModuleId],
  )

  // Desfazer (Undo)
  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) {
      toast.info('Nada para desfazer')
      return
    }
    const previous = undoStack[undoStack.length - 1]
    const nextUndoStack = undoStack.slice(0, undoStack.length - 1)

    setRedoStack((r) => [...r, currentBlocks])
    setUndoStack(nextUndoStack)

    setModuleBlocksMap((prev) => ({
      ...prev,
      [activeModuleId]: previous,
    }))
    toast.info('Ação desfeita ↶')
  }, [undoStack, currentBlocks, activeModuleId])

  // Refazer (Redo)
  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) {
      toast.info('Nada para refazer')
      return
    }
    const nextState = redoStack[redoStack.length - 1]
    const nextRedoStack = redoStack.slice(0, redoStack.length - 1)

    setUndoStack((u) => [...u, currentBlocks])
    setRedoStack(nextRedoStack)

    setModuleBlocksMap((prev) => ({
      ...prev,
      [activeModuleId]: nextState,
    }))
    toast.info('Ação refeita ↷')
  }, [redoStack, currentBlocks, activeModuleId])

  // Atalhos de teclado (Ctrl+Z / Ctrl+Shift+Z / Cmd+Z)
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0
      const isCmdOrCtrl = isMac ? e.metaKey : e.ctrlKey

      if (isCmdOrCtrl && e.key.toLowerCase() === 'z') {
        if (e.shiftKey) {
          e.preventDefault()
          handleRedo()
        } else {
          e.preventDefault()
          handleUndo()
        }
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        handleRedo()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, handleUndo, handleRedo])

  // Inserção de um bloco no ponto de inserção selecionado ou ao final
  const insertBlock = (newBlockData: Omit<MagicAuthorBlock, 'id'>) => {
    const newBlock: MagicAuthorBlock = {
      id: generateBlockId(),
      ...newBlockData,
    }

    updateCurrentBlocks((prev) => {
      if (!selectedBlockId) {
        return [...prev, newBlock]
      }
      const selIdx = prev.findIndex((b) => b.id === selectedBlockId)
      if (selIdx === -1) {
        return [...prev, newBlock]
      }
      // Insere logo após o bloco selecionado
      const copy = [...prev]
      copy.splice(selIdx + 1, 0, newBlock)
      return copy
    })

    setSelectedBlockId(newBlock.id)
  }

  // Modificar um bloco existente inline
  const handleUpdateBlock = (blockId: string, updatedFields: Partial<MagicAuthorBlock>) => {
    updateCurrentBlocks((prev) =>
      prev.map((b) => (b.id === blockId ? { ...b, ...updatedFields } : b)),
    )
  }

  // Remover bloco
  const handleDeleteBlock = (blockId: string) => {
    updateCurrentBlocks((prev) => prev.filter((b) => b.id !== blockId))
    if (selectedBlockId === blockId) {
      setSelectedBlockId(null)
    }
    toast.info('Bloco removido')
  }

  // Mover bloco para cima
  const handleMoveBlockUp = (index: number) => {
    if (index <= 0) return
    updateCurrentBlocks((prev) => {
      const copy = [...prev]
      const temp = copy[index - 1]
      copy[index - 1] = copy[index]
      copy[index] = temp
      return copy
    })
  }

  // Mover bloco para baixo
  const handleMoveBlockDown = (index: number) => {
    updateCurrentBlocks((prev) => {
      if (index >= prev.length - 1) return prev
      const copy = [...prev]
      const temp = copy[index + 1]
      copy[index + 1] = copy[index]
      copy[index] = temp
      return copy
    })
  }

  // Salvar no backend (Persistência real em course_customizations e retrocompatibilidade com lessons.content)
  const handleSaveAll = async (closeOnComplete = true) => {
    setIsSaving(true)
    try {
      // 1. Persistir o mapa de blocos dos módulos em course_customizations
      await saveCourseModuleBlocks(moduleBlocksMap, 'domine-informatica')

      // 2. Retrocompatibilidade: atualizar a primeira aula do módulo ou aula correspondente com resumo em HTML/texto dos blocos
      const currentModBlocks = moduleBlocksMap[activeModuleId] || []
      const textRepresentation = currentModBlocks
        .map((b) => {
          if (b.type === 'heading') return `<h2>${b.title || ''}</h2><p>${b.subtitle || ''}</p>`
          if (b.type === 'paragraph') return `<p>${b.content || ''}</p>`
          if (b.type === 'quote')
            return `<blockquote>${b.content || ''} — ${b.quoteAuthor || ''}</blockquote>`
          if (b.type === 'list') {
            const items = (b.listItems || []).map((i) => `<li>${i}</li>`).join('')
            return b.listType === 'ordered' ? `<ol>${items}</ol>` : `<ul>${items}</ul>`
          }
          if (b.type === 'video' && b.url) return `<p><a href="${b.url}">Vídeo da Aula</a></p>`
          if (b.type === 'image' && b.url) return `<img src="${b.url}" alt="${b.caption || ''}" />`
          return ''
        })
        .filter(Boolean)
        .join('\n')

      // Se houver aulas do módulo, atualizar o campo content da 1ª aula para manter retrocompatibilidade
      const activeCourseId = (activeModule as any).course || (activeModule as any).course_id
      const relatedLesson = lessons.find(
        (l) =>
          (activeCourseId && l.course_id === activeCourseId) ||
          (l as any).module_id === activeModule.id,
      )
      if (relatedLesson && textRepresentation) {
        try {
          await updateClassroomLessonFull(relatedLesson.id, {
            content: textRepresentation,
          })
        } catch {
          // não bloqueia o fluxo caso a aula não permita update direto
        }
      }

      toast.success('Módulo e blocos salvos com sucesso!')
      onSave?.()
      if (closeOnComplete) {
        onClose()
      }
    } catch (err) {
      console.error('Erro ao salvar blocos do MagicAuthor:', err)
      toast.error('Erro ao salvar alterações no servidor. Tente novamente.')
    } finally {
      setIsSaving(false)
    }
  }

  const hasNextModule = activeModuleIndex < modules.length - 1
  const hasPrevModule = activeModuleIndex > 0

  const handleNextModule = async () => {
    // Salva silenciosamente o módulo antes de avançar
    await handleSaveAll(false)
    if (hasNextModule) {
      setActiveModuleIndex((prev) => prev + 1)
      toast.info(`Navegando para o Módulo ${activeModuleIndex + 2}`)
    } else {
      toast.success('Você concluiu a edição de todos os módulos!')
      onClose()
    }
  }

  const handlePrevModule = async () => {
    await handleSaveAll(false)
    if (hasPrevModule) {
      setActiveModuleIndex((prev) => prev - 1)
    }
  }

  const handleCopyBlocks = () => {
    setCopied(true)
    const blocksText = currentBlocks
      .map((b, idx) => {
        if (b.type === 'heading') return `# ${b.title || ''}\n${b.subtitle || ''}`
        if (b.type === 'paragraph') return b.content || ''
        if (b.type === 'quote') return `> "${b.content || ''}" — ${b.quoteAuthor || ''}`
        if (b.type === 'list') {
          return (b.listItems || [])
            .map((li, i) => (b.listType === 'ordered' ? `${i + 1}. ${li}` : `• ${li}`))
            .join('\n')
        }
        if (b.type === 'divider') return '---'
        if (b.type === 'divider-title') return `--- ${b.dividerTitle || ''} ---`
        if (b.type === 'video') return `[Vídeo: ${b.url || ''}]`
        if (b.type === 'image') return `[Imagem: ${b.url || ''}]`
        if (b.type === 'audio') return `[Áudio: ${b.url || ''}]`
        return ''
      })
      .filter(Boolean)
      .join('\n\n')

    const payload = `${activeModule.title}\n\n${blocksText}`
    navigator.clipboard?.writeText?.(payload)
    toast.success('Copiado!', {
      description: 'Texto do módulo copiado para a área de transferência.',
    })
    setTimeout(() => setCopied(false), 2000)
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/80 backdrop-blur-md text-foreground animate-in fade-in duration-200 overflow-hidden">
      {/* 1. BARRA SUPERIOR FIXA / STICKY: MagicAuthor + Botão Finalizar Edição */}
      <header className="h-16 border-b border-violet-900/40 bg-slate-950/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between shrink-0 z-30">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center h-10 w-10 rounded-xl bg-gradient-to-br from-violet-600 to-pink-500 text-white shadow-lg shadow-purple-500/20">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-black tracking-tight text-white flex items-center gap-1.5">
                <span>MagicAuthor</span>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30">
                  Estúdio Visual
                </span>
              </h1>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Editor imersivo de cursos e trilhas de aprendizagem
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl"
          >
            Cancelar
          </Button>

          <Button
            size="sm"
            disabled={isSaving}
            onClick={() => handleSaveAll(true)}
            className="bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 hover:opacity-95 text-white font-black text-xs px-4 rounded-xl shadow-lg shadow-violet-600/30"
          >
            <Check className="h-3.5 w-3.5 mr-1.5" />
            {isSaving ? 'Salvando...' : 'Finalizar Edição'}
          </Button>
        </div>
      </header>

      {/* ÁREA PRINCIPAL: Sidebar Esquerda de Módulos + Área Central com Hero Lilás e Conteúdo */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* MENU LATERAL DE MÓDULOS À ESQUERDA */}
        <aside className="w-64 sm:w-72 border-r border-violet-900/30 bg-slate-900/80 backdrop-blur-sm flex flex-col shrink-0 overflow-y-auto hidden md:flex">
          <div className="p-4 border-b border-violet-900/30 flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-slate-400">
              Módulos do Curso ({modules.length || 1})
            </span>
          </div>
          <div className="p-3 space-y-1.5 flex-1">
            {modules.map((m, idx) => {
              const isActive = idx === activeModuleIndex
              const modKey = m.id || `mod-${m.order || idx + 1}`
              const count = (moduleBlocksMap[modKey] || []).length

              return (
                <button
                  key={m.id || idx}
                  type="button"
                  onClick={() => setActiveModuleIndex(idx)}
                  className={cn(
                    'w-full text-left p-3 rounded-xl transition-all flex items-start gap-3 select-none',
                    isActive
                      ? 'bg-gradient-to-r from-violet-600/30 to-pink-500/20 border border-violet-500/50 text-white shadow-sm'
                      : 'hover:bg-slate-800/60 text-slate-300 border border-transparent',
                  )}
                >
                  <span className="text-lg shrink-0 mt-0.5">{m.icon || '📚'}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-bold text-violet-400 uppercase">
                        Módulo {idx + 1}
                      </span>
                      <span className="text-[9px] font-medium text-slate-400 bg-slate-800/80 px-1.5 py-0.2 rounded">
                        {count} {count === 1 ? 'bloco' : 'blocos'}
                      </span>
                    </div>
                    <p className="text-xs font-semibold truncate leading-tight text-white/90 mt-0.5">
                      {m.title}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </aside>

        {/* ÁREA CENTRAL ROLÁVEL COM HERO LILÁS ONDULADO E BLOCOS */}
        <main className="flex-1 flex flex-col overflow-y-auto bg-slate-950 pb-28 relative">
          {/*
            ITEM 1: TÍTULO VISÍVEL COM COMPENSAÇÃO DE ALTURA (PADDING-TOP) E TRUNCAMENTO ELEGANTE
          */}
          <div className="relative overflow-hidden bg-gradient-to-br from-purple-700 via-violet-800 to-fuchsia-700 px-6 sm:px-10 pt-10 sm:pt-14 md:pt-16 pb-12 sm:pb-16 text-white shadow-xl shrink-0">
            {/* Ondulações decorativas suaves de fundo */}
            <div className="pointer-events-none absolute inset-0 opacity-15 overflow-hidden">
              <svg
                className="absolute w-full h-full"
                viewBox="0 0 1440 320"
                preserveAspectRatio="none"
              >
                <path
                  fill="#ffffff"
                  fillOpacity="1"
                  d="M0,192L48,197.3C96,203,192,213,288,229.3C384,245,480,267,576,250.7C672,235,768,181,864,165.3C960,149,1056,171,1152,181.3C1248,192,1344,192,1392,192L1440,192L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
                />
              </svg>
            </div>

            <div className="relative z-10 max-w-4xl mx-auto space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white shadow-xs">
                  Módulo {activeModuleIndex + 1} de {modules.length || 1}
                </span>
                <span className="text-xs font-bold text-purple-200">
                  {modules.length > 0 ? `${modules.length} Módulos Totais` : 'Editor de Módulo'}
                </span>
                {activeModule.icon && (
                  <span className="text-sm px-2 py-0.5 rounded-full bg-purple-900/40 border border-purple-400/30">
                    {activeModule.icon}
                  </span>
                )}
              </div>

              {/* Título sempre visível com truncamento elegante */}
              <h2
                className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight text-white drop-shadow-md break-words line-clamp-2 leading-tight"
                title={activeModule.title}
              >
                {activeModule.title}
              </h2>

              <p className="text-xs sm:text-sm text-purple-100/90 max-w-2xl font-medium leading-relaxed line-clamp-2">
                {activeModule.description ||
                  'Adicione conteúdos, tarefas práticas e avaliações modulares utilizando a barra inferior.'}
              </p>
            </div>
          </div>

          {/* ÁREA DE CONTEÚDO DOS BLOCOS REAIS EDITÁVEIS */}
          <div className="max-w-4xl w-full mx-auto px-4 sm:px-8 py-6 space-y-6 flex-1">
            <div className="bg-slate-900/60 rounded-2xl border border-violet-900/40 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-200 flex items-center gap-2">
                  <span>📝</span>
                  <span>Blocos do Módulo ({currentBlocks.length})</span>
                </h3>
                <span className="text-xs text-slate-400">
                  {selectedBlockId
                    ? 'Novo bloco entrará abaixo do selecionado'
                    : 'Novo bloco entrará ao final do conteúdo'}
                </span>
              </div>

              {/* LISTA DE BLOCOS RENDERIZADOS */}
              {currentBlocks.length === 0 ? (
                <div className="p-8 rounded-xl border border-dashed border-violet-900/40 text-center space-y-2">
                  <p className="text-sm font-bold text-slate-300">
                    Nenhum bloco neste módulo ainda.
                  </p>
                  <p className="text-xs text-slate-500">
                    Utilize os botões &quot;Texto&quot;, &quot;Divisores&quot; ou &quot;Mídias&quot;
                    na barra inferior para inserir conteúdo.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {currentBlocks.map((blk, idx) => (
                    <MagicAuthorBlockItem
                      key={blk.id}
                      block={blk}
                      index={idx}
                      total={currentBlocks.length}
                      isSelected={selectedBlockId === blk.id}
                      onSelect={() => setSelectedBlockId(blk.id)}
                      onChange={(updated) => handleUpdateBlock(blk.id, updated)}
                      onMoveUp={() => handleMoveBlockUp(idx)}
                      onMoveDown={() => handleMoveBlockDown(idx)}
                      onDelete={() => handleDeleteBlock(blk.id)}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* ITEM 2: NAVEGAÇÃO "PRÓXIMO MÓDULO" / "CONCLUIR" */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-6 pb-2 border-t border-violet-900/30">
              <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
                <span className="inline-block h-2 w-2 rounded-full bg-violet-500 animate-pulse" />
                <span>
                  Navegação do curso: Módulo {activeModuleIndex + 1} de {modules.length || 1}
                </span>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                {hasPrevModule && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handlePrevModule}
                    disabled={isSaving}
                    className="h-8 px-3 rounded-xl border-slate-700 bg-slate-900/90 hover:bg-slate-800 hover:text-white text-slate-300 text-xs font-bold gap-1.5 transition-all shadow-xs"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Módulo Anterior</span>
                  </Button>
                )}

                <Button
                  type="button"
                  size="sm"
                  disabled={isSaving}
                  onClick={handleNextModule}
                  className={cn(
                    'h-8 px-4 rounded-xl text-xs font-black shadow-md gap-1.5 transition-all',
                    hasNextModule
                      ? 'bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 hover:opacity-95 text-white shadow-violet-600/20'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20',
                  )}
                >
                  <span>{hasNextModule ? 'Próximo Módulo' : 'Concluir Edição'}</span>
                  {hasNextModule ? (
                    <ChevronRight className="h-3.5 w-3.5" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* ITEM 3: BARRA INFERIOR COM POPOVERS ATIVOS E HISTÓRICO UNDO/REDO */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-1.5rem)] px-2 pointer-events-auto">
        <div className="flex items-center gap-1 sm:gap-1.5 p-1.5 rounded-2xl bg-slate-900/95 border border-violet-800/60 shadow-2xl backdrop-blur-xl text-white overflow-x-auto no-scrollbar">
          {/* Botões Desfazer e Refazer */}
          <Button
            variant="ghost"
            size="icon"
            disabled={undoStack.length === 0}
            onClick={handleUndo}
            title="Desfazer (Ctrl+Z)"
            className="h-8 w-8 rounded-xl hover:bg-violet-800/40 text-slate-300 hover:text-white disabled:opacity-30 shrink-0"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            disabled={redoStack.length === 0}
            onClick={handleRedo}
            title="Refazer (Ctrl+Shift+Z)"
            className="h-8 w-8 rounded-xl hover:bg-violet-800/40 text-slate-300 hover:text-white disabled:opacity-30 shrink-0"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </Button>

          <div className="h-4 w-px bg-violet-800/60 mx-0.5 shrink-0" />

          {/* Popover AI/IA (Etapa 3 - placeholder) */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 px-2 sm:px-2.5 rounded-xl hover:bg-violet-800/40 text-violet-300 font-bold text-xs gap-1.5 shrink-0"
              >
                <Wand2 className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                <span>AI/IA</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent
              side="top"
              sideOffset={14}
              align="center"
              collisionPadding={16}
              className="w-72 p-3.5 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="p-1 rounded-lg bg-violet-600/20 text-violet-300">✨</span>
                  <p className="text-xs font-black text-violet-200">Assistente IA</p>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Gerador automático com IA disponível na etapa 3.
                </p>
                <Button
                  size="sm"
                  onClick={() => toast.info('O gerador por IA estará ativo na próxima etapa!')}
                  className="w-full mt-2 h-7 bg-gradient-to-r from-violet-600 to-pink-500 hover:opacity-95 text-white text-[11px] font-bold rounded-lg shadow-xs"
                >
                  Gerar com IA
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          {/* 1. Popover Texto: Parágrafo, Título/Subtítulo, Citação, Lista Marcadores, Lista Numerada */}
          <Popover open={textPopoverOpen} onOpenChange={setTextPopoverOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  'h-8 px-2 sm:px-2.5 rounded-xl font-bold text-xs gap-1.5 shrink-0 transition-colors',
                  textPopoverOpen
                    ? 'bg-violet-800/60 text-white'
                    : 'hover:bg-violet-800/40 text-slate-200',
                )}
              >
                <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>Texto</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent
              side="top"
              sideOffset={14}
              align="center"
              collisionPadding={16}
              className="w-80 p-3 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2 pb-1 border-b border-violet-900/40">
                  <span className="p-1 rounded-lg bg-slate-800 text-slate-200">📝</span>
                  <div>
                    <p className="text-xs font-black text-slate-200">Inserir Bloco de Texto</p>
                    <p className="text-[10px] text-slate-400">Escolha o formato tipográfico</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-1.5 pt-1">
                  {/* Parágrafo */}
                  <button
                    type="button"
                    onClick={() => {
                      insertBlock({
                        type: 'paragraph',
                        content:
                          'Clique para editar este parágrafo com as orientações do módulo...',
                      })
                      setTextPopoverOpen(false)
                      toast.success('Parágrafo inserido!')
                    }}
                    className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                  >
                    <AlignLeft className="h-4 w-4 text-violet-400 shrink-0" />
                    <div>
                      <span className="font-bold block">Parágrafo</span>
                      <span className="text-[10px] text-slate-400">
                        Texto padrão com formatação livre
                      </span>
                    </div>
                  </button>

                  {/* Título / Subtítulo */}
                  <button
                    type="button"
                    onClick={() => {
                      insertBlock({
                        type: 'heading',
                        level: 2,
                        title: 'Título da Seção',
                        subtitle: 'Subtítulo explicativo com o objetivo prático',
                      })
                      setTextPopoverOpen(false)
                      toast.success('Título inserido!')
                    }}
                    className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                  >
                    <HeadingIcon className="h-4 w-4 text-pink-400 shrink-0" />
                    <div>
                      <span className="font-bold block">Título / Subtítulo</span>
                      <span className="text-[10px] text-slate-400">
                        Destaque de cabeçalho H1, H2 ou H3
                      </span>
                    </div>
                  </button>

                  {/* Citação em Destaque */}
                  <button
                    type="button"
                    onClick={() => {
                      insertBlock({
                        type: 'quote',
                        content: 'O conhecimento prático transforma rotinas e acelera carreiras.',
                        quoteAuthor: 'Metodologia Conectinove 360',
                      })
                      setTextPopoverOpen(false)
                      toast.success('Citação inserida!')
                    }}
                    className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                  >
                    <Quote className="h-4 w-4 text-amber-400 shrink-0" />
                    <div>
                      <span className="font-bold block">Citação em Destaque</span>
                      <span className="text-[10px] text-slate-400">
                        Blockquote estilizado com autor
                      </span>
                    </div>
                  </button>

                  {/* Lista com Marcadores */}
                  <button
                    type="button"
                    onClick={() => {
                      insertBlock({
                        type: 'list',
                        listType: 'bullet',
                        listItems: [
                          'Compreender os conceitos principais',
                          'Executar a prática orientada no software',
                          'Revisar o checklist final de entrega',
                        ],
                      })
                      setTextPopoverOpen(false)
                      toast.success('Lista com marcadores inserida!')
                    }}
                    className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                  >
                    <List className="h-4 w-4 text-emerald-400 shrink-0" />
                    <div>
                      <span className="font-bold block">Lista com Marcadores</span>
                      <span className="text-[10px] text-slate-400">
                        Itens em tópicos com bullets
                      </span>
                    </div>
                  </button>

                  {/* Lista Numerada */}
                  <button
                    type="button"
                    onClick={() => {
                      insertBlock({
                        type: 'list',
                        listType: 'ordered',
                        listItems: [
                          'Passo 1: Preparação do ambiente de trabalho',
                          'Passo 2: Execução dos comandos principais',
                          'Passo 3: Validação do resultado final',
                        ],
                      })
                      setTextPopoverOpen(false)
                      toast.success('Lista numerada inserida!')
                    }}
                    className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                  >
                    <ListOrdered className="h-4 w-4 text-sky-400 shrink-0" />
                    <div>
                      <span className="font-bold block">Lista Numerada</span>
                      <span className="text-[10px] text-slate-400">
                        Sequência passo a passo ordenada
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          {/* 2. Popover Divisores: Linha Simples, Linha Gradiente, Espaço em Branco, Divisor com Título */}
          <Popover open={dividersPopoverOpen} onOpenChange={setDividersPopoverOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  'h-8 px-2 sm:px-2.5 rounded-xl font-bold text-xs gap-1.5 shrink-0 transition-colors',
                  dividersPopoverOpen
                    ? 'bg-violet-800/60 text-white'
                    : 'hover:bg-violet-800/40 text-slate-200',
                )}
              >
                <Layers className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>Divisores</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent
              side="top"
              sideOffset={14}
              align="center"
              collisionPadding={16}
              className="w-80 p-3 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2 pb-1 border-b border-violet-900/40">
                  <span className="p-1 rounded-lg bg-slate-800 text-slate-200">➗</span>
                  <div>
                    <p className="text-xs font-black text-slate-200">Divisores e Espaçamento</p>
                    <p className="text-[10px] text-slate-400">Quebras visuais entre seções</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-1.5 pt-1">
                  {/* Linha Simples */}
                  <button
                    type="button"
                    onClick={() => {
                      insertBlock({
                        type: 'divider',
                        dividerVariant: 'simple',
                      })
                      setDividersPopoverOpen(false)
                      toast.success('Linha divisória inserida!')
                    }}
                    className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                  >
                    <div className="w-5 flex items-center justify-center">
                      <div className="w-4 border-t border-slate-400" />
                    </div>
                    <div>
                      <span className="font-bold block">Linha Simples</span>
                      <span className="text-[10px] text-slate-400">Separador clássico sutil</span>
                    </div>
                  </button>

                  {/* Linha com Gradiente Roxo -> Rosa */}
                  <button
                    type="button"
                    onClick={() => {
                      insertBlock({
                        type: 'spacer',
                        dividerVariant: 'gradient',
                      })
                      setDividersPopoverOpen(false)
                      toast.success('Linha gradiente inserida!')
                    }}
                    className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                  >
                    <div className="w-5 flex items-center justify-center">
                      <div className="h-1 w-4 rounded-full bg-gradient-to-r from-violet-500 to-pink-500" />
                    </div>
                    <div>
                      <span className="font-bold block text-pink-300">Gradiente Roxo → Rosa</span>
                      <span className="text-[10px] text-slate-400">
                        Padrão visual vibrante da Comunidade
                      </span>
                    </div>
                  </button>

                  {/* Espaço em Branco (Spacer) */}
                  <button
                    type="button"
                    onClick={() => {
                      insertBlock({
                        type: 'spacer',
                        dividerVariant: 'spacer',
                        spacerHeight: 'md',
                      })
                      setDividersPopoverOpen(false)
                      toast.success('Espaçador em branco inserido!')
                    }}
                    className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                  >
                    <div className="w-5 flex items-center justify-center">
                      <div className="h-3 w-4 rounded border border-dashed border-slate-400" />
                    </div>
                    <div>
                      <span className="font-bold block">Espaço em Branco (Spacer)</span>
                      <span className="text-[10px] text-slate-400">
                        Respiro vertical ajustável (16px a 64px)
                      </span>
                    </div>
                  </button>

                  {/* Divisor com Título Centralizado */}
                  <button
                    type="button"
                    onClick={() => {
                      insertBlock({
                        type: 'divider-title',
                        dividerTitle: 'Nova Seção Prática',
                      })
                      setDividersPopoverOpen(false)
                      toast.success('Divisor com título inserido!')
                    }}
                    className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                  >
                    <div className="w-5 flex items-center justify-center font-bold text-[10px] text-violet-400">
                      —T—
                    </div>
                    <div>
                      <span className="font-bold block">Divisor com Título</span>
                      <span className="text-[10px] text-slate-400">
                        Linha com etiqueta de seção no centro
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          {/* 3. Popover Mídias: Imagem por URL, Vídeo Embed, Áudio Embed, Galeria Simples */}
          <Popover open={mediasPopoverOpen} onOpenChange={setMediasPopoverOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  'h-8 px-2 sm:px-2.5 rounded-xl font-bold text-xs gap-1.5 shrink-0 transition-colors',
                  mediasPopoverOpen
                    ? 'bg-violet-800/60 text-white'
                    : 'hover:bg-violet-800/40 text-slate-200',
                )}
              >
                <Video className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>Mídias</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent
              side="top"
              sideOffset={14}
              align="center"
              collisionPadding={16}
              className="w-80 p-3 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2 pb-1 border-b border-violet-900/40">
                  <span className="p-1 rounded-lg bg-pink-950/60 text-pink-300">🎬</span>
                  <div>
                    <p className="text-xs font-black text-slate-200">Inserir Mídia</p>
                    <p className="text-[10px] text-slate-400">
                      Imagens, vídeos e áudios interativos
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-1.5 pt-1">
                  {/* Imagem por URL */}
                  <button
                    type="button"
                    onClick={() => {
                      insertBlock({
                        type: 'image',
                        url: 'https://img.usecurling.com/p/800/450?q=study',
                        caption: 'Infográfico ou material de apoio do módulo',
                      })
                      setMediasPopoverOpen(false)
                      toast.success('Bloco de imagem inserido!')
                    }}
                    className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                  >
                    <ImageIcon className="h-4 w-4 text-violet-400 shrink-0" />
                    <div>
                      <span className="font-bold block">Imagem por URL</span>
                      <span className="text-[10px] text-slate-400">
                        Link direto com legenda editável
                      </span>
                    </div>
                  </button>

                  {/* Vídeo Embed */}
                  <button
                    type="button"
                    onClick={() => {
                      insertBlock({
                        type: 'video',
                        url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                        caption: 'Assista à explicação antes de realizar o exercício',
                      })
                      setMediasPopoverOpen(false)
                      toast.success('Bloco de vídeo inserido!')
                    }}
                    className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                  >
                    <Video className="h-4 w-4 text-pink-400 shrink-0" />
                    <div>
                      <span className="font-bold block">Vídeo Embed (YouTube/Vimeo)</span>
                      <span className="text-[10px] text-slate-400">
                        Player responsivo automático a partir do link
                      </span>
                    </div>
                  </button>

                  {/* Áudio Embed */}
                  <button
                    type="button"
                    onClick={() => {
                      insertBlock({
                        type: 'audio',
                        url: '',
                        caption: 'Podcast ou narração complementar',
                      })
                      setMediasPopoverOpen(false)
                      toast.success('Bloco de áudio inserido!')
                    }}
                    className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                  >
                    <Music className="h-4 w-4 text-purple-400 shrink-0" />
                    <div>
                      <span className="font-bold block">Áudio / Podcast Embed</span>
                      <span className="text-[10px] text-slate-400">
                        Player nativo para arquivos MP3 ou streaming
                      </span>
                    </div>
                  </button>

                  {/* Galeria Simples */}
                  <button
                    type="button"
                    onClick={() => {
                      insertBlock({
                        type: 'gallery',
                        images: [
                          {
                            url: 'https://img.usecurling.com/p/600/400?q=workspace&sig=1',
                            caption: 'Tela 1: Configuração',
                          },
                          {
                            url: 'https://img.usecurling.com/p/600/400?q=desk&sig=2',
                            caption: 'Tela 2: Execução',
                          },
                        ],
                      })
                      setMediasPopoverOpen(false)
                      toast.success('Galeria de fotos inserida!')
                    }}
                    className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                  >
                    <div className="grid grid-cols-2 gap-0.5 w-4 h-4 text-pink-400 shrink-0">
                      <div className="bg-current rounded-xs" />
                      <div className="bg-current rounded-xs" />
                      <div className="bg-current rounded-xs" />
                      <div className="bg-current rounded-xs" />
                    </div>
                    <div>
                      <span className="font-bold block">Galeria Simples (Grid)</span>
                      <span className="text-[10px] text-slate-400">
                        Grade de 2+ imagens com legendas
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          {/* Popover Interações (Etapa 3 - placeholder) */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 px-2 sm:px-2.5 rounded-xl hover:bg-violet-800/40 text-slate-200 font-bold text-xs gap-1.5 shrink-0"
              >
                <HelpCircle className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>Interações</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent
              side="top"
              sideOffset={14}
              align="center"
              collisionPadding={16}
              className="w-72 p-3.5 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="p-1 rounded-lg bg-violet-900/50 text-violet-300">💡</span>
                  <p className="text-xs font-black text-slate-200">Interações & Exercícios</p>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Enquetes, flashcards e fixação de conteúdo serão configurados na etapa 3.
                </p>
                <Button
                  size="sm"
                  onClick={() => toast.info('Configuração de interações prevista para a Etapa 3!')}
                  className="w-full mt-2 h-7 bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-bold rounded-lg"
                >
                  Inserir Interação
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          {/* Popover Avaliações (Etapa 3 - placeholder) */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 px-2 sm:px-2.5 rounded-xl hover:bg-violet-800/40 text-slate-200 font-bold text-xs gap-1.5 shrink-0"
              >
                <CheckCircle className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>Avaliações</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent
              side="top"
              sideOffset={14}
              align="center"
              collisionPadding={16}
              className="w-72 p-3.5 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="p-1 rounded-lg bg-emerald-950/60 text-emerald-300">🎯</span>
                  <p className="text-xs font-black text-slate-200">Avaliações Modulares</p>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Quiz pontuado e questões práticas do Método Conectinove na etapa 3.
                </p>
                <Button
                  size="sm"
                  onClick={() => toast.info('Configuração de avaliações modulares na Etapa 3!')}
                  className="w-full mt-2 h-7 bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-bold rounded-lg"
                >
                  Adicionar Prova
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          <div className="h-4 w-px bg-violet-800/80 mx-1 shrink-0" />

          {/* Botão Copiar */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopyBlocks}
            className="h-8 px-2.5 sm:px-3 rounded-xl hover:bg-violet-800/40 text-pink-300 font-bold text-xs gap-1.5 shrink-0"
          >
            <Copy className="h-3.5 w-3.5 shrink-0" />
            <span>{copied ? 'Copiado!' : 'Copiar'}</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
