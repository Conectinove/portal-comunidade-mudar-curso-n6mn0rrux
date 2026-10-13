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
  Type,
  FileText,
  FileVideo,
  FileSpreadsheet,
  Layers,
  HelpCircle,
  Link as LinkIcon,
  Image as ImageIcon,
  Check,
  Undo2,
  Redo2,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Code,
  Superscript,
  Subscript,
  Palette,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  ListTodo,
  Quote,
  Minus,
  Table as TableIcon,
  Plus,
  BookOpen,
  Layout,
  ExternalLink,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { saveLabPracticeMaterial, LabPracticeMaterialRecord } from '@/services/labConfig'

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
]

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
  const [showTemplatesModal, setShowTemplatesModal] = useState(false)
  const [isPreviewFullscreen, setIsPreviewFullscreen] = useState(false)
  const previewContainerRef = useRef<HTMLDivElement | null>(null)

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
  const [isSaving, setIsSaving] = useState(false)
  const [fontFamily, setFontFamily] = useState('sans')
  const [fontSize, setFontSize] = useState('16')

  const editorRef = useRef<HTMLTextAreaElement | null>(null)

  useEffect(() => {
    if (initialTitle) setProjectName(initialTitle)
    if (initialContent) setContent(initialContent)
  }, [initialTitle, initialContent, open])

  // Inserir trecho ou marcação no editor
  const insertText = (before: string, after = '') => {
    const el = editorRef.current
    if (!el) return
    const start = el.selectionStart
    const end = el.selectionEnd
    const selected = content.substring(start, end)
    const replacement = `${before}${selected || ''}${after}`
    const newContent = content.substring(0, start) + replacement + content.substring(end)
    setContent(newContent)
    setTimeout(() => {
      el.focus()
      el.setSelectionRange(start + before.length, start + before.length + selected.length)
    }, 50)
  }

  // Manipular clique nos blocos
  const handleBlockClick = (block: BlockBarItem) => {
    setActiveBlock(block)
    switch (block) {
      case 'Conteúdo':
        insertText('\n### Título do Conteúdo\nDigite seu parágrafo estruturado aqui.\n')
        break
      case 'Apresentação':
        insertText('\n> 💡 **Apresentação:** Seja bem-vindo ao laboratório prático.\n')
        break
      case 'Importar':
        insertText('\n// Conteúdo importado do arquivo externo\n')
        break
      case 'IA':
        insertText(
          '\n[🤖 Dica da IA Pedagógica]: Mantenha os pulsos nivelados e digite num ritmo cadenciado.\n',
        )
        toast.info('Assistente de IA inseriu sugestão de prática!')
        break
      case 'Vídeo':
        insertText('\n📹 [Vídeo Tutorial]: https://youtube.com/watch?v=...\n')
        break
      case 'Quiz':
        insertText(
          '\n? [Quiz Rápido]: Qual é a posição correta dos dedos na Linha Guia?\n( ) ASDF e JKLÇ\n( ) QWER e UIOP\n',
        )
        break
      case 'SCORM':
        insertText('\n📦 [Pacote SCORM/xAPI]: Integrado ao módulo de prática.\n')
        break
      case 'Links':
        insertText('\n🔗 [Link Complementar](https://www.mudarcurso.com.br)\n')
        break
      case 'Mídia':
        insertText('\n🖼️ ![Banner do Exercício](https://portal.mudarcurso.com.br/logo.png)\n')
        break
      case 'Tags':
        insertText('\n#CtLabs #DigitacaoProfissional #ABNT2\n')
        break
      case 'Modelos':
        setShowTemplatesModal(true)
        break
      case 'Lab Aulas':
        insertText(
          '\n🎓 [Lab Aulas]: Lição interativa conectada à sala de aula Comunidade MudarCurso.\n',
        )
        break
      case 'Notas':
        insertText('\n📝 *Notas do Instrutor:* Avaliar fluência e taxa de erros nesta lição.\n')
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
        min_wpm: 25,
        min_accuracy: 90,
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

  // Exportar texto como arquivo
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
    toast.success('Arquivo de texto exportado com sucesso!')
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
                  setShowTemplatesModal(true)
                  onOpenTemplates?.()
                }}
                className="rounded-xl h-8 text-xs font-bold gap-1.5 border-neutral-200 dark:border-neutral-700"
              >
                <Layout className="w-3.5 h-3.5 text-neutral-500" />
                <span>Modelos</span>
              </Button>

              <Button
                type="button"
                size="sm"
                disabled={isSaving}
                onClick={handleSaveAsMaterial}
                className="rounded-xl h-8 text-xs font-bold gap-1.5 border border-violet-200 dark:border-violet-700 bg-violet-50 text-violet-700 hover:bg-violet-100 dark:bg-violet-950/40 dark:text-violet-300"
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
              <Badge className="bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300 text-[10px]">
                {activeContext}
              </Badge>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.open('/comunidade/sala-de-aula', '_blank')}
                className="flex items-center gap-1 hover:text-violet-600 transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Portal</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(content)
                  toast.info('Conteúdo copiado para a área de transferência.')
                }}
                className="flex items-center gap-1 hover:text-violet-600 transition"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Compartilhar</span>
              </button>
              <button
                type="button"
                onClick={handleExportText}
                className="flex items-center gap-1 hover:text-violet-600 transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  insertText('// Cole aqui o texto do arquivo importado:\n')
                  toast.info('Área de importação preparada no editor.')
                }}
                className="flex items-center gap-1 hover:text-violet-600 transition"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Importar</span>
              </button>
              <button
                type="button"
                onClick={() => toast.info('Configurações avançadas do editor ativas.')}
                className="hover:text-violet-600 transition"
                title="Configurações"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="hover:text-violet-600 transition"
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
                  onClick={() => {
                    setActiveContext(ctx)
                    toast.info(`Contexto alterado para ${ctx}`)
                  }}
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
                onClick={handleExportText}
                className="rounded-xl h-8 text-xs font-bold gap-1.5"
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
                onClick={() => toast.info('Desfazer')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600"
                title="Desfazer (Ctrl+Z)"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => toast.info('Refazer')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600"
                title="Refazer (Ctrl+Y)"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>

              <span className="h-4 w-px bg-neutral-200 dark:bg-neutral-700 mx-1" />

              {/* Seletor Tipo de Bloco */}
              <select
                onChange={(e) => {
                  const val = e.target.value
                  if (val === 'h1') insertText('\n# ')
                  if (val === 'h2') insertText('\n## ')
                  if (val === 'h3') insertText('\n### ')
                  if (val === 'quote') insertText('\n> ')
                }}
                className="h-7 px-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent text-xs font-semibold"
              >
                <option value="p">Texto Normal</option>
                <option value="h1">Título 1</option>
                <option value="h2">Título 2</option>
                <option value="h3">Título 3</option>
                <option value="quote">Citação</option>
              </select>

              {/* Seletor Fonte */}
              <select
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value)}
                className="h-7 px-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent text-xs font-semibold"
              >
                <option value="sans">Fonte: Sans (Inter)</option>
                <option value="mono">Fonte: Mono (Código)</option>
                <option value="serif">Fonte: Serif</option>
              </select>

              <span className="h-4 w-px bg-neutral-200 dark:bg-neutral-700 mx-1" />

              {/* B, I, U, S */}
              <button
                type="button"
                onClick={() => insertText('**', '**')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 font-bold"
                title="Negrito (Ctrl+B)"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertText('*', '*')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 italic"
                title="Itálico (Ctrl+I)"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertText('<u>', '</u>')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 underline"
                title="Sublinhado"
              >
                <Underline className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertText('~~', '~~')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                title="Tachado"
              >
                <Strikethrough className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => insertText('`', '`')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                title="Código inline"
              >
                <Code className="w-3.5 h-3.5" />
              </button>

              <span className="h-4 w-px bg-neutral-200 dark:bg-neutral-700 mx-1" />

              {/* Alinhamentos */}
              <button
                type="button"
                onClick={() => insertText('')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                title="Alinhar à esquerda"
              >
                <AlignLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertText('<center>', '</center>')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                title="Centralizar"
              >
                <AlignCenter className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertText('<right>', '</right>')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                title="Alinhar à direita"
              >
                <AlignRight className="w-3.5 h-3.5" />
              </button>

              <span className="h-4 w-px bg-neutral-200 dark:bg-neutral-700 mx-1" />

              {/* Listas & Citação */}
              <button
                type="button"
                onClick={() => insertText('\n- ')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                title="Lista com marcadores"
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertText('\n1. ')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                title="Lista numerada"
              >
                <ListOrdered className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertText('\n- [ ] ')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                title="Lista de tarefas"
              >
                <ListTodo className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertText('\n> ')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                title="Citação"
              >
                <Quote className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertText('\n---\n')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                title="Linha divisória"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>

              <span className="h-4 w-px bg-neutral-200 dark:bg-neutral-700 mx-1" />

              {/* Link, Imagem, Tabela, Inserir */}
              <button
                type="button"
                onClick={() => insertText('[Texto do link](https://...)')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                title="Inserir Link"
              >
                <LinkIcon className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertText('![Legenda](https://...)')}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                title="Inserir Imagem"
              >
                <ImageIcon className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  insertText('\n| Coluna 1 | Coluna 2 |\n| --- | --- |\n| Item A | Item B |\n')
                }
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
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
              className={`w-full transition-all duration-200 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm p-6 flex flex-col ${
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
                <span className="text-[11px] bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded">
                  Modo: {previewDevice.toUpperCase()}
                </span>
              </div>

              <textarea
                ref={editorRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Comece a escrever ou digite / para inserir um bloco..."
                rows={16}
                className={`w-full flex-1 bg-transparent resize-none border-0 p-0 text-base leading-relaxed text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-300 dark:placeholder:text-neutral-600 focus:outline-none ${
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

      {/* Modal Galeria de Modelos */}
      {showTemplatesModal && (
        <Dialog open={showTemplatesModal} onOpenChange={setShowTemplatesModal}>
          <DialogContent className="max-w-2xl bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200 dark:border-neutral-800">
            <DialogHeader>
              <DialogTitle className="text-base font-bold flex items-center gap-2">
                <Layout className="w-4 h-4 text-violet-600" />
                <span>Galeria de Modelos Prontos</span>
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-3 max-h-[60vh] overflow-y-auto py-2">
              {TEMPLATES_GALLERY.map((tpl) => (
                <div
                  key={tpl.id}
                  className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 hover:border-violet-300 dark:hover:border-violet-700 transition flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-sm text-neutral-900 dark:text-white">
                        {tpl.title}
                      </h4>
                      <Badge className="text-[10px] bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
                        {tpl.context}
                      </Badge>
                    </div>
                    <p className="text-xs text-neutral-500">{tpl.description}</p>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 italic line-clamp-1">
                      "{tpl.content}"
                    </p>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setContent(tpl.content)
                      setProjectName(tpl.title)
                      setActiveContext(tpl.context)
                      setShowTemplatesModal(false)
                      toast.success(`Modelo "${tpl.title}" aplicado no editor!`)
                    }}
                    className="shrink-0 bg-violet-600 hover:bg-violet-700 text-white text-xs rounded-xl h-8 font-bold"
                  >
                    Usar Modelo
                  </Button>
                </div>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Modal de Pré-visualização */}
      {showPreviewModal && (
        <Dialog
          open={showPreviewModal}
          onOpenChange={(open) => {
            if (!open && document.fullscreenElement) {
              document.exitFullscreen?.().catch(() => {})
            }
            setShowPreviewModal(open)
          }}
        >
          <DialogContent
            ref={previewContainerRef}
            className={`transition-all ${
              isPreviewFullscreen
                ? 'max-w-none w-screen h-screen rounded-none p-8 m-0 border-0 flex flex-col justify-between'
                : 'max-w-3xl bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200 dark:border-neutral-800'
            }`}
          >
            <DialogHeader className="flex-row items-center justify-between space-y-0 pb-2">
              <DialogTitle className="text-base font-bold flex items-center gap-2">
                <Eye className="w-4 h-4 text-violet-600" />
                <span>Pré-visualização do Material ({previewDevice})</span>
              </DialogTitle>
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
            </DialogHeader>

            <div
              className={`p-6 rounded-2xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 my-2 overflow-y-auto ${
                isPreviewFullscreen ? 'flex-1 max-h-none' : 'max-h-[60vh]'
              }`}
            >
              <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-3">
                {projectName}
              </h2>
              <div className="text-sm font-mono leading-relaxed whitespace-pre-wrap text-neutral-800 dark:text-neutral-200">
                {content || 'Nenhum conteúdo inserido ainda.'}
              </div>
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
