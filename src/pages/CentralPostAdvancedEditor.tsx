import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  Eye,
  Search,
  Undo2,
  Redo2,
  MessageSquare,
  Link2,
  Save,
  ArrowUpDown,
  Sparkles,
  ChevronRight,
  Maximize2,
  Droplet,
  Layers,
  Square,
  Anchor,
  X,
  RefreshCw,
  Plus,
  GripVertical,
  Type,
  ExternalLink,
  Settings,
  Share2,
  Trash2,
  FileSpreadsheet,
  LayoutTemplate,
  Bot,
  CheckCircle2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import { AccessDenied } from '@/components/common/AccessDenied'
import {
  getCentralPostById,
  saveCentralPost,
  DEFAULT_POST_STYLES,
  DEFAULT_PARAGRAPH_STYLES,
  INITIAL_POST_BLOCKS,
  type CentralPost,
  type CentralPostStyles,
  type CentralParagraphStyles,
  type CentralBlock,
  type CentralBlockType,
} from '@/services/centralNewsletterService'
import { listCentralAdOffers, type CentralAdOffer } from '@/services/centralAdNetworkService'
import { CentralSlashMenu } from '@/components/central/CentralSlashMenu'
import { CentralBlockContextMenu } from '@/components/central/CentralBlockContextMenu'
import { CentralInteractiveBlock } from '@/components/central/CentralInteractiveBlock'
import { CentralParagraphStylePanel } from '@/components/central/CentralParagraphStylePanel'
import { CentralPostImportModal } from '@/components/central/CentralPostImportModal'
import { CentralPostShareModal } from '@/components/central/CentralPostShareModal'
import { BlockInsertMenu } from '@/components/central/BlockInsertMenu'
import {
  PostAdvancedConfigModal,
  type PostAdvancedConfigData,
} from '@/components/central/PostAdvancedConfigModal'
import { MagicAuthorPreviewModal } from '@/components/classroom/MagicAuthorPreviewModal'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

