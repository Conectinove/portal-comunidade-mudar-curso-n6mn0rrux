import { useEffect, useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  FileCode,
  FileText,
  Copy,
  Printer,
  Upload,
  Save,
  Link2,
  MoreVertical,
  Pencil,
  Eye,
  Plus,
  Trash2,
  Check,
  ChevronDown,
  ChevronUp,
  Sparkles,
  ArrowLeft,
  Loader2,
  Share2,
  BookOpen,
  Calendar,
  Clock,
  Star,
  ExternalLink,
  GraduationCap,
  Download,
} from 'lucide-react'
import { downloadPlaybookPdf } from '@/lib/playbookPdf'
import { downloadPlanCsv, type PlanExportRow } from '@/lib/planExport'
import { createPost } from '@/services/community'
import {
  listAvailableCourses,
  listCourseStructureWithLessons,
  PLAYBOOK_AREAS,
  type PlaybookArea,
  type PlaybookLessonNote,
  type PlaybookLessonStatus,
} from '@/services/studentPortal'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import {
  getStudentPlaybook,
  saveStudentPlaybook,
  type StudentPlaybook,
  type PlaybookModuleNote,
  type PlaybookActionItem,
  type PlaybookHabitItem,
} from '@/services/studentPortal'
import {
  type PlaybookPanelConfig,
  DEFAULT_PLAYBOOK_PANEL_CONFIG,
  getPlaybookPanelConfig,
  savePlaybookPanelConfig,
} from '@/services/playbookConfigService'
import { EdicaoAvancadaPlaybookModal } from '@/components/classroom/EdicaoAvancadaPlaybookModal'
import { SlidersHorizontal, Edit2, GripVertical, ArrowUp, ArrowDown } from 'lucide-react'
import { convertCommonLinkToNativeEmbed } from '@/lib/embedTransforms'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { DonnaExplicaWidget } from '@/components/classroom/DonnaExplicaWidget'

