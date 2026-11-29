// src/components/typing/editor/AdvancedEditorPage.tsx
// Editor Avançado v2.0 do Laboratório de Digitação (/typing-lab/editor-avancado).
// Reproduz fielmente as capturas de referência: barra superior, barra de espaços
// (Designer UIX → CorelDRAW), toolbar completa, barra de formatação, canvas A4
// com o modelo de Currículo e rodapé com contadores ao vivo.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Sparkles,
  ExternalLink,
  Share2,
  FileDown,
  Upload,
  X,
  LayoutTemplate,
  Undo2,
  Redo2,
  Scissors,
  Copy,
  ClipboardPaste,
  Search,
  Table,
  Minus,
  Omega,
  Printer,
  FileCode,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  ArrowRight,
  ArrowLeft,
  MoreHorizontal,
  Rows3,
  MessageSquare,
  Send,
  Calendar,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  WORKSPACE_SPACES,
  EDITOR_FONT_FAMILIES,
  EDITOR_FONT_SIZES,
  SYMBOL_PALETTE,
  EDITOR_V2_TEMPLATES,
  type EditorV2Template,
} from './lib/editorV2Data'
import './editorV2Print.css'
import { RESUME_MODEL_HTML, RESUME_MODEL_TITLE } from './lib/resumeModelHtml'
import { RESUME_MODELS, type ResumeModel } from './lib/resumeModels'
import {
  computeStats,
  htmlToText,
  buildStandaloneHtml,
  downloadFile,
  slugifyFilename,
  readPlainDocument,
  exec,
} from './lib/editorV2Utils'
import {
  ADVANCED_BOARD_COURSE_ID,
  loadEditorDocumentState,
  saveBoardDocumentState,
  saveEditorDocumentState,
} from '@/services/editorDocumentState'
import { FindReplacePanel } from './FindReplacePanel'
import { ImportDocumentPanel } from './ImportDocumentPanel'
import { ModelSelectorModal } from './ModelSelectorModal'
import { PrintPreviewModal } from './PrintPreviewModal'
import { WORD_FULL_MODELS, type WordFullModel } from './lib/wordFullModels'
import { EXCEL_FULL_MODELS, type ExcelFullModel, type ExcelCellData } from './lib/excelFullModels'
import { ExcelWorkspace } from './ExcelWorkspace'
import { CodeWorkspace } from './CodeWorkspace'
import { PresentationWorkspace } from './PresentationWorkspace'
import {
  PRESENTATION_MODELS,
  type PresentationModel,
  type PresentationDeck,
  type PresentationSlide,
} from './lib/presentationModels'
import { GoogleDrivePanelModal } from './GoogleDrivePanelModal'
import { GoogleCalendarPanelModal } from './GoogleCalendarPanelModal'
import { CodeTemplateSelectorModal } from './CodeTemplateSelectorModal'
import { WordModelSelectorModal } from './WordModelSelectorModal'
import { CODE_TEMPLATES, type CodeTemplate } from './lib/codeTemplates'
import { getSpaceModelPreset, type SpaceModelPreset } from './lib/spaceModelPresets'
import { SpaceToolsBar } from './SpaceToolsBar'
import type { BoardConnector, BoardElement } from './board/InfiniteBoard'
import { ADVANCED_BOARD_ID, listMyBoardShares } from '@/services/boardShareService'
import { notifyBoardChange } from '@/services/boardNotificationService'
import {
  fetchLatestBoardState,
  resolveBoardPermission,
  subscribeToBoardState,
} from './board/boardRealtime'
import { getUserPermissions, isMasterAdmin, normalizeUserRole } from '@/lib/roles'
import { useCatalogAdmin } from '@/hooks/usePortalTemplates'
import { CatalogAdminTab } from '@/components/ctlabs/CatalogAdminTab'
import {
  EditorCollabManager,
  type CollabUserPresence,
  type CollabSessionPayload,
  type CollabActionRecord,
  type CollabMessageRecord,
  type CollabMessageAttachment,
} from '@/services/editorCollabService'
import { ChatAttachmentBadge } from './ChatAttachmentBadge'
import { ChatMessageBubble } from './ChatMessageBubble'
import { DocumentVersionsModal } from './DocumentVersionsModal'
import { saveTypingText } from '@/services/typingTextsService'
import { Type as TypeIcon } from 'lucide-react'
import { uploadEditorDocumentToDrive } from '@/services/editorDriveUploadService'
import pb from '@/lib/pocketbase/client'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  FileSpreadsheet,
  Plus,
  HardDrive,
  Users,
  Radio,
  History,
  CloudUpload,
  Paperclip,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Layers,
  Check,
} from 'lucide-react'

interface AdvancedEditorPageProps {
  /** Slug do lab de origem (ex.: "digitacao"); usado no voltar ao Portal. */
  labSlug?: string
}

const DOC_STORAGE_KEY = 'ctlabs_editor_v2_doc'
const DOC_TITLE_KEY = 'ctlabs_editor_v2_doc_title'
const EXCEL_STORAGE_KEY = 'ctlabs_editor_v2_excel_grid'
const CODE_STORAGE_KEY = 'ctlabs_editor_v2_code_files'
const PRESENTATION_STORAGE_KEY = 'ctlabs_editor_v2_presentation_slides'
const SPACE_STORAGE_KEY = 'ctlabs_editor_v2_active_space'
const COLLAB_DOC_KEY = 'typing_lab_editor_doc_shared'

// Cores determinísticas por participante (hash do id → paleta viva)
const COLLAB_CHIP_COLORS = [
  {
    bg: 'bg-violet-500',
    ring: 'ring-violet-300',
    text: 'text-violet-700',
    soft: 'bg-violet-50 dark:bg-violet-950/40 border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300',
  },
  {
    bg: 'bg-blue-500',
    ring: 'ring-blue-300',
    text: 'text-blue-700',
    soft: 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300',
  },
  {
    bg: 'bg-emerald-500',
    ring: 'ring-emerald-300',
    text: 'text-emerald-700',
    soft: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300',
  },
  {
    bg: 'bg-amber-500',
    ring: 'ring-amber-300',
    text: 'text-amber-700',
    soft: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300',
  },
  {
    bg: 'bg-rose-500',
    ring: 'ring-rose-300',
    text: 'text-rose-700',
    soft: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300',
  },
  {
    bg: 'bg-cyan-500',
    ring: 'ring-cyan-300',
    text: 'text-cyan-700',
    soft: 'bg-cyan-50 dark:bg-cyan-950/40 border-cyan-200 dark:border-cyan-800 text-cyan-700 dark:text-cyan-300',
  },
  {
    bg: 'bg-pink-500',
    ring: 'ring-pink-300',
    text: 'text-pink-700',
    soft: 'bg-pink-50 dark:bg-pink-950/40 border-pink-200 dark:border-pink-800 text-pink-700 dark:text-pink-300',
  },
]

function collabColorFor(id: string) {
  let hash = 0
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0
  return COLLAB_CHIP_COLORS[hash % COLLAB_CHIP_COLORS.length]
}

function initialsFor(name: string) {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 0 || !parts[0]) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function spaceLabelFor(spaceId: string | undefined, fallback: string) {
  const sp = WORKSPACE_SPACES.find((s) => s.id === (spaceId || fallback))
  return sp ? `${sp.emoji} ${sp.label}` : '📄 Documento'
}

function ToolbarButton({
  onClick,
  title,
  active,
  children,
  className,
}: {
  onClick?: () => void
  title: string
  active?: boolean
  children: React.ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        'h-8 min-w-8 px-1.5 inline-flex items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors',
        'text-neutral-600 dark:text-neutral-300 hover:bg-violet-100 dark:hover:bg-violet-900/40 hover:text-violet-700 dark:hover:text-violet-200',
        active &&
          'bg-violet-600 text-white hover:bg-violet-600 hover:text-white dark:bg-violet-600',
        className,
      )}
    >
      {children}
    </button>
  )
}

/**
 * Monta o hook useCatalogAdmin somente quando a aba Catálogo está aberta
 * (evita fetch de cursos em toda visita ao editor).
 */
function CatalogAdminTabLazy() {
  const admin = useCatalogAdmin()
  return <CatalogAdminTab admin={admin} />
}