export default function CentralPostAdvancedEditor() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const permissions = getUserPermissions(user)
  // Edição avançada liberada para QUALQUER perfil que já pode editar conteúdo
  // (autor/admin) e SEMPRE para o admin master, independente de canCreateContent.
  const canUseAdvancedEditor = permissions.canCreateContent || permissions.isAdminMaster

  // Estados do Post
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [post, setPost] = useState<Partial<CentralPost>>({
    title: 'New post',
    subtitle: 'Adicionar legenda...',
    status: 'rascunho',
    words_count: 662,
    preview_text: '',
    canvas_bg_color: '#6B03ED',
    post_bg_color: '#F8EAFF',
    border_color: '#6B03ED',
    margin_px: 51,
    margin_mode: 'individual',
    padding_px: 30,
    padding_mode: 'all',
    border_radius_px: 10,
    border_width_px: 0,
    advanced_styles: {
      ...DEFAULT_POST_STYLES,
      paragraphStyles: DEFAULT_PARAGRAPH_STYLES,
      blocks: INITIAL_POST_BLOCKS,
    },
  })

  // Blocos estruturados do post
  const [blocks, setBlocks] = useState<CentralBlock[]>(INITIAL_POST_BLOCKS)

  // Histórico de Undo / Redo
  const [history, setHistory] = useState<CentralBlock[][]>([INITIAL_POST_BLOCKS])
  const [historyIndex, setHistoryIndex] = useState(0)

  // Bloco selecionado para edição de parágrafo / estilos
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>('block-p-1')

  // Alternador da barra lateral de estilo: 'post' (Estilo > Post) ou 'paragraph' (Estilo > Postagem > Parágrafo)
  const [styleTab, setStyleTab] = useState<'post' | 'paragraph'>('paragraph')

  // Alternância de modo de visualização do canvas: 'email' | 'web'
  const [previewMode, setPreviewMode] = useState<'email' | 'web'>('email')

  // Seções colapsáveis do painel de estilo à direita (Preencher, Espaçamento, Contorno)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    preencher: true,
    espacamento: true,
    contorno: true,
  })

  // Modais de ferramentas avançadas (Frente 3)
  const [clearDialogOpen, setClearDialogOpen] = useState(false)
  const [modelsDialogOpen, setModelsDialogOpen] = useState(false)
  const [csvDialogOpen, setCsvDialogOpen] = useState(false)
  const [csvRows, setCsvRows] = useState<Array<Record<string, string>>>([])
  const [csvHeaders, setCsvHeaders] = useState<string[]>([])
  const [csvFileName, setCsvFileName] = useState('')
  const [generatingDonnaCta, setGeneratingDonnaCta] = useState(false)
  const [manualCtaInput, setManualCtaInput] = useState('')
  const [ctaModalOpen, setCtaModalOpen] = useState(false)
  const [lastGeneratedCta, setLastGeneratedCta] = useState<{
    text: string
    subtitle?: string
  } | null>(null)

  // Banner superior de anúncio dentro do canvas (fiel à captura 1: "Ganhe dinheiro com esta newsletter!")
  const [showAdBanner, setShowAdBanner] = useState(true)
  const [adOffers, setAdOffers] = useState<CentralAdOffer[]>([])

  // Modal de compartilhamento Web & WhatsApp ao publicar
  const [shareModalOpen, setShareModalOpen] = useState(false)
  const [advancedConfigOpen, setAdvancedConfigOpen] = useState(false)
  const [studentPreviewOpen, setStudentPreviewOpen] = useState(false)
  const [importModalOpen, setImportModalOpen] = useState(false)

  // Modal / painel lateral colapsado ou aberto (fechado por padrão no mobile)
  const [sidebarOpen, setSidebarOpen] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 1024,
  )

  // Menu Slash "/" estado
  const [slashMenuOpen, setSlashMenuOpen] = useState(false)
  const [slashInsertIndex, setSlashInsertIndex] = useState<number | null>(null)
  const [slashSearch, setSlashSearch] = useState('')

  // Menu de Contexto do Bloco (Handle dos 6 pontinhos)
  const [contextMenuBlockId, setContextMenuBlockId] = useState<string | null>(null)
  const [contextMenuPos, setContextMenuPos] = useState<{ x: number; y: number } | null>(null)

  // Referência do container do editor
  const editorContainerRef = useRef<HTMLDivElement>(null)

  // Autosave do painel de estilo (corrige bug 0.0.283: mudanças de Estilo não eram salvas)
  const dirtyRef = useRef(false)
  const [autoSavedAt, setAutoSavedAt] = useState<string | null>(null)

  // Função utilitária para atualizar blocos e empurrar estado no histórico de Undo/Redo
  const updateBlocksWithHistory = useCallback(
    (updater: CentralBlock[] | ((prev: CentralBlock[]) => CentralBlock[]), addToHistory = true) => {
      dirtyRef.current = true
      setBlocks((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater
        if (addToHistory) {
          setHistory((currHist) => {
            const cut = currHist.slice(0, historyIndex + 1)
            return [...cut, next]
          })
          setHistoryIndex((prevIdx) => prevIdx + 1)
        }
        return next
      })
    },
    [historyIndex],
  )

  const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
      const prevIdx = historyIndex - 1
      const prevBlocks = history[prevIdx]
      if (prevBlocks) {
        setBlocks(prevBlocks)
        setHistoryIndex(prevIdx)
        toast.info('Alteração desfeita.')
      }
    } else {
      toast.info('Não há mais alterações para desfazer.')
    }
  }, [history, historyIndex])

  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const nextIdx = historyIndex + 1
      const nextBlocks = history[nextIdx]
      if (nextBlocks) {
        setBlocks(nextBlocks)
        setHistoryIndex(nextIdx)
        toast.info('Alteração refeita.')
      }
    } else {
      toast.info('Não há mais alterações para refazer.')
    }
  }, [history, historyIndex])

  // Atalhos de teclado globais Ctrl+Z / Ctrl+Shift+Z / Cmd+Z / Cmd+Shift+Z
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Se o foco estiver em um input de texto padrão sem ser inline block, permitir navegação nativa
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
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'y' && !isMac) {
        e.preventDefault()
        handleRedo()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleUndo, handleRedo])

  // Carregar post existente ou novo
  // (carregamento não depende de permissão: hooks ficam acima de qualquer early-return)
  useEffect(() => {
    let isMounted = true
    async function loadPost() {
      try {
        setLoading(true)
        if (id && id !== 'novo') {
          const loaded = await getCentralPostById(id)
          if (loaded && isMounted) {
            setPost(loaded)
            const loadedBlocks =
              loaded.advanced_styles?.blocks && loaded.advanced_styles.blocks.length > 0
                ? loaded.advanced_styles.blocks
                : INITIAL_POST_BLOCKS
            setBlocks(loadedBlocks)
            setHistory([loadedBlocks])
            setHistoryIndex(0)
            if (loadedBlocks[0]?.id) {
              setSelectedBlockId(loadedBlocks[0].id)
            }
          }
        } else if (isMounted) {
          // Reset para estado inicial limpo de novo post
          setPost({
            title: '',
            subtitle: '',
            status: 'rascunho',
            words_count: 0,
            preview_text: '',
            canvas_bg_color: DEFAULT_POST_STYLES.canvasBg,
            post_bg_color: DEFAULT_POST_STYLES.postBg,
            border_color: DEFAULT_POST_STYLES.borderColor,
            margin_px: DEFAULT_POST_STYLES.margin,
            margin_mode: DEFAULT_POST_STYLES.marginMode,
            padding_px: DEFAULT_POST_STYLES.padding,
            padding_mode: DEFAULT_POST_STYLES.paddingMode,
            border_radius_px: DEFAULT_POST_STYLES.borderRadius,
            border_width_px: DEFAULT_POST_STYLES.borderWidth,
            advanced_styles: {
              ...DEFAULT_POST_STYLES,
              paragraphStyles: DEFAULT_PARAGRAPH_STYLES,
              blocks: INITIAL_POST_BLOCKS,
            },
          })
          setBlocks(INITIAL_POST_BLOCKS)
          setHistory([INITIAL_POST_BLOCKS])
          setHistoryIndex(0)
          setSelectedBlockId(INITIAL_POST_BLOCKS[0]?.id || null)
        }
        const offers = await listCentralAdOffers()
        if (isMounted) setAdOffers(offers)
      } catch (err) {
        console.error('Erro ao carregar post:', err)
        toast.error('Erro ao carregar post para edição.')
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    loadPost()
    return () => {
      isMounted = false
    }
  }, [id])

  // Mantém post.advanced_styles.blocks sincronizado com o estado `blocks`
  // e dispara o autosave com debounce (1,2s). Ambos os hooks ficam ANTES do
  // early-return de permissão para nunca violar rules-of-hooks.
  useEffect(() => {
    if (loading) return
    setPost((prev) => {
      if (prev.advanced_styles?.blocks === blocks) return prev
      return { ...prev, advanced_styles: { ...prev.advanced_styles, blocks } }
    })
  }, [blocks, loading])

  useEffect(() => {
    if (loading) return
    if (!id || id === 'novo') return
    if (!dirtyRef.current) return
    const t = setTimeout(async () => {
      if (!dirtyRef.current) return
      dirtyRef.current = false
      try {
        await handleSave(undefined, undefined, true)
        setAutoSavedAt(
          new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        )
      } catch {
        dirtyRef.current = true
      }
    }, 1200)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post, blocks, loading, id])

  if (!canUseAdvancedEditor) {
    return (
      <AccessDenied
        title="Acesso Restrito — Editor Avançado"
        description="Esta ferramenta de edição avançada é exclusiva para autores e administradores de conteúdo."
        requiredRole="Professor / Admin"
        allowedRoles={['professor', 'admin_master']}
        backUrl="/comunidade/central"
        backLabel="Voltar para a Central"
      />
    )
  }

  // Estilos em tempo real do Post
  const currentStyles: CentralPostStyles = {
    canvasBg: post.canvas_bg_color || DEFAULT_POST_STYLES.canvasBg,
    postBg: post.post_bg_color || DEFAULT_POST_STYLES.postBg,
    borderColor: post.border_color || DEFAULT_POST_STYLES.borderColor,
    margin: post.margin_px ?? DEFAULT_POST_STYLES.margin,
    marginMode: post.margin_mode || DEFAULT_POST_STYLES.marginMode,
    padding: post.padding_px ?? DEFAULT_POST_STYLES.padding,
    paddingMode: post.padding_mode || DEFAULT_POST_STYLES.paddingMode,
    borderRadius: post.border_radius_px ?? DEFAULT_POST_STYLES.borderRadius,
    borderWidth: post.border_width_px ?? DEFAULT_POST_STYLES.borderWidth,
    fontFamily: post.advanced_styles?.fontFamily || 'Inter',
    textColor: post.advanced_styles?.textColor || '#1f1035',
    paragraphStyles: post.advanced_styles?.paragraphStyles || DEFAULT_PARAGRAPH_STYLES,
    blockStyles: post.advanced_styles?.blockStyles || {},
  }

  // Estilos do parágrafo ativo / global
  const activeBlock = blocks.find((b) => b.id === selectedBlockId)
  const paragraphStyles: CentralParagraphStyles = {
    ...DEFAULT_PARAGRAPH_STYLES,
    ...(currentStyles.paragraphStyles || {}),
    ...(activeBlock?.styles || {}),
  }

  // Manipulador de estilo de post
  const updateStyle = (key: keyof CentralPostStyles, value: any) => {
    dirtyRef.current = true
    setPost((prev) => {
      const updatedStyles: CentralPostStyles = {
        ...currentStyles,
        [key]: value,
      }
      return {
        ...prev,
        canvas_bg_color: updatedStyles.canvasBg,
        post_bg_color: updatedStyles.postBg,
        border_color: updatedStyles.borderColor,
        margin_px: updatedStyles.margin,
        margin_mode: updatedStyles.marginMode,
        padding_px: updatedStyles.padding,
        padding_mode: updatedStyles.paddingMode,
        border_radius_px: updatedStyles.borderRadius,
        border_width_px: updatedStyles.borderWidth,
        // NÃO sobrescreve blocks com valor stale: o efeito de sincronização mantém
        // post.advanced_styles.blocks sempre igual ao estado `blocks` (fonte da verdade)
        advanced_styles: {
          ...prev.advanced_styles,
          ...updatedStyles,
          blocks: prev.advanced_styles?.blocks,
        },
      }
    })
  }

  // Manipulador de estilo de parágrafo (aplica ao bloco selecionado e ao post)
  const updateParagraphStyle = (key: keyof CentralParagraphStyles, value: any) => {
    dirtyRef.current = true
    const updatedP = {
      ...paragraphStyles,
      [key]: value,
    }

    // Se temos um bloco selecionado, guarda no bloco também
    if (selectedBlockId) {
      updateBlocksWithHistory((prev) =>
        prev.map((b) =>
          b.id === selectedBlockId ? { ...b, styles: { ...(b.styles || {}), [key]: value } } : b,
        ),
      )
    }

    setPost((prev) => ({
      ...prev,
      advanced_styles: {
        ...prev.advanced_styles,
        paragraphStyles: updatedP,
        blocks: prev.advanced_styles?.blocks,
      },
    }))
  }

  // Adicionar novo bloco a partir do menu Slash
  const handleInsertBlockFromSlash = (type: CentralBlockType) => {
    const newId = `block-${Date.now()}`
    let newBlock: CentralBlock

    switch (type) {
      case 'poll':
        newBlock = {
          id: newId,
          type: 'poll',
          content: 'Qual assunto você quer ver na próxima edição?',
          meta: {
            question: 'Qual assunto você quer ver na próxima edição?',
            options: [
              { id: 'opt-1', text: 'Inteligência Artificial e Produtividade', votes: 45 },
              { id: 'opt-2', text: 'Carreiras Tech e Concursos', votes: 72 },
              { id: 'opt-3', text: 'Redação 1000 e Atualidades', votes: 31 },
            ],
          },
          styles: { ...paragraphStyles },
        }
        break
      case 'header_block':
        newBlock = {
          id: newId,
          type: 'header_block',
          content: 'SUCESSO EXIGE UM PLANO APLICADO',
          meta: {
            subtitle: 'Boletim oficial com orientações práticas para sua carreira e estudos.',
            badgeText: 'Boletim Oficial MudarCurso',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        }
        break
      case 'footer_newsletter':
        newBlock = {
          id: newId,
          type: 'footer_newsletter',
          content: 'SUCESSO EXIGE UM PLANO APLICADO',
          meta: {
            headline: 'SUCESSO EXIGE UM PLANO APLICADO',
            navLinks: [
              { label: 'ANUNCIE', url: 'https://mudarcurso.com.br/anuncie' },
              { label: 'APRENDA', url: 'https://mudarcurso.com.br/catalogo' },
              { label: 'INVESTA', url: 'https://mudarcurso.com.br/carreiras' },
              { label: 'COMPRE', url: 'https://mudarcurso.com.br/checkout' },
            ],
            copyrightText: '© 2026 MudarCurso.com.br',
            addressLine1: 'Rua Guaporé, 5333',
            addressLine2: 'Rolim de Moura, RO 76940-000, Brazil',
          },
          styles: { ...paragraphStyles },
        }
        break
      case 'heading':
        newBlock = {
          id: newId,
          type: 'heading',
          content: 'Novo Título da Seção',
          styles: { ...paragraphStyles, fontSizePx: 24, fontWeight: 'bold' },
        }
        break
      case 'subtitle':
        newBlock = {
          id: newId,
          type: 'subtitle',
          content: 'Subtítulo da Seção',
          styles: { ...paragraphStyles, fontSizePx: 18, fontWeight: 'medium' },
        }
        break
      case 'divider':
        newBlock = {
          id: newId,
          type: 'divider',
          content: '',
          styles: { ...paragraphStyles },
        }
        break
      case 'callout':
        newBlock = {
          id: newId,
          type: 'callout',
          content:
            'Dica estratégica: aplique o conceito hoje mesmo para fixar o aprendizado na prática.',
          styles: { ...paragraphStyles },
        }
        break
      case 'cta_button':
        newBlock = {
          id: newId,
          type: 'cta_button',
          content: 'Acessar Treinamento Prático',
          meta: { url: 'https://mudarcurso.com.br' },
          styles: { ...paragraphStyles },
        }
        break
      case 'survey':
        newBlock = {
          id: newId,
          type: 'survey',
          content: 'Pesquisa com a Comunidade',
          meta: {
            title: 'Pesquisa de Opinião e Satisfação',
            description: 'Compartilhe seu feedback para orientar as próximas publicações.',
            fields: [
              { id: 'f-1', label: 'Como você avalia este boletim?', type: 'rating' },
              { id: 'f-2', label: 'Qual sua principal dúvida ou sugestão?', type: 'textarea' },
            ],
          },
          styles: { ...paragraphStyles },
        }
        break
      case 'embed':
        newBlock = {
          id: newId,
          type: 'embed',
          content: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          meta: {
            url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            title: 'Vídeo em Destaque',
          },
        }
        break
      case 'table':
        newBlock = {
          id: newId,
          type: 'table',
          content: 'Tabela de Dados',
        }
        break
      case 'merge_tags':
        newBlock = {
          id: newId,
          type: 'merge_tags',
          content: '{{primeiro_nome}}',
          meta: { tag: '{{primeiro_nome}}' },
        }
        break
      case 'money_tags':
        newBlock = {
          id: newId,
          type: 'money_tags',
          content: 'R$ 197,00',
          meta: { value: 'R$ 197,00', plan: 'Acesso VIP' },
        }
        break
      case 'subscribe_break':
        newBlock = {
          id: newId,
          type: 'subscribe_break',
          content: 'Intervalo de Assinatura',
        }
        break
      case 'paywall_break':
        newBlock = {
          id: newId,
          type: 'paywall_break',
          content: 'Quebra de Paywall',
        }
        break
      case 'ad_network':
        newBlock = {
          id: newId,
          type: 'ad_network',
          content: 'Rede de Anúncios beehiiv',
        }
        break
      case 'products':
        newBlock = {
          id: newId,
          type: 'products',
          content: 'Produtos Recomendados',
        }
        break
      case 'recommendations':
        newBlock = {
          id: newId,
          type: 'recommendations',
          content: 'Recomendações da Semana',
        }
        break
      case 'referral_program':
        newBlock = {
          id: newId,
          type: 'referral_program',
          content: 'Programa de Encaminhamento',
        }
        break
      case 'image':
        newBlock = {
          id: newId,
          type: 'image',
          content: 'https://img.usecurling.com/p/800/400?q=newsletter',
          meta: { url: 'https://img.usecurling.com/p/800/400?q=newsletter' },
        }
        break
      case 'file':
        newBlock = {
          id: newId,
          type: 'file',
          content: 'Material_Complementar_Edicao.pdf',
        }
        break
      case 'code':
        newBlock = {
          id: newId,
          type: 'code',
          content: '// Bloco de código\nconsole.log("beehiiv editor ativo");',
        }
        break
      case 'paragraph':
      default:
        newBlock = {
          id: newId,
          type: 'paragraph',
          content:
            'Novo parágrafo editável. Selecione para ajustar tipografia e espaçamento à direita.',
          styles: { ...paragraphStyles },
        }
        break
    }

    updateBlocksWithHistory((prev) => {
      const idx = slashInsertIndex !== null ? slashInsertIndex : prev.length
      const next = [...prev]
      next.splice(idx, 0, newBlock)
      return next
    })
    setSelectedBlockId(newId)
    setStyleTab('paragraph')
    setSlashMenuOpen(false)
    setSlashInsertIndex(null)
    toast.success(`Bloco inserido com sucesso!`)
  }

  // Operações do Menu de Contexto do Bloco
  const handleGroupSection = (blockId: string) => {
    updateBlocksWithHistory((prev) =>
      prev.map((b) => (b.id === blockId ? { ...b, sectionId: `section-${Date.now()}` } : b)),
    )
    toast.success('Bloco agrupado na seção!')
  }

  const handleAddComment = (blockId: string, comment: string) => {
    updateBlocksWithHistory((prev) => prev.map((b) => (b.id === blockId ? { ...b, comment } : b)))
  }

  const handleApplyStylePreset = (blockId: string, patch: Partial<CentralParagraphStyles>) => {
    updateBlocksWithHistory((prev) =>
      prev.map((b) => (b.id === blockId ? { ...b, styles: { ...(b.styles || {}), ...patch } } : b)),
    )
    toast.success('Estilo predefinido aplicado ao bloco!')
  }

  const handleSetVisibility = (blockId: string, visibility: CentralBlock['visibility']) => {
    updateBlocksWithHistory((prev) =>
      prev.map((b) => (b.id === blockId ? { ...b, visibility } : b)),
    )
  }

  const handleSetAnchor = (blockId: string, anchor: string) => {
    updateBlocksWithHistory((prev) => prev.map((b) => (b.id === blockId ? { ...b, anchor } : b)))
  }

  const handleResetFormatting = (blockId: string) => {
    updateBlocksWithHistory((prev) =>
      prev.map((b) => (b.id === blockId ? { ...b, styles: { ...DEFAULT_PARAGRAPH_STYLES } } : b)),
    )
    toast.info('Formatação de texto redefinida para o padrão.')
  }

  const handleDuplicateBlock = (blockId: string) => {
    const target = blocks.find((b) => b.id === blockId)
    if (!target) return
    const duplicated: CentralBlock = {
      ...target,
      id: `block-${Date.now()}`,
      content: target.content ? `${target.content} (cópia)` : '',
    }
    const idx = blocks.findIndex((b) => b.id === blockId)
    const next = [...blocks]
    next.splice(idx + 1, 0, duplicated)
    updateBlocksWithHistory(next)
    setSelectedBlockId(duplicated.id)
    toast.success('Bloco duplicado!')
  }

  const handleCopyToClipboard = (blockId: string) => {
    const target = blocks.find((b) => b.id === blockId)
    if (target?.content) {
      navigator.clipboard.writeText(target.content)
      toast.success('Conteúdo copiado para a área de transferência!')
    }
  }

  const handleMoveUpBlock = (blockId: string) => {
    updateBlocksWithHistory((prev) => {
      const idx = prev.findIndex((b) => b.id === blockId)
      if (idx <= 0) return prev
      const next = [...prev]
      const [item] = next.splice(idx, 1)
      next.splice(idx - 1, 0, item)
      return next
    })
    toast.success('Bloco movido para cima!')
  }

  const handleMoveDownBlock = (blockId: string) => {
    updateBlocksWithHistory((prev) => {
      const idx = prev.findIndex((b) => b.id === blockId)
      if (idx < 0 || idx >= prev.length - 1) return prev
      const next = [...prev]
      const [item] = next.splice(idx, 1)
      next.splice(idx + 1, 0, item)
      return next
    })
    toast.success('Bloco movido para baixo!')
  }

  const handleToggleBlockEnabled = (blockId: string) => {
    updateBlocksWithHistory((prev) =>
      prev.map((b) => {
        if (b.id !== blockId) return b
        const willBeEnabled = b.enabled === false ? true : false
        toast.info(willBeEnabled ? 'Bloco reativado no corpo.' : 'Bloco desabilitado/oculto.')
        return { ...b, enabled: willBeEnabled }
      }),
    )
  }

  const handleDeleteBlock = (blockId: string) => {
    updateBlocksWithHistory((prev) => prev.filter((b) => b.id !== blockId))
    if (selectedBlockId === blockId) {
      setSelectedBlockId(null)
    }
    toast.info('Bloco removido.')
  }

  // Salvar no PocketBase
  const handleSave = async (
    statusOverride?: 'rascunho' | 'publicado' | 'agendado',
    extraOptions?: { scheduled_at?: string },
    silent = false,
  ) => {
    try {
      setSaving(true)
      const effectiveStatus = statusOverride || post.status || 'rascunho'

      const completeStyles: CentralPostStyles & { blocks: CentralBlock[] } = {
        ...currentStyles,
        fontFamily: currentStyles.fontFamily,
        textColor: currentStyles.textColor,
        blockStyles: currentStyles.blockStyles,
        canvasBg: currentStyles.canvasBg,
        postBg: currentStyles.postBg,
        borderColor: currentStyles.borderColor,
        margin: currentStyles.margin,
        marginMode: currentStyles.marginMode,
        padding: currentStyles.padding,
        paddingMode: currentStyles.paddingMode,
        borderRadius: currentStyles.borderRadius,
        borderWidth: currentStyles.borderWidth,
        paragraphStyles: {
          ...paragraphStyles,
        },
        blocks,
      }

      const toSave: Partial<CentralPost> & { id?: string } = {
        ...post,
        id: post.id || (id && id !== 'novo' ? id : undefined),
        title: post.title && post.title.trim() ? post.title.trim() : 'New post',
        subtitle: post.subtitle || '',
        status: effectiveStatus,
        canvas_bg_color: completeStyles.canvasBg,
        post_bg_color: completeStyles.postBg,
        border_color: completeStyles.borderColor,
        margin_px: completeStyles.margin,
        margin_mode: completeStyles.marginMode,
        padding_px: completeStyles.padding,
        padding_mode: completeStyles.paddingMode,
        border_radius_px: completeStyles.borderRadius,
        border_width_px: completeStyles.borderWidth,
        content_blocks: blocks,
        visual_styles: completeStyles,
        advanced_styles: completeStyles,
        ...(extraOptions?.scheduled_at !== undefined
          ? { scheduled_at: extraOptions.scheduled_at }
          : {}),
      }

      const saved = await saveCentralPost(toSave)
      setPost(saved)
      if (
        saved.content_blocks &&
        Array.isArray(saved.content_blocks) &&
        saved.content_blocks.length > 0
      ) {
        setBlocks(saved.content_blocks)
      } else if (saved.advanced_styles?.blocks) {
        setBlocks(saved.advanced_styles.blocks)
      }
      if (!silent) {
        toast.success(
          effectiveStatus === 'publicado'
            ? 'Post publicado com sucesso e espelhado no Feed da comunidade! 🚀'
            : effectiveStatus === 'agendado'
              ? `Post agendado para ${toSave.scheduled_at ? new Date(toSave.scheduled_at).toLocaleString('pt-BR') : 'publicação automática'}! ⏰`
              : 'Post e configurações de estilo salvos no banco!',
        )
      }
      // Se publicou com sucesso, abre modal de compartilhamento Web & Zap
      if (effectiveStatus === 'publicado' && saved.id) {
        setShareModalOpen(true)
      }
      if ((!id || id === 'novo') && saved.id) {
        navigate(`/comunidade/central/posts/${saved.id}/editor`, { replace: true })
      }
    } catch (err) {
      console.error('Erro ao salvar post:', err)
      toast.error('Erro ao salvar configurações do post no banco.')
    } finally {
      setSaving(false)
    }
  }

  const toggleSection = (s: string) => {
    setOpenSections((prev) => ({ ...prev, [s]: !prev[s] }))
  }

  // Modelos Prontos aplicando ao canvas
  const handleApplyPresetModel = (
    modelType:
      | 'newsletter'
      | 'estudo_caso'
      | 'comunicado'
      | 'lancamento_turma'
      | 'depoimento_aluno'
      | 'dica_rapida'
      | 'aniversario_comunidade'
      | 'convite_evento'
      | 'resultado_ranking'
      | 'abertura_matriculas'
      | 'prova_social_numeros'
      | 'dica_estudo_semana'
      | 'comunicado_importante'
      | 'bastidores_aula'
      | 'promocao_relampago'
      // 6 Novos Modelos Temáticos de Eventos (Frente 3)
      | 'convite_aula_aberta'
      | 'webinar_ao_vivo'
      | 'formatura_turma'
      | 'meetup_comunidade'
      | 'lancamento_evento_presencial'
      | 'resultado_sorteio'
      // 6 Novos Modelos Oficiais de Eventos da Comunidade
      | 'evento_convite_aula_vivo'
      | 'evento_workshop_especial'
      | 'evento_encontro_comunidade'
      | 'evento_live_semanal'
      | 'evento_avaliacao_semana'
      | 'evento_formatura_certificacao',
  ) => {
    const timestamp = Date.now()

    // 6 MODELOS DE EVENTOS DA COMUNIDADE (Convite Aula ao Vivo, Workshop, Encontro, Live Semanal, Avaliação, Formatura)
    if (modelType === 'evento_convite_aula_vivo') {
      const aulaVivoBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'header_block',
          content: '🔴 AULA AO VIVO CONFIRMADA • COMUNIDADE MUDARCURSO',
          meta: {
            subtitle: 'Transmissão ao vivo interativa com resolução prática e mentoria',
            badgeText: 'Aula ao Vivo',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '📅 Data e Horário: Próxima Quinta-feira às 19h30 (Horário de Brasília)\n👨‍🏫 Professor Responsável: Coordenação Pedagógica & Mentoria Donna\n⚡ Bônus: +150 XP para alunos que participarem da transmissão ao vivo!',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'Nesta aula ao vivo especial, vamos trabalhar na prática os exercícios e técnicas que mais geram dúvidas na nossa trilha de aprendizado. Prepare suas perguntas e traga seu caderno ou notebook para acompanhar a resolução passo a passo em tempo real!',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-quote-${timestamp}`,
          type: 'quote',
          content:
            'Aprender ao vivo em comunidade acelera em até 3x a fixação do conteúdo porque você tira suas dúvidas no momento exato em que elas surgem.',
          meta: { author: 'Donna • Assistente Pedagógica' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '🎟️ Garantir minha vaga',
          meta: { url: '/calendario' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-footer-${timestamp}`,
          type: 'footer_newsletter',
          content: 'COMUNIDADE MUDARCURSO',
          meta: {
            headline: 'COMUNIDADE MUDARCURSO',
            copyrightText: '© 2026 Comunidade MudarCurso • Transmissão Oficial ao Vivo',
          },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Convite para Aula ao Vivo: Prática, Dúvidas e Mentoria 🔴',
        subtitle: 'Reserve sua vaga para o encontro ao vivo com nossos professores!',
        canvas_bg_color: '#1e1b4b',
        post_bg_color: '#f5f3ff',
        border_color: '#6366f1',
        border_radius_px: 16,
        border_width_px: 2,
        padding_px: 34,
        margin_px: 32,
        advanced_styles: {
          ...prev.advanced_styles,
          blocks: prev.advanced_styles?.blocks,
        },
      }))
      updateBlocksWithHistory(aulaVivoBlocks)
      setSelectedBlockId(aulaVivoBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Convite para Aula ao Vivo" aplicado com sucesso! 🔴')
      return
    } else if (modelType === 'evento_workshop_especial') {
      const workshopBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'header_block',
          content: '🛠️ WORKSHOP ESPECIAL PRÁTICO • IMERSÃO INTENSIVA',
          meta: {
            subtitle: 'Tema: Do Zero ao Portfólio Profissional com Ferramentas do Mercado',
            badgeText: 'Carga Horária: 4 Horas Certificadas',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '🎯 Tema do Workshop: Do Planejamento à Execução Prática no Mercado de Trabalho\n⏱️ Carga Horária: 4 horas de imersão direta com certificado oficial complementar\n📜 Material de Apoio: Apostila em PDF e modelos editáveis inclusos para todos os inscritos.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'O Workshop Especial foi estruturado para quem deseja ir além da teoria e construir uma entrega real. Durante a sessão, construiremos juntos projetos guiados, discutiremos casos do cotidiano profissional e avaliaremos os melhores caminhos para acelerar sua contratação.',
        },
        {
          id: `block-quote-${timestamp}`,
          type: 'quote',
          content:
            'Um workshop prático vale mais do que semanas de teoria solta: você sai com a competência instalada e pronta para aplicar.',
          meta: { author: 'Coordenação Pedagógica • MudarCurso' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '✍️ Inscrever-se',
          meta: { url: '/calendario' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-footer-${timestamp}`,
          type: 'footer_newsletter',
          content: 'COMUNIDADE MUDARCURSO',
          meta: {
            headline: 'COMUNIDADE MUDARCURSO',
            copyrightText: '© 2026 Comunidade MudarCurso • Workshop Especial Certificado',
          },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Workshop Especial: Do Zero ao Portfólio Profissional 🛠️',
        subtitle: 'Tema aprofundado, 4 horas de carga horária e certificado incluso!',
        canvas_bg_color: '#0f172a',
        post_bg_color: '#f8fafc',
        border_color: '#0ea5e9',
        border_radius_px: 16,
        border_width_px: 2,
        padding_px: 32,
        margin_px: 28,
        advanced_styles: {
          ...prev.advanced_styles,
          blocks: prev.advanced_styles?.blocks,
        },
      }))
      updateBlocksWithHistory(workshopBlocks)
      setSelectedBlockId(workshopBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Workshop Especial" aplicado! 🛠️')
      return
    } else if (modelType === 'evento_encontro_comunidade') {
      const encontroBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'header_block',
          content: '🤝 ENCONTRO DA COMUNIDADE • NETWORKING E TROCA DE EXPERIÊNCIAS',
          meta: {
            subtitle: 'Conexão entre alunos de todas as trilhas, mentoria aberta e parcerias',
            badgeText: 'Networking Aberto',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '📋 Programa do Encontro:\n• 19h00: Abertura e Dinâmica de Quebra-Gelo em Grupos\n• 19h30: Mesa Redonda: Histórias Reais de Transição de Carreira\n• 20h15: Salas Temáticas de Networking por Trilha (Informática, Redação, Concursos)\n• 20h45: Encerramento com sorteio de mentorias individuais da Donna!',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'Estudar não precisa ser uma jornada solitária! Nosso Encontro da Comunidade foi desenhado para aproximar quem tem os mesmos objetivos. Venha trocar ideias, tirar dúvidas, encontrar parceiros de estudos e fazer conexões valiosas para a sua carreira.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-quote-${timestamp}`,
          type: 'quote',
          content:
            'Se quer ir rápido, vá sozinho. Se quer ir longe, venha com a Comunidade MudarCurso!',
          meta: { author: 'Membros Ativos da Comunidade' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '🤝 Confirmar presença',
          meta: { url: '/calendario' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-footer-${timestamp}`,
          type: 'footer_newsletter',
          content: 'COMUNIDADE MUDARCURSO',
          meta: {
            headline: 'COMUNIDADE MUDARCURSO',
            copyrightText: '© 2026 Comunidade MudarCurso • Encontro Oficial de Networking',
          },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Encontro da Comunidade: Networking, Programa e Parcerias 🤝',
        subtitle: 'Conecte-se com colegas de turma e impulsione seus estudos em grupo!',
        canvas_bg_color: '#134e4a',
        post_bg_color: '#f0fdfa',
        border_color: '#14b8a6',
        border_radius_px: 14,
        border_width_px: 2,
        padding_px: 32,
        margin_px: 28,
      }))
      updateBlocksWithHistory(encontroBlocks)
      setSelectedBlockId(encontroBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Encontro da Comunidade" aplicado! 🤝')
      return
    } else if (modelType === 'evento_live_semanal') {
      const liveBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'header_block',
          content: '🎙️ LIVE SEMANAL COM A DONNA • TIRA-DÚVIDAS & TENDÊNCIAS',
          meta: {
            subtitle: 'Título: Como Destacar Seu Perfil e Conquistar Vagas Sem Medo',
            badgeText: 'Toda Terça às 20h',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '📌 Título da Live: Como Destacar Seu Perfil e Conquistar Vagas Sem Medo\n👤 Convidado Especial: Prof. Convidado & Mentor de Carreira da Conectinove\n⏰ Horário Oficial: Terça-feira às 20h00 em ponto no canal da Comunidade!',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'Toda semana temos um encontro marcado com temas quentes que vão além da sala de aula: postura profissional, dicas para entrevistas, como criar um portfólio atraente e como usar a IA da Donna para acelerar sua produtividade nos estudos.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-poll-${timestamp}`,
          type: 'poll',
          content: 'O que você mais gostaria de perguntar ao nosso convidado?',
          meta: {
            question: 'O que você mais gostaria de perguntar ao nosso convidado?',
            options: [
              {
                id: 'opt-l1',
                text: 'Como montar um currículo campeão sem experiência prévia',
                votes: 45,
              },
              {
                id: 'opt-l2',
                text: 'Dicas práticas para perder o nervosismo em entrevistas',
                votes: 52,
              },
              {
                id: 'opt-l3',
                text: 'Como negociar salário e oportunidades de promoção',
                votes: 38,
              },
            ],
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '🔔 Ativar lembrete',
          meta: { url: '/calendario' },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Live Semanal: Como Destacar Seu Perfil e Conquistar Vagas 🎙️',
        subtitle: 'Convidado especial, dicas de ouro e tira-dúvidas ao vivo!',
        canvas_bg_color: '#312e81',
        post_bg_color: '#eef2ff',
        border_color: '#818cf8',
        border_radius_px: 16,
        border_width_px: 2,
        padding_px: 32,
        margin_px: 28,
      }))
      updateBlocksWithHistory(liveBlocks)
      setSelectedBlockId(liveBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Live Semanal com a Donna" aplicado! 📺')
      return
    } else if (modelType === 'evento_avaliacao_semana') {
      const avaliacaoBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'header_block',
          content: '🎯 AVALIAÇÃO DA SEMANA • DESAFIO DE CONHECIMENTO',
          meta: {
            subtitle: 'Quiz cronometrado especial: teste seus conhecimentos e suba no ranking',
            badgeText: 'Prêmio: +250 XP & Badge Exclusiva',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '🏆 Prêmio do Desafio: +250 XP direto no perfil e Badge Oficial "Mestre da Semana"\n⏳ Prazo Limite: Domingo às 23h59 (não deixe para a última hora!)\n📝 Formato: 10 questões práticas de múltipla escolha com feedback da Donna.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'Chegou a hora de provar que você dominou as aulas desta semana! A Avaliação da Semana é um desafio interativo que reforça a memória de longo prazo e coloca seu nome no topo do Ranking da Comunidade. Alunos que completam a avaliação semanalmente concluem suas trilhas 40% mais rápido.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-quote-${timestamp}`,
          type: 'quote',
          content:
            'O teste não serve para julgar o que você não sabe, mas para iluminar exatamente onde você pode crescer mais rápido.',
          meta: { author: 'Laboratório de Gamificação • MudarCurso' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '🎯 Participar',
          meta: { url: '/desafios' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-footer-${timestamp}`,
          type: 'footer_newsletter',
          content: 'COMUNIDADE MUDARCURSO',
          meta: {
            headline: 'COMUNIDADE MUDARCURSO',
            copyrightText: '© 2026 Comunidade MudarCurso • Desafio Semanal com Recompensa de XP',
          },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Avaliação da Semana: Participe do Desafio e Ganhe +250 XP 🎯',
        subtitle: 'Quiz cronometrado da comunidade com prazo até domingo!',
        canvas_bg_color: '#4c1d95',
        post_bg_color: '#faf5ff',
        border_color: '#c084fc',
        border_radius_px: 16,
        border_width_px: 2,
        padding_px: 34,
        margin_px: 30,
      }))
      updateBlocksWithHistory(avaliacaoBlocks)
      setSelectedBlockId(avaliacaoBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Avaliação da Semana" aplicado! 📝')
      return
    } else if (modelType === 'evento_formatura_certificacao') {
      const formaturaCertBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'header_block',
          content: '🎓 FORMATURA E CERTIFICAÇÃO • HOMENAGEM AOS FORMANDOS',
          meta: {
            subtitle: 'Celebração solene de conclusão de curso e emissão dos certificados oficiais',
            badgeText: 'Turma Formada • Parabéns!',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '🌟 Homenagem aos Formandos: Mais de 120 alunos concluíram todas as etapas formativas com nota máxima nos laboratórios!\n📜 Certificação Válida em Todo o Brasil: Documento emitido com código de autenticidade e carga horária oficial.\n🏅 Galeria de Honra: Os alunos com maior ofensiva e pontuação no ranking agora fazem parte do mural de formandos da Comunidade!',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'Hoje celebramos uma vitória inesquecível! Chegar até aqui exigiu noites de dedicação, superação de desafios diários e muita constância. Vocês não apenas concluíram as aulas: vocês transformaram suas habilidades e estão prontos para atuar com maestria no mercado de trabalho.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-quote-${timestamp}`,
          type: 'quote',
          content:
            'O diploma reconhece seu esforço, mas a competência e a confiança que você conquistou são o verdadeiro passaporte para o seu futuro. Parabéns, formandos!',
          meta: { author: 'Coordenação Pedagógica & Mentoria Donna' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '🎓 Ver formandos',
          meta: { url: '/certificados' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-footer-${timestamp}`,
          type: 'footer_newsletter',
          content: 'COMUNIDADE MUDARCURSO',
          meta: {
            headline: 'COMUNIDADE MUDARCURSO',
            copyrightText: '© 2026 Comunidade MudarCurso • Solenidade de Formatura e Certificação',
          },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Formatura e Certificação: Homenagem aos Nossos Formandos 🎓',
        subtitle: 'Celebramos a conquista dos alunos que concluíram a jornada com sucesso!',
        canvas_bg_color: '#451a03',
        post_bg_color: '#fffbeb',
        border_color: '#f59e0b',
        border_radius_px: 18,
        border_width_px: 2,
        padding_px: 36,
        margin_px: 30,
      }))
      updateBlocksWithHistory(formaturaCertBlocks)
      setSelectedBlockId(formaturaCertBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Formatura e Certificação" aplicado! 🎓')
      return
    }

    // 6 NOVOS MODELOS TEMÁTICOS DE EVENTO (Frente 3)
    if (modelType === 'convite_aula_aberta') {
      const aulaAbertaBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'header_block',
          content: '🎓 AULA ABERTA GRATUITA • PORTAS ABERTAS COM A DONNA',
          meta: {
            subtitle:
              'Aprenda na prática os fundamentos que o mercado exige com mentoria ao vivo e material exclusivo',
            badgeText: 'Acesso Livre',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '✨ Aula 100% gratuita para toda a comunidade! Traga seu caderno ou notebook para acompanhar a prática em tempo real.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'Seja bem-vindo a este encontro especial! Nesta aula aberta, você vai vivenciar a metodologia interativa do MudarCurso: exercícios comentados passo a passo, laboratório prático e canal aberto para tirar todas as suas dúvidas diretamente com nossos professores.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-quote-${timestamp}`,
          type: 'quote',
          content:
            'A porta de entrada para uma nova carreira começa quando você decide dar o primeiro passo em direção ao conhecimento aplicado.',
          meta: { author: 'Donna • Assistente Pedagógica' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '🎟️ Reservar Minha Vaga na Aula Aberta',
          meta: { url: '/comunidade/calendario' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-footer-${timestamp}`,
          type: 'footer_newsletter',
          content: 'COMUNIDADE MUDARCURSO',
          meta: {
            headline: 'COMUNIDADE MUDARCURSO',
            copyrightText: '© 2026 Comunidade MudarCurso • Aula Aberta Oficial',
          },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Convite Especial: Aula Aberta Gratuita com a Donna 🎓',
        subtitle: 'Participe ao vivo, pratique com a turma e receba material exclusivo!',
        canvas_bg_color: '#1e1b4b',
        post_bg_color: '#f5f3ff',
        border_color: '#6366f1',
        border_radius_px: 16,
        border_width_px: 2,
        padding_px: 34,
        margin_px: 32,
      }))
      updateBlocksWithHistory(aulaAbertaBlocks)
      setSelectedBlockId(aulaAbertaBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Convite para Aula Aberta" aplicado! 🎉')
      return
    } else if (modelType === 'webinar_ao_vivo') {
      const webinarBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'header_block',
          content: '🎙️ WEBINAR AO VIVO • IMERSÃO & TIRA-DÚVIDAS',
          meta: {
            subtitle:
              'Sessão interativa com transmissão em tempo real, premiação de XP e plantão consultivo',
            badgeText: 'Ao Vivo com a Donna',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '⚡ Bônus Especial: Todos os alunos presentes ao vivo receberão +100 XP direto no perfil e crachá comemorativo de participação!',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'Prepare suas perguntas! Nosso webinar ao vivo reúne toda a comunidade para discutir estratégias de estudo acelerado, técnicas de fixação para provas e concursos, além de análise ao vivo dos laboratórios de prática desenvolvidos pelos próprios alunos.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-poll-${timestamp}`,
          type: 'poll',
          content: 'Qual tema você quer ver aprofundado durante o webinar?',
          meta: {
            question: 'Qual tema você quer ver aprofundado durante o webinar?',
            options: [
              {
                id: 'opt-w1',
                text: 'Técnicas de redação e argumentação para nota máxima',
                votes: 48,
              },
              { id: 'opt-w2', text: 'Informática e rotinas práticas de escritório', votes: 35 },
              { id: 'opt-w3', text: 'Como montar uma rotina imbatível de estudos', votes: 62 },
            ],
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '🔔 Adicionar Webinar ao Meu Calendário',
          meta: { url: '/comunidade/calendario' },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Webinar ao Vivo: Imersão Prática e Respostas em Tempo Real 🎙️',
        subtitle: 'Encontro interativo da semana com plantão pedagógico e bônus em XP!',
        canvas_bg_color: '#0f172a',
        post_bg_color: '#f8fafc',
        border_color: '#38bdf8',
        border_radius_px: 16,
        border_width_px: 2,
        padding_px: 32,
        margin_px: 28,
        advanced_styles: {
          ...prev.advanced_styles,
          blocks: prev.advanced_styles?.blocks,
        },
      }))
      updateBlocksWithHistory(webinarBlocks)
      setSelectedBlockId(webinarBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Webinar ao Vivo" aplicado! 🎙️')
      return
    } else if (modelType === 'formatura_turma') {
      const formaturaBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'header_block',
          content: '🏆 FORMATURA OFICIAL • CELEBRAÇÃO DOS NOSSOS CONCLUINTES',
          meta: {
            subtitle:
              'Homenagem solene aos alunos que concluíram a jornada formativa e conquistaram sua certificação',
            badgeText: 'Parabéns Concluintes!',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '🎖️ Uma vitória compartilhada! Cada certificado emitido representa dedicação, disciplina diária e superação de limites.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'Hoje o coração da Comunidade MudarCurso bate mais forte! Celebramos a formatura de mais uma turma que completou todos os módulos, simulados cronometrados e laboratórios de prática. Vocês provaram que com método e perseverança, nenhuma meta é inalcançável.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-quote-${timestamp}`,
          type: 'quote',
          content:
            'O diploma é um papel, mas a competência e a confiança que vocês construíram aqui ninguém pode tirar. Parabéns, profissionais do futuro!',
          meta: { author: 'Coordenação Pedagógica • MudarCurso' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '📜 Emitir Meu Certificado Digital Oficial',
          meta: { url: '/certificados' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-footer-${timestamp}`,
          type: 'footer_newsletter',
          content: 'COMUNIDADE MUDARCURSO',
          meta: {
            headline: 'COMUNIDADE MUDARCURSO',
            copyrightText: '© 2026 Comunidade MudarCurso • Solenidade de Formatura',
          },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Formatura de Turma: Celebrando Cada Conquista e Diploma 🏆',
        subtitle: 'Parabéns a todos os formandos por completarem esta importante jornada!',
        canvas_bg_color: '#451a03',
        post_bg_color: '#fffbeb',
        border_color: '#f59e0b',
        border_radius_px: 18,
        border_width_px: 2,
        padding_px: 36,
        margin_px: 30,
      }))
      updateBlocksWithHistory(formaturaBlocks)
      setSelectedBlockId(formaturaBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Formatura de Turma" aplicado! 🎓')
      return
    } else if (modelType === 'meetup_comunidade') {
      const meetupBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'header_block',
          content: '🤝 MEETUP DA COMUNIDADE • CONEXÃO, NETWORKING & TROCA',
          meta: {
            subtitle:
              'Encontro descontraído entre alunos, monitores e professores para fortalecer laços e parcerias',
            badgeText: 'Networking & Troca',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '💡 Venha conhecer quem estuda na mesma trilha que você, formar grupos de estudos e trocar experiências de carreira!',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'O Meetup da Comunidade é o momento perfeito para quebrar o isolamento dos estudos e se conectar com pessoas que compartilham os mesmos sonhos profissionais. Teremos dinâmicas rápidas de quebra-gelo, espaço aberto para apresentação de portfólios e dicas práticas de quem já atua na área.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '💬 Entrar no Grupo do Meetup no Feed',
          meta: { url: '/comunidade/feed' },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Meetup da Comunidade: Networking, Parcerias e Conexões 🤝',
        subtitle:
          'Conecte-se com colegas de turma, compartilhe aprendizados e expanda seus contatos!',
        canvas_bg_color: '#134e4a',
        post_bg_color: '#f0fdfa',
        border_color: '#14b8a6',
        border_radius_px: 14,
        border_width_px: 2,
        padding_px: 32,
        margin_px: 28,
      }))
      updateBlocksWithHistory(meetupBlocks)
      setSelectedBlockId(meetupBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Meetup da Comunidade" aplicado! ☕')
      return
    } else if (modelType === 'lancamento_evento_presencial') {
      const presencialBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'header_block',
          content: '🏢 EVENTO PRESENCIAL OFICIAL • IMERSÃO NA SEDE',
          meta: {
            subtitle:
              'Vivência presencial com laboratórios guiados, dinâmicas em equipe e networking presencial',
            badgeText: 'Vagas Presenciais Limitadas',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '📍 Local: Polo Central MudarCurso • Credenciamento a partir das 08h com kit de boas-vindas para todos os inscritos!',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'É com imensa alegria que abrimos as inscrições para o nosso próximo Grande Encontro Presencial! Um dia inteiro dedicado a workshops práticos, mentorias presenciais com professores, simulado diagnóstico impresso e certificado com carga horária estendida.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '📍 Garantir Minha Credencial Presencial',
          meta: { url: '/comunidade/calendario' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-footer-${timestamp}`,
          type: 'footer_newsletter',
          content: 'COMUNIDADE MUDARCURSO',
          meta: {
            headline: 'COMUNIDADE MUDARCURSO',
            copyrightText: '© 2026 Comunidade MudarCurso • Evento Presencial',
          },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Lançamento de Evento Presencial: Imersão, Prática e Conexão 🏢',
        subtitle: 'Vagas presenciais abertas para uma experiência imersiva inesquecível!',
        canvas_bg_color: '#3b0764',
        post_bg_color: '#faf5ff',
        border_color: '#a855f7',
        border_radius_px: 16,
        border_width_px: 2,
        padding_px: 34,
        margin_px: 30,
      }))
      updateBlocksWithHistory(presencialBlocks)
      setSelectedBlockId(presencialBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Lançamento Presencial" aplicado! 📍')
      return
    } else if (modelType === 'resultado_sorteio') {
      const sorteioBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'header_block',
          content: '🎁 RESULTADO DO SORTEIO • PARABÉNS AOS GANHADORES',
          meta: {
            subtitle:
              'Divulgação oficial dos alunos contemplados na campanha comemorativa da Comunidade',
            badgeText: 'Sorteio Oficial Auditado',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '🎉 Parabéns aos ganhadores! O resgate do prêmio e os bônus de XP já foram creditados diretamente nos perfis dos alunos.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'Nosso sorteio comemorativo foi um sucesso absoluto com mais de 1.200 participações de alunos com ofensiva ativa! Agradecemos de coração a cada um que participou compartilhando resumos, concluindo aulas e inspirando a comunidade.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-quote-${timestamp}`,
          type: 'quote',
          content:
            'Participar ativamente da comunidade traz recompensas reais: conhecimento, novas amizades e prêmios que aceleram sua trajetória!',
          meta: { author: 'Equipe de Gamificação • MudarCurso' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '🏆 Ver Mais Desafios & Recompensas Ativas',
          meta: { url: '/comunidade/conquistas' },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Resultado de Sorteio: Confira Quem Ganhou os Prêmios e Bônus de XP 🎁',
        subtitle: 'Divulgação oficial dos contemplados na premiação comemorativa!',
        canvas_bg_color: '#701a75',
        post_bg_color: '#fdf4ff',
        border_color: '#e879f9',
        border_radius_px: 16,
        border_width_px: 2,
        padding_px: 34,
        margin_px: 30,
      }))
      updateBlocksWithHistory(sorteioBlocks)
      setSelectedBlockId(sorteioBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Resultado de Sorteio" aplicado! 🎁')
      return
    }

    if (modelType === 'lancamento_turma') {
      const lancamentoBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'header_block',
          content: '🚀 NOVA TURMA ABERTA • COMUNIDADE MUDARCURSO',
          meta: {
            subtitle:
              'Capacitação prática orientada para o mercado de trabalho com mentoria da Donna',
            badgeText: 'Matrículas Abertas',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '✨ Atenção: As vagas para a nova turma são limitadas para garantir o acompanhamento individual e suporte pedagógico em cada módulo!',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'Seja muito bem-vindo ao próximo ciclo formativo! Nesta nova turma você terá acesso completo à Sala de Aula interativa, simulados com cronômetro oficial, laboratórios de prática e plantões de dúvidas semanais com a Donna.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-quote-${timestamp}`,
          type: 'quote',
          content:
            'O sucesso profissional começa com um método estruturado e uma comunidade que te apoia em cada etapa da jornada.',
          meta: { author: 'Donna • Assistente Pedagógica' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '🎯 Garantir Minha Matrícula na Nova Turma',
          meta: { url: '/catalogo' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-footer-${timestamp}`,
          type: 'footer_newsletter',
          content: 'COMUNIDADE MUDARCURSO',
          meta: {
            headline: 'COMUNIDADE MUDARCURSO',
            copyrightText: '© 2026 Comunidade MudarCurso • Transformação Real',
          },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Lançamento de Nova Turma: Dê o Próximo Salto na Sua Carreira 🚀',
        subtitle: 'Vagas abertas com cronograma acelerado e mentorias exclusivas!',
        canvas_bg_color: '#312e81',
        post_bg_color: '#ffffff',
        border_color: '#6366f1',
        border_radius_px: 14,
        border_width_px: 2,
        padding_px: 34,
        margin_px: 36,
      }))
      setBlocks(lancamentoBlocks)
      setSelectedBlockId(lancamentoBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Lançamento de Turma" aplicado ao canvas! 🚀')
    } else if (modelType === 'depoimento_aluno') {
      const depoimentoBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'heading',
          content: '🌟 Depoimento de Aluno: Da Insegurança à Conquista',
          styles: { ...paragraphStyles, fontSizePx: 26, fontWeight: 'bold' },
        },
        {
          id: `block-sub-${timestamp}`,
          type: 'subtitle',
          content:
            'Como a constância diária e os feedbacks da Donna transformaram os estudos da aluna Larissa 💜',
          styles: { ...paragraphStyles, fontSizePx: 16, fontWeight: 'medium' },
        },
        {
          id: `block-quote-${timestamp}`,
          type: 'quote',
          content:
            'Eu achava que nunca conseguiria conciliar trabalho e estudo. A metodologia em blocos de 30 minutos e o ranking saudável da Comunidade me deram o foco que eu precisava para ser aprovada.',
          meta: { author: 'Larissa M. • Aluna Concluinte' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p-${timestamp}`,
          type: 'paragraph',
          content:
            'Histórias reais como a da Larissa mostram que você não precisa estudar 10 horas por dia: com direcionamento certo, suporte consultivo e prática guiada, os resultados chegam muito mais rápido.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '💬 Compartilhar Meu Próprio Relato no Feed',
          meta: { url: '/comunidade/feed' },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Depoimento de Aluno: Da Insegurança à Conquista 🌟',
        subtitle: 'Histórias reais de transformação que inspiram toda a nossa comunidade',
        canvas_bg_color: '#064e3b',
        post_bg_color: '#f0fdf4',
        border_color: '#10b981',
        border_radius_px: 16,
        border_width_px: 2,
        padding_px: 32,
        margin_px: 30,
      }))
      setBlocks(depoimentoBlocks)
      setSelectedBlockId(depoimentoBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Depoimento de Aluno" aplicado!')
    } else if (modelType === 'dica_rapida') {
      const dicaBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'heading',
          content: '💡 Dica Rápida da Donna: Como Estudar Melhor em Menos Tempo',
          styles: { ...paragraphStyles, fontSizePx: 24, fontWeight: 'bold' },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '⚡ Regra de Ouro: Pequenas vitórias acumuladas todos os dias vencem qualquer maratona de véspera!',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'Aqui estão 3 passos simples para aplicar ainda hoje nos seus estudos:\n\n1. Escolha 1 aula e assista sem distrações.\n2. Faça anotações com suas próprias palavras nos primeiros 5 minutos.\n3. Resolva pelo menos 1 simulado rápido para fixar o aprendizado.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-poll-${timestamp}`,
          type: 'poll',
          content: 'Qual o seu principal desafio de foco hoje?',
          meta: {
            question: 'Qual o seu principal desafio de foco hoje?',
            options: [
              { id: 'opt-1', text: 'Falta de tempo na rotina diária', votes: 54 },
              { id: 'opt-2', text: 'Distrações com celular e redes', votes: 62 },
              { id: 'opt-3', text: 'Falta de método estruturado', votes: 31 },
            ],
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '📖 Praticar Agora na Sala de Aula',
          meta: { url: '/comunidade/sala-de-aula' },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Dica Rápida da Donna: Como Estudar Melhor em Menos Tempo 💡',
        subtitle: 'Dicas práticas de alta aplicabilidade para a sua rotina semanal',
        canvas_bg_color: '#78350f',
        post_bg_color: '#fffbeb',
        border_color: '#f59e0b',
        border_radius_px: 12,
        border_width_px: 2,
        padding_px: 30,
        margin_px: 25,
      }))
      setBlocks(dicaBlocks)
      setSelectedBlockId(dicaBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Dica Rápida" aplicado!')
    } else if (modelType === 'aniversario_comunidade') {
      const niverBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'header_block',
          content: '🎉 CELEBRAÇÃO • ANIVERSÁRIO DA COMUNIDADE MUDARCURSO',
          meta: {
            subtitle:
              'Mais um marco de vidas impactadas, diplomas conquistados e futuros transformados!',
            badgeText: 'Edição Comemorativa',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '🎂 Parabéns a cada aluno, professor e mentor que faz desta comunidade um ecossistema vivo de aprendizado e crescimento mútuo!',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'Hoje celebramos não apenas números, mas a trajetória de quem acreditou no próprio potencial. Cada aula assistida, cada certificado emitido e cada conquista desbloqueada no portal reflete a força da nossa rede.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '🎈 Deixar Meus Parabéns no Feed da Comunidade',
          meta: { url: '/comunidade/feed' },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Aniversário da Comunidade: Celebrando Cada Passo e Conquista 🎉',
        subtitle: 'Mais um ano de impacto, capacitação e futuros transformados!',
        canvas_bg_color: '#831843',
        post_bg_color: '#fdf2f8',
        border_color: '#ec4899',
        border_radius_px: 18,
        border_width_px: 2,
        padding_px: 36,
        margin_px: 30,
      }))
      setBlocks(niverBlocks)
      setSelectedBlockId(niverBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Aniversário da Comunidade" aplicado!')
    } else if (modelType === 'convite_evento') {
      const conviteBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'header_block',
          content: '📅 CONVITE ESPECIAL • WEBINAR AO VIVO COM A DONNA',
          meta: {
            subtitle:
              'Encontro exclusivo com tira-dúvidas em tempo real e bônus de XP para os presentes',
            badgeText: 'Evento Exclusivo',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '🎙️ Tema do Encontro: Estratégias Definitivas para Dominar o Mercado de Tecnologia e Escritório em 2026.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'Marque na sua agenda! Nesta próxima quinta-feira às 19h30 teremos uma sessão imersiva e interativa com resolução de exercícios práticos, análise de portfólios e sorteio de recompensas de XP para quem participar ao vivo.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '🎟️ Confirmar Minha Presença no Calendário',
          meta: { url: '/comunidade/calendario' },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Convite Especial: Participe do Nosso Próximo Encontro ao Vivo 📅',
        subtitle: 'Webinar interativo com mentorias, dúvidas e premiações em XP!',
        canvas_bg_color: '#1e1b4b',
        post_bg_color: '#faf5ff',
        border_color: '#8b5cf6',
        border_radius_px: 14,
        border_width_px: 2,
        padding_px: 32,
        margin_px: 28,
      }))
      setBlocks(conviteBlocks)
      setSelectedBlockId(conviteBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Convite para Evento" aplicado!')
    } else if (modelType === 'resultado_ranking') {
      const rankingBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'heading',
          content: '🏆 Resultado do Ranking Semanal: Nossos Alunos em Destaque!',
          styles: { ...paragraphStyles, fontSizePx: 26, fontWeight: 'bold' },
        },
        {
          id: `block-sub-${timestamp}`,
          type: 'subtitle',
          content:
            'Confira quem liderou a ofensiva, completou mais desafios e acumulou XP nesta semana 👑',
          styles: { ...paragraphStyles, fontSizePx: 16, fontWeight: 'medium' },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '🥇 Destaque da Semana: Mais de 500 horas de aulas concluídas e centenas de badges desbloqueadas em todo o portal!',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'A disciplina é contagiante! Parabéns aos líderes do Top 3 da semana e a todos os alunos que mantiveram sua ofensiva de estudos ativa. Lembre-se: no MudarCurso, cada aula concluída soma pontos no seu histórico.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '📊 Ver Minha Posição no Ranking Completo',
          meta: { url: '/comunidade/ranking' },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Resultado de Ranking: Quem Liderou a Semana no MudarCurso 🏆',
        subtitle: 'Confira os destaques da liderança, pontuações e ofensivas ativas!',
        canvas_bg_color: '#18181b',
        post_bg_color: '#f4f4f5',
        border_color: '#eab308',
        border_radius_px: 16,
        border_width_px: 2,
        padding_px: 34,
        margin_px: 30,
      }))
      setBlocks(rankingBlocks)
      setSelectedBlockId(rankingBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Resultado de Ranking" aplicado!')
    } else if (modelType === 'newsletter') {
      const newsletterBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'header_block',
          content: 'BOLETIM SEMANAL • TRANSFORMAÇÃO E CARREIRA',
          meta: {
            subtitle: 'Insights diretos ao ponto para acelerar sua trajetória profissional',
            badgeText: 'Edição Especial Donna',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-lead-${timestamp}`,
          type: 'callout',
          content:
            '💡 Nesta edição: As 3 competências mais buscadas pelo mercado e como dominá-las em semanas, não em anos.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'O mercado de trabalho valoriza quem tem iniciativa e clareza de método. Nesta semana, compilamos as estratégias comprovadas pelos nossos alunos de maior destaque.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-poll-${timestamp}`,
          type: 'poll',
          content: 'Qual a sua principal meta de capacitação neste mês?',
          meta: {
            question: 'Qual a sua principal meta de capacitação neste mês?',
            options: [
              { id: 'opt-1', text: 'Conquistar meu primeiro emprego ou transição', votes: 42 },
              {
                id: 'opt-2',
                text: 'Dominar ferramentas práticas de tecnologia e escritório',
                votes: 68,
              },
              { id: 'opt-3', text: 'Gabaritar provas e concursos públicos', votes: 35 },
            ],
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '🚀 Quero Acelerar Minha Carreira Agora',
          meta: { url: 'https://mudarcurso.com.br/catalogo' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-f-${timestamp}`,
          type: 'footer_newsletter',
          content: 'COMUNIDADE MUDARCURSO',
          meta: {
            headline: 'COMUNIDADE MUDARCURSO',
            navLinks: [
              { label: 'CATÁLOGO', url: '/catalogo' },
              { label: 'CARREIRAS', url: '/carreiras' },
              { label: 'CHECKOUT', url: '/checkout' },
            ],
            copyrightText: '© 2026 Comunidade MudarCurso',
            addressLine1: 'Rua Guaporé, 5333',
            addressLine2: 'Rolim de Moura, RO',
          },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Newsletter Semanal: Acelere Sua Carreira',
        subtitle: 'Dicas práticas, enquetes e planos de ação para a sua semana 🚀',
        canvas_bg_color: '#4c1d95',
        post_bg_color: '#ffffff',
        border_color: '#7c3aed',
        border_radius_px: 12,
        border_width_px: 1,
        padding_px: 32,
        margin_px: 40,
      }))
      setBlocks(newsletterBlocks)
      setSelectedBlockId(newsletterBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Newsletter" aplicado com sucesso!')
    } else if (modelType === 'estudo_caso') {
      const caseBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'heading',
          content: '🏆 Estudo de Caso: Do Zero à Aprovação com o Método MudarCurso',
          styles: { ...paragraphStyles, fontSizePx: 26, fontWeight: 'bold' },
        },
        {
          id: `block-sub-${timestamp}`,
          type: 'subtitle',
          content: 'Como a aluna Mariana estruturou sua rotina e alcançou 960 pontos em Redação',
          styles: { ...paragraphStyles, fontSizePx: 17, fontWeight: 'medium' },
        },
        {
          id: `block-c-${timestamp}`,
          type: 'callout',
          content:
            '📌 Ponto de Partida: Sem tempo para estudar, conciliando trabalho presencial e sem método fixo.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p-${timestamp}`,
          type: 'paragraph',
          content:
            'A virada de chave aconteceu ao aplicar blocos de 30 minutos diários orientados pela Donna no portal da Comunidade. A prática consistente superou longas horas sem foco.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '✨ Ver Trilha Completa do Método MudarCurso',
          meta: { url: '/catalogo' },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Estudo de Caso: Do Zero à Aprovação',
        subtitle: 'A jornada real de quem aplicou o método e transformou resultados',
        canvas_bg_color: '#0f172a',
        post_bg_color: '#f8fafc',
        border_color: '#0ea5e9',
        border_radius_px: 16,
        border_width_px: 2,
        padding_px: 36,
        margin_px: 30,
        advanced_styles: {
          ...prev.advanced_styles,
          blocks: prev.advanced_styles?.blocks,
        },
      }))
      setBlocks(caseBlocks)
      setSelectedBlockId(caseBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Estudo de Caso" aplicado!')
    } else if (modelType === 'comunicado') {
      const comBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'header_block',
          content: 'COMUNICADO OFICIAL • COMUNIDADE MUDARCURSO',
          meta: {
            subtitle: 'Atualização importante sobre calendários e novas turmas',
            badgeText: 'Aviso Institucional',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'Prezados alunos e comunidade: informamos que os novos simulados e laboratórios práticos já estão disponíveis com acesso ilimitado para todos os membros com matrícula ativa.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-c-${timestamp}`,
          type: 'callout',
          content:
            '🔔 Atenção aos prazos: as inscrições para as mentorias ao vivo com a Donna encerram nesta sexta-feira às 23h59.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '📢 Confirmar Minha Vaga na Mentoria',
          meta: { url: '/calendario' },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Comunicado Oficial: Atualização de Turmas e Laboratórios',
        subtitle: 'Novos recursos e orientações para o semestre letivo',
        canvas_bg_color: '#1e1b4b',
        post_bg_color: '#fafafa',
        border_color: '#e11d48',
        border_radius_px: 8,
        border_width_px: 2,
        padding_px: 30,
        margin_px: 20,
        advanced_styles: {
          ...prev.advanced_styles,
          blocks: prev.advanced_styles?.blocks,
        },
      }))
      setBlocks(comBlocks)
      setSelectedBlockId(comBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Comunicado Oficial" aplicado!')
    } else if (modelType === 'abertura_matriculas') {
      const matriculasBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'header_block',
          content: '🎓 MATRÍCULAS OFICIALMENTE ABERTAS • MUDARCURSO',
          meta: {
            subtitle: 'Condições exclusivas de primeiro lote liberadas por tempo limitado!',
            badgeText: 'Lote 1 Confirmado',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '⚡ Bônus Exclusivo de Abertura: Os primeiros 20 inscritos ganham mentoria individual de currículo e 500 XP de boas-vindas!',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'A jornada profissional que você sempre sonhou começa agora. Tenha acesso a formações com aulas 100% práticas, certificados reconhecidos, laboratórios interativos e o acompanhamento pedagógico contínuo da Donna.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-quote-${timestamp}`,
          type: 'quote',
          content:
            'Decisões rápidas constroem carreiras sólidas. Dê o passo que separa o plano da realização profissional.',
          meta: { author: 'Coordenação Pedagógica MudarCurso' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '🎯 Garantir Minha Vaga no Primeiro Lote',
          meta: { url: '/catalogo' },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Abertura de Matrículas: Seu Próximo Salto Profissional Começa Hoje 🎓',
        subtitle: 'Condições exclusivas de primeiro lote liberadas com mentoria e bônus de XP!',
        canvas_bg_color: '#1e3a8a',
        post_bg_color: '#eff6ff',
        border_color: '#3b82f6',
        border_radius_px: 16,
        border_width_px: 2,
        padding_px: 34,
        margin_px: 30,
        advanced_styles: {
          ...prev.advanced_styles,
          blocks: prev.advanced_styles?.blocks,
        },
      }))
      setBlocks(matriculasBlocks)
      setSelectedBlockId(matriculasBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Abertura de Matrículas" aplicado ao canvas! 🎓')
    } else if (modelType === 'prova_social_numeros') {
      const socialBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'heading',
          content: '📊 Nosso Impacto em Números: Mais de 5.000 Vidas Transformadas!',
          styles: { ...paragraphStyles, fontSizePx: 26, fontWeight: 'bold' },
        },
        {
          id: `block-sub-${timestamp}`,
          type: 'subtitle',
          content:
            'Metodologia comprovada por milhares de alunos aprovados e certificados em todo o país 📈',
          styles: { ...paragraphStyles, fontSizePx: 16, fontWeight: 'medium' },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '🏆 Nossos Marcos Consolidados:\n• +5.400 certificados oficiais emitidos\n• 94% de taxa de aprovação nas avaliações práticas\n• Média de 4,9/5 de satisfação na Comunidade',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'Estes números são o reflexo da dedicação de cada aluno e do suporte 24h da Donna com feedback personalizado em tempo real. Venha somar seu resultado à nossa galeria de aprovados!',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '🚀 Conhecer Histórias de Sucesso no Feed',
          meta: { url: '/comunidade/feed' },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Prova Social em Números: +5.000 Vidas Transformadas 📊',
        subtitle: 'Dados reais de satisfação, aprovação e certificação da nossa comunidade',
        canvas_bg_color: '#065f46',
        post_bg_color: '#ecfdf5',
        border_color: '#10b981',
        border_radius_px: 14,
        border_width_px: 2,
        padding_px: 32,
        margin_px: 28,
        advanced_styles: {
          ...prev.advanced_styles,
          blocks: prev.advanced_styles?.blocks,
        },
      }))
      setBlocks(socialBlocks)
      setSelectedBlockId(socialBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Prova Social com Números" aplicado!')
    } else if (modelType === 'dica_estudo_semana') {
      const semanaBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'header_block',
          content: '🧠 PLANO DE ESTUDO DA SEMANA • FOCO & EFICIÊNCIA',
          meta: {
            subtitle: 'Como planejar seus 30 minutos diários para dobrar o rendimento',
            badgeText: 'Método Semanal',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '💡 Dica da Donna: O segredo da constância não é estudar muito em um dia, é estudar com intenção todos os dias.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'Cronograma Sugerido para esta semana:\n• Segunda a Quarta: 1 aula com mapa mental na Sala de Aula\n• Quinta: 1 simulado cronometrado para testar retenção\n• Sexta: Revisão dos erros com a Donna no Assistente\n• Fim de semana: Conquista de medalhas e desafios na Comunidade',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-poll-${timestamp}`,
          type: 'poll',
          content: 'Qual horário você tem maior rendimento para estudar?',
          meta: {
            question: 'Qual horário você tem maior rendimento para estudar?',
            options: [
              { id: 'opt-1', text: 'Pela manhã antes do trabalho/rotina', votes: 41 },
              { id: 'opt-2', text: 'À tarde nos intervalos e almoço', votes: 22 },
              { id: 'opt-3', text: 'À noite com silêncio e calma', votes: 58 },
            ],
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '📅 Abrir Meu Calendário de Estudos',
          meta: { url: '/comunidade/calendario' },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Dica de Estudo da Semana: O Cronograma Ideal de 30 Minutos 🧠',
        subtitle: 'Estrutura simples e eficiente para manter sua ofensiva viva e produtiva',
        canvas_bg_color: '#581c87',
        post_bg_color: '#faf5ff',
        border_color: '#a855f7',
        border_radius_px: 16,
        border_width_px: 2,
        padding_px: 32,
        margin_px: 28,
        advanced_styles: {
          ...prev.advanced_styles,
          blocks: prev.advanced_styles?.blocks,
        },
      }))
      setBlocks(semanaBlocks)
      setSelectedBlockId(semanaBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Dica de Estudo da Semana" aplicado!')
    } else if (modelType === 'comunicado_importante') {
      const avisoBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'header_block',
          content: '⚠️ COMUNICADO IMPORTANTE • ATENÇÃO AOS PRAZOS',
          meta: {
            subtitle: 'Atualização crítica sobre encerramento de turmas e envio de certificados',
            badgeText: 'Aviso Crítico',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '🔔 Atenção: Alunos com aulas pendentes têm até o próximo domingo para concluir as atividades e garantir a emissão automática do certificado.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'Lembramos que todos os certificados emitidos na Comunidade contam com código de autenticidade rastreável e carga horária válida para prova de títulos e faculdade. Não deixe para a última hora!',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '📜 Concluir Minhas Aulas Pendentes',
          meta: { url: '/comunidade/sala-de-aula' },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Comunicado Importante: Prazo Final para Certificação ⚠️',
        subtitle: 'Orientações oficiais da coordenação sobre conclusão de módulos e emissão',
        canvas_bg_color: '#7f1d1d',
        post_bg_color: '#fef2f2',
        border_color: '#ef4444',
        border_radius_px: 12,
        border_width_px: 2,
        padding_px: 30,
        margin_px: 26,
      }))
      setBlocks(avisoBlocks)
      setSelectedBlockId(avisoBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Comunicado Importante" aplicado!')
    } else if (modelType === 'bastidores_aula') {
      const bastidoresBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'heading',
          content: '🎬 Bastidores da Aula: Como Criamos Nossos Conteúdos Práticos',
          styles: { ...paragraphStyles, fontSizePx: 25, fontWeight: 'bold' },
        },
        {
          id: `block-sub-${timestamp}`,
          type: 'subtitle',
          content:
            'Conheça os bastidores da produção de aulas, laboratórios de prática e inteligência pedagógica 🎥',
          styles: { ...paragraphStyles, fontSizePx: 16, fontWeight: 'medium' },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '✨ Curiosidade: Cada aula do MudarCurso passa por 4 revisões técnicas antes de ir ao ar, garantindo exemplos do mundo real e alinhamento com editais.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'Nesta semana gravamos as novas atualizações dos cursos com exercícios práticos aplicados a ferramentas reais de escritório e resolução passo a passo de questões de concurso.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '💬 Deixar Minha Sugestão de Novo Conteúdo',
          meta: { url: '/comunidade/feed' },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Bastidores da Aula: Como Construímos Seus Laboratórios Práticos 🎬',
        subtitle: 'Transparência e dedicação na produção pedagógica da nossa equipe',
        canvas_bg_color: '#1e293b',
        post_bg_color: '#f8fafc',
        border_color: '#64748b',
        border_radius_px: 14,
        border_width_px: 2,
        padding_px: 32,
        margin_px: 28,
      }))
      setBlocks(bastidoresBlocks)
      setSelectedBlockId(bastidoresBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Bastidores da Aula" aplicado!')
    } else if (modelType === 'promocao_relampago') {
      const promoBlocks: CentralBlock[] = [
        {
          id: `block-h-${timestamp}`,
          type: 'header_block',
          content: '⚡ PROMOÇÃO RELÂMPAGO • 48 HORAS DE OPORTUNIDADE',
          meta: {
            subtitle: 'Acesso completo com condições especiais e bônus de aceleração',
            badgeText: 'Últimas 48h',
            showBadge: true,
          },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-callout-${timestamp}`,
          type: 'callout',
          content:
            '🔥 Oferta Especial: Matricule-se em qualquer formação nesta janela e receba acesso integral à Trilha Concursos + Pacote de Simulados com IA!',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-p1-${timestamp}`,
          type: 'paragraph',
          content:
            'Não perca esta oportunidade de se capacitar com a melhor comunidade de aprendizagem prática do Brasil. Parcelamento facilitado e garantia incondicional de satisfação.',
          styles: { ...paragraphStyles },
        },
        {
          id: `block-cta-${timestamp}`,
          type: 'cta_button',
          content: '⚡ Aproveitar Condição Especial Agora',
          meta: { url: '/catalogo' },
          styles: { ...paragraphStyles },
        },
        {
          id: `block-footer-${timestamp}`,
          type: 'footer_newsletter',
          content: 'COMUNIDADE MUDARCURSO',
          meta: {
            headline: 'COMUNIDADE MUDARCURSO',
            copyrightText: '© 2026 Comunidade MudarCurso • Promoção por Tempo Determinado',
          },
          styles: { ...paragraphStyles },
        },
      ]

      setPost((prev) => ({
        ...prev,
        title: 'Promoção Relâmpago: 48 Horas para Acelerar Sua Carreira ⚡',
        subtitle: 'Condição especial com bônus de trilha e simulados liberados!',
        canvas_bg_color: '#701a75',
        post_bg_color: '#fdf4ff',
        border_color: '#d946ef',
        border_radius_px: 16,
        border_width_px: 2,
        padding_px: 34,
        margin_px: 30,
      }))
      setBlocks(promoBlocks)
      setSelectedBlockId(promoBlocks[0].id)
      setModelsDialogOpen(false)
      toast.success('Modelo "Promoção Relâmpago" aplicado ao canvas! ⚡')
    }
  }

  // Limpar Canvas com confirmação
  const handleClearCanvas = () => {
    const emptyBlock: CentralBlock = {
      id: `block-p-${Date.now()}`,
      type: 'paragraph',
      content: '',
      styles: { ...DEFAULT_PARAGRAPH_STYLES },
    }
    setPost((prev) => ({
      ...prev,
      title: '',
      subtitle: '',
      words_count: 0,
      preview_text: '',
      canvas_bg_color: DEFAULT_POST_STYLES.canvasBg,
      post_bg_color: DEFAULT_POST_STYLES.postBg,
      border_color: DEFAULT_POST_STYLES.borderColor,
      margin_px: DEFAULT_POST_STYLES.margin,
      margin_mode: DEFAULT_POST_STYLES.marginMode,
      padding_px: DEFAULT_POST_STYLES.padding,
      padding_mode: DEFAULT_POST_STYLES.paddingMode,
      border_radius_px: DEFAULT_POST_STYLES.borderRadius,
      border_width_px: DEFAULT_POST_STYLES.borderWidth,
    }))
    updateBlocksWithHistory([emptyBlock])
    setSelectedBlockId(emptyBlock.id)
    setClearDialogOpen(false)
    toast.info('Canvas limpo com sucesso.')
  }

  // Parsear CSV e abrir pré-visualização
  const handleCsvFileUpload = (file: File) => {
    setCsvFileName(file.name)
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target?.result as string
      if (!text) {
        toast.error('Arquivo CSV vazio.')
        return
      }

      // Dividir linhas e colunas (suporta delimitador vírgula ou ponto-e-vírgula)
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)

      if (lines.length < 1) {
        toast.error('Arquivo CSV não contém linhas válidas.')
        return
      }

      const delimiter = lines[0].includes(';') ? ';' : ','
      const headers = lines[0].split(delimiter).map((h) => h.replace(/^"|"$/g, '').trim())

      const rows: Array<Record<string, string>> = []
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(delimiter).map((c) => c.replace(/^"|"$/g, '').trim())
        const row: Record<string, string> = {}
        headers.forEach((h, idx) => {
          row[h || `col_${idx + 1}`] = cols[idx] || ''
        })
        rows.push(row)
      }

      setCsvHeaders(headers)
      setCsvRows(rows)
      setCsvDialogOpen(true)
    }
    reader.onerror = () => {
      toast.error('Erro ao ler o arquivo CSV.')
    }
    reader.readAsText(file)
  }

  // Confirmar importação do CSV para o Canvas
  const handleConfirmCsvImport = () => {
    if (csvRows.length === 0) {
      toast.error('Nenhum registro para importar.')
      return
    }

    const timestamp = Date.now()
    const importedBlocks: CentralBlock[] = []

    // 1 Bloco de título com o nome da importação
    importedBlocks.push({
      id: `block-h-${timestamp}`,
      type: 'heading',
      content: `📊 Dados Importados: ${csvFileName || 'Arquivo CSV'}`,
      styles: { ...paragraphStyles, fontSizePx: 22, fontWeight: 'bold' },
    })

    // Se temos linhas com 'titulo' / 'conteudo' ou colunas genéricas
    csvRows.slice(0, 30).forEach((row, idx) => {
      const keys = Object.keys(row)
      const titleKey = keys.find((k) => /titulo|title|nome|name|assunto/i.test(k))
      const contentKey = keys.find((k) => /conteudo|content|texto|text|descricao|desc/i.test(k))

      if (titleKey && row[titleKey]) {
        importedBlocks.push({
          id: `block-t-${timestamp}-${idx}`,
          type: 'subtitle',
          content: row[titleKey],
          styles: { ...paragraphStyles, fontSizePx: 16, fontWeight: 'bold' },
        })
      }

      if (contentKey && row[contentKey]) {
        importedBlocks.push({
          id: `block-p-${timestamp}-${idx}`,
          type: 'paragraph',
          content: row[contentKey],
          styles: { ...paragraphStyles },
        })
      } else if (!titleKey && !contentKey) {
        // Linha com todas as colunas formatadas
        const summary = keys.map((k) => `${k}: ${row[k]}`).join(' | ')
        importedBlocks.push({
          id: `block-p-${timestamp}-${idx}`,
          type: 'paragraph',
          content: summary,
          styles: { ...paragraphStyles },
        })
      }
    })

    updateBlocksWithHistory((prev) => [...prev, ...importedBlocks])
    setCsvDialogOpen(false)
    toast.success(`${csvRows.length} registro(s) do CSV importados para o post!`)
  }

  // IA CTA no tom da Donna (consultivo, motivacional, com emojis, PT-BR)
  const handleGenerateDonnaCta = async () => {
    try {
      setGeneratingDonnaCta(true)
      const contextText = [
        post.title,
        post.subtitle,
        blocks
          .map((b) => b.content)
          .filter(Boolean)
          .slice(0, 3)
          .join(' '),
      ]
        .filter(Boolean)
        .join(' — ')

      const json = await pb.send<{ result?: { cta_text?: string; cta_subtitle?: string } }>(
        '/backend/v1/posts/ai-assist',
        {
          method: 'POST',
          body: {
            action: 'donna_cta',
            title: post.title || 'Capacitação e Crescimento',
            content: contextText || 'Comunidade MudarCurso',
          },
        },
      )

      const ctaData = json.result || {}
      const text = ctaData.cta_text || '🚀 Transforme Seu Futuro com a Donna!'
      const subtitle =
        ctaData.cta_subtitle || 'Dê o próximo passo rumo à sua aprovação e estabilidade 💜'

      setLastGeneratedCta({ text, subtitle })
      setManualCtaInput(text)
      setCtaModalOpen(true)
      toast.success('CTA motivacional da Donna gerado com sucesso! ✨')
    } catch (err) {
      console.warn('Falha na IA CTA Donna:', err)
      toast.info('IA temporariamente ocupada. Você pode definir seu CTA personalizado manualmente!')
      setLastGeneratedCta(null)
      setManualCtaInput('🚀 Quero Dar o Próximo Passo na Minha Carreira!')
      setCtaModalOpen(true)
    } finally {
      setGeneratingDonnaCta(false)
    }
  }

  // Inserir CTA no Canvas
  const handleApplyCtaToCanvas = (ctaText: string) => {
    if (!ctaText.trim()) return
    const newBlock: CentralBlock = {
      id: `block-cta-${Date.now()}`,
      type: 'cta_button',
      content: ctaText.trim(),
      meta: { url: 'https://mudarcurso.com.br/catalogo' },
      styles: { ...paragraphStyles },
    }
    updateBlocksWithHistory((prev) => [...prev, newBlock])
    setSelectedBlockId(newBlock.id)
    setCtaModalOpen(false)
    toast.success('Botão de CTA adicionado ao post!')
  }

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'D'

  return (
    <div className="min-h-screen bg-[#fcfbfe] dark:bg-[#0c0916] text-foreground flex flex-col antialiased">
      {/* ========================================================= */}
      {/* BARRA SUPERIOR (Fiel à Captura 1 e 2) */}
      {/* ========================================================= */}
      <header className="sticky top-0 z-40 h-14 border-b border-border/80 bg-background/95 backdrop-blur-md px-4 flex items-center justify-between gap-3 shadow-2xs">
        {/* Lado Esquerdo: Botão "← Saída" + Breadcrumb de Passos */}
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/comunidade/central/posts')}
            className="h-8 rounded-xl text-xs font-bold gap-1 border-border/80 hover:bg-muted"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Saída</span>
          </Button>

          <div className="h-4 w-px bg-border hidden sm:block" />

          {/* Breadcrumb estilo beehiiv: Compor — Público — E-mail — Web — Análise */}
          <nav className="hidden lg:flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <span className="text-foreground font-black">Compor</span>
            <span>—</span>
            <span className="hover:text-foreground cursor-pointer">Público</span>
            <span>—</span>
            <span className="hover:text-foreground cursor-pointer">E-mail</span>
            <span>—</span>
            <span className="hover:text-foreground cursor-pointer">Web</span>
            <span>—</span>
            <span className="hover:text-foreground cursor-pointer">Análise</span>
          </nav>
        </div>

        {/* Centro / Direita: Status, Palavras, Ícones, Pré-visualização, Próximo, Avatar */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Status Badge: Rascunho | Sincronizado / Salvando... (reflete autosave real) */}
          <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border bg-muted/40 text-[11px] font-bold text-muted-foreground">
            <span className="text-foreground font-black capitalize">
              {post.status || 'Rascunho'}
            </span>
            <span>|</span>
            {saving ? (
              <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1">
                Salvando...
              </span>
            ) : autoSavedAt ? (
              <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                Salvo às {autoSavedAt}
              </span>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                Sincronizado{' '}
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              </span>
            )}
          </div>

          {/* Contador de palavras: 662 palavras */}
          <div className="hidden sm:flex items-center gap-1 text-xs font-semibold text-muted-foreground px-2 py-1">
            <span className="font-mono text-[11px] font-bold">{post.words_count || 662}</span>
            <span>palavras</span>
          </div>

          {/* Barra de Ações Rápidas (Ícones estilo beehiiv: buscar, desfazer/refazer, comentário, link, salvar, ordenar) */}
          <div className="hidden xl:flex items-center gap-1 border-l border-r border-border px-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
              title="Buscar"
            >
              <Search className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={`h-8 w-8 rounded-lg ${
                historyIndex > 0
                  ? 'text-muted-foreground hover:text-foreground'
                  : 'text-muted-foreground/40 cursor-not-allowed'
              }`}
              title="Desfazer (Ctrl+Z)"
              onClick={handleUndo}
              disabled={historyIndex <= 0}
            >
              <Undo2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={`h-8 w-8 rounded-lg ${
                historyIndex < history.length - 1
                  ? 'text-muted-foreground hover:text-foreground'
                  : 'text-muted-foreground/40 cursor-not-allowed'
              }`}
              title="Refazer (Ctrl+Shift+Z)"
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
            >
              <Redo2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
              title="Comentários"
              onClick={() => toast.info('Visualizador de comentários ativo')}
            >
              <MessageSquare className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
              title="Copiar link do editor"
              onClick={() => {
                navigator.clipboard.writeText(window.location.href)
                toast.success('Link do editor copiado!')
              }}
            >
              <Link2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleSave()}
              disabled={saving}
              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
              title="Salvar rascunho"
            >
              {saving ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
              title="Ordenar blocos"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
            </Button>
          </div>

          {/* Botão Despublicar (se já publicado ou agendado) */}
          {(post.status === 'publicado' || post.status === 'agendado') && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleSave('rascunho')}
              disabled={saving}
              className="h-8 rounded-xl text-xs font-bold text-amber-700 hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-950/40 border-amber-300 gap-1"
              title="Voltar post para rascunho e ocultar espelho no Feed"
            >
              Despublicar
            </Button>
          )}

          {/* Badge se o post estiver agendado */}
          {post.status === 'agendado' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300 font-bold text-xs border border-pink-200 dark:border-pink-900">
              <Calendar className="h-3 w-3" />
              <span>
                Agendado{' '}
                {post.scheduled_at
                  ? `para ${new Date(post.scheduled_at).toLocaleDateString('pt-BR')} às ${new Date(post.scheduled_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
                  : ''}
              </span>
            </span>
          )}

          {/* Botão Agendar / Configurar Publicação */}
          <Button
            size="sm"
            variant="outline"
            onClick={() => setAdvancedConfigOpen(true)}
            disabled={saving}
            className="h-8 rounded-xl border-pink-300 dark:border-pink-800 text-pink-700 dark:text-pink-300 hover:bg-pink-50 dark:hover:bg-pink-950/40 font-bold text-xs px-2.5 gap-1"
            title="Agendar data e horário para publicação automática"
          >
            <Calendar className="h-3.5 w-3.5 text-pink-600" />
            <span className="hidden sm:inline">Agendar</span>
          </Button>

          {/* Botão Publicar / Próximo (escuro) */}
          <Button
            size="sm"
            onClick={() => handleSave('publicado')}
            disabled={saving}
            className="h-8 rounded-xl bg-[#0f0a1d] hover:bg-[#1f153d] text-white font-black text-xs px-3 shadow-sm"
          >
            {saving ? <RefreshCw className="h-3 w-3 animate-spin mr-1" /> : null}
            {post.status === 'publicado' ? 'Re-publicar' : 'Publicar Agora'}
          </Button>

          {/* Pré-visualização com Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-8 rounded-xl text-xs font-bold gap-1 border-border/80"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Pré-visualização</span>
                <ChevronDown className="h-3 w-3 opacity-60 ml-0.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-48 rounded-xl p-1.5 text-xs font-semibold"
            >
              <DropdownMenuItem onClick={() => setPreviewMode('email')} className="cursor-pointer">
                Visualização E-mail
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setPreviewMode('web')} className="cursor-pointer">
                Visualização Web
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  const targetUrl = post.id
                    ? `/comunidade/central/posts/${post.id}/visualizar`
                    : `/comunidade/post/${post.slug || 'preview'}`
                  window.open(targetUrl, '_blank')
                }}
                className="cursor-pointer text-violet-600 font-bold"
              >
                Abrir em Nova Aba (Página Pública)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Botão Importar Texto / HTML em Blocos Estruturados */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setImportModalOpen(true)}
            className="h-8 rounded-xl text-xs font-bold gap-1.5 border-violet-200 dark:border-violet-900 bg-violet-50/50 dark:bg-violet-950/30 text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/40"
            title="Importar texto livre ou HTML e converter em blocos editáveis"
          >
            <Sparkles className="h-3.5 w-3.5 text-violet-600" />
            <span>Importar</span>
          </Button>

          {/* Botão Modelos Prontos (Frente 3) */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setModelsDialogOpen(true)}
            className="h-8 rounded-xl text-xs font-bold gap-1.5 border-border hover:bg-muted text-foreground"
            title="Modelos Prontos (Newsletter, Estudo de Caso, Comunicado Oficial)"
          >
            <LayoutTemplate className="h-3.5 w-3.5 text-indigo-600" />
            <span className="hidden lg:inline">Modelos</span>
          </Button>

          {/* Botão Importar CSV (Frente 3) */}
          <label className="cursor-pointer">
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleCsvFileUpload(file)
                e.target.value = ''
              }}
            />
            <span className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl border border-border text-xs font-bold bg-background hover:bg-muted text-foreground transition select-none">
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              <span className="hidden lg:inline">Importar CSV</span>
            </span>
          </label>

          {/* Botão IA CTA Donna (Frente 3) */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleGenerateDonnaCta}
            disabled={generatingDonnaCta}
            className="h-8 rounded-xl text-xs font-bold gap-1.5 border-pink-200 dark:border-pink-900 bg-pink-50/50 dark:bg-pink-950/30 text-pink-700 dark:text-pink-300 hover:bg-pink-100 dark:hover:bg-pink-900/40"
            title="Gerar CTA persuasivo com a IA no tom da Donna"
          >
            {generatingDonnaCta ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin text-pink-600" />
            ) : (
              <Bot className="h-3.5 w-3.5 text-pink-600" />
            )}
            <span className="hidden md:inline">IA CTA</span>
          </Button>

          {/* Botão Limpar Canvas (Frente 3) */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setClearDialogOpen(true)}
            className="h-8 rounded-xl text-xs font-bold gap-1.5 border-border hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 text-muted-foreground"
            title="Limpar todo o canvas com confirmação"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Limpar</span>
          </Button>

          {/* Botão de Inserir Novos Blocos no Topo */}
          <BlockInsertMenu
            onInsertBlock={(type) => handleInsertBlockFromSlash(type)}
            buttonText="Inserir Bloco"
          />

          {/* Botão Configuração Avançada */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAdvancedConfigOpen(true)}
            className="h-8 rounded-xl text-xs font-bold gap-1.5 border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40"
            title="Configuração Avançada (Slug, SEO, E-mail Marketing)"
          >
            <Settings className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Config. Avançada</span>
          </Button>

          {/* Botão Compartilhar */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShareModalOpen(true)}
            className="h-8 rounded-xl text-xs font-bold gap-1.5 border-border"
            title="Compartilhar post"
          >
            <Share2 className="h-3.5 w-3.5 text-violet-600" />
            <span className="hidden sm:inline">Compartilhar</span>
          </Button>

          {/* Botão Prévia do Aluno */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setStudentPreviewOpen(true)}
            className="h-8 rounded-xl text-xs font-bold gap-1.5 border-border text-foreground"
            title="Ver como Aluno"
          >
            <Eye className="h-3.5 w-3.5 text-pink-600" />
            <span className="hidden sm:inline">👁 Ver como Aluno</span>
          </Button>

          {/* Avatar do Autor */}
          <div className="h-7 w-7 rounded-full bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 font-black text-xs flex items-center justify-center border border-emerald-500/30">
            {userInitial}I
          </div>

          {/* Alternar visibilidade do painel de estilo */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground lg:hidden"
            title="Estilo"
          >
            <Layers className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* ========================================================= */}
      {/* CORPO DO EDITOR: CANVAS CENTRAL (ROXO) + PAINEL DE ESTILO */}
      {/* ========================================================= */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* CANVAS ROXO (Cor de fundo configurável ao vivo) */}
        <main
          ref={editorContainerRef}
          className="flex-1 overflow-y-auto p-4 sm:p-8 flex flex-col items-center justify-start transition-colors duration-200 relative min-h-[calc(100vh-56px)]"
          style={{ backgroundColor: currentStyles.canvasBg }}
        >
          {/* Banner de Anúncio Flutuante Dentro do Canvas (Fiel à Captura 1) */}
          {showAdBanner && (
            <div className="w-full max-w-[680px] rounded-2xl bg-white dark:bg-card border border-border shadow-xl p-4 sm:p-5 mb-6 space-y-3 relative animate-in fade-in zoom-in-95">
              <button
                type="button"
                onClick={() => setShowAdBanner(false)}
                className="absolute top-3 right-3 p-1 rounded-md text-muted-foreground hover:bg-muted"
                title="Fechar banner"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="space-y-0.5 pr-6">
                <h4 className="text-sm font-black text-foreground">
                  Ganhe dinheiro com esta newsletter!
                </h4>
                <p className="text-xs text-muted-foreground">
                  Faça upgrade para o plano Lite para resgatá-los e começar a ganhar.
                </p>
              </div>

              {/* Logos de Parceiros (Particle, Kalshi, Front + 12 mais) */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <div className="px-3 py-1.5 rounded-lg border border-border bg-muted/30 font-black text-xs tracking-wider">
                  PARTICLE
                </div>
                <div className="px-3 py-1.5 rounded-lg border border-border bg-muted/30 font-black text-xs text-emerald-600 tracking-wider">
                  Kalshi
                </div>
                <div className="px-3 py-1.5 rounded-lg border border-border bg-muted/30 font-black text-xs text-indigo-600 tracking-wider">
                  Front
                </div>
                <span className="text-xs font-bold text-muted-foreground">+ 12 mais</span>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => navigate('/comunidade/central/anuncios')}
                  className="w-full py-2 rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/50 dark:bg-violet-950/30 text-violet-700 dark:text-violet-300 font-extrabold text-xs flex items-center justify-center gap-1.5 hover:bg-violet-100 transition"
                >
                  <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                  <span>Veja as ofertas disponíveis</span>
                </button>
              </div>
            </div>
          )}

          {/* CARTÃO DO POST — O NÚCLEO DO EDITOR AO VIVO (Capturas 1, 2 e 3) */}
          <div
            className={cn(
              'w-full transition-all duration-150 relative shadow-2xl',
              previewMode === 'email' ? 'max-w-[640px]' : 'max-w-[800px]',
            )}
            style={{
              backgroundColor: currentStyles.postBg,
              borderColor: currentStyles.borderColor,
              borderWidth: `${currentStyles.borderWidth}px`,
              borderStyle: currentStyles.borderWidth > 0 ? 'solid' : 'none',
              borderRadius: `${currentStyles.borderRadius}px`,
              padding: `${currentStyles.padding}px`,
              marginTop: `${currentStyles.margin}px`,
              marginBottom: `${currentStyles.margin}px`,
              color: currentStyles.textColor,
              fontFamily: currentStyles.fontFamily,
            }}
          >
            {/* Âncoras Roxas Laterais (Alças de seleção fiéis à captura 1 e 2) */}
            <div className="absolute -left-3 top-1/4 -translate-y-1/2 h-7 w-7 rounded-lg bg-violet-700 text-white flex items-center justify-center shadow-md cursor-grab active:cursor-grabbing">
              <Anchor className="h-3.5 w-3.5" />
            </div>
            <div className="absolute -left-3 top-3/4 -translate-y-1/2 h-7 w-7 rounded-lg bg-violet-700 text-white flex items-center justify-center shadow-md cursor-grab active:cursor-grabbing">
              <Anchor className="h-3.5 w-3.5" />
            </div>

            {/* Conteúdo do Post Editável */}
            <div className="space-y-4">
              {/* Título do Post (Editável) */}
              <input
                type="text"
                value={post.title || ''}
                onChange={(e) => setPost({ ...post, title: e.target.value })}
                placeholder="New post"
                className="w-full text-3xl sm:text-4xl font-black tracking-tight bg-transparent border-0 p-0 focus:outline-none focus:ring-0 text-inherit placeholder:opacity-50"
              />

              {/* Legenda (Editável estilo rosa/roxo da captura 1) */}
              <input
                type="text"
                value={post.subtitle || ''}
                onChange={(e) => setPost({ ...post, subtitle: e.target.value })}
                placeholder="Adicionar legenda..."
                className="w-full text-base sm:text-lg font-bold text-pink-600 dark:text-pink-400 bg-transparent border-0 p-0 focus:outline-none focus:ring-0 placeholder:text-pink-400/60"
              />

              {/* Link: Leia Online */}
              <div>
                <a
                  href="#"
                  onClick={(e) => e.preventDefault()}
                  className="text-xs font-bold text-violet-700 dark:text-violet-300 underline hover:opacity-80"
                >
                  Leia Online
                </a>
              </div>

              {/* Bloco de Conteúdo Fiel à Captura 1 */}
              <div className="space-y-4 pt-3 border-t border-black/10 dark:border-white/10">
                {/* Título com Emoji: PÍLULAS INSPIRE-ME AÇÃO! */}
                <h3 className="text-lg sm:text-xl font-black text-pink-600 dark:text-pink-400 tracking-tight flex items-center gap-2">
                  <span>🧠</span>
                  <span>PÍLULAS INSPIRE-ME AÇÃO!</span>
                </h3>

                <p className="text-sm font-semibold text-violet-900 dark:text-violet-200 leading-relaxed">
                  Você tem dois minutos? Comece suas manhãs com uma DOSE de inspiração carregada de
                  energia nuclear que vai acender o seu dia.
                </p>

                {/* Linha com Destaques e Emojis da Captura 1 */}
                <div className="flex flex-wrap items-center gap-2 text-xs font-black text-foreground">
                  <span className="italic underline">Diga “oi”👋</span>
                  <span>|</span>
                  <span className="underline">Comunidade 👥</span>
                  <span>|</span>
                  <span className="underline">Seja Premium 📶</span>
                  <span>|</span>
                  <span className="underline">Afiliado 💸</span>
                </div>

                {/* Bloco Centralizado: PARE E FLUA! */}
                <div className="text-center py-2 space-y-1">
                  <span className="text-xs font-black uppercase tracking-wider text-pink-600 dark:text-pink-400 block">
                    PARE E FLUA!
                  </span>
                  <h4 className="text-base sm:text-lg font-black text-foreground tracking-tight">
                    Extraia da SUA sabedoria interior.
                  </h4>
                </div>

                {/* ======================================================= */}
                {/* LISTA DE BLOCOS DINÂMICOS DO POST COM HANDLE E SLASH */}
                {/* ======================================================= */}
                <div className="space-y-3 pt-2">
                  {blocks.map((b, index) => {
                    const isSelected = selectedBlockId === b.id

                    return (
                      <div key={b.id} className="relative group/block transition-all">
                        {/* HANDLE LATERAL COM OS 6 PONTINHOS (Fiel à Captura 2) */}
                        <div className="absolute -left-10 top-2 flex items-center gap-1 opacity-0 group-hover/block:opacity-100 transition-opacity">
                          {/* Botão + rápido para inserir */}
                          <button
                            type="button"
                            onClick={() => {
                              setSlashInsertIndex(index + 1)
                              setSlashMenuOpen(true)
                            }}
                            className="h-6 w-6 rounded-md bg-white/90 dark:bg-card/90 shadow-sm border border-border flex items-center justify-center text-muted-foreground hover:text-violet-600 hover:bg-violet-50 transition"
                            title="Inserir bloco abaixo"
                          >
                            <Plus className="h-3 w-3" />
                          </button>

                          {/* Handle de 6 pontinhos que abre o MENU DE CONTEXTO DO BLOCO */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedBlockId(b.id)
                              setStyleTab('paragraph')
                              if (contextMenuBlockId === b.id) {
                                setContextMenuBlockId(null)
                              } else {
                                setContextMenuBlockId(b.id)
                              }
                            }}
                            className={cn(
                              'h-6 w-6 rounded-md bg-white/90 dark:bg-card/90 shadow-sm border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition cursor-pointer',
                              contextMenuBlockId === b.id
                                ? 'bg-violet-600 text-white border-violet-600'
                                : '',
                            )}
                            title="Opções do bloco"
                          >
                            <GripVertical className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Renderizador do Bloco Interativo */}
                        <div
                          onClick={() => {
                            setSelectedBlockId(b.id)
                            setStyleTab('paragraph')
                          }}
                        >
                          <CentralInteractiveBlock
                            block={b}
                            isEditing={true}
                            isSelected={isSelected}
                            inheritedStyles={paragraphStyles}
                            onUpdateBlock={(patch) => {
                              updateBlocksWithHistory((prev) =>
                                prev.map((item) =>
                                  item.id === b.id ? { ...item, ...patch } : item,
                                ),
                              )
                            }}
                            onSelectBlock={() => {
                              setSelectedBlockId(b.id)
                              setStyleTab('paragraph')
                            }}
                          />
                        </div>

                        {/* MENU DE CONTEXTO DO BLOCO POPUP (Fiel à Captura 2) */}
                        {contextMenuBlockId === b.id && (
                          <div className="absolute left-0 top-8 z-50">
                            <CentralBlockContextMenu
                              block={b}
                              onGroupSection={handleGroupSection}
                              onAddComment={handleAddComment}
                              onApplyStylePreset={handleApplyStylePreset}
                              onSetVisibility={handleSetVisibility}
                              onSetAnchor={handleSetAnchor}
                              onResetFormatting={handleResetFormatting}
                              onDuplicate={handleDuplicateBlock}
                              onCopyToClipboard={handleCopyToClipboard}
                              onDelete={handleDeleteBlock}
                              onMoveUp={handleMoveUpBlock}
                              onMoveDown={handleMoveDownBlock}
                              onToggleEnabled={handleToggleBlockEnabled}
                              onClose={() => setContextMenuBlockId(null)}
                            />
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>

                {/* BOTÃO E TRIGGER DO SLASH MENU "/" (Fiel à Captura 3) */}
                <div className="relative pt-3 border-t border-dashed border-border/80">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSlashInsertIndex(blocks.length)
                        setSlashMenuOpen(!slashMenuOpen)
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-violet-200 dark:border-violet-800 bg-white/80 dark:bg-card/80 text-violet-700 dark:text-violet-300 font-bold text-xs hover:bg-violet-50 transition shadow-2xs"
                    >
                      <span className="font-mono font-black text-sm">/</span>
                      <span>
                        Digite '/' para inserir blocos (Enquete, Pesquisa, Embed, Dados...)
                      </span>
                    </button>
                  </div>

                  {/* Popover do Slash Menu */}
                  {slashMenuOpen && (
                    <div className="absolute left-0 top-12 z-50 animate-in fade-in zoom-in-95">
                      <div className="p-2 mb-1 bg-white dark:bg-card rounded-xl border border-border shadow-md">
                        <Input
                          placeholder="Buscar bloco ou ferramenta..."
                          value={slashSearch}
                          onChange={(e) => setSlashSearch(e.target.value)}
                          className="h-8 text-xs bg-muted/30"
                          autoFocus
                        />
                      </div>
                      <CentralSlashMenu
                        searchFilter={slashSearch}
                        onSelect={handleInsertBlockFromSlash}
                        onClose={() => {
                          setSlashMenuOpen(false)
                          setSlashSearch('')
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Toggle Flutuante Inferior: "Postagem por e-mail | Postagem na web" (Captura 1) */}
            <div className="mt-8 flex justify-center">
              <div className="inline-flex items-center p-1 rounded-xl bg-white/90 dark:bg-card/90 backdrop-blur-md border border-border shadow-md text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setPreviewMode('email')}
                  className={cn(
                    'px-3 py-1.5 rounded-lg transition-all',
                    previewMode === 'email'
                      ? 'bg-muted text-foreground font-black shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  Postagem por e-mail
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('web')}
                  className={cn(
                    'px-3 py-1.5 rounded-lg transition-all',
                    previewMode === 'web'
                      ? 'bg-muted text-foreground font-black shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  Postagem na web
                </button>
              </div>
            </div>
          </div>
        </main>

        {/* ========================================================= */}
        {/* PAINEL DIREITO DE ESTILO (Capturas 1 e 2) */}
        {/* ========================================================= */}
        <aside
          className={cn(
            'w-80 shrink-0 border-l border-border/80 bg-background/95 backdrop-blur-md flex flex-col justify-between transition-all z-20',
            sidebarOpen ? 'block' : 'hidden lg:block',
          )}
          style={{ height: 'calc(100vh - 56px)' }}
        >
          {/* Topo do Painel com Breadcrumb Interativo de Estilo */}
          <div className="p-4 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-black tracking-tight text-foreground">
              <span className="text-muted-foreground">Estilo</span>
              <span className="text-muted-foreground">&gt;</span>
              {styleTab === 'paragraph' ? (
                <>
                  <span
                    onClick={() => setStyleTab('post')}
                    className="hover:underline cursor-pointer text-muted-foreground"
                  >
                    Postagem
                  </span>
                  <span className="text-muted-foreground">&gt;</span>
                  <span className="text-violet-600 dark:text-violet-400">Parágrafo</span>
                </>
              ) : (
                <span className="text-violet-600 dark:text-violet-400">Post</span>
              )}
            </div>

            <div className="flex items-center gap-1">
              {autoSavedAt && (
                <span className="mr-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                  Salvo {autoSavedAt}
                </span>
              )}
              {/* Alternar abas Post / Parágrafo */}
              <Button
                variant={styleTab === 'paragraph' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setStyleTab(styleTab === 'paragraph' ? 'post' : 'paragraph')}
                className={cn(
                  'h-7 px-2 rounded-lg text-[10px] font-bold',
                  styleTab === 'paragraph' ? 'bg-violet-600 text-white' : 'text-muted-foreground',
                )}
                title="Alternar entre estilo geral do Post e estilo do Parágrafo"
              >
                {styleTab === 'paragraph' ? 'Parágrafo' : 'Post'}
              </Button>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleSave()}
                className="h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground"
                title="Salvar Estilo"
              >
                <Save className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Conteúdo do Painel Lateral */}
          <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
            {/* Se aba for PARÁGRAFO (Fiel à Captura 2: Estilo > Postagem > Parágrafo) */}
            {styleTab === 'paragraph' ? (
              <CentralParagraphStylePanel
                styles={paragraphStyles}
                onChange={updateParagraphStyle}
                selectedBlockId={selectedBlockId || undefined}
              />
            ) : (
              /* Se aba for POST (Fiel à Captura 1: Estilo > Post) */
              <>
                {/* --------------------------------------------------------- */}
                {/* GRUPO 1: PREENCHER (Tela, Publicar, Fronteira postal) */}
                {/* --------------------------------------------------------- */}
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => toggleSection('preencher')}
                    className="w-full flex items-center justify-between font-black text-xs text-foreground uppercase tracking-wider py-1"
                  >
                    <div className="flex items-center gap-2">
                      <Droplet className="h-3.5 w-3.5 text-violet-600" />
                      <span>Preencher</span>
                    </div>
                    <ChevronDown
                      className={cn(
                        'h-3.5 w-3.5 transition-transform text-muted-foreground',
                        openSections.preencher ? 'rotate-180' : '',
                      )}
                    />
                  </button>

                  {openSections.preencher && (
                    <div className="space-y-3 pt-1">
                      {/* Cor da Tela (Canvas #6B03ED) */}
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-muted-foreground">Tela</span>
                        <div className="flex items-center gap-2">
                          <div className="relative flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-card shadow-2xs">
                            <input
                              type="color"
                              value={currentStyles.canvasBg}
                              onChange={(e) => updateStyle('canvasBg', e.target.value)}
                              className="h-4 w-4 rounded cursor-pointer border-0 p-0 bg-transparent"
                            />
                            <span className="font-mono text-[11px] font-black uppercase">
                              {currentStyles.canvasBg}
                            </span>
                            <ChevronRight className="h-3 w-3 text-muted-foreground opacity-60" />
                          </div>
                        </div>
                      </div>

                      {/* Cor do Post / Publicar (#F8EAFF) */}
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-muted-foreground">Publicar</span>
                        <div className="flex items-center gap-2">
                          <div className="relative flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-card shadow-2xs">
                            <input
                              type="color"
                              value={currentStyles.postBg}
                              onChange={(e) => updateStyle('postBg', e.target.value)}
                              className="h-4 w-4 rounded cursor-pointer border-0 p-0 bg-transparent"
                            />
                            <span className="font-mono text-[11px] font-black uppercase">
                              {currentStyles.postBg}
                            </span>
                            <ChevronRight className="h-3 w-3 text-muted-foreground opacity-60" />
                          </div>
                        </div>
                      </div>

                      {/* Cor da Fronteira Postal (#6B03ED) */}
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-muted-foreground">Fronteira postal</span>
                        <div className="flex items-center gap-2">
                          <div className="relative flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-card shadow-2xs">
                            <input
                              type="color"
                              value={currentStyles.borderColor}
                              onChange={(e) => updateStyle('borderColor', e.target.value)}
                              className="h-4 w-4 rounded cursor-pointer border-0 p-0 bg-transparent"
                            />
                            <span className="font-mono text-[11px] font-black uppercase">
                              {currentStyles.borderColor}
                            </span>
                            <ChevronRight className="h-3 w-3 text-muted-foreground opacity-60" />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="h-px bg-border/80" />

                {/* --------------------------------------------------------- */}
                {/* GRUPO 2: ESPAÇAMENTO (Margem, Acolchoamento 30) */}
                {/* --------------------------------------------------------- */}
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => toggleSection('espacamento')}
                    className="w-full flex items-center justify-between font-black text-xs text-foreground uppercase tracking-wider py-1"
                  >
                    <div className="flex items-center gap-2">
                      <Layers className="h-3.5 w-3.5 text-violet-600" />
                      <span>Espaçamento</span>
                    </div>
                    <ChevronDown
                      className={cn(
                        'h-3.5 w-3.5 transition-transform text-muted-foreground',
                        openSections.espacamento ? 'rotate-180' : '',
                      )}
                    />
                  </button>

                  {openSections.espacamento && (
                    <div className="space-y-4 pt-1">
                      {/* Margem */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-muted-foreground">Margem</span>
                          <div className="flex items-center gap-1.5">
                            <div className="flex items-center border border-border rounded-lg bg-card px-2 py-0.5 shadow-2xs">
                              <input
                                type="number"
                                min={0}
                                max={120}
                                value={currentStyles.margin}
                                onChange={(e) =>
                                  updateStyle('margin', Math.max(0, parseInt(e.target.value) || 0))
                                }
                                className="w-10 text-center font-bold text-xs bg-transparent border-0 p-0 focus:outline-none"
                              />
                              <span className="text-[10px] text-muted-foreground font-mono">
                                px
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => updateStyle('marginMode', 'all')}
                              className={cn(
                                'p-1.5 rounded-lg border text-muted-foreground transition',
                                currentStyles.marginMode === 'all'
                                  ? 'bg-violet-100 text-violet-700 border-violet-300 dark:bg-violet-950/60 dark:text-violet-300'
                                  : 'bg-card border-border hover:bg-muted',
                              )}
                              title="Aplicar aos 4 lados"
                            >
                              <Square className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => updateStyle('marginMode', 'individual')}
                              className={cn(
                                'p-1.5 rounded-lg border text-muted-foreground transition',
                                currentStyles.marginMode === 'individual'
                                  ? 'bg-violet-100 text-violet-700 border-violet-300 dark:bg-violet-950/60 dark:text-violet-300'
                                  : 'bg-card border-border hover:bg-muted',
                              )}
                              title="Lados individuais"
                            >
                              <Maximize2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Acolchoamento */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-muted-foreground">Acolchoamento</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => updateStyle('paddingMode', 'all')}
                              className={cn(
                                'p-1.5 rounded-lg border text-muted-foreground transition',
                                currentStyles.paddingMode === 'all'
                                  ? 'bg-violet-100 text-violet-700 border-violet-300 dark:bg-violet-950/60 dark:text-violet-300'
                                  : 'bg-card border-border hover:bg-muted',
                              )}
                            >
                              <Square className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => updateStyle('paddingMode', 'vertical')}
                              className={cn(
                                'p-1.5 rounded-lg border text-muted-foreground transition',
                                currentStyles.paddingMode === 'vertical'
                                  ? 'bg-violet-100 text-violet-700 border-violet-300 dark:bg-violet-950/60 dark:text-violet-300'
                                  : 'bg-card border-border hover:bg-muted',
                              )}
                            >
                              <Maximize2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between border border-border rounded-xl bg-card p-1.5">
                          <div className="flex items-center gap-1 text-[11px] font-mono text-muted-foreground px-2">
                            <span>⊤</span>
                            <span>/</span>
                            <span>⊥</span>
                          </div>
                          <div className="flex items-center gap-1 pr-1">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={currentStyles.padding}
                              onChange={(e) =>
                                updateStyle('padding', Math.max(0, parseInt(e.target.value) || 0))
                              }
                              className="w-12 text-center font-black text-xs bg-muted/40 rounded-lg py-1 border-0 focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="h-px bg-border/80" />

                {/* --------------------------------------------------------- */}
                {/* GRUPO 3: CONTORNO (Raio do Canto 10px, Largura da borda 0px) */}
                {/* --------------------------------------------------------- */}
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => toggleSection('contorno')}
                    className="w-full flex items-center justify-between font-black text-xs text-foreground uppercase tracking-wider py-1"
                  >
                    <div className="flex items-center gap-2">
                      <Square className="h-3.5 w-3.5 text-violet-600" />
                      <span>Contorno</span>
                    </div>
                    <ChevronDown
                      className={cn(
                        'h-3.5 w-3.5 transition-transform text-muted-foreground',
                        openSections.contorno ? 'rotate-180' : '',
                      )}
                    />
                  </button>

                  {openSections.contorno && (
                    <div className="space-y-4 pt-1">
                      {/* Raio do canto */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-muted-foreground">raio do canto</span>
                          <div className="flex items-center gap-1.5">
                            <div className="flex items-center border border-border rounded-lg bg-card px-2 py-0.5 shadow-2xs">
                              <input
                                type="number"
                                min={0}
                                max={60}
                                value={currentStyles.borderRadius}
                                onChange={(e) =>
                                  updateStyle(
                                    'borderRadius',
                                    Math.max(0, parseInt(e.target.value) || 0),
                                  )
                                }
                                className="w-10 text-center font-bold text-xs bg-transparent border-0 p-0 focus:outline-none"
                              />
                              <span className="text-[10px] text-muted-foreground font-mono">
                                px
                              </span>
                            </div>
                            <button
                              type="button"
                              className="p-1.5 rounded-lg border border-border bg-card text-muted-foreground hover:bg-muted"
                            >
                              <Square className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={40}
                          value={currentStyles.borderRadius}
                          onChange={(e) =>
                            updateStyle('borderRadius', parseInt(e.target.value) || 0)
                          }
                          className="w-full accent-violet-600"
                        />
                      </div>

                      {/* Largura da borda */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-muted-foreground">Largura da borda</span>
                          <div className="flex items-center gap-1.5">
                            <div className="flex items-center border border-border rounded-lg bg-card px-2 py-0.5 shadow-2xs">
                              <input
                                type="number"
                                min={0}
                                max={20}
                                value={currentStyles.borderWidth}
                                onChange={(e) =>
                                  updateStyle(
                                    'borderWidth',
                                    Math.max(0, parseInt(e.target.value) || 0),
                                  )
                                }
                                className="w-10 text-center font-bold text-xs bg-transparent border-0 p-0 focus:outline-none"
                              />
                              <span className="text-[10px] text-muted-foreground font-mono">
                                px
                              </span>
                            </div>
                            <button
                              type="button"
                              className="p-1.5 rounded-lg border border-border bg-card text-muted-foreground hover:bg-muted"
                            >
                              <Square className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={12}
                          value={currentStyles.borderWidth}
                          onChange={(e) =>
                            updateStyle('borderWidth', parseInt(e.target.value) || 0)
                          }
                          className="w-full accent-violet-600"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Rodapé do Painel de Estilo: Botão Salvar e Status */}
          <div className="p-4 border-t border-border bg-muted/20 space-y-2">
            <Button
              onClick={() => handleSave()}
              disabled={saving}
              className="w-full rounded-xl text-xs font-black bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-md shadow-violet-500/20"
            >
              {saving ? (
                <RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5 mr-1.5" />
              )}
              Salvar Estilo do Post
            </Button>
            <div className="text-[11px] text-center text-muted-foreground font-medium">
              Aplicações ao vivo persistem por post
            </div>
          </div>
        </aside>
      </div>

      {/* Modal de Compartilhamento Web & WhatsApp ao Publicar */}
      {post.id && (
        <CentralPostShareModal
          open={shareModalOpen}
          onOpenChange={setShareModalOpen}
          post={{
            id: post.id,
            title: post.title || 'Boletim Oficial',
            subtitle: post.subtitle,
            slug: post.slug,
            cover_image: post.cover_image,
            author_name: post.author_name,
          }}
        />
      )}

      {/* Modal de Configuração Avançada do Post */}
      <PostAdvancedConfigModal
        open={advancedConfigOpen}
        onOpenChange={setAdvancedConfigOpen}
        postId={post.id}
        postTitle={post.title || 'New post'}
        postSubtitle={post.subtitle || ''}
        postHtml={post.content_html || ''}
        postText={blocks
          .map((b) => b.content)
          .filter(Boolean)
          .join('\n\n')}
        config={{
          slug: post.slug || '',
          meta_title: post.advanced_styles?.meta_title || post.title,
          meta_description: post.advanced_styles?.meta_description || post.subtitle || '',
          og_image: post.advanced_styles?.og_image || '',
          status: (post.status as any) || 'rascunho',
          scheduled_at: post.scheduled_at || '',
          allow_comments: post.advanced_styles?.allow_comments ?? true,
          allow_likes: post.advanced_styles?.allow_likes ?? true,
          show_newsletter_footer: post.advanced_styles?.show_newsletter_footer ?? true,
          campaign_id: post.advanced_styles?.campaign_id || '',
        }}
        onSaveConfig={(updatedConfig: PostAdvancedConfigData) => {
          const nextStyles = {
            ...currentStyles,
            meta_title: updatedConfig.meta_title,
            meta_description: updatedConfig.meta_description,
            og_image: updatedConfig.og_image,
            allow_comments: updatedConfig.allow_comments,
            allow_likes: updatedConfig.allow_likes,
            show_newsletter_footer: updatedConfig.show_newsletter_footer,
            campaign_id: updatedConfig.campaign_id,
            blocks,
          }
          const updatedPost = {
            ...post,
            id: post.id || (id && id !== 'novo' ? id : `temp-${Date.now()}`),
            slug: updatedConfig.slug,
            status: updatedConfig.status,
            scheduled_at: updatedConfig.scheduled_at || '',
            advanced_styles: nextStyles,
          } as CentralPost
          setPost(updatedPost)
          handleSave(updatedConfig.status, { scheduled_at: updatedConfig.scheduled_at })
        }}
      />

      {/* Modal de Prévia do Aluno (Fiel à Captura 2 com Enquete Interativa) */}
      <MagicAuthorPreviewModal
        open={studentPreviewOpen}
        onOpenChange={setStudentPreviewOpen}
        postId={post.id || id}
        blocks={blocks.map((b) => ({
          id: b.id,
          type: b.type as any,
          content: b.content || '',
          meta: b.meta || {},
        }))}
        lessonTitle={post.title || 'Módulo 1: Conhecendo o Windows 11'}
        courseTitle="domine-informatica"
      />

      {/* Modal de Importação de Texto Livre / HTML em Blocos Estruturados */}
      <CentralPostImportModal
        open={importModalOpen}
        onOpenChange={setImportModalOpen}
        onImportBlocks={(importedBlocks, mode) => {
          if (!importedBlocks || importedBlocks.length === 0) return
          if (mode === 'replace') {
            updateBlocksWithHistory(importedBlocks)
            setSelectedBlockId(importedBlocks[0]?.id || null)
          } else {
            // append
            updateBlocksWithHistory((prev) => [...prev, ...importedBlocks])
            setSelectedBlockId(importedBlocks[0]?.id || null)
          }
          setStyleTab('paragraph')
        }}
      />

      {/* ========================================================= */}
      {/* MODAL 1: CONFIRMAÇÃO DE LIMPEZA DO CANVAS (Frente 3) */}
      {/* ========================================================= */}
      <AlertDialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <AlertDialogContent className="max-w-md rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-600">
              <Trash2 className="h-5 w-5" />
              <span>Limpar Canvas?</span>
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground leading-relaxed">
              Esta ação removerá todos os blocos, títulos e redefinirá os estilos para os padrões
              iniciais. Alterações não salvas serão perdidas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl text-xs">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleClearCanvas}
              className="rounded-xl text-xs bg-red-600 hover:bg-red-700 text-white font-bold"
            >
              Sim, Limpar Canvas
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ========================================================= */}
      {/* MODAL 2: MODELOS PRONTOS (Newsletter, Estudo de Caso, Comunicado) */}
      {/* ========================================================= */}
      <Dialog open={modelsDialogOpen} onOpenChange={setModelsDialogOpen}>
        <DialogContent className="max-w-2xl rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground font-black text-lg">
              <LayoutTemplate className="h-5 w-5 text-indigo-600" />
              <span>Modelos Prontos de Publicação</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Escolha uma estrutura profissional pronta para acelerar a criação do seu conteúdo.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 py-3 max-h-[60vh] overflow-y-auto pr-1">
            {/* ========================================================= */}
            {/* 6 MODELOS DE EVENTOS DA COMUNIDADE */}
            {/* ========================================================= */}

            {/* Modelo Evento 1: Convite para Aula ao Vivo */}
            <div className="rounded-2xl border border-indigo-300 dark:border-indigo-800 p-4 bg-indigo-100/50 dark:bg-indigo-950/40 hover:border-indigo-500 transition flex flex-col justify-between space-y-3 shadow-xs">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="h-8 w-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                    🔴
                  </div>
                  <Badge className="bg-indigo-600 text-white font-black text-[9px] px-1.5 py-0">
                    Evento
                  </Badge>
                </div>
                <h4 className="font-black text-sm text-foreground">Convite para Aula ao Vivo</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Data e hora em destaque, professor responsável, mentoria e botão direto "Garantir
                  minha vaga".
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleApplyPresetModel('evento_convite_aula_vivo')}
                className="w-full rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                Aplicar Aula ao Vivo
              </Button>
            </div>

            {/* Modelo Evento 2: Workshop Especial */}
            <div className="rounded-2xl border border-sky-300 dark:border-sky-800 p-4 bg-sky-100/50 dark:bg-sky-950/40 hover:border-sky-500 transition flex flex-col justify-between space-y-3 shadow-xs">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="h-8 w-8 rounded-xl bg-sky-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                    🛠️
                  </div>
                  <Badge className="bg-sky-600 text-white font-black text-[9px] px-1.5 py-0">
                    Evento
                  </Badge>
                </div>
                <h4 className="font-black text-sm text-foreground">Workshop Especial</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Tema aprofundado, carga horária de 4h certificada e chamada direta "Inscrever-se".
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleApplyPresetModel('evento_workshop_especial')}
                className="w-full rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white"
              >
                Aplicar Workshop
              </Button>
            </div>

            {/* Modelo Evento 3: Encontro da Comunidade */}
            <div className="rounded-2xl border border-teal-300 dark:border-teal-800 p-4 bg-teal-100/50 dark:bg-teal-950/40 hover:border-teal-500 transition flex flex-col justify-between space-y-3 shadow-xs">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="h-8 w-8 rounded-xl bg-teal-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                    🤝
                  </div>
                  <Badge className="bg-teal-600 text-white font-black text-[9px] px-1.5 py-0">
                    Evento
                  </Badge>
                </div>
                <h4 className="font-black text-sm text-foreground">Encontro da Comunidade</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Networking, programa completo do encontro e botão direto "Confirmar presença".
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleApplyPresetModel('evento_encontro_comunidade')}
                className="w-full rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white"
              >
                Aplicar Encontro
              </Button>
            </div>

            {/* Modelo Evento 4: Live Semanal */}
            <div className="rounded-2xl border border-violet-300 dark:border-violet-800 p-4 bg-violet-100/50 dark:bg-violet-950/40 hover:border-violet-500 transition flex flex-col justify-between space-y-3 shadow-xs">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="h-8 w-8 rounded-xl bg-violet-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                    🎙️
                  </div>
                  <Badge className="bg-violet-600 text-white font-black text-[9px] px-1.5 py-0">
                    Evento
                  </Badge>
                </div>
                <h4 className="font-black text-sm text-foreground">Live Semanal</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Título da live, convidado especial, horário marcado e botão direto "Ativar
                  lembrete".
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleApplyPresetModel('evento_live_semanal')}
                className="w-full rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white"
              >
                Aplicar Live Semanal
              </Button>
            </div>

            {/* Modelo Evento 5: Avaliação da Semana */}
            <div className="rounded-2xl border border-purple-300 dark:border-purple-800 p-4 bg-purple-100/50 dark:bg-purple-950/40 hover:border-purple-500 transition flex flex-col justify-between space-y-3 shadow-xs">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="h-8 w-8 rounded-xl bg-purple-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                    🎯
                  </div>
                  <Badge className="bg-purple-600 text-white font-black text-[9px] px-1.5 py-0">
                    Evento
                  </Badge>
                </div>
                <h4 className="font-black text-sm text-foreground">Avaliação da Semana</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Quiz e desafio da comunidade, prêmio em XP (+250 XP), prazo limite e CTA
                  "Participar".
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleApplyPresetModel('evento_avaliacao_semana')}
                className="w-full rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white"
              >
                Aplicar Avaliação
              </Button>
            </div>

            {/* Modelo Evento 6: Formatura e Certificação */}
            <div className="rounded-2xl border border-amber-300 dark:border-amber-800 p-4 bg-amber-100/50 dark:bg-amber-950/40 hover:border-amber-500 transition flex flex-col justify-between space-y-3 shadow-xs">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="h-8 w-8 rounded-xl bg-amber-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                    🎓
                  </div>
                  <Badge className="bg-amber-600 text-white font-black text-[9px] px-1.5 py-0">
                    Evento
                  </Badge>
                </div>
                <h4 className="font-black text-sm text-foreground">Formatura e Certificação</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Homenagem solene aos formandos concluintes, certificados oficiais e CTA "Ver
                  formandos".
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleApplyPresetModel('evento_formatura_certificacao')}
                className="w-full rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white"
              >
                Aplicar Formatura
              </Button>
            </div>

            {/* ========================================================= */}
            {/* MODELOS GERAIS DA COMUNIDADE */}
            {/* ========================================================= */}

            {/* Modelo Novo 1: Lançamento de Turma */}
            <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/60 p-4 bg-indigo-50/40 dark:bg-indigo-950/20 hover:border-indigo-400 transition flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="h-8 w-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                  🚀
                </div>
                <h4 className="font-black text-sm text-foreground">Lançamento de Turma</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Aviso de nova turma, vagas limitadas, suporte pedagógico da Donna e botão direto
                  de matrícula.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleApplyPresetModel('lancamento_turma')}
                className="w-full rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                Aplicar Lançamento
              </Button>
            </div>

            {/* Modelo Novo 2: Depoimento de Aluno */}
            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 p-4 bg-emerald-50/40 dark:bg-emerald-950/20 hover:border-emerald-400 transition flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="h-8 w-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                  🌟
                </div>
                <h4 className="font-black text-sm text-foreground">Depoimento de Aluno</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Prova social autêntica, citação inspiradora, rotina de estudos e convite para
                  compartilhar história.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleApplyPresetModel('depoimento_aluno')}
                className="w-full rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                Aplicar Depoimento
              </Button>
            </div>

            {/* Modelo Novo 3: Dica Rápida */}
            <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 p-4 bg-amber-50/40 dark:bg-amber-950/20 hover:border-amber-400 transition flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="h-8 w-8 rounded-xl bg-amber-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                  💡
                </div>
                <h4 className="font-black text-sm text-foreground">Dica Rápida</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Regra de ouro, passos simples para aplicar no dia a dia e enquete interativa sobre
                  foco.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleApplyPresetModel('dica_rapida')}
                className="w-full rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white"
              >
                Aplicar Dica Rápida
              </Button>
            </div>

            {/* Modelo Novo 4: Aniversário da Comunidade */}
            <div className="rounded-2xl border border-pink-200 dark:border-pink-900/60 p-4 bg-pink-50/40 dark:bg-pink-950/20 hover:border-pink-400 transition flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="h-8 w-8 rounded-xl bg-pink-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                  🎉
                </div>
                <h4 className="font-black text-sm text-foreground">Aniversário da Comunidade</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Celebração coletiva, marcos atingidos, reconhecimento aos membros e espaço para
                  comentários.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleApplyPresetModel('aniversario_comunidade')}
                className="w-full rounded-xl text-xs font-bold bg-pink-600 hover:bg-pink-700 text-white"
              >
                Aplicar Aniversário
              </Button>
            </div>

            {/* Modelo Novo 5: Convite para Evento */}
            <div className="rounded-2xl border border-purple-200 dark:border-purple-900/60 p-4 bg-purple-50/40 dark:bg-purple-950/20 hover:border-purple-400 transition flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="h-8 w-8 rounded-xl bg-purple-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                  📅
                </div>
                <h4 className="font-black text-sm text-foreground">Convite para Evento</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Webinar ao vivo com a Donna, tira-dúvidas em tempo real, bônus de XP e botão para
                  o calendário.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleApplyPresetModel('convite_evento')}
                className="w-full rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white"
              >
                Aplicar Convite
              </Button>
            </div>

            {/* Modelo Novo 6: Resultado de Ranking */}
            <div className="rounded-2xl border border-yellow-200 dark:border-yellow-900/60 p-4 bg-yellow-50/40 dark:bg-yellow-950/20 hover:border-yellow-400 transition flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="h-8 w-8 rounded-xl bg-yellow-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                  🏆
                </div>
                <h4 className="font-black text-sm text-foreground">Resultado de Ranking</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Destaques da liderança da semana, ofensivas ativas, comemoração de XP e link para
                  ranking geral.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleApplyPresetModel('resultado_ranking')}
                className="w-full rounded-xl text-xs font-bold bg-yellow-600 hover:bg-yellow-700 text-white"
              >
                Aplicar Ranking
              </Button>
            </div>

            {/* Modelo 7: Newsletter Padrão */}
            <div className="rounded-2xl border border-violet-200 dark:border-violet-900/60 p-4 bg-violet-50/40 dark:bg-violet-950/20 hover:border-violet-400 transition flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="h-8 w-8 rounded-xl bg-violet-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                  ✉️
                </div>
                <h4 className="font-black text-sm text-foreground">Newsletter Geral</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Cabeçalho oficial, chamada de destaque, parágrafos, enquete interativa e rodapé.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleApplyPresetModel('newsletter')}
                className="w-full rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white"
              >
                Aplicar Newsletter
              </Button>
            </div>

            {/* Modelo 8: Estudo de Caso */}
            <div className="rounded-2xl border border-sky-200 dark:border-sky-900/60 p-4 bg-sky-50/40 dark:bg-sky-950/20 hover:border-sky-400 transition flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="h-8 w-8 rounded-xl bg-sky-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                  🎯
                </div>
                <h4 className="font-black text-sm text-foreground">Estudo de Caso</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Foco em provas sociais, relatos de sucesso, ponto de partida e chamada para ação.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleApplyPresetModel('estudo_caso')}
                className="w-full rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white"
              >
                Aplicar Estudo de Caso
              </Button>
            </div>

            {/* Modelo 9: Comunicado Oficial */}
            <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 p-4 bg-rose-50/40 dark:bg-rose-950/20 hover:border-rose-400 transition flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="h-8 w-8 rounded-xl bg-rose-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                  📢
                </div>
                <h4 className="font-black text-sm text-foreground">Comunicado Oficial</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Estrutura institucional para avisos sobre turmas, simulados e prazos de matrícula.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleApplyPresetModel('comunicado')}
                className="w-full rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white"
              >
                Aplicar Comunicado
              </Button>
            </div>

            {/* Modelo Novo 10: Abertura de Matrículas */}
            <div className="rounded-2xl border border-blue-200 dark:border-blue-900/60 p-4 bg-blue-50/40 dark:bg-blue-950/20 hover:border-blue-400 transition flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="h-8 w-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                  🎓
                </div>
                <h4 className="font-black text-sm text-foreground">Abertura de Matrículas</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Lote 1 liberado, bônus para os primeiros inscritos, mentoria e CTA direto para
                  inscrição.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleApplyPresetModel('abertura_matriculas')}
                className="w-full rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white"
              >
                Aplicar Matrículas
              </Button>
            </div>

            {/* Modelo Novo 11: Prova Social com Números */}
            <div className="rounded-2xl border border-teal-200 dark:border-teal-900/60 p-4 bg-teal-50/40 dark:bg-teal-950/20 hover:border-teal-400 transition flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="h-8 w-8 rounded-xl bg-teal-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                  📊
                </div>
                <h4 className="font-black text-sm text-foreground">Prova Social com Números</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Métricas consolidadas (+5.400 certificados, 94% aprovação, 4,9 estrelas) para
                  gerar autoridade.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleApplyPresetModel('prova_social_numeros')}
                className="w-full rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white"
              >
                Aplicar Prova Social
              </Button>
            </div>

            {/* Modelo Novo 12: Dica de Estudo da Semana */}
            <div className="rounded-2xl border border-purple-200 dark:border-purple-900/60 p-4 bg-purple-50/40 dark:bg-purple-950/20 hover:border-purple-400 transition flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="h-8 w-8 rounded-xl bg-purple-700 text-white flex items-center justify-center font-black text-xs shadow-sm">
                  🧠
                </div>
                <h4 className="font-black text-sm text-foreground">Dica de Estudo da Semana</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Planejamento de 30 minutos diários, enquete sobre melhor horário e link para o
                  calendário.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleApplyPresetModel('dica_estudo_semana')}
                className="w-full rounded-xl text-xs font-bold bg-purple-700 hover:bg-purple-800 text-white"
              >
                Aplicar Dica Semanal
              </Button>
            </div>

            {/* Modelo Novo 13: Comunicado Importante */}
            <div className="rounded-2xl border border-red-200 dark:border-red-900/60 p-4 bg-red-50/40 dark:bg-red-950/20 hover:border-red-400 transition flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="h-8 w-8 rounded-xl bg-red-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                  ⚠️
                </div>
                <h4 className="font-black text-sm text-foreground">Comunicado Importante</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Aviso de prazos finais, emissão de certificados oficiais e orientação da
                  coordenação.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleApplyPresetModel('comunicado_importante')}
                className="w-full rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white"
              >
                Aplicar Urgência
              </Button>
            </div>

            {/* Modelo Novo 14: Bastidores da Aula */}
            <div className="rounded-2xl border border-slate-300 dark:border-slate-800 p-4 bg-slate-50/60 dark:bg-slate-900/40 hover:border-slate-400 transition flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="h-8 w-8 rounded-xl bg-slate-700 text-white flex items-center justify-center font-black text-xs shadow-sm">
                  🎬
                </div>
                <h4 className="font-black text-sm text-foreground">Bastidores da Aula</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Transparência na produção pedagógica, 4 revisões técnicas e convite para sugestões
                  no feed.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleApplyPresetModel('bastidores_aula')}
                className="w-full rounded-xl text-xs font-bold bg-slate-700 hover:bg-slate-800 text-white"
              >
                Aplicar Bastidores
              </Button>
            </div>

            {/* Modelo Novo 15: Promoção Relâmpago */}
            <div className="rounded-2xl border border-fuchsia-200 dark:border-fuchsia-900/60 p-4 bg-fuchsia-50/40 dark:bg-fuchsia-950/20 hover:border-fuchsia-400 transition flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="h-8 w-8 rounded-xl bg-fuchsia-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                  ⚡
                </div>
                <h4 className="font-black text-sm text-foreground">Promoção Relâmpago</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Janela de 48 horas com oferta especial, bônus de simulados com IA e chamada de
                  conversão.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleApplyPresetModel('promocao_relampago')}
                className="w-full rounded-xl text-xs font-bold bg-fuchsia-600 hover:bg-fuchsia-700 text-white"
              >
                Aplicar Promoção
              </Button>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setModelsDialogOpen(false)}
              className="rounded-xl text-xs"
            >
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========================================================= */}
      {/* MODAL 3: PRÉ-VISUALIZAÇÃO DE CSV ANTES DE IMPORTAR (Frente 3) */}
      {/* ========================================================= */}
      <Dialog open={csvDialogOpen} onOpenChange={setCsvDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground font-black text-lg">
              <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
              <span>Conferência de Importação CSV</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Arquivo: <span className="font-mono font-bold text-foreground">{csvFileName}</span> •
              Total de {csvRows.length} registro(s) identificados. Confira abaixo antes de confirmar
              a importação para o editor.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-auto border border-border rounded-xl my-2 max-h-[350px]">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-muted/70 sticky top-0 border-b border-border text-[11px] font-black uppercase text-muted-foreground">
                <tr>
                  <th className="p-2 border-r border-border w-10 text-center">#</th>
                  {csvHeaders.map((h, i) => (
                    <th key={i} className="p-2 border-r border-border last:border-r-0">
                      {h || `Coluna ${i + 1}`}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {csvRows.slice(0, 50).map((row, rIdx) => (
                  <tr key={rIdx} className="border-b border-border/50 hover:bg-muted/30">
                    <td className="p-2 border-r border-border text-center font-mono text-[10px] text-muted-foreground">
                      {rIdx + 1}
                    </td>
                    {csvHeaders.map((h, cIdx) => (
                      <td
                        key={cIdx}
                        className="p-2 border-r border-border last:border-r-0 max-w-xs truncate font-medium"
                      >
                        {row[h] || '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {csvRows.length > 50 && (
            <p className="text-[11px] text-muted-foreground italic">
              Exibindo os primeiros 50 registros na pré-visualização.
            </p>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setCsvDialogOpen(false)
                setCsvRows([])
                setCsvHeaders([])
              }}
              className="rounded-xl text-xs"
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              onClick={handleConfirmCsvImport}
              className="rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Confirmar e Importar para o Canvas</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========================================================= */}
      {/* MODAL 4: IA CTA NO TOM DA DONNA (Frente 3) */}
      {/* ========================================================= */}
      <Dialog open={ctaModalOpen} onOpenChange={setCtaModalOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground font-black text-lg">
              <Bot className="h-5 w-5 text-pink-600" />
              <span>Chamada para Ação (CTA Donna)</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Sugestão gerada no tom consultivo, acolhedor e motivacional da Donna. Você pode editar
              o texto antes de inserir no post.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 py-2">
            {lastGeneratedCta?.subtitle && (
              <div className="p-2.5 rounded-xl bg-pink-50 dark:bg-pink-950/30 border border-pink-200 dark:border-pink-900/50 text-xs text-pink-800 dark:text-pink-300 font-medium italic">
                💬 Donna: “{lastGeneratedCta.subtitle}”
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Texto do Botão / Chamada:</label>
              <Input
                value={manualCtaInput}
                onChange={(e) => setManualCtaInput(e.target.value)}
                placeholder="Ex: 🚀 Quero Dar o Próximo Passo Hoje Mesmo!"
                className="text-xs rounded-xl h-9"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCtaModalOpen(false)}
              className="rounded-xl text-xs"
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              onClick={() => handleApplyCtaToCanvas(manualCtaInput)}
              disabled={!manualCtaInput.trim()}
              className="rounded-xl text-xs font-bold bg-pink-600 hover:bg-pink-700 text-white gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Inserir CTA no Canvas</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
