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
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { saveLabPracticeMaterial, LabPracticeMaterialRecord } from '@/services/labConfig'
import { listLessonTemplates, LessonTemplateRecord } from '@/services/templatesService'
import type { LessonQuizConfig, LessonLabConfig } from '@/types/community'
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
  | 'Notas'

interface LabAdvancedEditorV2ModalProps {
  open: boolean
  onClose: () => void
  initialTitle?: string
  initialContent?: string
  onMaterialSaved?: (mat: LabPracticeMaterialRecord) => void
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
    bgCardClass: 'bg-white dark:bg-neutral-900 border-l-4 border-l-pink-500',
    textClass: 'text-neutral-900 dark:text-neutral-100 font-sans tracking-wide',
    badgeClass: 'bg-pink-100 text-pink-800 dark:bg-pink-950/60 dark:text-pink-300',
    defaultBlockType: 'h2',
    placeholder: 'Escreva microcopies, heurísticas e especificações de UI/UX...',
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

  // Histórico de desfazer/refazer
  const [history, setHistory] = useState<string[]>([initialContent])
  const [historyIndex, setHistoryIndex] = useState(0)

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

  useEffect(() => {
    if (initialTitle) setProjectName(initialTitle)
    if (initialContent) {
      setContent(initialContent)
      setHistory([initialContent])
      setHistoryIndex(0)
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

  // Atualiza histórico ao alterar conteúdo
  const updateContentWithHistory = (newVal: string) => {
    setContent(newVal)
    const newHist = history.slice(0, historyIndex + 1)
    newHist.push(newVal)
    if (newHist.length > 50) newHist.shift()
    setHistory(newHist)
    setHistoryIndex(newHist.length - 1)
  }

  const handleUndo = () => {
    if (historyIndex > 0) {
      const nextIdx = historyIndex - 1
      setHistoryIndex(nextIdx)
      setContent(history[nextIdx])
      toast.info('Ação desfeita.')
    } else {
      toast.info('Nada para desfazer.')
    }
  }

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextIdx = historyIndex + 1
      setHistoryIndex(nextIdx)
      setContent(history[nextIdx])
      toast.info('Ação refeita.')
    } else {
      toast.info('Nada para refazer.')
    }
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
    'Notas',
  ]

  const currentTheme = CONTEXT_THEMES[activeContext] || CONTEXT_THEMES.CtLabs

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
        <DialogContent
          className="max-w-6xl w-[96vw] max-h-[94vh] h-[92vh] p-0 flex flex-col bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl shadow-2xl overflow-hidden"
          aria-describedby={undefined}
        >
          {/* Header Superior — Conforme Captura 1: Modelos e Salvar como material */}
          <DialogHeader className="border-b border-neutral-200 dark:border-neutral-800 px-5 py-3 flex-row items-center justify-between space-y-0 shrink-0 bg-neutral-50/70 dark:bg-neutral-900/80">
            <div className="flex items-center gap-3">
              <DialogTitle className="text-sm font-black text-neutral-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-violet-600" />
                <span>Editor Avançado</span>
                <span className="text-xs font-mono font-normal text-neutral-400">v2.0</span>
              </DialogTitle>
            </div>

            <div className="flex items-center gap-2">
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
          <div className="px-5 py-2 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-xs text-neutral-500 shrink-0 bg-white dark:bg-neutral-900">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                Contexto de Autoria:
              </span>
              <Badge className={`${currentTheme.badgeClass} text-[10px] font-bold shadow-xs`}>
                {activeContext}
              </Badge>
              {quizConfig?.enabled && (
                <Badge variant="outline" className="text-[10px] text-amber-600 border-amber-300">
                  ❓ Quiz ({quizConfig.questions?.length || 0})
                </Badge>
              )}
              {labConfig?.enabled && (
                <Badge
                  variant="outline"
                  className="text-[10px] text-emerald-600 border-emerald-300"
                >
                  ⚡ Lab ({labConfig.tasks?.length || 0})
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.open('/sala-de-aula', '_blank')}
                className="flex items-center gap-1 hover:text-violet-600 transition"
                title="Abrir Sala de Aula do Portal"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Portal</span>
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="flex items-center gap-1 hover:text-violet-600 transition"
                title="Compartilhar Link do Laboratório"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Compartilhar</span>
              </button>
              <button
                type="button"
                onClick={handleExportText}
                className="flex items-center gap-1 hover:text-violet-600 transition"
                title="Exportar como texto .txt"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar</span>
              </button>
              <button
                type="button"
                onClick={() => setShowImportModal(true)}
                className="flex items-center gap-1 hover:text-violet-600 transition"
                title="Importar arquivo .txt, .md ou .json"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Importar</span>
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
          <div className="px-5 py-2.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between shrink-0 bg-white dark:bg-neutral-900">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-5 h-5 text-violet-600" />
                <span className="font-black text-base text-neutral-900 dark:text-white">
                  CtLabs
                </span>
              </div>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="px-2.5 py-1 text-xs font-bold bg-violet-100 text-violet-900 dark:bg-violet-900/40 dark:text-violet-200 rounded-full border border-violet-200 dark:border-violet-700 focus:outline-none focus:ring-1 focus:ring-violet-500 max-w-xs"
                placeholder="Nome do Projeto"
              />
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExportFullJson}
                className="rounded-xl h-8 text-xs font-bold gap-1.5"
                title="Exportar projeto completo com quiz e configs em JSON"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar</span>
              </Button>

              <Button
                type="button"
                size="sm"
                disabled={isSaving}
                onClick={handleSaveAsMaterial}
                className="bg-violet-600 hover:bg-violet-700 text-white rounded-xl h-8 text-xs font-bold gap-1.5 shadow-sm shadow-violet-600/30"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Salvar</span>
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
                  {b === 'Notas' && <span>📝</span>}
                  <span>{b}</span>
                </button>
              )
            })}
          </div>

          {/* Barra de Ferramentas Rica (Rich Text Formatting Toolbar) */}
          <div className="px-5 py-2 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex flex-wrap items-center justify-between gap-2 shrink-0 text-xs">
            {/* Lado Esquerdo: Ferramentas de formatação */}
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={handleUndo}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 transition"
                title="Desfazer (Ctrl+Z)"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 transition"
                title="Refazer (Ctrl+Y)"
              >
                <Redo2 className="w-3.5 h-3.5" />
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

          {/* Área Principal de Edição com suporte a layout responsivo de dispositivo */}
          <div className="flex-1 p-6 overflow-y-auto bg-neutral-50/30 dark:bg-neutral-950/30 flex justify-center">
            <div
              className={`w-full transition-all duration-200 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm p-6 flex flex-col ${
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
                <span className="font-mono">
                  {content.length} caracteres · {content.split(/\s+/).filter(Boolean).length}{' '}
                  palavras
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded font-mono">
                    Modo: {previewDevice.toUpperCase()}
                  </span>
                  <span className="text-[11px] bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300 px-2 py-0.5 rounded font-semibold">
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
        backendTemplates={backendTemplates}
        onSelect={({ title, content: newContent, context }) => {
          setProjectName(title)
          updateContentWithHistory(newContent)
          if (context) handleSelectContext(context)
        }}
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
