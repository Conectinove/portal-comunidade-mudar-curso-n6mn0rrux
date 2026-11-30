// src/components/classroom/LabAdvancedEditorV2Modal.tsx
// Editor Avançado v2.0 do Laboratório CtLabs/CtOnline
// Tabs de contexto: CtLabs, Designer UIX, Windows 11, Espaços, Word, Excel, PowerPoint, Imagem, Vídeo, Canva, Illustrator
// Toolbar de blocos e formatação rica com persistência real em materiais do laboratório

import React, { useState, useRef, useEffect } from 'react'
import {
  X,
  Sparkles,
  Download,
  Save,
  Share2,
  Settings,
  Home,
  Monitor,
  Tablet,
  Smartphone,
  Eye,
  Maximize2,
  Minimize2,
  FileText,
  FileVideo,
  FileSpreadsheet,
  Layers,
  Palette,
  Undo2,
  Redo2,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Code,
  AlignLeft,
  AlignCenter,
  AlignRight,
  List,
  ListOrdered,
  ListTodo,
  Quote,
  Minus,
  Table as TableIcon,
  Layout,
  ExternalLink,
  ImageIcon,
  Search,
  Printer,
  Copy,
  Scissors,
  ClipboardPaste,
  FileCode,
  Replace,
} from 'lucide-react'
import { LayoutTemplate } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { saveLabPracticeMaterial, LabPracticeMaterialRecord } from '@/services/labConfig'
import { SharedTemplatesDrawer } from '@/components/ctlabs/SharedTemplatesDrawer'
import pb from '@/lib/pocketbase/client'
import { getUserPermissions } from '@/lib/roles'
import { listLessonTemplates, LessonTemplateRecord } from '@/services/templatesService'
import type { LessonQuizConfig, LessonLabConfig } from '@/types/community'
import { WORD_TEMPLATES, WordTemplate } from '@/data/wordTemplates'
import {
  EditorTemplatesGalleryModal,
  EditorAiAssistantModal,
  EditorQuizModal,
  EditorLabAulasModal,
  EditorLinksModal,
  EditorMediaModal,
  EditorVideoModal,
  EditorScormModal,
  EditorTagsModal,
  EditorImportModal,
  EditorSettingsModal,
  SimpleLinkItem,
} from './LabAdvancedEditorModals'
import { LabDocumentImportModal } from './LabDocumentImportModal'

export type LabContextTab =
  | 'CtLabs'
  | 'Designer UIX'
  | 'Windows 11'
  | 'Espaços'
  | 'Word'
  | 'Excel'
  | 'PowerPoint'
  | 'Imagem'
  | 'Vídeo'
  | 'Canva'
  | 'Illustrator'

export type BlockBarItem =
  | 'Conteúdo'
  | 'Apresentação'
  | 'Importar'
  | 'IA'
  | 'Vídeo'
  | 'Quiz'
  | 'SCORM'
  | 'Links'
  | 'Mídia'
  | 'Tags'
  | 'Modelos'
  | 'Lab Aulas'
  | 'Modelos avançados'
  | 'Notas'

interface LabAdvancedEditorV2ModalProps {
  open: boolean
  onClose: () => void
  initialTitle?: string
  initialContent?: string
  onMaterialSaved?: (mat: LabPracticeMaterialRecord) => void
  onApplyToCurrentPractice?: (content: string, title?: string) => void
  onOpenTemplates?: () => void
}

export interface EditorTemplate {
  id: string
  title: string
  category: string
  description: string
  context: LabContextTab
  content: string
}

export const TEMPLATES_GALLERY: EditorTemplate[] = [
  {
    id: 'tpl-manifesto',
    title: 'Manifesto CtLabs & Movimento',
    category: 'Textos Inspirados',
    context: 'CtLabs',
    description: 'Texto institucional sobre propósito, prática e retorno como renda.',
    content:
      'Transformar paixão em negócio vivo. Menos promessa, mais prática. Valor que aparece no mundo e volta como renda. Cada linha de código e cada caractere digitado constrói autonomia profissional sustentável.',
  },
  {
    id: 'tpl-windows11',
    title: 'Guia de Produtividade Windows 11',
    category: 'Sistemas Operacionais',
    context: 'Windows 11',
    description: 'Atalhos fundamentais do Windows 11 para aceleração de digitação.',
    content:
      'Windows 11 traz atalhos essenciais: Win + Snap Layouts para multitarefa, Win + V para histórico da área de transferência e Win + H para ditado por voz inteligente.',
  },
  {
    id: 'tpl-uix',
    title: 'Heurísticas de Design UI/UX',
    category: 'Designer UIX',
    context: 'Designer UIX',
    description: 'Microcopy e princípios de usabilidade para produtos digitais.',
    content:
      'Consistência e padrões: os usuários não devem ter que adivinhar que palavras, situações ou ações diferentes significam a mesma coisa. O design visual claro reduz a carga cognitiva.',
  },
  {
    id: 'tpl-excel',
    title: 'Fórmulas Financeiras e Operacionais Excel',
    category: 'Produtividade Office',
    context: 'Excel',
    description: 'Exercício prático de digitação de fórmulas e tabelas contábeis.',
    content:
      '=SEERRO(PROCV(A2; TabVendas; 4; FALSO); 0) * (1 - DESCONTO). Relatório fiscal emitido com auditoria NR-17 e conformidade ABNT2 no total de R$ 14.850,00.',
  },
  {
    id: 'tpl-word',
    title: 'Redação Oficial e Contratos ABNT',
    category: 'Normas & Contratos',
    context: 'Word',
    description: 'Texto formal para exercício de pontuação, aspas e traves.',
    content:
      'Cláusula Primeira: O presente termo estabelece as diretrizes pedagógicas e técnicas para a realização das atividades práticas no âmbito da capacitação profissional Conectinove.',
  },
  {
    id: 'tpl-canva',
    title: 'Composição Visual & Identidade de Marca',
    category: 'Criação & Mídia',
    context: 'Canva',
    description: 'Roteiro de criação de peças e tipografia para redes sociais.',
    content:
      'Hierarquia visual forte: contraste entre títulos em caixa-alta e corpo de texto legível. Utilize paletas harmônicas com foco na retenção e conversão do público-alvo.',
  },
  {
    id: 'tpl-powerpoint',
    title: 'Estrutura de Pitch & Apresentação Comercial',
    category: 'Apresentação & Pitch',
    context: 'PowerPoint',
    description: 'Roteiro de slides de impacto para propostas comerciais.',
    content:
      'Slide 1: O Problema Real do Cliente. Slide 2: Nossa Solução Validada. Slide 3: Tração & Indicadores. Slide 4: Proposta de Parceria & Próximos Passos.',
  },
  {
    id: 'tpl-illustrator',
    title: 'Vetores & Ilustração Técnica para UI',
    category: 'Design Vetorial',
    context: 'Illustrator',
    description: 'Atalhos e nomenclatura de camadas para design profissional.',
    content:
      'Pen Tool (P), Direct Selection (A) e Shape Builder (Shift+M). Organize camadas por Base, Vetores, Textos e Grid de 8 pontos com exportação SVG otimizada.',
  },
]

// Configurações visuais por contexto/tema
interface ContextThemeConfig {
  fontFamily: string
  bgCardClass: string
  textClass: string
  badgeClass: string
  defaultBlockType: string
  placeholder: string
}

