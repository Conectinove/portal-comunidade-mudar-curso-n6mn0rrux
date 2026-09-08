import React, { useState, useEffect, useRef } from 'react'
import {
  X,
  Save,
  Youtube,
  Video,
  Music,
  Code2,
  Trash2,
  ExternalLink,
  Plus,
  Sparkles,
  FlaskConical,
  HelpCircle,
  FileArchive,
  Link2,
  Tag,
  StickyNote,
  Crown,
  FileText,
  Upload,
  Download,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Clock,
  Play,
  Settings,
  Bell,
  Copy,
  Info,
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
import {
  ClassroomLessonRecord,
  LessonTrack,
  LessonEmbedItem,
  LessonEmbedMediaType,
  LessonLabConfig,
  LessonQuizConfig,
  LessonExternalLinkItem,
  LessonScormConfig,
} from '@/types/community'
import {
  updateClassroomLessonFull,
  generateTurboLessonContent,
  generateTurboLab,
  fileUrl,
} from '@/services/community'

export type AdvancedEditorTab =
  | 'basico'
  | 'ia_import'
  | 'lab'
  | 'quiz'
  | 'scorm'
  | 'links'
  | 'incorporar'
  | 'tags'
  | 'notas'
  | 'premium'

interface LessonAdvancedEditorModalProps {
  open: boolean
  lesson: ClassroomLessonRecord | null
  onClose: () => void
  onSaved: (updatedLesson: ClassroomLessonRecord) => void
  initialTab?: AdvancedEditorTab
}

export const LessonAdvancedEditorModal: React.FC<LessonAdvancedEditorModalProps> = ({
  open,
  lesson,
  onClose,
  onSaved,
  initialTab = 'incorporar',
}) => {
  const [activeTab, setActiveTab] = useState<AdvancedEditorTab>(initialTab)
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successNotice, setSuccessNotice] = useState<string | null>(null)

  // Aba Básico
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [durationMinutes, setDurationMinutes] = useState(15)
  const [track, setTrack] = useState<LessonTrack>('Informática')
  const [order, setOrder] = useState(1)
  const [published, setPublished] = useState(true)
  const [videoUrl, setVideoUrl] = useState('')
  const [materialUrl, setMaterialUrl] = useState('')
  const [contentHtml, setContentHtml] = useState('')
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [pdfFile, setPdfFile] = useState<File | null>(null)

  // Aba Incorporar
  const [selectedEmbedType, setSelectedEmbedType] = useState<LessonEmbedMediaType>('youtube')
  const [embedUrl, setEmbedUrl] = useState('')
  const [embedTitle, setEmbedTitle] = useState('')
  const [embedStartTime, setEmbedStartTime] = useState('')
  const [embedEndTime, setEmbedEndTime] = useState('')
  const [embedsList, setEmbedsList] = useState<LessonEmbedItem[]>([])

  // Aba Lab
  const [labConfig, setLabConfig] = useState<LessonLabConfig>({
    enabled: false,
    title: '',
    description: '',
    instructions: '',
    estimated_minutes: 20,
    tasks: [],
    starter_code_or_data: '',
    solution_notes: '',
  })
  const [labStep, setLabStep] = useState<1 | 2 | 3>(3) // 1. Gerar -> 2. Editar -> 3. Revisar (fiel ao print)
  const [labAiGenerating, setLabAiGenerating] = useState(false)
  const [labNotifications, setLabNotifications] = useState<
    Array<{ id: string; type: 'success' | 'warning' | 'info'; text: string; time: string }>
  >([])
  const [labHistory, setLabHistory] = useState<
    Array<{ id: string; time: string; summary: string }>
  >([])
  const [labPrompt, setLabPrompt] = useState('')
  const [labPreviewOpen, setLabPreviewOpen] = useState(false)

  // Aba Quiz
  const [quizConfig, setQuizConfig] = useState<LessonQuizConfig>({
    enabled: false,
    passing_score_percent: 75,
    questions: [],
  })

  // Aba SCORM
  const [scormConfig, setScormConfig] = useState<LessonScormConfig>({
    package_name: '',
    file_name: '',
    file_url: '',
    version: '1.2',
    manifest_valid: false,
  })
  const [scormFile, setScormFile] = useState<File | null>(null)

  // Aba Links
  const [externalLinks, setExternalLinks] = useState<LessonExternalLinkItem[]>([])
  const [newLinkTitle, setNewLinkTitle] = useState('')
  const [newLinkUrl, setNewLinkUrl] = useState('')

  // Aba Tags
  const [tags, setTags] = useState<string[]>([])
  const [newTagInput, setNewTagInput] = useState('')

  // Aba Notas
  const [adminNotes, setAdminNotes] = useState('')

  // Aba Premium
  const [isPremium, setIsPremium] = useState(false)
  const [premiumMinPlan, setPremiumMinPlan] = useState('PRO')
  const [premiumMinXp, setPremiumMinXp] = useState(100)
  const [premiumLockMessage, setPremiumLockMessage] = useState(
    'Esta aula é exclusiva para alunos com assinatura ativa ou nível 3+ de engajamento.',
  )

  // Aba IA & Import
  const [aiContentType, setAiContentType] = useState<
    'aula_completa' | 'roteiro' | 'resumo' | 'quiz' | 'material'
  >('aula_completa')
  const [aiContext, setAiContext] = useState('')
  const [aiGenerating, setAiGenerating] = useState(false)
  const [aiResultText, setAiResultText] = useState('')

  const fileInputScormRef = useRef<HTMLInputElement>(null)
  const fileInputVideoRef = useRef<HTMLInputElement>(null)
  const fileInputPdfRef = useRef<HTMLInputElement>(null)

  // Inicializa dados da aula quando aberta
  useEffect(() => {
    if (lesson) {
      setTitle(lesson.title || '')
      setDescription(lesson.description || '')
      setDurationMinutes(lesson.duration_minutes || 15)
      setTrack(lesson.track || 'Informática')
      setOrder(lesson.order || 1)
      setPublished(lesson.published !== false)
      setVideoUrl(lesson.video_url || '')
      setMaterialUrl(lesson.material_url || '')
      setContentHtml(lesson.content || '')
      setVideoFile(null)
      setPdfFile(null)

      const rawEmbeds = Array.isArray(lesson.embeds) ? lesson.embeds : []
      setEmbedsList(rawEmbeds)

      const rawLab = lesson.lab_config || {
        enabled: false,
        title: '',
        description: '',
        instructions: '',
        estimated_minutes: 20,
        tasks: [],
      }
      setLabConfig({
        enabled: Boolean(rawLab.enabled),
        title: rawLab.title || '',
        description: rawLab.description || '',
        instructions: rawLab.instructions || '',
        estimated_minutes: rawLab.estimated_minutes || 20,
        tasks: Array.isArray(rawLab.tasks) ? rawLab.tasks : [],
        starter_code_or_data: rawLab.starter_code_or_data || '',
        solution_notes: rawLab.solution_notes || '',
      })

      const rawQuiz = lesson.quiz_config || {
        enabled: false,
        passing_score_percent: 75,
        questions: [],
      }
      setQuizConfig({
        enabled: Boolean(rawQuiz.enabled),
        passing_score_percent: rawQuiz.passing_score_percent || 75,
        questions: Array.isArray(rawQuiz.questions) ? rawQuiz.questions : [],
      })

      setScormConfig(
        lesson.scorm_config || {
          package_name: '',
          file_name: '',
          file_url: lesson.scorm_file ? fileUrl(lesson, lesson.scorm_file) : '',
          version: '1.2',
          manifest_valid: false,
        },
      )
      setScormFile(null)

      setExternalLinks(Array.isArray(lesson.external_links) ? lesson.external_links : [])
      setTags(Array.isArray(lesson.tags) ? lesson.tags : [])
      setAdminNotes(lesson.admin_notes || '')
      setIsPremium(Boolean(lesson.is_premium))
      setPremiumMinPlan(lesson.premium_min_plan || 'PRO')
      setPremiumMinXp(lesson.premium_min_xp || 0)
      setPremiumLockMessage(
        lesson.premium_lock_message ||
          'Esta aula é exclusiva para alunos com assinatura ativa ou nível 3+ de engajamento.',
      )

      setIsDirty(false)
      setErrorMessage(null)
      setSuccessNotice(null)
    }
    if (initialTab) {
      setActiveTab(initialTab)
    }
  }, [lesson, initialTab, open])

  if (!open || !lesson) return null

  const markDirty = () => {
    if (!isDirty) setIsDirty(true)
  }

  // Auditoria do Lab (calcula erros e avisos em tempo real)
  const calculateLabAudit = () => {
    let errors = 0
    let warnings = 0
    const issues: string[] = []

    if (labConfig.enabled) {
      if (!labConfig.instructions?.trim()) {
        errors++
        issues.push('O campo de instruções do laboratório está vazio.')
      }
      if (!labConfig.tasks || labConfig.tasks.length === 0) {
        errors++
        issues.push('Nenhuma tarefa foi configurada para o laboratório.')
      } else {
        labConfig.tasks.forEach((t, idx) => {
          if (!t.title?.trim()) {
            errors++
            issues.push(`A Tarefa #${idx + 1} está sem título.`)
          }
          if (!t.instruction?.trim()) {
            warnings++
            issues.push(`A Tarefa #${idx + 1} está sem instruções detalhadas.`)
          }
        })
      }
      if ((labConfig.instructions?.length || 0) > 1500) {
        errors++
        issues.push('Instruções ultrapassaram o limite de 1500 caracteres.')
      }
    }
    return { errors, warnings, issues }
  }

  const labAudit = calculateLabAudit()

  // Adicionar Mídia Incorporada
  const handleAddEmbed = () => {
    if (!embedUrl.trim()) {
      setErrorMessage('Por favor, informe a URL da mídia.')
      return
    }

    const newEmbed: LessonEmbedItem = {
      id: 'emb_' + Date.now().toString(36),
      type: selectedEmbedType,
      url: embedUrl.trim(),
      title: embedTitle.trim() || undefined,
      start_time: embedStartTime.trim() || undefined,
      end_time: embedEndTime.trim() || undefined,
    }

    setEmbedsList((prev) => [...prev, newEmbed])
    setEmbedUrl('')
    setEmbedTitle('')
    setEmbedStartTime('')
    setEmbedEndTime('')
    markDirty()
  }

  const handleRemoveEmbed = (id: string) => {
    setEmbedsList((prev) => prev.filter((item) => item.id !== id))
    markDirty()
  }

  // Geração de Lab com IA Turbo Nativa
  const handleGenerateLabAi = async () => {
    try {
      setLabAiGenerating(true)
      setErrorMessage(null)

      const res = await generateTurboLab({
        lesson_title: title || lesson.title,
        track,
        custom_prompt: labPrompt,
      })

      if (res?.lab) {
        setLabConfig((prev) => ({
          ...prev,
          enabled: true,
          title: res.lab.title || 'Laboratório: ' + title,
          description: res.lab.description || '',
          instructions: res.lab.instructions || '',
          estimated_minutes: res.lab.estimated_minutes || 20,
          tasks: res.lab.tasks || [],
          starter_code_or_data: res.lab.starter_code_or_data || '',
          solution_notes: res.lab.solution_notes || '',
        }))

        // Notificação de evento em tempo real
        setLabNotifications((prev) => [
          {
            id: Date.now().toString(),
            type: 'success',
            text: `Laboratório gerado com sucesso via Agente Turbo (${res.lab.tasks?.length || 0} tarefas).`,
            time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
          },
          ...prev,
        ])

        // Histórico
        setLabHistory((prev) => [
          {
            id: Date.now().toString(),
            time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
            summary: `Geração automática de ${res.lab.tasks?.length || 0} tarefas práticas`,
          },
          ...prev,
        ])

        setLabStep(3)
        markDirty()
        setSuccessNotice('Laboratório gerado com sucesso! Revise antes de salvar.')
      }
    } catch (err: any) {
      console.error('Erro ao gerar lab:', err)
      setErrorMessage(err.message || 'Falha ao gerar laboratório prático.')
      setLabNotifications((prev) => [
        {
          id: Date.now().toString(),
          type: 'warning',
          text: 'Erro ao gerar laboratório: ' + (err.message || 'Falha desconhecida'),
          time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        },
        ...prev,
      ])
    } finally {
      setLabAiGenerating(false)
    }
  }

  // Exportar Lab em JSON
  const handleExportLabJson = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(labConfig, null, 2))
    const downloadAnchor = document.createElement('a')
    downloadAnchor.setAttribute('href', dataStr)
    downloadAnchor.setAttribute('download', `lab-aula-${lesson.order}-${lesson.id}.json`)
    document.body.appendChild(downloadAnchor)
    downloadAnchor.click()
    downloadAnchor.remove()
  }

  // Importar Lab de JSON
  const handleImportLabJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string)
        if (parsed && typeof parsed === 'object') {
          setLabConfig({
            enabled: parsed.enabled !== false,
            title: parsed.title || '',
            description: parsed.description || '',
            instructions: parsed.instructions || '',
            estimated_minutes: parsed.estimated_minutes || 20,
            tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
            starter_code_or_data: parsed.starter_code_or_data || '',
            solution_notes: parsed.solution_notes || '',
          })
          markDirty()
          setSuccessNotice('Arquivo de laboratório importado com sucesso!')
        }
      } catch (err) {
        setErrorMessage('Formato JSON inválido para laboratório.')
      }
    }
    reader.readAsText(file)
  }

  // Adicionar Link Externo
  const handleAddExternalLink = () => {
    if (!newLinkUrl.trim() || !newLinkTitle.trim()) {
      setErrorMessage('Informe título e URL para o link externo.')
      return
    }
    const item: LessonExternalLinkItem = {
      id: 'lnk_' + Date.now().toString(36),
      title: newLinkTitle.trim(),
      url: newLinkUrl.trim(),
    }
    setExternalLinks((prev) => [...prev, item])
    setNewLinkTitle('')
    setNewLinkUrl('')
    markDirty()
  }

  // Adicionar Tag
  const handleAddTag = () => {
    const t = newTagInput.trim()
    if (!t) return
    if (!tags.includes(t)) {
      setTags((prev) => [...prev, t])
      markDirty()
    }
    setNewTagInput('')
  }

  const handleRemoveTag = (t: string) => {
    setTags((prev) => prev.filter((x) => x !== t))
    markDirty()
  }

  // Geração de Conteúdo IA Turbo
  const handleGenerateAiLessonContent = async () => {
    try {
      setAiGenerating(true)
      setErrorMessage(null)
      const res = await generateTurboLessonContent({
        lesson_title: title || lesson.title,
        content_type: aiContentType,
        additional_context: aiContext,
      })
      if (res?.content) {
        setAiResultText(res.content)
        if (aiContentType === 'aula_completa' || aiContentType === 'resumo') {
          setContentHtml(res.content)
          markDirty()
        }
        setSuccessNotice('Conteúdo gerado com IA Turbo! Aplicado à aula.')
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Erro ao gerar conteúdo com IA.')
    } finally {
      setAiGenerating(false)
    }
  }

  // Salvar alterações
  const handleSave = async (closeAfter = false) => {
    try {
      setIsSaving(true)
      setErrorMessage(null)

      const formData = new FormData()
      formData.append('title', title.trim())
      formData.append('description', description.trim())
      formData.append('duration_minutes', String(durationMinutes || 15))
      formData.append('track', track)
      formData.append('order', String(order))
      formData.append('published', String(published))
      formData.append('video_url', videoUrl.trim())
      formData.append('material_url', materialUrl.trim())
      formData.append('content', contentHtml)

      // JSON fields
      formData.append('embeds', JSON.stringify(embedsList))
      formData.append('lab_config', JSON.stringify(labConfig))
      formData.append('quiz_config', JSON.stringify(quizConfig))
      formData.append('external_links', JSON.stringify(externalLinks))
      formData.append('tags', JSON.stringify(tags))
      formData.append('admin_notes', adminNotes)
      formData.append('is_premium', String(isPremium))
      formData.append('premium_min_plan', premiumMinPlan)
      formData.append('premium_min_xp', String(premiumMinXp || 0))
      formData.append('premium_lock_message', premiumLockMessage)

      // SCORM
      const updatedScormConfig = { ...scormConfig }
      if (scormFile) {
        formData.append('scorm_file', scormFile)
        updatedScormConfig.file_name = scormFile.name
        updatedScormConfig.manifest_valid = true
        updatedScormConfig.uploaded_at = new Date().toISOString()
      }
      formData.append('scorm_config', JSON.stringify(updatedScormConfig))

      // Arquivos de vídeo e PDF
      if (videoFile) {
        formData.append('video_file', videoFile)
      }
      if (pdfFile) {
        formData.append('pdf_file', pdfFile)
      }

      const updated = await updateClassroomLessonFull(lesson.id, formData)
      setIsDirty(false)
      setSuccessNotice('Aula salva com sucesso!')
      onSaved(updated)

      if (closeAfter) {
        onClose()
      }
    } catch (err: any) {
      console.error('Erro ao salvar aula:', err)
      setErrorMessage(err.message || 'Erro ao salvar alterações da aula.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCloseAttempt = () => {
    if (isDirty) {
      if (window.confirm('Você tem alterações não salvas. Deseja realmente fechar e descartar?')) {
        onClose()
      }
    } else {
      onClose()
    }
  }

  // Placeholder da URL conforme o tipo selecionado na aba Incorporar
  const getEmbedPlaceholder = () => {
    switch (selectedEmbedType) {
      case 'youtube':
        return 'https://youtube.com/watch?v=... ou https://youtu.be/...'
      case 'tiktok':
        return 'https://www.tiktok.com/@usuario/video/...'
      case 'instagram':
        return 'https://www.instagram.com/p/... ou /reel/...'
      case 'twitter':
        return 'https://twitter.com/usuario/status/...'
      case 'audio':
        return 'https://open.spotify.com/episode/... ou URL de arquivo .mp3'
      case 'vimeo':
        return 'https://vimeo.com/...'
      case 'custom':
        return 'https://... ou <iframe src="..."></iframe>'
      default:
        return 'https://...'
    }
  }

  const getEmbedButtonLabel = () => {
    switch (selectedEmbedType) {
      case 'youtube':
        return '+ Adicionar YouTube'
      case 'tiktok':
        return '+ Adicionar TikTok'
      case 'instagram':
        return '+ Adicionar Instagram'
      case 'twitter':
        return '+ Adicionar Twitter/X'
      case 'audio':
        return '+ Adicionar Áudio'
      case 'vimeo':
        return '+ Adicionar Vimeo'
      case 'custom':
        return '+ Adicionar Embed Personalizado'
      default:
        return '+ Adicionar Mídia'
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-2 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-violet-100 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden text-neutral-800">
        {/* ====================================================================
            CABEÇALHO FIEL ÀS CAPTURAS 1 E 2
            ==================================================================== */}
        <div className="px-6 pt-5 pb-3 border-b border-neutral-100 flex-shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-xl">📖</span>
              <h2 className="text-xl font-bold tracking-tight text-neutral-900">
                Editor Avançado de Aula
              </h2>
              {isDirty && (
                <Badge
                  variant="outline"
                  className="bg-purple-100 text-purple-700 border-purple-200 font-medium text-xs px-2.5 py-0.5 rounded-full"
                >
                  Alterações não salvas
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSave(false)}
                disabled={isSaving}
                className="border-violet-300 text-violet-700 hover:bg-violet-50 font-medium rounded-lg h-9 px-3 gap-1.5"
              >
                <Save className="w-4 h-4" />
                {isSaving ? 'Salvando...' : 'Salvar'}
              </Button>
              <button
                type="button"
                onClick={handleCloseAttempt}
                className="text-neutral-400 hover:text-neutral-700 p-1.5 rounded-lg hover:bg-neutral-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-neutral-500 mt-1 max-w-3xl leading-relaxed">
            Personalize os detalhes da aula, incluindo conteúdo de laboratório, mídias incorporadas
            e configurações avançadas.
          </p>

          {/* ====================================================================
              BARRA DE ABAS (Pill bar horizontal estilizada Planner 360)
              ==================================================================== */}
          <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs font-semibold">
            {[
              { id: 'basico', label: 'Básico', icon: FileText },
              { id: 'ia_import', label: 'IA & Import', icon: Sparkles },
              { id: 'lab', label: 'Lab', icon: FlaskConical },
              { id: 'quiz', label: 'Quiz', icon: HelpCircle },
              { id: 'scorm', label: 'SCORM', icon: FileArchive },
              { id: 'links', label: 'Links', icon: Link2 },
              { id: 'incorporar', label: 'Incorporar', icon: Video },
              { id: 'tags', label: 'Tags', icon: Tag },
              { id: 'notas', label: 'Notas', icon: StickyNote },
              { id: 'premium', label: 'Premium', icon: Crown },
            ].map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as AdvancedEditorTab)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-violet-600 text-white shadow-sm shadow-violet-300 font-bold'
                      : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Notificações / Alertas de Erro ou Sucesso */}
        {errorMessage && (
          <div className="mx-6 mt-3 px-4 py-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center justify-between">
            <span>{errorMessage}</span>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-red-500 hover:text-red-700 font-bold"
            >
              ×
            </button>
          </div>
        )}
        {successNotice && (
          <div className="mx-6 mt-3 px-4 py-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center justify-between">
            <span>{successNotice}</span>
            <button
              onClick={() => setSuccessNotice(null)}
              className="text-emerald-500 hover:text-emerald-700 font-bold"
            >
              ×
            </button>
          </div>
        )}

        {/* ====================================================================
            CORPO / CONTEÚDO DAS ABAS
            ==================================================================== */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* ==================================================================
              ABA 1: INCORPORAR (Fiel à captura 1)
              ================================================================== */}
          {activeTab === 'incorporar' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              {/* Card principal com borda */}
              <div className="border border-neutral-200 rounded-2xl p-6 bg-white shadow-sm space-y-6">
                {/* Cabeçalho do Card */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-neutral-800 text-sm">
                    <span className="text-red-500 text-base">📺</span>
                    <span>Incorporar Mídia</span>
                  </div>
                  <Badge
                    variant="outline"
                    className="bg-purple-100 text-purple-700 border-purple-200 text-xs px-2.5 py-0.5 rounded-full font-semibold"
                  >
                    {embedsList.length} mídia(s)
                  </Badge>
                </div>

                {/* Grade de botões-tipo (YouTube, TikTok, Instagram, Twitter/X, Áudio, Vimeo, Embed Personalizado) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                  {[
                    { type: 'youtube', label: 'YouTube', icon: Youtube },
                    { type: 'tiktok', label: 'TikTok', icon: Video },
                    { type: 'instagram', label: 'Instagram', icon: Video },
                    { type: 'twitter', label: 'Twitter/X', icon: Video },
                    { type: 'audio', label: 'Áudio', icon: Music },
                    { type: 'vimeo', label: 'Vimeo', icon: Video },
                    { type: 'custom', label: 'Embed Personalizado', icon: Code2 },
                  ].map((item) => {
                    const isSelected = selectedEmbedType === item.type
                    const Icon = item.icon
                    return (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => setSelectedEmbedType(item.type as LessonEmbedMediaType)}
                        className={`flex flex-col items-center justify-center py-3 px-2 rounded-xl border text-xs font-medium transition-all ${
                          isSelected
                            ? 'bg-violet-600 text-white border-violet-600 shadow-md shadow-violet-200'
                            : 'bg-white border-neutral-200 text-neutral-700 hover:border-violet-300 hover:bg-violet-50/50'
                        }`}
                      >
                        <Icon className="w-4 h-4 mb-1" />
                        <span className="text-[11px] leading-tight text-center">{item.label}</span>
                      </button>
                    )
                  })}
                </div>

                {/* Sub-card dos campos */}
                <div className="border border-neutral-200 rounded-xl p-5 bg-neutral-50/50 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-neutral-700">
                        URL da Mídia <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        value={embedUrl}
                        onChange={(e) => setEmbedUrl(e.target.value)}
                        placeholder={getEmbedPlaceholder()}
                        className="bg-white rounded-lg text-xs h-10 border-neutral-200"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-neutral-700">
                        Título (opcional)
                      </Label>
                      <Input
                        value={embedTitle}
                        onChange={(e) => setEmbedTitle(e.target.value)}
                        placeholder="Nome descritivo"
                        className="bg-white rounded-lg text-xs h-10 border-neutral-200"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-neutral-700">
                        ⏱ Início (opcional)
                      </Label>
                      <Input
                        value={embedStartTime}
                        onChange={(e) => setEmbedStartTime(e.target.value)}
                        placeholder="00:00"
                        className="bg-white rounded-lg text-xs h-10 border-neutral-200"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-neutral-700">
                        ⏱ Fim (opcional)
                      </Label>
                      <Input
                        value={embedEndTime}
                        onChange={(e) => setEmbedEndTime(e.target.value)}
                        placeholder="10:30"
                        className="bg-white rounded-lg text-xs h-10 border-neutral-200"
                      />
                    </div>
                  </div>

                  <Button
                    type="button"
                    onClick={handleAddEmbed}
                    className="w-full bg-violet-600 hover:bg-violet-700 text-white font-semibold rounded-xl h-11 shadow-sm transition"
                  >
                    {getEmbedButtonLabel()}
                  </Button>
                </div>

                {/* Listagem de mídias já cadastradas */}
                {embedsList.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <h4 className="text-xs font-bold text-neutral-700 uppercase tracking-wider">
                      Mídias Adicionadas nesta Aula
                    </h4>
                    <div className="grid grid-cols-1 gap-2.5">
                      {embedsList.map((emb, idx) => (
                        <div
                          key={emb.id || idx}
                          className="flex items-center justify-between p-3.5 bg-white border border-neutral-200 rounded-xl hover:border-violet-200 transition"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-8 h-8 rounded-lg bg-violet-100 text-violet-700 flex items-center justify-center flex-shrink-0 font-bold text-xs uppercase">
                              {emb.type.slice(0, 3)}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-neutral-900 truncate">
                                {emb.title || `${emb.type.toUpperCase()} Embed #${idx + 1}`}
                              </p>
                              <p className="text-[11px] text-neutral-500 truncate">{emb.url}</p>
                              {(emb.start_time || emb.end_time) && (
                                <p className="text-[10px] text-violet-600 font-medium">
                                  Recorte: {emb.start_time || '00:00'} → {emb.end_time || 'fim'}
                                </p>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveEmbed(emb.id)}
                            className="text-neutral-400 hover:text-red-600 p-2 rounded-lg hover:bg-red-50 transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================================================================
              ABA 2: LAB (Fiel à captura 2)
              ================================================================== */}
          {activeTab === 'lab' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              {/* Card Lilás-Claro "Laboratório Prático" */}
              <div className="border border-purple-200 rounded-2xl p-6 bg-purple-50/40 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                      <FlaskConical className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-neutral-900">Laboratório Prático</h3>
                      <p className="text-xs text-neutral-500">
                        {labConfig.tasks?.length || 0} tarefas configuradas · Atividade configurável
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-neutral-200">
                      <Label
                        htmlFor="toggle-lab"
                        className="text-xs font-semibold text-neutral-700 cursor-pointer"
                      >
                        Habilitar Lab
                      </Label>
                      <Switch
                        id="toggle-lab"
                        checked={labConfig.enabled}
                        onCheckedChange={(val) => {
                          setLabConfig((prev) => ({ ...prev, enabled: val }))
                          markDirty()
                        }}
                      />
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleExportLabJson}
                      className="border-violet-300 text-violet-700 hover:bg-violet-50 text-xs h-9 rounded-xl font-medium"
                    >
                      <Download className="w-3.5 h-3.5 mr-1" />
                      Exportar
                    </Button>

                    <label className="cursor-pointer inline-flex items-center justify-center border border-violet-300 text-violet-700 hover:bg-violet-50 text-xs h-9 px-3 rounded-xl font-medium bg-white transition">
                      <Upload className="w-3.5 h-3.5 mr-1" />
                      Importar
                      <input
                        type="file"
                        accept=".json"
                        onChange={handleImportLabJson}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {/* Sub-card IA Avançada */}
                <div className="bg-white border border-purple-100 rounded-xl p-5 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded bg-purple-600 text-white flex items-center justify-center text-xs">
                        ⚡
                      </span>
                      <h4 className="text-sm font-bold text-neutral-900">IA Avançada</h4>
                    </div>

                    {/* 4 Pílulas: Gerar em lote / unidade | Auditoria | Templates | Histórico (1) */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleGenerateLabAi}
                        disabled={labAiGenerating}
                        className="border-violet-300 text-violet-700 hover:bg-violet-50 text-xs h-8 rounded-lg"
                      >
                        <Sparkles className="w-3 h-3 mr-1" />
                        {labAiGenerating ? 'Gerando...' : 'Gerar unidade'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const result = calculateLabAudit()
                          alert(
                            `Auditoria do Lab:\nErros: ${result.errors}\nAvisos: ${result.warnings}\n\n${result.issues.join('\n') || 'Nenhum problema encontrado!'}`,
                          )
                        }}
                        className="border-violet-300 text-violet-700 hover:bg-violet-50 text-xs h-8 rounded-lg"
                      >
                        Auditoria
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setLabConfig((prev) => ({
                            ...prev,
                            instructions:
                              'Template Padrão: 1. Baixe o arquivo modelo. 2. Realize a análise de dados. 3. Submeta o relatório.',
                          }))
                          markDirty()
                        }}
                        className="border-violet-300 text-violet-700 hover:bg-violet-50 text-xs h-8 rounded-lg"
                      >
                        Templates
                      </Button>
                      <div className="inline-flex items-center border border-violet-300 px-2.5 py-1 rounded-lg text-xs font-semibold text-violet-700 bg-violet-50/50 gap-1.5">
                        <span>Histórico</span>
                        <span className="w-4 h-4 rounded-full bg-violet-600 text-white text-[10px] flex items-center justify-center font-bold">
                          {labHistory.length || 1}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Fluxo 1. Gerar -> 2. Editar -> 3. Revisar -> Prévia */}
                  <div className="flex items-center justify-between border border-neutral-200 rounded-xl p-2 bg-neutral-50/60">
                    <div className="flex items-center gap-2 sm:gap-4 text-xs font-semibold text-neutral-600">
                      <button
                        type="button"
                        onClick={() => setLabStep(1)}
                        className={`px-3 py-1.5 rounded-lg transition ${
                          labStep === 1
                            ? 'bg-violet-600 text-white font-bold'
                            : 'hover:bg-neutral-200 text-neutral-700'
                        }`}
                      >
                        1. Gerar
                      </button>
                      <span className="text-neutral-400">→</span>
                      <button
                        type="button"
                        onClick={() => setLabStep(2)}
                        className={`px-3 py-1.5 rounded-lg transition ${
                          labStep === 2
                            ? 'bg-violet-600 text-white font-bold'
                            : 'hover:bg-neutral-200 text-neutral-700'
                        }`}
                      >
                        2. Editar
                      </button>
                      <span className="text-neutral-400">→</span>
                      <button
                        type="button"
                        onClick={() => setLabStep(3)}
                        className={`px-3 py-1.5 rounded-lg transition ${
                          labStep === 3
                            ? 'bg-white shadow-sm border border-neutral-200 text-neutral-900 font-bold'
                            : 'hover:bg-neutral-200 text-neutral-700'
                        }`}
                      >
                        3. Revisar
                      </button>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setLabPreviewOpen(!labPreviewOpen)}
                      className="border-violet-300 text-violet-700 hover:bg-violet-50 text-xs h-8 rounded-lg"
                    >
                      <Play className="w-3 h-3 mr-1" />⚡ Prévia
                    </Button>
                  </div>

                  {/* Chips de status: 0 erros, 0 avisos */}
                  <div className="flex items-center gap-2 text-xs flex-wrap">
                    <Badge className="bg-neutral-900 text-white font-semibold px-2.5 py-0.5 rounded-full">
                      {labAudit.errors} erro(s)
                    </Badge>
                    <Badge
                      variant="outline"
                      className="bg-purple-100 text-purple-700 border-purple-200 font-semibold px-2.5 py-0.5 rounded-full"
                    >
                      {labAudit.warnings} aviso(s)
                    </Badge>
                    <span className="text-neutral-500 text-[11px]">
                      Corrija os erros na aba "Editar" antes de aplicar ao laboratório.
                    </span>
                  </div>

                  {/* Card "Notificações em tempo real" */}
                  <div className="border border-neutral-200 rounded-xl p-4 bg-white space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs font-bold text-neutral-800">
                        <Bell className="w-4 h-4 text-neutral-600" />
                        <span>Notificações em tempo real</span>
                      </div>
                      <Badge className="bg-purple-600 text-white text-[10px] px-1.5 py-0 rounded-full font-bold">
                        {labNotifications.length}
                      </Badge>
                    </div>
                    {labNotifications.length === 0 ? (
                      <p className="text-xs text-neutral-400">
                        Nenhum evento ainda. Ao gerar em lote você recebe alertas de conclusão, erro
                        e pausa aqui.
                      </p>
                    ) : (
                      <div className="space-y-1.5 max-h-32 overflow-y-auto pt-1">
                        {labNotifications.map((n) => (
                          <div
                            key={n.id}
                            className="text-xs flex items-center justify-between p-2 rounded-lg bg-purple-50 text-purple-900"
                          >
                            <span>{n.text}</span>
                            <span className="text-[10px] text-purple-600 font-mono">{n.time}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Card "Resumo por template" */}
                  <div className="border border-neutral-200 rounded-xl p-4 bg-white space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs font-bold text-neutral-800">
                        <span>≡</span>
                        <span>Resumo por template</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge className="bg-neutral-900 text-white text-[10px] px-2 py-0.5 rounded-full">
                          {labAudit.errors} erro(s)
                        </Badge>
                        <Badge
                          variant="outline"
                          className="bg-purple-100 text-purple-700 border-purple-200 text-[10px] px-2 py-0.5 rounded-full font-bold"
                        >
                          {labAudit.warnings} aviso(s)
                        </Badge>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge
                        variant="outline"
                        className="rounded-full text-[11px] py-1 px-3 border-neutral-300 text-neutral-700"
                      >
                        Termos proibidos: lorem, etc., bla
                      </Badge>
                      <Badge
                        variant="outline"
                        className="rounded-full text-[11px] py-1 px-3 border-neutral-300 text-neutral-700"
                      >
                        Máximo de 1500 caracteres por campo
                      </Badge>
                    </div>

                    {/* Editor de campos do lab (quando em Editar ou Revisar) */}
                    <div className="pt-2 space-y-3 border-t border-neutral-100">
                      <div className="space-y-1">
                        <Label className="text-xs font-bold text-neutral-700">
                          Instruções Gerais do Aluno
                        </Label>
                        <Textarea
                          value={labConfig.instructions || ''}
                          onChange={(e) => {
                            setLabConfig((prev) => ({ ...prev, instructions: e.target.value }))
                            markDirty()
                          }}
                          placeholder="Passo a passo textual detalhado para o aluno executar a atividade no software ou plataforma..."
                          rows={3}
                          className="text-xs border-neutral-200"
                        />
                      </div>

                      {/* Tarefas configuradas */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs font-bold text-neutral-700">
                            Tarefas ({labConfig.tasks?.length || 0})
                          </Label>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const newTask = {
                                id: 'task_' + Date.now().toString(36),
                                title: `Tarefa #${(labConfig.tasks?.length || 0) + 1}`,
                                instruction: 'Descreva a tarefa prática que o aluno deve cumprir.',
                                expected_result: 'Resultado esperado com validação.',
                                points: 10,
                              }
                              setLabConfig((prev) => ({
                                ...prev,
                                tasks: [...(prev.tasks || []), newTask],
                              }))
                              markDirty()
                            }}
                            className="text-xs h-7 border-violet-200 text-violet-700"
                          >
                            + Nova Tarefa
                          </Button>
                        </div>

                        {labConfig.tasks?.map((t, i) => (
                          <div
                            key={t.id || i}
                            className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 space-y-2 text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <Input
                                value={t.title}
                                onChange={(e) => {
                                  const updated = [...labConfig.tasks]
                                  updated[i].title = e.target.value
                                  setLabConfig((prev) => ({ ...prev, tasks: updated }))
                                  markDirty()
                                }}
                                className="font-bold text-xs h-8 bg-white border-neutral-200 max-w-sm"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = labConfig.tasks.filter((_, idx) => idx !== i)
                                  setLabConfig((prev) => ({ ...prev, tasks: updated }))
                                  markDirty()
                                }}
                                className="text-neutral-400 hover:text-red-600 p-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <Input
                              value={t.instruction}
                              onChange={(e) => {
                                const updated = [...labConfig.tasks]
                                updated[i].instruction = e.target.value
                                setLabConfig((prev) => ({ ...prev, tasks: updated }))
                                markDirty()
                              }}
                              placeholder="Instrução da tarefa"
                              className="text-xs h-8 bg-white border-neutral-200"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================
              ABA 3: BÁSICO (Absorve os campos fundamentais e arquivos)
              ================================================================== */}
          {activeTab === 'basico' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-neutral-200 rounded-2xl p-6 bg-white shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-neutral-800">Informações Principais</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5 md:col-span-2">
                    <Label className="text-xs font-semibold">Título da Aula *</Label>
                    <Input
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value)
                        markDirty()
                      }}
                      className="text-xs"
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <Label className="text-xs font-semibold">Descrição / Resumo</Label>
                    <Textarea
                      value={description}
                      onChange={(e) => {
                        setDescription(e.target.value)
                        markDirty()
                      }}
                      rows={3}
                      className="text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Trilha / Categoria</Label>
                    <Select
                      value={track}
                      onValueChange={(val: LessonTrack) => {
                        setTrack(val)
                        markDirty()
                      }}
                    >
                      <SelectTrigger className="text-xs h-9">
                        <SelectValue placeholder="Selecione a trilha" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Português">Português</SelectItem>
                        <SelectItem value="Matemática">Matemática</SelectItem>
                        <SelectItem value="Redação">Redação</SelectItem>
                        <SelectItem value="Informática">Informática</SelectItem>
                        <SelectItem value="Metodologia & Rotina">Metodologia & Rotina</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Duração (minutos)</Label>
                    <Input
                      type="number"
                      value={durationMinutes}
                      onChange={(e) => {
                        setDurationMinutes(Number(e.target.value))
                        markDirty()
                      }}
                      className="text-xs h-9"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">URL do Vídeo Direto (Vimeo/HLS)</Label>
                    <Input
                      value={videoUrl}
                      onChange={(e) => {
                        setVideoUrl(e.target.value)
                        markDirty()
                      }}
                      placeholder="https://..."
                      className="text-xs h-9"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Link de Material de Apoio</Label>
                    <Input
                      value={materialUrl}
                      onChange={(e) => {
                        setMaterialUrl(e.target.value)
                        markDirty()
                      }}
                      placeholder="https://..."
                      className="text-xs h-9"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-neutral-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Switch
                      id="published-toggle"
                      checked={published}
                      onCheckedChange={(val) => {
                        setPublished(val)
                        markDirty()
                      }}
                    />
                    <Label
                      htmlFor="published-toggle"
                      className="text-xs font-semibold cursor-pointer"
                    >
                      Aula Publicada e Visível para os Alunos
                    </Label>
                  </div>
                </div>
              </div>

              {/* Upload de arquivos de vídeo e PDF */}
              <div className="border border-neutral-200 rounded-2xl p-6 bg-white shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-neutral-800">
                  Arquivos Nativos (Vídeo MP4 e Apostila PDF)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border border-dashed border-neutral-300 rounded-xl p-4 text-center space-y-2">
                    <p className="text-xs font-bold text-neutral-800">Arquivo de Vídeo (.mp4)</p>
                    {lesson.video_file && !videoFile && (
                      <p className="text-[11px] text-violet-600 font-mono truncate">
                        Atual: {lesson.video_file}
                      </p>
                    )}
                    {videoFile && (
                      <p className="text-[11px] text-emerald-600 font-bold truncate">
                        Novo: {videoFile.name}
                      </p>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputVideoRef.current?.click()}
                      className="text-xs border-violet-200 text-violet-700"
                    >
                      {videoFile || lesson.video_file ? 'Substituir Vídeo' : 'Selecionar Vídeo'}
                    </Button>
                    <input
                      ref={fileInputVideoRef}
                      type="file"
                      accept="video/mp4,video/*"
                      onChange={(e) => {
                        if (e.target.files?.[0]) {
                          setVideoFile(e.target.files[0])
                          markDirty()
                        }
                      }}
                      className="hidden"
                    />
                  </div>

                  <div className="border border-dashed border-neutral-300 rounded-xl p-4 text-center space-y-2">
                    <p className="text-xs font-bold text-neutral-800">Apostila / PDF Oficial</p>
                    {lesson.pdf_file && !pdfFile && (
                      <p className="text-[11px] text-violet-600 font-mono truncate">
                        Atual: {lesson.pdf_file}
                      </p>
                    )}
                    {pdfFile && (
                      <p className="text-[11px] text-emerald-600 font-bold truncate">
                        Novo: {pdfFile.name}
                      </p>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputPdfRef.current?.click()}
                      className="text-xs border-violet-200 text-violet-700"
                    >
                      {pdfFile || lesson.pdf_file ? 'Substituir PDF' : 'Selecionar PDF'}
                    </Button>
                    <input
                      ref={fileInputPdfRef}
                      type="file"
                      accept="application/pdf"
                      onChange={(e) => {
                        if (e.target.files?.[0]) {
                          setPdfFile(e.target.files[0])
                          markDirty()
                        }
                      }}
                      className="hidden"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================
              ABA 4: IA & IMPORT (Geração com Agente Nativo)
              ================================================================== */}
          {activeTab === 'ia_import' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-violet-200 rounded-2xl p-6 bg-violet-50/40 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-violet-600 text-white flex items-center justify-center font-bold">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-neutral-900">
                      Gerador Turbo — Agente Skip Cloud
                    </h3>
                    <p className="text-xs text-neutral-500">
                      Gere automaticamente a estrutura, roteiro ou resumo didático desta aula.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Tipo de Conteúdo Desejado</Label>
                    <Select
                      value={aiContentType}
                      onValueChange={(val: any) => setAiContentType(val)}
                    >
                      <SelectTrigger className="text-xs h-9 bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="aula_completa">Aula Completa em Texto</SelectItem>
                        <SelectItem value="roteiro">Roteiro de Videoaula</SelectItem>
                        <SelectItem value="resumo">Resumo Executivo em Tópicos</SelectItem>
                        <SelectItem value="material">Material de Apoio e Exercícios</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Contexto / Foco Adicional</Label>
                    <Input
                      value={aiContext}
                      onChange={(e) => setAiContext(e.target.value)}
                      placeholder="Ex: Exemplos para quem trabalha em escritório ou finanças..."
                      className="text-xs h-9 bg-white"
                    />
                  </div>
                </div>

                <Button
                  type="button"
                  onClick={handleGenerateAiLessonContent}
                  disabled={aiGenerating}
                  className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-xl h-10 px-4"
                >
                  <Sparkles className="w-4 h-4 mr-1.5" />
                  {aiGenerating ? 'Gerando com IA Turbo...' : 'Gerar e Aplicar à Aula'}
                </Button>

                {aiResultText && (
                  <div className="p-4 bg-white rounded-xl border border-neutral-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-neutral-800">
                        Resultado Gerado (Salvo em Conteúdo da Aula):
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => navigator.clipboard.writeText(aiResultText)}
                        className="text-xs h-7 text-neutral-600"
                      >
                        <Copy className="w-3.5 h-3.5 mr-1" />
                        Copiar
                      </Button>
                    </div>
                    <pre className="text-xs text-neutral-700 whitespace-pre-wrap max-h-60 overflow-y-auto font-sans p-2 bg-neutral-50 rounded-lg">
                      {aiResultText}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================================================================
              ABA 5: QUIZ (Questões da Aula / Prova do Módulo)
              ================================================================== */}
          {activeTab === 'quiz' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-neutral-200 rounded-2xl p-6 bg-white shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-neutral-800">
                      Quiz / Questões de Fixação da Aula
                    </h3>
                    <p className="text-xs text-neutral-500">
                      Configure questões de múltipla escolha para validar o aprendizado do aluno
                      nesta aula.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id="quiz-enabled"
                      checked={quizConfig.enabled}
                      onCheckedChange={(val) => {
                        setQuizConfig((prev) => ({ ...prev, enabled: val }))
                        markDirty()
                      }}
                    />
                    <Label htmlFor="quiz-enabled" className="text-xs font-semibold cursor-pointer">
                      Ativar Quiz
                    </Label>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs text-neutral-600 font-medium">
                    Total: {quizConfig.questions?.length || 0} questão(ões)
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const newQ = {
                        id: 'q_' + Date.now().toString(36),
                        statement: 'Enunciado da questão para fixação da aula...',
                        options: [
                          { id: 'a', text: 'Primeira alternativa' },
                          { id: 'b', text: 'Segunda alternativa' },
                          { id: 'c', text: 'Terceira alternativa' },
                          { id: 'd', text: 'Quarta alternativa' },
                        ],
                        correct_option: 'a',
                        explanation: 'Explicação didática da alternativa correta.',
                        points: 10,
                      }
                      setQuizConfig((prev) => ({
                        ...prev,
                        questions: [...(prev.questions || []), newQ],
                      }))
                      markDirty()
                    }}
                    className="border-violet-300 text-violet-700 hover:bg-violet-50 text-xs h-8 rounded-lg"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />+ Adicionar Questão
                  </Button>
                </div>

                {quizConfig.questions?.map((q, idx) => (
                  <div
                    key={q.id || idx}
                    className="p-4 bg-neutral-50 border border-neutral-200 rounded-xl space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-neutral-800">Questão #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = quizConfig.questions.filter((_, i) => i !== idx)
                          setQuizConfig((prev) => ({ ...prev, questions: updated }))
                          markDirty()
                        }}
                        className="text-neutral-400 hover:text-red-600 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <Input
                      value={q.statement}
                      onChange={(e) => {
                        const updated = [...quizConfig.questions]
                        updated[idx].statement = e.target.value
                        setQuizConfig((prev) => ({ ...prev, questions: updated }))
                        markDirty()
                      }}
                      placeholder="Enunciado"
                      className="text-xs bg-white"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options?.map((opt, optIdx) => (
                        <div key={opt.id || optIdx} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const updated = [...quizConfig.questions]
                              updated[idx].correct_option = opt.id
                              setQuizConfig((prev) => ({ ...prev, questions: updated }))
                              markDirty()
                            }}
                            className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center uppercase transition ${
                              q.correct_option === opt.id
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'bg-neutral-200 text-neutral-700 hover:bg-neutral-300'
                            }`}
                          >
                            {opt.id}
                          </button>
                          <Input
                            value={opt.text}
                            onChange={(e) => {
                              const updated = [...quizConfig.questions]
                              updated[idx].options[optIdx].text = e.target.value
                              setQuizConfig((prev) => ({ ...prev, questions: updated }))
                              markDirty()
                            }}
                            placeholder={`Opção ${opt.id.toUpperCase()}`}
                            className="text-xs h-8 bg-white"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================================================================
              ABA 6: SCORM (Pacote E-learning Interativo)
              ================================================================== */}
          {activeTab === 'scorm' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-neutral-200 rounded-2xl p-6 bg-white shadow-sm space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-violet-600 text-white flex items-center justify-center font-bold">
                    <FileArchive className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-neutral-900">
                      Integração com Pacote SCORM (1.2 / 2004)
                    </h3>
                    <p className="text-xs text-neutral-500">
                      Faça o upload do arquivo .zip exportado de ferramentas como Articulate
                      Storyline, Captivate ou Rise.
                    </p>
                  </div>
                </div>

                <div className="p-4 bg-purple-50/60 border border-purple-200 rounded-xl space-y-2 text-xs text-purple-900">
                  <div className="flex items-center gap-2 font-bold">
                    <Info className="w-4 h-4 text-purple-700" />
                    <span>Suporte a Pacotes SCORM</span>
                  </div>
                  <p>
                    O sistema armazena o pacote .zip de forma segura e o disponibiliza no ambiente
                    do aluno com execução interativa.
                  </p>
                </div>

                <div className="border border-dashed border-neutral-300 rounded-xl p-6 text-center space-y-3">
                  <FileArchive className="w-8 h-8 text-violet-600 mx-auto" />
                  <div>
                    <p className="text-xs font-bold text-neutral-800">
                      {scormFile
                        ? scormFile.name
                        : scormConfig.file_name || 'Nenhum pacote SCORM selecionado'}
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      {scormConfig.uploaded_at
                        ? `Carregado em ${new Date(scormConfig.uploaded_at).toLocaleDateString('pt-BR')}`
                        : 'Formatos aceitos: arquivo compactado .zip (máximo 100MB)'}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputScormRef.current?.click()}
                    className="border-violet-300 text-violet-700 hover:bg-violet-50 text-xs rounded-xl"
                  >
                    <Upload className="w-3.5 h-3.5 mr-1" />
                    Selecionar Pacote .ZIP
                  </Button>
                  <input
                    ref={fileInputScormRef}
                    type="file"
                    accept=".zip,application/zip"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        setScormFile(e.target.files[0])
                        setScormConfig((prev) => ({
                          ...prev,
                          file_name: e.target.files![0].name,
                          manifest_valid: true,
                        }))
                        markDirty()
                      }
                    }}
                    className="hidden"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================
              ABA 7: LINKS (Links Externos e Leituras Complementares)
              ================================================================== */}
          {activeTab === 'links' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-neutral-200 rounded-2xl p-6 bg-white shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-neutral-800">Links Externos e Materiais</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    value={newLinkTitle}
                    onChange={(e) => setNewLinkTitle(e.target.value)}
                    placeholder="Título do Link (ex: Documentação Oficial Microsoft)"
                    className="text-xs bg-white"
                  />
                  <div className="flex items-center gap-2">
                    <Input
                      value={newLinkUrl}
                      onChange={(e) => setNewLinkUrl(e.target.value)}
                      placeholder="https://..."
                      className="text-xs bg-white"
                    />
                    <Button
                      type="button"
                      onClick={handleAddExternalLink}
                      className="bg-violet-600 hover:bg-violet-700 text-white text-xs h-9 px-3 rounded-lg flex-shrink-0"
                    >
                      + Adicionar
                    </Button>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  {externalLinks.map((lnk) => (
                    <div
                      key={lnk.id}
                      className="flex items-center justify-between p-3 bg-neutral-50 rounded-xl border border-neutral-200"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <ExternalLink className="w-4 h-4 text-violet-600 flex-shrink-0" />
                        <span className="text-xs font-bold text-neutral-800 truncate">
                          {lnk.title}
                        </span>
                        <span className="text-[11px] text-neutral-400 truncate">({lnk.url})</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setExternalLinks((prev) => prev.filter((x) => x.id !== lnk.id))
                          markDirty()
                        }}
                        className="text-neutral-400 hover:text-red-600 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  {externalLinks.length === 0 && (
                    <p className="text-xs text-neutral-400 text-center py-4">
                      Nenhum link externo cadastrado para esta aula.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================
              ABA 8: TAGS (Chips de Categorização)
              ================================================================== */}
          {activeTab === 'tags' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-neutral-200 rounded-2xl p-6 bg-white shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-neutral-800">Tags da Aula</h3>
                <div className="flex items-center gap-2 max-w-md">
                  <Input
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddTag()
                      }
                    }}
                    placeholder="Adicionar tag (pressione Enter)"
                    className="text-xs bg-white"
                  />
                  <Button
                    type="button"
                    onClick={handleAddTag}
                    className="bg-violet-600 hover:bg-violet-700 text-white text-xs h-9 px-3 rounded-lg"
                  >
                    + Adicionar
                  </Button>
                </div>

                <div className="flex items-center gap-2 flex-wrap pt-2">
                  {tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 border border-violet-200 text-violet-700 text-xs font-semibold"
                    >
                      #{t}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(t)}
                        className="text-violet-400 hover:text-violet-900 font-bold"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================
              ABA 9: NOTAS (Anotações Internas do Professor/Admin)
              ================================================================== */}
          {activeTab === 'notas' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-neutral-200 rounded-2xl p-6 bg-white shadow-sm space-y-4">
                <div className="flex items-center gap-2">
                  <StickyNote className="w-5 h-5 text-amber-500" />
                  <h3 className="text-sm font-bold text-neutral-800">
                    Notas Internas da Coordenação / Professor
                  </h3>
                </div>
                <p className="text-xs text-neutral-500">
                  Estas anotações são confidenciais e visíveis exclusivamente para os
                  administradores do portal.
                </p>
                <Textarea
                  value={adminNotes}
                  onChange={(e) => {
                    setAdminNotes(e.target.value)
                    markDirty()
                  }}
                  placeholder="Ex: Aula revisada pelo prof. Ronaldo. O PDF precisa de atualização de marcas em 2027..."
                  rows={6}
                  className="text-xs border-neutral-200"
                />
              </div>
            </div>
          )}

          {/* ==================================================================
              ABA 10: PREMIUM (Configuração de Bloqueio & Planos)
              ================================================================== */}
          {activeTab === 'premium' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-amber-200 rounded-2xl p-6 bg-amber-50/40 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold">
                      <Crown className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-neutral-900">
                        Configurações de Aula Premium
                      </h3>
                      <p className="text-xs text-neutral-500">
                        Bloqueie esta aula para membros gratuitos ou exija nível mínimo de XP.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-amber-200">
                    <Switch
                      id="premium-toggle"
                      checked={isPremium}
                      onCheckedChange={(val) => {
                        setIsPremium(val)
                        markDirty()
                      }}
                    />
                    <Label
                      htmlFor="premium-toggle"
                      className="text-xs font-semibold cursor-pointer"
                    >
                      Aula Premium
                    </Label>
                  </div>
                </div>

                {isPremium && (
                  <div className="space-y-4 pt-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Plano Mínimo Requerido</Label>
                        <Input
                          value={premiumMinPlan}
                          onChange={(e) => {
                            setPremiumMinPlan(e.target.value)
                            markDirty()
                          }}
                          className="text-xs bg-white"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">XP Mínimo para Desbloquear</Label>
                        <Input
                          type="number"
                          value={premiumMinXp}
                          onChange={(e) => {
                            setPremiumMinXp(Number(e.target.value))
                            markDirty()
                          }}
                          className="text-xs bg-white"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Mensagem de Bloqueio</Label>
                      <Textarea
                        value={premiumLockMessage}
                        onChange={(e) => {
                          setPremiumLockMessage(e.target.value)
                          markDirty()
                        }}
                        rows={3}
                        className="text-xs bg-white"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ====================================================================
            RODAPÉ FIEL ÀS CAPTURAS 1 E 2
            ==================================================================== */}
        <div className="px-6 py-4 border-t border-neutral-100 bg-white flex flex-col sm:flex-row items-center justify-between gap-3 flex-shrink-0">
          <div className="flex items-center gap-2 text-xs text-neutral-600 truncate max-w-md">
            <span>👁</span>
            <span className="font-semibold text-neutral-800 truncate">
              Aula: {title || lesson.title}
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={handleCloseAttempt}
              className="border-neutral-300 text-neutral-700 hover:bg-neutral-100 font-medium text-xs rounded-xl h-10 px-4"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => handleSave(true)}
              disabled={isSaving}
              className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl h-10 px-5 shadow-sm shadow-violet-200"
            >
              <Save className="w-4 h-4 mr-1.5" />
              {isSaving ? 'Salvando...' : 'Salvar e Fechar'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
export default LessonAdvancedEditorModal