export function AdvancedEditorPage({ labSlug = 'digitacao' }: AdvancedEditorPageProps) {
  const navigate = useNavigate()
  const canvasRef = useRef<HTMLDivElement>(null)
  // Gate Admin Master (checagem canônica do projeto): recursos exclusivos —
  // criar modelo, importar e importar embed na barra de ferramentas.
  const [authUser, setAuthUser] = useState(
    () => pb.authStore.model as Record<string, unknown> | null,
  )
  useEffect(() => {
    const onChange = () => setAuthUser(pb.authStore.model as Record<string, unknown> | null)
    pb.authStore.onChange(onChange)
    return () => {
      // pb.authStore.onChange retorna a função de remoção; sem ela, limpa manualmente
      onChange()
    }
  }, [])
  const isAdminMaster = isMasterAdmin(authUser as never)
  // Gate admin GENÉRICO (Importar embed): professor ou admin_master (roles canônicas).
  const isStaffAdmin =
    isAdminMaster ||
    ['professor', 'admin_master'].includes(
      normalizeUserRole((authUser as { role?: string } | null)?.role),
    )
  // Gate da aba Catálogo (critério canônico do projeto): canCreateContent.
  const canCreateContent = getUserPermissions(authUser as never).canCreateContent
  const importInputRef = useRef<HTMLInputElement>(null)
  const wordModelInputRef = useRef<HTMLInputElement>(null)
  const htmlImportInputRef = useRef<HTMLInputElement>(null)

  const [docTitle, setDocTitle] = useState(RESUME_MODEL_TITLE)
  const [activeSpace, setActiveSpace] = useState('word')
  const [fontFamily, setFontFamily] = useState('Arial')
  const [fontSize, setFontSize] = useState('16px')
  const [textColor, setTextColor] = useState('#111827')
  const [highlightColor, setHighlightColor] = useState('#fef08a')
  const [showColorPicker, setShowColorPicker] = useState(false)
  const [showHighlightPicker, setShowHighlightPicker] = useState(false)
  const [showModelSelector, setShowModelSelector] = useState(false)
  const [showWordModelSelector, setShowWordModelSelector] = useState(false)
  const [selectedModelId, setSelectedModelId] = useState<string | null>('res-classico')
  const [showPrintPreview, setShowPrintPreview] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('saved')
  const [lastSavedTime, setLastSavedTime] = useState<string>('')
  const [showTemplatesMenu, setShowTemplatesMenu] = useState(false)
  const [showWordDrawer, setShowWordDrawer] = useState(false)
  const [showSymbols, setShowSymbols] = useState(false)
  const [showFind, setShowFind] = useState(false)
  // ── Quadro profissional (InfiniteBoard + galeria de templates) ──
  // ?board=1 (deep-link do botão "Abrir quadro" do Perfil) abre o Dialog ao montar.
  const [searchParams] = useSearchParams()
  const [boardOpen, setBoardOpen] = useState(false)
  const [galleryOpen, setGalleryOpen] = useState(false)
  const [boardElements, setBoardElements] = useState<BoardElement[]>([])
  const [boardConnectors, setBoardConnectors] = useState<BoardConnector[]>([])
  const [boardSharedWithMe, setBoardSharedWithMe] = useState(false)
  // Colaboração em tempo real no quadro (board_shares + lab_canvas_states).
  const [boardCanEdit, setBoardCanEdit] = useState(true)
  const [boardPeerActive, setBoardPeerActive] = useState(false)
  const [boardLastChangeName, setBoardLastChangeName] = useState<string | null>(null)
  const boardRealtimeUnsubRef = useRef<(() => void) | null>(null)
  const boardDebounceRef = useRef<number | null>(null)
  const boardPeerTimerRef = useRef<number | null>(null)
  // Suprime UM ciclo do autosave do quadro quando a mudança veio de um peer
  // (evita o loop de eco: B recebe de A → B re-salva → A recebe de B → …).
  const boardSuppressSaveRef = useRef(false)
  const boardLoadedRef = useRef(false)
  // Refs espelhos do estado do quadro (legíveis em callbacks sem re-render,
  // ex.: autosave e handlers do realtime que fecham sobre valores antigos).
  const boardElementsRef = useRef<BoardElement[]>([])
  const boardConnectorsRef = useRef<BoardConnector[]>([])
  const [showImport, setShowImport] = useState(false)
  const [showMore, setShowMore] = useState(false)
  const [formatState, setFormatState] = useState<Record<string, boolean>>({})

  // Estado do espaço Excel
  const [excelGrid, setExcelGrid] = useState<Record<string, ExcelCellData>>(() => {
    try {
      const saved = localStorage.getItem(EXCEL_STORAGE_KEY)
      if (saved) return JSON.parse(saved)
    } catch {
      /* ignore */
    }
    return EXCEL_FULL_MODELS[0].data
  })
  const [selectedExcelCell, setSelectedExcelCell] = useState('C8')

  // Estado do espaço Code
  const [codeFiles, setCodeFiles] = useState<{ html: string; css: string; js: string }>(() => {
    try {
      const saved = localStorage.getItem(CODE_STORAGE_KEY)
      if (saved) return JSON.parse(saved)
    } catch {
      /* ignore */
    }
    return {
      html: `<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>Meu Projeto</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <div class="container">\n    <h1>🚀 Olá, Mundo!</h1>\n    <p>Bem-vindo ao editor de código do Typing Lab.</p>\n    <button id="btn" onclick="handleClick()">Clique aqui</button>\n    <div id="output"></div>\n  </div>\n  <script src="script.js"></script>\n</body>\n</html>`,
      css: `body {\n  font-family: system-ui, -apple-system, sans-serif;\n  background: #f8fafc;\n  color: #1e293b;\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  min-height: 100vh;\n  margin: 0;\n}\n.container {\n  background: white;\n  padding: 32px;\n  border-radius: 12px;\n  box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);\n  text-align: center;\n  max-width: 420px;\n}\nh1 {\n  color: #7c3aed;\n  margin-top: 0;\n}\nbutton {\n  background: #7c3aed;\n  color: white;\n  border: none;\n  padding: 10px 20px;\n  border-radius: 8px;\n  cursor: pointer;\n  font-weight: 600;\n  transition: opacity 0.2s;\n}\nbutton:hover {\n  opacity: 0.9;\n}\n#output {\n  margin-top: 16px;\n  font-weight: 500;\n  color: #059669;\n}`,
      js: `let clicks = 0;\nfunction handleClick() {\n  clicks++;\n  const out = document.getElementById('output');\n  out.innerText = 'Você clicou ' + clicks + ' vez' + (clicks > 1 ? 'es' : '') + ' com sucesso! 🎉';\n}`,
    }
  })

  // Estado do espaço Apresentações (Slides)
  const [presentationSlides, setPresentationSlides] = useState<PresentationSlide[]>(() => {
    try {
      const saved = localStorage.getItem(PRESENTATION_STORAGE_KEY)
      if (saved) return JSON.parse(saved)
    } catch {
      /* ignore */
    }
    return PRESENTATION_MODELS[0].slides
  })

  // Modais de Google Drive, Google Agenda e Templates de Código
  const [showGoogleDrive, setShowGoogleDrive] = useState(false)
  const [showGoogleCalendar, setShowGoogleCalendar] = useState(false)
  const [showCodeTemplates, setShowCodeTemplates] = useState(false)

  // Colaboração em tempo real (PocketBase Realtime)
  const [collabActive, setCollabActive] = useState(false)
  const [collabEditors, setCollabEditors] = useState<CollabUserPresence[]>([])
  const [collabManager, setCollabManager] = useState<EditorCollabManager | null>(null)
  const [remoteUpdateAlert, setRemoteUpdateAlert] = useState<string | null>(null)
  const [showHistoryPanel, setShowHistoryPanel] = useState(false)
  const [collabActions, setCollabActions] = useState<CollabActionRecord[]>([])
  const [collabMessages, setCollabMessages] = useState<CollabMessageRecord[]>([])
  const [collabChatOpen, setCollabChatOpen] = useState(false)
  const [collabChatDraft, setCollabChatDraft] = useState('')
  const [showAutosaveNotice, setShowAutosaveNotice] = useState(false)
  const [chatAttachment, setChatAttachment] = useState<CollabMessageAttachment | null>(null)
  const [showVersionsModal, setShowVersionsModal] = useState(false)
  const [uploadingToDrive, setUploadingToDrive] = useState(false)
  const [driveQuickStatus, setDriveQuickStatus] = useState<string | null>(null)
  const [unreadChatCount, setUnreadChatCount] = useState(0)
  const [typingUsers, setTypingUsers] = useState<{ id: string; name: string }[]>([])
  const [replyingToMessage, setReplyingToMessage] = useState<CollabMessageRecord | null>(null)
  const [editingMessage, setEditingMessage] = useState<CollabMessageRecord | null>(null)
  const chatFileInputRef = useRef<HTMLInputElement | null>(null)
  const collabActionsUnsubRef = useRef<(() => void) | null>(null)
  const collabMessagesUnsubRef = useRef<(() => void) | null>(null)
  const collabChatScrollRef = useRef<HTMLDivElement | null>(null)
  const autosaveNoticeTimerRef = useRef<number | null>(null)
  const chatTypingTimeoutRef = useRef<number | null>(null)

  // Permissão do usuário local na sessão de colaboração
  const currentUserId = pb.authStore.model?.id || ''
  const myPresence = collabEditors.find((e) => e.id === currentUserId)
  const isOwner = myPresence?.role === 'owner' || (!myPresence && collabEditors.length <= 1)
  const canEdit = isOwner || myPresence?.canEdit !== false
  // Permissão efetiva de edição passada à barra de ferramentas por espaço.
  const canEditInSession = canEdit || isAdminMaster

  const [stats, setStats] = useState({ words: 0, chars: 0, lines: 1 })

  const recalcStats = useCallback(() => {
    const el = canvasRef.current
    if (!el) return
    setStats(computeStats(htmlToText(el.innerHTML)))
  }, [])

  // Carrega o último documento salvo do usuário (backend lab_canvas_states + fallback local).
  useEffect(() => {
    let mounted = true
    const el = canvasRef.current
    if (!el) return

    // Preenchimento síncrono inicial rápido a partir do cache local
    let initialHtml = RESUME_MODEL_HTML
    let initialTitle = RESUME_MODEL_TITLE
    try {
      const local = localStorage.getItem(DOC_STORAGE_KEY)
      const localTitle = localStorage.getItem(DOC_TITLE_KEY)
      const localSpace = localStorage.getItem(SPACE_STORAGE_KEY)
      if (local && local.trim()) {
        initialHtml = local
        if (localTitle) initialTitle = localTitle
      }
      if (localSpace) {
        setActiveSpace(localSpace)
      }
    } catch {
      /* ignore */
    }
    el.innerHTML = initialHtml
    setDocTitle(initialTitle)
    setStats(computeStats(htmlToText(initialHtml)))

    // Carrega versão oficial do backend de forma assíncrona
    void (async () => {
      try {
        const state = await loadEditorDocumentState()
        if (mounted && state && state.html && state.html.trim()) {
          el.innerHTML = state.html
          setDocTitle(state.title || initialTitle)
          if (state.templateId) setSelectedModelId(state.templateId)
          if (state.fontFamily) setFontFamily(state.fontFamily)
          if (state.fontSize) setFontSize(state.fontSize)
          if (state.activeSpace) setActiveSpace(state.activeSpace)
          if (state.excelGrid) setExcelGrid(state.excelGrid)
          if (state.codeFiles) setCodeFiles(state.codeFiles)
          if (state.presentationSlides && Array.isArray(state.presentationSlides)) {
            setPresentationSlides(state.presentationSlides)
          }
          setStats(computeStats(htmlToText(state.html)))
          if (state.updatedAt) {
            const d = new Date(state.updatedAt)
            setLastSavedTime(
              `${d.getHours().toString().padStart(2, '0')}:${d
                .getMinutes()
                .toString()
                .padStart(2, '0')}`,
            )
          }
        }
      } catch (err) {
        console.warn('[AdvancedEditorPage] Erro ao restaurar estado do backend:', err)
      }
    })()

    return () => {
      mounted = false
    }
  }, [])

  // Mantém os refs espelhos sincronizados com os states do quadro.
  useEffect(() => {
    boardElementsRef.current = boardElements
  }, [boardElements])
  useEffect(() => {
    boardConnectorsRef.current = boardConnectors
  }, [boardConnectors])

  // NOTA: não há efeito de cleanup em [boardOpen, boardCanEdit] aqui — um
  // cleanup com boardCanEdit nas deps desinscrevia o realtime quando a
  // permissão mudava sem re-subscrever (o efeito principal depende só de
  // boardOpen), matando a colaboração. O cleanup correto já vive no próprio
  // efeito de subscrição abaixo (deps [boardOpen]).

  // ?board=1: abre o Dialog do quadro automaticamente ao montar a página.
  useEffect(() => {
    if (searchParams.get('board') === '1') {
      setBoardOpen(true)
    }
  }, [searchParams])

  // Selo "Compartilhado com você": busca board_shares do usuário atual para o quadro.
  useEffect(() => {
    let mounted = true
    listMyBoardShares(ADVANCED_BOARD_ID)
      .then((shares) => {
        if (mounted) setBoardSharedWithMe(shares.length > 0)
      })
      .catch(() => {
        /* coleção indisponível ou sem permissão — segue sem selo */
      })
    return () => {
      mounted = false
    }
  }, [])

  // ── Colaboração em tempo real no quadro ──
  // Resolve a permissão (dono → edit; convidado só-ver → view; can_edit → edit)
  // e, com o Dialog do quadro ABERTO, subscreve lab_canvas_states: mudanças de
  // OUTRO usuário chegam via onRemoteState (debounce → persistDoc), e o
  // indicador "Colaborando em tempo real" acende por 6s a cada onPeerActivity.
  useEffect(() => {
    let mounted = true
    resolveBoardPermission(ADVANCED_BOARD_ID)
      .then((perm) => {
        if (mounted) {
          setBoardCanEdit(perm.canEdit)
          setBoardSharedWithMe(perm.sharedWithMe)
        }
      })
      .catch(() => {
        /* segue com canEdit=true (dono) */
      })
    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => {
    if (!boardOpen) return

    // Sincroniza com o estado mais recente gravado por outro peer ao abrir.
    let mounted = true
    void fetchLatestBoardState(ADVANCED_BOARD_COURSE_ID).then((state) => {
      if (!mounted || !state) return
      const els = (state as { boardElements?: BoardElement[] }).boardElements
      const conns = (state as { boardConnectors?: BoardConnector[] }).boardConnectors
      const hasEls = Array.isArray(els)
      const hasConns = Array.isArray(conns)
      if (!hasEls && !hasConns) return
      // Estado vindo do backend: NÃO dispara o autosave (evita re-salvar
      // exatamente o que acabou de ser lido). A flag só é setada quando um
      // array é aplicado de fato — estado vazio não engole a edição local.
      boardSuppressSaveRef.current = true
      if (hasEls) {
        setBoardElements(els)
      }
      if (hasConns) setBoardConnectors(conns)
    })

    let unsub: (() => void) | null = null
    void subscribeToBoardState({
      courseId: ADVANCED_BOARD_COURSE_ID,
      onRemoteState: (stateJson) => {
        // Aplica o ESTADO REMOTO do peer (nunca re-salva o estado local — o
        // re-save antigo sobrescrevia a edição do outro usuário). Cada peer
        // propaga as PRÓPRIAS edições pelo autosave em lab_canvas_states.
        const remote = stateJson as {
          boardElements?: BoardElement[]
          boardConnectors?: BoardConnector[]
        }
        const els = Array.isArray(remote.boardElements) ? remote.boardElements : null
        const conns = Array.isArray(remote.boardConnectors) ? remote.boardConnectors : null
        // Sem array para aplicar: não toca na flag de suppress — um estado
        // remoto vazio NÃO pode engolir a edição local seguinte.
        if (!els && !conns) return
        boardSuppressSaveRef.current = true
        if (els) {
          setBoardElements(els)
          boardElementsRef.current = els
        }
        if (conns) {
          setBoardConnectors(conns)
          boardConnectorsRef.current = conns
        }
      },
      onPeerActivity: () => {
        setBoardPeerActive(true)
        if (boardPeerTimerRef.current) window.clearTimeout(boardPeerTimerRef.current)
        boardPeerTimerRef.current = window.setTimeout(() => {
          boardPeerTimerRef.current = null
          setBoardPeerActive(false)
        }, 6000)
      },
      onRemoteChange: (changedByName) => {
        // Alerta de ALTERAÇÃO por peer: toast discreto (indicador já acende via
        // onPeerActivity) + notification persistente na coleção notifications
        // quando o quadro está compartilhado comigo.
        setBoardLastChangeName(changedByName)
        toast('O quadro foi alterado', {
          description: `O quadro foi alterado por ${changedByName}`,
        })
        if (boardSharedWithMe) {
          const meId = pb.authStore.record?.id
          if (meId) {
            void notifyBoardChange({
              recipientUserIds: [meId],
              boardName: 'Quadro colaborativo',
            })
          }
        }
      },
    }).then((handle) => {
      if (!mounted) {
        handle?.unsubscribe()
        return
      }
      unsub = handle?.unsubscribe ?? null
      boardRealtimeUnsubRef.current = unsub
    })

    return () => {
      mounted = false
      unsub?.()
      boardRealtimeUnsubRef.current = null
      if (boardDebounceRef.current) {
        window.clearTimeout(boardDebounceRef.current)
        boardDebounceRef.current = null
      }
      if (boardPeerTimerRef.current) {
        window.clearTimeout(boardPeerTimerRef.current)
        boardPeerTimerRef.current = null
      }
      setBoardPeerActive(false)
    }
    // Assinatura por sessão do Dialog: recriada só quando boardOpen muda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardOpen])

  // ── Autosave do QUADRO compartilhado (lab_canvas_states, course_id fixo) ──
  // É esse registro que os peers leem (fetchLatestBoardState) e escutam
  // (subscribeToBoardState). Sem ele, a edição do colega nunca chega.
  useEffect(() => {
    if (!boardOpen || !boardCanEdit) return
    // Primeira execução da sessão: só marca que o quadro carregou.
    if (!boardLoadedRef.current) {
      boardLoadedRef.current = true
      return
    }
    // Mudança aplicada de um peer ou lida do backend: não re-salvar (echo).
    if (boardSuppressSaveRef.current) {
      boardSuppressSaveRef.current = false
      return
    }
    if (boardDebounceRef.current) window.clearTimeout(boardDebounceRef.current)
    boardDebounceRef.current = window.setTimeout(() => {
      boardDebounceRef.current = null
      void saveBoardDocumentState(
        boardElementsRef.current,
        boardConnectorsRef.current,
        docTitle || undefined,
      )
    }, 800)
    return () => {
      if (boardDebounceRef.current) {
        window.clearTimeout(boardDebounceRef.current)
        boardDebounceRef.current = null
      }
    }
  }, [boardElements, boardConnectors, boardOpen, boardCanEdit])

  // Persistência do documento: salva local imediatamente e no backend via debounce
  const persistDoc = useCallback(async () => {
    const el = canvasRef.current
    if (!el) return
    const html = el.innerHTML
    try {
      localStorage.setItem(DOC_STORAGE_KEY, html)
      localStorage.setItem(DOC_TITLE_KEY, docTitle)
      localStorage.setItem(SPACE_STORAGE_KEY, activeSpace)
      localStorage.setItem(EXCEL_STORAGE_KEY, JSON.stringify(excelGrid))
      localStorage.setItem(CODE_STORAGE_KEY, JSON.stringify(codeFiles))
      localStorage.setItem(PRESENTATION_STORAGE_KEY, JSON.stringify(presentationSlides))
    } catch {
      /* ignore */
    }

    setSaveStatus('saving')
    try {
      if (collabManager && pb.authStore.isValid) {
        void collabManager.logAction('document_save', `salvou alterações no documento`)
      }
      const res = await saveEditorDocumentState({
        html,
        title: docTitle,
        templateId: selectedModelId,
        fontFamily,
        fontSize,
        activeSpace,
        excelGrid,
        codeFiles,
        presentationSlides,
      })
      const now = new Date()
      const hhmm = `${now.getHours().toString().padStart(2, '0')}:${now
        .getMinutes()
        .toString()
        .padStart(2, '0')}`
      setLastSavedTime(hhmm)
      setSaveStatus('saved')
      // Notificação discreta do autosave com a hora do último salvamento
      setShowAutosaveNotice(true)
      if (autosaveNoticeTimerRef.current) window.clearTimeout(autosaveNoticeTimerRef.current)
      autosaveNoticeTimerRef.current = window.setTimeout(() => {
        setShowAutosaveNotice(false)
        autosaveNoticeTimerRef.current = null
      }, 3000)
      return res
    } catch (err) {
      console.warn('[AdvancedEditorPage] Erro ao persistir documento:', err)
      setSaveStatus('error')
    }
  }, [
    docTitle,
    selectedModelId,
    fontFamily,
    fontSize,
    activeSpace,
    excelGrid,
    codeFiles,
    presentationSlides,
    collabManager,
  ])

  // Debounce automático de 1000ms após qualquer digitação/alteração de estatísticas
  // e broadcast de alterações na sessão colaborativa
  useEffect(() => {
    setSaveStatus('saving')
    const t = window.setTimeout(() => {
      void persistDoc()
      if (collabManager && pb.authStore.isValid) {
        collabManager.broadcastContent({
          space: activeSpace,
          title: docTitle,
          html: canvasRef.current?.innerHTML || '',
          excelGrid,
          codeFiles,
          presentationSlides,
        })
      }
    }, 1000)
    return () => window.clearTimeout(t)
  }, [
    stats,
    docTitle,
    activeSpace,
    excelGrid,
    codeFiles,
    presentationSlides,
    persistDoc,
    collabManager,
  ])

  // Inicialização da Colaboração em tempo real (PocketBase Realtime)
  useEffect(() => {
    let active = true
    if (!pb.authStore.isValid || !pb.authStore.model?.id) {
      setCollabActive(false)
      return
    }

    const currentUserId = pb.authStore.model.id
    const currentUserName =
      pb.authStore.model.name ||
      pb.authStore.model.username ||
      pb.authStore.model.email ||
      'Usuário'

    const manager = new EditorCollabManager(COLLAB_DOC_KEY, currentUserId, currentUserName)

    manager.setOnPresenceChange((editors) => {
      if (!active) return
      setCollabEditors(editors)
      setCollabActive(editors.length > 0)
    })
    manager.setOnTypingChange((users) => {
      if (!active) return
      setTypingUsers(users)
    })

    manager.updateLocalSpace(activeSpace)
    manager.logAction('session_join', `${currentUserName} entrou no documento`)
    void manager
      .subscribeToActions((rec) => {
        if (!active) return
        setCollabActions((prev) => {
          if (prev.some((a) => a.id === rec.id)) return prev
          return [rec, ...prev].slice(0, 30)
        })
      })
      .then((unsub) => {
        if (active) collabActionsUnsubRef.current = unsub
        else void unsub()
      })
    void manager
      .subscribeToMessages((action, rec) => {
        if (!active) return
        setCollabMessages((prev) => {
          if (action === 'delete') {
            return prev.filter((m) => m.id !== rec.id)
          }
          if (action === 'update') {
            return prev.map((m) => (m.id === rec.id ? rec : m))
          }
          if (prev.some((m) => m.id === rec.id)) {
            return prev.map((m) => (m.id === rec.id ? rec : m))
          }
          return [...prev, rec].slice(-100)
        })
        // Incrementa não lidas se o chat estiver fechado e não for mensagem do próprio usuário
        if (action === 'create' && !collabChatOpen && rec.user_id !== manager.userId) {
          setUnreadChatCount((count) => count + 1)
        }
      })
      .then((unsub) => {
        if (active) collabMessagesUnsubRef.current = unsub
        else void unsub()
      })
    manager.setOnRemoteUpdate((payload: CollabSessionPayload) => {
      if (!active) return
      setRemoteUpdateAlert(`Alteração recebida de ${payload.authorName || 'um colaborador'}`)
      toast.info(`Atualização remota recebida de ${payload.authorName || 'outro editor'}`, {
        description: `Documento: ${payload.title || 'Sem título'}`,
      })

      // Atualiza os estados locais preservando integridade
      if (payload.title) setDocTitle(payload.title)
      if (payload.space) setActiveSpace(payload.space)
      if (payload.html !== undefined && canvasRef.current) {
        canvasRef.current.innerHTML = payload.html
        setStats(computeStats(htmlToText(payload.html)))
      }
      if (payload.excelGrid) setExcelGrid(payload.excelGrid)
      if (payload.codeFiles) setCodeFiles(payload.codeFiles)
      if (payload.presentationSlides && Array.isArray(payload.presentationSlides)) {
        setPresentationSlides(payload.presentationSlides)
      }
    })

    void (async () => {
      try {
        const record = await manager.initSession({
          space: activeSpace,
          title: docTitle,
          html: canvasRef.current?.innerHTML || '',
          excelGrid,
          codeFiles,
          presentationSlides,
        })
        if (active && record) {
          setCollabManager(manager)
          setCollabActive(true)
          const [recent, recentMsgs] = await Promise.all([
            manager.loadRecentActions(30),
            manager.loadRecentMessages(50),
          ])
          if (active) {
            setCollabActions(recent)
            setCollabMessages(recentMsgs)
          }
        }
      } catch (err) {
        console.warn('[Collab] Falha na inicialização da sessão:', err)
      }
    })()

    return () => {
      active = false
      setCollabManager(null)
      collabActionsUnsubRef.current?.()
      collabActionsUnsubRef.current = null
      collabMessagesUnsubRef.current?.()
      collabMessagesUnsubRef.current = null
      void manager.destroy()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Estado ativo de negrito/itálico etc. conforme a seleção.
  const refreshFormatState = useCallback(() => {
    try {
      setFormatState({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strikeThrough: document.queryCommandState('strikeThrough'),
        justifyLeft: document.queryCommandState('justifyLeft'),
        justifyCenter: document.queryCommandState('justifyCenter'),
        justifyRight: document.queryCommandState('justifyRight'),
        justifyFull: document.queryCommandState('justifyFull'),
        insertUnorderedList: document.queryCommandState('insertUnorderedList'),
        insertOrderedList: document.queryCommandState('insertOrderedList'),
        superscript: document.queryCommandState('superscript'),
        subscript: document.queryCommandState('subscript'),
      })
    } catch {
      /* ignore */
    }
  }, [])

  const applyFontFamily = (family: string) => {
    setFontFamily(family)
    canvasRef.current?.focus()
    if (!exec('fontName', family)) {
      toast.warning('Selecione um trecho do texto para aplicar a fonte.')
    }
    canvasRef.current?.focus()
  }

  const applyFontSize = (size: string) => {
    setFontSize(size)
    const px = parseInt(size, 10) || 16
    canvasRef.current?.focus()
    const sel = window.getSelection()
    if (!sel || sel.isCollapsed) {
      toast.info('Selecione um trecho do texto para aplicar o tamanho.')
      return
    }
    document.execCommand('fontSize', false, '7')
    const fonts = canvasRef.current?.querySelectorAll('font[size="7"]')
    fonts?.forEach((f) => {
      const span = document.createElement('span')
      span.style.fontSize = `${px}px`
      while (f.firstChild) span.appendChild(f.firstChild)
      f.replaceWith(span)
    })
    recalcStats()
  }

  const applyTextColor = (color: string) => {
    setTextColor(color)
    setShowColorPicker(false)
    canvasRef.current?.focus()
    const sel = window.getSelection()
    if (!sel || sel.isCollapsed) {
      toast.info('Selecione um trecho do texto para mudar a cor.')
      return
    }
    document.execCommand('foreColor', false, color)
    recalcStats()
    void persistDoc()
    toast.success('Cor do texto aplicada!')
  }

  const applyHighlightColor = (color: string) => {
    setHighlightColor(color)
    setShowHighlightPicker(false)
    canvasRef.current?.focus()
    const sel = window.getSelection()
    if (!sel || sel.isCollapsed) {
      toast.info('Selecione um trecho do texto para destacar.')
      return
    }
    // hiliteColor é o padrão moderno; backColor é o fallback histórico
    const ok = document.execCommand('hiliteColor', false, color)
    if (!ok) {
      document.execCommand('backColor', false, color)
    }
    recalcStats()
    void persistDoc()
    toast.success('Destaque aplicado!')
  }

  const clearFormatting = () => {
    canvasRef.current?.focus()
    const sel = window.getSelection()
    if (!sel || sel.isCollapsed) {
      toast.info('Selecione um trecho do texto para limpar a formatação.')
      return
    }
    document.execCommand('removeFormat', false)
    recalcStats()
    refreshFormatState()
    void persistDoc()
    toast.success('Formatação limpa.')
  }

  const handleSelectResumeModel = (model: ResumeModel, mode: 'replace' | 'append') => {
    const el = canvasRef.current
    if (!el) return
    setSelectedModelId(model.id)
    setDocTitle(model.title)

    if (mode === 'append' && el.innerHTML.trim()) {
      el.innerHTML = `${el.innerHTML}<br><hr style="border:none; border-top:2px dashed #a78bfa; margin:24px 0;"><br>${model.html}`
    } else {
      el.innerHTML = model.html
    }

    recalcStats()
    void persistDoc()
    toast.success(`Modelo "${model.title}" aplicado com sucesso! 📄`)
  }

  const handleSelectWordModel = (model: WordFullModel, mode: 'replace' | 'append') => {
    const el = canvasRef.current
    if (!el) return
    setSelectedModelId(model.id)

    if (mode === 'append' && el.innerHTML.trim()) {
      el.innerHTML = `${el.innerHTML}<br><hr style="border:none; border-top:2px dashed #3b82f6; margin:24px 0;"><div style="font-size:14px; font-weight:bold; color:#1e40af; margin-bottom:12px;">— Anexo / Continuação: ${model.title} —</div>${model.html}`
      toast.success(`Modelo "${model.title}" inserido no final do documento! ➕`)
    } else {
      el.innerHTML = model.html
      setDocTitle(model.title)
      toast.success(`Modelo "${model.title}" aplicado com sucesso! 📄`)
    }

    recalcStats()
    void persistDoc()
  }

  const insertHtmlAtCursor = (html: string, msg?: string) => {
    canvasRef.current?.focus()
    if (!exec('insertHTML', html)) {
      toast.warning('Clique dentro do documento antes de inserir.')
      return
    }
    if (msg) toast.success(msg)
    recalcStats()
    persistDoc()
  }

  // ── Barra superior ────────────────────────────────────────────────────────
  const goPortal = () => {
    persistDoc()
    navigate(`/typing-lab/${labSlug}`)
    toast.info('De volta ao Laboratório CtLabs.')
  }

  const shareLink = async () => {
    const link = window.location.href
    let copied = false
    try {
      await navigator.clipboard.writeText(link)
      copied = true
    } catch {
      /* clipboard bloqueado — tenta fallback abaixo */
    }
    if (!copied) {
      try {
        const ta = document.createElement('textarea')
        ta.value = link
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
        copied = true
      } catch {
        /* fallback também falhou */
      }
    }
    if (copied) {
      toast.success('Link do documento copiado! 🔗', {
        description: `${docTitle || 'Documento'} — envie para os colaboradores.`,
      })
    } else {
      toast.error('Não foi possível copiar o link automaticamente.', { description: link })
    }
  }

  // Cria um texto de digitação em typing_texts a partir do documento atual,
  // disponível na prática do lab (mesmo serviço da Gestão de Textos da LabSidebar).
  const usarComoPratica = async () => {
    const el = canvasRef.current
    if (!el) return
    const content = htmlToText(el.innerHTML).trim()
    if (!content) {
      toast.warning('O documento está vazio.', {
        description: 'Escreva algo antes de enviar para a prática de digitação.',
      })
      return
    }
    try {
      await saveTypingText({
        title: docTitle.trim() || 'Texto do Editor Avançado',
        content,
        difficulty: 'intermediario',
        language: 'pt-BR',
        topic: 'Textos Inspirados',
        active: true,
        order: 1,
      })
      toast.success('Documento enviado para a prática! ⌨️', {
        description: `"${docTitle.trim() || 'Texto do Editor Avançado'}" já está disponível na prática de digitação do laboratório.`,
      })
    } catch (err) {
      console.warn('[AdvancedEditorPage] Erro ao salvar texto de prática:', err)
      toast.error('Não foi possível salvar o texto de prática.', {
        description: 'Verifique sua conexão e tente novamente.',
      })
    }
  }

  const exportDocument = (format: 'pdf' | 'html') => {
    const el = canvasRef.current
    if (!el) return
    if (format === 'pdf') {
      void persistDoc()
      setShowPrintPreview(true)
      return
    }
    const html = buildStandaloneHtml(docTitle, el.innerHTML, fontFamily)
    downloadFile(html, `${slugifyFilename(docTitle)}.html`, 'text/html')
    toast.success('Documento exportado em HTML! 📄', {
      description: `${slugifyFilename(docTitle)}.html`,
    })
  }

  const handleFileImport = async (file: File | undefined) => {
    if (!file) return
    const isOffice = /\.(docx?|pdf|odt|rtf)$/i.test(file.name)
    if (isOffice) {
      setShowImport(true)
      return
    }
    try {
      const text = await readPlainDocument(file)
      if (!text.trim()) {
        toast.warning('O arquivo está vazio.')
        return
      }
      canvasRef.current!.innerText = text
      setDocTitle(file.name.replace(/\.[^.]+$/, ''))
      recalcStats()
      persistDoc()
      toast.success('Documento importado! 📥', { description: file.name })
    } catch {
      toast.error('Não foi possível ler o arquivo.')
    }
  }

  // ── Toolbar ───────────────────────────────────────────────────────────────
  const applyTemplate = (tpl: EditorV2Template) => {
    const el = canvasRef.current
    if (!el) return
    el.innerHTML = `<h1 style="text-align:center;">${tpl.label}</h1>\n<p>${tpl.content
      .split('\n\n')
      .map((p) => p.replace(/\n/g, '<br>'))
      .join('</p>\n<p>')}</p>`
    setDocTitle(tpl.label)
    setShowTemplatesMenu(false)
    recalcStats()
    persistDoc()
    toast.success(`Modelo "${tpl.label}" aplicado ao documento. 📄`)
  }

  const toolbarCmd = (cmd: string, value?: string, msg?: string) => {
    canvasRef.current?.focus()
    const ok = exec(cmd, value)
    if (!ok && cmd !== 'undo' && cmd !== 'redo') {
      toast.warning('Selecione um trecho do documento para usar este comando.')
      return
    }
    if (msg) toast.success(msg)
    refreshFormatState()
    recalcStats()
  }

  const findInDoc = () => setShowFind((v) => !v)

  // ── Upload para o Google Drive direto da barra superior ───────────────────
  const handleDirectDriveUpload = async () => {
    setUploadingToDrive(true)
    setDriveQuickStatus('Enviando para o Google Drive…')
    try {
      const res = await uploadEditorDocumentToDrive({
        title: docTitle,
        activeSpace,
        html: canvasRef.current?.innerHTML || '',
        excelGrid,
        codeFiles,
        presentationSlides,
      })

      if (res.success) {
        toast.success(`Arquivo "${res.fileName}" salvo no seu Google Drive com sucesso! ☁️`, {
          description: 'Documento sincronizado na nuvem do Google.',
        })
        if (collabManager && pb.authStore.isValid) {
          void collabManager.logAction(
            'drive_upload',
            `salvou o documento no Google Drive (${res.fileName})`,
          )
        }
      } else if (res.notConnected) {
        toast.warning('Conecte sua conta do Google Drive para salvar diretamente.', {
          description: 'Clique em "Google Drive" para conectar a sua conta.',
        })
        setShowGoogleDrive(true)
      } else {
        toast.error(res.error || 'Falha ao salvar no Google Drive.')
      }
    } catch (err: any) {
      toast.error(err?.message || 'Erro inesperado ao salvar no Google Drive.')
    } finally {
      setUploadingToDrive(false)
      setDriveQuickStatus(null)
    }
  }

  // ── Alternar permissão de colaborador (somente dono) ─────────────────────
  const handleToggleEditorPermission = async (
    targetUserId: string,
    targetName: string,
    currentCanEdit: boolean,
  ) => {
    if (!collabManager || !isOwner) {
      toast.error('Apenas o dono do documento pode alterar permissões.')
      return
    }
    const nextCanEdit = !currentCanEdit
    const ok = await collabManager.updateUserPermission(targetUserId, nextCanEdit)
    if (ok) {
      toast.success(
        nextCanEdit
          ? `Permissão de edição concedida a ${targetName}.`
          : `Permissão de edição revogada de ${targetName} (modo somente leitura).`,
      )
      void collabManager.logAction(
        'permission_change',
        `${nextCanEdit ? 'concedeu' : 'revogou'} permissão de edição para ${targetName}`,
      )
    } else {
      toast.error('Não foi possível atualizar a permissão do usuário.')
    }
  }

  // ── Tratamento de anexo no chat ───────────────────────────────────────────
  const handleSelectChatFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      toast.warning('O arquivo deve ter no máximo 2 MB para envio no chat.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result as string
      setChatAttachment({
        url: dataUrl,
        name: file.name,
        type: file.type || 'application/octet-stream',
        size: file.size,
      })
      toast.info(`Anexo "${file.name}" pronto para envio no chat.`)
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  // ── Chat da colaboração ───────────────────────────────────────────────────
  const handleSendChatMessage = async () => {
    const text = collabChatDraft.trim()
    if (!collabManager) return

    // Se estiver editando mensagem existente
    if (editingMessage) {
      if (!text) {
        toast.warning('A mensagem editada não pode ficar vazia.')
        return
      }
      const success = await collabManager.editMessage(editingMessage.id, text)
      if (success) {
        setCollabMessages((prev) =>
          prev.map((m) =>
            m.id === editingMessage.id ? { ...m, message: text, is_edited: true } : m,
          ),
        )
        setEditingMessage(null)
        setCollabChatDraft('')
        toast.success('Mensagem editada com sucesso! ✏️')
      } else {
        toast.error('Não foi possível editar a mensagem.')
      }
      return
    }

    if (!text && !chatAttachment) return
    const attachmentToSend = chatAttachment || undefined
    const replyMeta = replyingToMessage
      ? {
          id: replyingToMessage.id,
          user: replyingToMessage.user_name || 'Usuário',
          text: (replyingToMessage.message || replyingToMessage.attachment_name || '').slice(0, 80),
        }
      : undefined

    setCollabChatDraft('')
    setChatAttachment(null)
    setReplyingToMessage(null)

    const rec = await collabManager.sendMessage(text, attachmentToSend, replyMeta)
    if (rec) {
      setCollabMessages((prev) =>
        prev.some((m) => m.id === rec.id) ? prev : [...prev, rec].slice(-100),
      )
    } else {
      toast.error('Não foi possível enviar a mensagem do chat.')
    }
  }

  const handleToggleReaction = async (messageId: string, emoji: string) => {
    if (!collabManager) return
    const updated = await collabManager.reactToMessage(messageId, emoji)
    if (updated) {
      setCollabMessages((prev) => prev.map((m) => (m.id === messageId ? updated : m)))
    }
  }

  const handleDeleteChatMessage = async (messageId: string) => {
    if (!collabManager) return
    const success = await collabManager.deleteMessage(messageId)
    if (success) {
      setCollabMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, is_deleted: true, message: 'Mensagem apagada' } : m,
        ),
      )
      toast.success('Mensagem apagada.')
    } else {
      toast.error('Não foi possível apagar a mensagem.')
    }
  }

  // Zera contador de mensagens não lidas ao abrir o chat
  useEffect(() => {
    if (collabChatOpen) {
      setUnreadChatCount(0)
    }
  }, [collabChatOpen])

  // Notifica digitação para outros participantes
  const handleChatDraftChange = (text: string) => {
    setCollabChatDraft(text)
    if (!collabManager) return
    void collabManager.notifyTyping(true)
    if (chatTypingTimeoutRef.current) {
      clearTimeout(chatTypingTimeoutRef.current)
    }
    chatTypingTimeoutRef.current = window.setTimeout(() => {
      void collabManager.notifyTyping(false)
    }, 2500)
  }

  // Playlist de todos os anexos do chat para navegação anterior/próximo
  const chatAttachmentsPlaylist = useMemo(() => {
    return collabMessages
      .filter((m) => !m.is_deleted && m.attachment_url)
      .map((m) => ({
        name: m.attachment_name || 'anexo',
        url: m.attachment_url || '',
        type: m.attachment_type || 'application/octet-stream',
        size: m.attachment_size,
      }))
  }, [collabMessages])

  // Agrupa mensagens do chat por dia (Hoje, Ontem, ou data completa)
  const formatMessageDayHeader = (isoDate: string) => {
    try {
      const msgDate = new Date(isoDate)
      const now = new Date()
      const isToday =
        msgDate.getDate() === now.getDate() &&
        msgDate.getMonth() === now.getMonth() &&
        msgDate.getFullYear() === now.getFullYear()

      const yesterday = new Date(now)
      yesterday.setDate(now.getDate() - 1)
      const isYesterday =
        msgDate.getDate() === yesterday.getDate() &&
        msgDate.getMonth() === yesterday.getMonth() &&
        msgDate.getFullYear() === yesterday.getFullYear()

      if (isToday) return 'Hoje'
      if (isYesterday) return 'Ontem'
      return msgDate.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    } catch {
      return 'Mensagens'
    }
  }

  // Auto-scroll do chat para a mensagem mais recente
  useEffect(() => {
    if (!collabChatOpen) return
    const el = collabChatScrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [collabMessages, collabChatOpen])

  const insertTable = () => {
    const rows = 3
    const cols = 3
    let html = '<table style="border-collapse:collapse; margin:8px 0;">'
    for (let r = 0; r < rows; r++) {
      html += '<tr>'
      for (let c = 0; c < cols; c++) {
        html +=
          '<td style="border:1px solid #a78bfa; padding:6px 14px; min-width:80px;">&nbsp;</td>'
      }
      html += '</tr>'
    }
    html += '</table><p><br></p>'
    insertHtmlAtCursor(html, 'Tabela 3×3 inserida.')
  }

  const exportToolbarHtml = () => exportDocument('html')

  const space = WORKSPACE_SPACES.find((s) => s.id === activeSpace) || WORKSPACE_SPACES[0]

  // Aplica um modelo do espaço (galeria "Modelos do Espaço", mapas mentais,
  // modelo criado pelo Admin Master ou embed importado) no documento atual.
  const isDocumentEmpty = useCallback(() => {
    const el = canvasRef.current
    if (!el) return true
    return (
      el.textContent?.trim().length === 0 &&
      el.querySelectorAll('img, iframe, table, hr, video').length === 0
    )
  }, [])

  const applySpaceModel = useCallback(
    (preset: SpaceModelPreset, mode: 'replace' | 'append') => {
      const el = canvasRef.current
      if (!el) return
      if (mode === 'replace') {
        el.innerHTML = preset.html
      } else {
        el.innerHTML += preset.html
      }
      if (mode === 'replace') setDocTitle(preset.title)
      recalcStats()
      persistDoc()
      toast.success(
        mode === 'replace'
          ? `Modelo "${preset.title}" aplicado ao documento. 📄`
          : `Modelo "${preset.title}" inserido no documento. ➕`,
      )
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [docTitle],
  )

  const moreActions = useMemo(
    () => [
      {
        label: 'Modelos de Currículo (Galeria)',
        icon: <LayoutTemplate className="w-3.5 h-3.5 text-violet-600" />,
        run: () => setShowModelSelector(true),
      },
      {
        label: 'Prévia de Impressão (A4)',
        icon: <Printer className="w-3.5 h-3.5 text-violet-600" />,
        run: () => setShowPrintPreview(true),
      },
      {
        label: 'Limpar formatação',
        icon: <X className="w-3.5 h-3.5" />,
        run: clearFormatting,
      },
      {
        label: 'Selecionar tudo',
        icon: <Copy className="w-3.5 h-3.5" />,
        run: () => {
          canvasRef.current?.focus()
          exec('selectAll')
        },
      },
      {
        label: 'Copiar documento completo',
        icon: <Copy className="w-3.5 h-3.5" />,
        run: async () => {
          const el = canvasRef.current
          if (!el) return
          try {
            await navigator.clipboard.writeText(htmlToText(el.innerHTML))
            toast.success('Documento completo copiado! 📋')
          } catch {
            toast.error('Não foi possível copiar.')
          }
        },
      },
      {
        label: 'Exportar TXT',
        icon: <FileDown className="w-3.5 h-3.5" />,
        run: () => {
          const el = canvasRef.current
          if (!el) return
          downloadFile(htmlToText(el.innerHTML), `${slugifyFilename(docTitle)}.txt`, 'text/plain')
          toast.success('Documento exportado em TXT.')
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [docTitle, fontFamily],
  )

  return (
    <div className="min-h-screen bg-neutral-100 dark:bg-neutral-950 flex flex-col">
      {/* ══ BARRA SUPERIOR ══════════════════════════════════════════════════ */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-neutral-900/95 backdrop-blur border-b border-neutral-200 dark:border-neutral-800">
        <div className="flex items-center justify-between gap-3 px-4 h-14">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-pink-500 text-white flex items-center justify-center shadow-sm shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-base font-black text-neutral-900 dark:text-white tracking-tight">
                  Editor Avançado
                </h1>
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-violet-600 text-white">
                  v2.0
                </span>
              </div>
              {/* Indicador discreto de salvamento automático */}
              <div className="flex items-center gap-1 text-[11px]">
                {saveStatus === 'saving' && (
                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                    Salvando…
                  </span>
                )}
                {saveStatus === 'saved' && (
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    {lastSavedTime ? `Salvo às ${lastSavedTime}` : 'Salvo na nuvem'}
                  </span>
                )}
                {saveStatus === 'error' && (
                  <span className="inline-flex items-center gap-1 text-rose-500 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                    Salvo localmente
                  </span>
                )}
              </div>
            </div>
          </div>

          <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
            {/* Chips/avatares coloridos dos participantes + papel/permissão + alternância pelo dono */}
            {collabActive && (
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                {collabEditors.slice(0, 5).map((e) => {
                  const color = collabColorFor(e.id)
                  const isParticipantOwner = e.role === 'owner'
                  const participantCanEdit = isParticipantOwner || e.canEdit !== false

                  return (
                    <div
                      key={e.id}
                      className={cn(
                        'h-8 pl-1 pr-2 rounded-full border flex items-center gap-1.5 text-xs font-semibold max-w-52 relative group',
                        color.soft,
                      )}
                      title={`${e.name} (${isParticipantOwner ? 'Dono' : participantCanEdit ? 'Editor' : 'Somente Leitura'}) — ${spaceLabelFor(e.space, activeSpace)}`}
                    >
                      <span
                        className={cn(
                          'w-6 h-6 rounded-full text-white text-[10px] font-black flex items-center justify-center ring-2 shrink-0',
                          color.bg,
                          color.ring,
                        )}
                      >
                        {initialsFor(e.name)}
                      </span>
                      <span className="flex flex-col leading-none min-w-0">
                        <span className="truncate max-w-20 text-[11px] flex items-center gap-1">
                          {e.name}
                          {isParticipantOwner ? (
                            <span className="text-[9px] px-1 rounded bg-amber-500 text-white font-bold">
                              Dono
                            </span>
                          ) : participantCanEdit ? (
                            <span className="text-[9px] px-1 rounded bg-emerald-500 text-white font-bold">
                              Edita
                            </span>
                          ) : (
                            <span className="text-[9px] px-1 rounded bg-neutral-500 text-white font-bold flex items-center gap-0.5">
                              <Lock className="w-2.5 h-2.5" /> Ver
                            </span>
                          )}
                        </span>
                        <span className="truncate max-w-24 text-[9px] opacity-80 font-bold">
                          {spaceLabelFor(e.space, activeSpace)}
                        </span>
                      </span>

                      {/* Botão de alternar permissão (visível apenas para o dono sobre convidados) */}
                      {isOwner && !isParticipantOwner && (
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleEditorPermission(e.id, e.name, participantCanEdit)
                          }
                          className="ml-1 p-0.5 rounded hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300"
                          title={
                            participantCanEdit
                              ? `Revogar permissão de ${e.name} (mudar para Somente Leitura)`
                              : `Conceder permissão de edição a ${e.name}`
                          }
                        >
                          {participantCanEdit ? (
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
                          )}
                        </button>
                      )}
                    </div>
                  )
                })}
                {collabEditors.length > 5 && (
                  <span className="text-[11px] font-bold text-neutral-500">
                    +{collabEditors.length - 5}
                  </span>
                )}
              </div>
            )}

            {/* Botão Salvar no Google Drive (Upload Direto do documento atual) */}
            <button
              type="button"
              onClick={() => void handleDirectDriveUpload()}
              disabled={uploadingToDrive}
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors whitespace-nowrap disabled:opacity-50"
              title="Salvar documento atual diretamente no Google Drive do usuário"
            >
              <CloudUpload
                className={cn(
                  'w-4 h-4 text-emerald-600 dark:text-emerald-400',
                  uploadingToDrive && 'animate-bounce',
                )}
              />
              <span className="hidden sm:inline">
                {uploadingToDrive ? 'Salvando…' : 'Salvar no Drive'}
              </span>
            </button>

            {/* Botão Gerenciar Google Drive */}
            <button
              type="button"
              onClick={() => setShowGoogleDrive(true)}
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors whitespace-nowrap"
              title="Conectar ou gerenciar arquivos no Google Drive"
            >
              <HardDrive className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span className="hidden sm:inline">Google Drive</span>
            </button>

            {/* Botão Google Agenda */}
            <button
              type="button"
              onClick={() => setShowGoogleCalendar(true)}
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors whitespace-nowrap"
              title="Conectar Google Agenda e agendar revisões do documento"
            >
              <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span className="hidden sm:inline">Google Agenda</span>
            </button>

            {[
              { label: 'Portal', icon: <ExternalLink className="w-4 h-4" />, run: goPortal },
              { label: 'Compartilhar', icon: <Share2 className="w-4 h-4" />, run: shareLink },
              {
                label: 'Versões',
                icon: <Layers className="w-4 h-4 text-violet-600 dark:text-violet-400" />,
                run: () => setShowVersionsModal(true),
              },
              {
                label: 'Chat',
                icon: (
                  <span className="relative inline-flex items-center">
                    <MessageSquare className="w-4 h-4" />
                    {unreadChatCount > 0 && (
                      <span className="absolute -top-1.5 -right-2 bg-rose-600 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center animate-pulse">
                        {unreadChatCount > 9 ? '9+' : unreadChatCount}
                      </span>
                    )}
                  </span>
                ),
                run: () => setCollabChatOpen((v) => !v),
              },
              {
                label: 'Histórico',
                icon: <History className="w-4 h-4" />,
                run: () => setShowHistoryPanel((v) => !v),
              },
              {
                label: 'Usar como prática',
                icon: <TypeIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
                run: () => void usarComoPratica(),
              },
              {
                label: 'Exportar',
                icon: <FileDown className="w-4 h-4" />,
                run: () => exportDocument('pdf'),
              },
              {
                label: 'Importar',
                icon: <Upload className="w-4 h-4" />,
                run: () => setShowImport(true),
              },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.run}
                className={cn(
                  'h-9 px-3 inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap',
                  (item.label === 'Histórico' && showHistoryPanel) ||
                    (item.label === 'Chat' && collabChatOpen)
                    ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-200'
                    : 'text-neutral-600 dark:text-neutral-300 hover:bg-violet-100 dark:hover:bg-violet-900/40 hover:text-violet-700 dark:hover:text-violet-200',
                )}
              >
                {item.icon}
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            ))}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              title="Fechar editor"
              className="ml-1 text-neutral-500 hover:text-violet-600"
              onClick={goPortal}
            >
              <X className="w-4 h-4" />
            </Button>
          </nav>
        </div>

        {/* ══ BARRA DE ESPAÇOS/ÁREAS ════════════════════════════════════════ */}
        <div className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
          <div className="flex items-center gap-1.5 px-4 py-2 overflow-x-auto">
            {WORKSPACE_SPACES.map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => {
                  setActiveSpace(sp.id)
                  setFontFamily(sp.fontFamily)

                  // Preset de conteúdo do espaço (chips sem workspace dedicado —
                  // Word/Excel/Code/PowerPoint têm estado próprio e recebem null aqui).
                  // Guarda obrigatória: só injeta quando o canvas está VAZIO
                  // (o teste é innerText, não flag de estado, porque o documento
                  // inicial nunca é vazio — carrega RESUME_MODEL_HTML ou estado salvo).
                  const el = canvasRef.current
                  if (el && el.innerText.trim() === '') {
                    const preset = getSpaceModelPreset(sp.id, sp.label)
                    if (preset) {
                      el.innerHTML = preset.html
                      el.dispatchEvent(new Event('input', { bubbles: true }))
                      recalcStats()
                      void persistDoc()
                    }
                  }

                  if (collabManager && pb.authStore.isValid) {
                    void collabManager.logAction('space_switch', `mudou para o espaço ${sp.label}`)
                  }
                  toast.info(`Espaço "${sp.label}" ativado.`, {
                    description: 'Fonte padrão do espaço aplicada ao documento.',
                  })
                }}
                className={cn(
                  'h-8 px-3 inline-flex items-center gap-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border',
                  sp.color,
                  sp.accentColor,
                  activeSpace === sp.id
                    ? 'border-violet-600 ring-2 ring-violet-300 dark:ring-violet-700 scale-[1.03]'
                    : 'border-transparent hover:border-violet-300 dark:hover:border-violet-700',
                )}
              >
                <span aria-hidden>{sp.emoji}</span>
                {sp.label}
              </button>
            ))}
            {canCreateContent && (
              <button
                type="button"
                onClick={() => {
                  setActiveSpace('catalogo')
                  toast.info('Aba Catálogo ativada.', {
                    description: 'Gerencie os cursos exibidos no hub /catalogo.',
                  })
                }}
                className={cn(
                  'h-8 px-3 inline-flex items-center gap-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border',
                  activeSpace === 'catalogo'
                    ? 'border-violet-600 ring-2 ring-violet-300 dark:ring-violet-700 scale-[1.03] bg-gradient-to-r from-violet-600 to-pink-500 text-white'
                    : 'border-transparent bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:border-violet-300 dark:hover:border-violet-700',
                )}
                title="Gerenciar cursos do catálogo (requer permissão de criação de conteúdo)"
              >
                <span aria-hidden>🗂️</span>
                Catálogo
              </button>
            )}
          </div>
        </div>

        {/* ══ PAINEL DE HISTÓRICO DAS ÚLTIMAS AÇÕES ══════════════════════════ */}
        {showHistoryPanel && (
          <div className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-4 py-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-neutral-700 dark:text-neutral-200 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-violet-600" />
                Histórico de ações do documento
              </span>
              <button
                type="button"
                onClick={() => setShowHistoryPanel(false)}
                className="text-[11px] font-bold text-neutral-500 hover:text-violet-600"
              >
                Fechar ✕
              </button>
            </div>
            {collabActions.length === 0 ? (
              <p className="text-xs text-neutral-500 py-2">
                Nenhuma ação registrada ainda. As edições, trocas de espaço e entradas na sessão
                aparecem aqui.
              </p>
            ) : (
              <ul className="max-h-48 overflow-y-auto space-y-1 pr-1">
                {collabActions.map((a) => {
                  const color = collabColorFor(a.user_id)
                  const d = new Date(a.created)
                  return (
                    <li
                      key={a.id}
                      className={cn(
                        'flex items-center gap-2 text-xs px-2 py-1.5 rounded-lg border',
                        color.soft,
                      )}
                    >
                      <span
                        className={cn(
                          'w-5 h-5 rounded-full text-white text-[9px] font-black flex items-center justify-center shrink-0',
                          color.bg,
                        )}
                      >
                        {initialsFor(a.user_name)}
                      </span>
                      <span className="truncate flex-1 min-w-0">
                        <span className="font-bold">{a.user_name}</span>{' '}
                        <span className="opacity-80">{a.details || a.action_type}</span>
                      </span>
                      <span className="text-[10px] opacity-70 shrink-0 font-mono">
                        {d.getHours().toString().padStart(2, '0')}:
                        {d.getMinutes().toString().padStart(2, '0')}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}

        {/* ══ PAINEL DO CHAT DA COLABORAÇÃO ══════════════════════════════════ */}
        {collabChatOpen && (
          <div className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-4 py-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-neutral-700 dark:text-neutral-200 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-violet-600" />
                Chat da colaboração
                <span className="text-[10px] font-bold normal-case text-emerald-600 dark:text-emerald-400">
                  tempo real
                </span>
              </span>
              <button
                type="button"
                onClick={() => setCollabChatOpen(false)}
                className="text-[11px] font-bold text-neutral-500 hover:text-violet-600"
              >
                Fechar ✕
              </button>
            </div>

            {collabMessages.length === 0 ? (
              <p className="text-xs text-neutral-500 py-2">
                Nenhuma mensagem ainda. Envie a primeira para os colaboradores deste documento.
              </p>
            ) : (
              <div ref={collabChatScrollRef} className="max-h-80 overflow-y-auto space-y-2 pr-1">
                {collabMessages.map((m, idx) => {
                  const prevM = collabMessages[idx - 1]
                  const showDayHeader =
                    !prevM ||
                    new Date(prevM.created).toDateString() !== new Date(m.created).toDateString()

                  return (
                    <React.Fragment key={m.id}>
                      {showDayHeader && (
                        <div className="flex items-center justify-center my-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                            {formatMessageDayHeader(m.created)}
                          </span>
                        </div>
                      )}
                      <ChatMessageBubble
                        key={m.id}
                        message={m}
                        isMine={m.user_id === collabManager?.userId}
                        currentUserId={collabManager?.userId || ''}
                        allAttachmentsInChat={chatAttachmentsPlaylist}
                        onReply={(msg) => {
                          setReplyingToMessage(msg)
                          setEditingMessage(null)
                        }}
                        onToggleReaction={(messageId, emoji) =>
                          void handleToggleReaction(messageId, emoji)
                        }
                        onEdit={(messageId, currentText) => {
                          setEditingMessage(m)
                          setReplyingToMessage(null)
                          setCollabChatDraft(currentText)
                        }}
                        onDelete={(messageId) => void handleDeleteChatMessage(messageId)}
                      />
                    </React.Fragment>
                  )
                })}
              </div>
            )}

            {/* Indicador de digitando em tempo real */}
            {typingUsers.length > 0 && (
              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-violet-600 dark:text-violet-400 italic">
                <span className="inline-flex gap-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-bounce [animation-delay:0.2s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-bounce [animation-delay:0.4s]" />
                </span>
                <span>
                  {typingUsers.map((u) => u.name).join(', ')}{' '}
                  {typingUsers.length === 1 ? 'está digitando…' : 'estão digitando…'}
                </span>
              </div>
            )}

            {/* Aviso de resposta com citação */}
            {replyingToMessage && (
              <div className="mt-2 flex items-center justify-between gap-2 p-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs animate-in fade-in-50">
                <div className="min-w-0 flex-1 border-l-2 border-blue-500 pl-2">
                  <p className="text-[11px] font-bold text-blue-700 dark:text-blue-300">
                    Respondendo a {replyingToMessage.user_name}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                    {replyingToMessage.message || replyingToMessage.attachment_name || 'anexo'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReplyingToMessage(null)}
                  className="text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 shrink-0 px-1"
                >
                  Cancelar ✕
                </button>
              </div>
            )}

            {/* Aviso de modo de edição */}
            {editingMessage && (
              <div className="mt-2 flex items-center justify-between gap-2 p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs animate-in fade-in-50">
                <div className="min-w-0 flex-1 border-l-2 border-amber-500 pl-2">
                  <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                    Editando mensagem
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                    Pressione Enter para salvar as alterações
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingMessage(null)
                    setCollabChatDraft('')
                  }}
                  className="text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 shrink-0 px-1"
                >
                  Cancelar ✕
                </button>
              </div>
            )}

            {/* Prévia de anexo pendente */}
            {chatAttachment && (
              <div className="mt-2 flex items-center justify-between gap-2 p-2 rounded-lg bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 text-xs">
                <div className="flex items-center gap-2 truncate">
                  <Paperclip className="w-4 h-4 text-violet-600 shrink-0" />
                  <span className="font-semibold truncate">{chatAttachment.name}</span>
                  <span className="text-[10px] text-neutral-500">
                    ({Math.round((chatAttachment.size || 0) / 1024)} KB)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setChatAttachment(null)}
                  className="text-[11px] font-bold text-rose-600 hover:underline shrink-0"
                >
                  Remover
                </button>
              </div>
            )}

            <div className="mt-2 flex items-center gap-2">
              <input
                ref={chatFileInputRef}
                type="file"
                accept="image/*,.pdf,.docx,.xlsx,.pptx,.txt"
                onChange={handleSelectChatFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => chatFileInputRef.current?.click()}
                title="Anexar imagem, PDF ou documento local (máx 2 MB)"
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-violet-100 hover:text-violet-700 transition-colors"
              >
                <Paperclip className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowGoogleDrive(true)}
                title="Anexar do Google Drive (selecionar arquivo da sua conta)"
                className="h-9 px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-xs font-semibold transition-colors shrink-0"
              >
                <HardDrive className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="hidden sm:inline">Anexar do Drive</span>
              </button>
              <input
                type="text"
                value={collabChatDraft}
                onChange={(e) => handleChatDraftChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    void handleSendChatMessage()
                  }
                }}
                placeholder={
                  editingMessage
                    ? 'Editar mensagem…'
                    : chatAttachment
                      ? 'Legenda para o anexo (opcional)…'
                      : 'Escreva uma mensagem para os colaboradores…'
                }
                maxLength={2000}
                className="h-9 flex-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 text-xs text-neutral-800 dark:text-neutral-100 outline-none focus:ring-2 focus:ring-violet-400"
              />
              <button
                type="button"
                onClick={() => void handleSendChatMessage()}
                disabled={
                  (!collabChatDraft.trim() && !chatAttachment && !editingMessage) || !collabManager
                }
                title={editingMessage ? 'Salvar edição' : 'Enviar mensagem'}
                className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {editingMessage ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Salvar</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Enviar</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ══ BARRA DE FERRAMENTAS ══════════════════════════════════════════ */}
        <div className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 relative">
          <div className="flex items-center gap-0.5 px-3 py-1.5 overflow-x-auto">
            {/* Modelos de Currículo (abre gaveta/modal com 6 modelos prontos) */}
            <ToolbarButton
              title="Galeria de Modelos de Currículo (6 modelos prontos)"
              active={showModelSelector}
              onClick={() => setShowModelSelector(true)}
              className="bg-violet-50 text-violet-700 hover:bg-violet-100 dark:bg-violet-950/40 dark:text-violet-300"
            >
              <LayoutTemplate className="w-4 h-4 text-violet-600" />
              <span className="font-bold">Modelos de Currículo</span>
              <span className="hidden sm:inline text-[10px] bg-violet-600 text-white rounded-full px-1.5 py-0.2">
                6
              </span>
            </ToolbarButton>

            {/* Modelos Word (fiel à captura 2: botão Modelos com gaveta dropdown) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowWordDrawer((v) => !v)}
                className={cn(
                  'h-8 px-2.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors border shadow-2xs',
                  showWordDrawer
                    ? 'bg-rose-50 border-rose-300 text-rose-700 dark:bg-rose-950/40 dark:border-rose-700 dark:text-rose-300'
                    : 'bg-white dark:bg-neutral-800 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 hover:bg-rose-50/70',
                )}
                title="Modelos Word completos em português"
              >
                <LayoutTemplate className="w-3.5 h-3.5 text-rose-600" />
                <span>Modelos</span>
              </button>

              {/* Menu suspenso rápido dos 20 Modelos Word (como na captura 2) */}
              {showWordDrawer && (
                <div className="absolute left-0 top-full mt-1.5 z-50 w-72 max-h-[75vh] overflow-y-auto rounded-xl border border-rose-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-2xl p-2 animate-in fade-in zoom-in-95">
                  <div className="px-2 py-1.5 flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 mb-1">
                    <span className="text-[11px] font-black uppercase tracking-wider text-neutral-800 dark:text-neutral-200">
                      Modelos Word ({WORD_FULL_MODELS.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowWordDrawer(false)
                        setShowWordModelSelector(true)
                      }}
                      className="text-[10px] text-blue-600 hover:underline font-bold"
                    >
                      Abrir galeria ↗
                    </button>
                  </div>

                  <div className="space-y-0.5">
                    {WORD_FULL_MODELS.map((m) => (
                      <div
                        key={m.id}
                        className="group flex items-center justify-between p-1.5 rounded-lg hover:bg-rose-50/70 dark:hover:bg-rose-950/40 text-xs text-neutral-700 dark:text-neutral-200 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            handleSelectWordModel(m, 'replace')
                            setShowWordDrawer(false)
                          }}
                          className="flex items-center gap-2 truncate flex-1 text-left font-medium"
                          title={`${m.title} — ${m.summary}`}
                        >
                          <span>{m.icon}</span>
                          <span className="truncate">{m.title}</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleSelectWordModel(m, 'append')
                            setShowWordDrawer(false)
                          }}
                          title="Inserir preservando o texto atual"
                          className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white dark:hover:bg-neutral-800 rounded text-neutral-500 hover:text-blue-600 transition-opacity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-neutral-100 dark:border-neutral-800 mt-2 pt-1.5 flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setShowWordDrawer(false)
                        setShowWordModelSelector(true)
                      }}
                      className="w-full text-center py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded"
                    >
                      Explorar modelos com prévia A4…
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowWordDrawer(false)
                        setShowModelSelector(true)
                      }}
                      className="w-full text-center py-1 text-[11px] font-semibold text-neutral-500 hover:text-neutral-700"
                    >
                      Modelos de Currículo (6)
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Modelos do espaço, criar modelo / importar embed (Admin Master)
                e Studio de Artes (canvas do /typing-lab/canvas-artes embutido) */}
            <SpaceToolsBar
              spaceId={activeSpace}
              spaceLabel={space.label}
              isAdminMaster={isAdminMaster}
              isStaffAdmin={isStaffAdmin}
              canEdit={canEditInSession}
              isDocumentEmpty={isDocumentEmpty}
              onApplyModel={applySpaceModel}
              boardOpen={boardOpen}
              onBoardOpenChange={setBoardOpen}
              galleryOpen={galleryOpen}
              onGalleryOpenChange={setGalleryOpen}
              boardElements={boardElements}
              boardConnectors={boardConnectors}
              onBoardChange={setBoardElements}
              onApplyBoardTemplate={(elements, connectors) => {
                setBoardElements(elements)
                setBoardConnectors(connectors)
              }}
              boardSharedWithMe={boardSharedWithMe}
              boardCanEdit={boardCanEdit}
              boardPeerActive={boardPeerActive}
              boardLastChangeName={boardLastChangeName}
            />

            {/* Importar (toolbar) */}
            <ToolbarButton title="Importar arquivo" onClick={() => importInputRef.current?.click()}>
              <Upload className="w-4 h-4" />
              <span className="hidden lg:inline">Importar</span>
            </ToolbarButton>

            <span className="w-px h-5 bg-neutral-200 dark:bg-neutral-700 mx-1 shrink-0" />

            <ToolbarButton title="Desfazer (Ctrl+Z)" onClick={() => toolbarCmd('undo')}>
              <Undo2 className="w-4 h-4" />
              <span className="hidden lg:inline">Desfazer</span>
            </ToolbarButton>
            <ToolbarButton title="Refazer (Ctrl+Y)" onClick={() => toolbarCmd('redo')}>
              <Redo2 className="w-4 h-4" />
              <span className="hidden lg:inline">Refazer</span>
            </ToolbarButton>

            <span className="w-px h-5 bg-neutral-200 dark:bg-neutral-700 mx-1 shrink-0" />

            <ToolbarButton title="Recortar (Ctrl+X)" onClick={() => toolbarCmd('cut')}>
              <Scissors className="w-4 h-4" />
              <span className="hidden xl:inline">Recortar</span>
            </ToolbarButton>
            <ToolbarButton title="Copiar (Ctrl+C)" onClick={() => toolbarCmd('copy')}>
              <Copy className="w-4 h-4" />
              <span className="hidden xl:inline">Copiar</span>
            </ToolbarButton>
            <ToolbarButton title="Colar (Ctrl+V)" onClick={() => toolbarCmd('paste')}>
              <ClipboardPaste className="w-4 h-4" />
              <span className="hidden xl:inline">Colar</span>
            </ToolbarButton>

            <span className="w-px h-5 bg-neutral-200 dark:bg-neutral-700 mx-1 shrink-0" />

            <ToolbarButton title="Localizar no documento" active={showFind} onClick={findInDoc}>
              <Search className="w-4 h-4" />
              <span className="hidden xl:inline">Localizar</span>
            </ToolbarButton>
            <ToolbarButton title="Inserir tabela 3×3" onClick={insertTable}>
              <Table className="w-4 h-4" />
              <span className="hidden xl:inline">Tabela</span>
            </ToolbarButton>
            <ToolbarButton
              title="Quebra de linha"
              onClick={() => insertHtmlAtCursor('<br>', 'Quebra de linha inserida.')}
            >
              <Minus className="w-4 h-4" />
              <span className="hidden xl:inline">Quebra</span>
            </ToolbarButton>

            {/* Símbolos Ω */}
            <div className="relative">
              <ToolbarButton
                title="Símbolos (Ω)"
                active={showSymbols}
                onClick={() => setShowSymbols((v) => !v)}
              >
                <Omega className="w-4 h-4" />
                <span className="hidden xl:inline">Símbolos</span>
              </ToolbarButton>
              {showSymbols && (
                <div className="absolute left-0 top-full mt-1 z-50 w-80 max-h-80 overflow-y-auto rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-xl p-3 space-y-2">
                  {SYMBOL_PALETTE.map((grp) => (
                    <div key={grp.group}>
                      <p className="text-[10px] font-black uppercase tracking-wider text-neutral-400 mb-1">
                        {grp.group}
                      </p>
                      <div className="grid grid-cols-6 gap-1">
                        {grp.symbols.map((s, i) => (
                          <button
                            key={`${grp.group}-${i}`}
                            type="button"
                            title={`Inserir "${s}"`}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => insertHtmlAtCursor(s)}
                            className="h-8 rounded-md text-sm font-bold text-neutral-700 dark:text-neutral-200 hover:bg-violet-100 dark:hover:bg-violet-900/40"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <ToolbarButton
              title="Visualizar Impressão A4 e Imprimir"
              onClick={() => setShowPrintPreview(true)}
            >
              <Printer className="w-4 h-4" />
              <span className="hidden xl:inline">Imprimir</span>
            </ToolbarButton>
            <ToolbarButton title="Exportar HTML" onClick={exportToolbarHtml}>
              <FileCode className="w-4 h-4" />
              <span className="hidden xl:inline">Exportar HTML</span>
            </ToolbarButton>

            {/* Controles adicionais (…) */}
            <div className="relative ml-auto">
              <ToolbarButton
                title="Mais ações"
                active={showMore}
                onClick={() => setShowMore((v) => !v)}
              >
                <MoreHorizontal className="w-4 h-4" />
              </ToolbarButton>
              {showMore && (
                <div className="absolute right-0 top-full mt-1 z-50 w-60 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-xl p-1.5">
                  {moreActions.map((a) => (
                    <button
                      key={a.label}
                      type="button"
                      onClick={() => {
                        a.run()
                        setShowMore(false)
                      }}
                      className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-violet-50 dark:hover:bg-violet-900/30 text-left"
                    >
                      {a.icon}
                      {a.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ══ BARRA DE FORMATAÇÃO ═════════════════════════════════════════ */}
          <div className="border-t border-neutral-100 dark:border-neutral-800 flex items-center gap-0.5 px-3 py-1.5 overflow-x-auto">
            <select
              value={fontFamily}
              onChange={(e) => applyFontFamily(e.target.value)}
              title="Fonte"
              className="h-8 px-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-semibold text-neutral-700 dark:text-neutral-200 max-w-44"
            >
              {EDITOR_FONT_FAMILIES.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
            <select
              value={fontSize}
              onChange={(e) => applyFontSize(e.target.value)}
              title="Tamanho da fonte"
              className="h-8 px-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-semibold text-neutral-700 dark:text-neutral-200 w-20"
            >
              {EDITOR_FONT_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <span className="w-px h-5 bg-neutral-200 dark:bg-neutral-700 mx-1 shrink-0" />

            <ToolbarButton
              title="Negrito (Ctrl+B)"
              active={formatState.bold}
              onClick={() => toolbarCmd('bold')}
            >
              <Bold className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Itálico (Ctrl+I)"
              active={formatState.italic}
              onClick={() => toolbarCmd('italic')}
            >
              <Italic className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Sublinhado (Ctrl+U)"
              active={formatState.underline}
              onClick={() => toolbarCmd('underline')}
            >
              <Underline className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Riscado"
              active={formatState.strikeThrough}
              onClick={() => toolbarCmd('strikeThrough')}
            >
              <Strikethrough className="w-4 h-4" />
            </ToolbarButton>

            <span className="w-px h-5 bg-neutral-200 dark:bg-neutral-700 mx-1 shrink-0" />

            {/* Cor do Texto (paleta + input nativo) */}
            <div className="relative">
              <button
                type="button"
                title="Cor do texto"
                onClick={() => setShowColorPicker((v) => !v)}
                className="h-8 px-2 inline-flex items-center gap-1 rounded-md text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-violet-100 dark:hover:bg-violet-900/40"
              >
                <span className="font-black text-sm">A</span>
                <span
                  className="w-3.5 h-1 rounded-full border border-neutral-300 dark:border-neutral-600"
                  style={{ backgroundColor: textColor }}
                />
              </button>
              {showColorPicker && (
                <div className="absolute left-0 top-full mt-1 z-50 w-52 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-xl p-2">
                  <p className="text-[10px] font-black uppercase tracking-wider text-neutral-400 mb-1.5">
                    Cor do Texto
                  </p>
                  <div className="grid grid-cols-6 gap-1 mb-2">
                    {[
                      '#111827',
                      '#4b5563',
                      '#6d28d9',
                      '#2563eb',
                      '#059669',
                      '#d97706',
                      '#dc2626',
                      '#db2777',
                      '#7c3aed',
                      '#0284c7',
                      '#10b981',
                      '#f59e0b',
                    ].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => applyTextColor(c)}
                        title={c}
                        className="w-6 h-6 rounded-md border border-neutral-300 dark:border-neutral-700 hover:scale-110 transition-transform"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2 pt-1 border-t border-neutral-100 dark:border-neutral-800">
                    <span className="text-[11px] text-neutral-500">Personalizada:</span>
                    <input
                      type="color"
                      value={textColor}
                      onChange={(e) => applyTextColor(e.target.value)}
                      className="w-7 h-7 rounded cursor-pointer border-0 p-0 bg-transparent"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Cor de Destaque / Fundo */}
            <div className="relative">
              <button
                type="button"
                title="Cor de destaque / fundo do texto"
                onClick={() => setShowHighlightPicker((v) => !v)}
                className="h-8 px-2 inline-flex items-center gap-1 rounded-md text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-violet-100 dark:hover:bg-violet-900/40"
              >
                <span className="px-1 py-0.5 rounded text-[11px] font-black bg-yellow-200 text-neutral-900">
                  ab
                </span>
                <span
                  className="w-3.5 h-1 rounded-full border border-neutral-300 dark:border-neutral-600"
                  style={{ backgroundColor: highlightColor }}
                />
              </button>
              {showHighlightPicker && (
                <div className="absolute left-0 top-full mt-1 z-50 w-52 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-xl p-2">
                  <p className="text-[10px] font-black uppercase tracking-wider text-neutral-400 mb-1.5">
                    Destaque de Fundo
                  </p>
                  <div className="grid grid-cols-6 gap-1 mb-2">
                    {[
                      '#fef08a',
                      '#bbf7d0',
                      '#bfdbfe',
                      '#fbcfe8',
                      '#fed7aa',
                      '#ddd6fe',
                      '#ffffff',
                      '#fde047',
                      '#86efac',
                      '#93c5fd',
                      '#f472b6',
                      '#cbd5e1',
                    ].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => applyHighlightColor(c)}
                        title={c}
                        className="w-6 h-6 rounded-md border border-neutral-300 dark:border-neutral-700 hover:scale-110 transition-transform"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-neutral-100 dark:border-neutral-800">
                    <button
                      type="button"
                      onClick={() => applyHighlightColor('transparent')}
                      className="text-[11px] text-neutral-600 hover:text-violet-600 font-semibold"
                    >
                      Sem preenchimento
                    </button>
                    <input
                      type="color"
                      value={highlightColor}
                      onChange={(e) => applyHighlightColor(e.target.value)}
                      className="w-7 h-7 rounded cursor-pointer border-0 p-0 bg-transparent"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Limpar formatação */}
            <ToolbarButton
              title="Limpar toda a formatação do texto selecionado"
              onClick={clearFormatting}
            >
              <X className="w-4 h-4 text-rose-500" />
              <span className="hidden 2xl:inline text-[11px]">Limpar</span>
            </ToolbarButton>

            <span className="w-px h-5 bg-neutral-200 dark:bg-neutral-700 mx-1 shrink-0" />

            <ToolbarButton
              title="Sobrescrito (X²)"
              active={formatState.superscript}
              onClick={() => toolbarCmd('superscript')}
            >
              <span className="text-[11px] font-black">
                X<sup>2</sup>
              </span>
            </ToolbarButton>
            <ToolbarButton
              title="Subscrito (X₂)"
              active={formatState.subscript}
              onClick={() => toolbarCmd('subscript')}
            >
              <span className="text-[11px] font-black">
                X<sub>2</sub>
              </span>
            </ToolbarButton>

            <span className="w-px h-5 bg-neutral-200 dark:bg-neutral-700 mx-1 shrink-0" />

            <ToolbarButton
              title="Alinhar à esquerda"
              active={formatState.justifyLeft}
              onClick={() => toolbarCmd('justifyLeft')}
            >
              <AlignLeft className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Centralizar"
              active={formatState.justifyCenter}
              onClick={() => toolbarCmd('justifyCenter')}
            >
              <AlignCenter className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Alinhar à direita"
              active={formatState.justifyRight}
              onClick={() => toolbarCmd('justifyRight')}
            >
              <AlignRight className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Justificar"
              active={formatState.justifyFull}
              onClick={() => toolbarCmd('justifyFull')}
            >
              <AlignJustify className="w-4 h-4" />
            </ToolbarButton>

            <span className="w-px h-5 bg-neutral-200 dark:bg-neutral-700 mx-1 shrink-0" />

            <ToolbarButton
              title="Lista com marcadores"
              active={formatState.insertUnorderedList}
              onClick={() => toolbarCmd('insertUnorderedList')}
            >
              <List className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Lista numerada"
              active={formatState.insertOrderedList}
              onClick={() => toolbarCmd('insertOrderedList')}
            >
              <ListOrdered className="w-4 h-4" />
            </ToolbarButton>

            <span className="w-px h-5 bg-neutral-200 dark:bg-neutral-700 mx-1 shrink-0" />

            <ToolbarButton title="Avançar (→)" onClick={() => insertHtmlAtCursor('→')}>
              <ArrowRight className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton title="Voltar (←)" onClick={() => insertHtmlAtCursor('←')}>
              <ArrowLeft className="w-4 h-4" />
            </ToolbarButton>
          </div>
        </div>
      </header>

      {/* ══ ÁREA CENTRAL CONFORME O ESPAÇO ATIVO ═════════════════════════════ */}
      {activeSpace === 'excel' ? (
        /* ESPAÇO EXCEL COMPLETO (Captura 1) */
        <main className="flex-1 overflow-hidden flex flex-col bg-neutral-100 dark:bg-neutral-950">
          <ExcelWorkspace
            grid={excelGrid}
            onChangeGrid={(newGrid) => {
              setExcelGrid(newGrid)
              void persistDoc()
            }}
            selectedCell={selectedExcelCell}
            onSelectCell={setSelectedExcelCell}
            onNotify={(msg) => toast.info(msg)}
          />
        </main>
      ) : activeSpace === 'code' ? (
        /* ESPAÇO CODE COMPLETO (Captura 3) */
        <main className="flex-1 overflow-hidden flex flex-col bg-neutral-900 text-white">
          <CodeWorkspace
            files={codeFiles}
            onChangeFiles={(newFiles) => {
              setCodeFiles(newFiles)
              void persistDoc()
            }}
            onNotify={(msg) => toast.info(msg)}
          />
        </main>
      ) : activeSpace === 'powerpoint' ? (
        /* ESPAÇO DE APRESENTAÇÕES (SLIDES) COMPLETO */
        <main className="flex-1 overflow-hidden flex flex-col bg-neutral-950 text-white">
          <PresentationWorkspace
            deck={{
              id: 'current-deck',
              title: docTitle,
              description: '',
              category: 'Negócios',
              slides: presentationSlides,
              theme: {
                primary: '#7c3aed',
                secondary: '#ec4899',
                bg: '',
                font: fontFamily,
              },
            }}
            onChangeDeck={(deck) => {
              setPresentationSlides(deck.slides)
              void persistDoc()
            }}
            onNotify={(msg) => toast.info(msg)}
          />
        </main>
      ) : activeSpace === 'catalogo' && canCreateContent ? (
        /* ABA CATÁLOGO (gate canCreateContent): CRUD dos cursos do hub /catalogo */
        <main className="flex-1 overflow-y-auto px-3 sm:px-6 py-6">
          <div className="mx-auto max-w-3xl rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 sm:p-6">
            <CatalogAdminTabLazy />
          </div>
        </main>
      ) : (
        /* ESPAÇO WORD E PADRÃO (Captura 2) */
        <main className="flex-1 overflow-y-auto px-3 sm:px-6 py-6">
          {/* Painel Localizar & Substituir */}
          {showFind && (
            <FindReplacePanel
              canvasRef={canvasRef}
              onClose={() => setShowFind(false)}
              onChanged={() => {
                recalcStats()
                persistDoc()
              }}
            />
          )}

          <div
            className={cn(
              'mx-auto bg-white shadow-xl border border-neutral-200 dark:border-neutral-800',
              space.id === 'word' ? 'max-w-[794px]' : 'max-w-[860px]',
            )}
            style={{ minHeight: '1123px' }}
          >
            {/* Régua superior */}
            <div className="h-6 border-b border-neutral-100 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 rounded-t-sm flex items-end px-2 gap-0 overflow-hidden select-none">
              {Array.from({ length: 40 }, (_, i) => (
                <span
                  key={i}
                  className="flex-1 text-[8px] text-neutral-400 dark:text-neutral-600 text-center leading-none pb-0.5 border-l border-neutral-200 dark:border-neutral-800"
                >
                  {i + 1}
                </span>
              ))}
            </div>

            {/* Aviso de documento em modo somente leitura quando o usuário não tem permissão de edição */}
            {!canEdit && (
              <div className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800 px-6 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-200">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span className="font-semibold">
                    Modo somente leitura: você é um convidado sem permissão de edição neste
                    documento.
                  </span>
                </div>
                <span className="text-[11px] opacity-80">
                  Solicite ao dono da sessão para liberar a sua edição.
                </span>
              </div>
            )}

            <div
              ref={canvasRef}
              contentEditable={canEdit}
              suppressContentEditableWarning
              spellCheck={canEdit}
              role="textbox"
              aria-multiline="true"
              aria-label="Área de edição do documento"
              aria-readonly={!canEdit}
              onInput={() => {
                if (!canEdit) return
                recalcStats()
                refreshFormatState()
              }}
              onKeyUp={refreshFormatState}
              onMouseUp={refreshFormatState}
              onBlur={() => {
                if (canEdit) persistDoc()
              }}
              className={cn(
                'editor-v2-canvas outline-none min-h-[1060px] px-12 sm:px-16 py-10 text-neutral-900 dark:text-neutral-100 bg-white dark:bg-neutral-900',
                !canEdit && 'cursor-default opacity-95 select-text',
              )}
              style={{ fontFamily, fontSize, lineHeight: 1.7 }}
            />

            {/* ══ RODAPÉ DO DOCUMENTO ═════════════════════════════════════════ */}
            <div className="editor-v2-doc-footer border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/80 px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-black text-violet-700 dark:text-violet-300">
                Portal MudarCurso
              </span>
              <span className="font-semibold text-neutral-500">Página 1</span>
              <span
                className="font-semibold text-neutral-500"
                title="Contador ao vivo de palavras, caracteres e linhas"
              >
                {stats.words} palavras · {stats.chars} caracteres · {stats.lines}{' '}
                {stats.lines === 1 ? 'linha' : 'linhas'}
              </span>
              <span className="font-semibold text-neutral-400">Página 1 de 1</span>
            </div>
          </div>

          <p className="mx-auto max-w-[860px] mt-3 text-center text-[11px] text-neutral-400">
            Dica: use os espaços (Word, Excel, Code…) para trocar o ambiente de trabalho e os
            comandos da barra de ferramentas para formatar o documento. Tudo é salvo
            automaticamente.
          </p>
        </main>
      )}

      {/* ══ PAINEL / MODAL DO GOOGLE DRIVE (CONTA PRÓPRIA DO USUÁRIO) ════════ */}
      <GoogleDrivePanelModal
        open={showGoogleDrive}
        onOpenChange={setShowGoogleDrive}
        activeSpace={activeSpace}
        currentTitle={docTitle}
        currentHtml={canvasRef.current?.innerHTML || ''}
        currentExcelGrid={excelGrid}
        currentCodeFiles={codeFiles}
        onImportWord={(html, title) => {
          const el = canvasRef.current
          if (el) {
            el.innerHTML = html
          }
          if (title) setDocTitle(title)
          setActiveSpace('word')
          recalcStats()
          void persistDoc()
        }}
        onImportExcel={(grid, title) => {
          setExcelGrid(grid)
          if (title) setDocTitle(title)
          setActiveSpace('excel')
          void persistDoc()
        }}
        onImportPresentation={(slides, title) => {
          setPresentationSlides(slides)
          if (title) setDocTitle(title)
          setActiveSpace('powerpoint')
          void persistDoc()
        }}
        onAttachFile={(file) => {
          setChatAttachment({
            name: file.name,
            url: file.url,
            type: file.type || 'application/octet-stream',
            size: file.size,
          })
          setCollabChatOpen(true)
          toast.success(`Arquivo "${file.name}" anexado do Google Drive ao chat!`)
        }}
      />

      {/* ══ GAVETA/MODAL DOS 20 MODELOS WORD COMPLETOS ════════════════════════ */}
      <WordModelSelectorModal
        open={showWordModelSelector}
        onClose={() => setShowWordModelSelector(false)}
        currentModelId={selectedModelId}
        hasExistingContent={stats.words > 0}
        onSelectModel={handleSelectWordModel}
      />

      {/* ══ GAVETA/MODAL DE SELEÇÃO DE MODELOS DE CURRÍCULO ══════════════════ */}
      <ModelSelectorModal
        open={showModelSelector}
        onClose={() => setShowModelSelector(false)}
        currentModelId={selectedModelId}
        hasExistingContent={stats.words > 0}
        onSelectModel={handleSelectResumeModel}
      />

      {/* ══ PRÉVIA DE IMPRESSÃO A4 (FIDELIDADE REAL) ════════════════════════ */}
      <PrintPreviewModal
        open={showPrintPreview}
        onClose={() => setShowPrintPreview(false)}
        htmlContent={canvasRef.current?.innerHTML || ''}
        documentTitle={docTitle}
        fontFamily={fontFamily}
      />

      {/* ══ PAINEL DE IMPORTAÇÃO ═════════════════════════════════════════════ */}
      <ImportDocumentPanel
        open={showImport}
        onClose={() => setShowImport(false)}
        onImportText={(text, title) => {
          const el = canvasRef.current
          if (!el) return
          el.innerText = text
          if (title) setDocTitle(title)
          recalcStats()
          void persistDoc()
          toast.success('Conteúdo importado para o documento! 📥')
        }}
      />

      {/* Inputs de arquivo ocultos (fallback + importação rápida de HTML/TXT) */}
      <input
        ref={importInputRef}
        type="file"
        accept=".txt,.html,.htm,.doc,.docx,.pdf,.odt,.rtf"
        className="hidden"
        onChange={(e) => {
          handleFileImport(e.target.files?.[0])
          e.currentTarget.value = ''
        }}
      />
      <input ref={wordModelInputRef} type="file" className="hidden" tabIndex={-1} aria-hidden />
      <input ref={htmlImportInputRef} type="file" className="hidden" tabIndex={-1} aria-hidden />

      {/* ══ MODAL DO GOOGLE AGENDA (CONTA PRÓPRIA) ═════════════════════════════ */}
      <GoogleCalendarPanelModal
        open={showGoogleCalendar}
        onOpenChange={setShowGoogleCalendar}
        currentTitle={docTitle}
        activeSpace={activeSpace}
      />

      {/* ══ MODAL DE HISTÓRICO DE VERSÕES DO DOCUMENTO ═══════════════════════ */}
      <DocumentVersionsModal
        open={showVersionsModal}
        onOpenChange={setShowVersionsModal}
        collabManager={collabManager}
        currentHtml={canvasRef.current?.innerHTML || ''}
        currentTitle={docTitle}
        activeSpace={activeSpace}
        onRestoreVersion={(restoredHtml, title) => {
          const el = canvasRef.current
          if (el && typeof restoredHtml === 'string') {
            el.innerHTML = restoredHtml
          }
          if (title) setDocTitle(title)
          recalcStats()
          void persistDoc()
          if (collabManager && pb.authStore.isValid) {
            void collabManager.logAction(
              'version_restore',
              `restaurou o documento para uma versão anterior`,
            )
          }
        }}
      />

      {/* ══ NOTIFICAÇÃO DISCRETA DO AUTOSAVE (hora do último salvamento) ════ */}
      {showAutosaveNotice && lastSavedTime && (
        <div
          className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-full border border-emerald-200 dark:border-emerald-800 bg-white/95 dark:bg-neutral-900/95 px-3.5 py-2 shadow-lg animate-in fade-in slide-in-from-bottom-2"
          role="status"
          aria-live="polite"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            Salvo automaticamente às {lastSavedTime}
          </span>
        </div>
      )}
    </div>
  )
}

export default AdvancedEditorPage