const CONTEXT_THEMES: Record<LabContextTab, ContextThemeConfig> = {
  CtLabs: {
    fontFamily: 'sans',
    bgCardClass: 'bg-white dark:bg-neutral-900',
    textClass: 'text-neutral-900 dark:text-neutral-100 font-sans',
    badgeClass: 'bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300',
    defaultBlockType: 'p',
    placeholder: 'Comece a escrever ou insira blocos do CtLabs...',
  },
  'Designer UIX': {
    fontFamily: 'sans',
    bgCardClass:
      'bg-white dark:bg-neutral-900 border-l-4 border-l-pink-500 shadow-lg shadow-pink-500/5',
    textClass: 'text-neutral-900 dark:text-neutral-100 font-sans tracking-wide',
    badgeClass:
      'bg-gradient-to-r from-pink-500 to-rose-500 text-white dark:from-pink-600 dark:to-rose-600 font-extrabold',
    defaultBlockType: 'h2',
    placeholder:
      'Escreva microcopies, heurísticas, especificações de layout, tokens e diretrizes de UI/UX...',
  },
  'Windows 11': {
    fontFamily: 'mono',
    bgCardClass: 'bg-slate-50 dark:bg-slate-950 border-l-4 border-l-sky-500',
    textClass: 'text-slate-900 dark:text-slate-100 font-mono',
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
    defaultBlockType: 'p',
    placeholder: 'Atalhos de teclado, comandos PowerShell e rotinas do Windows 11...',
  },
  Espaços: {
    fontFamily: 'sans',
    bgCardClass: 'bg-amber-50/30 dark:bg-amber-950/20 border-l-4 border-l-amber-500',
    textClass: 'text-neutral-900 dark:text-neutral-100 font-sans leading-loose',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    defaultBlockType: 'p',
    placeholder: 'Espaço de rascunho livre, notas de aula e brainstorm...',
  },
  Word: {
    fontFamily: 'serif',
    bgCardClass: 'bg-white dark:bg-neutral-900 shadow-md border-t-4 border-t-blue-600',
    textClass: 'text-neutral-900 dark:text-neutral-100 font-serif leading-relaxed',
    badgeClass: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
    defaultBlockType: 'p',
    placeholder: 'Redação oficial, contratos ABNT e ofícios formais...',
  },
  Excel: {
    fontFamily: 'mono',
    bgCardClass: 'bg-emerald-50/30 dark:bg-emerald-950/20 border-l-4 border-l-emerald-600',
    textClass: 'text-neutral-900 dark:text-neutral-100 font-mono text-sm',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    defaultBlockType: 'p',
    placeholder: 'Fórmulas, matrizes, valores monetários e tabelas dinâmicas...',
  },
  PowerPoint: {
    fontFamily: 'sans',
    bgCardClass: 'bg-orange-50/30 dark:bg-orange-950/20 border-l-4 border-l-orange-500',
    textClass: 'text-neutral-900 dark:text-neutral-100 font-sans font-medium',
    badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300',
    defaultBlockType: 'h1',
    placeholder: 'Roteiros de slides, pontos de impacto e apresentações...',
  },
  Imagem: {
    fontFamily: 'sans',
    bgCardClass: 'bg-rose-50/30 dark:bg-rose-950/20 border-l-4 border-l-rose-500',
    textClass: 'text-neutral-900 dark:text-neutral-100 font-sans',
    badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
    defaultBlockType: 'p',
    placeholder: 'Legendas visuais, prompts de geração de imagem e diretrizes...',
  },
  Vídeo: {
    fontFamily: 'sans',
    bgCardClass: 'bg-red-50/30 dark:bg-red-950/20 border-l-4 border-l-red-600',
    textClass: 'text-neutral-900 dark:text-neutral-100 font-sans',
    badgeClass: 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300',
    defaultBlockType: 'p',
    placeholder: 'Roteiros de videoaulas, minutagem e falas de narração...',
  },
  Canva: {
    fontFamily: 'sans',
    bgCardClass: 'bg-cyan-50/30 dark:bg-cyan-950/20 border-l-4 border-l-cyan-500',
    textClass: 'text-neutral-900 dark:text-neutral-100 font-sans',
    badgeClass: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300',
    defaultBlockType: 'p',
    placeholder: 'Composição visual, paleta de cores e copies para redes sociais...',
  },
  Illustrator: {
    fontFamily: 'mono',
    bgCardClass: 'bg-amber-50/30 dark:bg-amber-950/20 border-l-4 border-l-amber-600',
    textClass: 'text-neutral-900 dark:text-neutral-100 font-mono',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    defaultBlockType: 'p',
    placeholder: 'Nomenclatura de camadas vetoriais, atalhos de ferramenta...',
  },
}