export default function StudentPlaybookPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [playbook, setPlaybook] = useState<StudentPlaybook | null>(null)
  const [isEditMode, setIsEditMode] = useState(false)
  const [saving, setSaving] = useState(false)
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null)

  // Configuração global persistida em app_settings (Admin Master)
  const [panelConfig, setPanelConfig] = useState<PlaybookPanelConfig>(DEFAULT_PLAYBOOK_PANEL_CONFIG)
  const [adminMasterEditOpen, setAdminMasterEditOpen] = useState(false)
  const [inlineEditingKey, setInlineEditingKey] = useState<string | null>(null)
  const [inlineEditingValue, setInlineEditingValue] = useState('')

  // Cor de destaque oficial (Edição Avançada / app_settings com fallback #6B03ED)
  const accentColor = panelConfig.accentColor || '#6B03ED'

  const perms = getUserPermissions(user)

  // Helper para renderizar player responsivo de vídeo para seções do playbook
  const renderSectionVideoPlayer = (sectionId: string) => {
    const sec = panelConfig.sections.find((s) => s.id === sectionId)
    if (!sec || !sec.videoUrl || !sec.videoUrl.trim()) return null
    const rawUrl = sec.videoUrl.trim()

    const isMp4 =
      rawUrl.toLowerCase().endsWith('.mp4') ||
      rawUrl.toLowerCase().endsWith('.webm') ||
      rawUrl.toLowerCase().endsWith('.mov') ||
      rawUrl.includes('.mp4?')

    if (isMp4) {
      return (
        <div className="mb-4 overflow-hidden rounded-xl border border-violet-200/80 bg-black/90 shadow-sm">
          <div className="aspect-video w-full">
            <video
              src={rawUrl}
              controls
              playsInline
              className="h-full w-full object-contain"
              preload="metadata"
            >
              Seu navegador não suporta a reprodução deste vídeo.
            </video>
          </div>
        </div>
      )
    }

    const embedResult = convertCommonLinkToNativeEmbed(rawUrl, sec.title || 'Vídeo da Seção')
    if (embedResult?.embedUrl) {
      return (
        <div className="mb-4 overflow-hidden rounded-xl border border-violet-200/80 bg-black/90 shadow-sm">
          <div className="aspect-video w-full">
            <iframe
              src={embedResult.embedUrl}
              title={sec.title || 'Vídeo da Seção'}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="h-full w-full border-0"
            />
          </div>
        </div>
      )
    }

    return (
      <div className="mb-4 overflow-hidden rounded-xl border border-violet-200/80 bg-black/90 shadow-sm">
        <div className="aspect-video w-full">
          <iframe
            src={rawUrl}
            title={sec.title || 'Vídeo da Seção'}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="h-full w-full border-0"
          />
        </div>
      </div>
    )
  }

  // Dialogs
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [importJsonText, setImportJsonText] = useState('')
  const [shareModalOpen, setShareModalOpen] = useState(false)
  const [shareCustomNote, setShareCustomNote] = useState('')
  const [sharingToCommunity, setSharingToCommunity] = useState(false)

  // Filtro de Módulos (Todos / Favoritos / Em andamento / Atrasados)
  const [moduleFilterTab, setModuleFilterTab] = useState<
    'todos' | 'favoritos' | 'em_andamento' | 'atrasados'
  >('todos')

  // Filtro por prioridade dos módulos (Baixa / Media / Alta)
  const [modulePrioridadeFilter, setModulePrioridadeFilter] = useState<
    'todas' | 'Alta' | 'Media' | 'Baixa'
  >('todas')

  // Estados de Drag-and-Drop nativo HTML5
  const [draggedModuleIndex, setDraggedModuleIndex] = useState<number | null>(null)
  const [draggedActionIndex, setDraggedActionIndex] = useState<number | null>(null)
  const [draggedHabitIndex, setDraggedHabitIndex] = useState<number | null>(null)

  // Cursos e Aulas Reais
  const [availableCourses, setAvailableCourses] = useState<
    { id: string; title: string; track?: string }[]
  >([])
  const [courseStructure, setCourseStructure] = useState<{
    modules: {
      id: string
      title: string
      order: number
      lessons: { id: string; title: string; order: number; duration_minutes?: number }[]
    }[]
  }>({ modules: [] })
  const [loadingRealLessons, setLoadingRealLessons] = useState(false)

  // Accordion active items
  const [openAccordions, setOpenAccordions] = useState<string[]>([
    'dados-iniciais',
    'anotacoes-modulos',
    'habilidades-ferramentas',
    'plano-acao',
    'micro-habitos',
    'reflexao-final',
    'nota-importa',
  ])

  useEffect(() => {
    if (!user) return
    let isMounted = true

    async function loadData() {
      try {
        const [pbData, coursesList, pConfig] = await Promise.all([
          getStudentPlaybook(user!.id),
          listAvailableCourses(),
          getPlaybookPanelConfig(),
        ])
        if (isMounted) {
          setPlaybook(pbData)
          setAvailableCourses(coursesList)
          setPanelConfig(pConfig)
          if (pbData.last_autosaved_at) {
            setLastSavedTime(new Date(pbData.last_autosaved_at).toLocaleTimeString())
          }
        }

        // Tenta carregar estrutura real de aulas de acordo com o curso selecionado
        const selectedCourse = coursesList.find(
          (c) => c.title === pbData.dados_iniciais?.nome_curso || c.id === 'rquat03qlyrt9pz',
        )
        const struct = await listCourseStructureWithLessons(selectedCourse?.id)
        if (isMounted) {
          setCourseStructure(struct)
        }
      } catch (err) {
        console.error('Erro ao carregar playbook:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    void loadData()
    return () => {
      isMounted = false
    }
  }, [user])

  // Salvar alteração rápida inline do Admin Master (título, subtítulo, metodologia...)
  const handleCommitInlineEdit = async (fieldKey: string, newValue: string) => {
    const trimmed = newValue.trim()
    if (!trimmed) {
      setInlineEditingKey(null)
      return
    }

    let updated = { ...panelConfig }
    if (fieldKey === 'pageTitle') {
      updated.pageTitle = trimmed
    } else if (fieldKey === 'pageSubtitle') {
      updated.pageSubtitle = trimmed
    } else if (fieldKey === 'methodologyTitle') {
      updated.methodologyTitle = trimmed
    } else if (fieldKey === 'methodologyDescription') {
      updated.methodologyDescription = trimmed
    } else if (fieldKey.startsWith('step-label-')) {
      const stepNum = fieldKey.replace('step-label-', '')
      updated.steps = updated.steps.map((st) =>
        st.num === stepNum ? { ...st, label: trimmed } : st,
      )
    } else if (fieldKey.startsWith('section-title-')) {
      const secId = fieldKey.replace('section-title-', '')
      updated.sections = updated.sections.map((sec) =>
        sec.id === secId ? { ...sec, title: trimmed } : sec,
      )
    }

    setPanelConfig(updated)
    setInlineEditingKey(null)

    try {
      await savePlaybookPanelConfig(updated)
      toast({
        title: 'Alteração salva!',
        description: 'Texto atualizado e visível para todos os usuários.',
      })
    } catch {
      toast({
        title: 'Erro ao salvar',
        description: 'Não foi possível salvar a alteração no servidor.',
        variant: 'destructive',
      })
    }
  }

  // Recarregar aulas reais quando o curso mudar
  const handleSelectCourse = async (courseTitle: string) => {
    if (!playbook) return
    const updated = {
      ...playbook,
      dados_iniciais: {
        ...playbook.dados_iniciais,
        nome_curso: courseTitle,
      },
    }
    setPlaybook(updated)

    const foundCourse = availableCourses.find((c) => c.title === courseTitle)
    if (foundCourse) {
      setLoadingRealLessons(true)
      try {
        const struct = await listCourseStructureWithLessons(foundCourse.id)
        setCourseStructure(struct)
      } finally {
        setLoadingRealLessons(false)
      }
    }
  }

  // Save changes
  const handleSavePlaybook = async (silent = false) => {
    if (!playbook || !user) return
    setSaving(true)
    try {
      const updated = await saveStudentPlaybook(playbook.id, playbook)
      setPlaybook(updated)
      const now = new Date().toLocaleTimeString()
      setLastSavedTime(now)
      if (!silent) {
        toast({
          title: 'Playbook salvo com sucesso! 💾',
          description: `Todas as suas anotações e planos foram atualizados às ${now}.`,
        })
      }
    } catch {
      if (!silent) {
        toast({
          title: 'Erro ao salvar playbook',
          description: 'Verifique sua conexão e tente novamente.',
          variant: 'destructive',
        })
      }
    } finally {
      setSaving(false)
    }
  }

  // Steps: 1 Mapear, 2 Unir, 3 Desenvolver, 4 Apresentar, 5 Realizar
  const handleStepClick = (stepNum: '1' | '2' | '3' | '4' | '5') => {
    if (!playbook) return
    const updated = { ...playbook, current_step: stepNum }
    setPlaybook(updated)
    void saveStudentPlaybook(playbook.id, { current_step: stepNum })
  }

  // Export TXT
  const handleExportTxt = () => {
    if (!playbook) return
    const content = `
=========================================
${playbook.title}
Meu plano, minhas práticas e meus próximos passos.
Etapa Atual: Etapa ${playbook.current_step} do Método MUDAR
=========================================

1. DADOS INICIAIS
- Projeto: ${playbook.dados_iniciais.nome_projeto}
- Objetivo Principal: ${playbook.dados_iniciais.objetivo_principal}
- Público-Alvo: ${playbook.dados_iniciais.publico_alvo}
- Dor a Resolver: ${playbook.dados_iniciais.dor_a_resolver}
- Proposta de Valor: ${playbook.dados_iniciais.proposta_valor}

2. ANOTAÇÕES POR MÓDULO (${playbook.anotacoes_modulos.length} módulos)
${playbook.anotacoes_modulos
  .map(
    (m) => `
* ${m.modulo_titulo}
  - Conceitos-chave: ${m.conceitos_chave}
  - Insights práticos: ${m.insights_praticos}
  - Ação imediata: ${m.acao_imediata}
`,
  )
  .join('\n')}

3. HABILIDADES & FERRAMENTAS
- Técnicas: ${playbook.habilidades_ferramentas.tecnicas.join(', ')}
- Comportamentais: ${playbook.habilidades_ferramentas.comportamentais.join(', ')}
- Ferramentas Digitais: ${playbook.habilidades_ferramentas.ferramentas_digitais.join(', ')}

4. PLANO DE AÇÃO IMEDIATO (60 DIAS)
${playbook.plano_acao_60_dias
  .map((a) => `[${a.concluido ? 'X' : ' '}] ${a.fase} (${a.dias} dias): ${a.descricao}`)
  .join('\n')}

5. ROTINA DE MICRO-HÁBITOS (5–15 MIN/DIA)
${playbook.micro_habitos
  .map((h) => `- ${h.habito} (${h.duracao_minutos} min | ${h.frequencia}) -> Gatilho: ${h.gatilho}`)
  .join('\n')}

6. REFLEXÃO FINAL
${playbook.reflexao_final}

7. NOTA QUE IMPORTA
${playbook.nota_importa}
`
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `playbook-metodo-mudar-${user?.name?.replace(/\s+/g, '_') || 'aluno'}.txt`
    a.click()
    URL.revokeObjectURL(url)
    toast({ title: 'Exportado em TXT com sucesso!' })
  }

  // Export JSON
  const handleExportJson = () => {
    if (!playbook) return
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(playbook, null, 2))
    const a = document.createElement('a')
    a.href = dataStr
    a.download = `playbook-metodo-mudar.json`
    a.click()
    toast({ title: 'Exportado em JSON com sucesso!' })
  }

  // Copy to Clipboard
  const handleCopyAll = async () => {
    if (!playbook) return
    const text = `${playbook.title}\n${playbook.dados_iniciais.nome_projeto}\nObjetivo: ${playbook.dados_iniciais.objetivo_principal}\n\nNota: ${playbook.nota_importa}`
    await navigator.clipboard.writeText(text)
    toast({ title: 'Playbook copiado para a área de transferência!' })
  }

  // Copy Link
  const handleCopyLink = async () => {
    const url = `${window.location.origin}/aluno/playbook`
    await navigator.clipboard.writeText(url)
    toast({ title: 'Link copiado!', description: 'Compartilhe o link do seu playbook.' })
  }

  // Print
  const handlePrint = () => {
    window.print()
  }

  // Import JSON
  const handleImportJson = async () => {
    if (!importJsonText.trim() || !playbook) return
    try {
      const parsed = JSON.parse(importJsonText)
      const merged: StudentPlaybook = {
        ...playbook,
        dados_iniciais: parsed.dados_iniciais || playbook.dados_iniciais,
        anotacoes_modulos: parsed.anotacoes_modulos || playbook.anotacoes_modulos,
        habilidades_ferramentas: parsed.habilidades_ferramentas || playbook.habilidades_ferramentas,
        plano_acao_60_dias: parsed.plano_acao_60_dias || playbook.plano_acao_60_dias,
        micro_habitos: parsed.micro_habitos || playbook.micro_habitos,
        reflexao_final: parsed.reflexao_final || playbook.reflexao_final,
        nota_importa: parsed.nota_importa || playbook.nota_importa,
      }
      setPlaybook(merged)
      await saveStudentPlaybook(playbook.id, merged)
      setImportModalOpen(false)
      setImportJsonText('')
      toast({ title: 'Playbook importado com sucesso!' })
    } catch {
      toast({
        title: 'JSON Inválido',
        description: 'Certifique-se de que o texto colado é um JSON válido do Playbook.',
        variant: 'destructive',
      })
    }
  }

  // Reordenação de Módulos (HTML5 DnD + botões acessíveis)
  const handleMoveModule = async (index: number, direction: 'up' | 'down') => {
    if (!playbook) return
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    if (targetIndex < 0 || targetIndex >= playbook.anotacoes_modulos.length) return

    const previousModules = [...playbook.anotacoes_modulos]
    const nextModules = [...playbook.anotacoes_modulos]
    const [moved] = nextModules.splice(index, 1)
    nextModules.splice(targetIndex, 0, moved)

    // Atualiza campo de ordenação se existir
    const reordered = nextModules.map((m, idx) => ({
      ...m,
      modulo_numero: idx + 1,
      order: idx + 1,
    }))

    const updatedPlaybook = { ...playbook, anotacoes_modulos: reordered }
    setPlaybook(updatedPlaybook)

    try {
      await saveStudentPlaybook(playbook.id, { anotacoes_modulos: reordered })
      toast({
        title: 'Ordem salva',
        description: 'A nova ordem dos módulos foi salva com sucesso.',
      })
    } catch {
      // Reversão visual em caso de falha
      setPlaybook((prev) => (prev ? { ...prev, anotacoes_modulos: previousModules } : prev))
      toast({
        title: 'Erro ao salvar ordem',
        description:
          'Não foi possível persistir a nova ordem dos módulos. A ordem anterior foi restaurada.',
        variant: 'destructive',
      })
    }
  }

  const handleDropModule = async (dropIndex: number) => {
    if (!playbook || draggedModuleIndex === null || draggedModuleIndex === dropIndex) return
    const previousModules = [...playbook.anotacoes_modulos]
    const nextModules = [...playbook.anotacoes_modulos]
    const [moved] = nextModules.splice(draggedModuleIndex, 1)
    nextModules.splice(dropIndex, 0, moved)

    const reordered = nextModules.map((m, idx) => ({
      ...m,
      modulo_numero: idx + 1,
      order: idx + 1,
    }))

    const updatedPlaybook = { ...playbook, anotacoes_modulos: reordered }
    setPlaybook(updatedPlaybook)
    setDraggedModuleIndex(null)

    try {
      await saveStudentPlaybook(playbook.id, { anotacoes_modulos: reordered })
      toast({
        title: 'Ordem salva',
        description: 'A nova ordem dos módulos foi salva com sucesso.',
      })
    } catch {
      // Reversão visual em caso de falha
      setPlaybook((prev) => (prev ? { ...prev, anotacoes_modulos: previousModules } : prev))
      toast({
        title: 'Erro ao salvar ordem',
        description:
          'Não foi possível persistir a nova ordem dos módulos. A ordem anterior foi restaurada.',
        variant: 'destructive',
      })
    }
  }

  // Reordenação de Plano de Ação (HTML5 DnD + botões acessíveis)
  const handleMoveAction = async (index: number, direction: 'up' | 'down') => {
    if (!playbook) return
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    if (targetIndex < 0 || targetIndex >= playbook.plano_acao_60_dias.length) return

    const previousActions = [...playbook.plano_acao_60_dias]
    const nextActions = [...playbook.plano_acao_60_dias]
    const [moved] = nextActions.splice(index, 1)
    nextActions.splice(targetIndex, 0, moved)

    const reordered = nextActions.map((a, idx) => ({ ...a, order: idx + 1 }))
    const updatedPlaybook = { ...playbook, plano_acao_60_dias: reordered }
    setPlaybook(updatedPlaybook)

    try {
      await saveStudentPlaybook(playbook.id, { plano_acao_60_dias: reordered })
      toast({
        title: 'Ordem salva',
        description: 'A nova ordem do plano de ação foi salva com sucesso.',
      })
    } catch {
      // Reversão visual em caso de falha
      setPlaybook((prev) => (prev ? { ...prev, plano_acao_60_dias: previousActions } : prev))
      toast({
        title: 'Erro ao salvar ordem',
        description:
          'Não foi possível persistir a nova ordem das ações. A ordem anterior foi restaurada.',
        variant: 'destructive',
      })
    }
  }

  const handleDropAction = async (dropIndex: number) => {
    if (!playbook || draggedActionIndex === null || draggedActionIndex === dropIndex) return
    const previousActions = [...playbook.plano_acao_60_dias]
    const nextActions = [...playbook.plano_acao_60_dias]
    const [moved] = nextActions.splice(draggedActionIndex, 1)
    nextActions.splice(dropIndex, 0, moved)

    const reordered = nextActions.map((a, idx) => ({ ...a, order: idx + 1 }))
    const updatedPlaybook = { ...playbook, plano_acao_60_dias: reordered }
    setPlaybook(updatedPlaybook)
    setDraggedActionIndex(null)

    try {
      await saveStudentPlaybook(playbook.id, { plano_acao_60_dias: reordered })
      toast({
        title: 'Ordem salva',
        description: 'A nova ordem do plano de ação foi salva com sucesso.',
      })
    } catch {
      // Reversão visual em caso de falha
      setPlaybook((prev) => (prev ? { ...prev, plano_acao_60_dias: previousActions } : prev))
      toast({
        title: 'Erro ao salvar ordem',
        description:
          'Não foi possível persistir a nova ordem das ações. A ordem anterior foi restaurada.',
        variant: 'destructive',
      })
    }
  }

  // Reordenação de Micro-Hábitos (HTML5 DnD + botões acessíveis)
  const handleMoveHabit = async (index: number, direction: 'up' | 'down') => {
    if (!playbook) return
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    if (targetIndex < 0 || targetIndex >= playbook.micro_habitos.length) return

    const previousHabits = [...playbook.micro_habitos]
    const nextHabits = [...playbook.micro_habitos]
    const [moved] = nextHabits.splice(index, 1)
    nextHabits.splice(targetIndex, 0, moved)

    const reordered = nextHabits.map((h, idx) => ({ ...h, order: idx + 1 }))
    const updatedPlaybook = { ...playbook, micro_habitos: reordered }
    setPlaybook(updatedPlaybook)

    try {
      await saveStudentPlaybook(playbook.id, { micro_habitos: reordered })
      toast({
        title: 'Ordem salva',
        description: 'A nova ordem dos micro-hábitos foi salva com sucesso.',
      })
    } catch {
      // Reversão visual em caso de falha
      setPlaybook((prev) => (prev ? { ...prev, micro_habitos: previousHabits } : prev))
      toast({
        title: 'Erro ao salvar ordem',
        description:
          'Não foi possível persistir a nova ordem dos micro-hábitos. A ordem anterior foi restaurada.',
        variant: 'destructive',
      })
    }
  }

  const handleDropHabit = async (dropIndex: number) => {
    if (!playbook || draggedHabitIndex === null || draggedHabitIndex === dropIndex) return
    const previousHabits = [...playbook.micro_habitos]
    const nextHabits = [...playbook.micro_habitos]
    const [moved] = nextHabits.splice(draggedHabitIndex, 1)
    nextHabits.splice(dropIndex, 0, moved)

    const reordered = nextHabits.map((h, idx) => ({ ...h, order: idx + 1 }))
    const updatedPlaybook = { ...playbook, micro_habitos: reordered }
    setPlaybook(updatedPlaybook)
    setDraggedHabitIndex(null)

    try {
      await saveStudentPlaybook(playbook.id, { micro_habitos: reordered })
      toast({
        title: 'Ordem salva',
        description: 'A nova ordem dos micro-hábitos foi salva com sucesso.',
      })
    } catch {
      // Reversão visual em caso de falha
      setPlaybook((prev) => (prev ? { ...prev, micro_habitos: previousHabits } : prev))
      toast({
        title: 'Erro ao salvar ordem',
        description:
          'Não foi possível persistir a nova ordem dos micro-hábitos. A ordem anterior foi restaurada.',
        variant: 'destructive',
      })
    }
  }

  // Handlers para Módulos
  const handleAddModule = () => {
    if (!playbook) return
    const nextNum = (playbook.anotacoes_modulos.length || 0) + 1
    const newModule: PlaybookModuleNote = {
      id: `mod-${Date.now()}`,
      modulo_numero: nextNum,
      modulo_titulo: `Módulo ${nextNum}: Novo Módulo`,
      data: new Date().toLocaleDateString('pt-BR'),
      prioridade: 'Media',
      status: 'pendente',
      is_favorito: false,
      ideias_chave: ['', '', ''],
      como_aplicar_7_dias: '',
      exemplo_pratico: '',
      anotacoes_livres: '',
      conceitos_chave: '',
      insights_praticos: '',
      acao_imediata: '',
      aulas: [],
    }
    const updated = {
      ...playbook,
      anotacoes_modulos: [...playbook.anotacoes_modulos, newModule],
    }
    setPlaybook(updated)
  }

  const handleRemoveModule = (id: string) => {
    if (!playbook) return
    const updated = {
      ...playbook,
      anotacoes_modulos: playbook.anotacoes_modulos.filter((m) => m.id !== id),
    }
    setPlaybook(updated)
  }

  const handleToggleModuleFavorite = (modId: string) => {
    if (!playbook) return
    const updated = {
      ...playbook,
      anotacoes_modulos: playbook.anotacoes_modulos.map((m) =>
        m.id === modId ? { ...m, is_favorito: !m.is_favorito } : m,
      ),
    }
    setPlaybook(updated)
  }

  // Handlers para AULAS dentro do Módulo
  const handleAddLessonManual = (modId: string) => {
    if (!playbook) return
    const updatedModulos = playbook.anotacoes_modulos.map((m) => {
      if (m.id !== modId) return m
      const existingLessons = m.aulas || []
      const nextLNum = existingLessons.length + 1
      const newLesson: PlaybookLessonNote = {
        id: `les-${Date.now()}-${nextLNum}`,
        titulo: `Aula ${nextLNum}: Anotação da Aula`,
        status: 'pendente',
        ideias_chave: ['', '', ''],
        como_aplicar_7_dias: '',
        exemplo_pratico: '',
        anotacoes_livres: '',
      }
      return {
        ...m,
        aulas: [...existingLessons, newLesson],
      }
    })
    setPlaybook({ ...playbook, anotacoes_modulos: updatedModulos })
  }

  const handlePullRealLessonsForModule = (modId: string, realModuleId?: string) => {
    if (!playbook) return

    // Tenta encontrar o módulo real correspondente
    let matchedRealMod = courseStructure.modules.find((rm) => rm.id === realModuleId)
    if (!matchedRealMod) {
      // Tenta pelo índice do módulo no array
      const modIndex = playbook.anotacoes_modulos.findIndex((m) => m.id === modId)
      matchedRealMod = courseStructure.modules[modIndex] || courseStructure.modules[0]
    }

    if (!matchedRealMod || matchedRealMod.lessons.length === 0) {
      toast({
        title: 'Nenhuma aula cadastrada encontrada',
        description: 'Você pode usar o botão "Adicionar Aula" para anotar manualmente.',
      })
      return
    }

    const updatedModulos = playbook.anotacoes_modulos.map((m) => {
      if (m.id !== modId) return m
      const currentLessons = m.aulas || []
      const currentLessonIds = new Set(currentLessons.map((l) => l.aula_id || l.titulo))

      const pulled: PlaybookLessonNote[] = matchedRealMod!.lessons
        .filter((rl) => !currentLessonIds.has(rl.id) && !currentLessonIds.has(rl.title))
        .map((rl) => ({
          id: `les-real-${rl.id}`,
          aula_id: rl.id,
          titulo: rl.title,
          status: 'pendente',
          ideias_chave: ['', '', ''],
          como_aplicar_7_dias: '',
          exemplo_pratico: '',
          anotacoes_livres: '',
        }))

      if (pulled.length === 0) {
        return m
      }

      return {
        ...m,
        modulo_real_id: matchedRealMod!.id,
        aulas: [...currentLessons, ...pulled],
      }
    })

    setPlaybook({ ...playbook, anotacoes_modulos: updatedModulos })
    toast({
      title: 'Aulas vinculadas com sucesso!',
      description: `Aulas reais do módulo "${matchedRealMod.title}" foram importadas para suas anotações.`,
    })
  }

  const handleRemoveLesson = (modId: string, lessonId: string) => {
    if (!playbook) return
    const updatedModulos = playbook.anotacoes_modulos.map((m) => {
      if (m.id !== modId) return m
      return {
        ...m,
        aulas: (m.aulas || []).filter((l) => l.id !== lessonId),
      }
    })
    setPlaybook({ ...playbook, anotacoes_modulos: updatedModulos })
  }

  // Exportar PDF oficial com a marca Comunidade MudarCurso
  const handleExportPdf = () => {
    if (!playbook) return
    downloadPlaybookPdf({
      playbook,
      studentName: user?.name || 'Estudante MudarCurso',
      studentEmail: user?.email,
    })
    toast({
      title: 'PDF gerado com sucesso! 📄',
      description: 'O Playbook oficial do Método MUDAR foi baixado no formato A4.',
    })
  }

  // Exportar plano de estudos em CSV (Excel-friendly, ';' + BOM)
  const handleExportPlanCsv = () => {
    if (!playbook) return
    const courseName = playbook.dados_iniciais?.nome_curso || 'Curso'
    const rows: PlanExportRow[] = []
    for (const mod of playbook.anotacoes_modulos) {
      const aulas = mod.aulas || []
      if (aulas.length === 0) {
        rows.push({
          trilha: courseName,
          modulo: mod.modulo_titulo,
          aula: '(sem aulas anotadas)',
          status:
            mod.status === 'concluido'
              ? 'Concluída'
              : mod.status === 'em_andamento'
                ? 'Em andamento'
                : 'Pendente',
        })
      }
      for (const aula of aulas) {
        rows.push({
          trilha: courseName,
          modulo: mod.modulo_titulo,
          aula: aula.titulo,
          status:
            aula.status === 'concluido'
              ? 'Concluída'
              : aula.status === 'em_andamento'
                ? 'Em andamento'
                : 'Pendente',
        })
      }
    }
    downloadPlanCsv(rows, 'Método MUDAR')
    toast({
      title: 'Plano exportado em CSV! 📊',
      description: 'O arquivo abre direto no Excel (separador ; e acentos preservados).',
    })
  }

  // Compartilhar na Comunidade
  const handleOpenShareModal = () => {
    const courseTitle = playbook?.dados_iniciais?.nome_curso || 'Curso Profissional'
    setShareCustomNote(
      `Acabei de atualizar meu Playbook do Método MUDAR focado no curso ${courseTitle}! Rumo à execução prática e portfólio de alto nível. 🚀✨`,
    )
    setShareModalOpen(true)
  }

  const handleConfirmShareToCommunity = async () => {
    if (!playbook || !user) return
    setSharingToCommunity(true)

    try {
      // Calcula estatísticas do playbook
      const totalModules = playbook.anotacoes_modulos.length
      const completedModules = playbook.anotacoes_modulos.filter(
        (m) => m.status === 'concluido',
      ).length

      let totalLessons = 0
      let completedLessons = 0
      playbook.anotacoes_modulos.forEach((m) => {
        const aulas = m.aulas || []
        totalLessons += aulas.length
        completedLessons += aulas.filter((l) => l.status === 'concluido').length
      })

      const postTitle = `📖 Meu Playbook: ${playbook.dados_iniciais?.nome_curso || 'Método MUDAR'}`
      const postContent = `${shareCustomNote.trim()}\n\n🎯 Minha Meta: ${playbook.dados_iniciais?.minha_meta || playbook.dados_iniciais?.objetivo_principal || 'Evolução prática contínua'}\n📚 Progresso: ${completedModules}/${totalModules} módulos concluídos${totalLessons > 0 ? ` · ${completedLessons}/${totalLessons} aulas anotadas` : ''}\n\n"Conhecimento sem prática vira peso." — Método MUDAR`

      await createPost(postContent, undefined, false, {
        title: postTitle,
        post_type: 'playbook',
        playbook_summary: {
          course_name: playbook.dados_iniciais?.nome_curso || 'Método MUDAR',
          area: playbook.dados_iniciais?.area || 'Tecnologia',
          goal: playbook.dados_iniciais?.minha_meta || playbook.dados_iniciais?.objetivo_principal,
          completed_modules: completedModules,
          total_modules: totalModules,
          completed_lessons: completedLessons,
          total_lessons: totalLessons,
          playbook_id: playbook.id,
        },
      })

      // Incrementa contagem de compartilhamentos no playbook
      const newShares = (playbook.community_shares_count || 0) + 1
      const updatedPlaybook = {
        ...playbook,
        community_shares_count: newShares,
        last_shared_at: new Date().toISOString(),
      }
      setPlaybook(updatedPlaybook)
      await saveStudentPlaybook(playbook.id, {
        community_shares_count: newShares,
        last_shared_at: updatedPlaybook.last_shared_at,
      })

      setShareModalOpen(false)
      toast({
        title: 'Compartilhado no Feed com sucesso! 🚀',
        description: 'Seu playbook agora está visível para a comunidade MudarCurso.',
      })
    } catch (err) {
      console.error('Erro ao compartilhar no feed:', err)
      toast({
        title: 'Erro ao compartilhar',
        description: 'Não foi possível publicar no feed. Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setSharingToCommunity(false)
    }
  }

  // Handlers para plano de ação
  const handleAddAction = () => {
    if (!playbook) return
    const newAct: PlaybookActionItem = {
      id: `act-${Date.now()}`,
      fase: `Dias ${playbook.plano_acao_60_dias.length * 15 + 1} a ${(playbook.plano_acao_60_dias.length + 1) * 15}`,
      dias: `${playbook.plano_acao_60_dias.length * 15 + 1}–${(playbook.plano_acao_60_dias.length + 1) * 15}`,
      descricao: 'Nova meta de execução acelerada do Método MUDAR.',
      concluido: false,
    }
    setPlaybook({
      ...playbook,
      plano_acao_60_dias: [...playbook.plano_acao_60_dias, newAct],
    })
  }

  // Handlers para micro-hábitos
  const handleAddHabit = () => {
    if (!playbook) return
    const newHabit: PlaybookHabitItem = {
      id: `hab-${Date.now()}`,
      habito: 'Novo micro-hábito de alta performance',
      duracao_minutos: 10,
      frequencia: 'Diária',
      gatilho: 'Ao iniciar os estudos',
    }
    setPlaybook({
      ...playbook,
      micro_habitos: [...playbook.micro_habitos, newHabit],
    })
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf8ff] text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
        <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
      </div>
    )
  }

  if (!playbook) return null

  return (
    <div className="min-h-screen bg-[#faf8ff] text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 pb-20">
      {/* Top back navigation bar */}
      <div className="border-b border-violet-100/80 bg-white/80 backdrop-blur-md px-4 py-3 sm:px-8 dark:border-zinc-800 dark:bg-zinc-900/80 sticky top-0 z-20 print:hidden">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link
            to="/aluno"
            className="flex items-center gap-2 text-xs font-bold text-violet-700 hover:text-violet-900 dark:text-violet-400"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar para Sala do Aluno
          </Link>
          {lastSavedTime && (
            <span className="text-[11px] font-semibold text-muted-foreground">
              Salvo às {lastSavedTime}
            </span>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-8">
        {/* Barra Superior Exclusiva Admin Master */}
        {perms.isAdminMaster && (
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-violet-600/10 via-purple-600/10 to-indigo-600/10 border border-violet-200 dark:border-violet-900 shadow-xs">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-600 text-white font-black text-xs">
                MC
              </span>
              <div>
                <strong className="text-xs font-black text-foreground block">
                  Painel de Controle · Playbook do Aluno
                </strong>
                <span className="text-[11px] text-muted-foreground">
                  Modo Admin Master ativo: edições salvas aqui valem para todos os alunos e
                  sobrevivem ao F5.
                </span>
              </div>
            </div>

            <Button
              type="button"
              onClick={() => setAdminMasterEditOpen(true)}
              className="h-9 px-3.5 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-black shadow-xs gap-1.5 shrink-0 self-start sm:self-auto"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Edição Admin Master</span>
            </Button>
          </div>
        )}

        {/* TÍTULO E SUBTÍTULO COM SUPORTE A EDIÇÃO INLINE DO ADMIN MASTER */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center gap-2">
            <span className="text-violet-600 text-2xl">✨</span>
            {perms.isAdminMaster && inlineEditingKey === 'pageTitle' ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={inlineEditingValue}
                  onChange={(e) => setInlineEditingValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter')
                      void handleCommitInlineEdit('pageTitle', inlineEditingValue)
                    if (e.key === 'Escape') setInlineEditingKey(null)
                  }}
                  autoFocus
                  className="h-10 px-3 text-xl sm:text-3xl font-black rounded-lg border-2 border-violet-500 bg-background text-foreground shadow-xs focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleCommitInlineEdit('pageTitle', inlineEditingValue)}
                  className="h-10 px-3 rounded-lg bg-violet-600 text-white text-xs font-bold hover:bg-violet-700"
                >
                  Salvar
                </button>
                <button
                  type="button"
                  onClick={() => setInlineEditingKey(null)}
                  className="h-10 px-2 rounded-lg border text-xs text-muted-foreground hover:bg-muted"
                >
                  ✕
                </button>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 group">
                <h1 className="font-display text-2xl sm:text-4xl font-black text-zinc-900 dark:text-white tracking-tight">
                  {panelConfig.pageTitle || 'Playbook · Método MUDAR'}
                </h1>
                {perms.isAdminMaster && (
                  <button
                    type="button"
                    onClick={() => {
                      setInlineEditingKey('pageTitle')
                      setInlineEditingValue(panelConfig.pageTitle || 'Playbook · Método MUDAR')
                    }}
                    className="opacity-60 hover:opacity-100 transition p-1 rounded-md text-violet-600 hover:bg-violet-100 dark:hover:bg-violet-900/40"
                    title="Editar título inline (Admin Master: clique, altere e pressione Enter)"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
          </div>

          {perms.isAdminMaster && inlineEditingKey === 'pageSubtitle' ? (
            <div className="flex items-center justify-center gap-1.5 mt-2">
              <input
                type="text"
                value={inlineEditingValue}
                onChange={(e) => setInlineEditingValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter')
                    void handleCommitInlineEdit('pageSubtitle', inlineEditingValue)
                  if (e.key === 'Escape') setInlineEditingKey(null)
                }}
                autoFocus
                className="h-8 px-2.5 text-xs sm:text-sm font-medium rounded-lg border-2 border-violet-500 bg-background text-foreground max-w-lg w-full focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void handleCommitInlineEdit('pageSubtitle', inlineEditingValue)}
                className="h-8 px-2.5 rounded-lg bg-violet-600 text-white text-xs font-bold"
              >
                OK
              </button>
            </div>
          ) : (
            <p
              onClick={() => {
                if (perms.isAdminMaster) {
                  setInlineEditingKey('pageSubtitle')
                  setInlineEditingValue(panelConfig.pageSubtitle || '')
                }
              }}
              className={`mt-2 text-sm sm:text-base font-medium text-zinc-600 dark:text-zinc-300 ${
                perms.isAdminMaster ? 'cursor-pointer hover:text-foreground transition' : ''
              }`}
              title={perms.isAdminMaster ? 'Clique para editar subtítulo inline' : undefined}
            >
              {panelConfig.pageSubtitle || 'Meu plano, minhas práticas e meus próximos passos.'}
            </p>
          )}

          {/* Banner da Metodologia das 5 Etapas (configurável em app_settings) */}
          <div className="mt-4 max-w-2xl mx-auto p-3.5 rounded-xl bg-violet-50/60 dark:bg-zinc-800/60 border border-violet-100 dark:border-zinc-800 text-xs">
            <div className="flex items-center justify-center gap-1.5">
              <strong className="text-violet-900 dark:text-violet-300 font-black">
                {panelConfig.methodologyTitle || 'Metodologia das 5 Etapas (MUDAR)'}
              </strong>
              {perms.isAdminMaster && (
                <button
                  type="button"
                  onClick={() => setAdminMasterEditOpen(true)}
                  className="text-violet-600 hover:text-violet-800 p-0.5"
                  title="Editar metodologia no modal"
                >
                  <Edit2 className="h-3 w-3" />
                </button>
              )}
            </div>
            <p className="text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
              {panelConfig.methodologyDescription ||
                'Mapear, Unir, Desenvolver, Apresentar e Realizar — a jornada estruturada para transformar aprendizado em resultado prático.'}
            </p>
          </div>
        </div>

        {/* 5 TABS NUMERADAS CONFORME SCREENSHOT: 1 Mapear | 2 Unir | 3 Desenvolver | 4 Apresentar | 5 Realizar */}
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-3">
          {panelConfig.steps
            .filter((st) => st.visible || perms.isAdminMaster)
            .map((tab) => {
              const active = playbook.current_step === tab.num
              return (
                <button
                  key={tab.num}
                  type="button"
                  onClick={() => handleStepClick(tab.num as any)}
                  style={
                    active
                      ? {
                          borderColor: accentColor,
                          color: accentColor,
                        }
                      : undefined
                  }
                  className={`flex items-center justify-center rounded-xl border-2 py-3 px-4 text-xs sm:text-sm font-black transition relative ${
                    active
                      ? 'bg-white shadow-xs dark:bg-zinc-900'
                      : 'border-violet-200/60 bg-white/60 text-zinc-600 hover:border-violet-400 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-400'
                  } ${!tab.visible && perms.isAdminMaster ? 'border-dashed border-amber-400 opacity-60' : ''}`}
                  title={tab.description || tab.title}
                >
                  <span>{tab.label}</span>
                  {!tab.visible && perms.isAdminMaster && (
                    <span className="absolute -top-1.5 -right-1 text-[8px] bg-amber-500 text-white font-bold px-1 rounded-full">
                      oculto
                    </span>
                  )}
                </button>
              )
            })}
        </div>

        {/* BARRA DE AÇÕES EXATA CONFORME SCREENSHOT:
            [Editar | Visualizar] [⋮] ... [Copiar link]
            [JSON] [TXT] [Copiar] [Imprimir] [Importar] [Salvar (destaque)] */}
        <div className="mt-6 rounded-2xl border border-violet-200/80 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 print:hidden">
          {/* Linha superior */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-violet-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              {/* Toggle Editar / Visualizar */}
              <div className="inline-flex rounded-xl border border-violet-300 p-0.5 bg-violet-50/50 dark:border-zinc-700 dark:bg-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsEditMode(true)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black transition ${
                    isEditMode
                      ? 'bg-white text-violet-700 shadow-xs dark:bg-zinc-900 dark:text-white'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400'
                  }`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditMode(false)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black transition ${
                    !isEditMode
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Visualizar
                </button>
              </div>

              {/* Menu ⋮ */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex h-8 w-8 items-center justify-center rounded-xl border border-violet-200 text-zinc-600 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300">
                    <MoreVertical className="h-4 w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  className="rounded-xl border-violet-100 dark:border-zinc-800"
                >
                  <DropdownMenuItem onClick={handleCopyAll} className="text-xs font-bold">
                    <Copy className="mr-2 h-3.5 w-3.5" />
                    Copiar resumo
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handlePrint} className="text-xs font-bold">
                    <Printer className="mr-2 h-3.5 w-3.5" />
                    Imprimir limpo
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setImportModalOpen(true)}
                    className="text-xs font-bold"
                  >
                    <Upload className="mr-2 h-3.5 w-3.5" />
                    Importar JSON
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Copiar Link e Compartilhar */}
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyLink}
                className="border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 text-xs font-bold h-8"
              >
                <Link2 className="mr-1.5 h-3.5 w-3.5" />
                Copiar link
              </Button>

              <Button
                size="sm"
                onClick={handleOpenShareModal}
                className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white text-xs font-black h-8 shadow-xs"
              >
                <Share2 className="mr-1.5 h-3.5 w-3.5" />
                Compartilhar na Comunidade
                {Boolean(playbook.community_shares_count) && (
                  <Badge className="ml-1.5 bg-white/20 text-white text-[10px] px-1.5 py-0 hover:bg-white/30">
                    {playbook.community_shares_count}
                  </Badge>
                )}
              </Button>
            </div>
          </div>

          {/* Linha inferior de botões: JSON, TXT, Copiar, PDF Oficial, Imprimir, Importar, Salvar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                onClick={handleExportPlanCsv}
                aria-label="Exportar plano de estudos em CSV"
                className="border-violet-300 bg-violet-50/50 text-xs font-extrabold text-violet-700 hover:bg-violet-100 hover:text-violet-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-violet-300 h-8 shadow-2xs"
              >
                <GraduationCap className="mr-1.5 h-3.5 w-3.5 text-violet-600" />
                Exportar plano de estudos
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportTxt}
                className="border-violet-200 text-xs font-bold text-zinc-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 h-8"
              >
                <FileText className="mr-1.5 h-3.5 w-3.5 text-violet-600" />
                TXT
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyAll}
                className="border-violet-200 text-xs font-bold text-zinc-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 h-8"
              >
                <Copy className="mr-1.5 h-3.5 w-3.5 text-violet-600" />
                Copiar
              </Button>

              {/* Botão PDF com Identidade Oficial MudarCurso */}
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportPdf}
                className="border-violet-300 bg-violet-50/50 text-xs font-extrabold text-violet-700 hover:bg-violet-100 hover:text-violet-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-violet-300 h-8 shadow-2xs"
              >
                <Download className="mr-1.5 h-3.5 w-3.5 text-violet-600" />
                PDF
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleExportPlanCsv}
                aria-label="Exportar plano de estudos em CSV"
                className="border-violet-200 text-xs font-bold text-zinc-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 h-8"
              >
                <GraduationCap className="mr-1.5 h-3.5 w-3.5 text-violet-600" />
                Exportar plano de estudos
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handlePrint}
                className="border-violet-200 text-xs font-bold text-zinc-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 h-8"
              >
                <Printer className="mr-1.5 h-3.5 w-3.5 text-violet-600" />
                Imprimir
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setImportModalOpen(true)}
                className="border-violet-200 text-xs font-bold text-zinc-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 h-8"
              >
                <Upload className="mr-1.5 h-3.5 w-3.5 text-violet-600" />
                Importar
              </Button>
            </div>

            {/* Botão Salvar em Destaque Lilás/Violeta conforme screenshot */}
            <Button
              size="sm"
              onClick={() => handleSavePlaybook(false)}
              disabled={saving}
              className="bg-violet-400 hover:bg-violet-500 text-white font-black text-xs px-5 h-8 shadow-xs"
            >
              {saving ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  <Save className="mr-1.5 h-3.5 w-3.5" />
                  Salvar
                </>
              )}
            </Button>
          </div>
        </div>

        {/* ACORDEÕES EXATOS CONFORME O PRINT:
            1. 🧭 Dados Iniciais
            2. 🧠 📝 Anotações por Módulo (badge "4 módulos")
            3. 🔧 🛠 Habilidades & Ferramentas
            4. 🚀 📈 Plano de Ação Imediato (60 dias)
            5. 🔄 🔁 Rotina de Micro-Hábitos (5–15 min/dia)
            6. 💬 🪞 Reflexão Final
            7. 📌 📝 Nota que Importa */}
        <div className="mt-8 space-y-4">
          {/* 1. DADOS INICIAIS */}
          <div
            className="rounded-2xl border border-violet-100 bg-white dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden shadow-2xs"
            style={{ borderTop: `4px solid ${accentColor}` }}
          >
            <button
              type="button"
              onClick={() =>
                setOpenAccordions((prev) =>
                  prev.includes('dados-iniciais')
                    ? prev.filter((k) => k !== 'dados-iniciais')
                    : [...prev, 'dados-iniciais'],
                )
              }
              className="w-full flex items-center justify-between p-4 sm:p-5 text-left hover:bg-violet-50/40 transition"
            >
              <div className="flex items-center gap-3">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-white font-black text-sm shadow-xs"
                  style={{ backgroundColor: accentColor }}
                >
                  📖
                </span>
                <span className="font-display font-black text-base text-zinc-900 dark:text-white">
                  🧭 Dados Iniciais
                </span>
              </div>
              <ChevronDown
                className={`h-5 w-5 text-zinc-400 transition-transform ${
                  openAccordions.includes('dados-iniciais') ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openAccordions.includes('dados-iniciais') && (
              <div className="p-5 pt-0 border-t border-violet-100/60 dark:border-zinc-800 text-xs sm:text-sm space-y-4">
                {renderSectionVideoPlayer('dados-iniciais')}
                {/* Metadados do Curso: Nome do Curso, Data de Início, Carga Horária, Área */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-violet-50/40 dark:bg-zinc-800/40 p-3.5 rounded-xl border border-violet-100 dark:border-zinc-800">
                  <div>
                    <label className="font-black text-violet-800 dark:text-violet-300 text-xs block mb-1">
                      Nome do Curso
                    </label>
                    {isEditMode ? (
                      <div>
                        <Input
                          value={playbook.dados_iniciais?.nome_curso || ''}
                          onChange={(e) =>
                            setPlaybook({
                              ...playbook,
                              dados_iniciais: {
                                ...playbook.dados_iniciais,
                                nome_curso: e.target.value,
                              },
                            })
                          }
                          placeholder="Ex: Gestão em Tecnologia & Métodos"
                          className="h-8 text-xs font-semibold bg-white dark:bg-zinc-900"
                        />
                        {availableCourses.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {availableCourses.slice(0, 3).map((c) => (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => handleSelectCourse(c.title)}
                                className="min-h-[44px] sm:min-h-0 sm:h-auto text-[10px] text-violet-600 dark:text-violet-400 hover:underline"
                              >
                                {c.title.split('—')[0].trim()}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="font-extrabold text-xs text-zinc-900 dark:text-zinc-100">
                        {playbook.dados_iniciais?.nome_curso || 'Não informado'}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="font-black text-violet-800 dark:text-violet-300 text-xs block mb-1">
                      Data de Início
                    </label>
                    {isEditMode ? (
                      <Input
                        value={playbook.dados_iniciais?.data_inicio || ''}
                        onChange={(e) =>
                          setPlaybook({
                            ...playbook,
                            dados_iniciais: {
                              ...playbook.dados_iniciais,
                              data_inicio: e.target.value,
                            },
                          })
                        }
                        placeholder="dd/mm/aaaa"
                        className="h-8 text-xs font-semibold bg-white dark:bg-zinc-900"
                      />
                    ) : (
                      <p className="font-bold text-xs text-zinc-800 dark:text-zinc-200">
                        {playbook.dados_iniciais?.data_inicio || 'dd/mm/aaaa'}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="font-black text-violet-800 dark:text-violet-300 text-xs block mb-1">
                      Carga Horária
                    </label>
                    {isEditMode ? (
                      <Input
                        value={playbook.dados_iniciais?.carga_horaria || ''}
                        onChange={(e) =>
                          setPlaybook({
                            ...playbook,
                            dados_iniciais: {
                              ...playbook.dados_iniciais,
                              carga_horaria: e.target.value,
                            },
                          })
                        }
                        placeholder="Ex: 120h"
                        className="h-8 text-xs font-semibold bg-white dark:bg-zinc-900"
                      />
                    ) : (
                      <p className="font-bold text-xs text-zinc-800 dark:text-zinc-200">
                        {playbook.dados_iniciais?.carga_horaria || '—'}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="font-black text-violet-800 dark:text-violet-300 text-xs block mb-1">
                      Área Profissional
                    </label>
                    {isEditMode ? (
                      <select
                        value={playbook.dados_iniciais?.area || 'Tecnologia'}
                        onChange={(e) =>
                          setPlaybook({
                            ...playbook,
                            dados_iniciais: {
                              ...playbook.dados_iniciais,
                              area: e.target.value as PlaybookArea,
                            },
                          })
                        }
                        className="w-full h-8 px-2 rounded-md border border-input bg-white dark:bg-zinc-900 text-xs font-semibold"
                      >
                        {PLAYBOOK_AREAS.map((a) => (
                          <option key={a} value={a}>
                            {a}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <Badge className="bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300 font-extrabold text-xs">
                        {playbook.dados_iniciais?.area || 'Tecnologia'}
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Por que escolhi este curso? & Minha Meta */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-violet-100 dark:border-zinc-800 p-3 bg-violet-50/20">
                    <label className="font-extrabold text-violet-900 dark:text-violet-300 block mb-1 text-xs">
                      Por que escolhi este curso?
                    </label>
                    {isEditMode ? (
                      <Textarea
                        rows={2}
                        value={playbook.dados_iniciais?.por_que_escolhi || ''}
                        onChange={(e) =>
                          setPlaybook({
                            ...playbook,
                            dados_iniciais: {
                              ...playbook.dados_iniciais,
                              por_que_escolhi: e.target.value,
                            },
                          })
                        }
                        placeholder="O que motivou sua decisão e onde quer chegar..."
                        className="text-xs"
                      />
                    ) : (
                      <p className="text-zinc-700 dark:text-zinc-300 font-medium text-xs leading-relaxed">
                        {playbook.dados_iniciais?.por_que_escolhi || 'Não preenchido'}
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-violet-100 dark:border-zinc-800 p-3 bg-violet-50/20">
                    <label className="font-extrabold text-violet-900 dark:text-violet-300 block mb-1 text-xs">
                      Minha Meta Principal
                    </label>
                    {isEditMode ? (
                      <Textarea
                        rows={2}
                        value={playbook.dados_iniciais?.minha_meta || ''}
                        onChange={(e) =>
                          setPlaybook({
                            ...playbook,
                            dados_iniciais: {
                              ...playbook.dados_iniciais,
                              minha_meta: e.target.value,
                            },
                          })
                        }
                        placeholder="Minha meta prática e mensurável nos próximos meses..."
                        className="text-xs"
                      />
                    ) : (
                      <p className="text-zinc-700 dark:text-zinc-300 font-medium text-xs leading-relaxed">
                        {playbook.dados_iniciais?.minha_meta || 'Não preenchido'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Projeto & Proposta de Valor */}
                <div className="grid sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="font-bold text-zinc-700 dark:text-zinc-300 block mb-1 text-xs">
                      Nome do Projeto / Transição
                    </label>
                    {isEditMode ? (
                      <Input
                        value={playbook.dados_iniciais.nome_projeto}
                        onChange={(e) =>
                          setPlaybook({
                            ...playbook,
                            dados_iniciais: {
                              ...playbook.dados_iniciais,
                              nome_projeto: e.target.value,
                            },
                          })
                        }
                        className="text-xs"
                      />
                    ) : (
                      <p className="p-2.5 rounded-xl bg-violet-50/50 dark:bg-zinc-800/60 font-semibold text-zinc-800 dark:text-zinc-200 text-xs">
                        {playbook.dados_iniciais.nome_projeto}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="font-bold text-zinc-700 dark:text-zinc-300 block mb-1 text-xs">
                      Objetivo Principal do Projeto
                    </label>
                    {isEditMode ? (
                      <Input
                        value={playbook.dados_iniciais.objetivo_principal}
                        onChange={(e) =>
                          setPlaybook({
                            ...playbook,
                            dados_iniciais: {
                              ...playbook.dados_iniciais,
                              objetivo_principal: e.target.value,
                            },
                          })
                        }
                        className="text-xs"
                      />
                    ) : (
                      <p className="p-2.5 rounded-xl bg-violet-50/50 dark:bg-zinc-800/60 font-semibold text-zinc-800 dark:text-zinc-200 text-xs">
                        {playbook.dados_iniciais.objetivo_principal}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="font-bold text-zinc-700 dark:text-zinc-300 block mb-1 text-xs">
                      Público-Alvo
                    </label>
                    {isEditMode ? (
                      <Input
                        value={playbook.dados_iniciais.publico_alvo}
                        onChange={(e) =>
                          setPlaybook({
                            ...playbook,
                            dados_iniciais: {
                              ...playbook.dados_iniciais,
                              publico_alvo: e.target.value,
                            },
                          })
                        }
                        className="text-xs"
                      />
                    ) : (
                      <p className="p-2 rounded-lg bg-violet-50/50 dark:bg-zinc-800/60 font-semibold text-zinc-800 dark:text-zinc-200 text-xs">
                        {playbook.dados_iniciais.publico_alvo}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="font-bold text-zinc-700 dark:text-zinc-300 block mb-1 text-xs">
                      Dor a Resolver
                    </label>
                    {isEditMode ? (
                      <Input
                        value={playbook.dados_iniciais.dor_a_resolver}
                        onChange={(e) =>
                          setPlaybook({
                            ...playbook,
                            dados_iniciais: {
                              ...playbook.dados_iniciais,
                              dor_a_resolver: e.target.value,
                            },
                          })
                        }
                        className="text-xs"
                      />
                    ) : (
                      <p className="p-2 rounded-lg bg-violet-50/50 dark:bg-zinc-800/60 font-semibold text-zinc-800 dark:text-zinc-200 text-xs">
                        {playbook.dados_iniciais.dor_a_resolver}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="font-bold text-zinc-700 dark:text-zinc-300 block mb-1 text-xs">
                      Proposta de Valor
                    </label>
                    {isEditMode ? (
                      <Input
                        value={playbook.dados_iniciais.proposta_valor}
                        onChange={(e) =>
                          setPlaybook({
                            ...playbook,
                            dados_iniciais: {
                              ...playbook.dados_iniciais,
                              proposta_valor: e.target.value,
                            },
                          })
                        }
                        className="text-xs"
                      />
                    ) : (
                      <p className="p-2 rounded-lg bg-violet-50/50 dark:bg-zinc-800/60 font-semibold text-zinc-800 dark:text-zinc-200 text-xs">
                        {playbook.dados_iniciais.proposta_valor}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 2. ANOTAÇÕES POR MÓDULO (badge "4 módulos") */}
          <div
            className="rounded-2xl border border-violet-100 bg-white dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden shadow-2xs"
            style={{ borderTop: `4px solid ${accentColor}` }}
          >
            <button
              type="button"
              onClick={() =>
                setOpenAccordions((prev) =>
                  prev.includes('anotacoes-modulos')
                    ? prev.filter((k) => k !== 'anotacoes-modulos')
                    : [...prev, 'anotacoes-modulos'],
                )
              }
              className="w-full flex items-center justify-between p-4 sm:p-5 text-left hover:bg-violet-50/40 transition"
            >
              <div className="flex items-center gap-3">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-white font-black text-sm shadow-xs"
                  style={{ backgroundColor: accentColor }}
                >
                  🧠
                </span>
                <span className="font-display font-black text-base text-zinc-900 dark:text-white">
                  📝 Anotações por Módulo
                </span>
                <Badge
                  style={{ backgroundColor: accentColor }}
                  className="text-white font-black text-xs hover:opacity-90"
                >
                  {playbook.anotacoes_modulos.length} módulos
                </Badge>
              </div>
              <ChevronDown
                className={`h-5 w-5 text-zinc-400 transition-transform ${
                  openAccordions.includes('anotacoes-modulos') ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openAccordions.includes('anotacoes-modulos') && (
              <div className="p-5 pt-0 border-t border-violet-100/60 dark:border-zinc-800 text-xs sm:text-sm space-y-4">
                {renderSectionVideoPlayer('anotacoes-modulos')}
                {/* Tabs de Filtro: Todos / Favoritos / Atrasados */}
                <div className="flex items-center justify-between flex-wrap gap-2 pt-2">
                  <div className="inline-flex rounded-xl border border-violet-200 bg-violet-50/50 p-1 dark:border-zinc-800 dark:bg-zinc-800/60">
                    <button
                      type="button"
                      onClick={() => setModuleFilterTab('todos')}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition ${
                        moduleFilterTab === 'todos'
                          ? 'bg-white text-violet-700 shadow-2xs dark:bg-zinc-900 dark:text-white'
                          : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400'
                      }`}
                    >
                      Todos ({playbook.anotacoes_modulos.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setModuleFilterTab('favoritos')}
                      className={`flex items-center gap-1 px-3 py-1 text-xs font-bold rounded-lg transition ${
                        moduleFilterTab === 'favoritos'
                          ? 'bg-white text-violet-700 shadow-2xs dark:bg-zinc-900 dark:text-white'
                          : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400'
                      }`}
                    >
                      <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                      Favoritos ({playbook.anotacoes_modulos.filter((m) => m.is_favorito).length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setModuleFilterTab('em_andamento')}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition ${
                        moduleFilterTab === 'em_andamento'
                          ? 'bg-white text-violet-700 shadow-2xs dark:bg-zinc-900 dark:text-white'
                          : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400'
                      }`}
                    >
                      Em andamento (
                      {playbook.anotacoes_modulos.filter((m) => m.status === 'em_andamento').length}
                      )
                    </button>
                    <button
                      type="button"
                      onClick={() => setModuleFilterTab('atrasados')}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition ${
                        moduleFilterTab === 'atrasados'
                          ? 'bg-white text-violet-700 shadow-2xs dark:bg-zinc-900 dark:text-white'
                          : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400'
                      }`}
                    >
                      Atrasados / Pendentes (
                      {
                        playbook.anotacoes_modulos.filter(
                          (m) => m.status === 'pendente' || m.status === 'em_andamento',
                        ).length
                      }
                      )
                    </button>

                    {/* Filtro por prioridade (Baixa / Média / Alta) */}
                    <select
                      aria-label="Filtrar módulos por prioridade"
                      value={modulePrioridadeFilter}
                      onChange={(e) =>
                        setModulePrioridadeFilter(e.target.value as typeof modulePrioridadeFilter)
                      }
                      className="h-7 px-2 rounded-lg border border-violet-200 text-[11px] font-bold bg-white dark:border-zinc-700 dark:bg-zinc-900 ml-1"
                    >
                      <option value="todas">Todas as prioridades</option>
                      <option value="Alta">Prioridade: Alta</option>
                      <option value="Media">Prioridade: Média</option>
                      <option value="Baixa">Prioridade: Baixa</option>
                    </select>
                  </div>

                  {isEditMode && (
                    <Button
                      size="sm"
                      onClick={handleAddModule}
                      variant="outline"
                      className="border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 font-bold h-8 text-xs"
                    >
                      <Plus className="mr-1 h-3.5 w-3.5" />
                      Adicionar Módulo
                    </Button>
                  )}
                </div>

                {/* Lista de Módulos */}
                <div className="space-y-6">
                  {playbook.anotacoes_modulos.filter((mod) => {
                    if (moduleFilterTab === 'favoritos') return Boolean(mod.is_favorito)
                    if (moduleFilterTab === 'em_andamento') return mod.status === 'em_andamento'
                    if (moduleFilterTab === 'atrasados')
                      return mod.status === 'pendente' || mod.status === 'em_andamento'
                    if (modulePrioridadeFilter !== 'todas') {
                      return mod.prioridade === modulePrioridadeFilter
                    }
                    return true
                  }).length === 0 && (
                    <EmptyState
                      icon={<Star className="h-5 w-5 text-violet-500" />}
                      title="Nenhum módulo encontrado neste filtro"
                      description="Ajuste a aba de filtro (Todos, Favoritos, Em andamento, Atrasados) ou a prioridade selecionada para ver suas anotações."
                      action={
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setModuleFilterTab('todos')
                            setModulePrioridadeFilter('todas')
                          }}
                          className="border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 font-bold h-8 text-xs"
                        >
                          Limpar filtros
                        </Button>
                      }
                    />
                  )}
                  {playbook.anotacoes_modulos
                    .filter((mod) => {
                      if (moduleFilterTab === 'favoritos') return Boolean(mod.is_favorito)
                      if (moduleFilterTab === 'em_andamento') return mod.status === 'em_andamento'
                      if (moduleFilterTab === 'atrasados')
                        return mod.status === 'pendente' || mod.status === 'em_andamento'
                      if (modulePrioridadeFilter !== 'todas') {
                        return mod.prioridade === modulePrioridadeFilter
                      }
                      return true
                    })
                    .map((mod) => {
                      const modActualIndex = playbook.anotacoes_modulos.findIndex(
                        (m) => m.id === mod.id,
                      )
                      const modIdeias: [string, string, string] = [
                        (Array.isArray(mod.ideias_chave) && mod.ideias_chave[0]) ||
                          mod.conceitos_chave ||
                          '',
                        (Array.isArray(mod.ideias_chave) && mod.ideias_chave[1]) || '',
                        (Array.isArray(mod.ideias_chave) && mod.ideias_chave[2]) || '',
                      ]

                      const totalMods = playbook.anotacoes_modulos.length
                      const isDragging = draggedModuleIndex === modActualIndex

                      return (
                        <div
                          key={mod.id}
                          draggable={panelConfig.allowStudentReordering ?? true}
                          onDragStart={() => setDraggedModuleIndex(modActualIndex)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => void handleDropModule(modActualIndex)}
                          className={`rounded-2xl border-2 p-5 transition-all space-y-4 ${
                            isDragging
                              ? 'opacity-40 border-violet-400 bg-violet-50/70 dark:bg-violet-950/40 scale-[0.99]'
                              : 'border-violet-100 bg-white shadow-xs hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/80'
                          }`}
                        >
                          {/* Cabeçalho do Módulo: Alça DnD, Botões Subir/Descer, Título, Data, Prioridade, Status, Favorito, Ações */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-violet-100 dark:border-zinc-800">
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              {/* Alça GripVertical para arraste nativo com cor de destaque */}
                              {(panelConfig.allowStudentReordering ?? true) && (
                                <button
                                  type="button"
                                  style={{ color: accentColor }}
                                  className="cursor-grab active:cursor-grabbing hover:opacity-80 p-1 rounded-md shrink-0 transition"
                                  title="Arraste para reordenar módulo"
                                >
                                  <GripVertical className="h-4 w-4" />
                                </button>
                              )}

                              {/* Botões Subir / Descer (acessibilidade / touch) */}
                              <div className="inline-flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={modActualIndex === 0}
                                  onClick={() => void handleMoveModule(modActualIndex, 'up')}
                                  title="Mover módulo para cima"
                                  className="p-1 rounded-md text-zinc-400 hover:text-violet-600 disabled:opacity-25 disabled:cursor-not-allowed hover:bg-violet-50 dark:hover:bg-zinc-800"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={modActualIndex === totalMods - 1}
                                  onClick={() => void handleMoveModule(modActualIndex, 'down')}
                                  title="Mover módulo para baixo"
                                  className="p-1 rounded-md text-zinc-400 hover:text-violet-600 disabled:opacity-25 disabled:cursor-not-allowed hover:bg-violet-50 dark:hover:bg-zinc-800"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleToggleModuleFavorite(mod.id)}
                                title={
                                  mod.is_favorito ? 'Remover dos favoritos' : 'Favoritar módulo'
                                }
                                className="p-1 rounded-md text-zinc-400 hover:text-amber-500 transition shrink-0"
                              >
                                <Star
                                  className={`h-4 w-4 ${
                                    mod.is_favorito ? 'fill-amber-400 text-amber-500' : ''
                                  }`}
                                />
                              </button>

                              <span className="font-mono text-xs font-black text-violet-600 dark:text-violet-400 shrink-0">
                                #{modActualIndex + 1}
                              </span>

                              {isEditMode ? (
                                <Input
                                  value={mod.modulo_titulo}
                                  onChange={(e) => {
                                    const updated = [...playbook.anotacoes_modulos]
                                    updated[modActualIndex].modulo_titulo = e.target.value
                                    setPlaybook({ ...playbook, anotacoes_modulos: updated })
                                  }}
                                  className="font-black text-sm h-8"
                                />
                              ) : (
                                <h4 className="font-display font-black text-sm sm:text-base text-zinc-900 dark:text-white truncate">
                                  {mod.modulo_titulo}
                                </h4>
                              )}
                            </div>

                            <div className="flex items-center gap-2 flex-wrap">
                              {/* Data dd/mm/aaaa */}
                              <div className="flex items-center gap-1 text-[11px] font-bold text-zinc-500">
                                <Calendar className="h-3 w-3 text-violet-500" />
                                {isEditMode ? (
                                  <Input
                                    value={mod.data || ''}
                                    onChange={(e) => {
                                      const updated = [...playbook.anotacoes_modulos]
                                      updated[modActualIndex].data = e.target.value
                                      setPlaybook({ ...playbook, anotacoes_modulos: updated })
                                    }}
                                    placeholder="dd/mm/aaaa"
                                    className="h-7 w-24 text-[11px] p-1 font-semibold"
                                  />
                                ) : (
                                  <span>{mod.data || 'dd/mm/aaaa'}</span>
                                )}
                              </div>

                              {/* Prioridade: Baixa / Média / Alta */}
                              {isEditMode ? (
                                <select
                                  value={mod.prioridade || 'Media'}
                                  onChange={(e) => {
                                    const updated = [...playbook.anotacoes_modulos]
                                    updated[modActualIndex].prioridade = e.target.value as any
                                    setPlaybook({ ...playbook, anotacoes_modulos: updated })
                                  }}
                                  className="h-7 px-2 rounded-md border text-[11px] font-bold bg-white dark:bg-zinc-800"
                                >
                                  <option value="Baixa">Prioridade: Baixa</option>
                                  <option value="Media">Prioridade: Média</option>
                                  <option value="Alta">Prioridade: Alta</option>
                                </select>
                              ) : (
                                <Badge
                                  className={`text-[10px] font-bold ${
                                    mod.prioridade === 'Alta'
                                      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                                      : mod.prioridade === 'Media'
                                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                        : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                                  }`}
                                >
                                  {mod.prioridade || 'Média'}
                                </Badge>
                              )}

                              {/* Status: Pendente / Em andamento / Concluído */}
                              {isEditMode ? (
                                <select
                                  value={mod.status || 'pendente'}
                                  onChange={(e) => {
                                    const updated = [...playbook.anotacoes_modulos]
                                    updated[modActualIndex].status = e.target.value as any
                                    setPlaybook({ ...playbook, anotacoes_modulos: updated })
                                  }}
                                  className="h-7 px-2 rounded-md border text-[11px] font-bold bg-white dark:bg-zinc-800"
                                >
                                  <option value="pendente">Pendente</option>
                                  <option value="em_andamento">Em andamento</option>
                                  <option value="concluido">✓ Concluído</option>
                                </select>
                              ) : (
                                <Badge
                                  className={`text-[10px] font-extrabold ${
                                    mod.status === 'concluido'
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                      : mod.status === 'em_andamento'
                                        ? 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300'
                                        : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                                  }`}
                                >
                                  {mod.status === 'concluido'
                                    ? '✓ Concluído'
                                    : mod.status === 'em_andamento'
                                      ? '⏳ Em andamento'
                                      : 'Pendente'}
                                </Badge>
                              )}

                              {isEditMode && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveModule(mod.id)}
                                  className="text-zinc-400 hover:text-red-500 p-1"
                                  title="Remover módulo"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Seção 1 do Módulo: 3 Ideias-chave que não posso esquecer */}
                          <div>
                            <span className="font-extrabold text-violet-800 dark:text-violet-300 text-xs block mb-1.5">
                              💡 3 ideias-chave que não posso esquecer
                            </span>
                            <div className="grid sm:grid-cols-3 gap-2">
                              {[0, 1, 2].map((idxNum) => (
                                <div key={idxNum} className="space-y-1">
                                  <span className="text-[10px] font-bold text-zinc-400">
                                    Ideia {idxNum + 1}
                                  </span>
                                  {isEditMode ? (
                                    <Input
                                      value={modIdeias[idxNum] || ''}
                                      onChange={(e) => {
                                        const updated = [...playbook.anotacoes_modulos]
                                        const currentIdeias = [...modIdeias]
                                        currentIdeias[idxNum] = e.target.value
                                        updated[modActualIndex].ideias_chave = currentIdeias
                                        if (idxNum === 0) {
                                          updated[modActualIndex].conceitos_chave = e.target.value
                                        }
                                        setPlaybook({ ...playbook, anotacoes_modulos: updated })
                                      }}
                                      placeholder={`Ideia ${idxNum + 1}...`}
                                      className="text-xs h-8"
                                    />
                                  ) : (
                                    <p className="p-2 rounded-lg bg-violet-50/40 dark:bg-zinc-800/50 text-xs text-zinc-800 dark:text-zinc-200 font-medium min-h-[32px]">
                                      {modIdeias[idxNum] || '—'}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Seção 2 do Módulo: Aplicação 7 dias & Exemplo Prático */}
                          <div className="grid sm:grid-cols-2 gap-3">
                            <div>
                              <span className="font-extrabold text-violet-800 dark:text-violet-300 text-xs block mb-1">
                                🎯 Como vou aplicar isso nos próximos 7 dias
                              </span>
                              {isEditMode ? (
                                <Textarea
                                  rows={2}
                                  value={mod.como_aplicar_7_dias || mod.acao_imediata || ''}
                                  onChange={(e) => {
                                    const updated = [...playbook.anotacoes_modulos]
                                    updated[modActualIndex].como_aplicar_7_dias = e.target.value
                                    updated[modActualIndex].acao_imediata = e.target.value
                                    setPlaybook({ ...playbook, anotacoes_modulos: updated })
                                  }}
                                  placeholder="Meta prática de execução semanal..."
                                  className="text-xs"
                                />
                              ) : (
                                <p className="p-2.5 rounded-lg bg-violet-50/30 dark:bg-zinc-800/40 text-xs text-zinc-700 dark:text-zinc-300 font-medium min-h-[50px]">
                                  {mod.como_aplicar_7_dias || mod.acao_imediata || '—'}
                                </p>
                              )}
                            </div>

                            <div>
                              <span className="font-extrabold text-violet-800 dark:text-violet-300 text-xs block mb-1">
                                🛠 Exemplo prático que quero criar
                              </span>
                              {isEditMode ? (
                                <Textarea
                                  rows={2}
                                  value={mod.exemplo_pratico || mod.insights_praticos || ''}
                                  onChange={(e) => {
                                    const updated = [...playbook.anotacoes_modulos]
                                    updated[modActualIndex].exemplo_pratico = e.target.value
                                    updated[modActualIndex].insights_praticos = e.target.value
                                    setPlaybook({ ...playbook, anotacoes_modulos: updated })
                                  }}
                                  placeholder="Case, documento, código ou entrega física..."
                                  className="text-xs"
                                />
                              ) : (
                                <p className="p-2.5 rounded-lg bg-violet-50/30 dark:bg-zinc-800/40 text-xs text-zinc-700 dark:text-zinc-300 font-medium min-h-[50px]">
                                  {mod.exemplo_pratico || mod.insights_praticos || '—'}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Seção 3 do Módulo: Anotações Livres */}
                          <div>
                            <span className="font-extrabold text-violet-800 dark:text-violet-300 text-xs block mb-1">
                              📝 Anotações livres do módulo
                            </span>
                            {isEditMode ? (
                              <Textarea
                                rows={2}
                                value={mod.anotacoes_livres || ''}
                                onChange={(e) => {
                                  const updated = [...playbook.anotacoes_modulos]
                                  updated[modActualIndex].anotacoes_livres = e.target.value
                                  setPlaybook({ ...playbook, anotacoes_modulos: updated })
                                }}
                                placeholder="Dúvidas, reflexões ou detalhes complementares..."
                                className="text-xs"
                              />
                            ) : (
                              <p className="p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-800/30 text-xs text-zinc-600 dark:text-zinc-400 font-medium">
                                {mod.anotacoes_livres || 'Nenhuma anotação livre registrada.'}
                              </p>
                            )}
                          </div>

                          {/* SUB-NÍVEL POR AULA (PLAYBOOK EDITÁVEL POR AULA) */}
                          <div className="pt-3 border-t border-dashed border-violet-200 dark:border-zinc-800">
                            <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
                              <div className="flex items-center gap-2">
                                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-600 text-white font-black text-xs">
                                  📚
                                </span>
                                <h5 className="font-extrabold text-xs text-zinc-900 dark:text-zinc-100">
                                  Aulas deste Módulo ({(mod.aulas || []).length} aulas anotadas)
                                </h5>
                              </div>

                              <div className="flex items-center gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    handlePullRealLessonsForModule(mod.id, mod.modulo_real_id)
                                  }
                                  className="h-7 text-[11px] font-bold border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300"
                                >
                                  <GraduationCap className="mr-1 h-3 w-3" />
                                  Puxar aulas reais do módulo
                                </Button>

                                <Button
                                  type="button"
                                  size="sm"
                                  onClick={() => handleAddLessonManual(mod.id)}
                                  className="h-7 text-[11px] font-black bg-violet-600 hover:bg-violet-700 text-white"
                                >
                                  <Plus className="mr-1 h-3 w-3" />
                                  Adicionar Aula
                                </Button>
                              </div>
                            </div>

                            {/* Lista de Aulas dentro do Módulo */}
                            {(mod.aulas || []).length === 0 ? (
                              <div className="rounded-xl border border-dashed border-violet-200 p-4 text-center dark:border-zinc-800 bg-violet-50/20">
                                <p className="text-xs text-muted-foreground">
                                  Nenhuma aula anotada neste módulo ainda. Clique em "Adicionar
                                  Aula" para preencher suas anotações aula por aula, ou use "Puxar
                                  aulas reais" para carregar a grade do curso.
                                </p>
                              </div>
                            ) : (
                              <div className="space-y-3">
                                {(mod.aulas || []).map((aula, aIdx) => {
                                  const aulaIdeias: [string, string, string] = [
                                    (Array.isArray(aula.ideias_chave) && aula.ideias_chave[0]) ||
                                      '',
                                    (Array.isArray(aula.ideias_chave) && aula.ideias_chave[1]) ||
                                      '',
                                    (Array.isArray(aula.ideias_chave) && aula.ideias_chave[2]) ||
                                      '',
                                  ]

                                  return (
                                    <div
                                      key={aula.id}
                                      className="rounded-xl border border-violet-200/80 bg-violet-50/25 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/40 space-y-3"
                                    >
                                      {/* Topo da Aula: Título, Status e Remover */}
                                      <div className="flex items-center justify-between gap-2 flex-wrap">
                                        <div className="flex items-center gap-2 flex-1 min-w-0">
                                          <span className="text-xs font-black text-violet-700 dark:text-violet-400 shrink-0">
                                            Aula {aIdx + 1}
                                          </span>
                                          {isEditMode ? (
                                            <Input
                                              value={aula.titulo}
                                              onChange={(e) => {
                                                const updated = [...playbook.anotacoes_modulos]
                                                const currentAulas = [
                                                  ...(updated[modActualIndex].aulas || []),
                                                ]
                                                currentAulas[aIdx].titulo = e.target.value
                                                updated[modActualIndex].aulas = currentAulas
                                                setPlaybook({
                                                  ...playbook,
                                                  anotacoes_modulos: updated,
                                                })
                                              }}
                                              placeholder="Nome da aula..."
                                              className="h-7 text-xs font-bold"
                                            />
                                          ) : (
                                            <span className="font-bold text-xs text-zinc-900 dark:text-zinc-100 truncate">
                                              {aula.titulo}
                                            </span>
                                          )}
                                        </div>

                                        <div className="flex items-center gap-2">
                                          {/* Status da Aula: Pendente, Em andamento, Concluído */}
                                          <select
                                            value={aula.status || 'pendente'}
                                            onChange={(e) => {
                                              const updated = [...playbook.anotacoes_modulos]
                                              const currentAulas = [
                                                ...(updated[modActualIndex].aulas || []),
                                              ]
                                              currentAulas[aIdx].status = e.target
                                                .value as PlaybookLessonStatus
                                              updated[modActualIndex].aulas = currentAulas
                                              setPlaybook({
                                                ...playbook,
                                                anotacoes_modulos: updated,
                                              })
                                            }}
                                            className="h-6 px-2 rounded-md border text-[10px] font-bold bg-white dark:bg-zinc-800"
                                          >
                                            <option value="pendente">Pendente</option>
                                            <option value="em_andamento">Em andamento</option>
                                            <option value="concluido">✓ Concluído</option>
                                          </select>

                                          <button
                                            type="button"
                                            onClick={() => handleRemoveLesson(mod.id, aula.id)}
                                            className="text-zinc-400 hover:text-red-500 p-1"
                                            title="Excluir aula"
                                          >
                                            <Trash2 className="h-3.5 w-3.5" />
                                          </button>
                                        </div>
                                      </div>

                                      {/* 3 Ideias-chave da Aula */}
                                      <div>
                                        <span className="text-[11px] font-extrabold text-violet-900 dark:text-violet-300 block mb-1">
                                          💡 3 ideias-chave desta aula:
                                        </span>
                                        <div className="grid sm:grid-cols-3 gap-2">
                                          {[0, 1, 2].map((idLNum) => (
                                            <Input
                                              key={idLNum}
                                              value={aulaIdeias[idLNum] || ''}
                                              onChange={(e) => {
                                                const updated = [...playbook.anotacoes_modulos]
                                                const currentAulas = [
                                                  ...(updated[modActualIndex].aulas || []),
                                                ]
                                                const currentIdeias = [...aulaIdeias]
                                                currentIdeias[idLNum] = e.target.value
                                                currentAulas[aIdx].ideias_chave = currentIdeias
                                                updated[modActualIndex].aulas = currentAulas
                                                setPlaybook({
                                                  ...playbook,
                                                  anotacoes_modulos: updated,
                                                })
                                              }}
                                              placeholder={`Ideia ${idLNum + 1}...`}
                                              className="h-7 text-xs bg-white dark:bg-zinc-900"
                                            />
                                          ))}
                                        </div>
                                      </div>

                                      {/* Aplicação 7 dias e Exemplo Prático da Aula */}
                                      <div className="grid sm:grid-cols-2 gap-2">
                                        <div>
                                          <span className="text-[10px] font-bold text-zinc-600 dark:text-zinc-400 block mb-1">
                                            Como vou aplicar nos próximos 7 dias:
                                          </span>
                                          <Input
                                            value={aula.como_aplicar_7_dias || ''}
                                            onChange={(e) => {
                                              const updated = [...playbook.anotacoes_modulos]
                                              const currentAulas = [
                                                ...(updated[modActualIndex].aulas || []),
                                              ]
                                              currentAulas[aIdx].como_aplicar_7_dias =
                                                e.target.value
                                              updated[modActualIndex].aulas = currentAulas
                                              setPlaybook({
                                                ...playbook,
                                                anotacoes_modulos: updated,
                                              })
                                            }}
                                            placeholder="Aplicação prática da aula..."
                                            className="h-7 text-xs bg-white dark:bg-zinc-900"
                                          />
                                        </div>

                                        <div>
                                          <span className="text-[10px] font-bold text-zinc-600 dark:text-zinc-400 block mb-1">
                                            Exemplo prático:
                                          </span>
                                          <Input
                                            value={aula.exemplo_pratico || ''}
                                            onChange={(e) => {
                                              const updated = [...playbook.anotacoes_modulos]
                                              const currentAulas = [
                                                ...(updated[modActualIndex].aulas || []),
                                              ]
                                              currentAulas[aIdx].exemplo_pratico = e.target.value
                                              updated[modActualIndex].aulas = currentAulas
                                              setPlaybook({
                                                ...playbook,
                                                anotacoes_modulos: updated,
                                              })
                                            }}
                                            placeholder="Exemplo ou exercício que quero criar..."
                                            className="h-7 text-xs bg-white dark:bg-zinc-900"
                                          />
                                        </div>
                                      </div>

                                      {/* Anotações Livres da Aula */}
                                      <div>
                                        <span className="text-[10px] font-bold text-zinc-600 dark:text-zinc-400 block mb-1">
                                          Anotações livres:
                                        </span>
                                        <Textarea
                                          rows={2}
                                          value={aula.anotacoes_livres || ''}
                                          onChange={(e) => {
                                            const updated = [...playbook.anotacoes_modulos]
                                            const currentAulas = [
                                              ...(updated[modActualIndex].aulas || []),
                                            ]
                                            currentAulas[aIdx].anotacoes_livres = e.target.value
                                            updated[modActualIndex].aulas = currentAulas
                                            setPlaybook({ ...playbook, anotacoes_modulos: updated })
                                          }}
                                          placeholder="Resumo, dúvidas ou insights livres desta aula..."
                                          className="text-xs bg-white dark:bg-zinc-900"
                                        />
                                      </div>
                                    </div>
                                  )
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                </div>
              </div>
            )}
          </div>

          {/* 3. HABILIDADES & FERRAMENTAS */}
          <div
            className="rounded-2xl border border-violet-100 bg-white dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden shadow-2xs"
            style={{ borderTop: `4px solid ${accentColor}` }}
          >
            <button
              type="button"
              onClick={() =>
                setOpenAccordions((prev) =>
                  prev.includes('habilidades-ferramentas')
                    ? prev.filter((k) => k !== 'habilidades-ferramentas')
                    : [...prev, 'habilidades-ferramentas'],
                )
              }
              className="w-full flex items-center justify-between p-4 sm:p-5 text-left hover:bg-violet-50/40 transition"
            >
              <div className="flex items-center gap-3">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-white font-black text-sm shadow-xs"
                  style={{ backgroundColor: accentColor }}
                >
                  🔧
                </span>
                <span className="font-display font-black text-base text-zinc-900 dark:text-white">
                  🛠 Habilidades & Ferramentas
                </span>
              </div>
              <ChevronDown
                className={`h-5 w-5 text-zinc-400 transition-transform ${
                  openAccordions.includes('habilidades-ferramentas') ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openAccordions.includes('habilidades-ferramentas') && (
              <div className="p-5 pt-0 border-t border-violet-100/60 dark:border-zinc-800 text-xs sm:text-sm space-y-4">
                {renderSectionVideoPlayer('habilidades-ferramentas')}
                <div className="grid sm:grid-cols-3 gap-4">
                  {/* Técnicas */}
                  <div className="rounded-xl border border-violet-100 bg-violet-50/20 p-4 dark:border-zinc-800">
                    <h5 className="font-black text-violet-800 dark:text-violet-300 mb-2">
                      Habilidades Técnicas
                    </h5>
                    <ul className="space-y-1.5 list-disc list-inside text-zinc-700 dark:text-zinc-300 font-medium">
                      {playbook.habilidades_ferramentas.tecnicas.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Comportamentais */}
                  <div className="rounded-xl border border-violet-100 bg-violet-50/20 p-4 dark:border-zinc-800">
                    <h5 className="font-black text-violet-800 dark:text-violet-300 mb-2">
                      Comportamentais
                    </h5>
                    <ul className="space-y-1.5 list-disc list-inside text-zinc-700 dark:text-zinc-300 font-medium">
                      {playbook.habilidades_ferramentas.comportamentais.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Ferramentas Digitais */}
                  <div className="rounded-xl border border-violet-100 bg-violet-50/20 p-4 dark:border-zinc-800">
                    <h5 className="font-black text-violet-800 dark:text-violet-300 mb-2">
                      Ferramentas Digitais
                    </h5>
                    <ul className="space-y-1.5 list-disc list-inside text-zinc-700 dark:text-zinc-300 font-medium">
                      {playbook.habilidades_ferramentas.ferramentas_digitais.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 4. PLANO DE AÇÃO IMEDIATO (60 DIAS) */}
          <div
            className="rounded-2xl border border-violet-100 bg-white dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden shadow-2xs"
            style={{ borderTop: `4px solid ${accentColor}` }}
          >
            <button
              type="button"
              onClick={() =>
                setOpenAccordions((prev) =>
                  prev.includes('plano-acao')
                    ? prev.filter((k) => k !== 'plano-acao')
                    : [...prev, 'plano-acao'],
                )
              }
              className="w-full flex items-center justify-between p-4 sm:p-5 text-left hover:bg-violet-50/40 transition"
            >
              <div className="flex items-center gap-3">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-white font-black text-sm shadow-xs"
                  style={{ backgroundColor: accentColor }}
                >
                  🚀
                </span>
                <span className="font-display font-black text-base text-zinc-900 dark:text-white">
                  📈 Plano de Ação Imediato (60 dias)
                </span>
              </div>
              <ChevronDown
                className={`h-5 w-5 text-zinc-400 transition-transform ${
                  openAccordions.includes('plano-acao') ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openAccordions.includes('plano-acao') && (
              <div className="p-5 pt-0 border-t border-violet-100/60 dark:border-zinc-800 text-xs sm:text-sm space-y-3">
                {renderSectionVideoPlayer('plano-acao')}
                {playbook.plano_acao_60_dias.map((action, idx) => {
                  const totalActions = playbook.plano_acao_60_dias.length
                  const isDragging = draggedActionIndex === idx

                  return (
                    <div
                      key={action.id}
                      draggable={panelConfig.allowStudentReordering ?? true}
                      onDragStart={() => setDraggedActionIndex(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => void handleDropAction(idx)}
                      className={`flex items-center justify-between rounded-xl border p-3.5 transition-all ${
                        isDragging
                          ? 'opacity-40 border-violet-400 bg-violet-100/60 dark:bg-violet-950/40 scale-[0.99]'
                          : 'border-violet-100 bg-violet-50/30 hover:border-violet-300 hover:shadow-xs dark:border-zinc-800 dark:bg-zinc-900/40'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 flex-1 min-w-0 pr-3">
                        {/* Alça DnD com cor de destaque */}
                        {(panelConfig.allowStudentReordering ?? true) && (
                          <button
                            type="button"
                            style={{ color: accentColor }}
                            className="cursor-grab active:cursor-grabbing hover:opacity-80 p-0.5 rounded transition shrink-0"
                            title="Arraste para reordenar meta do plano"
                          >
                            <GripVertical className="h-4 w-4" />
                          </button>
                        )}

                        {/* Botões Subir/Descer acessíveis */}
                        <div className="inline-flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => void handleMoveAction(idx, 'up')}
                            title="Mover para cima"
                            className="p-0.5 rounded text-zinc-400 hover:text-violet-600 disabled:opacity-25 disabled:cursor-not-allowed"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === totalActions - 1}
                            onClick={() => void handleMoveAction(idx, 'down')}
                            title="Mover para baixo"
                            className="p-0.5 rounded text-zinc-400 hover:text-violet-600 disabled:opacity-25 disabled:cursor-not-allowed"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const updated = [...playbook.plano_acao_60_dias]
                            updated[idx].concluido = !updated[idx].concluido
                            setPlaybook({ ...playbook, plano_acao_60_dias: updated })
                          }}
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                            action.concluido
                              ? 'bg-emerald-500 border-emerald-500 text-white'
                              : 'border-zinc-300 dark:border-zinc-700'
                          }`}
                        >
                          {action.concluido && <Check className="h-3.5 w-3.5" />}
                        </button>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-black text-violet-600 dark:text-violet-400">
                              #{idx + 1}
                            </span>
                            <span className="text-[11px] font-black uppercase text-violet-700 dark:text-violet-400 block truncate">
                              {action.fase}
                            </span>
                          </div>
                          {isEditMode ? (
                            <Input
                              value={action.descricao}
                              onChange={(e) => {
                                const updated = [...playbook.plano_acao_60_dias]
                                updated[idx].descricao = e.target.value
                                setPlaybook({ ...playbook, plano_acao_60_dias: updated })
                              }}
                              className="text-xs font-semibold mt-1"
                            />
                          ) : (
                            <p
                              className={`font-semibold text-xs text-zinc-800 dark:text-zinc-200 mt-0.5 ${
                                action.concluido ? 'line-through text-zinc-400' : ''
                              }`}
                            >
                              {action.descricao}
                            </p>
                          )}
                        </div>
                      </div>

                      <Badge
                        className={`text-[10px] font-bold shrink-0 ${
                          action.concluido
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                        }`}
                      >
                        {action.concluido ? 'Concluído' : 'Pendente'}
                      </Badge>
                    </div>
                  )
                })}

                {isEditMode && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleAddAction}
                    className="w-full border-dashed border-violet-300 text-violet-700 hover:bg-violet-50 font-bold"
                  >
                    <Plus className="mr-1.5 h-4 w-4" />
                    Adicionar Ação
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* 5. ROTINA DE MICRO-HÁBITOS (5–15 MIN/DIA) */}
          <div
            className="rounded-2xl border border-violet-100 bg-white dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden shadow-2xs"
            style={{ borderTop: `4px solid ${accentColor}` }}
          >
            <button
              type="button"
              onClick={() =>
                setOpenAccordions((prev) =>
                  prev.includes('micro-habitos')
                    ? prev.filter((k) => k !== 'micro-habitos')
                    : [...prev, 'micro-habitos'],
                )
              }
              className="w-full flex items-center justify-between p-4 sm:p-5 text-left hover:bg-violet-50/40 transition"
            >
              <div className="flex items-center gap-3">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-white font-black text-sm shadow-xs"
                  style={{ backgroundColor: accentColor }}
                >
                  🔄
                </span>
                <span className="font-display font-black text-base text-zinc-900 dark:text-white">
                  🔁 Rotina de Micro-Hábitos (5–15 min/dia)
                </span>
              </div>
              <ChevronDown
                className={`h-5 w-5 text-zinc-400 transition-transform ${
                  openAccordions.includes('micro-habitos') ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openAccordions.includes('micro-habitos') && (
              <div className="p-5 pt-0 border-t border-violet-100/60 dark:border-zinc-800 text-xs sm:text-sm space-y-3">
                {renderSectionVideoPlayer('micro-habitos')}
                <div className="grid sm:grid-cols-2 gap-3">
                  {playbook.micro_habitos.map((habit, idx) => {
                    const totalHabits = playbook.micro_habitos.length
                    const isDragging = draggedHabitIndex === idx

                    return (
                      <div
                        key={habit.id}
                        draggable={panelConfig.allowStudentReordering ?? true}
                        onDragStart={() => setDraggedHabitIndex(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => void handleDropHabit(idx)}
                        className={`rounded-xl border p-3.5 transition-all ${
                          isDragging
                            ? 'opacity-40 border-violet-400 bg-violet-100/60 dark:bg-violet-950/40 scale-[0.99]'
                            : 'border-violet-100 bg-violet-50/30 hover:border-violet-300 hover:shadow-xs dark:border-zinc-800 dark:bg-zinc-900/40'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-bold text-violet-700 dark:text-violet-400 mb-1.5">
                          <div className="flex items-center gap-1.5">
                            {/* Alça DnD com cor de destaque */}
                            {(panelConfig.allowStudentReordering ?? true) && (
                              <button
                                type="button"
                                style={{ color: accentColor }}
                                className="cursor-grab active:cursor-grabbing hover:opacity-80 p-0.5 rounded transition"
                                title="Arraste para reordenar micro-hábito"
                              >
                                <GripVertical className="h-3.5 w-3.5" />
                              </button>
                            )}

                            {/* Botões Subir/Descer */}
                            <div className="inline-flex items-center gap-0.5">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => void handleMoveHabit(idx, 'up')}
                                title="Mover para cima"
                                className="p-0.5 rounded text-zinc-400 hover:text-violet-600 disabled:opacity-25 disabled:cursor-not-allowed"
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === totalHabits - 1}
                                onClick={() => void handleMoveHabit(idx, 'down')}
                                title="Mover para baixo"
                                className="p-0.5 rounded text-zinc-400 hover:text-violet-600 disabled:opacity-25 disabled:cursor-not-allowed"
                              >
                                <ArrowDown className="h-3 w-3" />
                              </button>
                            </div>

                            <span className="font-mono text-[10px] font-black">#{idx + 1}</span>
                            <span>{habit.frequencia}</span>
                          </div>
                          <Badge variant="outline" className="text-[10px] font-bold">
                            {habit.duracao_minutos} min
                          </Badge>
                        </div>

                        {isEditMode ? (
                          <div className="space-y-2 mt-2">
                            <Input
                              value={habit.habito}
                              onChange={(e) => {
                                const updated = [...playbook.micro_habitos]
                                updated[idx].habito = e.target.value
                                setPlaybook({ ...playbook, micro_habitos: updated })
                              }}
                              className="text-xs"
                            />
                            <Input
                              placeholder="Gatilho"
                              value={habit.gatilho}
                              onChange={(e) => {
                                const updated = [...playbook.micro_habitos]
                                updated[idx].gatilho = e.target.value
                                setPlaybook({ ...playbook, micro_habitos: updated })
                              }}
                              className="text-xs"
                            />
                          </div>
                        ) : (
                          <div>
                            <p className="font-extrabold text-xs text-zinc-900 dark:text-zinc-100">
                              {habit.habito}
                            </p>
                            <p className="text-[11px] text-zinc-500 mt-1">
                              Gatilho: {habit.gatilho}
                            </p>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>

                {isEditMode && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleAddHabit}
                    className="w-full border-dashed border-violet-300 text-violet-700 hover:bg-violet-50 font-bold"
                  >
                    <Plus className="mr-1.5 h-4 w-4" />
                    Adicionar Micro-Hábito
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* 6. REFLEXÃO FINAL */}
          <div
            className="rounded-2xl border border-violet-100 bg-white dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden shadow-2xs"
            style={{ borderTop: `4px solid ${accentColor}` }}
          >
            <button
              type="button"
              onClick={() =>
                setOpenAccordions((prev) =>
                  prev.includes('reflexao-final')
                    ? prev.filter((k) => k !== 'reflexao-final')
                    : [...prev, 'reflexao-final'],
                )
              }
              className="w-full flex items-center justify-between p-4 sm:p-5 text-left hover:bg-violet-50/40 transition"
            >
              <div className="flex items-center gap-3">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-white font-black text-sm shadow-xs"
                  style={{ backgroundColor: accentColor }}
                >
                  💬
                </span>
                <span className="font-display font-black text-base text-zinc-900 dark:text-white">
                  🪞 Reflexão Final
                </span>
              </div>
              <ChevronDown
                className={`h-5 w-5 text-zinc-400 transition-transform ${
                  openAccordions.includes('reflexao-final') ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openAccordions.includes('reflexao-final') && (
              <div className="p-5 pt-0 border-t border-violet-100/60 dark:border-zinc-800 text-xs sm:text-sm space-y-4">
                {renderSectionVideoPlayer('reflexao-final')}
                {/* 4 campos estruturados de Reflexão Final */}
                <div className="grid sm:grid-cols-2 gap-3 pt-2">
                  <div className="rounded-xl border border-violet-100 bg-violet-50/30 p-3.5 dark:border-zinc-800">
                    <label className="font-extrabold text-violet-800 dark:text-violet-300 text-xs block mb-1">
                      1. O maior aprendizado que levo desta jornada
                    </label>
                    {isEditMode ? (
                      <Textarea
                        rows={2}
                        value={playbook.reflexao_final || ''}
                        onChange={(e) =>
                          setPlaybook({ ...playbook, reflexao_final: e.target.value })
                        }
                        placeholder="Qual insight mudou sua perspectiva profissional..."
                        className="text-xs"
                      />
                    ) : (
                      <p className="text-xs text-zinc-700 dark:text-zinc-300 font-medium">
                        {playbook.reflexao_final || 'Não preenchido'}
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-violet-100 bg-violet-50/30 p-3.5 dark:border-zinc-800">
                    <label className="font-extrabold text-violet-800 dark:text-violet-300 text-xs block mb-1">
                      2. Minha principal mudança de postura/comportamento
                    </label>
                    {isEditMode ? (
                      <Textarea
                        rows={2}
                        value={playbook.dados_iniciais?.por_que_escolhi ? undefined : ''}
                        defaultValue="Foco na execução prática diária, abandonando a paralisia por excesso de teoria."
                        className="text-xs"
                      />
                    ) : (
                      <p className="text-xs text-zinc-700 dark:text-zinc-300 font-medium">
                        Foco na execução prática diária, abandonando a paralisia por excesso de
                        teoria.
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-violet-100 bg-violet-50/30 p-3.5 dark:border-zinc-800">
                    <label className="font-extrabold text-violet-800 dark:text-violet-300 text-xs block mb-1">
                      3. O projeto ou entrega do qual mais me orgulho
                    </label>
                    {isEditMode ? (
                      <Input
                        defaultValue="Case real estruturado e validado com o Método MUDAR."
                        className="text-xs h-8"
                      />
                    ) : (
                      <p className="text-xs text-zinc-700 dark:text-zinc-300 font-medium">
                        Case real estruturado e validado com o Método MUDAR.
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-violet-100 bg-violet-50/30 p-3.5 dark:border-zinc-800">
                    <label className="font-extrabold text-violet-800 dark:text-violet-300 text-xs block mb-1">
                      4. Meu compromisso nos próximos 90 dias
                    </label>
                    {isEditMode ? (
                      <Input
                        defaultValue="Manter o ritmo dos micro-hábitos e aplicar para 5 novas oportunidades ou clientes."
                        className="text-xs h-8"
                      />
                    ) : (
                      <p className="text-xs text-zinc-700 dark:text-zinc-300 font-medium">
                        Manter o ritmo dos micro-hábitos e aplicar para 5 novas oportunidades ou
                        clientes.
                      </p>
                    )}
                  </div>
                </div>

                {!isEditMode && playbook.reflexao_final && (
                  <blockquote className="p-4 rounded-xl bg-violet-50/50 dark:bg-zinc-800/60 border-l-4 border-violet-600 text-zinc-700 dark:text-zinc-300 font-medium italic leading-relaxed">
                    "{playbook.reflexao_final}"
                  </blockquote>
                )}
              </div>
            )}
          </div>

          {/* 7. NOTA QUE IMPORTA (CARD DESTACADO COM ACCENT COLOR CONFORME SCREENSHOT) */}
          <div
            className="rounded-2xl border-2 border-violet-300 bg-violet-50/70 p-5 dark:border-violet-900 dark:bg-violet-950/40 shadow-xs"
            style={{ borderTop: `4px solid ${accentColor}` }}
          >
            {renderSectionVideoPlayer('nota-importa')}
            <div className="flex items-center gap-2 mb-2">
              <span style={{ color: accentColor }}>📌</span>
              <h3
                className="font-display font-black text-base text-zinc-900 dark:text-white"
                style={{ color: accentColor }}
              >
                Nota que Importa
              </h3>
            </div>

            {isEditMode ? (
              <Textarea
                rows={3}
                value={playbook.nota_importa}
                onChange={(e) => setPlaybook({ ...playbook, nota_importa: e.target.value })}
                className="bg-white dark:bg-zinc-900 text-xs font-semibold"
              />
            ) : (
              <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 font-medium leading-relaxed">
                {playbook.nota_importa}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* DONNA EXPLICA — Tutora IA com contexto do playbook (rota /backend/v1/donna-explica/chat) */}
      <DonnaExplicaWidget
        context={{
          courseTitle: `Playbook · ${playbook.dados_iniciais?.nome_curso || 'Método MUDAR'}`,
          moduleTitle:
            playbook.anotacoes_modulos.find((m) => m.status === 'em_andamento')?.modulo_titulo ||
            playbook.anotacoes_modulos[0]?.modulo_titulo,
          lessonTitle: undefined,
          lessonContent: [
            playbook.dados_iniciais?.minha_meta
              ? `Meta do aluno: ${playbook.dados_iniciais.minha_meta}`
              : '',
            playbook.dados_iniciais?.objetivo_principal
              ? `Objetivo principal: ${playbook.dados_iniciais.objetivo_principal}`
              : '',
            playbook.dados_iniciais?.por_que_escolhi
              ? `Por que escolhi o curso: ${playbook.dados_iniciais.por_que_escolhi}`
              : '',
            playbook.dados_iniciais?.area
              ? `Área profissional: ${playbook.dados_iniciais.area}`
              : '',
            playbook.dados_iniciais?.carga_horaria
              ? `Carga horária: ${playbook.dados_iniciais.carga_horaria}`
              : '',
            `Etapa atual do Método MUDAR: ${playbook.current_step || '1'} de 5`,
            `Progresso do playbook: ${
              playbook.anotacoes_modulos.filter((m) => m.status === 'concluido').length
            } de ${playbook.anotacoes_modulos.length} módulos concluídos`,
            playbook.nota_importa ? `Nota que importa: ${playbook.nota_importa}` : '',
            playbook.reflexao_final ? `Reflexão final: ${playbook.reflexao_final}` : '',
            playbook.plano_acao_60_dias?.length
              ? `Plano de ação (60 dias): ${playbook.plano_acao_60_dias
                  .map((a) => `[${a.concluido ? 'x' : ' '}] ${a.fase}: ${a.descricao}`)
                  .join(' | ')}`
              : '',
            playbook.micro_habitos?.length
              ? `Micro-hábitos: ${playbook.micro_habitos
                  .map((h) => `${h.habito} (${h.duracao_minutos} min, ${h.frequencia})`)
                  .join(' | ')}`
              : '',
            `Módulos anotados: ${playbook.anotacoes_modulos
              .map(
                (m) =>
                  `${m.modulo_titulo} (status: ${m.status || 'pendente'}, prioridade: ${
                    m.prioridade || 'Media'
                  }${m.acao_imediata ? `, ação imediata: ${m.acao_imediata}` : ''}${
                    m.insights_praticos ? `, insights: ${m.insights_praticos}` : ''
                  })`,
              )
              .join(' | ')}`,
          ]
            .filter(Boolean)
            .join('\n'),
        }}
      />

      {/* MODAL: IMPORTAR JSON */}
      {importModalOpen && (
        <Dialog open={importModalOpen} onOpenChange={setImportModalOpen}>
          <DialogContent className="max-w-md rounded-2xl border-violet-200 dark:border-zinc-800">
            <DialogHeader>
              <DialogTitle className="text-base font-extrabold">
                Importar Playbook (JSON)
              </DialogTitle>
            </DialogHeader>

            <p className="text-xs text-muted-foreground">
              Cole o conteúdo JSON exportado anteriormente para restaurar ou atualizar seu playbook.
            </p>

            <Textarea
              rows={8}
              placeholder='{"dados_iniciais": {...}}'
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              className="font-mono text-xs mt-2"
            />

            <DialogFooter className="mt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setImportModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                size="sm"
                onClick={handleImportJson}
                disabled={!importJsonText.trim()}
                className="bg-violet-600 text-white hover:bg-violet-700"
              >
                Importar Dados
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* MODAL: EDIÇÃO AVANÇADA ADMIN MASTER */}
      {perms.isAdminMaster && (
        <EdicaoAvancadaPlaybookModal
          open={adminMasterEditOpen}
          onOpenChange={setAdminMasterEditOpen}
          config={panelConfig}
          onConfigSaved={(newCfg) => {
            setPanelConfig(newCfg)
          }}
        />
      )}

      {/* MODAL: COMPARTILHAR NA COMUNIDADE */}
      {shareModalOpen && playbook && (
        <Dialog open={shareModalOpen} onOpenChange={setShareModalOpen}>
          <DialogContent className="max-w-lg rounded-2xl border-2 border-violet-200 dark:border-zinc-800 p-6">
            <DialogHeader>
              <div className="flex items-center gap-2 mb-1">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-600 text-white text-base">
                  🚀
                </span>
                <DialogTitle className="text-base sm:text-lg font-black text-foreground">
                  Compartilhar Playbook na Comunidade
                </DialogTitle>
              </div>
            </DialogHeader>

            <p className="text-xs text-muted-foreground">
              Inspire outros alunos! Seu post incluirá um card de resumo do seu Playbook e um link
              direto para que todos vejam sua dedicação e plano de ação.
            </p>

            {/* Pré-visualização do Card */}
            <div className="rounded-2xl border-2 border-violet-300 bg-gradient-to-r from-violet-500/10 via-purple-500/10 to-pink-500/10 p-4 dark:border-violet-800 space-y-2 mt-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[9px] font-black text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                  <Sparkles className="h-2.5 w-2.5" /> Playbook · Método MUDAR
                </span>
                {playbook.dados_iniciais?.area && (
                  <Badge className="bg-violet-600 text-white text-[10px] font-bold">
                    {playbook.dados_iniciais.area}
                  </Badge>
                )}
              </div>

              <div>
                <h4 className="text-sm font-black text-foreground">
                  {playbook.dados_iniciais?.nome_curso || 'Gestão em Tecnologia & Método MUDAR'}
                </h4>
                <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                  Meta:{' '}
                  {playbook.dados_iniciais?.minha_meta ||
                    playbook.dados_iniciais?.objetivo_principal}
                </p>
              </div>

              <div className="flex items-center gap-3 text-[11px] font-bold text-violet-700 dark:text-violet-400 pt-1 border-t border-violet-200/60 dark:border-zinc-800">
                <span>
                  ✓ {playbook.anotacoes_modulos.filter((m) => m.status === 'concluido').length}/
                  {playbook.anotacoes_modulos.length} módulos concluídos
                </span>
                <span>
                  ·{' '}
                  {
                    playbook.anotacoes_modulos
                      .flatMap((m) => m.aulas || [])
                      .filter((l) => l.status === 'concluido').length
                  }{' '}
                  aulas anotadas
                </span>
              </div>
            </div>

            {/* Campo de Mensagem Personalizada */}
            <div className="space-y-1.5 mt-3">
              <label className="text-xs font-bold text-foreground block">
                Mensagem do seu post:
              </label>
              <Textarea
                rows={3}
                value={shareCustomNote}
                onChange={(e) => setShareCustomNote(e.target.value)}
                placeholder="Compartilhe seu sentimento, meta ou convide colegas para estudar juntos..."
                className="text-xs"
              />
            </div>

            <DialogFooter className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-2">
              <span className="text-[11px] text-muted-foreground">
                Publica no feed de todos os membros
              </span>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShareModalOpen(false)}
                  className="w-full sm:w-auto text-xs"
                >
                  Cancelar
                </Button>
                <Button
                  size="sm"
                  onClick={handleConfirmShareToCommunity}
                  disabled={sharingToCommunity || !shareCustomNote.trim()}
                  className="w-full sm:w-auto bg-gradient-to-r from-violet-600 to-purple-600 text-white font-black text-xs hover:from-violet-700 hover:to-purple-700 shadow-xs"
                >
                  {sharingToCommunity ? (
                    <>
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Publicando...
                    </>
                  ) : (
                    <>
                      <Share2 className="mr-1.5 h-3.5 w-3.5" />
                      Publicar no Feed
                    </>
                  )}
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
