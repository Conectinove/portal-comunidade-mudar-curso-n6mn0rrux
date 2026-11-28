import React, { useState, useRef, useEffect } from 'react'
import {
  Sparkles,
  Paperclip,
  Send,
  Play,
  Hammer,
  Download,
  Share2,
  Edit3,
  MessageSquare,
  RefreshCw,
  FolderOpen,
  FileCode,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  ChevronDown,
  Loader2,
  ArrowLeft,
  Sliders,
  ChevronRight,
  Maximize2,
  Code2,
  Layers,
  Wand2,
  Bot,
  User,
  PanelLeftClose,
  PanelLeft,
  CheckCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import { MagicAuthorConnectorsBar } from './MagicAuthorConnectorsBar'
import { EmptyState } from '@/components/design/PortalPrimitives'
import type {
  MagicAuthorContextAttachment,
  ModelIntensity,
  ChatMessage,
  MagicAuthorBrainItem,
} from '@/types/magicAuthorBrain'
import type { MagicAuthorBlock } from '@/types/community'
import {
  listMagicAuthorAgentMessages,
  loadPersistedConversationId,
  streamMagicAuthorAgentChat,
  type MagicAuthorAgentMessage,
} from '@/services/magicAuthorAgentChat'
import { convertAgentTextToBlocks, generateBlockId } from '@/lib/magicAuthorAgentBlocks'
import { toast } from 'sonner'
import { Lock } from 'lucide-react'

export interface MagicAuthorChatPreviewProps {
  initialItem?: MagicAuthorBrainItem | null
  initialPrompt?: string
  initialIntensity?: ModelIntensity
  onBackToHome: () => void
  onSaveLesson: (title: string, htmlContent: string, blocks?: MagicAuthorBlock[]) => void
  onOpenAdvancedBlocksEditor?: (blocks: MagicAuthorBlock[]) => void
  onPresentLesson?: (title: string, htmlContent: string) => void
  /** Gate do MagicAuthor: só quem pode criar conteúdo conversa/salva aulas pelo agente */
  canCreateContent?: boolean
  /** Contexto do curso/trilha repassado ao prompt do agente */
  courseTitle?: string
  courseSlug?: string
}

/** Converte o histórico persistido do agente no formato de chat do painel */
function mapHistoryToChatMessages(history: MagicAuthorAgentMessage[]): ChatMessage[] {
  return history.map((m, i) => ({
    id: m.id || `hist-${i}`,
    role: m.role,
    content: m.content,
    createdAt: m.created
      ? new Date(m.created).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      : '',
  }))
}

/**
 * HTML do canvas da aula a partir do texto do agente.
 * Durante o stream (isPartial=true) o texto chega cru; ao final os blocos
 * convertidos do Markdown (headings, listas, quiz) ganham render estruturado.
 */
function buildAgentCanvasHtml(
  agentText: string,
  title: string,
  intensity: ModelIntensity,
  isPartial: boolean,
): string {
  const safeTitle = title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  let bodyHtml: string

  if (isPartial) {
    // Durante o stream: texto progressivo cru (escapado), sem parse de Markdown incompleto
    const escaped = agentText.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    bodyHtml = `<div class="p-6 rounded-2xl bg-white/5 border border-white/10 space-y-4 backdrop-blur-md">
    <div class="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">${escaped}<span class="inline-block w-2 h-4 ml-0.5 align-middle bg-violet-400 animate-pulse rounded-sm" aria-hidden="true"></span></div>
  </div>`
  } else {
    // Ao final: converte a resposta em blocos e renderiza estrutura didática
    const blocks = convertAgentTextToBlocks(agentText)
    const parts = blocks.map((b) => {
      switch (b.type) {
        case 'heading':
          return `<h2 class="text-xl sm:text-2xl font-black text-white tracking-tight mt-6 mb-2">${esc(b.title || '')}${
            b.subtitle
              ? `<span class="block text-sm font-semibold text-violet-300 mt-1">${esc(b.subtitle)}</span>`
              : ''
          }</h2>`
        case 'list':
          return `<${b.listType === 'ordered' ? 'ol' : 'ul'} class="${
            b.listType === 'ordered' ? 'list-decimal' : 'list-disc'
          } pl-5 space-y-1.5 text-slate-200 text-sm">${(b.listItems || [])
            .map((li: string) => `<li>${esc(li)}</li>`)
            .join('')}</${b.listType === 'ordered' ? 'ol' : 'ul'}>`
        case 'quote':
          return `<blockquote class="border-l-4 border-violet-400/60 pl-4 py-2 text-slate-300 italic text-sm">${
            b.content ? esc(b.content) : ''
          }${b.quoteAuthor ? `<footer class="text-xs text-slate-400 mt-1 not-italic">— ${esc(b.quoteAuthor)}</footer>` : ''}</blockquote>`
        case 'quiz':
          return `<div class="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 space-y-2">
            <p class="text-sm font-bold text-emerald-300">❓ Questão de fixação: ${esc(b.quizTitle || '')}</p>
            <ul class="list-none space-y-1 text-xs text-slate-300">
              ${(b.quizQuestions?.[0]?.options || [])
                .map(
                  (o: { id: string; text: string }) =>
                    `<li><strong class="text-emerald-400">${esc(o.id)})</strong> ${esc(o.text)}</li>`,
                )
                .join('')}
            </ul>
            ${b.quizQuestions?.[0]?.explanation ? `<p class="text-xs text-slate-400">💡 ${esc(b.quizQuestions[0].explanation)}</p>` : ''}
          </div>`
        default:
          return `<p class="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">${esc(b.content || '')}</p>`
      }
    })
    bodyHtml = parts.join('\n')
  }

  return `<div class="max-w-4xl mx-auto p-8 rounded-3xl bg-gradient-to-br from-[#12082b] via-[#1a0f3d] to-[#0d041e] text-white shadow-2xl border border-violet-500/20 font-sans space-y-4">
  <div class="text-center space-y-3 mb-8">
    <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/20 text-violet-300 text-xs font-bold tracking-wider uppercase border border-violet-400/30">
      ★ MudarCurso MagicAuthor · Modo ${intensity}${isPartial ? ' · Gerando…' : ''}
    </span>
    <h1 class="text-3xl md:text-5xl font-black tracking-tight bg-gradient-to-r from-white via-violet-100 to-emerald-300 bg-clip-text text-transparent">
      ${safeTitle}
    </h1>
    <p class="text-slate-300 text-sm max-w-xl mx-auto">
      Conteúdo estruturado com base nas diretrizes pedagógicas e nos materiais de contexto anexados.
    </p>
  </div>

  <div class="p-6 rounded-2xl bg-white/5 border border-white/10 space-y-4 backdrop-blur-md">
    ${bodyHtml}
  </div>
</div>`
}