export function LabAdvancedEditorV2Modal({
  open,
  onClose,
  initialTitle = 'Novo Projeto CtLabs',
  initialContent = '',
  onMaterialSaved,
  onApplyToCurrentPractice,
  onOpenTemplates,
}: LabAdvancedEditorV2ModalProps) {
  // Contexto selecionado
  const [activeContext, setActiveContext] = useState<LabContextTab>('CtLabs')
  const [activeBlock, setActiveBlock] = useState<BlockBarItem>('Conteúdo')
  const [projectName, setProjectName] = useState(initialTitle)
  const [content, setContent] = useState(initialContent)
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop')
  const [showPreviewModal, setShowPreviewModal] = useState(false)
  const [isPreviewFullscreen, setIsPreviewFullscreen] = useState(false)
  const previewContainerRef = useRef<HTMLDivElement | null>(null)

  // Configurações do editor
  const [fontFamily, setFontFamily] = useState('sans')
  const [fontSize, setFontSize] = useState('16')
  const [minWpm, setMinWpm] = useState(25)
  const [minAccuracy, setMinAccuracy] = useState(90)
  const [isSaving, setIsSaving] = useState(false)

  // Histórico de desfazer/refazer em ref para não perder referências em atalhos
  const [history, setHistory] = useState<string[]>([initialContent])
  const [historyIndex, setHistoryIndex] = useState(0)
  const historyRef = useRef<string[]>([initialContent])
  const historyIndexRef = useRef<number>(0)

  // Painel Localizar & Substituir
  const [showFindReplace, setShowFindReplace] = useState(false)
  const [findQuery, setFindQuery] = useState('')
  const [replaceQuery, setReplaceQuery] = useState('')
  const [findMatchCase, setFindMatchCase] = useState(false)

  // Estado dos dados complementares do material
  const [quizConfig, setQuizConfig] = useState<LessonQuizConfig | undefined>(undefined)
  const [labConfig, setLabConfig] = useState<LessonLabConfig | undefined>(undefined)
  const [linksList, setLinksList] = useState<SimpleLinkItem[]>([])
  const [tagsList, setTagsList] = useState<string[]>([
    'CtLabs',
    'DigitaçãoProfissional',
    'ABNT2',
    'Velocidade',
  ])

  // Modelos avançados compartilhados (drawer, escopo lab-aulas)
  const [showSharedTemplates, setShowSharedTemplates] = useState(false)

  // Gate de duplicação de modelos: mesmo critério canônico canCreateContent
  // (Admin Master, professor e aluno autorizado — ver src/lib/roles.ts).
  const [authModel, setAuthModel] = useState(() => pb.authStore.model)
  useEffect(() => pb.authStore.onChange(() => setAuthModel(pb.authStore.model)), [])
  const canDuplicateTemplates = getUserPermissions(authModel as never).canCreateContent

  // Modais auxiliares
  const [showTemplatesGallery, setShowTemplatesGallery] = useState(false)
  const [showAiAssistant, setShowAiAssistant] = useState(false)
  const [showQuizModal, setShowQuizModal] = useState(false)
  const [showLabAulasModal, setShowLabAulasModal] = useState(false)
  const [showLinksModal, setShowLinksModal] = useState(false)
  const [showMediaModal, setShowMediaModal] = useState(false)
  const [showVideoModal, setShowVideoModal] = useState(false)
  const [showScormModal, setShowScormModal] = useState(false)
  const [showTagsModal, setShowTagsModal] = useState(false)
  const [showImportModal, setShowImportModal] = useState(false)
  const [showSettingsModal, setShowSettingsModal] = useState(false)

  // Lista de templates reais vindos do backend
  const [backendTemplates, setBackendTemplates] = useState<LessonTemplateRecord[]>([])

  const editorRef = useRef<HTMLTextAreaElement | null>(null)

  // Carregar templates do backend ao abrir
  useEffect(() => {
    if (open) {
      listLessonTemplates()
        .then((items) => setBackendTemplates(items))
        .catch((err) => console.warn('Erro ao carregar templates do backend:', err))
    }
  }, [open])

  // Aplicar modelo com confirmação de substituição se o documento não estiver vazio
  const handleSelectTemplate = (tpl: {
    title: string
    content: string
    context?: LabContextTab
    category?: string
  }) => {
    const isNotEmpty = content.trim().length > 0
    if (isNotEmpty) {
      const confirmed = window.confirm(
        'Substituir o conteúdo atual do documento pelo modelo selecionado? Alterações não salvas serão substituídas.',
      )
      if (!confirmed) return
    }

    setProjectName(tpl.title)
    updateContentWithHistory(tpl.content)
    if (tpl.context) {
      handleSelectContext(tpl.context)
    }
    toast.success(`Modelo "${tpl.title}" aplicado no editor!`)
  }

  useEffect(() => {
    if (initialTitle) setProjectName(initialTitle)
    if (initialContent) {
      setContent(initialContent)
      setHistory([initialContent])
      setHistoryIndex(0)
      historyRef.current = [initialContent]
      historyIndexRef.current = 0
    }
  }, [initialTitle, initialContent, open])

  // Gerenciamento de tela cheia no modal de preview
  useEffect(() => {
    const handleFsChange = () => {
      setIsPreviewFullscreen(!!document.fullscreenElement)
    }
    document.addEventListener('fullscreenchange', handleFsChange)
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange)
    }
  }, [])

  const togglePreviewFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        if (previewContainerRef.current?.requestFullscreen) {
          await previewContainerRef.current.requestFullscreen()
        } else if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen()
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen()
        }
      }
    } catch (err) {
      console.warn('Erro ao alternar tela cheia no preview:', err)
    }
  }

  // Atualiza histórico ao alterar conteúdo com sincronização de ref
  const updateContentWithHistory = (newVal: string) => {
    setContent(newVal)
    const currentIdx = historyIndexRef.current
    const newHist = historyRef.current.slice(0, currentIdx + 1)
    newHist.push(newVal)
    if (newHist.length > 50) newHist.shift()
    const nextIdx = newHist.length - 1
    historyRef.current = newHist
    historyIndexRef.current = nextIdx
    setHistory(newHist)
    setHistoryIndex(nextIdx)
  }

  const handleUndo = () => {
    const currentIdx = historyIndexRef.current
    if (currentIdx > 0) {
      const nextIdx = currentIdx - 1
      historyIndexRef.current = nextIdx
      setHistoryIndex(nextIdx)
      const prevVal = historyRef.current[nextIdx]
      setContent(prevVal)
      toast.info('Ação desfeita (Ctrl+Z).')
    } else {
      toast.info('Nada para desfazer.')
    }
  }

  const handleRedo = () => {
    const currentIdx = historyIndexRef.current
    if (currentIdx < historyRef.current.length - 1) {
      const nextIdx = currentIdx + 1
      historyIndexRef.current = nextIdx
      setHistoryIndex(nextIdx)
      const nextVal = historyRef.current[nextIdx]
      setContent(nextVal)
      toast.info('Ação refeita (Ctrl+Y).')
    } else {
      toast.info('Nada para refazer.')
    }
  }

  // Atalhos de teclado (Ctrl+Z / Ctrl+Y / Ctrl+F / Ctrl+P) dentro do modal
  useEffect(() => {
    if (!open) return

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignora se estiver fora do modal
      const isCtrlOrMeta = e.ctrlKey || e.metaKey

      if (isCtrlOrMeta && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        handleUndo()
        return
      }

      if (
        (isCtrlOrMeta && e.key.toLowerCase() === 'y') ||
        (isCtrlOrMeta && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault()
        handleRedo()
        return
      }

      if (isCtrlOrMeta && e.key.toLowerCase() === 'f') {
        e.preventDefault()
        setShowFindReplace(true)
        return
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open])

  // Ações da Área de Transferência: Copiar, Colar, Recortar
  const handleCopy = async () => {
    const el = editorRef.current
    let textToCopy = ''
    if (el && el.selectionStart !== el.selectionEnd) {
      textToCopy = content.substring(el.selectionStart, el.selectionEnd)
    } else {
      textToCopy = content
    }

    if (!textToCopy) {
      toast.info('Nenhum texto para copiar.')
      return
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy)
        toast.success(
          el && el.selectionStart !== el.selectionEnd
            ? 'Trecho selecionado copiado!'
            : 'Documento completo copiado!',
        )
      } else {
        // Fallback document.execCommand
        const textarea = document.createElement('textarea')
        textarea.value = textToCopy
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand('copy')
        document.body.removeChild(textarea)
        toast.success('Texto copiado com sucesso!')
      }
    } catch {
      toast.error('Não foi possível acessar a área de transferência.')
    }
  }

  const handleCut = async () => {
    const el = editorRef.current
    if (!el || el.selectionStart === el.selectionEnd) {
      toast.info('Selecione um trecho de texto para recortar.')
      return
    }

    const start = el.selectionStart
    const end = el.selectionEnd
    const selectedText = content.substring(start, end)

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(selectedText)
      } else {
        const textarea = document.createElement('textarea')
        textarea.value = selectedText
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand('copy')
        document.body.removeChild(textarea)
      }

      const nextContent = content.substring(0, start) + content.substring(end)
      updateContentWithHistory(nextContent)
      setTimeout(() => {
        el.focus()
        el.setSelectionRange(start, start)
      }, 50)
      toast.success('Trecho recortado para a área de transferência!')
    } catch {
      toast.error('Não foi possível recortar.')
    }
  }

  const handlePaste = async () => {
    try {
      let pasteText = ''
      if (navigator.clipboard?.readText) {
        pasteText = await navigator.clipboard.readText()
      } else {
        toast.info('Use Ctrl+V diretamente no editor para colar da área de transferência.')
        return
      }

      if (!pasteText) {
        toast.info('A área de transferência está vazia.')
        return
      }

      insertText(pasteText)
      toast.success('Texto colado no editor!')
    } catch {
      toast.info('Permissão para colar não concedida. Use Ctrl+V no campo de texto.')
    }
  }

  // Localizar & Substituir: substituir primeira ocorrência ou todas
  const handleReplaceAll = () => {
    if (!findQuery) {
      toast.error('Digite o texto a ser localizado.')
      return
    }

    let regex: RegExp
    try {
      const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      regex = new RegExp(escaped, findMatchCase ? 'g' : 'gi')
    } catch {
      toast.error('Expressão de busca inválida.')
      return
    }

    const matches = content.match(regex)
    const count = matches ? matches.length : 0

    if (count === 0) {
      toast.info('Nenhuma ocorrência encontrada para substituição.')
      return
    }

    const newContent = content.replace(regex, replaceQuery)
    updateContentWithHistory(newContent)
    toast.success(`${count} ocorrência(s) substituída(s) com sucesso!`)
  }

  const handleReplaceNext = () => {
    if (!findQuery) {
      toast.error('Digite o texto a ser localizado.')
      return
    }

    let regex: RegExp
    try {
      const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      regex = new RegExp(escaped, findMatchCase ? '' : 'i')
    } catch {
      toast.error('Expressão de busca inválida.')
      return
    }

    const match = regex.exec(content)
    if (!match) {
      toast.info('Nenhuma ocorrência encontrada.')
      return
    }

    const matchStart = match.index
    const matchEnd = matchStart + match[0].length
    const newContent = content.substring(0, matchStart) + replaceQuery + content.substring(matchEnd)
    updateContentWithHistory(newContent)

    setTimeout(() => {
      if (editorRef.current) {
        editorRef.current.focus()
        const newCursorPos = matchStart + replaceQuery.length
        editorRef.current.setSelectionRange(newCursorPos, newCursorPos)
      }
    }, 50)
    toast.success('Ocorrência substituída!')
  }

  // Imprimir documento com CSS @media print
  const handlePrint = () => {
    if (!content.trim()) {
      toast.error('O documento está vazio. Não há conteúdo para imprimir.')
      return
    }

    // Cria janela ou iframe dedicado para impressão estilizada e limpa do documento
    const printWindow = window.open('', '_blank', 'width=800,height=900')
    if (!printWindow) {
      // Fallback: window.print() na própria página
      window.print()
      return
    }

    const docHtml = `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8">
        <title>${projectName || 'Documento CtLabs'}</title>
        <style>
          @page {
            size: A4;
            margin: 25mm 20mm 25mm 20mm;
          }
          body {
            font-family: ${fontFamily === 'serif' ? 'Georgia, "Times New Roman", serif' : fontFamily === 'mono' ? 'Consolas, monospace' : 'Inter, system-ui, sans-serif'};
            font-size: 12pt;
            line-height: 1.6;
            color: #111827;
            padding: 20px;
            max-width: 800px;
            margin: 0 auto;
            white-space: pre-wrap;
            word-wrap: break-word;
          }
          h1.doc-title {
            font-size: 18pt;
            font-weight: 800;
            margin-bottom: 8px;
            color: #0f172a;
            border-bottom: 2px solid #e2e8f0;
            padding-bottom: 8px;
          }
          .doc-meta {
            font-size: 9pt;
            color: #64748b;
            margin-bottom: 24px;
          }
          @media print {
            body { padding: 0; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <h1 class="doc-title">${projectName || 'Documento CtLabs'}</h1>
        <div class="doc-meta">Contexto: ${activeContext} • Emitido em: ${new Date().toLocaleDateString('pt-BR')} • Portal Comunidade MudarCurso</div>
        <div>${content.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>
        <script>
          window.onload = () => {
            window.print();
            setTimeout(() => { window.close(); }, 500);
          };
        </script>
      </body>
      </html>
    `

    printWindow.document.open()
    printWindow.document.write(docHtml)
    printWindow.document.close()
    toast.success('Diálogo de impressão aberto!')
  }

  // Exportar HTML (Blob + download .html)
  const handleExportHtml = () => {
    if (!content.trim()) {
      toast.error('O editor está vazio. Digite um conteúdo antes de exportar HTML.')
      return
    }

    const safeTitle = projectName.trim() || 'Documento CtLabs'
    const paragraphs = content
      .split('\n\n')
      .map((p) => {
        const trimmed = p.trim()
        if (trimmed.startsWith('# ')) {
          return `<h1>${trimmed.replace(/^#\s+/, '')}</h1>`
        }
        if (trimmed.startsWith('## ')) {
          return `<h2>${trimmed.replace(/^##\s+/, '')}</h2>`
        }
        if (trimmed.startsWith('### ')) {
          return `<h3>${trimmed.replace(/^###\s+/, '')}</h3>`
        }
        if (trimmed.startsWith('> ')) {
          return `<blockquote>${trimmed.replace(/^>\s+/, '')}</blockquote>`
        }
        return `<p>${trimmed.replace(/\n/g, '<br/>')}</p>`
      })
      .join('\n')

    const htmlContent = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle}</title>
  <style>
    body {
      font-family: ${fontFamily === 'serif' ? 'Georgia, "Times New Roman", serif' : fontFamily === 'mono' ? 'Consolas, monospace' : 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'};
      max-width: 860px;
      margin: 40px auto;
      padding: 0 24px;
      line-height: 1.7;
      color: #1f2937;
      background: #ffffff;
    }
    header {
      border-bottom: 2px solid #e5e7eb;
      padding-bottom: 16px;
      margin-bottom: 32px;
    }
    h1.header-title {
      font-size: 28px;
      color: #111827;
      margin: 0 0 8px 0;
    }
    .meta {
      font-size: 13px;
      color: #6b7280;
    }
    blockquote {
      border-left: 4px solid #8b5cf6;
      padding-left: 16px;
      margin: 16px 0;
      color: #4b5563;
      font-style: italic;
    }
    p { margin: 16px 0; }
    h1 { font-size: 24px; margin-top: 28px; }
    h2 { font-size: 20px; margin-top: 24px; }
    h3 { font-size: 18px; margin-top: 20px; }
    @media print {
      body { margin: 0; padding: 0; }
    }
  </style>
</head>
<body>
  <header>
    <h1 class="header-title">${safeTitle}</h1>
    <div class="meta">
      <strong>Portal Comunidade MudarCurso</strong> • Laboratório CtLabs (${activeContext}) • Data: ${new Date().toLocaleDateString('pt-BR')}
    </div>
  </header>
  <main>
${paragraphs}
  </main>
</body>
</html>`

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${safeTitle.toLowerCase().replace(/\s+/g, '_')}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    toast.success('Arquivo HTML (.html) exportado com sucesso! 🌐')
  }

  // Inserir trecho ou marcação no editor respeitando a seleção atual
  const insertText = (before: string, after = '') => {
    const el = editorRef.current
    if (!el) {
      updateContentWithHistory(content + before + after)
      return
    }
    const start = el.selectionStart
    const end = el.selectionEnd
    const selected = content.substring(start, end)
    const replacement = `${before}${selected || ''}${after}`
    const newContent = content.substring(0, start) + replacement + content.substring(end)
    updateContentWithHistory(newContent)
    setTimeout(() => {
      el.focus()
      const newCursorPos = start + before.length + (selected ? selected.length : 0)
      el.setSelectionRange(newCursorPos, newCursorPos)
    }, 50)
  }

  // Trocar contexto/tema atual e aplicar efeitos visuais reais
  const handleSelectContext = (ctx: LabContextTab) => {
    setActiveContext(ctx)
    const theme = CONTEXT_THEMES[ctx]
    if (theme) {
      setFontFamily(theme.fontFamily)
    }
    toast.info(`Contexto alterado para ${ctx}`, {
      description: `Tipografia e layout ajustados para o estilo de ${ctx}.`,
    })
  }

  // Manipular clique nos blocos da BlockBar
  const handleBlockClick = (block: BlockBarItem) => {
    setActiveBlock(block)
    switch (block) {
      case 'Conteúdo':
        insertText('\n### Título do Conteúdo\nDigite seu parágrafo estruturado aqui.\n')
        toast.info('Bloco de Conteúdo inserido.')
        break
      case 'Apresentação':
        insertText('\n> 💡 **Apresentação:** Seja bem-vindo ao laboratório prático CtLabs.\n')
        toast.info('Bloco de Apresentação inserido.')
        break
      case 'Importar':
        setShowImportModal(true)
        break
      case 'IA':
        setShowAiAssistant(true)
        break
      case 'Vídeo':
        setShowVideoModal(true)
        break
      case 'Quiz':
        setShowQuizModal(true)
        break
      case 'SCORM':
        setShowScormModal(true)
        break
      case 'Links':
        setShowLinksModal(true)
        break
      case 'Mídia':
        setShowMediaModal(true)
        break
      case 'Tags':
        setShowTagsModal(true)
        break
      case 'Modelos':
        setShowTemplatesGallery(true)
        onOpenTemplates?.()
        break
      case 'Lab Aulas':
        setShowLabAulasModal(true)
        break
      case 'Modelos avançados':
        setShowSharedTemplates(true)
        break
      case 'Notas':
        insertText('\n📝 *Notas do Instrutor:* Avaliar fluência e taxa de erros nesta lição.\n')
        toast.info('Bloco de Notas do Instrutor inserido.')
        break
      default:
        break
    }
  }

  // Salvar como material de prática de verdade
  const handleSaveAsMaterial = async () => {
    if (!content.trim()) {
      toast.error('O editor está vazio. Digite um conteúdo antes de salvar.')
      return
    }

    setIsSaving(true)
    try {
      const saved = await saveLabPracticeMaterial({
        lab_slug: 'digitacao',
        title: projectName.trim() || 'Exercício CtLabs',
        category: activeContext === 'CtLabs' ? 'Material do Curso' : `CtLabs — ${activeContext}`,
        program_name:
          activeContext === 'CtLabs'
            ? 'Textos Inspirados'
            : activeContext === 'Word' || activeContext === 'Excel'
              ? 'Normas & Contratos'
              : 'Linha Guia',
        level: 'iniciante',
        content: content.trim(),
        min_wpm: minWpm,
        min_accuracy: minAccuracy,
        active: true,
      })

      toast.success('Salvo como material de prática com sucesso! 🚀', {
        description: `Disponível no laboratório de digitação como "${saved.title}".`,
      })

      onMaterialSaved?.(saved)
    } catch (err) {
      console.error('Falha ao salvar material de prática:', err)
      toast.error('Erro ao salvar material no banco de dados.')
    } finally {
      setIsSaving(false)
    }
  }

  // Exportar texto como arquivo TXT ou JSON completo
  const handleExportText = () => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${projectName.toLowerCase().replace(/\s+/g, '_')}_ctlabs.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    toast.success('Arquivo de texto (.txt) exportado com sucesso!')
  }

  const handleExportFullJson = () => {
    const payload = {
      version: '2.0',
      title: projectName,
      context: activeContext,
      content,
      min_wpm: minWpm,
      min_accuracy: minAccuracy,
      tags: tagsList,
      links: linksList,
      quiz_config: quizConfig,
      lab_config: labConfig,
      exported_at: new Date().toISOString(),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${projectName.toLowerCase().replace(/\s+/g, '_')}_ctlabs.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    toast.success('Projeto completo exportado em JSON!')
  }

  // Compartilhar via link / copiar
  const handleShare = async () => {
    const shareUrl = window.location.href
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl)
        toast.success('Link do laboratório copiado para a área de transferência! 🔗', {
          description: shareUrl,
        })
      } else {
        toast.info('Link do laboratório: ' + shareUrl)
      }
    } catch {
      toast.info('Link do laboratório: ' + shareUrl)
    }
  }

  const contextTabs: LabContextTab[] = [
    'CtLabs',
    'Designer UIX',
    'Windows 11',
    'Espaços',
    'Word',
    'Excel',
    'PowerPoint',
    'Imagem',
    'Vídeo',
    'Canva',
    'Illustrator',
  ]

  const blockBarItems: BlockBarItem[] = [
    'Conteúdo',
    'Apresentação',
    'Importar',
    'IA',
    'Vídeo',
    'Quiz',
    'SCORM',
    'Links',
    'Mídia',
    'Tags',
    'Modelos',
    'Lab Aulas',
    'Modelos avançados',
    'Notas',
  ]

  const currentTheme = CONTEXT_THEMES[activeContext] || CONTEXT_THEMES.CtLabs

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
        <DialogContent
          className="dialog-fullscreen-mobile max-w-6xl w-[96vw] max-h-[94vh] h-[92vh] p-0 flex flex-col bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl shadow-2xl overflow-hidden"
          aria-describedby={undefined}
        >
          {/* Header Superior — Responsivo com Drawer/Menu em Mobile e Botões em Desktop */}
          <DialogHeader className="border-b border-neutral-200 dark:border-neutral-800 px-3 sm:px-5 py-2.5 sm:py-3 flex-row items-center justify-between space-y-0 shrink-0 bg-neutral-50/70 dark:bg-neutral-900/80">
            <div className="flex items-center gap-2 sm:gap-3">
              <DialogTitle className="text-xs sm:text-sm font-black text-neutral-900 dark:text-white flex items-center gap-1.5 sm:gap-2">
                <Sparkles className="w-4 h-4 text-violet-600 shrink-0" />
                <span className="truncate">Editor Avançado</span>
                <span className="text-[11px] font-mono font-normal text-neutral-400">v2.0</span>
              </DialogTitle>
              {activeContext === 'Designer UIX' && (
                <Badge className="hidden sm:inline-flex bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300 text-[10px] font-extrabold">
                  UIX Pro
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowTemplatesGallery(true)
                  onOpenTemplates?.()
                }}
                className="rounded-xl h-8 text-xs font-bold gap-1.5 border-neutral-200 dark:border-neutral-700 hover:bg-violet-50 hover:text-violet-700"
              >
                <Layout className="w-3.5 h-3.5 text-neutral-500" />
                <span>Modelos</span>
              </Button>

              {onApplyToCurrentPractice && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    if (!content.trim()) {
                      toast.error('O editor está vazio. Digite um conteúdo antes de aplicar.')
                      return
                    }
                    onApplyToCurrentPractice(content, projectName)
                    toast.success('Texto aplicado ao exercício atual do laboratório! 🚀')
                    onClose()
                  }}
                  className="rounded-xl h-8 text-xs font-bold gap-1.5 bg-violet-600 hover:bg-violet-700 text-white shadow-xs"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Aplicar no Lab</span>
                </Button>
              )}

              <Button
                type="button"
                size="sm"
                disabled={isSaving}
                onClick={handleSaveAsMaterial}
                className="rounded-xl h-8 text-xs font-bold gap-1.5 border border-violet-200 dark:border-violet-700 bg-violet-50 text-violet-700 hover:bg-violet-100 dark:bg-violet-950/40 dark:text-violet-300 shadow-xs"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSaving ? 'Salvando...' : 'Salvar como material'}</span>
              </Button>

              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                title="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </DialogHeader>

          {/* Subheader com Ações Rápidas (Portal, Compartilhar, Exportar, Importar, Engrenagem, Home) */}
          <div className="px-3 sm:px-5 py-2 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-xs text-neutral-500 shrink-0 bg-white dark:bg-neutral-900 overflow-x-auto scrollbar-none">
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-semibold text-neutral-800 dark:text-neutral-200 hidden sm:inline">
                Contexto de Autoria:
              </span>
              <Badge
                className={`${currentTheme.badgeClass} text-[10px] font-bold shadow-xs whitespace-nowrap`}
              >
                {activeContext}
              </Badge>
              {quizConfig?.enabled && (
                <Badge
                  variant="outline"
                  className="text-[10px] text-amber-600 border-amber-300 whitespace-nowrap"
                >
                  ❓ Quiz ({quizConfig.questions?.length || 0})
                </Badge>
              )}
              {labConfig?.enabled && (
                <Badge
                  variant="outline"
                  className="text-[10px] text-emerald-600 border-emerald-300 whitespace-nowrap"
                >
                  ⚡ Lab ({labConfig.tasks?.length || 0})
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0 ml-2">
              <button
                type="button"
                onClick={() => window.open('/sala-de-aula', '_blank')}
                className="hidden md:flex items-center gap-1 hover:text-violet-600 transition"
                title="Abrir Sala de Aula do Portal"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Portal</span>
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="hidden sm:flex items-center gap-1 hover:text-violet-600 transition"
                title="Compartilhar Link do Laboratório"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Compartilhar</span>
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="flex items-center gap-1 hover:text-violet-600 transition"
                title="Imprimir documento (window.print)"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Imprimir</span>
              </button>
              <button
                type="button"
                onClick={handleExportHtml}
                className="hidden md:flex items-center gap-1 hover:text-violet-600 transition"
                title="Exportar como HTML (.html)"
              >
                <FileCode className="w-3.5 h-3.5" />
                <span>Exportar HTML</span>
              </button>
              <button
                type="button"
                onClick={handleExportText}
                className="flex items-center gap-1 hover:text-violet-600 transition"
                title="Exportar como texto .txt"
              >
                <Download className="w-3.5 h-3.5" />
                <span>TXT</span>
              </button>
              <button
                type="button"
                onClick={() => setShowImportModal(true)}
                className="flex items-center gap-1 hover:text-violet-600 transition"
                title="Importar arquivo .txt, .md ou .json"
              >
                <FileText className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Importar</span>
              </button>
              <button
                type="button"
                onClick={() => setShowSettingsModal(true)}
                className="hover:text-violet-600 transition p-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                title="Configurações do Exercício"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="hover:text-violet-600 transition p-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                title="Início"
              >
                <Home className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Barra de Tabs de Contexto (CtLabs, Designer UIX, Windows 11, Espaços, Word, Excel, etc.) */}
          <div className="px-5 py-2 border-b border-neutral-200 dark:border-neutral-800 overflow-x-auto scrollbar-none flex items-center gap-1 bg-neutral-50/50 dark:bg-neutral-900/50 shrink-0">
            {contextTabs.map((ctx) => {
              const isActive = activeContext === ctx
              return (
                <button
                  key={ctx}
                  type="button"
                  onClick={() => handleSelectContext(ctx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
                    isActive
                      ? 'bg-violet-600 text-white shadow-sm shadow-violet-600/30'
                      : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  }`}
                >
                  {ctx === 'CtLabs' && <Sparkles className="w-3.5 h-3.5" />}
                  {ctx === 'Designer UIX' && <Palette className="w-3.5 h-3.5" />}
                  {ctx === 'Windows 11' && <Monitor className="w-3.5 h-3.5" />}
                  {ctx === 'Word' && <FileText className="w-3.5 h-3.5 text-blue-500" />}
                  {ctx === 'Excel' && <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />}
                  {ctx === 'PowerPoint' && <Layers className="w-3.5 h-3.5 text-amber-500" />}
                  {ctx === 'Imagem' && <ImageIcon className="w-3.5 h-3.5 text-pink-500" />}
                  {ctx === 'Vídeo' && <FileVideo className="w-3.5 h-3.5 text-red-500" />}
                  <span>{ctx}</span>
                </button>
              )
            })}
          </div>

          {/* Subheader do Projeto com Badge Roxa e Botões de Ação */}
          <div className="px-3 sm:px-5 py-2 sm:py-2.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between shrink-0 bg-white dark:bg-neutral-900 gap-2">
            <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-violet-600" />
                <span className="font-black text-sm sm:text-base text-neutral-900 dark:text-white hidden xs:inline">
                  CtLabs
                </span>
              </div>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="px-2.5 py-1 text-xs font-bold bg-violet-100 text-violet-900 dark:bg-violet-900/40 dark:text-violet-200 rounded-full border border-violet-200 dark:border-violet-700 focus:outline-none focus:ring-1 focus:ring-violet-500 max-w-[140px] sm:max-w-xs truncate"
                placeholder="Nome do Projeto"
              />
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <Button
                type="button"
                variant={showFindReplace ? 'default' : 'outline'}
                size="sm"
                onClick={() => setShowFindReplace((prev) => !prev)}
                className={`rounded-xl h-8 text-xs font-bold gap-1.5 ${
                  showFindReplace
                    ? 'bg-violet-600 text-white hover:bg-violet-700'
                    : 'text-neutral-700 dark:text-neutral-300'
                }`}
                title="Localizar e Substituir (Ctrl+F)"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Localizar & Substituir</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExportHtml}
                className="rounded-xl h-8 text-xs font-bold gap-1.5 hidden md:inline-flex"
                title="Exportar como página HTML formatada"
              >
                <FileCode className="w-3.5 h-3.5 text-blue-600" />
                <span>Exportar HTML</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExportFullJson}
                className="rounded-xl h-8 text-xs font-bold gap-1.5 hidden sm:inline-flex"
                title="Exportar projeto completo com quiz e configs em JSON"
              >
                <Download className="w-3.5 h-3.5" />
                <span>JSON</span>
              </Button>

              {onApplyToCurrentPractice && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    if (!content.trim()) {
                      toast.error('O editor está vazio. Digite um conteúdo antes de aplicar.')
                      return
                    }
                    onApplyToCurrentPractice(content, projectName)
                    toast.success('Texto aplicado ao exercício atual do laboratório! 🚀')
                    onClose()
                  }}
                  className="bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-700 hover:to-pink-700 text-white rounded-xl h-8 text-xs font-bold gap-1 sm:gap-1.5 shadow-sm shadow-violet-600/30"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Aplicar no Lab</span>
                  <span className="sm:hidden">Aplicar</span>
                </Button>
              )}

              <Button
                type="button"
                size="sm"
                disabled={isSaving}
                onClick={handleSaveAsMaterial}
                className="bg-violet-600 hover:bg-violet-700 text-white rounded-xl h-8 text-xs font-bold gap-1.5 shadow-sm shadow-violet-600/30"
              >
                <Save className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Salvar</span>
              </Button>
            </div>
          </div>

          {/* Barra de Blocos (Conteúdo, Apresentação, Importar, IA, Vídeo, Quiz, SCORM, Links, etc.) */}
          <div className="px-5 py-2 border-b border-neutral-100 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-900/60 overflow-x-auto scrollbar-none flex items-center gap-1.5 shrink-0">
            {blockBarItems.map((b) => {
              const isSelected = activeBlock === b
              return (
                <button
                  key={b}
                  type="button"
                  onClick={() => handleBlockClick(b)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition flex items-center gap-1.5 whitespace-nowrap ${
                    isSelected
                      ? 'bg-white dark:bg-neutral-800 text-violet-700 dark:text-violet-300 shadow-xs border border-violet-200 dark:border-violet-800 font-bold'
                      : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800'
                  }`}
                >
                  {b === 'Conteúdo' && <span>📝</span>}
                  {b === 'Apresentação' && <span>🎨</span>}
                  {b === 'Importar' && <span>📎</span>}
                  {b === 'IA' && <span>🤖</span>}
                  {b === 'Vídeo' && <span>🎬</span>}
                  {b === 'Quiz' && <span>❓</span>}
                  {b === 'SCORM' && <span>📦</span>}
                  {b === 'Links' && <span>🔗</span>}
                  {b === 'Mídia' && <span>🖼️</span>}
                  {b === 'Tags' && <span>🏷️</span>}
                  {b === 'Modelos' && <span>📐</span>}
                  {b === 'Lab Aulas' && <span>🎓</span>}
                  {b === 'Modelos avançados' && <LayoutTemplate className="w-3.5 h-3.5" />}
                  {b === 'Notas' && <span>📝</span>}
                  <span>{b}</span>
                </button>
              )
            })}
          </div>

          {/* Barra de Ferramentas Rica (Rich Text Formatting Toolbar) - Responsiva para Mobile/Tablet/PC */}
          <div className="px-3 sm:px-5 py-2 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex flex-wrap items-center justify-between gap-2 shrink-0 text-xs">
            {/* Lado Esquerdo: Ferramentas de formatação */}
            <div className="flex flex-wrap items-center gap-1 overflow-x-auto scrollbar-none max-w-full">
              <button
                type="button"
                onClick={handleUndo}
                disabled={historyIndex <= 0}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 disabled:opacity-30 disabled:cursor-not-allowed transition"
                title="Desfazer (Ctrl+Z)"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={historyIndex >= history.length - 1}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 disabled:opacity-30 disabled:cursor-not-allowed transition"
                title="Refazer (Ctrl+Y)"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>

              <span className="h-4 w-px bg-neutral-200 dark:bg-neutral-700 mx-1" />

              {/* Botões Copiar / Colar / Recortar funcionais */}
              <button
                type="button"
                onClick={handleCut}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 transition"
                title="Recortar seleção (Ctrl+X)"
              >
                <Scissors className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 transition"
                title="Copiar texto / seleção (Ctrl+C)"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handlePaste}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 transition"
                title="Colar texto da área de transferência (Ctrl+V)"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
              </button>

              <span className="h-4 w-px bg-neutral-200 dark:bg-neutral-700 mx-1" />

              <button
                type="button"
                onClick={() => setShowFindReplace((prev) => !prev)}
                className={`p-1.5 rounded-lg transition ${
                  showFindReplace
                    ? 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300 font-bold'
                    : 'hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
                }`}
                title="Localizar e Substituir (Ctrl+F)"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 transition"
                title="Imprimir documento (window.print)"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>

              <span className="h-4 w-px bg-neutral-200 dark:bg-neutral-700 mx-1" />

              {/* Seletor Tipo de Bloco */}
              <select
                onChange={(e) => {
                  const val = e.target.value
                  if (val === 'h1') insertText('\n# ', '\n')
                  if (val === 'h2') insertText('\n## ', '\n')
                  if (val === 'h3') insertText('\n### ', '\n')
                  if (val === 'quote') insertText('\n> ', '\n')
                  if (val === 'code') insertText('\n```\n', '\n```\n')
                }}
                className="h-7 px-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent text-xs font-semibold"
              >
                <option value="p">Texto Normal</option>
                <option value="h1">Título 1</option>
                <option value="h2">Título 2</option>
                <option value="h3">Título 3</option>
                <option value="quote">Citação</option>
                <option value="code">Bloco de Código</option>
              </select>

              {/* Seletor Fonte */}
              <select
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value)}
                className="h-7 px-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent text-xs font-semibold"
              >
                <option value="sans">Fonte: Sans (Inter)</option>
                <option value="mono">Fonte: Mono (Código)</option>
                <option value="serif">Fonte: Serif (Oficial)</option>
              </select>

              <span className="h-4 w-px bg-neutral-200 dark:bg-neutral-700 mx-1" />

              {/* B, I, U, S */}
              <button
                type="button"
                onClick={() => insertText('**', '**')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 font-bold text-neutral-700 dark:text-neutral-300"
                title="Negrito (Ctrl+B)"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertText('*', '*')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 italic text-neutral-700 dark:text-neutral-300"
                title="Itálico (Ctrl+I)"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertText('<u>', '</u>')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 underline text-neutral-700 dark:text-neutral-300"
                title="Sublinhado"
              >
                <Underline className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertText('~~', '~~')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300"
                title="Tachado"
              >
                <Strikethrough className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => insertText('`', '`')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 font-mono"
                title="Código inline"
              >
                <Code className="w-3.5 h-3.5" />
              </button>

              <span className="h-4 w-px bg-neutral-200 dark:bg-neutral-700 mx-1" />

              {/* Alinhamentos */}
              <button
                type="button"
                onClick={() => {
                  insertText('')
                  toast.info('Alinhamento à esquerda aplicado.')
                }}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300"
                title="Alinhar à esquerda"
              >
                <AlignLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  insertText('<center>', '</center>')
                  toast.info('Texto centralizado.')
                }}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300"
                title="Centralizar"
              >
                <AlignCenter className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  insertText('<right>', '</right>')
                  toast.info('Texto alinhado à direita.')
                }}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300"
                title="Alinhar à direita"
              >
                <AlignRight className="w-3.5 h-3.5" />
              </button>

              <span className="h-4 w-px bg-neutral-200 dark:bg-neutral-700 mx-1" />

              {/* Listas & Citação */}
              <button
                type="button"
                onClick={() => insertText('\n- ')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300"
                title="Lista com marcadores"
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertText('\n1. ')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300"
                title="Lista numerada"
              >
                <ListOrdered className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertText('\n- [ ] ')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300"
                title="Lista de tarefas"
              >
                <ListTodo className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertText('\n> ')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300"
                title="Citação"
              >
                <Quote className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertText('\n---\n')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300"
                title="Linha divisória"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>

              <span className="h-4 w-px bg-neutral-200 dark:bg-neutral-700 mx-1" />

              {/* Link, Imagem, Tabela */}
              <button
                type="button"
                onClick={() => setShowLinksModal(true)}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300"
                title="Inserir / Gerenciar Links"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowMediaModal(true)}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300"
                title="Inserir Imagem"
              >
                <ImageIcon className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  insertText('\n| Coluna 1 | Coluna 2 |\n| --- | --- |\n| Item A | Item B |\n')
                }
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300"
                title="Inserir Tabela"
              >
                <TableIcon className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Lado Direito: Dispositivos de Pré-visualização Desktop/Tablet/Mobile */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`p-1.5 rounded-lg transition ${
                  previewDevice === 'desktop'
                    ? 'bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300'
                    : 'text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
                title="Pré-visualizar Desktop"
              >
                <Monitor className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('tablet')}
                className={`p-1.5 rounded-lg transition ${
                  previewDevice === 'tablet'
                    ? 'bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300'
                    : 'text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
                title="Pré-visualizar Tablet"
              >
                <Tablet className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`p-1.5 rounded-lg transition ${
                  previewDevice === 'mobile'
                    ? 'bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300'
                    : 'text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
                title="Pré-visualizar Celular"
              >
                <Smartphone className="w-4 h-4" />
              </button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowPreviewModal(true)}
                className="rounded-xl h-7 px-2.5 text-xs font-bold gap-1 text-violet-600 border-violet-200 hover:bg-violet-50"
              >
                <Eye className="w-3 h-3" />
                <span>Pré-visualizar</span>
              </Button>
            </div>
          </div>

          {/* Painel Expansível de Localizar & Substituir */}
          {showFindReplace && (
            <div className="px-5 py-2.5 bg-violet-50/70 dark:bg-violet-950/30 border-b border-violet-200 dark:border-violet-850 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0 animate-in fade-in slide-in-from-top-1">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <div className="flex items-center gap-1.5">
                  <Search className="w-3.5 h-3.5 text-violet-600" />
                  <Input
                    placeholder="Localizar no documento..."
                    value={findQuery}
                    onChange={(e) => setFindQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleReplaceNext()
                    }}
                    className="h-7 text-xs w-48 rounded-lg bg-white dark:bg-neutral-900"
                    autoFocus
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <Replace className="w-3.5 h-3.5 text-violet-600" />
                  <Input
                    placeholder="Substituir por..."
                    value={replaceQuery}
                    onChange={(e) => setReplaceQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleReplaceNext()
                    }}
                    className="h-7 text-xs w-48 rounded-lg bg-white dark:bg-neutral-900"
                  />
                </div>

                <label className="flex items-center gap-1.5 text-[11px] text-neutral-600 dark:text-neutral-400 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={findMatchCase}
                    onChange={(e) => setFindMatchCase(e.target.checked)}
                    className="rounded accent-violet-600"
                  />
                  <span>Diferenciar Maiúsculas/Minúsculas</span>
                </label>

                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleReplaceNext}
                    className="h-7 px-2.5 text-xs font-semibold rounded-lg bg-white dark:bg-neutral-900"
                  >
                    Substituir Próxima
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleReplaceAll}
                    className="h-7 px-2.5 text-xs font-bold rounded-lg bg-violet-600 hover:bg-violet-700 text-white"
                  >
                    Substituir Todas
                  </Button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowFindReplace(false)}
                className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-white/60 dark:hover:bg-neutral-800"
                title="Fechar painel de busca"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Seletor Rápido de Contexto Designer UIX / Tokens quando em Designer UIX */}
          {activeContext === 'Designer UIX' && (
            <div className="px-3 sm:px-5 py-2 bg-gradient-to-r from-pink-50/70 via-purple-50/50 to-pink-50/70 dark:from-pink-950/20 dark:via-purple-950/20 dark:to-pink-950/20 border-b border-pink-100 dark:border-pink-900/40 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0 animate-in fade-in duration-200">
              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-pink-500 text-white font-bold text-[10px]">
                  UX
                </span>
                <span className="font-bold text-pink-900 dark:text-pink-200 text-xs">
                  Modo Designer UIX:
                </span>
                <span className="text-[11px] text-muted-foreground hidden sm:inline">
                  Insira blocos rápidos de Heurísticas, Tokens de Cor e Microcopies para aulas
                  práticas.
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    insertText(
                      '\n### 🎨 Diretriz de Design UI/UX\n- **Princípio:** Clareza e Foco\n- **Tokens:** Cores Primárias #8b5cf6 / Secundárias #ec4899\n- **Microcopy:** "Conclua sua lição para ganhar +50 XP"\n- **Heurística de Nielsen:** Visibilidade do status do sistema\n',
                    )
                  }
                  className="h-6 px-2 text-[11px] font-bold rounded-lg border-pink-200 text-pink-700 hover:bg-pink-100 dark:border-pink-800 dark:text-pink-300 bg-white dark:bg-neutral-900"
                >
                  + Bloco Heurísticas
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    insertText(
                      '\n| Componente UI | Estado Normal | Estado Hover | Estado Foco |\n| --- | --- | --- | --- |\n| Botão Primário | #8b5cf6 | #7c3aed | Anel violeta 2px |\n| Campo de Texto | Borda cinza 1px | Borda cinza 2px | Borda violeta 2px |\n',
                    )
                  }
                  className="h-6 px-2 text-[11px] font-bold rounded-lg border-pink-200 text-pink-700 hover:bg-pink-100 dark:border-pink-800 dark:text-pink-300 bg-white dark:bg-neutral-900"
                >
                  + Tabela Design Tokens
                </Button>
              </div>
            </div>
          )}

          {/* Área Principal de Edição com suporte a layout responsivo de dispositivo */}
          <div className="flex-1 p-3 sm:p-6 overflow-y-auto bg-neutral-50/30 dark:bg-neutral-950/30 flex justify-center">
            <div
              className={`w-full transition-all duration-200 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm p-4 sm:p-6 flex flex-col ${
                currentTheme.bgCardClass
              } ${
                previewDevice === 'mobile'
                  ? 'max-w-sm'
                  : previewDevice === 'tablet'
                    ? 'max-w-xl'
                    : 'max-w-4xl'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-neutral-400 pb-3 border-b border-neutral-100 dark:border-neutral-800 mb-3">
                <span className="font-mono text-[11px] sm:text-xs">
                  {content.length} carac. · {content.split(/\s+/).filter(Boolean).length} palavras
                </span>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <span className="text-[10px] sm:text-[11px] bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded font-mono">
                    Modo:{' '}
                    {previewDevice === 'mobile'
                      ? 'Mobile (375px)'
                      : previewDevice === 'tablet'
                        ? 'Tablet (768px)'
                        : 'PC (Desktop)'}
                  </span>
                  <span className="text-[10px] sm:text-[11px] bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300 px-2 py-0.5 rounded font-semibold">
                    {activeContext}
                  </span>
                </div>
              </div>

              <textarea
                ref={editorRef}
                value={content}
                onChange={(e) => updateContentWithHistory(e.target.value)}
                placeholder={currentTheme.placeholder}
                rows={16}
                style={{ fontSize: `${fontSize}px` }}
                className={`w-full flex-1 bg-transparent resize-none border-0 p-0 leading-relaxed placeholder:text-neutral-300 dark:placeholder:text-neutral-600 focus:outline-none ${
                  currentTheme.textClass
                } ${
                  fontFamily === 'mono'
                    ? 'font-mono'
                    : fontFamily === 'serif'
                      ? 'font-serif'
                      : 'font-sans'
                }`}
              />
            </div>
          </div>

          {/* Rodapé do Editor */}
          <div className="px-5 py-3 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex items-center justify-between text-xs shrink-0">
            <span className="text-neutral-400">
              Dica: Salve como material para que seus alunos pratiquem imediatamente no Laboratório
              de Digitação.
            </span>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="rounded-xl h-8 text-xs text-neutral-500"
              >
                Fechar
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isSaving}
                onClick={handleSaveAsMaterial}
                className="bg-violet-600 hover:bg-violet-700 text-white rounded-xl h-8 text-xs font-bold gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                Salvar como Material
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 1. Modal Galeria de Modelos */}
      <EditorTemplatesGalleryModal
        open={showTemplatesGallery}
        onClose={() => setShowTemplatesGallery(false)}
        builtInTemplates={TEMPLATES_GALLERY}
        wordTemplates={WORD_TEMPLATES}
        backendTemplates={backendTemplates}
        onSelect={handleSelectTemplate}
      />

      {/* 2. Modal Assistente IA de Conteúdo */}
      <EditorAiAssistantModal
        open={showAiAssistant}
        onClose={() => setShowAiAssistant(false)}
        currentTitle={projectName}
        currentContent={content}
        onApplyContent={(text, mode) => {
          if (mode === 'replace') {
            updateContentWithHistory(text)
          } else {
            insertText(`\n\n${text}\n`)
          }
        }}
      />

      {/* 3. Modal Editor de Quiz */}
      <EditorQuizModal
        open={showQuizModal}
        onClose={() => setShowQuizModal(false)}
        initialConfig={quizConfig}
        onSave={(cfg) => setQuizConfig(cfg)}
      />

      {/* 4. Modal Editor de Lab Aulas */}
      <EditorLabAulasModal
        open={showLabAulasModal}
        onClose={() => setShowLabAulasModal(false)}
        initialConfig={labConfig}
        onSave={(cfg) => setLabConfig(cfg)}
      />

      {/* 4b. Drawer "Modelos avançados" — galeria compartilhada (escopo lab-aulas) */}
      <SharedTemplatesDrawer
        open={showSharedTemplates}
        onOpenChange={setShowSharedTemplates}
        scope="lab-aulas"
        canDuplicate={canDuplicateTemplates}
        onApplyConfig={(config) => {
          // O tema do Lab Aulas é o labConfig: aplica accent/títulos vindo do template
          const hero = config as {
            hero_title?: string
            hero_description?: string
            hero_badge?: string
            accent?: string
            accent_color?: string
          }
          setLabConfig(
            (prev) =>
              ({
                ...(prev || {}),
                title: hero.hero_title || prev?.title || 'Lab Aulas',
                description: hero.hero_description || prev?.description,
                enabled: prev?.enabled ?? true,
              }) as LessonLabConfig,
          )
          // A preferência local (portal_template_pref:lab-aulas) já é gravada
          // pelo applyTemplate do próprio drawer — aqui só o estado do editor.
        }}
      />

      {/* 5. Modal Gerenciador de Links */}
      <EditorLinksModal
        open={showLinksModal}
        onClose={() => setShowLinksModal(false)}
        links={linksList}
        onSave={(links) => setLinksList(links)}
        onInsertMarkdownLink={(title, url) => insertText(`[${title}](${url})`)}
      />

      {/* 6. Modal Gerenciador de Mídia e Imagens */}
      <EditorMediaModal
        open={showMediaModal}
        onClose={() => setShowMediaModal(false)}
        onInsertImage={(caption, url) => insertText(`\n![${caption}](${url})\n`)}
      />

      {/* 7. Modal Vídeo Didático */}
      <EditorVideoModal
        open={showVideoModal}
        onClose={() => setShowVideoModal(false)}
        onInsertVideo={(url, title) =>
          insertText(`\n📹 [Videoaula Didática: ${title || 'Tutorial'}](${url})\n`)
        }
      />

      {/* 8. Modal SCORM */}
      <EditorScormModal
        open={showScormModal}
        onClose={() => setShowScormModal(false)}
        onInsertScorm={(pkg, ver) =>
          insertText(`\n📦 [Pacote Educacional ${ver}]: ${pkg} (Rastreamento Ativo)\n`)
        }
      />

      {/* 9. Modal Gerenciador de Tags */}
      <EditorTagsModal
        open={showTagsModal}
        onClose={() => setShowTagsModal(false)}
        tags={tagsList}
        onSaveTags={(tags) => setTagsList(tags)}
        onInsertTags={(tags) => insertText(`\n${tags.map((t) => `#${t}`).join(' ')}\n`)}
      />

      {/* 10. Modal de Importação Real Avançado (PDF, Word, Excel, PPT, HTML, JSON) */}
      <LabDocumentImportModal
        open={showImportModal}
        onClose={() => setShowImportModal(false)}
        labSlug="digitacao"
        defaultProgramName="Linha Guia"
        allowDirectSaveToLab={true}
        onTextImported={(importedText, suggestedTitle) => {
          updateContentWithHistory(importedText)
          if (suggestedTitle) setProjectName(suggestedTitle)
        }}
        onMaterialCreated={(saved) => {
          onMaterialSaved?.(saved)
        }}
      />

      {/* 11. Modal de Configurações de Autoria */}
      <EditorSettingsModal
        open={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        activeContext={activeContext}
        onContextChange={handleSelectContext}
        fontSize={fontSize}
        onFontSizeChange={setFontSize}
        minWpm={minWpm}
        onMinWpmChange={setMinWpm}
        minAccuracy={minAccuracy}
        onMinAccuracyChange={setMinAccuracy}
      />

      {/* Modal de Pré-visualização com simulação exata de viewport */}
      {showPreviewModal && (
        <Dialog
          open={showPreviewModal}
          onOpenChange={(openVal) => {
            if (!openVal && document.fullscreenElement) {
              document.exitFullscreen?.().catch(() => {})
            }
            setShowPreviewModal(openVal)
          }}
        >
          <DialogContent
            ref={previewContainerRef}
            className={`transition-all ${
              isPreviewFullscreen
                ? 'max-w-none w-screen h-screen rounded-none p-8 m-0 border-0 flex flex-col justify-between bg-white dark:bg-neutral-900'
                : 'max-w-3xl bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200 dark:border-neutral-800'
            }`}
          >
            <DialogHeader className="flex-row items-center justify-between space-y-0 pb-2">
              <DialogTitle className="text-base font-bold flex items-center gap-2">
                <Eye className="w-4 h-4 text-violet-600" />
                <span>
                  Pré-visualização do Material — {previewDevice.toUpperCase()} ({activeContext})
                </span>
              </DialogTitle>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={togglePreviewFullscreen}
                  className="rounded-xl h-8 px-2.5 text-xs font-bold gap-1 text-neutral-700 dark:text-neutral-300"
                  title={isPreviewFullscreen ? 'Sair da tela cheia' : 'Visualizar em tela cheia'}
                >
                  {isPreviewFullscreen ? (
                    <>
                      <Minimize2 className="w-3.5 h-3.5" />
                      <span>Sair da Tela Cheia</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>Tela Cheia</span>
                    </>
                  )}
                </Button>
              </div>
            </DialogHeader>

            <div
              className={`p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 my-2 overflow-y-auto ${
                currentTheme.bgCardClass
              } ${isPreviewFullscreen ? 'flex-1 max-h-none' : 'max-h-[60vh]'} ${
                previewDevice === 'mobile'
                  ? 'max-w-sm mx-auto'
                  : previewDevice === 'tablet'
                    ? 'max-w-xl mx-auto'
                    : 'w-full'
              }`}
            >
              <div className="flex items-center justify-between mb-4 pb-2 border-b border-neutral-200 dark:border-neutral-800">
                <h2 className="text-xl font-bold text-neutral-900 dark:text-white">
                  {projectName}
                </h2>
                <Badge className={currentTheme.badgeClass}>{activeContext}</Badge>
              </div>

              <div
                style={{ fontSize: `${fontSize}px` }}
                className={`leading-relaxed whitespace-pre-wrap ${currentTheme.textClass} ${
                  fontFamily === 'mono'
                    ? 'font-mono'
                    : fontFamily === 'serif'
                      ? 'font-serif'
                      : 'font-sans'
                }`}
              >
                {content || 'Nenhum conteúdo inserido ainda.'}
              </div>

              {quizConfig?.enabled && quizConfig.questions && quizConfig.questions.length > 0 && (
                <div className="mt-6 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-white mb-2 flex items-center gap-1.5">
                    <span>❓ Quiz de Fixação</span>
                    <Badge variant="outline" className="text-[10px]">
                      Nota mínima: {quizConfig.passing_score_percent}%
                    </Badge>
                  </h3>
                  <div className="space-y-2">
                    {quizConfig.questions.map((q, idx) => (
                      <div
                        key={q.id || idx}
                        className="p-2.5 rounded-xl bg-neutral-100/60 dark:bg-neutral-800/40 text-xs"
                      >
                        <p className="font-semibold text-neutral-800 dark:text-neutral-200">
                          {idx + 1}. {q.statement}
                        </p>
                        <div className="mt-1 space-y-0.5 text-neutral-600 dark:text-neutral-400 pl-2">
                          {q.options?.map((opt) => (
                            <div key={opt.id} className="text-[11px]">
                              • {opt.text}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {labConfig?.enabled && labConfig.tasks && labConfig.tasks.length > 0 && (
                <div className="mt-4 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-white mb-2 flex items-center gap-1.5">
                    <span>🎓 Lab Aulas: {labConfig.title}</span>
                    <Badge variant="outline" className="text-[10px]">
                      {labConfig.estimated_minutes} min
                    </Badge>
                  </h3>
                  <div className="space-y-1.5">
                    {labConfig.tasks.map((t, idx) => (
                      <div
                        key={t.id || idx}
                        className="p-2 rounded-xl bg-neutral-100/60 dark:bg-neutral-800/40 text-xs flex items-center justify-between"
                      >
                        <span>{t.title}</span>
                        <span className="text-[11px] font-bold text-violet-600">
                          {t.points} pts
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (document.fullscreenElement) {
                    document.exitFullscreen?.().catch(() => {})
                  }
                  setShowPreviewModal(false)
                }}
                className="rounded-xl"
              >
                Voltar ao Editor
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}

export default LabAdvancedEditorV2Modal
