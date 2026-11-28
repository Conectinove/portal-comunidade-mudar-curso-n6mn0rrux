// src/components/classroom/LabPracticalConfigModal.tsx
import React, { useState, useEffect, useMemo, useRef } from 'react'
import {
  X,
  Save,
  RotateCcw,
  Download,
  Upload,
  Sparkles,
  Copy,
  Check,
  Send,
  Layers,
  Globe,
  Settings,
  Palette,
  Sliders,
  Award,
  BookOpen,
  Boxes,
  GraduationCap,
  ShieldAlert,
  Search,
  Trash2,
  Plus,
  RefreshCw,
  ExternalLink,
  Keyboard,
  Timer,
  Volume2,
  Workflow,
  Eye,
  Wifi,
  FileCode,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Edit,
  Loader2,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { LabPedagogicoExtras } from '@/components/classroom/LabPedagogicoExtras'
import { LabPortalModulesTab, validateJsonRaw } from '@/components/classroom/LabPortalModulesTab'
import { LabDocumentImportModal } from '@/components/classroom/LabDocumentImportModal'
import {
  getLabConfig,
  saveLabConfig,
  listLabEventLogs,
  clearLabEventLogs,
  testLabWebhook,
  calculateLabRealtimeMetrics,
  listLabRbacRoles,
  saveAllLabRbacRoles,
  listLabPrograms,
  saveAllLabPrograms,
  restoreLabDefaults,
  DEFAULT_LAB_CONFIG_DATA,
  DEFAULT_LAB_LEVELS,
  DEFAULT_RBAC_ROLES,
  ALL_AVAILABLE_PERMISSIONS,
  LabConfigData,
  LabConfigRecord,
  LabEventLogRecord,
  LabProgramItem,
  LabPageItem,
  LabPracticeMaterialRecord,
  LabRbacRoleRecord,
  LabRolePermission,
  listLabPracticeMaterials,
  saveLabPracticeMaterial,
  deleteLabPracticeMaterial,
} from '@/services/labConfig'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'

/** Normaliza qualquer config parcial (banco/importação) sobre os padrões completos. */
function mergeLabConfig(incoming: Partial<LabConfigData> | null | undefined): LabConfigData {
  const inc = incoming || {}
  return {
    ...DEFAULT_LAB_CONFIG_DATA,
    ...inc,
    geral: { ...DEFAULT_LAB_CONFIG_DATA.geral, ...(inc.geral || {}) },
    programas: inc.programas || DEFAULT_LAB_CONFIG_DATA.programas,
    tema: { ...DEFAULT_LAB_CONFIG_DATA.tema, ...(inc.tema || {}) },
    recursos: { ...DEFAULT_LAB_CONFIG_DATA.recursos, ...(inc.recursos || {}) },
    avancado: { ...DEFAULT_LAB_CONFIG_DATA.avancado, ...(inc.avancado || {}) },
    gamificacao: { ...DEFAULT_LAB_CONFIG_DATA.gamificacao, ...(inc.gamificacao || {}) },
    pedagogico: { ...DEFAULT_LAB_CONFIG_DATA.pedagogico, ...(inc.pedagogico || {}) },
    professor: { ...DEFAULT_LAB_CONFIG_DATA.professor, ...(inc.professor || {}) },
    admin_master: { ...DEFAULT_LAB_CONFIG_DATA.admin_master, ...(inc.admin_master || {}) },
    avaliacao: { ...DEFAULT_LAB_CONFIG_DATA.avaliacao, ...(inc.avaliacao || {}) },
    trilha: { ...DEFAULT_LAB_CONFIG_DATA.trilha, ...(inc.trilha || {}) },
    metodologia: { ...DEFAULT_LAB_CONFIG_DATA.metodologia, ...(inc.metodologia || {}) },
    portal: { ...DEFAULT_LAB_CONFIG_DATA.portal, ...(inc.portal || {}) },
    portal_tema: { ...DEFAULT_LAB_CONFIG_DATA.portal_tema, ...(inc.portal_tema || {}) },
    portal_layout: { ...DEFAULT_LAB_CONFIG_DATA.portal_layout, ...(inc.portal_layout || {}) },
    portal_codigo: { ...DEFAULT_LAB_CONFIG_DATA.portal_codigo, ...(inc.portal_codigo || {}) },
    modulos: { ...DEFAULT_LAB_CONFIG_DATA.modulos, ...(inc.modulos || {}) },
    publicacao: { ...DEFAULT_LAB_CONFIG_DATA.publicacao, ...(inc.publicacao || {}) },
  }
}

export type LabConfigTab =
  | 'geral'
  | 'programas'
  | 'tema'
  | 'recursos'
  | 'avancado'
  | 'gamificacao'
  | 'downloads'
  | 'pedagogico'
  | 'professor'
  | 'portal_modulos'
  | 'admin_master'
  | 'publicacao'

interface LabPracticalConfigModalProps {
  open: boolean
  onClose: () => void
  onSaved?: () => void
}

export function LabPracticalConfigModal({ open, onClose, onSaved }: LabPracticalConfigModalProps) {
  const { user } = useAuth()
  const { isAdminMaster } = getUserPermissions(user)

  const [activeTab, setActiveTab] = useState<LabConfigTab>('geral')
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isDirty, setIsDirty] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')

  // Dados do laboratório
  const [recordId, setRecordId] = useState<string>('')
  const [name, setName] = useState('Lab de Digitação CtOnline')
  const [labSlug, setLabSlug] = useState('digitacao')
  const [defaultClass, setDefaultClass] = useState('Turma Alpha — Digitação Profissional')
  const [description, setDescription] = useState(
    'Laboratório prático de digitação com teclado virtual ABNT2, métricas em tempo real e gamificação.',
  )
  const [isPublished, setIsPublished] = useState(false)
  const [config, setConfig] = useState<LabConfigData>(DEFAULT_LAB_CONFIG_DATA)

  // Métricas calculadas em tempo real
  const [metrics, setMetrics] = useState({
    programas_count: 4,
    modulos_count: 16,
    licoes_count: 64,
    recursos_ativos_count: 10,
  })

  // Event Logs do Laboratório
  const [logs, setLogs] = useState<LabEventLogRecord[]>([])
  const [isLoadingLogs, setIsLoadingLogs] = useState(false)
  const [logsSearch, setLogsSearch] = useState('')
  const [logsFilterStatus, setLogsFilterStatus] = useState<string>('all')

  // Estado de teste de Webhook
  const [isTestingWebhook, setIsTestingWebhook] = useState(false)
  const [copiedPayload, setCopiedPayload] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)

  // Criar nova página (na aba Publicação)
  const [newPageTitle, setNewPageTitle] = useState('')
  const [newPageSlug, setNewPageSlug] = useState('')
  const [newPageSeo, setNewPageSeo] = useState('')

  // Materiais para Prática (Textos / Exercícios do Lab)
  const [materials, setMaterials] = useState<LabPracticeMaterialRecord[]>([])
  const [isLoadingMaterials, setIsLoadingMaterials] = useState(false)
  const [editingMaterial, setEditingMaterial] = useState<Partial<LabPracticeMaterialRecord> | null>(
    null,
  )
  const [isSavingMaterial, setIsSavingMaterial] = useState(false)
  const [showDocImportModal, setShowDocImportModal] = useState(false)

  // Input file hidden para importar JSON
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  // Carregar dados ao abrir
  useEffect(() => {
    if (!open) return
    loadInitialData()
    refreshMaterials()
  }, [open])

  const loadInitialData = async () => {
    setIsLoading(true)
    try {
      // 1. Carrega configuração principal
      const rec = await getLabConfig('digitacao')
      let merged = DEFAULT_LAB_CONFIG_DATA
      if (rec) {
        setRecordId(rec.id)
        setName(rec.name || 'Lab de Digitação CtOnline')
        setLabSlug(rec.lab_slug || 'digitacao')
        setDefaultClass(rec.default_class || 'Turma Alpha — Digitação Profissional')
        setDescription(rec.description || '')
        setIsPublished(Boolean(rec.is_published))
        if (rec.config) {
          merged = mergeLabConfig(rec.config)
        }
      }

      // 2. Carrega RBAC real da coleção lab_rbac_roles
      try {
        const rbacDbList = await listLabRbacRoles()
        if (rbacDbList.length > 0) {
          merged.admin_master.rbac_roles = rbacDbList.map((r) => ({
            role: r.role,
            label: r.label,
            permissions: Array.isArray(r.permissions) ? r.permissions : [],
          }))
        } else if (!merged.admin_master.rbac_roles || merged.admin_master.rbac_roles.length === 0) {
          merged.admin_master.rbac_roles = DEFAULT_RBAC_ROLES
        }
      } catch (errRbac) {
        console.warn('Erro ao carregar lab_rbac_roles:', errRbac)
      }

      // 3. Carrega programas reais da coleção lab_programs
      try {
        const programsDbList = await listLabPrograms('digitacao')
        if (programsDbList.length > 0) {
          merged.programas = programsDbList.map((p) => ({
            id: p.id,
            name: p.name,
            total_modules: p.total_modules || 1,
            lessons_count: p.lessons_count || 1,
            active: p.active !== false,
          }))
        }
      } catch (errProg) {
        console.warn('Erro ao carregar lab_programs:', errProg)
      }

      setConfig(merged)
      const m = await calculateLabRealtimeMetrics(merged, 'digitacao')
      setMetrics(m)

      await refreshLogs()
      await refreshMaterials()
      setIsDirty(false)
      setSaveStatus('saved')
    } catch (err) {
      console.error('Falha ao carregar configuração do laboratório:', err)
      toast.error('Erro ao carregar dados do laboratório.')
      setSaveStatus('error')
    } finally {
      setIsLoading(false)
    }
  }

  const refreshLogs = async () => {
    setIsLoadingLogs(true)
    try {
      const list = await listLabEventLogs('digitacao', 50)
      setLogs(list)
    } finally {
      setIsLoadingLogs(false)
    }
  }

  const refreshMaterials = async () => {
    setIsLoadingMaterials(true)
    try {
      const list = await listLabPracticeMaterials(labSlug, false)
      setMaterials(list)
    } catch (err) {
      console.warn('Erro ao carregar materiais do laboratório:', err)
    } finally {
      setIsLoadingMaterials(false)
    }
  }

  const handleSaveMaterial = async () => {
    if (!editingMaterial?.title?.trim()) {
      toast.error('Informe o título do material de prática.')
      return
    }
    if (!editingMaterial?.content?.trim()) {
      toast.error('Informe o texto para a prática de digitação.')
      return
    }

    setIsSavingMaterial(true)
    try {
      await saveLabPracticeMaterial({
        ...editingMaterial,
        lab_slug: labSlug,
        title: editingMaterial.title.trim(),
        content: editingMaterial.content.trim(),
        level: editingMaterial.level || 'iniciante',
        category: editingMaterial.category || 'Material do Curso',
        program_name: editingMaterial.program_name || 'Linha Guia',
        min_wpm: Number(editingMaterial.min_wpm) || 20,
        min_accuracy: Number(editingMaterial.min_accuracy) || 90,
        order: Number(editingMaterial.order) || materials.length + 1,
        active: editingMaterial.active !== false,
      })
      toast.success('Material de prática salvo com sucesso!')
      setEditingMaterial(null)
      await refreshMaterials()
    } catch (err) {
      console.error('Falha ao salvar material de prática:', err)
      toast.error('Erro ao salvar material de prática.')
    } finally {
      setIsSavingMaterial(false)
    }
  }

  const handleDeleteMaterial = async (id: string, title: string) => {
    if (!window.confirm(`Excluir o texto "${title}" do material de prática?`)) return
    try {
      await deleteLabPracticeMaterial(id)
      toast.success('Texto excluído do laboratório.')
      await refreshMaterials()
    } catch (err) {
      toast.error('Erro ao excluir material.')
    }
  }

  const markDirty = () => {
    if (!isDirty) setIsDirty(true)
  }

  // Atualizar métricas quando a config mudar (passando o slug real para consultar banco)
  useEffect(() => {
    calculateLabRealtimeMetrics(config, labSlug).then(setMetrics)
  }, [config, labSlug])

  // Payload de pré-visualização course.generated
  const samplePayloadCourseGenerated = useMemo(() => {
    return {
      event: 'course.generated',
      timestamp: new Date().toISOString(),
      lab_id: labSlug,
      lab_name: name,
      simulation_mode: config.avancado.simulation_mode,
      course: {
        id: 'crs_typing_master',
        slug: 'digitacao-profissional',
        title: name,
        level: 'Iniciante ao Avançado',
        programs_count: config.programas?.length || 4,
        total_modules: metrics.modulos_count,
        total_lessons: metrics.licoes_count,
        keyboard_layout: config.geral.keyboard_layout,
        webhook_target: config.avancado.webhook_url,
      },
      institution: {
        name: config.admin_master.institution_name,
        cnpj: config.admin_master.cnpj,
      },
      triggered_by: 'admin_master@mudarcurso.com.br',
    }
  }, [name, labSlug, config, metrics])

  // Salvar persistente em lab_configs, lab_rbac_roles e lab_programs
  const handleSave = async () => {
    if (!isAdminMaster) {
      toast.error('Acesso restrito. Somente Admin Master pode alterar as configurações do Lab.')
      return
    }

    const jsonRawCheck = validateJsonRaw(config.modulos?.raw_json || '')
    if (!jsonRawCheck.ok) {
      toast.error(
        'Configuração JSON Raw inválida: ' + (jsonRawCheck.error || 'erro desconhecido'),
        {
          description: 'Corrija o JSON na aba Portal & Módulos antes de salvar.',
        },
      )
      setActiveTab('portal_modulos')
      return
    }

    setIsSaving(true)
    setSaveStatus('saving')
    try {
      // 1. Persiste a matriz RBAC editável na coleção lab_rbac_roles
      if (config.admin_master?.rbac_roles && config.admin_master.rbac_roles.length > 0) {
        await saveAllLabRbacRoles(config.admin_master.rbac_roles)
      }

      // 2. Persiste os programas reais na coleção lab_programs
      if (config.programas && config.programas.length > 0) {
        await saveAllLabPrograms(labSlug, config.programas)
      }

      // 3. Persiste a configuração geral/institucional na coleção lab_configs
      const payloadToSave: Partial<LabConfigRecord> = {
        lab_slug: labSlug,
        name,
        default_class: defaultClass,
        description,
        is_published: isPublished,
        levels: DEFAULT_LAB_LEVELS,
        config: {
          ...config,
          publicacao: {
            ...config.publicacao,
            is_published: isPublished,
          },
        },
      }

      const saved = await saveLabConfig(recordId, payloadToSave)
      if (saved?.id) {
        setRecordId(saved.id)
      }

      const m = await calculateLabRealtimeMetrics(payloadToSave.config as LabConfigData, labSlug)
      setMetrics(m)

      setIsDirty(false)
      setSaveStatus('saved')
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('typing-lab:config-updated', {
            detail: { labSlug, config: payloadToSave.config },
          }),
        )
      }
      toast.success('Configurações do Laboratório salvas com sucesso! 🚀', {
        description: 'Plataforma, RBAC e Programas persistidos no PocketBase.',
      })
      onSaved?.()
    } catch (err: any) {
      console.error('Falha ao salvar configuração:', err)
      setSaveStatus('error')
      toast.error('Erro ao salvar as configurações do laboratório: ' + (err?.message || ''))
    } finally {
      setIsSaving(false)
    }
  }

  // Restaurar aos padrões semeados com gravação no banco
  const handleRestoreDefaults = async () => {
    if (!isAdminMaster) {
      toast.error('Acesso restrito. Somente Admin Master pode restaurar as configurações.')
      return
    }

    if (
      !window.confirm(
        'Tem certeza que deseja restaurar todas as configurações do laboratório, matriz RBAC e programas para os valores padrões de fábrica no PocketBase?',
      )
    ) {
      return
    }

    setIsSaving(true)
    setSaveStatus('saving')
    try {
      await restoreLabDefaults(labSlug)
      await loadInitialData()
      setIsDirty(false)
      setSaveStatus('saved')
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('typing-lab:config-updated', { detail: { labSlug } }))
      }
      toast.success('Configurações e coleções restauradas com sucesso para os padrões originais!')
      onSaved?.()
    } catch (err: any) {
      console.error('Erro ao restaurar padrões:', err)
      setSaveStatus('error')
      toast.error('Falha ao restaurar padrões: ' + (err?.message || ''))
    } finally {
      setIsSaving(false)
    }
  }

  // Exportar JSON
  const handleExportJson = () => {
    const exportData = {
      version: '2.0',
      exported_at: new Date().toISOString(),
      lab_slug: labSlug,
      name,
      default_class: defaultClass,
      description,
      is_published: isPublished,
      config,
    }
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(exportData, null, 2))
    const downloadAnchor = document.createElement('a')
    downloadAnchor.setAttribute('href', dataStr)
    downloadAnchor.setAttribute('download', `lab-config-${labSlug}-${Date.now()}.json`)
    document.body.appendChild(downloadAnchor)
    downloadAnchor.click()
    downloadAnchor.remove()
    toast.success('Arquivo JSON exportado com sucesso!')
  }

  // Importar JSON
  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string)
        if (parsed.config) {
          setConfig(mergeLabConfig(parsed.config))
          if (parsed.name) setName(parsed.name)
          if (parsed.default_class) setDefaultClass(parsed.default_class)
          if (parsed.description) setDescription(parsed.description)
          if (typeof parsed.is_published === 'boolean') setIsPublished(parsed.is_published)
          markDirty()
          toast.success('Configurações importadas com sucesso do arquivo JSON!')
        } else {
          toast.error('Formato de arquivo JSON inválido para configuração de Lab.')
        }
      } catch (err) {
        toast.error('Erro ao processar arquivo JSON.')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  // Testar Webhook
  const handleTestWebhook = async () => {
    setIsTestingWebhook(true)
    try {
      const res = await testLabWebhook({
        lab_slug: labSlug,
        event: 'course.generated',
        simulated: config.avancado.simulation_mode,
        webhook_url: config.avancado.webhook_url,
        payload: samplePayloadCourseGenerated,
      })
      toast.success(
        res.simulated
          ? 'Teste simulado gerado e gravado no log! (200 OK)'
          : `Webhook enviado com status ${res.status_code}!`,
        {
          description: `ID da Requisição: ${res.request_id}`,
        },
      )
      await refreshLogs()
    } catch (err: any) {
      toast.error('Falha ao testar webhook: ' + (err.message || 'Erro desconhecido'))
    } finally {
      setIsTestingWebhook(false)
    }
  }

  // Limpar logs
  const handleClearLogs = async () => {
    if (!window.confirm('Deseja limpar todo o histórico de logs auditáveis deste laboratório?')) {
      return
    }
    await clearLabEventLogs(labSlug)
    await refreshLogs()
    toast.success('Histórico de logs limpo com sucesso.')
  }

  // Copiar Payload
  const handleCopyPayload = () => {
    navigator.clipboard.writeText(JSON.stringify(samplePayloadCourseGenerated, null, 2))
    setCopiedPayload(true)
    toast.info('Payload copiado para a área de transferência.')
    setTimeout(() => setCopiedPayload(false), 2000)
  }

  // Copiar Link (aponta para a rota pública real no origin do app)
  const handleCopyLink = () => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://www.mudarcurso.com.br'
    const link = `${origin}/typing-lab`
    navigator.clipboard.writeText(link)
    setCopiedLink(true)
    toast.info('Link do laboratório copiado!', {
      description: link,
    })
    setTimeout(() => setCopiedLink(false), 2000)
  }

  // Adicionar Página
  const handleAddPage = () => {
    if (!newPageTitle.trim()) {
      toast.error('Informe o título da nova página.')
      return
    }
    const cleanSlug = newPageSlug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '')
    const pageItem: LabPageItem = {
      id: 'page_' + Date.now().toString(36),
      title: newPageTitle.trim(),
      slug: cleanSlug,
      seo_description: newPageSeo.trim() || newPageTitle.trim(),
      published: true,
    }
    setConfig((prev) => ({
      ...prev,
      publicacao: {
        ...prev.publicacao,
        pages: [...(prev.publicacao.pages || []), pageItem],
      },
    }))
    setNewPageTitle('')
    setNewPageSlug('')
    setNewPageSeo('')
    markDirty()
    toast.success(`Página "${pageItem.title}" criada com sucesso!`)
  }

  // Deletar Página
  const handleDeletePage = (pageId: string) => {
    setConfig((prev) => ({
      ...prev,
      publicacao: {
        ...prev.publicacao,
        pages: prev.publicacao.pages.filter((p) => p.id !== pageId),
      },
    }))
    markDirty()
  }

  // Filtragem de Logs
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const matchSearch =
        !logsSearch.trim() ||
        log.event?.toLowerCase().includes(logsSearch.toLowerCase()) ||
        log.request_id?.toLowerCase().includes(logsSearch.toLowerCase()) ||
        JSON.stringify(log.payload || {})
          .toLowerCase()
          .includes(logsSearch.toLowerCase())

      if (!matchSearch) return false

      if (logsFilterStatus === 'simulated') return log.simulated
      if (logsFilterStatus === 'real') return !log.simulated
      if (logsFilterStatus === '200') return log.status_code === 200
      if (logsFilterStatus === 'error') return log.status_code !== 200

      return true
    })
  }, [logs, logsSearch, logsFilterStatus])

  // Exportar Logs CSV / JSON
  const handleExportLogs = (format: 'csv' | 'json') => {
    if (format === 'json') {
      const dataStr =
        'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(filteredLogs, null, 2))
      const anchor = document.createElement('a')
      anchor.setAttribute('href', dataStr)
      anchor.setAttribute('download', `lab-logs-${labSlug}-${Date.now()}.json`)
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
    } else {
      const header = 'ID,Evento,Request_ID,Simulado,Status,Data\n'
      const rows = filteredLogs
        .map(
          (l) =>
            `"${l.id}","${l.event}","${l.request_id}","${l.simulated ? 'SIM' : 'NÃO'}","${l.status_code}","${l.created}"`,
        )
        .join('\n')
      const dataStr = 'data:text/csv;charset=utf-8,' + encodeURIComponent(header + rows)
      const anchor = document.createElement('a')
      anchor.setAttribute('href', dataStr)
      anchor.setAttribute('download', `lab-logs-${labSlug}-${Date.now()}.csv`)
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
    }
    toast.success(`Logs exportados em formato ${format.toUpperCase()}!`)
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-2 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl border border-violet-100 dark:border-violet-900/40 w-full max-w-6xl max-h-[94vh] flex flex-col overflow-hidden text-neutral-800 dark:text-neutral-100">
        {/* ====================================================================
            BARRA SUPERIOR: Admin Master / Painel administrativo avançado — acesso restrito
            ==================================================================== */}
        <div className="sticky top-0 z-30 px-5 sm:px-6 pt-5 pb-3 border-b border-neutral-200/80 dark:border-neutral-800/80 flex-shrink-0 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Título, Badges de Papel e Status de Sincronização */}
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 text-white flex items-center justify-center font-bold text-xl shadow-md shadow-violet-500/20 shrink-0 border border-violet-400/20">
                ⚙️
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-neutral-900 dark:text-white">
                    Admin Master — Labs Prático
                  </h2>
                  <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 bg-violet-100/90 dark:bg-violet-950/70 border border-violet-200 dark:border-violet-800/60 px-2 py-0.5 rounded-full">
                    <ShieldCheck className="w-3 h-3 text-violet-600 dark:text-violet-400" />
                    Acesso restrito
                  </span>

                  {/* Badge de Estado em Tempo Real com indicador pulsante */}
                  <div
                    role="status"
                    aria-live="polite"
                    className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border transition-colors ${
                      isSaving
                        ? 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800/50'
                        : saveStatus === 'error'
                          ? 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800/50'
                          : isDirty
                            ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/50'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isSaving
                          ? 'bg-violet-500 animate-ping'
                          : saveStatus === 'error'
                            ? 'bg-red-500'
                            : isDirty
                              ? 'bg-amber-500 animate-pulse'
                              : 'bg-emerald-500'
                      }`}
                    />
                    <span>
                      {isSaving
                        ? 'Salvando alterações...'
                        : saveStatus === 'error'
                          ? 'Falha ao salvar — verifique o erro e tente novamente.'
                          : isDirty
                            ? 'Alterações não salvas'
                            : 'Todas as alterações estão salvas.'}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-2">
                  <span>Configuração e governança do laboratório prático de digitação</span>
                  <span className="hidden sm:inline text-neutral-300 dark:text-neutral-700">•</span>
                  <span className="hidden sm:inline font-mono text-[11px] text-neutral-400">
                    slug: {labSlug}
                  </span>
                </p>
              </div>
            </div>

            {/* Ações da Barra com Hierarquia Visual Clara (Salvar = Primário destacado) */}
            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap justify-end">
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-neutral-100/80 dark:bg-neutral-800/60 border border-neutral-200/60 dark:border-neutral-800/60">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleRestoreDefaults}
                  disabled={isSaving}
                  className="text-xs h-8 px-2.5 text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:bg-white dark:hover:bg-neutral-800 rounded-lg gap-1.5 transition"
                  title="Voltar aos padrões de fábrica no PocketBase"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
                  <span className="hidden md:inline">Restaurar</span>
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleExportJson}
                  disabled={isSaving}
                  className="text-xs h-8 px-2.5 text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:bg-white dark:hover:bg-neutral-800 rounded-lg gap-1.5 transition"
                  title="Exportar configuração em JSON"
                >
                  <Download className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
                  <span>Exportar</span>
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isSaving}
                  className="text-xs h-8 px-2.5 text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:bg-white dark:hover:bg-neutral-800 rounded-lg gap-1.5 transition"
                  title="Importar arquivo JSON de configuração"
                >
                  <Upload className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
                  <span>Importar</span>
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleImportJson}
                  className="hidden"
                />
              </div>

              {/* Botão Primário Destacado com Feedback de Salvamento */}
              <Button
                type="button"
                size="sm"
                onClick={handleSave}
                disabled={isSaving}
                className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white font-bold text-xs h-9 px-4 rounded-xl shadow-md shadow-violet-500/20 gap-2 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 disabled:hover:scale-100"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>Salvando...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 text-white" />
                    <span>Salvar</span>
                  </>
                )}
              </Button>

              <button
                type="button"
                onClick={onClose}
                className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 p-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 transition shrink-0"
                title="Fechar painel"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* ====================================================================
              CARTÕES-RESUMO REAIS (Grid responsivo 2x2 mobile / 4 colunas desktop)
              ==================================================================== */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3 mt-4">
            <div className="group bg-white dark:bg-neutral-800/80 p-3.5 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 hover:border-violet-300 dark:hover:border-violet-700/60 shadow-xs hover:shadow-md transition-all duration-200 flex items-center justify-between">
              <div className="space-y-0.5">
                <p className="text-[10px] sm:text-[11px] font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                  Programas
                </p>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl sm:text-2xl font-black text-violet-700 dark:text-violet-400 tracking-tight">
                    {metrics.programas_count}
                  </span>
                  <span className="text-[10px] text-neutral-400 font-medium">trilhas</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-violet-50 dark:bg-violet-950/50 text-violet-600 dark:text-violet-400 flex items-center justify-center text-lg shrink-0 group-hover:scale-110 transition-transform">
                📚
              </div>
            </div>

            <div className="group bg-white dark:bg-neutral-800/80 p-3.5 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 hover:border-violet-300 dark:hover:border-violet-700/60 shadow-xs hover:shadow-md transition-all duration-200 flex items-center justify-between">
              <div className="space-y-0.5">
                <p className="text-[10px] sm:text-[11px] font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                  Módulos
                </p>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl sm:text-2xl font-black text-neutral-900 dark:text-white tracking-tight">
                    {metrics.modulos_count}
                  </span>
                  <span className="text-[10px] text-neutral-400 font-medium">etapas</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 flex items-center justify-center text-lg shrink-0 group-hover:scale-110 transition-transform">
                🗂️
              </div>
            </div>

            <div className="group bg-white dark:bg-neutral-800/80 p-3.5 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 hover:border-violet-300 dark:hover:border-violet-700/60 shadow-xs hover:shadow-md transition-all duration-200 flex items-center justify-between">
              <div className="space-y-0.5">
                <p className="text-[10px] sm:text-[11px] font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                  Lições Totais
                </p>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl sm:text-2xl font-black text-neutral-900 dark:text-white tracking-tight">
                    {metrics.licoes_count}
                  </span>
                  <span className="text-[10px] text-neutral-400 font-medium">exercícios</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 flex items-center justify-center text-lg shrink-0 group-hover:scale-110 transition-transform">
                ⌨️
              </div>
            </div>

            <div className="group bg-white dark:bg-neutral-800/80 p-3.5 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 hover:border-emerald-300 dark:hover:border-emerald-700/60 shadow-xs hover:shadow-md transition-all duration-200 flex items-center justify-between">
              <div className="space-y-0.5">
                <p className="text-[10px] sm:text-[11px] font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                  Recursos Ativos
                </p>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
                    {metrics.recursos_ativos_count}
                  </span>
                  <span className="text-[10px] text-emerald-600/70 dark:text-emerald-400/70 font-medium">
                    ativos
                  </span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-lg shrink-0 group-hover:scale-110 transition-transform">
                ⚡
              </div>
            </div>
          </div>

          {/* ====================================================================
              BARRA DE ABAS (Pills com rolagem horizontal suave e indicador de aba ativa)
              ==================================================================== */}
          <div className="mt-4 -mb-1 relative">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none text-xs font-semibold scroll-smooth">
              {[
                { id: 'geral', label: 'Geral', icon: Sliders },
                { id: 'programas', label: 'Programas', icon: Layers },
                { id: 'tema', label: 'Tema', icon: Palette },
                { id: 'recursos', label: 'Recursos', icon: Settings },
                { id: 'avancado', label: 'Avançado', icon: FileCode },
                { id: 'gamificacao', label: 'Gamificação', icon: Award },
                { id: 'downloads', label: 'Downloads', icon: Download },
                { id: 'pedagogico', label: 'Pedagógico', icon: BookOpen },
                { id: 'professor', label: 'Professor', icon: GraduationCap },
                { id: 'portal_modulos', label: 'Portal & Módulos', icon: Boxes },
                { id: 'admin_master', label: 'Admin Master', icon: ShieldAlert },
                { id: 'publicacao', label: 'Publicação', icon: Globe },
              ].map((tab) => {
                const Icon = tab.icon
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as LabConfigTab)}
                    className={`group inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all duration-200 whitespace-nowrap text-xs font-semibold shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-violet-600 text-white shadow-md shadow-violet-500/25 font-bold ring-1 ring-violet-500/40'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white bg-neutral-100/60 dark:bg-neutral-800/50 hover:bg-neutral-200/60 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 transition-transform group-hover:scale-110 ${
                        isActive ? 'text-white' : 'text-neutral-500 dark:text-neutral-400'
                      }`}
                    />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* ====================================================================
            CORPO / CONTEÚDO DAS ABAS
            ==================================================================== */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* 1. ABA GERAL */}
          {activeTab === 'geral' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 bg-white dark:bg-neutral-900/60 shadow-sm space-y-4">
                <h3 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                  <span>⚙️</span> Identificação e Dados Principais do Laboratório
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Nome do Laboratório</Label>
                    <Input
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value)
                        markDirty()
                      }}
                      placeholder="Ex: Lab de Digitação CtOnline"
                      className="text-xs h-10"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Identificador Único (Slug)</Label>
                    <Input
                      value={labSlug}
                      onChange={(e) => {
                        setLabSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
                        markDirty()
                      }}
                      placeholder="Ex: digitacao"
                      className="text-xs h-10 font-mono"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs font-bold">Turma Padrão Associada</Label>
                    <Input
                      value={defaultClass}
                      onChange={(e) => {
                        setDefaultClass(e.target.value)
                        markDirty()
                      }}
                      placeholder="Ex: Turma Alpha — Digitação Profissional"
                      className="text-xs h-10"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs font-bold">Descrição Geral do Lab</Label>
                    <Textarea
                      value={description}
                      onChange={(e) => {
                        setDescription(e.target.value)
                        markDirty()
                      }}
                      rows={3}
                      placeholder="Descreva a finalidade prática do laboratório..."
                      className="text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Preferências de Sessão e Digitação */}
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 bg-white dark:bg-neutral-900/60 shadow-sm space-y-4">
                <h3 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                  <span>⌨️</span> Preferências de Digitação e Feedback em Tempo Real
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Layout do Teclado</Label>
                    <Select
                      value={config.geral.keyboard_layout}
                      onValueChange={(val: any) => {
                        setConfig((prev) => ({
                          ...prev,
                          geral: { ...prev.geral, keyboard_layout: val },
                        }))
                        markDirty()
                      }}
                    >
                      <SelectTrigger className="text-xs h-10">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ABNT2">ABNT2 (Brasil com tecla Ç)</SelectItem>
                        <SelectItem value="US">US Internacional</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Tempo Padrão da Sessão (segundos)</Label>
                    <Input
                      type="number"
                      value={config.geral.timer_seconds}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          geral: { ...prev.geral, timer_seconds: Number(e.target.value) },
                        }))
                        markDirty()
                      }}
                      className="text-xs h-10"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Volume dos Sons (%)</Label>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={config.geral.sound_volume}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          geral: { ...prev.geral, sound_volume: Number(e.target.value) },
                        }))
                        markDirty()
                      }}
                      className="text-xs h-10"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-neutral-100 dark:border-neutral-800">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-800">
                    <div className="space-y-0.5">
                      <Label className="text-xs font-bold cursor-pointer">
                        Teclado Virtual Interativo
                      </Label>
                      <p className="text-[11px] text-neutral-500">
                        Exibir teclado na tela com guia das mãos
                      </p>
                    </div>
                    <Switch
                      checked={config.geral.virtual_keyboard_visible}
                      onCheckedChange={(val) => {
                        setConfig((prev) => ({
                          ...prev,
                          geral: { ...prev.geral, virtual_keyboard_visible: val },
                        }))
                        markDirty()
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-800">
                    <div className="space-y-0.5">
                      <Label className="text-xs font-bold cursor-pointer">
                        Destacar Próxima Tecla
                      </Label>
                      <p className="text-[11px] text-neutral-500">
                        Realce visual na tecla esperada
                      </p>
                    </div>
                    <Switch
                      checked={config.geral.highlight_key}
                      onCheckedChange={(val) => {
                        setConfig((prev) => ({
                          ...prev,
                          geral: { ...prev.geral, highlight_key: val },
                        }))
                        markDirty()
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-800">
                    <div className="space-y-0.5">
                      <Label className="text-xs font-bold cursor-pointer">
                        Métricas WPM em Tempo Real
                      </Label>
                      <p className="text-[11px] text-neutral-500">
                        Calcular palavras por minuto ao digitar
                      </p>
                    </div>
                    <Switch
                      checked={config.geral.live_wpm}
                      onCheckedChange={(val) => {
                        setConfig((prev) => ({
                          ...prev,
                          geral: { ...prev.geral, live_wpm: val },
                        }))
                        markDirty()
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-800">
                    <div className="space-y-0.5">
                      <Label className="text-xs font-bold cursor-pointer">
                        Penalidade de Backspace
                      </Label>
                      <p className="text-[11px] text-neutral-500">
                        Corrigir erros afeta índice de precisão
                      </p>
                    </div>
                    <Switch
                      checked={config.geral.backspace_penalty}
                      onCheckedChange={(val) => {
                        setConfig((prev) => ({
                          ...prev,
                          geral: { ...prev.geral, backspace_penalty: val },
                        }))
                        markDirty()
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. ABA PROGRAMAS */}
          {activeTab === 'programas' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 bg-white dark:bg-neutral-900/60 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                      Programas de Treinamento Estruturados
                    </h3>
                    <p className="text-xs text-neutral-500">
                      Defina os módulos e lições de cada etapa da jornada de digitação.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      const newProg: LabProgramItem = {
                        id: 'prog_' + Date.now().toString(36),
                        name: 'Novo Programa de Digitação',
                        total_modules: 3,
                        lessons_count: 12,
                        active: true,
                      }
                      setConfig((prev) => ({
                        ...prev,
                        programas: [...(prev.programas || []), newProg],
                      }))
                      markDirty()
                    }}
                    className="bg-violet-600 hover:bg-violet-700 text-white text-xs rounded-xl"
                  >
                    <Plus className="w-4 h-4 mr-1" /> Adicionar Programa
                  </Button>
                </div>

                <div className="space-y-3">
                  {config.programas?.map((prog, idx) => (
                    <div
                      key={prog.id}
                      className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <span className="w-8 h-8 rounded-xl bg-violet-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="flex-1 space-y-1">
                          <Input
                            value={prog.name}
                            onChange={(e) => {
                              const updated = [...config.programas]
                              updated[idx].name = e.target.value
                              setConfig((prev) => ({ ...prev, programas: updated }))
                              markDirty()
                            }}
                            className="font-bold text-xs h-8 bg-white dark:bg-neutral-900"
                          />
                          <div className="flex items-center gap-3 text-xs text-neutral-500">
                            <span className="flex items-center gap-1">
                              Módulos:
                              <input
                                type="number"
                                min={1}
                                value={prog.total_modules}
                                onChange={(e) => {
                                  const updated = [...config.programas]
                                  updated[idx].total_modules = Number(e.target.value)
                                  setConfig((prev) => ({ ...prev, programas: updated }))
                                  markDirty()
                                }}
                                className="w-14 text-center border rounded bg-white dark:bg-neutral-900 px-1 py-0.5 text-xs font-bold"
                              />
                            </span>
                            <span>·</span>
                            <span className="flex items-center gap-1">
                              Lições:
                              <input
                                type="number"
                                min={1}
                                value={prog.lessons_count}
                                onChange={(e) => {
                                  const updated = [...config.programas]
                                  updated[idx].lessons_count = Number(e.target.value)
                                  setConfig((prev) => ({ ...prev, programas: updated }))
                                  markDirty()
                                }}
                                className="w-14 text-center border rounded bg-white dark:bg-neutral-900 px-1 py-0.5 text-xs font-bold"
                              />
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2">
                          <Label className="text-xs">Ativo</Label>
                          <Switch
                            checked={prog.active}
                            onCheckedChange={(val) => {
                              const updated = [...config.programas]
                              updated[idx].active = val
                              setConfig((prev) => ({ ...prev, programas: updated }))
                              markDirty()
                            }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = config.programas.filter((_, i) => i !== idx)
                            setConfig((prev) => ({ ...prev, programas: updated }))
                            markDirty()
                          }}
                          className="text-neutral-400 hover:text-red-600 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 3. ABA TEMA */}
          {activeTab === 'tema' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 bg-white dark:bg-neutral-900/60 shadow-sm space-y-4">
                <h3 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                  <span>🎨</span> Identidade Visual e Cores do Portal (#8b5cf6)
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Cor Primária (Portal Roxo)</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.tema.primary_color || '#8b5cf6'}
                        onChange={(e) => {
                          setConfig((prev) => ({
                            ...prev,
                            tema: { ...prev.tema, primary_color: e.target.value },
                          }))
                          markDirty()
                        }}
                        className="w-10 h-10 rounded-lg cursor-pointer border-0 p-0"
                      />
                      <Input
                        value={config.tema.primary_color}
                        onChange={(e) => {
                          setConfig((prev) => ({
                            ...prev,
                            tema: { ...prev.tema, primary_color: e.target.value },
                          }))
                          markDirty()
                        }}
                        className="text-xs font-mono h-10"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Cor Secundária</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.tema.secondary_color || '#a855f7'}
                        onChange={(e) => {
                          setConfig((prev) => ({
                            ...prev,
                            tema: { ...prev.tema, secondary_color: e.target.value },
                          }))
                          markDirty()
                        }}
                        className="w-10 h-10 rounded-lg cursor-pointer border-0 p-0"
                      />
                      <Input
                        value={config.tema.secondary_color}
                        onChange={(e) => {
                          setConfig((prev) => ({
                            ...prev,
                            tema: { ...prev.tema, secondary_color: e.target.value },
                          }))
                          markDirty()
                        }}
                        className="text-xs font-mono h-10"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Cor de Destaque (Accent)</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.tema.accent_color || '#ec4899'}
                        onChange={(e) => {
                          setConfig((prev) => ({
                            ...prev,
                            tema: { ...prev.tema, accent_color: e.target.value },
                          }))
                          markDirty()
                        }}
                        className="w-10 h-10 rounded-lg cursor-pointer border-0 p-0"
                      />
                      <Input
                        value={config.tema.accent_color}
                        onChange={(e) => {
                          setConfig((prev) => ({
                            ...prev,
                            tema: { ...prev.tema, accent_color: e.target.value },
                          }))
                          markDirty()
                        }}
                        className="text-xs font-mono h-10"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-neutral-100 dark:border-neutral-800">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Tipografia Principal</Label>
                    <Input
                      value={config.tema.font_family}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          tema: { ...prev.tema, font_family: e.target.value },
                        }))
                        markDirty()
                      }}
                      className="text-xs h-10"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Arredondamento dos Cards</Label>
                    <Input
                      value={config.tema.card_border_radius}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          tema: { ...prev.tema, card_border_radius: e.target.value },
                        }))
                        markDirty()
                      }}
                      className="text-xs h-10"
                    />
                  </div>
                </div>

                {/* Demonstração visual do tema */}
                <div
                  className="p-5 rounded-2xl border flex items-center justify-between text-white"
                  style={{
                    backgroundColor: config.tema.primary_color || '#8b5cf6',
                    borderRadius: config.tema.card_border_radius || '16px',
                  }}
                >
                  <div>
                    <h4 className="font-bold text-sm">Pré-visualização do Tema</h4>
                    <p className="text-xs opacity-90">
                      Roxo institucional do portal Comunidade MudarCurso com suporte claro e escuro.
                    </p>
                  </div>
                  <span
                    className="px-3 py-1 rounded-full text-xs font-black"
                    style={{ backgroundColor: config.tema.accent_color || '#ec4899' }}
                  >
                    Destaque WPM
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 4. ABA RECURSOS */}
          {activeTab === 'recursos' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 bg-white dark:bg-neutral-900/60 shadow-sm space-y-6">
                <div>
                  <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                    Recursos Técnicos do Laboratório Interativo
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Ative ou desative os módulos do laboratório conforme o perfil de aprendizagem.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Cronômetro e Tempo */}
                  <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Timer className="w-4 h-4 text-violet-600" />
                        <h4 className="text-xs font-bold">Cronômetro e Tempo</h4>
                      </div>
                      <Switch
                        checked={config.recursos.cronometro.enabled}
                        onCheckedChange={(val) => {
                          setConfig((prev) => ({
                            ...prev,
                            recursos: {
                              ...prev.recursos,
                              cronometro: { ...prev.recursos.cronometro, enabled: val },
                            },
                          }))
                          markDirty()
                        }}
                      />
                    </div>
                    <p className="text-[11px] text-neutral-500">
                      Contagem regressiva sonora e interrupção automática ao término da frase.
                    </p>
                  </div>

                  {/* Teclado Virtual / ABNT2 */}
                  <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Keyboard className="w-4 h-4 text-violet-600" />
                        <h4 className="text-xs font-bold">Teclado Virtual / ABNT2</h4>
                      </div>
                      <Switch
                        checked={config.recursos.teclado_virtual.enabled}
                        onCheckedChange={(val) => {
                          setConfig((prev) => ({
                            ...prev,
                            recursos: {
                              ...prev.recursos,
                              teclado_virtual: { ...prev.recursos.teclado_virtual, enabled: val },
                            },
                          }))
                          markDirty()
                        }}
                      />
                    </div>
                    <p className="text-[11px] text-neutral-500">
                      Exibição dos dedos corretos para cada tecla na norma ABNT2 com a letra Ç.
                    </p>
                  </div>

                  {/* Sons e Áudio */}
                  <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Volume2 className="w-4 h-4 text-violet-600" />
                        <h4 className="text-xs font-bold">Sons e Áudio</h4>
                      </div>
                      <Switch
                        checked={config.recursos.sons_audio.enabled}
                        onCheckedChange={(val) => {
                          setConfig((prev) => ({
                            ...prev,
                            recursos: {
                              ...prev.recursos,
                              sons_audio: { ...prev.recursos.sons_audio, enabled: val },
                            },
                          }))
                          markDirty()
                        }}
                      />
                    </div>
                    <p className="text-[11px] text-neutral-500">
                      Efeito de clique mecânico em cada tecla e alerta sonoro de erro.
                    </p>
                  </div>

                  {/* Sessão e Fluxo de Estudo */}
                  <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Workflow className="w-4 h-4 text-violet-600" />
                        <h4 className="text-xs font-bold">Sessão e Fluxo de Estudo</h4>
                      </div>
                      <Switch
                        checked={config.recursos.sessao_fluxo.auto_advance}
                        onCheckedChange={(val) => {
                          setConfig((prev) => ({
                            ...prev,
                            recursos: {
                              ...prev.recursos,
                              sessao_fluxo: { ...prev.recursos.sessao_fluxo, auto_advance: val },
                            },
                          }))
                          markDirty()
                        }}
                      />
                    </div>
                    <p className="text-[11px] text-neutral-500">
                      Avanço automático de lição ao atingir o percentual mínimo de 90% de precisão.
                    </p>
                  </div>

                  {/* Acessibilidade */}
                  <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Eye className="w-4 h-4 text-violet-600" />
                        <h4 className="text-xs font-bold">Acessibilidade</h4>
                      </div>
                      <Switch
                        checked={config.recursos.acessibilidade.high_contrast}
                        onCheckedChange={(val) => {
                          setConfig((prev) => ({
                            ...prev,
                            recursos: {
                              ...prev.recursos,
                              acessibilidade: {
                                ...prev.recursos.acessibilidade,
                                high_contrast: val,
                              },
                            },
                          }))
                          markDirty()
                        }}
                      />
                    </div>
                    <p className="text-[11px] text-neutral-500">
                      Modo de alto contraste, foco ampliado e suporte para leitores de tela.
                    </p>
                  </div>

                  {/* Conectividade */}
                  <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Wifi className="w-4 h-4 text-violet-600" />
                        <h4 className="text-xs font-bold">Conectividade & Modo Offline</h4>
                      </div>
                      <Switch
                        checked={config.recursos.conectividade.offline_mode}
                        onCheckedChange={(val) => {
                          setConfig((prev) => ({
                            ...prev,
                            recursos: {
                              ...prev.recursos,
                              conectividade: {
                                ...prev.recursos.conectividade,
                                offline_mode: val,
                              },
                            },
                          }))
                          markDirty()
                        }}
                      />
                    </div>
                    <p className="text-[11px] text-neutral-500">
                      Cache local de lições e ressincronização automática com o servidor.
                    </p>
                  </div>
                </div>
              </div>

              {/* SEÇÃO: Material para Prática (Textos e Exercícios de Digitação) */}
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 bg-white dark:bg-neutral-900/60 shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-violet-600" />
                      <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                        Material para Prática de Digitação
                      </h3>
                      <Badge className="bg-violet-100 text-violet-800 border-violet-200 text-xs">
                        {materials.length} cadastrados
                      </Badge>
                    </div>
                    <p className="text-xs text-neutral-500 mt-1">
                      Textos e exercícios cadastrados aqui aparecem no seletor de prática na tela
                      pública do laboratório (/typing-lab).
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowDocImportModal(true)}
                      className="border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 gap-2 rounded-xl h-9 text-xs font-bold shadow-2xs"
                    >
                      <Upload className="w-4 h-4 text-violet-600" />
                      Importar Conteúdo (PDF, Word, Excel...)
                    </Button>

                    <Button
                      type="button"
                      onClick={() => {
                        setEditingMaterial({
                          title: '',
                          category: 'Material do Curso',
                          program_name: config.programas[0]?.name || 'Linha Guia',
                          level: 'iniciante',
                          content: '',
                          min_wpm: 25,
                          min_accuracy: 90,
                          active: true,
                          order: materials.length + 1,
                        })
                      }}
                      className="bg-violet-600 hover:bg-violet-700 text-white gap-2 rounded-xl h-9 text-xs font-bold"
                    >
                      <Plus className="w-4 h-4" />
                      Novo Material de Prática
                    </Button>
                  </div>
                </div>

                {/* Formulário Inline / Modal de Criação e Edição de Material */}
                {editingMaterial && (
                  <div className="p-4 rounded-xl border-2 border-violet-300 dark:border-violet-700 bg-violet-50/50 dark:bg-violet-950/20 space-y-4 animate-in fade-in duration-150">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-violet-950 dark:text-violet-200 uppercase tracking-wider flex items-center gap-2">
                        <Edit className="w-4 h-4" />
                        {editingMaterial.id
                          ? 'Editar Material de Prática'
                          : 'Cadastrar Novo Material para Prática'}
                      </h4>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingMaterial(null)}
                        className="h-7 w-7 p-0"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="sm:col-span-2 space-y-1">
                        <Label className="text-xs font-semibold">Título do Exercício *</Label>
                        <Input
                          placeholder="Ex: Manifesto — Por que existimos"
                          value={editingMaterial.title || ''}
                          onChange={(e) =>
                            setEditingMaterial((m) => ({ ...m, title: e.target.value }))
                          }
                          className="h-9 text-xs bg-white dark:bg-neutral-900"
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Nível de Dificuldade</Label>
                        <select
                          value={editingMaterial.level || 'iniciante'}
                          onChange={(e) =>
                            setEditingMaterial((m) => ({ ...m, level: e.target.value }))
                          }
                          className="w-full h-9 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs px-2.5 font-medium"
                        >
                          <option value="iniciante">Iniciante (Teclas-base / Linha Guia)</option>
                          <option value="intermediario">Intermediário (Fluência)</option>
                          <option value="avancado">Avançado (Técnico / Símbolos)</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Programa Associado</Label>
                        <select
                          value={editingMaterial.program_name || 'Linha Guia'}
                          onChange={(e) =>
                            setEditingMaterial((m) => ({ ...m, program_name: e.target.value }))
                          }
                          className="w-full h-9 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs px-2.5 font-medium"
                        >
                          {config.programas.map((p) => (
                            <option key={p.id} value={p.name}>
                              {p.name}
                            </option>
                          ))}
                          <option value="Linha Guia">Linha Guia (ASDF / JKLÇ)</option>
                          <option value="Superior e Inferior">Linha Superior & Inferior</option>
                          <option value="Números e Símbolos">Números e Símbolos ABNT2</option>
                          <option value="Aceleração & Resistência">Aceleração & Resistência</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Categoria no Seletor</Label>
                        <Input
                          placeholder="Material do Curso"
                          value={editingMaterial.category || 'Material do Curso'}
                          onChange={(e) =>
                            setEditingMaterial((m) => ({ ...m, category: e.target.value }))
                          }
                          className="h-9 text-xs bg-white dark:bg-neutral-900"
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Meta de WPM (Mínimo)</Label>
                        <Input
                          type="number"
                          min={10}
                          max={200}
                          value={editingMaterial.min_wpm ?? 25}
                          onChange={(e) =>
                            setEditingMaterial((m) => ({ ...m, min_wpm: Number(e.target.value) }))
                          }
                          className="h-9 text-xs bg-white dark:bg-neutral-900"
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Meta de Precisão (%)</Label>
                        <Input
                          type="number"
                          min={50}
                          max={100}
                          value={editingMaterial.min_accuracy ?? 90}
                          onChange={(e) =>
                            setEditingMaterial((m) => ({
                              ...m,
                              min_accuracy: Number(e.target.value),
                            }))
                          }
                          className="h-9 text-xs bg-white dark:bg-neutral-900"
                        />
                      </div>

                      <div className="flex items-center gap-2 pt-6">
                        <Switch
                          checked={editingMaterial.active !== false}
                          onCheckedChange={(val) =>
                            setEditingMaterial((m) => ({ ...m, active: val }))
                          }
                        />
                        <Label className="text-xs font-semibold">Ativo para os alunos</Label>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold">Texto para Digitação *</Label>
                        <span className="text-[11px] text-neutral-500 font-mono">
                          {editingMaterial.content?.length || 0} caracteres
                        </span>
                      </div>
                      <textarea
                        rows={4}
                        placeholder="Digite ou cole aqui o texto que o aluno irá digitar no laboratório..."
                        value={editingMaterial.content || ''}
                        onChange={(e) =>
                          setEditingMaterial((m) => ({ ...m, content: e.target.value }))
                        }
                        className="w-full rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-3 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-violet-500 font-sans"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingMaterial(null)}
                        className="rounded-xl h-8 text-xs"
                      >
                        Cancelar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={isSavingMaterial}
                        onClick={handleSaveMaterial}
                        className="bg-violet-600 hover:bg-violet-700 text-white rounded-xl h-8 text-xs font-bold gap-1.5"
                      >
                        {isSavingMaterial ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Save className="w-3.5 h-3.5" />
                        )}
                        Salvar Material
                      </Button>
                    </div>
                  </div>
                )}

                {/* Lista de Materiais Cadastrados */}
                {isLoadingMaterials ? (
                  <div className="py-8 text-center text-xs text-neutral-500 flex items-center justify-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin text-violet-600" />
                    Carregando materiais de prática...
                  </div>
                ) : materials.length === 0 ? (
                  <div className="py-8 border border-dashed rounded-xl text-center text-xs text-neutral-500 space-y-2">
                    <p className="font-semibold text-neutral-700 dark:text-neutral-300">
                      Nenhum texto de prática cadastrado ainda.
                    </p>
                    <p className="text-[11px] text-neutral-400">
                      Cadastre o primeiro texto para alimentar os exercícios do Laboratório de
                      Digitação.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {materials.map((mat, idx) => (
                      <div
                        key={mat.id || idx}
                        className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-800/40 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:border-violet-300 transition"
                      >
                        <div className="space-y-1 flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-xs text-neutral-900 dark:text-white">
                              {mat.title}
                            </span>
                            <Badge
                              className={`text-[10px] uppercase font-bold ${
                                mat.level === 'iniciante'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : mat.level === 'intermediario'
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-purple-100 text-purple-800'
                              }`}
                            >
                              {mat.level}
                            </Badge>
                            {mat.program_name && (
                              <span className="text-[11px] text-neutral-500">
                                · {mat.program_name}
                              </span>
                            )}
                            {mat.category && (
                              <span className="text-[10px] bg-neutral-200 dark:bg-neutral-700 px-2 py-0.5 rounded text-neutral-700 dark:text-neutral-300">
                                {mat.category}
                              </span>
                            )}
                            {!mat.active && (
                              <Badge
                                variant="outline"
                                className="text-[10px] text-amber-600 border-amber-300"
                              >
                                Inativo
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-1 italic">
                            "{mat.content}"
                          </p>
                          <div className="flex items-center gap-3 text-[11px] text-neutral-400">
                            <span>
                              Meta WPM: <strong>{mat.min_wpm || 20}</strong>
                            </span>
                            <span>·</span>
                            <span>
                              Precisão: <strong>{mat.min_accuracy || 90}%</strong>
                            </span>
                            <span>·</span>
                            <span>Tamanho: {mat.content?.length || 0} caracteres</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingMaterial(mat)}
                            className="h-8 px-2.5 text-xs rounded-lg gap-1"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            Editar
                          </Button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMaterial(mat.id, mat.title)}
                            className="text-neutral-400 hover:text-red-600 p-1.5 rounded transition"
                            title="Excluir texto"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5. ABA AVANÇADO (Webhook, LMS, WhatsApp, GA4, Payload & Logs) */}
          {activeTab === 'avancado' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              {/* Card Webhook & Integrações */}
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 bg-white dark:bg-neutral-900/60 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                    <span>🔌</span> Webhook, LMS, WhatsApp & GA4
                  </h3>
                  <Badge className="bg-purple-100 text-purple-700 border-purple-200">
                    Modo Simulação Disponível
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs font-bold">URL do Webhook do Laboratório</Label>
                    <Input
                      value={config.avancado.webhook_url}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          avancado: { ...prev.avancado, webhook_url: e.target.value },
                        }))
                        markDirty()
                      }}
                      placeholder="https://api.exemplo.com/hooks/lab"
                      className="text-xs h-10 font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Chave Secreta (Secret)</Label>
                    <Input
                      type="password"
                      value={config.avancado.webhook_secret}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          avancado: { ...prev.avancado, webhook_secret: e.target.value },
                        }))
                        markDirty()
                      }}
                      className="text-xs h-10 font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">ID de Medição GA4</Label>
                    <Input
                      value={config.avancado.ga4_measurement_id}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          avancado: { ...prev.avancado, ga4_measurement_id: e.target.value },
                        }))
                        markDirty()
                      }}
                      placeholder="G-XXXXXXXXXX"
                      className="text-xs h-10 font-mono"
                    />
                  </div>
                </div>

                {/* Toggles das Integrações */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-neutral-100 dark:border-neutral-800">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-violet-50/60 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-900/40">
                    <div className="space-y-0.5">
                      <Label className="text-xs font-bold cursor-pointer">Modo Simulação</Label>
                      <p className="text-[10px] text-violet-700 dark:text-violet-300">
                        Grava log sem tráfego externo
                      </p>
                    </div>
                    <Switch
                      checked={config.avancado.simulation_mode}
                      onCheckedChange={(val) => {
                        setConfig((prev) => ({
                          ...prev,
                          avancado: { ...prev.avancado, simulation_mode: val },
                        }))
                        markDirty()
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-800">
                    <div className="space-y-0.5">
                      <Label className="text-xs font-bold cursor-pointer">Sincronização LMS</Label>
                      <p className="text-[10px] text-neutral-500">Enviar notas e conclusão</p>
                    </div>
                    <Switch
                      checked={config.avancado.lms_integration}
                      onCheckedChange={(val) => {
                        setConfig((prev) => ({
                          ...prev,
                          avancado: { ...prev.avancado, lms_integration: val },
                        }))
                        markDirty()
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-800">
                    <div className="space-y-0.5">
                      <Label className="text-xs font-bold cursor-pointer">WhatsApp (Suri AI)</Label>
                      <p className="text-[10px] text-neutral-500">Avisos e parabéns no WhatsApp</p>
                    </div>
                    <Switch
                      checked={config.avancado.whatsapp_alerts}
                      onCheckedChange={(val) => {
                        setConfig((prev) => ({
                          ...prev,
                          avancado: { ...prev.avancado, whatsapp_alerts: val },
                        }))
                        markDirty()
                      }}
                    />
                  </div>
                </div>

                {/* Pré-visualização do Payload e Botões de Teste */}
                <div className="p-4 rounded-xl bg-neutral-900 text-neutral-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileCode className="w-4 h-4 text-violet-400" />
                      <span className="text-xs font-bold">
                        Pré-visualização do Payload (course.generated)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={handleCopyPayload}
                        className="text-xs h-7 text-neutral-300 hover:text-white hover:bg-neutral-800 gap-1"
                      >
                        {copiedPayload ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedPayload ? 'Copiado!' : 'Copiar payload'}</span>
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        onClick={handleTestWebhook}
                        disabled={isTestingWebhook}
                        className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold h-7 px-3 rounded-lg gap-1.5"
                      >
                        <Send className="w-3 h-3" />
                        <span>
                          {isTestingWebhook ? 'Enviando...' : 'Testar Webhook (conclusão de curso)'}
                        </span>
                      </Button>
                    </div>
                  </div>

                  <pre className="text-[11px] font-mono overflow-x-auto max-h-48 text-emerald-400 p-2 bg-neutral-950 rounded-lg">
                    {JSON.stringify(samplePayloadCourseGenerated, null, 2)}
                  </pre>
                </div>
              </div>

              {/* Log do laboratório auditável */}
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 bg-white dark:bg-neutral-900/60 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                      <span>📜</span> Log do Laboratório (lab_event_logs)
                    </h3>
                    <p className="text-xs text-neutral-500">
                      Auditoria completa de requisições, testes e disparos em tempo real.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleExportLogs('csv')}
                      className="text-xs h-8 rounded-lg"
                    >
                      Exportar CSV
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleExportLogs('json')}
                      className="text-xs h-8 rounded-lg"
                    >
                      Exportar JSON
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleClearLogs}
                      className="text-xs h-8 rounded-lg text-red-600 hover:bg-red-50"
                    >
                      Limpar
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={refreshLogs}
                      className="text-xs h-8 rounded-lg p-2"
                      title="Atualizar logs"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoadingLogs ? 'animate-spin' : ''}`} />
                    </Button>
                  </div>
                </div>

                {/* Filtros e Busca de Logs */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-neutral-400" />
                    <Input
                      value={logsSearch}
                      onChange={(e) => setLogsSearch(e.target.value)}
                      placeholder="Buscar por evento, request_id ou payload..."
                      className="text-xs pl-8 h-9"
                    />
                  </div>
                  <Select value={logsFilterStatus} onValueChange={setLogsFilterStatus}>
                    <SelectTrigger className="text-xs h-9 w-44">
                      <SelectValue placeholder="Filtrar status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os logs</SelectItem>
                      <SelectItem value="simulated">Somente simulados</SelectItem>
                      <SelectItem value="real">Somente tráfego real</SelectItem>
                      <SelectItem value="200">Sucesso (200 OK)</SelectItem>
                      <SelectItem value="error">Erros</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Tabela de Logs */}
                <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                  {filteredLogs.length === 0 ? (
                    <div className="p-10 text-center space-y-2">
                      <p className="text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                        Nenhum registro para os filtros atuais. Use os botões de teste para gerar
                        registros auditáveis.
                      </p>
                      <p className="text-[11px] text-neutral-400">
                        Disparos manuais ou via webhook são registrados automaticamente no banco de
                        dados.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-neutral-100 dark:divide-neutral-800 max-h-72 overflow-y-auto">
                      {filteredLogs.map((log) => (
                        <div
                          key={log.id}
                          className="p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-neutral-50/50 dark:hover:bg-neutral-800/40"
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <Badge
                                className={
                                  log.status_code === 200
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-red-600 text-white'
                                }
                              >
                                {log.status_code || 200}
                              </Badge>
                              <span className="font-bold font-mono text-neutral-900 dark:text-white">
                                {log.event}
                              </span>
                              {log.simulated && (
                                <Badge variant="outline" className="text-[10px]">
                                  Simulação
                                </Badge>
                              )}
                              <span className="text-[11px] text-neutral-400 font-mono">
                                {log.request_id}
                              </span>
                            </div>
                            <p className="text-[11px] text-neutral-500">
                              {log.delivery_info?.message ||
                                log.delivery_info?.target_url ||
                                'Log gerado pelo sistema'}
                            </p>
                          </div>
                          <span className="text-[10px] text-neutral-400 font-mono shrink-0">
                            {new Date(log.created).toLocaleString('pt-BR')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 6. ABA GAMIFICAÇÃO */}
          {activeTab === 'gamificacao' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 bg-white dark:bg-neutral-900/60 shadow-sm space-y-6">
                <div>
                  <h3 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                    <span>🏆</span> Gamificação e Recompensas
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Estimule a constância e velocidade com XP, Badges, Níveis e Streaks diários.
                  </p>
                </div>

                {/* Cartões 0 Badges, 0 Recompensas, 0 Jogadores, 0 XP Total, 0 Nível Médio, 0 Streaks Ativos */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                  <div className="p-3 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-200 dark:border-neutral-800 text-center">
                    <p className="text-[11px] font-semibold text-neutral-500 uppercase">Badges</p>
                    <p className="text-lg font-black text-violet-700 dark:text-violet-400">
                      0 Badges
                    </p>
                  </div>
                  <div className="p-3 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-200 dark:border-neutral-800 text-center">
                    <p className="text-[11px] font-semibold text-neutral-500 uppercase">
                      Recompensas
                    </p>
                    <p className="text-lg font-black text-neutral-900 dark:text-white">
                      0 Recompensas
                    </p>
                  </div>
                  <div className="p-3 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-200 dark:border-neutral-800 text-center">
                    <p className="text-[11px] font-semibold text-neutral-500 uppercase">
                      Jogadores
                    </p>
                    <p className="text-lg font-black text-neutral-900 dark:text-white">
                      0 Jogadores
                    </p>
                  </div>
                  <div className="p-3 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-200 dark:border-neutral-800 text-center">
                    <p className="text-[11px] font-semibold text-neutral-500 uppercase">XP Total</p>
                    <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                      0 XP Total
                    </p>
                  </div>
                  <div className="p-3 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-200 dark:border-neutral-800 text-center">
                    <p className="text-[11px] font-semibold text-neutral-500 uppercase">
                      Nível Médio
                    </p>
                    <p className="text-lg font-black text-neutral-900 dark:text-white">
                      0 Nível Médio
                    </p>
                  </div>
                  <div className="p-3 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-200 dark:border-neutral-800 text-center">
                    <p className="text-[11px] font-semibold text-neutral-500 uppercase">
                      Streaks Ativos
                    </p>
                    <p className="text-lg font-black text-amber-600 dark:text-amber-400">
                      0 Streaks Ativos
                    </p>
                  </div>
                </div>

                {/* Toggles e Configurações de XP */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">XP Base por Lição Concluída</Label>
                    <Input
                      type="number"
                      value={config.gamificacao.xp_per_lesson}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          gamificacao: {
                            ...prev.gamificacao,
                            xp_per_lesson: Number(e.target.value),
                          },
                        }))
                        markDirty()
                      }}
                      className="text-xs h-10"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">
                      Bônus de Velocidade (WPM acima da meta)
                    </Label>
                    <Input
                      type="number"
                      value={config.gamificacao.bonus_speed_xp}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          gamificacao: {
                            ...prev.gamificacao,
                            bonus_speed_xp: Number(e.target.value),
                          },
                        }))
                        markDirty()
                      }}
                      className="text-xs h-10"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Bônus de Ofensiva (Streak Diário)</Label>
                    <Input
                      type="number"
                      value={config.gamificacao.bonus_streak_xp}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          gamificacao: {
                            ...prev.gamificacao,
                            bonus_streak_xp: Number(e.target.value),
                          },
                        }))
                        markDirty()
                      }}
                      className="text-xs h-10"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-neutral-100 dark:border-neutral-800">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-800">
                    <div className="space-y-0.5">
                      <Label className="text-xs font-bold cursor-pointer">
                        Sistema de Badges & Conquistas
                      </Label>
                      <p className="text-[11px] text-neutral-500">
                        Destravar medalhas por marcos de WPM
                      </p>
                    </div>
                    <Switch
                      checked={config.gamificacao.badges_enabled}
                      onCheckedChange={(val) => {
                        setConfig((prev) => ({
                          ...prev,
                          gamificacao: { ...prev.gamificacao, badges_enabled: val },
                        }))
                        markDirty()
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-800">
                    <div className="space-y-0.5">
                      <Label className="text-xs font-bold cursor-pointer">
                        Ranking e Leaderboard
                      </Label>
                      <p className="text-[11px] text-neutral-500">
                        Listar os melhores digitadores no portal
                      </p>
                    </div>
                    <Switch
                      checked={config.gamificacao.leaderboard_enabled}
                      onCheckedChange={(val) => {
                        setConfig((prev) => ({
                          ...prev,
                          gamificacao: { ...prev.gamificacao, leaderboard_enabled: val },
                        }))
                        markDirty()
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 7. ABA DOWNLOADS */}
          {activeTab === 'downloads' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 bg-white dark:bg-neutral-900/60 shadow-sm space-y-4">
                <h3 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                  <span>📥</span> Pacotes de Download e Materiais Complementares
                </h3>
                <p className="text-xs text-neutral-500">
                  Arquivos prontos para impressão, tabelas de atalhos e apostilas do aluno.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold">Guia de Teclado ABNT2 (PDF)</h4>
                      <p className="text-[11px] text-neutral-500">
                        Mapa anatômico dos dedos e teclas
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => toast.info('Download do mapa de teclado ABNT2 iniciado.')}
                      className="text-xs"
                    >
                      Baixar PDF
                    </Button>
                  </div>

                  <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold">Ficha de Acompanhamento de WPM</h4>
                      <p className="text-[11px] text-neutral-500">
                        Gráfico de evolução semanal para o aluno
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => toast.info('Download da ficha de acompanhamento iniciado.')}
                      className="text-xs"
                    >
                      Baixar XLS
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 8. ABA PEDAGÓGICO */}
          {activeTab === 'pedagogico' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 bg-white dark:bg-neutral-900/60 shadow-sm space-y-4">
                <h3 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                  <span>📖</span> Parâmetros Pedagógicos do Laboratório
                </h3>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Avaliação e Critérios</Label>
                    <Textarea
                      value={config.pedagogico.avaliacao_criterios}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          pedagogico: { ...prev.pedagogico, avaliacao_criterios: e.target.value },
                        }))
                        markDirty()
                      }}
                      rows={2}
                      className="text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Ementa Oficial</Label>
                    <Textarea
                      value={config.pedagogico.ementa}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          pedagogico: { ...prev.pedagogico, ementa: e.target.value },
                        }))
                        markDirty()
                      }}
                      rows={3}
                      className="text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Bibliografia Recomendada</Label>
                    <Textarea
                      value={config.pedagogico.bibliografia}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          pedagogico: { ...prev.pedagogico, bibliografia: e.target.value },
                        }))
                        markDirty()
                      }}
                      rows={2}
                      className="text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Materiais Complementares</Label>
                    <Textarea
                      value={config.pedagogico.materiais}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          pedagogico: { ...prev.pedagogico, materiais: e.target.value },
                        }))
                        markDirty()
                      }}
                      rows={2}
                      className="text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Pré-requisitos Técnicos</Label>
                    <Textarea
                      value={config.pedagogico.pre_requisitos}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          pedagogico: { ...prev.pedagogico, pre_requisitos: e.target.value },
                        }))
                        markDirty()
                      }}
                      rows={2}
                      className="text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 9. ABA PROFESSOR */}
          {activeTab === 'professor' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 bg-white dark:bg-neutral-900/60 shadow-sm space-y-4">
                <h3 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                  <span>👨‍🏫</span> Orientações e Suporte do Professor / Instrutor
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Professor / Responsável Técnico</Label>
                    <Input
                      value={config.professor.responsavel}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          professor: { ...prev.professor, responsavel: e.target.value },
                        }))
                        markDirty()
                      }}
                      className="text-xs h-10"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">E-mail de Suporte Pedagógico</Label>
                    <Input
                      value={config.professor.contato_suporte}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          professor: { ...prev.professor, contato_suporte: e.target.value },
                        }))
                        markDirty()
                      }}
                      className="text-xs h-10"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs font-bold">
                      Orientações aos Instrutores da Unidade
                    </Label>
                    <Textarea
                      value={config.professor.orientacoes}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          professor: { ...prev.professor, orientacoes: e.target.value },
                        }))
                        markDirty()
                      }}
                      rows={3}
                      className="text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 10. ABA ADMIN MASTER (RBAC + Plataforma) */}
          {activeTab === 'admin_master' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              {/* Configurações da Plataforma */}
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 bg-white dark:bg-neutral-900/60 shadow-sm space-y-4">
                <h3 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                  <span>🏢</span> Configurações da Plataforma e Instituição
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Nome da Instituição</Label>
                    <Input
                      value={config.admin_master.institution_name}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          admin_master: { ...prev.admin_master, institution_name: e.target.value },
                        }))
                        markDirty()
                      }}
                      className="text-xs h-10"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">CNPJ da Instituição</Label>
                    <Input
                      value={config.admin_master.cnpj}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          admin_master: { ...prev.admin_master, cnpj: e.target.value },
                        }))
                        markDirty()
                      }}
                      className="text-xs h-10 font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">URL do Logo</Label>
                    <Input
                      value={config.admin_master.logo_url}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          admin_master: { ...prev.admin_master, logo_url: e.target.value },
                        }))
                        markDirty()
                      }}
                      className="text-xs h-10 font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">URL do Favicon</Label>
                    <Input
                      value={config.admin_master.favicon_url}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          admin_master: { ...prev.admin_master, favicon_url: e.target.value },
                        }))
                        markDirty()
                      }}
                      className="text-xs h-10 font-mono"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs font-bold">Texto do Rodapé Oficial</Label>
                    <Input
                      value={config.admin_master.footer_text}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          admin_master: { ...prev.admin_master, footer_text: e.target.value },
                        }))
                        markDirty()
                      }}
                      className="text-xs h-10"
                    />
                  </div>
                </div>
              </div>

              {/* Matriz RBAC Interativa */}
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 bg-white dark:bg-neutral-900/60 shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                      <span>🛡️</span> Matriz Interativa de Controle de Acesso (RBAC)
                    </h3>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Configure as permissões ativas em tempo real para cada um dos 6 papéis da
                      plataforma.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setConfig((prev) => ({
                        ...prev,
                        admin_master: {
                          ...prev.admin_master,
                          rbac_roles: DEFAULT_RBAC_ROLES.map((r) => ({
                            role: r.role,
                            label: r.label,
                            permissions: [...r.permissions],
                          })),
                        },
                      }))
                      markDirty()
                      toast.info(
                        'Permissões padrão de RBAC restauradas localmente. Clique em Salvar para gravar no banco.',
                      )
                    }}
                    className="text-xs h-8 rounded-xl border-neutral-300 dark:border-neutral-700 gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Redefinir RBAC padrão</span>
                  </Button>
                </div>

                <div className="space-y-4">
                  {config.admin_master.rbac_roles?.map((roleItem, roleIdx) => {
                    const hasAll = roleItem.permissions.includes('all')
                    const activeCount = hasAll
                      ? ALL_AVAILABLE_PERMISSIONS.length
                      : roleItem.permissions.length

                    const togglePermission = (permKey: string) => {
                      const currentPerms = roleItem.permissions || []
                      let nextPerms: string[]

                      if (permKey === 'all') {
                        if (currentPerms.includes('all')) {
                          nextPerms = []
                        } else {
                          nextPerms = ['all']
                        }
                      } else {
                        // Se tinha 'all', substitui por todas as permissões exceto a desmarcada
                        if (currentPerms.includes('all')) {
                          nextPerms = ALL_AVAILABLE_PERMISSIONS.map((p) => p.key).filter(
                            (k) => k !== 'all' && k !== permKey,
                          )
                        } else if (currentPerms.includes(permKey)) {
                          nextPerms = currentPerms.filter((p) => p !== permKey)
                        } else {
                          nextPerms = [...currentPerms, permKey]
                        }
                      }

                      const updatedRoles = [...config.admin_master.rbac_roles]
                      updatedRoles[roleIdx] = {
                        ...roleItem,
                        permissions: nextPerms,
                      }

                      setConfig((prev) => ({
                        ...prev,
                        admin_master: {
                          ...prev.admin_master,
                          rbac_roles: updatedRoles,
                        },
                      }))
                      markDirty()
                    }

                    return (
                      <div
                        key={roleItem.role}
                        className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-800/40 space-y-3 transition-colors hover:border-violet-300 dark:hover:border-violet-700"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-200/70 dark:border-neutral-700/60 pb-3">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <span className="font-bold text-sm text-neutral-900 dark:text-white">
                              {roleItem.label}
                            </span>
                            <Badge
                              variant="outline"
                              className="font-mono text-[10px] bg-white dark:bg-neutral-900"
                            >
                              {roleItem.role}
                            </Badge>
                            <Badge
                              className={`text-[10px] font-semibold ${
                                activeCount > 0
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-300'
                                  : 'bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-400'
                              }`}
                            >
                              Permissões ativas:{' '}
                              {roleItem.permissions.length > 0
                                ? roleItem.permissions.join(', ')
                                : 'nenhuma'}
                            </Badge>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-neutral-500 font-medium">
                              {hasAll
                                ? 'Acesso total (Super)'
                                : `${activeCount} de ${ALL_AVAILABLE_PERMISSIONS.length - 1} ativas`}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                const selectAll =
                                  !hasAll &&
                                  roleItem.permissions.length < ALL_AVAILABLE_PERMISSIONS.length - 1
                                const next = selectAll
                                  ? roleItem.role === 'admin_master'
                                    ? ['all']
                                    : ALL_AVAILABLE_PERMISSIONS.filter((p) => p.key !== 'all').map(
                                        (p) => p.key,
                                      )
                                  : []
                                const updatedRoles = [...config.admin_master.rbac_roles]
                                updatedRoles[roleIdx] = { ...roleItem, permissions: next }
                                setConfig((prev) => ({
                                  ...prev,
                                  admin_master: { ...prev.admin_master, rbac_roles: updatedRoles },
                                }))
                                markDirty()
                              }}
                              className="text-[11px] h-7 px-2 text-violet-700 dark:text-violet-300 hover:bg-violet-100/60 dark:hover:bg-violet-900/40 rounded-lg"
                            >
                              {hasAll || roleItem.permissions.length > 0
                                ? 'Desmarcar todas'
                                : 'Marcar todas'}
                            </Button>
                          </div>
                        </div>

                        {/* Grid de Switches de Permissões */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
                          {ALL_AVAILABLE_PERMISSIONS.map((perm) => {
                            const isChecked = hasAll || roleItem.permissions.includes(perm.key)
                            return (
                              <label
                                key={perm.key}
                                onClick={(e) => {
                                  e.preventDefault()
                                  togglePermission(perm.key)
                                }}
                                className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer select-none transition-all ${
                                  isChecked
                                    ? 'bg-violet-50/70 dark:bg-violet-950/30 border-violet-300 dark:border-violet-700/60 shadow-xs'
                                    : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 opacity-70 hover:opacity-100'
                                }`}
                              >
                                <Switch
                                  checked={isChecked}
                                  onCheckedChange={() => togglePermission(perm.key)}
                                  className="mt-0.5 data-[state=checked]:bg-violet-600 shrink-0"
                                />
                                <div className="space-y-0.5 min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-bold text-neutral-900 dark:text-white text-[11px] truncate">
                                      {perm.label}
                                    </span>
                                    {perm.key === 'all' && (
                                      <Badge className="bg-amber-500 text-white text-[9px] px-1 py-0 h-4">
                                        Root
                                      </Badge>
                                    )}
                                  </div>
                                  <p className="text-[10px] text-neutral-500 dark:text-neutral-400 line-clamp-1">
                                    {perm.description}
                                  </p>
                                </div>
                              </label>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 10.1 SEÇÕES PEDAGÓGICAS EXTRAS (Avaliação, Trilha, Metodologia — dentro da aba Pedagógico) */}
          {activeTab === 'pedagogico' && (
            <LabPedagogicoExtras
              avaliacao={config.avaliacao}
              trilha={config.trilha}
              metodologia={config.metodologia}
              onUpdate={(patch) => {
                setConfig((prev) => ({
                  ...prev,
                  ...(patch.avaliacao
                    ? { avaliacao: { ...prev.avaliacao, ...patch.avaliacao } }
                    : {}),
                  ...(patch.trilha ? { trilha: { ...prev.trilha, ...patch.trilha } } : {}),
                  ...(patch.metodologia
                    ? { metodologia: { ...prev.metodologia, ...patch.metodologia } }
                    : {}),
                }))
                markDirty()
              }}
            />
          )}

          {/* 10.2 ABA PORTAL & MÓDULOS (Identidade/SEO, Informações, Tema, Tipografia, Layout, Código, Módulos) */}
          {activeTab === 'portal_modulos' && (
            <LabPortalModulesTab
              portal={config.portal}
              portalTema={config.portal_tema}
              portalLayout={config.portal_layout}
              portalCodigo={config.portal_codigo}
              modulos={config.modulos}
              onUpdate={(patch) => {
                setConfig((prev) => ({
                  ...prev,
                  ...(patch.portal ? { portal: { ...prev.portal, ...patch.portal } } : {}),
                  ...(patch.portal_tema
                    ? { portal_tema: { ...prev.portal_tema, ...patch.portal_tema } }
                    : {}),
                  ...(patch.portal_layout
                    ? { portal_layout: { ...prev.portal_layout, ...patch.portal_layout } }
                    : {}),
                  ...(patch.portal_codigo
                    ? { portal_codigo: { ...prev.portal_codigo, ...patch.portal_codigo } }
                    : {}),
                  ...(patch.modulos ? { modulos: { ...prev.modulos, ...patch.modulos } } : {}),
                }))
                markDirty()
              }}
            />
          )}

          {/* 11. ABA PUBLICAÇÃO E PÁGINAS */}
          {activeTab === 'publicacao' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              {/* Card de Publicação Oficial */}
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 bg-white dark:bg-neutral-900/60 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                      <span>🌐</span> Publicação e Disponibilidade do Laboratório
                    </h3>
                    <p className="text-xs text-neutral-500">
                      Controle de visibilidade pública e link de acesso aos alunos.
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setIsPublished(!isPublished)
                        markDirty()
                        toast.success(
                          !isPublished
                            ? 'Laboratório marcado como publicado!'
                            : 'Laboratório despublicado (visível apenas para admins).',
                        )
                      }}
                      className={
                        isPublished
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white text-xs rounded-xl font-bold'
                          : 'bg-violet-600 hover:bg-violet-700 text-white text-xs rounded-xl font-bold'
                      }
                    >
                      {isPublished ? '✓ Publicado' : 'Publicar laboratório'}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleCopyLink}
                      className="text-xs h-9 rounded-xl gap-1.5"
                    >
                      {copiedLink ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedLink ? 'Link copiado!' : 'Copiar link'}</span>
                    </Button>

                    <a
                      href="/typing-lab"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 border border-violet-200 dark:border-violet-800 bg-white dark:bg-neutral-900 text-violet-700 dark:text-violet-300 hover:bg-violet-50 text-xs font-bold h-9 px-3 rounded-xl transition"
                      title="Abrir o Laboratório Prático de Digitação na rota pública real"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-violet-600" />
                      <span>Abrir laboratório</span>
                    </a>
                  </div>
                </div>

                {/* Status de Publicação Banner */}
                <div
                  className={`p-4 rounded-xl border flex items-center justify-between text-xs ${
                    isPublished
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {isPublished ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                    )}
                    <span className="font-semibold">
                      {isPublished
                        ? 'Laboratório publicado — acessível na rota pública /typing-lab.'
                        : 'Ainda não publicado — exibe página informativa aos visitantes.'}
                    </span>
                  </div>
                  <a
                    href="/typing-lab"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-[11px] underline text-violet-700 hover:text-violet-900 font-bold"
                  >
                    {typeof window !== 'undefined' ? window.location.origin : ''}/typing-lab ↗
                  </a>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Slug Público</Label>
                    <Input
                      value={config.publicacao.slug}
                      onChange={(e) => {
                        setConfig((prev) => ({
                          ...prev,
                          publicacao: {
                            ...prev.publicacao,
                            slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                          },
                        }))
                        markDirty()
                      }}
                      className="text-xs h-10 font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Regra de Visibilidade</Label>
                    <Select
                      value={config.publicacao.visibility}
                      onValueChange={(val: any) => {
                        setConfig((prev) => ({
                          ...prev,
                          publicacao: { ...prev.publicacao, visibility: val },
                        }))
                        markDirty()
                      }}
                    >
                      <SelectTrigger className="text-xs h-10">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="authenticated_only">
                          Somente alunos autenticados
                        </SelectItem>
                        <SelectItem value="public">Público aberto</SelectItem>
                        <SelectItem value="private">Privado (supervisores)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Bloco Criar Nova Página */}
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 bg-white dark:bg-neutral-900/60 shadow-sm space-y-4">
                <h3 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                  <span>📄</span> Páginas do Laboratório ({config.publicacao.pages?.length || 0})
                </h3>

                {/* Lista de Páginas Existentes */}
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800 border rounded-xl overflow-hidden">
                  {config.publicacao.pages?.map((p) => (
                    <div
                      key={p.id}
                      className="p-3.5 flex items-center justify-between text-xs hover:bg-neutral-50 dark:hover:bg-neutral-800/40"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-neutral-900 dark:text-white">
                            {p.title}
                          </span>
                          <Badge variant="outline" className="font-mono text-[10px]">
                            /{p.slug || 'home'}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-neutral-500">{p.seo_description}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Badge className="bg-emerald-600 text-white text-[10px]">Ativa</Badge>
                        {p.slug !== '' && (
                          <button
                            type="button"
                            onClick={() => handleDeletePage(p.id)}
                            className="text-neutral-400 hover:text-red-600 p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Formulário Criar Nova Página */}
                <div className="p-4 rounded-xl bg-violet-50/50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-900/40 space-y-3">
                  <h4 className="text-xs font-bold text-violet-950 dark:text-violet-200">
                    Criar nova página
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold">Título da Página</Label>
                      <Input
                        value={newPageTitle}
                        onChange={(e) => setNewPageTitle(e.target.value)}
                        placeholder="Ex: Tabela de Atalhos Rápidos"
                        className="text-xs h-9 bg-white dark:bg-neutral-900"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold">Endereço (slug)</Label>
                      <Input
                        value={newPageSlug}
                        onChange={(e) => setNewPageSlug(e.target.value)}
                        placeholder="Ex: atalhos"
                        className="text-xs h-9 font-mono bg-white dark:bg-neutral-900"
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label className="text-[11px] font-bold">Descrição (SEO)</Label>
                      <Input
                        value={newPageSeo}
                        onChange={(e) => setNewPageSeo(e.target.value)}
                        placeholder="Descrição para buscadores e pré-visualização..."
                        className="text-xs h-9 bg-white dark:bg-neutral-900"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end pt-1">
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleAddPage}
                      className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-lg h-8 px-4"
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      Criar página
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ====================================================================
            RODAPÉ DO PAINEL: Salvar Alterações / Visualizar
            ==================================================================== */}
        <div className="px-6 py-3.5 border-t border-neutral-200/80 dark:border-neutral-800/80 flex-shrink-0 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-2">
            {isSaving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-violet-600 dark:text-violet-400" />
                <span className="font-semibold text-violet-700 dark:text-violet-300">
                  Gravando alterações no banco de dados (lab_configs, lab_rbac_roles,
                  lab_programs)...
                </span>
              </>
            ) : saveStatus === 'error' ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                <span className="font-semibold text-red-700 dark:text-red-400">
                  Falha ao salvar — verifique a mensagem de erro e tente novamente.
                </span>
              </>
            ) : isDirty ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="font-semibold text-amber-700 dark:text-amber-400">
                  Alterações não salvas — clique em Salvar Alterações para persistir.
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                  Todas as alterações estão salvas e sincronizadas.
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const route = (config.portal?.route || '').trim() || '/typing-lab'
                const target = route.startsWith('/') ? route : `/${route}`
                window.open(target, '_blank', 'noopener,noreferrer')
              }}
              className="text-xs h-9 rounded-xl border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 gap-1.5 transition"
            >
              <ExternalLink className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
              <span>Visualizar Lab</span>
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              disabled={isSaving}
              className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white font-bold text-xs h-9 px-5 rounded-xl shadow-md shadow-violet-500/20 gap-2 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 disabled:hover:scale-100"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Salvando Alterações...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 text-white" />
                  <span>Salvar Alterações</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Modal de Importação de Documentos (PDF, Word, Excel, PPT, HTML, JSON) */}
      <LabDocumentImportModal
        open={showDocImportModal}
        onClose={() => setShowDocImportModal(false)}
        labSlug={labSlug}
        defaultProgramName={config.programas[0]?.name || 'Linha Guia'}
        allowDirectSaveToLab={true}
        onMaterialCreated={(saved) => {
          refreshMaterials()
        }}
      />
    </div>
  )
}