/** Escape mínimo para interpolar texto do agente dentro do HTML do canvas */
function esc(value: string): string {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export function MagicAuthorChatPreview({
  initialItem,
  initialPrompt,
  initialIntensity = 'Ultra',
  onBackToHome,
  onSaveLesson,
  onOpenAdvancedBlocksEditor,
  onPresentLesson,
  canCreateContent = true,
  courseTitle,
  courseSlug,
}: MagicAuthorChatPreviewProps) {
  // Título do documento no topo
  const [lessonTitle, setLessonTitle] = useState(
    initialItem?.title?.replace(/\.[^/.]+$/, '') || 'Nova Aula Interativa',
  )
  const [isEditingTitle, setIsEditingTitle] = useState(false)

  // Conteúdo gerado no Canvas
  const [activeTab, setActiveTab] = useState<'preview' | 'html' | 'files'>('preview')
  const [canvasHtml, setCanvasHtml] = useState<string>(
    initialItem?.contentHtml ||
      `<div class="max-w-4xl mx-auto p-8 rounded-3xl bg-gradient-to-br from-[#12082b] via-[#1a0f3d] to-[#0d041e] text-white shadow-2xl border border-violet-500/20 font-sans">
  <div class="text-center space-y-3 mb-10">
    <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/20 text-violet-300 text-xs font-bold tracking-wider uppercase border border-violet-400/30">
      ★ Estrutura da Aula
    </span>
    <h1 class="text-3xl md:text-5xl font-black tracking-tight bg-gradient-to-r from-white via-violet-100 to-emerald-300 bg-clip-text text-transparent">
      ${initialItem?.title?.replace(/\.[^/.]+$/, '') || 'Fundamentos & Prática Essencial'}
    </h1>
    <p class="text-slate-300 text-sm max-w-xl mx-auto">
      Utilize o chat à esquerda para orientar o refinamento dos blocos, tópicos e exercícios.
    </p>
  </div>

  <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
    <div class="p-6 rounded-2xl bg-white/5 border border-white/10 flex flex-col items-center text-center space-y-3 backdrop-blur-md">
      <div class="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-xl">🎯</div>
      <span class="text-[10px] font-black uppercase tracking-wider text-emerald-400">01</span>
      <h3 class="text-lg font-black text-white">Objetivo & Visão</h3>
      <p class="text-xs text-slate-300">Competências centrais e critérios de avaliação do módulo.</p>
    </div>

    <div class="p-6 rounded-2xl bg-white/5 border border-white/10 flex flex-col items-center text-center space-y-3 backdrop-blur-md">
      <div class="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-400/40 flex items-center justify-center text-xl">⚡</div>
      <span class="text-[10px] font-black uppercase tracking-wider text-purple-400">02</span>
      <h3 class="text-lg font-black text-white">Prática Ativa</h3>
      <p class="text-xs text-slate-300">Exercícios guiados, simulações e estudo de caso.</p>
    </div>

    <div class="p-6 rounded-2xl bg-white/5 border border-white/10 flex flex-col items-center text-center space-y-3 backdrop-blur-md">
      <div class="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-xl">💎</div>
      <span class="text-[10px] font-black uppercase tracking-wider text-amber-400">03</span>
      <h3 class="text-lg font-black text-white">Fixação</h3>
      <p class="text-xs text-slate-300">Resumos, quizzes e material complementar para download.</p>
    </div>
  </div>
</div>`,
  )

  // Chat conversacional à esquerda
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [modelIntensity, setModelIntensity] = useState<ModelIntensity>(initialIntensity)
  const [isGenerating, setIsGenerating] = useState(false)
  const [pedagogicalSystem, setPedagogicalSystem] = useState<string>(
    'Padrão MudarCurso (Método dos 5 Passos)',
  )

  // Anexos de contexto ativos para o chat
  const [contextAttachments, setContextAttachments] = useState<MagicAuthorContextAttachment[]>([])

  // Streaming progressivo no canvas: resposta parcial do agente (throttled)
  const [streamingCanvasHtml, setStreamingCanvasHtml] = useState<string | null>(null)
  const lastStreamUpdateRef = useRef(0)
  // Estado reativo da última resposta (substitui lastAgentResponseRef, que não re-renderizava)
  const [lastAgentResponse, setLastAgentResponse] = useState('')
  const lastAgentResponseRef = useRef('')
  const [hasAgentResponse, setHasAgentResponse] = useState(false)
  const [isStreamingCanvas, setIsStreamingCanvas] = useState(false)

  // Layout responsivo
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const chatBottomRef = useRef<HTMLDivElement>(null)

  // Id da conversa com o agente (memória persistida entre reaberturas do painel)
  const conversationIdRef = useRef<string>('')

  // Restaurar histórico da conversa com o agente (persistido no Segundo Cérebro)
  useEffect(() => {
    if (!canCreateContent) return
    let cancelled = false
    conversationIdRef.current = loadPersistedConversationId()
    if (!conversationIdRef.current) return
    listMagicAuthorAgentMessages(conversationIdRef.current)
      .then((history) => {
        if (!cancelled && history.length > 0) {
          setMessages(mapHistoryToChatMessages(history))
        }
      })
      .catch((err) => {
        console.warn('Não foi possível restaurar o histórico do agente:', err)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Disparar prompt inicial se houver
  useEffect(() => {
    if (initialPrompt && initialPrompt.trim() && canCreateContent) {
      void handleSendMessage(initialPrompt.trim())
    }
  }, [])

  // Rolar chat para o final ao enviar/receber mensagem
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isGenerating])

  // Adicionar anexo de contexto pedagógico
  const handleAddContextAttachment = (att: MagicAuthorContextAttachment) => {
    setContextAttachments((prev) => {
      if (prev.some((p) => p.id === att.id)) return prev
      return [...prev, att]
    })
    toast.success(`"${att.title}" adicionado ao contexto pedagógico!`)
  }

  const handleRemoveContextAttachment = (id: string) => {
    setContextAttachments((prev) => prev.filter((p) => p.id !== id))
  }

  // Cards de contexto no início da conversa (análogos à captura Genspark)
  const handleQuickContextClick = (
    type: 'pedagogico' | 'screenshot' | 'material_texto' | 'arquivo',
  ) => {
    if (type === 'pedagogico') {
      handleAddContextAttachment({
        id: 'ctx-pedagogico-' + Date.now(),
        title: 'Padrão Pedagógico do Curso',
        type: 'pedagogico',
        sizeOrSource: 'Diretriz MudarCurso',
        contentSnippet:
          'Método dos 5 Passos: Acolhimento, Fundamento Teórico, Prática Guiada, Desafio Autônomo e Síntese Avaliativa.',
      })
    } else if (type === 'material_texto') {
      const text = prompt('Cole o material ou texto-base que servirá de referência para a aula:')
      if (text && text.trim()) {
        handleAddContextAttachment({
          id: 'ctx-text-' + Date.now(),
          title: 'Material / Texto-base anexado',
          type: 'material_texto',
          sizeOrSource: `${text.length} caracteres`,
          contentSnippet: text.substring(0, 300),
        })
      }
    } else if (type === 'screenshot') {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = 'image/*'
      input.onchange = (e: any) => {
        const file = e.target.files?.[0]
        if (file) {
          handleAddContextAttachment({
            id: 'ctx-img-' + Date.now(),
            title: file.name,
            type: 'screenshot',
            sizeOrSource: `${Math.round(file.size / 1024)} KB`,
          })
        }
      }
      input.click()
    } else if (type === 'arquivo') {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.pdf,.docx,.txt,.md,.pptx'
      input.onchange = (e: any) => {
        const file = e.target.files?.[0]
        if (file) {
          handleAddContextAttachment({
            id: 'ctx-file-' + Date.now(),
            title: file.name,
            type: 'arquivo',
            sizeOrSource: `${Math.round(file.size / 1024)} KB`,
          })
        }
      }
      input.click()
    }
  }

  // Enviar mensagem conversacional para o agente nativo (streaming SSE + memória persistida)
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || chatInput).trim()
    if (!text || isGenerating) return

    if (!canCreateContent) {
      toast.error(
        'Seu perfil não tem permissão para criar aulas pelo Assistente Pedagógico do MagicAuthor.',
      )
      return
    }

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      createdAt: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      attachments: [...contextAttachments],
      modelIntensity,
    }

    setMessages((prev) => [...prev, userMsg])
    if (!textToSend) setChatInput('')
    setIsGenerating(true)

    // Mensagem de resposta em construção (streaming, blocos aparecendo aos poucos)
    const assistantId = `assist-${Date.now()}`
    setMessages((prev) => [
      ...prev,
      {
        id: assistantId,
        role: 'assistant',
        content: '',
        createdAt: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      },
    ])

    try {
      // Montar contexto pedagógico combinado (sistema + intensidade + materiais + curso/trilha)
      const contextSummary = contextAttachments
        .map(
          (a) =>
            `[Contexto Anexado: ${a.title} (${a.type}): ${a.contentSnippet || a.sizeOrSource || ''}]`,
        )
        .join('\n')

      const combinedContext = [
        `Objetivo da Aula: ${text}`,
        `Título da aula em edição: ${lessonTitle}`,
        `Sistema Pedagógico Selecionado: ${pedagogicalSystem}`,
        `Intensidade de Modelagem: ${modelIntensity}`,
        courseTitle ? `Curso/Trilha: ${courseTitle}` : '',
        courseSlug ? `Identificador do curso: ${courseSlug}` : '',
        contextSummary ? `Materiais de Contexto:\n${contextSummary}` : '',
        'Formato de saída esperado: aula rica e didática em Markdown (títulos com #, listas e parágrafos curtos), seguindo o sistema pedagógico selecionado. Quando fizer sentido, inclua ao final uma questão de fixação em bloco JSON no formato {"quiz": [{"statement": "...", "options": [{"id": "a", "text": "..."}], "correct_option": "a", "explanation": "..."}]}.',
      ]
        .filter(Boolean)
        .join('\n')

      const fullText = await streamMagicAuthorAgentChat({
        message: text,
        context: combinedContext,
        modelIntensity,
        pedagogicalSystem,
        courseTitle,
        courseSlug,
        onDelta: (full) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, content: full } : m)),
          )
          // Canvas cresce progressivamente durante o stream (throttle ~250ms)
          setIsStreamingCanvas(true)
          const now = Date.now()
          if (now - lastStreamUpdateRef.current >= 250) {
            lastStreamUpdateRef.current = now
            setStreamingCanvasHtml(buildAgentCanvasHtml(full, lessonTitle, modelIntensity, true))
          }
        },
      })

      // Versão final do canvas com o texto completo (blocos convertidos do Markdown)
      if (fullText) {
        setCanvasHtml(buildAgentCanvasHtml(fullText, lessonTitle, modelIntensity, false))
        lastAgentResponseRef.current = fullText
        setLastAgentResponse(fullText)
        setHasAgentResponse(true)
      }
      setStreamingCanvasHtml(null)
      setIsStreamingCanvas(false)

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content:
                  m.content ||
                  'Não consegui gerar conteúdo para este pedido. Tente reformular a instrução.',
              }
            : m,
        ),
      )
      toast.success('Resposta do Assistente Pedagógico gerada em streaming!')
    } catch (err: any) {
      // Remove a bolha vazia e avisa o erro real
      setMessages((prev) => prev.filter((m) => m.id !== assistantId))
      toast.error('Erro na conversa com o agente: ' + (err?.message || 'tente novamente.'))
    } finally {
      setIsGenerating(false)
    }
  }

  // "Aplicar ao editor": converte a última resposta do agente em MagicAuthorBlock[]
  const handleApplyToEditor = () => {
    if (!canCreateContent) {
      toast.error('Seu perfil não tem permissão para aplicar conteúdo gerado pelo agente.')
      return
    }
    const response = lastAgentResponse
    if (!response || !response.trim()) {
      toast.info('Gere uma aula pelo chat antes de aplicar ao editor.')
      return
    }
    if (!canCreateContent) {
      toast.error('Seu perfil não tem permissão para aplicar conteúdo gerado pelo agente.')
      return
    }
    const blocks = convertAgentTextToBlocks(response)
    if (blocks.length === 0) {
      toast.error(
        'A resposta atual não gerou blocos reconhecíveis. Peça uma reformulação ao agente.',
      )
      return
    }
    const withIds = blocks.map((b) => ({ ...b, id: b.id || generateBlockId() }))
    onSaveLesson(lessonTitle, canvasHtml, withIds)
    toast.success(`${withIds.length} bloco(s) da aula aplicados ao editor MagicAuthor!`)
  }

  // Baixar aula como arquivo HTML
  const handleDownloadHtml = () => {
    const blob = new Blob([canvasHtml], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${lessonTitle.toLowerCase().replace(/\s+/g, '-')}.html`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Download do arquivo de aula concluído!')
  }

  // Salvar aula no sistema
  const handleSave = () => {
    if (!canCreateContent) {
      toast.error('Seu perfil não tem permissão para salvar aulas criadas pelo agente.')
      return
    }
    onSaveLesson(lessonTitle, canvasHtml)
    toast.success('Aula salva com sucesso!')
  }

  return (
    <div className="flex flex-col h-full min-h-[85vh] bg-background">
      {/* HEADER SUPERIOR (Genspark Segundo Cérebro Style) */}
      <header className="h-14 border-b border-border px-4 flex items-center justify-between gap-3 bg-card shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBackToHome}
            className="h-8 px-2 text-xs font-bold gap-1 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Segundo Cérebro</span>
          </Button>

          <div className="h-4 w-px bg-border" />

          {/* Nome editável da aula análogo ao título com lápis da captura */}
          <div className="flex items-center gap-1.5 truncate">
            {isEditingTitle ? (
              <Input
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                onBlur={() => setIsEditingTitle(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setIsEditingTitle(false)
                }}
                autoFocus
                className="h-7 text-xs font-black max-w-xs"
              />
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingTitle(true)}
                className="group flex items-center gap-1.5 text-xs sm:text-sm font-black text-foreground hover:text-violet-600 transition-colors truncate"
              >
                <span className="truncate">{lessonTitle}</span>
                <Edit3 className="w-3 h-3 text-muted-foreground opacity-60 group-hover:opacity-100" />
              </button>
            )}
          </div>
        </div>

        {/* Ações da direita: Partilhar, Apresentar, Construir, Download, Salvar */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {onPresentLesson && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onPresentLesson(lessonTitle, canvasHtml)}
              className="h-8 px-2.5 text-xs font-bold gap-1.5 rounded-xl border-border hover:bg-muted"
            >
              <Play className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">Apresentar</span>
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              if (onOpenAdvancedBlocksEditor) {
                onOpenAdvancedBlocksEditor([])
              } else {
                toast.info('Modo de edição em blocos acionado.')
              }
            }}
            className="h-8 px-2.5 text-xs font-bold gap-1.5 rounded-xl border-border hover:bg-muted"
          >
            <Hammer className="w-3.5 h-3.5 text-violet-600" />
            <span className="hidden sm:inline">Construir</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDownloadHtml}
            className="h-8 px-2.5 text-xs font-bold gap-1.5 rounded-xl border-border hover:bg-muted"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            <span className="hidden md:inline">Download</span>
          </Button>

          {hasAgentResponse && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleApplyToEditor}
              disabled={!canCreateContent}
              className="h-8 px-2.5 text-xs font-bold gap-1.5 rounded-xl border-emerald-500/50 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Aplicar ao editor</span>
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={!canCreateContent}
            className="h-8 px-3.5 text-xs font-black bg-gradient-to-r from-violet-600 to-indigo-600 hover:opacity-95 text-white shadow-xs rounded-xl"
          >
            Salvar Aula
          </Button>

          {!canCreateContent && (
            <div className="hidden xl:flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
              <Lock className="w-3 h-3" />
              <span>Somente leitura</span>
            </div>
          )}
        </div>
      </header>

      {/* ÁREA PRINCIPAL COM DUAS COLUNAS (CHAT À ESQUERDA + CANVAS À DIREITA) */}
      <div className="flex-1 flex overflow-hidden">
        {/* COLUNA ESQUERDA: CHAT CONVERSACIONAL */}
        <div
          className={`${
            sidebarOpen ? 'w-full lg:w-[420px] xl:w-[460px]' : 'w-0 hidden'
          } border-r border-border flex flex-col bg-card/60 shrink-0 transition-all duration-300 relative`}
        >
          {/* Topo do Chat */}
          <div className="p-3 border-b border-border flex items-center justify-between text-xs font-bold text-muted-foreground bg-card">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-violet-600" />
              <span className="text-foreground">Assistente Pedagógico MagicAuthor</span>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 rounded-md hover:bg-muted text-muted-foreground"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          {/* Área de Mensagens / Contexto Inicial */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {!canCreateContent ? (
              <div className="pt-6">
                <EmptyState
                  icon={<Lock className="h-5 w-5" />}
                  title="Criação por IA restrita"
                  description="A criação de aulas pelo Assistente Pedagógico do MagicAuthor (Segundo Cérebro) é exclusiva para quem pode criar conteúdo. Fale com um administrador para liberar seu acesso."
                />
              </div>
            ) : messages.length === 0 ? (
              /* Estado Inicial Exato da Segunda Captura */
              <div className="space-y-5 animate-in fade-in duration-300">
                <div className="space-y-1 pt-2">
                  <h2 className="text-2xl font-black text-foreground tracking-tight">
                    Comece com contexto
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Aulas baseadas em contexto real ficam melhores e mais alinhadas à sua turma.
                  </p>
                </div>

                {/* 4 Cards de Contexto Adaptados da Captura */}
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => handleQuickContextClick('pedagogico')}
                    className="w-full p-3 rounded-2xl border border-border/80 hover:border-violet-400 bg-background hover:bg-violet-50/40 dark:hover:bg-violet-950/20 text-left flex items-center gap-3 transition-all group"
                  >
                    <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600 flex items-center justify-center shrink-0">
                      <FileCode className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-black text-foreground group-hover:text-violet-600">
                        Padrão pedagógico do curso
                      </h4>
                      <p className="text-[11px] text-muted-foreground">
                        Método dos 5 Passos e diretrizes MudarCurso
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickContextClick('screenshot')}
                    className="w-full p-3 rounded-2xl border border-border/80 hover:border-violet-400 bg-background hover:bg-violet-50/40 dark:hover:bg-violet-950/20 text-left flex items-center gap-3 transition-all group"
                  >
                    <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-700 flex items-center justify-center shrink-0">
                      <ImageIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-black text-foreground group-hover:text-violet-600">
                        Adicionar captura de tela
                      </h4>
                      <p className="text-[11px] text-muted-foreground">
                        Exemplo visual de slide, gráfico ou tela do app
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickContextClick('material_texto')}
                    className="w-full p-3 rounded-2xl border border-border/80 hover:border-violet-400 bg-background hover:bg-violet-50/40 dark:hover:bg-violet-950/20 text-left flex items-center gap-3 transition-all group"
                  >
                    <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-600 flex items-center justify-center shrink-0">
                      <Code2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-black text-foreground group-hover:text-violet-600">
                        Anexar material / texto-base
                      </h4>
                      <p className="text-[11px] text-muted-foreground">
                        Cole apostila, transcrição ou referências
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickContextClick('arquivo')}
                    className="w-full p-3 rounded-2xl border border-dashed border-border/80 hover:border-violet-400 bg-background hover:bg-violet-50/40 dark:hover:bg-violet-950/20 text-left flex items-center gap-3 transition-all group"
                  >
                    <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center shrink-0">
                      <Paperclip className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-black text-foreground group-hover:text-violet-600">
                        Arraste um arquivo (PDF / DOCX)
                      </h4>
                      <p className="text-[11px] text-muted-foreground">
                        Ou clique para buscar do seu computador
                      </p>
                    </div>
                  </button>
                </div>

                {/* Seletor de Conectores Rápidos */}
                <div className="pt-2">
                  <MagicAuthorConnectorsBar
                    compact
                    onAttachContext={handleAddContextAttachment}
                    attachedContexts={contextAttachments}
                    onRemoveContext={handleRemoveContextAttachment}
                  />
                </div>
              </div>
            ) : (
              /* Histórico de Mensagens Conversacionais */
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col space-y-1.5 ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground px-1">
                    {m.role === 'user' ? (
                      <>
                        <span>Você</span>
                        <User className="w-3 h-3 text-violet-600" />
                      </>
                    ) : (
                      <>
                        <Bot className="w-3 h-3 text-violet-600" />
                        <span className="font-bold text-violet-600">MagicAuthor IA</span>
                      </>
                    )}
                    <span>· {m.createdAt}</span>
                  </div>

                  <div
                    className={`p-3.5 rounded-2xl text-xs leading-relaxed max-w-[90%] shadow-2xs ${
                      m.role === 'user'
                        ? 'bg-violet-600 text-white rounded-br-xs'
                        : 'bg-card border border-border text-foreground rounded-bl-xs'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{m.content}</p>

                    {m.attachments && m.attachments.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-white/20 flex flex-wrap gap-1">
                        {m.attachments.map((att) => (
                          <span
                            key={att.id}
                            className="text-[10px] px-2 py-0.5 rounded-full bg-white/20 text-white font-medium"
                          >
                            📎 {att.title}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}

            {isGenerating && (
              <div className="flex items-center gap-2 p-3.5 rounded-2xl bg-muted/60 text-xs text-muted-foreground animate-pulse">
                <Loader2 className="w-4 h-4 animate-spin text-violet-600" />
                <span>Construindo aula com o modelo {modelIntensity}...</span>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          {/* RODAPÉ DO CHAT EXATO DA SEGUNDA CAPTURA */}
          <div className="p-3 border-t border-border bg-card space-y-2 shrink-0">
            {/* Pill de contexto ativo acima do input */}
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1.5 truncate">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-semibold truncate">
                  {contextAttachments.length > 0
                    ? `${contextAttachments.length} contexto(s) ativos`
                    : 'Modo Conversacional Ativo'}
                </span>
              </span>
              <button
                type="button"
                onClick={() => handleQuickContextClick('pedagogico')}
                className="text-violet-600 font-bold hover:underline shrink-0"
              >
                + Contexto
              </button>
            </div>

            {/* Input e botões estilo segunda captura */}
            {!canCreateContent ? (
              <div className="text-center text-[11px] text-muted-foreground border-t border-border pt-3 flex items-center justify-center gap-1.5">
                <Lock className="w-3 h-3" />
                <span>Somente leitura — seu perfil não pode criar conteúdo por IA.</span>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  void handleSendMessage()
                }}
                className="space-y-2"
              >
                <div className="relative rounded-2xl border border-border bg-background focus-within:border-violet-500 p-2 transition-colors">
                  <textarea
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault()
                        void handleSendMessage()
                      }
                    }}
                    placeholder="Descreva o que você quer criar..."
                    rows={2}
                    className="w-full text-xs bg-transparent border-0 focus:outline-hidden focus:ring-0 resize-none text-foreground placeholder:text-muted-foreground"
                  />

                  <div className="flex items-center justify-between pt-1 border-t border-border/50">
                    <div className="flex items-center gap-1.5">
                      {/* Botão de Anexo "+" */}
                      <button
                        type="button"
                        onClick={() => handleQuickContextClick('arquivo')}
                        className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                        title="Anexar arquivo"
                      >
                        <Paperclip className="w-3.5 h-3.5" />
                      </button>

                      {/* Seletor "Ultra ˅" */}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            className="flex items-center gap-1 px-2 py-0.5 rounded-lg border border-border text-[11px] font-bold text-foreground hover:bg-muted"
                          >
                            <Sparkles className="w-3 h-3 text-violet-600" />
                            <span>{modelIntensity}</span>
                            <ChevronDown className="w-2.5 h-2.5 text-muted-foreground" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-40 text-xs">
                          <DropdownMenuItem onClick={() => setModelIntensity('Padrão')}>
                            Padrão
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setModelIntensity('Rápido')}>
                            Rápido
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setModelIntensity('Pro')}>
                            Pro
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setModelIntensity('Ultra')}>
                            <span className="font-bold text-violet-600">Ultra (Recomendado)</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>

                      {/* Seletor de Sistema Pedagógico */}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-lg border border-border text-[11px] text-muted-foreground hover:text-foreground max-w-[130px] truncate"
                          >
                            <Layers className="w-3 h-3 text-muted-foreground" />
                            <span className="truncate">Sistema pedagógico</span>
                            <ChevronDown className="w-2.5 h-2.5" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-64 text-xs">
                          <DropdownMenuItem
                            onClick={() =>
                              setPedagogicalSystem('Padrão MudarCurso (Método dos 5 Passos)')
                            }
                          >
                            Método dos 5 Passos (Oficial)
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() =>
                              setPedagogicalSystem('Microlearning & Pílulas de Conhecimento')
                            }
                          >
                            Microlearning (Aulas Curtas)
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() =>
                              setPedagogicalSystem('Flipped Classroom / Sala Invertida')
                            }
                          >
                            Sala Invertida (Debates)
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    <Button
                      type="submit"
                      size="sm"
                      disabled={!chatInput.trim() || isGenerating || !canCreateContent}
                      className="h-7 w-7 p-0 rounded-lg bg-violet-600 hover:bg-violet-700 text-white shrink-0"
                    >
                      {isGenerating ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                    </Button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* BOTÃO FLUTUANTE PARA ABRIR CHAT NO MOBILE SE FECHADO */}
        {!sidebarOpen && (
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="absolute left-2 top-16 z-30 p-2 rounded-xl bg-card border border-border text-foreground shadow-md hover:bg-muted"
            title="Abrir Chat"
          >
            <PanelLeft className="w-4 h-4 text-violet-600" />
          </button>
        )}

        {/* COLUNA DIREITA: PREVIEW AO VIVO DA AULA (CANVAS ESTILO GENSPARK) */}
        <div className="flex-1 flex flex-col min-w-0 bg-slate-950 overflow-hidden relative">
          {/* Barra de Ferramentas do Canvas (Abas Arquivos / aula.html + Zoom/Ajustes) */}
          <div className="h-11 border-b border-white/10 px-4 flex items-center justify-between text-xs bg-[#110c24] text-slate-300 shrink-0">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('files')}
                className={`px-3 py-1 rounded-lg font-semibold transition-colors flex items-center gap-1.5 ${
                  activeTab === 'files' ? 'bg-white/10 text-white' : 'hover:text-white'
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
                <span>Arquivos da Aula</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                className={`px-3 py-1 rounded-lg font-semibold transition-colors flex items-center gap-1.5 ${
                  activeTab === 'preview'
                    ? 'bg-white/10 text-white border-b-2 border-violet-400'
                    : 'hover:text-white'
                }`}
              >
                <FileCode className="w-3.5 h-3.5 text-violet-400" />
                <span>aula.html</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('html')}
                className={`hidden sm:flex px-3 py-1 rounded-lg font-semibold transition-colors items-center gap-1.5 ${
                  activeTab === 'html' ? 'bg-white/10 text-white' : 'hover:text-white'
                }`}
              >
                <Code2 className="w-3.5 h-3.5 text-blue-400" />
                <span>Código-fonte</span>
              </button>
            </div>

            {/* Ações secundárias do canvas da captura: Comentário, Editar, Desenhar, 100% */}
            <div className="flex items-center gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  toast.info('Comentários de revisão pedagógica habilitados.')
                }}
                className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
              >
                <MessageSquare className="w-3 h-3" />
                <span>Comentário</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const newCode = prompt('Editar HTML diretamente:', canvasHtml)
                  if (newCode !== null) setCanvasHtml(newCode)
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
              >
                <Edit3 className="w-3 h-3" />
                <span>Editar</span>
              </button>

              <span className="text-slate-400 pl-1 font-mono">100%</span>
            </div>
          </div>

          {/* Área do Conteúdo Renderizado (Canvas) */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex items-start justify-center bg-radial from-[#1e133d] to-[#0a0518]">
            {activeTab === 'preview' && (
              <div className="w-full max-w-4xl animate-in zoom-in-95 duration-200">
                {isStreamingCanvas && streamingCanvasHtml ? (
                  <div
                    className="lesson-live-canvas"
                    dangerouslySetInnerHTML={{ __html: streamingCanvasHtml }}
                  />
                ) : (
                  <div
                    className="lesson-live-canvas"
                    dangerouslySetInnerHTML={{ __html: canvasHtml }}
                  />
                )}
              </div>
            )}
            {activeTab === 'html' && (
              <div className="w-full max-w-4xl p-4 rounded-2xl bg-black/80 border border-white/10 font-mono text-xs text-emerald-400 overflow-x-auto">
                <pre>{canvasHtml}</pre>
              </div>
            )}

            {activeTab === 'files' && (
              <div className="w-full max-w-2xl p-6 rounded-2xl bg-white/5 border border-white/10 text-slate-200 space-y-4">
                <h3 className="text-sm font-black text-white">Arquivos Gerados para esta Aula</h3>
                <div className="space-y-2 text-xs">
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <FileCode className="w-4 h-4 text-violet-400" />
                      <strong>aula.html</strong> (Renderizador Visual)
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={handleDownloadHtml}
                      className="h-6 text-[11px]"
                    >
                      Baixar
                    </Button>
                  </div>
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-400" />
                      <strong>roteiro-pedagogico.md</strong> (Guia do Professor)
                    </span>
                    <span className="text-[10px] text-slate-400">Gerado</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
