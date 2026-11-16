import React, { useState, useEffect, useRef } from 'react'
import {
  Wand2,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  RotateCcw,
  Plus,
  Layers,
  Sparkles,
  ExternalLink,
  Maximize2,
  Minimize2,
  RotateCw,
  Edit,
  Trash2,
  Download,
  Upload,
  History,
  FolderKanban,
  FileSpreadsheet,
  Linkedin,
  Calendar as CalendarIcon,
  Github,
  Presentation,
  Check,
  LoaderCircle,
  AlertCircle,
  FileText,
  Award,
  Monitor,
  Tablet,
  Smartphone,
  Lock,
  Save,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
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
import { useAuth } from '@/contexts/AuthContext'
import pb from '@/lib/pocketbase/client'
import {
  canUseAdvancedEditor,
  type UserEmbedSize,
  EMBED_SIZE_PRESETS,
  clampEmbedSize,
} from '@/lib/embedPermissions'
import {
  listUserEmbeds,
  createUserEmbed,
  updateUserEmbed,
  deleteUserEmbed,
  parseAndSanitizeUserEmbed,
  type UserEmbedRecord,
} from '@/services/community'
import { downloadCertificatePdf } from '@/lib/certificatePdf'
import { generateIcsContent, downloadIcsFile } from '@/lib/calendarExport'
import { cn } from '@/lib/utils'

export interface ToolItem {
  id: string
  name: string
  icon: string // key for icon
  url: string
  visible: boolean
  order: number
  description?: string
}

export interface PresetTemplate {
  name: string
  defaultUrl: string
  icon: string
  description: string
}

export const OFFICIAL_PRESETS: PresetTemplate[] = [
  {
    name: 'Canva',
    defaultUrl: 'https://www.canva.com',
    icon: 'canva',
    description:
      'Crie e edite designs, posts e apresentações diretamente na sua rotina de estudos.',
  },
  {
    name: 'Notion',
    defaultUrl: 'https://www.notion.so',
    icon: 'notion',
    description: 'Workspace centralizado para notas de aula, cronogramas e anotações dos cursos.',
  },
  {
    name: 'Google Drive',
    defaultUrl: 'https://drive.google.com',
    icon: 'drive',
    description: 'Acesse seus arquivos, pastas compartilhadas e materiais na nuvem.',
  },
  {
    name: 'Google Docs',
    defaultUrl: 'https://docs.google.com',
    icon: 'docs',
    description: 'Editor de documentos e resumos de texto com colaboração em tempo real.',
  },
  {
    name: 'Google Sheets',
    defaultUrl: 'https://sheets.google.com',
    icon: 'planilhas',
    description: 'Planilhas inteligentes para controle de estudos, notas e exercícios práticos.',
  },
]

const DEFAULT_TOOLS: ToolItem[] = [
  {
    id: 'incorporar',
    name: 'Incorporar',
    icon: 'incorporar',
    url: 'https://mudar-curso-portal-d1405--preview.goskip.app/Ctlabs?embed=true',
    visible: true,
    order: 1,
    description: 'Visualizador interativo de ferramentas e materiais embutidos',
  },
  {
    id: 'canva',
    name: 'Canva',
    icon: 'canva',
    url: 'https://www.canva.com',
    visible: true,
    order: 2,
    description:
      'Crie e edite designs, posts e apresentações diretamente na sua rotina de estudos.',
  },
  {
    id: 'notion',
    name: 'Notion',
    icon: 'notion',
    url: 'https://www.notion.so',
    visible: true,
    order: 3,
    description: 'Workspace centralizado para notas de aula, cronogramas e anotações dos cursos.',
  },
  {
    id: 'drive',
    name: 'Google Drive',
    icon: 'drive',
    url: 'https://drive.google.com',
    visible: true,
    order: 4,
    description: 'Acesse seus arquivos, pastas compartilhadas e materiais na nuvem.',
  },
  {
    id: 'docs',
    name: 'Google Docs',
    icon: 'docs',
    url: 'https://docs.google.com',
    visible: true,
    order: 5,
    description: 'Editor de documentos e resumos de texto com colaboração em tempo real.',
  },
  {
    id: 'planilhas',
    name: 'Google Sheets',
    icon: 'planilhas',
    url: 'https://sheets.google.com',
    visible: true,
    order: 6,
    description: 'Planilhas inteligentes para controle de estudos, notas e exercícios práticos.',
  },
  {
    id: 'anki',
    name: 'Anki',
    icon: 'anki',
    url: '',
    visible: true,
    order: 7,
    description: 'Baralho de flashcards e repetição espaçada',
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    icon: 'linkedin',
    url: '',
    visible: true,
    order: 8,
    description: 'Publicação de certificados e conquistas na rede',
  },
  {
    id: 'agenda',
    name: 'Agenda',
    icon: 'agenda',
    url: '',
    visible: true,
    order: 9,
    description: 'Exportação universal de datas e eventos em .ICS',
  },
  {
    id: 'github',
    name: 'GitHub',
    icon: 'github',
    url: '',
    visible: true,
    order: 10,
    description: 'README de estudos em Markdown para seu perfil',
  },
  {
    id: 'slides',
    name: 'Slides',
    icon: 'slides',
    url: '',
    visible: true,
    order: 11,
    description: 'Roteiros de apresentação prontos para Marp/Notion',
  },
]

const QUICK_EMBED_PRESETS: Array<{ name: string; defaultUrl: string; icon: string }> = [
  { name: 'Google Classroom', defaultUrl: 'https://classroom.google.com', icon: 'classroom' },
  { name: 'Discord', defaultUrl: 'https://discord.com/channels/@me', icon: 'discord' },
  { name: 'Google Meet', defaultUrl: 'https://meet.google.com', icon: 'meet' },
  { name: 'Microsoft Teams', defaultUrl: 'https://teams.microsoft.com', icon: 'teams' },
  { name: 'Zoom', defaultUrl: 'https://zoom.us/join', icon: 'zoom' },
  { name: 'Moodle', defaultUrl: 'https://moodle.org', icon: 'moodle' },
  { name: 'Slack', defaultUrl: 'https://app.slack.com', icon: 'slack' },
  { name: 'Miro', defaultUrl: 'https://miro.com', icon: 'miro' },
  { name: 'Trello', defaultUrl: 'https://trello.com', icon: 'trello' },
  { name: 'Figma', defaultUrl: 'https://www.figma.com', icon: 'figma' },
  { name: 'Padlet', defaultUrl: 'https://padlet.com', icon: 'padlet' },
  { name: 'Kahoot', defaultUrl: 'https://kahoot.it', icon: 'kahoot' },
  { name: 'Quizlet', defaultUrl: 'https://quizlet.com', icon: 'quizlet' },
  { name: 'YouTube', defaultUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ', icon: 'youtube' },
  { name: 'Google Forms', defaultUrl: 'https://forms.google.com', icon: 'forms' },
  { name: 'ChatGPT', defaultUrl: 'https://chatgpt.com', icon: 'chatgpt' },
  { name: 'Spotify', defaultUrl: 'https://open.spotify.com/embed', icon: 'spotify' },
]

export function AdvancedIntegrationsSection() {
  const { user } = useAuth()

  // Lista de ferramentas com ordem e visibilidade
  const [tools, setTools] = useState<ToolItem[]>(DEFAULT_TOOLS)
  const [activeTabId, setActiveTabId] = useState<string>('incorporar')
  const [loadingConfig, setLoadingConfig] = useState(false)
  const [persistingOrder, setPersistingOrder] = useState(false)

  // Drag and drop leve
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)

  // Campos para ferramenta customizada
  const [customName, setCustomName] = useState('')
  const [customUrl, setCustomUrl] = useState('')

  // Embeds cadastrados pelo usuário no banco
  const [embeds, setEmbeds] = useState<UserEmbedRecord[]>([])
  const [activeEmbedIndex, setActiveEmbedIndex] = useState<number>(0)

  // Modais de Embed
  const [newEmbedModalOpen, setNewEmbedModalOpen] = useState(false)
  const [embedModalTitle, setEmbedModalTitle] = useState('')
  const [embedModalUrl, setEmbedModalUrl] = useState('')
  const [savingModalEmbed, setSavingModalEmbed] = useState(false)
  const [manageEmbedsOpen, setManageEmbedsOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [importJsonText, setImportJsonText] = useState('')
  const [editingEmbed, setEditingEmbed] = useState<UserEmbedRecord | null>(null)
  const [embedToDelete, setEmbedToDelete] = useState<UserEmbedRecord | null>(null)

  // Tamanho ajustável do embed (modal Nova Incorporação / Editar)
  const [embedModalWidth, setEmbedModalWidth] = useState('')
  const [embedModalHeight, setEmbedModalHeight] = useState('')
  const [activeEmbedSizePreset, setActiveEmbedSizePreset] = useState<string | null>(null)

  // Modo de edição avançada da toolbar (ajuste rápido do preview)
  const [advancedModeEnabled, setAdvancedModeEnabled] = useState(false)
  const [previewWidth, setPreviewWidth] = useState('')
  const [previewHeight, setPreviewHeight] = useState('')
  const [previewOverride, setPreviewOverride] = useState<UserEmbedSize | null>(null)
  const [savingPreviewSize, setSavingPreviewSize] = useState(false)

  // Edição de tamanho inline no bloco Gerenciar (N)
  const [embedSizeEdits, setEmbedSizeEdits] = useState<
    Record<string, { width: string; height: string }>
  >({})
  const [savingSizeEditId, setSavingSizeEditId] = useState<string | null>(null)

  // Iframe controls
  const [iframeKey, setIframeKey] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const embedContainerRef = useRef<HTMLDivElement | null>(null)

  // Export handlers states
  const [exportingAnki, setExportingAnki] = useState(false)
  const [downloadingCert, setDownloadingCert] = useState(false)
  const [downloadingAgenda, setDownloadingAgenda] = useState(false)
  const [exportingGithub, setExportingGithub] = useState(false)
  const [exportingDrive, setExportingDrive] = useState(false)
  const [exportingSheets, setExportingSheets] = useState(false)
  const [exportingSlides, setExportingSlides] = useState(false)
  const [latestCert, setLatestCert] = useState<any | null>(null)

  // 1. Carregar configuração do banco (coleção user_integrations_data com type="tools_order_visibility")
  useEffect(() => {
    async function loadConfig() {
      if (!user?.id) return
      setLoadingConfig(true)
      try {
        const records = await pb.collection('user_integrations_data').getFullList({
          filter: `user = "${user.id}" && type = "tools_order_visibility"`,
          sort: '-updated',
        })
        if (records.length > 0 && Array.isArray((records[0] as any).data?.tools)) {
          const loadedTools: ToolItem[] = (records[0] as any).data.tools
          // Mesclar com campos mínimos para garantir integridade
          if (loadedTools.length > 0) {
            setTools(loadedTools)
            // Se aba ativa não existir ou estiver oculta, pega a primeira visível
            const firstVisible = loadedTools.find((t) => t.visible)
            if (firstVisible) setActiveTabId(firstVisible.id)
          }
        }

        // Carregar embeds do usuário
        const userEmbedList = await listUserEmbeds()
        setEmbeds(userEmbedList)

        // Carregar certificado mais recente se houver
        const certList = await pb.collection('certificates').getFullList({
          filter: `user = "${user.id}"`,
          sort: '-created',
        })
        if (certList.length > 0) {
          setLatestCert(certList[0])
        }
      } catch (err) {
        console.warn('Erro ao carregar configurações de integração:', err)
      } finally {
        setLoadingConfig(false)
      }
    }
    void loadConfig()
  }, [user?.id])

  // 2. Persistir no banco de dados na coleção user_integrations_data
  const saveToolsConfig = async (nextTools: ToolItem[], notifySuccess = false) => {
    if (!user?.id) return
    setPersistingOrder(true)
    try {
      const records = await pb.collection('user_integrations_data').getFullList({
        filter: `user = "${user.id}" && type = "tools_order_visibility"`,
      })

      const payload = {
        user: user.id,
        type: 'tools_order_visibility',
        data: {
          tools: nextTools,
          updatedAt: new Date().toISOString(),
        },
      }

      if (records.length > 0) {
        await pb.collection('user_integrations_data').update(records[0].id, payload)
      } else {
        await pb.collection('user_integrations_data').create(payload)
      }
      if (notifySuccess) {
        toast.success('Preferência de integrações salva no banco!')
      }
    } catch (err: any) {
      console.error('Falha ao salvar ordem de integrações:', err)
      toast.error('Não foi possível sincronizar suas preferências com a nuvem.')
    } finally {
      setPersistingOrder(false)
    }
  }

  // Ações de ordenação
  const handleMoveUp = (index: number) => {
    if (index === 0) return
    const next = [...tools]
    const temp = next[index]
    next[index] = next[index - 1]
    next[index - 1] = temp
    const reordered = next.map((t, idx) => ({ ...t, order: idx + 1 }))
    setTools(reordered)
    void saveToolsConfig(reordered, true)
    toast.success(`"${temp.name}" movido para cima e salvo!`)
  }

  const handleMoveDown = (index: number) => {
    if (index === tools.length - 1) return
    const next = [...tools]
    const temp = next[index]
    next[index] = next[index + 1]
    next[index + 1] = temp
    const reordered = next.map((t, idx) => ({ ...t, order: idx + 1 }))
    setTools(reordered)
    void saveToolsConfig(reordered, true)
    toast.success(`"${temp.name}" movido para baixo e salvo!`)
  }

  const handleToggleVisibility = (id: string) => {
    const target = tools.find((t) => t.id === id)
    const nextVisibility = target ? !target.visible : true
    const next = tools.map((t) => (t.id === id ? { ...t, visible: !t.visible } : t))
    setTools(next)
    void saveToolsConfig(next, true)
    toast.success(
      `Ferramenta "${target?.name || ''}" ${nextVisibility ? 'ativada' : 'ocultada'} e salva no banco!`,
    )
    // Se a aba oculta for a ativa, seleciona a primeira visível restante
    if (activeTabId === id) {
      const remaining = next.find((t) => t.visible)
      if (remaining) setActiveTabId(remaining.id)
    }
  }

  const handleRestoreDefaults = () => {
    setTools(DEFAULT_TOOLS)
    setActiveTabId('incorporar')
    void saveToolsConfig(DEFAULT_TOOLS)
    toast.success('Padrão restaurado com sucesso!')
  }

  // Adicionar ferramenta a partir de Preset
  const handleAddPreset = (preset: { name: string; defaultUrl: string; icon: string }) => {
    // Verificar se já existe
    const exists = tools.some((t) => t.name.toLowerCase() === preset.name.toLowerCase())
    if (exists) {
      toast.info(
        `"${preset.name}" já está presente na sua lista. Ative a visibilidade se estiver oculta.`,
      )
      return
    }

    const newTool: ToolItem = {
      id: `tool-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: preset.name,
      icon: preset.icon,
      url: preset.defaultUrl,
      visible: true,
      order: tools.length + 1,
    }
    const next = [...tools, newTool]
    setTools(next)
    setActiveTabId(newTool.id)
    void saveToolsConfig(next)
    toast.success(`+ ${preset.name} adicionado às suas ferramentas!`)
  }

  // Adicionar ferramenta customizada
  const handleAddCustomTool = (e: React.FormEvent) => {
    e.preventDefault()
    if (!customName.trim()) {
      toast.error('Informe o nome da ferramenta (ex.: Meu quadro).')
      return
    }
    const newTool: ToolItem = {
      id: `custom-${Date.now()}`,
      name: customName.trim(),
      icon: 'custom',
      url:
        customUrl.trim() ||
        'https://mudar-curso-portal-d1405--preview.goskip.app/Ctlabs?embed=true',
      visible: true,
      order: tools.length + 1,
    }
    const next = [...tools, newTool]
    setTools(next)
    setActiveTabId(newTool.id)
    setCustomName('')
    setCustomUrl('')
    void saveToolsConfig(next)
    toast.success(`Ferramenta "${newTool.name}" adicionada!`)
  }

  // Drag and drop handlers
  const handleDragStart = (idx: number) => {
    setDraggedIndex(idx)
  }

  const handleDragOver = (e: React.DragEvent, targetIdx: number) => {
    e.preventDefault()
    if (draggedIndex === null || draggedIndex === targetIdx) return
    const next = [...tools]
    const item = next.splice(draggedIndex, 1)[0]
    next.splice(targetIdx, 0, item)
    const reordered = next.map((t, i) => ({ ...t, order: i + 1 }))
    setTools(reordered)
    setDraggedIndex(targetIdx)
  }

  const handleDragEnd = () => {
    setDraggedIndex(null)
    void saveToolsConfig(tools, true)
    toast.success('Nova ordem das ferramentas salva!')
  }

  // Helper para renderizar ícone de ferramenta
  const renderToolIcon = (tool: ToolItem) => {
    const iconClass = 'h-4 w-4 text-violet-600 dark:text-violet-400 shrink-0'
    switch (tool.icon) {
      case 'incorporar':
        return <Layers className={iconClass} />
      case 'canva':
        return <Sparkles className={iconClass} />
      case 'notion':
        return <FileText className={iconClass} />
      case 'drive':
        return <FolderKanban className={iconClass} />
      case 'docs':
        return <FileText className={iconClass} />
      case 'planilhas':
        return <FileSpreadsheet className={iconClass} />
      case 'anki':
        return <FileText className={iconClass} />
      case 'linkedin':
        return <Linkedin className={iconClass} />
      case 'agenda':
        return <CalendarIcon className={iconClass} />
      case 'github':
        return <Github className={iconClass} />
      case 'slides':
        return <Presentation className={iconClass} />
      default:
        return <Sparkles className={iconClass} />
    }
  }

  // ===== Helpers de tamanho da incorporação =====
  const parseSizeInput = (raw: string): number | null => {
    const n = Number(
      String(raw)
        .trim()
        .replace(',', '.')
        .replace(/[^\d.]/g, ''),
    )
    return Number.isFinite(n) && n > 0 ? n : null
  }

  const getModalEmbedSize = (): UserEmbedSize | null => {
    const w = parseSizeInput(embedModalWidth)
    const h = parseSizeInput(embedModalHeight)
    if (w === null && h === null) return null
    return clampEmbedSize({
      width: w ?? EMBED_SIZE_PRESETS[0].size.width,
      height: h ?? EMBED_SIZE_PRESETS[0].size.height,
    })
  }

  const applyEmbedSizePreset = (preset: (typeof EMBED_SIZE_PRESETS)[number]) => {
    const clamped = clampEmbedSize(preset.size)
    setEmbedModalWidth(String(clamped.width))
    setEmbedModalHeight(String(clamped.height))
    setActiveEmbedSizePreset(preset.id)
  }

  const resetEmbedSizeModal = () => {
    setEmbedModalWidth('')
    setEmbedModalHeight('')
    setActiveEmbedSizePreset(null)
  }

  const openNewEmbedModal = () => {
    setEditingEmbed(null)
    setEmbedModalTitle('')
    setEmbedModalUrl('')
    resetEmbedSizeModal()
    setNewEmbedModalOpen(true)
  }

  const openEditEmbedModal = (emb: UserEmbedRecord) => {
    setEditingEmbed(emb)
    setEmbedModalTitle(emb.title)
    setEmbedModalUrl(emb.source_url)
    setEmbedModalWidth(emb.embed_width ? String(emb.embed_width) : '')
    setEmbedModalHeight(emb.embed_height ? String(emb.embed_height) : '')
    setActiveEmbedSizePreset(
      EMBED_SIZE_PRESETS.find(
        (p) => p.size.width === emb.embed_width && p.size.height === emb.embed_height,
      )?.id || null,
    )
    setNewEmbedModalOpen(true)
  }

  // Ajuste rápido pelo modo avançado: aplica no preview e, se for um embed salvo, persiste
  const handleApplyPreviewAdjust = async () => {
    const w = parseSizeInput(previewWidth)
    const h = parseSizeInput(previewHeight)
    if (w === null || h === null) {
      toast.error('Informe largura e altura em pixels (números válidos).')
      return
    }
    const clamped = clampEmbedSize({ width: w, height: h })
    setPreviewOverride(clamped)
    setPreviewWidth(String(clamped.width))
    setPreviewHeight(String(clamped.height))
    if (activeEmbedRecord) {
      setSavingPreviewSize(true)
      try {
        const updated = await updateUserEmbed(activeEmbedRecord.id, {
          embed_width: clamped.width,
          embed_height: clamped.height,
        })
        setEmbeds((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
        toast.success(`Tamanho salvo no embed: ${clamped.width}×${clamped.height}px.`)
      } catch (err: any) {
        toast.error(err.message || 'Falha ao salvar o tamanho do embed.')
      } finally {
        setSavingPreviewSize(false)
      }
    } else {
      toast.success('Tamanho aplicado ao preview da aba atual.')
    }
  }

  // Salva o tamanho editado inline no bloco Gerenciar
  const handleSaveEmbedSize = async (emb: UserEmbedRecord) => {
    const edit = embedSizeEdits[emb.id]
    const w = parseSizeInput(edit?.width ?? (emb.embed_width ? String(emb.embed_width) : ''))
    const h = parseSizeInput(edit?.height ?? (emb.embed_height ? String(emb.embed_height) : ''))
    if (w === null || h === null) {
      toast.error('Informe largura e altura válidas em pixels.')
      return
    }
    setSavingSizeEditId(emb.id)
    try {
      const clamped = clampEmbedSize({ width: w, height: h })
      const updated = await updateUserEmbed(emb.id, {
        embed_width: clamped.width,
        embed_height: clamped.height,
      })
      setEmbeds((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
      setEmbedSizeEdits((prev) => {
        const next = { ...prev }
        delete next[emb.id]
        return next
      })
      toast.success(`Tamanho de "${emb.title}" salvo: ${clamped.width}×${clamped.height}px.`)
    } catch (err: any) {
      toast.error(err.message || 'Falha ao salvar o tamanho do embed.')
    } finally {
      setSavingSizeEditId(null)
    }
  }

  // Embed Actions
  const handleReloadEmbed = () => {
    setIframeKey((prev) => prev + 1)
    toast.success('Embed recarregado.')
  }

  const handleToggleFullscreen = () => {
    if (!embedContainerRef.current) return
    if (!document.fullscreenElement) {
      embedContainerRef.current
        .requestFullscreen()
        .then(() => setIsFullscreen(true))
        .catch(() => {
          toast.error('Navegador bloqueou tela cheia.')
        })
    } else {
      document
        .exitFullscreen()
        .then(() => setIsFullscreen(false))
        .catch(() => {})
    }
  }

  const handleOpenNewTab = () => {
    const currentTool = tools.find((t) => t.id === activeTabId)
    const targetUrl =
      activeTabId === 'incorporar' && embeds.length > 0
        ? embeds[activeEmbedIndex]?.source_url || currentTool?.url
        : currentTool?.url || 'https://www.mudarcurso.com.br'
    if (targetUrl) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer')
    }
  }

  // Salvar novo embed ou edição de embed existente
  const handleSaveModalEmbed = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!embedModalTitle.trim() || !embedModalUrl.trim()) {
      toast.error('Informe o título e o link do embed.')
      return
    }

    const parsed = parseAndSanitizeUserEmbed(embedModalUrl)
    if (!parsed.valid || !parsed.url) {
      toast.error(parsed.error || 'URL ou iframe inválido.')
      return
    }

    setSavingModalEmbed(true)
    try {
      const modalSize = getModalEmbedSize()
      if (editingEmbed) {
        const updated = await updateUserEmbed(editingEmbed.id, {
          title: embedModalTitle.trim(),
          source_url: parsed.url,
          embed_type: parsed.embedType,
          embed_width: modalSize?.width,
          embed_height: modalSize?.height,
        })
        setEmbeds((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
        toast.success('Incorporação atualizada!')
        setEditingEmbed(null)
      } else {
        const created = await createUserEmbed({
          title: embedModalTitle.trim(),
          source_url: parsed.url,
          embed_type: parsed.embedType,
          embed_width: modalSize?.width,
          embed_height: modalSize?.height,
        })
        setEmbeds((prev) => [created, ...prev])
        setActiveEmbedIndex(0)
        toast.success('Nova incorporação salva!')
      }
      setEmbedModalTitle('')
      setEmbedModalUrl('')
      resetEmbedSizeModal()
      setNewEmbedModalOpen(false)
    } catch (err: any) {
      toast.error(err.message || 'Falha ao salvar incorporação.')
    } finally {
      setSavingModalEmbed(false)
    }
  }

  // Exportar lista de integrações em JSON
  const handleExportIntegrationsJson = () => {
    const exportData = {
      exportDate: new Date().toISOString(),
      portal: 'Comunidade MudarCurso',
      tools,
      embeds,
    }
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `integracoes-mudarcurso-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    toast.success('Configurações e incorporações exportadas!')
  }

  // Importar JSON
  const handleImportJson = () => {
    try {
      const parsed = JSON.parse(importJsonText)
      if (Array.isArray(parsed.tools)) {
        setTools(parsed.tools)
        void saveToolsConfig(parsed.tools)
        toast.success(`Importadas ${parsed.tools.length} ferramentas!`)
        setImportOpen(false)
        setImportJsonText('')
      } else {
        toast.error('JSON inválido. Formato esperado: { "tools": [...] }')
      }
    } catch {
      toast.error('Não foi possível ler o JSON. Verifique a sintaxe.')
    }
  }

  // Utilitário para download
  function downloadBlob(content: string, mime: string, filename: string) {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  // Handlers das ferramentas originais integradas (Anki, LinkedIn, Agenda, GitHub, Drive, Planilhas, Slides)
  const handleExportAnki = async (format: 'txt' | 'csv') => {
    setExportingAnki(true)
    try {
      const questions = await pb.collection('quiz_questions').getFullList({ sort: 'order' })
      const flashcards: Array<{ front: string; back: string }> = []
      for (const q of questions as any[]) {
        const front = q.statement || ''
        const correctLetter = q.correct_option
        let correctText = ''
        if (Array.isArray(q.options)) {
          const opt = q.options.find((o: any) => o.id === correctLetter)
          if (opt) correctText = opt.text || ''
        }
        const back =
          [correctText ? `Resposta: ${correctText}` : '', q.explanation || '']
            .filter(Boolean)
            .join(' — ') || 'Sem explicação.'
        if (front) flashcards.push({ front, back })
      }

      if (flashcards.length === 0) {
        flashcards.push({
          front: 'O que é a Comunidade MudarCurso?',
          back: 'Portal de capacitação prática profissional com foco em tecnologia e mercado.',
        })
      }

      if (format === 'csv') {
        const rows = flashcards.map(
          (c) => `"${c.front.replace(/"/g, '""')}";"${c.back.replace(/"/g, '""')}"`,
        )
        downloadBlob('\uFEFF' + rows.join('\r\n'), 'text/csv;charset=utf-8;', 'mudarcurso-anki.csv')
      } else {
        const rows = flashcards.map(
          (c) => `${c.front.replace(/\t/g, ' ')}\t${c.back.replace(/\t/g, ' ')}`,
        )
        downloadBlob(
          '#separator:tab\r\n#html:false\r\n' + rows.join('\r\n'),
          'text/plain;charset=utf-8;',
          'mudarcurso-anki.txt',
        )
      }
      toast.success(`Baralho Anki .${format.toUpperCase()} baixado com sucesso!`)
    } catch {
      toast.error('Erro ao gerar Anki.')
    } finally {
      setExportingAnki(false)
    }
  }

  const handleDownloadAgenda = async () => {
    setDownloadingAgenda(true)
    try {
      const events = await pb.collection('events').getFullList({ sort: 'date' })
      const calendarItems = events.map((ev: any) => ({
        id: ev.id,
        title: ev.title,
        description: ev.description || 'Evento oficial MudarCurso',
        date: ev.date,
        type: 'event' as const,
        targetUrl: '/comunidade/eventos',
        actionLabel: 'Ver evento',
        badgeText: ev.type || 'Live',
        badgeColor: '#a855f7',
      }))
      const ics = generateIcsContent(calendarItems, 'Comunidade MudarCurso - Agenda Oficial')
      downloadIcsFile('mudarcurso-agenda.ics', ics)
      toast.success('Arquivo .ICS baixado!')
    } catch {
      toast.error('Erro ao exportar agenda.')
    } finally {
      setDownloadingAgenda(false)
    }
  }

  const handleDownloadCertificate = async () => {
    if (!latestCert) {
      toast.info('Nenhum certificado emitido encontrado no seu perfil.')
      return
    }
    setDownloadingCert(true)
    try {
      await downloadCertificatePdf({
        userName: latestCert.user_name || user?.name || 'Aluno MudarCurso',
        track: latestCert.track || 'Informática',
        hours: latestCert.duration_hours || 24,
        lessonsCount: latestCert.lessons_count || 10,
        issueDate: new Date(latestCert.issued_at || latestCert.created).toLocaleDateString('pt-BR'),
        verificationCode: latestCert.code || 'MC-CERT',
      })
      toast.success('Certificado baixado!')
    } catch {
      toast.error('Erro ao baixar certificado.')
    } finally {
      setDownloadingCert(false)
    }
  }

  const handleExportGithub = async () => {
    setExportingGithub(true)
    try {
      const mdContent = `# Diário de Estudos MudarCurso\n\nAluno: ${user?.name || 'Estudante'}\nXP: ${user?.xp_total || 0} | Nível: ${user?.level || 1}\n\nAtualizado em ${new Date().toLocaleDateString('pt-BR')}.`
      downloadBlob(mdContent, 'text/markdown;charset=utf-8;', 'mudarcurso-estudos.md')
      toast.success('Markdown para GitHub baixado!')
    } catch {
      toast.error('Erro ao gerar Markdown.')
    } finally {
      setExportingGithub(false)
    }
  }

  const handleExportDrive = async () => {
    setExportingDrive(true)
    try {
      const backup = { user, tools, embeds, date: new Date().toISOString() }
      downloadBlob(JSON.stringify(backup, null, 2), 'application/json', 'backup-mudarcurso.json')
      toast.success('Backup JSON baixado!')
    } catch {
      toast.error('Erro ao gerar backup.')
    } finally {
      setExportingDrive(false)
    }
  }

  const handleExportSheets = async () => {
    setExportingSheets(true)
    try {
      const rows = [
        ['Aluno', 'XP Total', 'Nível', 'Ofensiva'],
        [
          user?.name || 'Aluno',
          String(user?.xp_total || 0),
          String(user?.level || 1),
          String(user?.streak || 0),
        ],
      ]
      const csv = '\uFEFF' + rows.map((r) => r.map((c) => `"${c}"`).join(';')).join('\r\n')
      downloadBlob(csv, 'text/csv;charset=utf-8;', 'progresso-mudarcurso.csv')
      toast.success('Planilha CSV baixada!')
    } catch {
      toast.error('Erro ao gerar planilha.')
    } finally {
      setExportingSheets(false)
    }
  }

  const handleExportSlides = async () => {
    setExportingSlides(true)
    try {
      const slidesMd = `---\nmarp: true\ntheme: default\n---\n# Apresentação de Estudos\n### ${user?.name || 'Aluno'}\n\n---\n## Progresso\n- Formação Prática Conectinove`
      downloadBlob(slidesMd, 'text/markdown;charset=utf-8;', 'roteiro-slides.md')
      toast.success('Roteiro de slides baixado!')
    } catch {
      toast.error('Erro ao gerar slides.')
    } finally {
      setExportingSlides(false)
    }
  }

  const visibleTools = tools.filter((t) => t.visible)
  const currentActiveTool = tools.find((t) => t.id === activeTabId) || visibleTools[0]

  // Determinar URL atual a ser exibida no iFrame
  let currentEmbedUrl = currentActiveTool?.url || ''
  if (currentActiveTool?.id === 'incorporar' && embeds.length > 0) {
    currentEmbedUrl = embeds[activeEmbedIndex]?.source_url || currentActiveTool.url
  }

  // Tamanho efetivo do preview principal (override do modo avançado > tamanho salvo no embed)
  const activeEmbedRecord = activeTabId === 'incorporar' ? embeds[activeEmbedIndex] : undefined
  const activeEmbedCustomSize =
    activeEmbedRecord?.embed_width && activeEmbedRecord?.embed_height
      ? clampEmbedSize({
          width: activeEmbedRecord.embed_width,
          height: activeEmbedRecord.embed_height,
        })
      : null
  const effectivePreviewSize = previewOverride || activeEmbedCustomSize || null

  // Preview ao vivo dentro do modal Nova Incorporação
  const liveModalParsed = embedModalUrl.trim() ? parseAndSanitizeUserEmbed(embedModalUrl) : null
  const modalPreviewUrl = liveModalParsed?.valid && liveModalParsed.url ? liveModalParsed.url : ''
  const modalPreviewSize = getModalEmbedSize()

  return (
    <div className="space-y-6">
      {/* 1. HEADER DO MODELO NOVO */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Integrações Externas
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Conecte suas ferramentas favoritas para potencializar seu aprendizado
          </p>
        </div>

        <Button
          type="button"
          onClick={() => {
            void saveToolsConfig(tools)
            toast.success('Todas as configurações de integração foram salvas com sucesso!')
          }}
          disabled={persistingOrder}
          className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-9 px-4 gap-2 shadow-sm self-start sm:self-auto"
        >
          <span>Concluir</span>
          <Wand2 className="h-4 w-4" />
        </Button>
      </div>

      {/* 2. CARD: ORDEM E VISIBILIDADE */}
      <div className="rounded-2xl border border-violet-100 bg-white dark:bg-card dark:border-violet-900/40 p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-sm font-black text-slate-900 dark:text-white">
            Ordem e visibilidade
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Arraste ou use as setas para colocar primeiro o que mais te interessa.
          </p>
        </div>

        <div className="space-y-2">
          {tools.map((tool, index) => {
            const isFirst = index === 0
            const isLast = index === tools.length - 1

            return (
              <div
                key={tool.id}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDragEnd={handleDragEnd}
                className={cn(
                  'flex items-center justify-between gap-3 px-4 py-3 rounded-xl border transition-all select-none',
                  tool.visible
                    ? 'border-violet-100 bg-white hover:border-violet-300 dark:border-violet-900/40 dark:bg-card/80'
                    : 'border-slate-100 bg-slate-50/70 opacity-60 dark:border-slate-800 dark:bg-slate-900/40',
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    title="Arrastar para reordenar"
                  >
                    <GripVertical className="h-4 w-4" />
                  </div>
                  {renderToolIcon(tool)}
                  <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 truncate">
                    {tool.name}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={isFirst}
                    onClick={() => handleMoveUp(index)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-violet-50 disabled:opacity-20 disabled:hover:bg-transparent dark:hover:text-white dark:hover:bg-violet-950/40 transition"
                    title="Mover para cima"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={isLast}
                    onClick={() => handleMoveDown(index)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-violet-50 disabled:opacity-20 disabled:hover:bg-transparent dark:hover:text-white dark:hover:bg-violet-950/40 transition"
                    title="Mover para baixo"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleVisibility(tool.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-violet-50 dark:hover:text-white dark:hover:bg-violet-950/40 transition"
                    title={tool.visible ? 'Ocultar aba' : 'Exibir aba'}
                  >
                    {tool.visible ? (
                      <Eye className="h-4 w-4" />
                    ) : (
                      <EyeOff className="h-4 w-4 text-slate-400" />
                    )}
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        <div>
          <button
            type="button"
            onClick={handleRestoreDefaults}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-violet-600 dark:text-slate-400 dark:hover:text-violet-300 transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restaurar padrão</span>
          </button>
        </div>

        {/* 3. SEÇÃO: INCORPORAR MAIS FERRAMENTAS */}
        <div className="pt-4 border-t border-violet-100 dark:border-violet-900/30 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
            Incorporar mais ferramentas
          </h3>

          {/* Presets Oficiais em Destaque: Canva, Notion, Google Drive, Google Docs, Google Sheets */}
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">
              ⭐ Presets Prontos da MudarCurso (Canva, Notion, Drive, Docs, Sheets):
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {OFFICIAL_PRESETS.map((preset) => {
                const isAlreadyAdded = tools.some(
                  (t) => t.name.toLowerCase() === preset.name.toLowerCase(),
                )
                return (
                  <div
                    key={preset.name}
                    className="flex flex-col justify-between p-3 rounded-xl border border-violet-200 dark:border-violet-900/50 bg-violet-50/40 dark:bg-violet-950/20 hover:border-violet-300 transition"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <strong className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                          {preset.name === 'Google Sheets' || preset.name === 'Planilhas' ? (
                            <FileSpreadsheet className="h-4 w-4 text-teal-600" />
                          ) : preset.name === 'Google Drive' ? (
                            <FolderKanban className="h-4 w-4 text-emerald-600" />
                          ) : preset.name === 'Notion' ? (
                            <FileText className="h-4 w-4 text-violet-600" />
                          ) : preset.name === 'Canva' ? (
                            <Sparkles className="h-4 w-4 text-pink-600" />
                          ) : (
                            <FileText className="h-4 w-4 text-sky-600" />
                          )}
                          <span>{preset.name}</span>
                        </strong>
                        <span className="text-[10px] text-muted-foreground font-mono truncate max-w-[120px]">
                          {preset.defaultUrl.replace('https://', '')}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-snug line-clamp-2">
                        {preset.description}
                      </p>
                    </div>

                    <div className="pt-2 flex items-center justify-between">
                      {isAlreadyAdded ? (
                        <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                          <Check className="h-3 w-3" /> Já adicionado
                        </span>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleAddPreset(preset)}
                          className="h-7 text-xs font-bold rounded-lg bg-violet-600 hover:bg-violet-700 text-white px-2.5"
                        >
                          <Plus className="h-3 w-3 mr-1" /> Adicionar à lista
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block pt-1">
            Outros Atalhos Rápidos:
          </span>
          <div className="flex flex-wrap gap-2">
            {QUICK_EMBED_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => handleAddPreset(preset)}
                className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-full border border-violet-300 text-violet-700 hover:bg-violet-50 hover:border-violet-400 dark:border-violet-700/60 dark:text-violet-300 dark:hover:bg-violet-950/40 transition"
              >
                <span>+</span>
                <span>{preset.name}</span>
              </button>
            ))}
          </div>

          {/* Form para adicionar ferramenta customizada */}
          <form
            onSubmit={handleAddCustomTool}
            className="flex flex-col sm:flex-row items-center gap-2 pt-2"
          >
            <Input
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Nome (ex.: Meu quadro)"
              className="rounded-xl text-xs h-9 sm:w-1/3"
            />
            <Input
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="https://..."
              className="rounded-xl text-xs h-9 flex-1"
            />
            <Button
              type="submit"
              className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-9 px-4 shrink-0 w-full sm:w-auto"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Adicionar
            </Button>
          </form>
        </div>
      </div>

      {/* 4. BARRA DE ABAS EM FUNDO LILÁS CLARO */}
      <div className="rounded-2xl bg-violet-100/70 dark:bg-violet-950/40 p-1.5 flex gap-1 overflow-x-auto scrollbar-none">
        {visibleTools.map((t) => {
          const isActive = t.id === activeTabId
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTabId(t.id)}
              className={cn(
                'shrink-0 flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap',
                isActive
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-card dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white',
              )}
            >
              {renderToolIcon(t)}
              <span>{t.name}</span>
            </button>
          )
        })}
      </div>

      {/* 5. TOOLBAR DA ABA ATIVA */}
      <div className="rounded-2xl border border-violet-100 bg-white dark:bg-card dark:border-violet-900/40 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          {canUseAdvancedEditor(user?.role) ? (
            <Button
              type="button"
              size="sm"
              onClick={() => setAdvancedModeEnabled((prev) => !prev)}
              aria-pressed={advancedModeEnabled}
              className={cn(
                'rounded-xl font-bold text-xs h-11 px-3 gap-1.5 shadow-xs border transition',
                advancedModeEnabled
                  ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white border-transparent'
                  : 'border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300',
              )}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Edição avançada
              {advancedModeEnabled && <Check className="h-3.5 w-3.5" />}
            </Button>
          ) : (
            <Badge
              className="bg-slate-100 hover:bg-slate-100 dark:bg-slate-900 text-slate-400 dark:text-slate-500 rounded-lg px-2.5 py-1 text-xs font-bold shadow-none cursor-not-allowed border border-slate-200 dark:border-slate-800"
              title="Disponível apenas para quem pode criar conteúdo."
            >
              <Lock className="h-3 w-3 mr-1" />
              Edição avançada
            </Badge>
          )}

          {canUseAdvancedEditor(user?.role) && advancedModeEnabled && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Input
                inputMode="numeric"
                value={previewWidth}
                onChange={(e) => setPreviewWidth(e.target.value)}
                placeholder="Largura (px)"
                className="w-24 rounded-xl text-xs h-11"
              />
              <span className="text-xs font-bold text-muted-foreground">×</span>
              <Input
                inputMode="numeric"
                value={previewHeight}
                onChange={(e) => setPreviewHeight(e.target.value)}
                placeholder="Altura (px)"
                className="w-24 rounded-xl text-xs h-11"
              />
              <Button
                type="button"
                size="sm"
                disabled={savingPreviewSize}
                onClick={() => void handleApplyPreviewAdjust()}
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-11 px-3 gap-1.5"
              >
                {savingPreviewSize ? (
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                Aplicar
              </Button>
            </div>
          )}

          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditingEmbed(null)
              setEmbedModalTitle('')
              setEmbedModalUrl('')
              resetEmbedSizeModal()
              setNewEmbedModalOpen(true)
            }}
            className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-8 px-3 gap-1.5 shadow-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Nova incorporação
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setImportOpen(true)}
            className="rounded-xl border-violet-200 text-slate-700 hover:bg-violet-50 text-xs font-bold h-8 px-3 gap-1.5 dark:border-violet-800 dark:text-slate-200"
          >
            <Upload className="h-3.5 w-3.5" />
            Importar
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setManageEmbedsOpen(true)}
            className="rounded-xl border-violet-200 text-slate-700 hover:bg-violet-50 text-xs font-bold h-8 px-3 gap-1.5 dark:border-violet-800 dark:text-slate-200"
          >
            <FolderKanban className="h-3.5 w-3.5 text-violet-600" />
            Gerenciar ({embeds.length})
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportIntegrationsJson}
            className="rounded-xl border-violet-200 text-slate-700 hover:bg-violet-50 text-xs font-bold h-8 px-3 gap-1.5 dark:border-violet-800 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setHistoryOpen(true)}
            className="rounded-xl border-violet-200 text-slate-700 hover:bg-violet-50 text-xs font-bold h-8 px-3 gap-1.5 dark:border-violet-800 dark:text-slate-200"
          >
            <History className="h-3.5 w-3.5" />
            Histórico
          </Button>
        </div>

        {/* Ações da ferramenta à direita */}
        <div className="flex items-center gap-1.5 ml-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleReloadEmbed}
            className="rounded-xl border-violet-200 text-slate-700 hover:bg-violet-50 text-xs font-bold h-8 px-2.5 gap-1 dark:border-violet-800 dark:text-slate-200"
            title="Recarregar"
          >
            <RotateCw className="h-3.5 w-3.5 text-violet-600" />
            Recarregar
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleToggleFullscreen}
            className="rounded-xl border-violet-200 text-slate-700 hover:bg-violet-50 text-xs font-bold h-8 px-2.5 gap-1 dark:border-violet-800 dark:text-slate-200"
            title="Tela cheia"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
            Tela cheia
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleOpenNewTab}
            className="rounded-xl border-violet-200 text-slate-700 hover:bg-violet-50 text-xs font-bold h-8 px-2.5 gap-1 dark:border-violet-800 dark:text-slate-200"
            title="Abrir em nova aba"
          >
            <ExternalLink className="h-3.5 w-3.5 text-violet-600" />
            Abrir em nova aba
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              if (activeTabId === 'incorporar' && embeds.length > 0) {
                const current = embeds[activeEmbedIndex]
                setEditingEmbed(current)
                setEmbedModalTitle(current.title)
                setEmbedModalUrl(current.source_url)
                setNewEmbedModalOpen(true)
              } else {
                setManageEmbedsOpen(true)
              }
            }}
            className="rounded-xl border-violet-300 text-violet-700 hover:bg-violet-50 text-xs font-bold h-8 px-2.5 gap-1 dark:border-violet-700 dark:text-violet-300"
            title="Editar incorporação"
          >
            <Edit className="h-3.5 w-3.5" />
            Editar
          </Button>
        </div>
      </div>

      {/* 6. CONTEÚDO DA FERRAMENTA / EMBED REAL */}
      <div
        ref={embedContainerRef}
        className="rounded-2xl border border-violet-100 bg-white dark:bg-card dark:border-violet-900/40 p-4 shadow-xs space-y-4"
      >
        {/* Painel condicional de acordo com a aba selecionada */}
        {activeTabId === 'anki' ? (
          <div className="p-6 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 space-y-4">
            <div className="flex items-center gap-3">
              <FileText className="h-6 w-6 text-violet-600" />
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  Anki Flashcards
                </h3>
                <p className="text-xs text-muted-foreground">
                  Gere baralho de estudos (.txt tabulado ou .csv) pronto para importar no Anki
                  Desktop ou AnkiMobile.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                type="button"
                onClick={() => handleExportAnki('txt')}
                disabled={exportingAnki}
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-10 px-4"
              >
                {exportingAnki ? (
                  <LoaderCircle className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Download className="h-4 w-4 mr-2" />
                )}
                Baixar Anki .TXT (Tabulado)
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleExportAnki('csv')}
                disabled={exportingAnki}
                className="rounded-xl border-violet-200 text-xs font-bold h-10 px-4"
              >
                Baixar Anki .CSV
              </Button>
            </div>
          </div>
        ) : activeTabId === 'linkedin' ? (
          <div className="p-6 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 space-y-4">
            <div className="flex items-center gap-3">
              <Linkedin className="h-6 w-6 text-sky-600" />
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  LinkedIn Conquistas
                </h3>
                <p className="text-xs text-muted-foreground">
                  Baixe seu certificado oficial autenticado e publique seus progressos no seu perfil
                  do LinkedIn.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                type="button"
                onClick={handleDownloadCertificate}
                disabled={downloadingCert}
                className="rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs h-10 px-4"
              >
                {downloadingCert ? (
                  <LoaderCircle className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Award className="h-4 w-4 mr-2" />
                )}
                Baixar Certificado Oficial
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  window.open(
                    `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent('https://www.mudarcurso.com.br')}`,
                    '_blank',
                  )
                }}
                className="rounded-xl border-sky-300 text-sky-700 hover:bg-sky-50 text-xs font-bold h-10 px-4"
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Compartilhar no LinkedIn
              </Button>
            </div>
          </div>
        ) : activeTabId === 'agenda' ? (
          <div className="p-6 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 space-y-4">
            <div className="flex items-center gap-3">
              <CalendarIcon className="h-6 w-6 text-amber-600" />
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  Google & Apple Calendar
                </h3>
                <p className="text-xs text-muted-foreground">
                  Exporte eventos, datas de workshops e aulas ao vivo em arquivo universal .ICS.
                </p>
              </div>
            </div>
            <div className="pt-2">
              <Button
                type="button"
                onClick={handleDownloadAgenda}
                disabled={downloadingAgenda}
                className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs h-10 px-4"
              >
                {downloadingAgenda ? (
                  <LoaderCircle className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Download className="h-4 w-4 mr-2" />
                )}
                Baixar Arquivo .ICS
              </Button>
            </div>
          </div>
        ) : activeTabId === 'github' ? (
          <div className="p-6 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 space-y-4">
            <div className="flex items-center gap-3">
              <Github className="h-6 w-6 text-slate-800 dark:text-white" />
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  GitHub Repositório de Estudos
                </h3>
                <p className="text-xs text-muted-foreground">
                  Baixe documentação estruturada em Markdown com histórico de aulas e metas para seu
                  README.
                </p>
              </div>
            </div>
            <div className="pt-2">
              <Button
                type="button"
                onClick={handleExportGithub}
                disabled={exportingGithub}
                className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs h-10 px-4 dark:bg-slate-800 dark:hover:bg-slate-700"
              >
                {exportingGithub ? (
                  <LoaderCircle className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Download className="h-4 w-4 mr-2" />
                )}
                Baixar Markdown (.md)
              </Button>
            </div>
          </div>
        ) : activeTabId === 'drive' ? (
          <div className="p-6 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 space-y-4">
            <div className="flex items-center gap-3">
              <FolderKanban className="h-6 w-6 text-emerald-600" />
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  Backup Google Drive
                </h3>
                <p className="text-xs text-muted-foreground">
                  Baixe cópia de segurança completa em JSON do seu perfil, XP, missões e
                  preferências.
                </p>
              </div>
            </div>
            <div className="pt-2">
              <Button
                type="button"
                onClick={handleExportDrive}
                disabled={exportingDrive}
                className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-10 px-4"
              >
                {exportingDrive ? (
                  <LoaderCircle className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Download className="h-4 w-4 mr-2" />
                )}
                Baixar Backup JSON
              </Button>
            </div>
          </div>
        ) : activeTabId === 'planilhas' ? (
          <div className="p-6 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 space-y-4">
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="h-6 w-6 text-teal-600" />
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  Excel & Google Planilhas
                </h3>
                <p className="text-xs text-muted-foreground">
                  Gere arquivo CSV tabulado com horas estudadas, datas de conclusão e
                  aproveitamento.
                </p>
              </div>
            </div>
            <div className="pt-2">
              <Button
                type="button"
                onClick={handleExportSheets}
                disabled={exportingSheets}
                className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs h-10 px-4"
              >
                {exportingSheets ? (
                  <LoaderCircle className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Download className="h-4 w-4 mr-2" />
                )}
                Baixar Planilha CSV
              </Button>
            </div>
          </div>
        ) : activeTabId === 'slides' ? (
          <div className="p-6 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 space-y-4">
            <div className="flex items-center gap-3">
              <Presentation className="h-6 w-6 text-fuchsia-600" />
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  Slides & Apresentações
                </h3>
                <p className="text-xs text-muted-foreground">
                  Roteiro executivo estruturado em Markdown compatível com Marp, Notion e Google
                  Apresentações.
                </p>
              </div>
            </div>
            <div className="pt-2">
              <Button
                type="button"
                onClick={handleExportSlides}
                disabled={exportingSlides}
                className="rounded-xl bg-fuchsia-600 hover:bg-fuchsia-700 text-white font-bold text-xs h-10 px-4"
              >
                {exportingSlides ? (
                  <LoaderCircle className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Download className="h-4 w-4 mr-2" />
                )}
                Baixar Roteiro (.md)
              </Button>
            </div>
          </div>
        ) : (
          /* Aba Incorporar ou Ferramenta Customizada com Iframe Responsivo */
          <div className="space-y-3">
            {/* Se houver múltiplos embeds na aba 'incorporar', exibe sub-pílulas para alternar */}
            {activeTabId === 'incorporar' && embeds.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider shrink-0">
                  Embeds Salvos:
                </span>
                {embeds.map((emb, idx) => (
                  <button
                    key={emb.id}
                    type="button"
                    onClick={() => setActiveEmbedIndex(idx)}
                    className={cn(
                      'text-xs font-bold px-3 py-1 rounded-lg border transition whitespace-nowrap',
                      idx === activeEmbedIndex
                        ? 'bg-violet-600 text-white border-violet-600 shadow-xs'
                        : 'border-violet-200 text-slate-700 hover:bg-violet-50 dark:border-violet-800 dark:text-slate-300',
                    )}
                  >
                    {emb.title}
                  </button>
                ))}
              </div>
            )}

            <div
              className={cn(
                'relative w-full mx-auto rounded-xl overflow-hidden bg-slate-950 border border-violet-200/60 dark:border-violet-900/50 shadow-md transition-[width,height] duration-300',
              )}
              style={
                effectivePreviewSize
                  ? {
                      width: `min(${effectivePreviewSize.width}px, 100%)`,
                      height: `${effectivePreviewSize.height}px`,
                    }
                  : undefined
              }
            >
              {!effectivePreviewSize && (
                <div className="absolute inset-0 pointer-events-none z-10 flex items-end justify-end p-2">
                  <Badge className="bg-slate-900/70 hover:bg-slate-900/70 text-white rounded-lg px-2 py-0.5 text-[10px] font-bold shadow-none">
                    16:9 responsivo
                  </Badge>
                </div>
              )}
              <iframe
                key={iframeKey}
                src={
                  currentEmbedUrl ||
                  'https://mudar-curso-portal-d1405--preview.goskip.app/Ctlabs?embed=true'
                }
                title={currentActiveTool?.name || 'Recurso incorporado'}
                className="w-full h-full border-0"
                style={
                  effectivePreviewSize
                    ? { width: '100%', height: `${effectivePreviewSize.height}px` }
                    : undefined
                }
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                loading="lazy"
              />
            </div>
          </div>
        )}
      </div>

      {/* MODAL 1: Nova Incorporação / Editar Incorporação */}
      <Dialog open={newEmbedModalOpen} onOpenChange={setNewEmbedModalOpen}>
        <DialogContent className="dialog-fullscreen-mobile max-w-lg rounded-3xl p-6 bg-white dark:bg-card border-violet-100 dark:border-violet-900/40">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-slate-900 dark:text-white">
              {editingEmbed ? 'Editar Incorporação' : 'Nova Incorporação'}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Cole o link ou tag &lt;iframe&gt; do recurso externo (YouTube, Google Drive, Spotify,
              Miro, etc).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveModalEmbed} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Título do recurso
              </label>
              <Input
                value={embedModalTitle}
                onChange={(e) => setEmbedModalTitle(e.target.value)}
                placeholder="Ex.: Planner 360 ou Apresentação da Aula"
                className="rounded-xl text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                URL do Embed ou código &lt;iframe&gt;
              </label>
              <Input
                value={embedModalUrl}
                onChange={(e) => setEmbedModalUrl(e.target.value)}
                placeholder="https://... ou <iframe src=...>"
                className="rounded-xl text-xs font-mono"
              />
            </div>

            {/* Tamanho da incorporação: inputs + presets */}
            <div className="space-y-2.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-violet-50/40 dark:bg-violet-950/20 p-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Tamanho da incorporação
                </label>
                {modalPreviewSize && (
                  <span className="text-[11px] font-bold text-violet-600 dark:text-violet-300">
                    {modalPreviewSize.width} × {modalPreviewSize.height} px
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-muted-foreground">Largura (px)</span>
                  <Input
                    inputMode="numeric"
                    value={embedModalWidth}
                    onChange={(e) => {
                      setEmbedModalWidth(e.target.value)
                      setActiveEmbedSizePreset(null)
                    }}
                    placeholder={String(EMBED_SIZE_PRESETS[0].size.width)}
                    className="rounded-xl text-xs min-h-[44px]"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-muted-foreground">Altura (px)</span>
                  <Input
                    inputMode="numeric"
                    value={embedModalHeight}
                    onChange={(e) => {
                      setEmbedModalHeight(e.target.value)
                      setActiveEmbedSizePreset(null)
                    }}
                    placeholder={String(EMBED_SIZE_PRESETS[0].size.height)}
                    className="rounded-xl text-xs min-h-[44px]"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {EMBED_SIZE_PRESETS.map((preset) => {
                  const Icon =
                    preset.id === 'desktop' ? Monitor : preset.id === 'tablet' ? Tablet : Smartphone
                  const isActive = activeEmbedSizePreset === preset.id
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyEmbedSizePreset(preset)}
                      className={cn(
                        'flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition',
                        isActive
                          ? 'bg-violet-600 text-white border-violet-600 shadow-xs'
                          : 'border-violet-200 bg-white text-slate-700 hover:bg-violet-50 dark:border-violet-800 dark:bg-transparent dark:text-slate-200',
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {preset.label}
                    </button>
                  )
                })}
                <button
                  type="button"
                  onClick={resetEmbedSizeModal}
                  className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-transparent px-3 text-xs font-bold text-muted-foreground hover:text-foreground transition"
                >
                  <X className="h-3.5 w-3.5" />
                  Limpar
                </button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Presets:{' '}
                {EMBED_SIZE_PRESETS.map((p) => `${p.label} ${p.size.width}×${p.size.height}`).join(
                  ' · ',
                )}{' '}
                — valores fora dos limites são ajustados automaticamente.
              </p>

              {/* Preview ao vivo com o tamanho escolhido */}
              {modalPreviewUrl && modalPreviewSize && (
                <div className="overflow-hidden rounded-xl border border-violet-200 dark:border-violet-800 bg-slate-950">
                  <iframe
                    key={`modal-preview-${iframeKey}`}
                    src={modalPreviewUrl}
                    title="Pré-visualização do embed"
                    className="border-0"
                    style={{
                      width: '100%',
                      height: `${modalPreviewSize.height}px`,
                    }}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    loading="lazy"
                  />
                </div>
              )}
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setNewEmbedModalOpen(false)}
                className="rounded-xl text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={savingModalEmbed}
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs"
              >
                {savingModalEmbed ? (
                  <LoaderCircle className="h-4 w-4 animate-spin mr-1" />
                ) : (
                  <Check className="h-4 w-4 mr-1" />
                )}
                {editingEmbed ? 'Salvar Alterações' : 'Adicionar Incorporação'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL 2: Gerenciar Embeds */}
      <Dialog open={manageEmbedsOpen} onOpenChange={setManageEmbedsOpen}>
        <DialogContent className="dialog-fullscreen-mobile max-w-xl rounded-3xl p-6 bg-white dark:bg-card border-violet-100 dark:border-violet-900/40 max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-slate-900 dark:text-white flex items-center justify-between">
              <span>Gerenciar Incorporações ({embeds.length})</span>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setManageEmbedsOpen(false)
                  setEditingEmbed(null)
                  setEmbedModalTitle('')
                  setEmbedModalUrl('')
                  setNewEmbedModalOpen(true)
                }}
                className="rounded-xl bg-violet-600 text-white text-xs font-bold h-7"
              >
                + Nova
              </Button>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Edite ou exclua os links e iframes cadastrados na sua conta.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 pt-3">
            {embeds.length === 0 ? (
              <div className="text-center py-8 text-xs text-muted-foreground">
                Nenhum embed cadastrado ainda. Clique em "+ Nova" para adicionar.
              </div>
            ) : (
              embeds.map((emb, idx) => (
                <div
                  key={emb.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-violet-100 dark:border-violet-900/40 bg-violet-50/30 dark:bg-violet-950/20"
                >
                  <div className="min-w-0 flex-1">
                    <strong className="block text-xs font-bold text-slate-900 dark:text-white truncate">
                      {emb.title}
                    </strong>
                    <span className="block text-[11px] text-muted-foreground truncate font-mono">
                      {emb.source_url}
                    </span>
                    {/* Edição de tamanho inline */}
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <Input
                        inputMode="numeric"
                        value={
                          embedSizeEdits[emb.id]?.width ??
                          (emb.embed_width ? String(emb.embed_width) : '')
                        }
                        onChange={(e) =>
                          setEmbedSizeEdits((prev) => ({
                            ...prev,
                            [emb.id]: {
                              width: e.target.value,
                              height:
                                embedSizeEdits[emb.id]?.height ??
                                (emb.embed_height ? String(emb.embed_height) : ''),
                            },
                          }))
                        }
                        placeholder="Largura (px)"
                        className="w-24 rounded-lg text-[11px] min-h-[44px]"
                      />
                      <span className="text-[11px] font-bold text-muted-foreground">×</span>
                      <Input
                        inputMode="numeric"
                        value={
                          embedSizeEdits[emb.id]?.height ??
                          (emb.embed_height ? String(emb.embed_height) : '')
                        }
                        onChange={(e) =>
                          setEmbedSizeEdits((prev) => ({
                            ...prev,
                            [emb.id]: {
                              width:
                                embedSizeEdits[emb.id]?.width ??
                                (emb.embed_width ? String(emb.embed_width) : ''),
                              height: e.target.value,
                            },
                          }))
                        }
                        placeholder="Altura (px)"
                        className="w-24 rounded-lg text-[11px] min-h-[44px]"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={savingSizeEditId === emb.id}
                        onClick={() => void handleSaveEmbedSize(emb)}
                        className="h-11 px-3 text-[11px] font-bold rounded-lg border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800"
                      >
                        {savingSizeEditId === emb.id ? (
                          <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Save className="h-3.5 w-3.5" />
                        )}
                        Salvar tamanho
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setManageEmbedsOpen(false)
                        setEditingEmbed(emb)
                        setEmbedModalTitle(emb.title)
                        setEmbedModalUrl(emb.source_url)
                        setEmbedModalWidth(emb.embed_width ? String(emb.embed_width) : '')
                        setEmbedModalHeight(emb.embed_height ? String(emb.embed_height) : '')
                        setActiveEmbedSizePreset(
                          EMBED_SIZE_PRESETS.find(
                            (p) =>
                              p.size.width === emb.embed_width &&
                              p.size.height === emb.embed_height,
                          )?.id || null,
                        )
                        setNewEmbedModalOpen(true)
                      }}
                      className="h-8 px-2 text-xs font-bold text-violet-600 hover:bg-violet-100"
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setEmbedToDelete(emb)}
                      className="h-8 px-2 text-xs font-bold text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL 3: Importar JSON */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-lg rounded-3xl p-6 bg-white dark:bg-card border-violet-100 dark:border-violet-900/40">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-slate-900 dark:text-white">
              Importar Configurações
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Cole o conteúdo JSON exportado anteriormente para restaurar a lista de integrações.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 pt-2">
            <textarea
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              rows={8}
              placeholder='{ "tools": [ ... ] }'
              className="w-full rounded-xl border border-violet-200 dark:border-violet-800 p-3 text-xs font-mono bg-transparent resize-y"
            />
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setImportOpen(false)}
                className="rounded-xl text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={handleImportJson}
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs"
              >
                Importar JSON
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL 4: Histórico */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-md rounded-3xl p-6 bg-white dark:bg-card border-violet-100 dark:border-violet-900/40">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <History className="h-4 w-4 text-violet-600" />
              Histórico de Sincronizações
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Registros recentes de modificações na sua configuração de integrações.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 pt-2">
            <div className="p-3 rounded-xl border border-violet-100 dark:border-violet-900/40 bg-violet-50/40 dark:bg-violet-950/20 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <strong className="text-slate-800 dark:text-white">Ordem e Visibilidade</strong>
                <span className="text-[10px] text-muted-foreground">Sincronizado</span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Total de {tools.length} ferramentas configuradas ({visibleTools.length} ativas).
              </p>
            </div>

            <div className="p-3 rounded-xl border border-violet-100 dark:border-violet-900/40 bg-violet-50/40 dark:bg-violet-950/20 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <strong className="text-slate-800 dark:text-white">Incorporações Salvas</strong>
                <span className="text-[10px] text-muted-foreground">{embeds.length} itens</span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Armazenadas na coleção segura <code>user_embeds</code> no PocketBase.
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* CONFIRMAÇÃO DE EXCLUSÃO DE EMBED */}
      <AlertDialog
        open={Boolean(embedToDelete)}
        onOpenChange={(open) => !open && setEmbedToDelete(null)}
      >
        <AlertDialogContent className="rounded-3xl p-6 bg-white dark:bg-card border-rose-200 dark:border-rose-900/40">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-black text-rose-600 flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Excluir Incorporação
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground">
              Tem certeza que deseja excluir "{embedToDelete?.title}"? Esta ação removerá o recurso
              do seu painel.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl text-xs font-bold">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!embedToDelete) return
                try {
                  await deleteUserEmbed(embedToDelete.id)
                  setEmbeds((prev) => prev.filter((i) => i.id !== embedToDelete.id))
                  toast.success('Incorporação excluída!')
                } catch {
                  toast.error('Erro ao excluir.')
                } finally {
                  setEmbedToDelete(null)
                }
              }}
              className="rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700"
            >
              Sim, Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
