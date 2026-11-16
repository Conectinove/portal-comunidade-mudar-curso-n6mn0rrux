import { useState, useEffect, useMemo } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Sparkles,
  Type,
  Palette,
  Layers,
  Save,
  RotateCcw,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Settings,
  GraduationCap,
  Boxes,
  Workflow,
  Search,
  Code,
  Upload,
  Globe,
  Copy,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  FileText,
  ExternalLink,
  ShieldAlert,
  Flame,
  Heart,
  Gauge,
  Activity,
  Zap,
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import {
  TypingLabCustomizationConfig,
  DEFAULT_TYPING_LAB_CUSTOMIZATION,
  saveTypingLabCustomization,
} from '@/services/typingLabCustomizationService'

interface EdicaoAvancadaTypingLabModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  config: TypingLabCustomizationConfig
  materials: Array<{
    id: string
    title: string
    category?: string
    program_name?: string
    level?: string
    min_wpm?: number
    min_accuracy?: number
    active?: boolean
  }>
  onConfigSaved: (config: TypingLabCustomizationConfig) => void
}

const PRESET_COLORS = [
  { id: 'violeta', label: 'Violeta MudarCurso', hex: '#8b5cf6' },
  { id: 'roxo', label: 'Roxo Índigo', hex: '#6366f1' },
  { id: 'azul', label: 'Azul Conexão', hex: '#3b82f6' },
  { id: 'verde', label: 'Verde Esmeralda', hex: '#10b981' },
  { id: 'ambar', label: 'Âmbar Dourado', hex: '#f59e0b' },
  { id: 'rosa', label: 'Rosa Pink', hex: '#ec4899' },
  { id: 'ciano', label: 'Ciano Vibrante', hex: '#06b6d4' },
]

export function EdicaoAvancadaTypingLabModal({
  open,
  onOpenChange,
  config,
  materials,
  onConfigSaved,
}: EdicaoAvancadaTypingLabModalProps) {
  const [form, setForm] = useState<TypingLabCustomizationConfig>(config)
  const [activeTab, setActiveTab] = useState<string>('geral')
  const [saving, setSaving] = useState(false)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)

  // Estado do importador (CSV / JSON)
  const [importRawText, setImportRawText] = useState('')
  const [importRows, setImportRows] = useState<
    Array<{
      line: number
      title: string
      category: string
      min_wpm: number
      status: 'ok' | 'warn' | 'error'
      msg: string
    }>
  >([])

  // Sincronizar ao abrir
  useEffect(() => {
    if (open) {
      const cloned = JSON.parse(JSON.stringify(config)) as TypingLabCustomizationConfig
      if (!cloned.lessons_override || cloned.lessons_override.length === 0) {
        cloned.lessons_override = materials.map((m, idx) => ({
          id: m.id,
          title: m.title,
          category: m.category || 'Textos Inspirados',
          program_name: m.program_name || 'Manifesto & Movimento',
          level: m.level || 'iniciante',
          min_wpm: m.min_wpm || 20,
          min_accuracy: m.min_accuracy || 90,
          visible: m.active !== false,
          order: idx + 1,
        }))
      }
      setForm(cloned)
    }
  }, [open, config, materials])

  // ===================== REORDENAR E VISIBILIDADE DE LIÇÕES =====================
  const handleMoveLesson = (index: number, direction: 'up' | 'down') => {
    setForm((prev) => {
      const targetIndex = direction === 'up' ? index - 1 : index + 1
      if (targetIndex < 0 || targetIndex >= prev.lessons_override.length) return prev
      const nextList = [...prev.lessons_override]
      const [moved] = nextList.splice(index, 1)
      nextList.splice(targetIndex, 0, moved)
      const reordered = nextList.map((item, idx) => ({ ...item, order: idx + 1 }))
      return { ...prev, lessons_override: reordered }
    })
  }

  const handleToggleLessonVisible = (index: number) => {
    setForm((prev) => {
      const nextList = [...prev.lessons_override]
      nextList[index] = { ...nextList[index], visible: !nextList[index].visible }
      return { ...prev, lessons_override: nextList }
    })
  }

  const handleUpdateLessonTitle = (index: number, title: string) => {
    setForm((prev) => {
      const nextList = [...prev.lessons_override]
      nextList[index] = { ...nextList[index], title }
      return { ...prev, lessons_override: nextList }
    })
  }

  // ===================== RESTAURAR PADRÕES =====================
  const handleResetSection = (section: string) => {
    if (
      !confirm(
        section === 'tudo'
          ? 'Deseja restaurar todas as configurações do Typing Lab para os padrões de fábrica?'
          : `Deseja restaurar os padrões da aba selecionada?`,
      )
    ) {
      return
    }

    if (section === 'tudo') {
      const base = JSON.parse(JSON.stringify(DEFAULT_TYPING_LAB_CUSTOMIZATION))
      base.lessons_override = materials.map((m, idx) => ({
        id: m.id,
        title: m.title,
        category: m.category || 'Textos Inspirados',
        program_name: m.program_name || 'Manifesto & Movimento',
        level: m.level || 'iniciante',
        min_wpm: m.min_wpm || 20,
        min_accuracy: m.min_accuracy || 90,
        visible: true,
        order: idx + 1,
      }))
      setForm(base)
      toast({
        title: 'Restaurado',
        description: 'Configurações completas restauradas para o padrão.',
      })
      return
    }

    if (section === 'geral') {
      setForm((prev) => ({
        ...prev,
        portal_name: DEFAULT_TYPING_LAB_CUSTOMIZATION.portal_name,
        portal_description: DEFAULT_TYPING_LAB_CUSTOMIZATION.portal_description,
        tagline: DEFAULT_TYPING_LAB_CUSTOMIZATION.tagline,
        welcome_message: DEFAULT_TYPING_LAB_CUSTOMIZATION.welcome_message,
        contact_email: DEFAULT_TYPING_LAB_CUSTOMIZATION.contact_email,
        contact_whatsapp: DEFAULT_TYPING_LAB_CUSTOMIZATION.contact_whatsapp,
        maintenance_mode: DEFAULT_TYPING_LAB_CUSTOMIZATION.maintenance_mode,
      }))
    } else if (section === 'pedagogico') {
      setForm((prev) => ({
        ...prev,
        grading_system: DEFAULT_TYPING_LAB_CUSTOMIZATION.grading_system,
        min_grade_pass: DEFAULT_TYPING_LAB_CUSTOMIZATION.min_grade_pass,
        quiz_max_attempts: DEFAULT_TYPING_LAB_CUSTOMIZATION.quiz_max_attempts,
        attendance_required: DEFAULT_TYPING_LAB_CUSTOMIZATION.attendance_required,
        min_attendance_pct: DEFAULT_TYPING_LAB_CUSTOMIZATION.min_attendance_pct,
        auto_certificate_enabled: DEFAULT_TYPING_LAB_CUSTOMIZATION.auto_certificate_enabled,
        auto_certificate_min_progress:
          DEFAULT_TYPING_LAB_CUSTOMIZATION.auto_certificate_min_progress,
        sequential_modules_locked: DEFAULT_TYPING_LAB_CUSTOMIZATION.sequential_modules_locked,
        drip_content_enabled: DEFAULT_TYPING_LAB_CUSTOMIZATION.drip_content_enabled,
      }))
    } else if (section === 'modulos') {
      setForm((prev) => ({
        ...prev,
        modules_active: { ...DEFAULT_TYPING_LAB_CUSTOMIZATION.modules_active },
      }))
    } else if (section === 'integracoes') {
      setForm((prev) => ({
        ...prev,
        integration_whatsapp_suri_endpoint:
          DEFAULT_TYPING_LAB_CUSTOMIZATION.integration_whatsapp_suri_endpoint,
        integration_whatsapp_suri_token:
          DEFAULT_TYPING_LAB_CUSTOMIZATION.integration_whatsapp_suri_token,
        integration_email_sender: DEFAULT_TYPING_LAB_CUSTOMIZATION.integration_email_sender,
        integration_ga4_id: DEFAULT_TYPING_LAB_CUSTOMIZATION.integration_ga4_id,
        integration_meta_pixel_id: DEFAULT_TYPING_LAB_CUSTOMIZATION.integration_meta_pixel_id,
      }))
    } else if (section === 'seo') {
      setForm((prev) => ({
        ...prev,
        seo_meta_title: DEFAULT_TYPING_LAB_CUSTOMIZATION.seo_meta_title,
        seo_meta_description: DEFAULT_TYPING_LAB_CUSTOMIZATION.seo_meta_description,
        seo_keywords: DEFAULT_TYPING_LAB_CUSTOMIZATION.seo_keywords,
        seo_canonical_url: DEFAULT_TYPING_LAB_CUSTOMIZATION.seo_canonical_url,
        seo_og_image: DEFAULT_TYPING_LAB_CUSTOMIZATION.seo_og_image,
        seo_published: DEFAULT_TYPING_LAB_CUSTOMIZATION.seo_published,
        seo_featured: DEFAULT_TYPING_LAB_CUSTOMIZATION.seo_featured,
        seo_noindex: DEFAULT_TYPING_LAB_CUSTOMIZATION.seo_noindex,
      }))
    } else if (section === 'subdominio') {
      setForm((prev) => ({
        ...prev,
        custom_subdomain: DEFAULT_TYPING_LAB_CUSTOMIZATION.custom_subdomain,
      }))
    } else if (section === 'mecanicos') {
      setForm((prev) => ({
        ...prev,
        mechanics: { ...DEFAULT_TYPING_LAB_CUSTOMIZATION.mechanics },
      }))
    } else if (section === 'textos') {
      setForm((prev) => ({
        ...prev,
        hero_title: DEFAULT_TYPING_LAB_CUSTOMIZATION.hero_title,
        hero_badge: DEFAULT_TYPING_LAB_CUSTOMIZATION.hero_badge,
        hero_description: DEFAULT_TYPING_LAB_CUSTOMIZATION.hero_description,
        motivational_quote: DEFAULT_TYPING_LAB_CUSTOMIZATION.motivational_quote,
        help_card_title: DEFAULT_TYPING_LAB_CUSTOMIZATION.help_card_title,
        help_card_text: DEFAULT_TYPING_LAB_CUSTOMIZATION.help_card_text,
      }))
    } else if (section === 'aparencia') {
      setForm((prev) => ({
        ...prev,
        accent_color: DEFAULT_TYPING_LAB_CUSTOMIZATION.accent_color,
        default_keyboard_layout: DEFAULT_TYPING_LAB_CUSTOMIZATION.default_keyboard_layout,
        default_session_duration: DEFAULT_TYPING_LAB_CUSTOMIZATION.default_session_duration,
        show_keyboard_default: DEFAULT_TYPING_LAB_CUSTOMIZATION.show_keyboard_default,
        highlight_next_key_default: DEFAULT_TYPING_LAB_CUSTOMIZATION.highlight_next_key_default,
        live_wpm_default: DEFAULT_TYPING_LAB_CUSTOMIZATION.live_wpm_default,
        backspace_penalty_default: DEFAULT_TYPING_LAB_CUSTOMIZATION.backspace_penalty_default,
      }))
    } else if (section === 'licoes') {
      setForm((prev) => ({
        ...prev,
        lessons_override: materials.map((m, idx) => ({
          id: m.id,
          title: m.title,
          category: m.category || 'Textos Inspirados',
          program_name: m.program_name || 'Manifesto & Movimento',
          level: m.level || 'iniciante',
          min_wpm: m.min_wpm || 20,
          min_accuracy: m.min_accuracy || 90,
          visible: true,
          order: idx + 1,
        })),
      }))
    }
    toast({ title: 'Restaurado', description: 'Valores restaurados para o padrão!' })
  }

  // ===================== SALVAR =====================
  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await saveTypingLabCustomization(form)
      onConfigSaved(form)
      toast({
        title: 'Sucesso',
        description: res.persistedInCloud
          ? 'Edição Avançada do Typing Lab salva com sucesso no PocketBase!'
          : 'Edição Avançada salva no cache!',
      })
      onOpenChange(false)
    } catch (err) {
      console.error('Erro ao salvar personalização do Typing Lab:', err)
      toast({
        title: 'Erro',
        description: 'Falha ao salvar customizações do Typing Lab.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  // ===================== CHECKLIST SEO AO VIVO =====================
  const seoChecklist = useMemo(() => {
    const titleLen = form.seo_meta_title.trim().length
    const descLen = form.seo_meta_description.trim().length
    const hasKeywords = form.seo_keywords.trim().length > 0
    const hasCanonical = form.seo_canonical_url.trim().startsWith('http')
    const hasOgImage = form.seo_og_image.trim().startsWith('http')

    const items: Array<{
      id: string
      label: string
      type: 'ok' | 'warn' | 'error'
      message: string
    }> = []

    // Title
    if (titleLen === 0) {
      items.push({
        id: 'title_empty',
        label: 'Meta Title',
        type: 'error',
        message: 'Título ausente (ideal: 30 a 60 caracteres).',
      })
    } else if (titleLen < 30 || titleLen > 65) {
      items.push({
        id: 'title_length',
        label: 'Meta Title',
        type: 'warn',
        message: `Título com ${titleLen} caracteres (ideal: 30–60).`,
      })
    } else {
      items.push({
        id: 'title_ok',
        label: 'Meta Title',
        type: 'ok',
        message: `Tamanho perfeito (${titleLen}/60 chars).`,
      })
    }

    // Description
    if (descLen === 0) {
      items.push({
        id: 'desc_empty',
        label: 'Meta Description',
        type: 'error',
        message: 'Descrição ausente (ideal: 70 a 160 caracteres).',
      })
    } else if (descLen < 70 || descLen > 165) {
      items.push({
        id: 'desc_length',
        label: 'Meta Description',
        type: 'warn',
        message: `Descrição com ${descLen} caracteres (ideal: 70–160).`,
      })
    } else {
      items.push({
        id: 'desc_ok',
        label: 'Meta Description',
        type: 'ok',
        message: `Tamanho perfeito (${descLen}/160 chars).`,
      })
    }

    // OG Image
    if (!hasOgImage) {
      items.push({
        id: 'og_missing',
        label: 'Imagem de Compartilhamento (OG)',
        type: 'error',
        message: 'URL da imagem OG ausente. O link no WhatsApp ficará sem foto.',
      })
    } else {
      items.push({
        id: 'og_ok',
        label: 'Imagem de Compartilhamento (OG)',
        type: 'ok',
        message: 'Imagem configurada corretamente.',
      })
    }

    // Canonical
    if (!hasCanonical) {
      items.push({
        id: 'canonical_warn',
        label: 'URL Canônica',
        type: 'warn',
        message: 'Canonical ausente ou inválida (recomendado para evitar conteúdo duplicado).',
      })
    } else {
      items.push({
        id: 'canonical_ok',
        label: 'URL Canônica',
        type: 'ok',
        message: 'Canonical válida e indexável.',
      })
    }

    // Keywords
    if (!hasKeywords) {
      items.push({
        id: 'kw_warn',
        label: 'Palavras-Chave',
        type: 'warn',
        message: 'Nenhuma palavra-chave configurada.',
      })
    } else {
      items.push({
        id: 'kw_ok',
        label: 'Palavras-Chave',
        type: 'ok',
        message: 'Palavras-chave preenchidas.',
      })
    }

    // Indexação
    if (form.seo_noindex) {
      items.push({
        id: 'noindex_warn',
        label: 'Diretiva NoIndex',
        type: 'warn',
        message: 'Ativado: o Google NÃO vai indexar esta página nos resultados.',
      })
    } else {
      items.push({
        id: 'index_ok',
        label: 'Indexação no Google',
        type: 'ok',
        message: 'Página liberada para indexação pública.',
      })
    }

    const errorsCount = items.filter((i) => i.type === 'error').length
    const warnsCount = items.filter((i) => i.type === 'warn').length
    const oksCount = items.filter((i) => i.type === 'ok').length
    const score = Math.round((oksCount / items.length) * 100)

    return { items, errorsCount, warnsCount, oksCount, score }
  }, [
    form.seo_meta_title,
    form.seo_meta_description,
    form.seo_keywords,
    form.seo_canonical_url,
    form.seo_og_image,
    form.seo_noindex,
  ])

  // ===================== EMBED CODES =====================
  const portalUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/typing-lab`
      : 'https://mudarcurso.com.br/typing-lab'
  const iframeCode = `<iframe\n  src="${portalUrl}?embed=true"\n  width="100%"\n  height="700"\n  frameborder="0"\n  allow="keyboard"\n  style="border-radius:16px; border:1px solid #e2e8f0; overflow:hidden;"\n></iframe>`
  const scriptEmbedCode = `<script\n  src="${typeof window !== 'undefined' ? window.location.origin : 'https://mudarcurso.com.br'}/embed-typing-lab.js"\n  data-portal-url="${portalUrl}"\n  data-theme="${form.embed_theme}"\n  async\n></script>`

  const handleCopyCode = (code: string, label: string) => {
    navigator.clipboard.writeText(code)
    setCopiedCode(label)
    toast({ title: 'Copiado', description: `Código de embed (${label}) copiado com sucesso!` })
    setTimeout(() => setCopiedCode(null), 2500)
  }

  // ===================== PARSER DO IMPORTADOR =====================
  const handleValidateImport = () => {
    if (!importRawText.trim()) {
      toast({
        title: 'Atenção',
        description: 'Cole um conteúdo CSV ou JSON para validar.',
        variant: 'destructive',
      })
      return
    }

    const lines = importRawText.trim().split('\n')
    const parsed: Array<{
      line: number
      title: string
      category: string
      min_wpm: number
      status: 'ok' | 'warn' | 'error'
      msg: string
    }> = []

    // Tentar JSON primeiro
    if (importRawText.trim().startsWith('[') || importRawText.trim().startsWith('{')) {
      try {
        const json = JSON.parse(importRawText.trim())
        const arr = Array.isArray(json) ? json : [json]
        arr.forEach((it, idx) => {
          const t = String(it.title || it.nome || '')
          const cat = String(it.category || it.categoria || 'Geral')
          const wpm = Number(it.min_wpm || it.wpm || 20)
          if (!t) {
            parsed.push({
              line: idx + 1,
              title: '—',
              category: cat,
              min_wpm: wpm,
              status: 'error',
              msg: 'Título da lição ausente',
            })
          } else if (wpm < 10 || wpm > 150) {
            parsed.push({
              line: idx + 1,
              title: t,
              category: cat,
              min_wpm: wpm,
              status: 'warn',
              msg: 'WPM fora do intervalo comum (10 a 150)',
            })
          } else {
            parsed.push({
              line: idx + 1,
              title: t,
              category: cat,
              min_wpm: wpm,
              status: 'ok',
              msg: 'Pronto para importar',
            })
          }
        })
        setImportRows(parsed)
        toast({
          title: 'Validação Concluída',
          description: `${parsed.length} itens validados no JSON.`,
        })
        return
      } catch (err) {
        // Se falhar JSON, processa como CSV
      }
    }

    // Processar CSV (delimitador , ou ;)
    lines.forEach((rawLine, idx) => {
      const line = rawLine.trim()
      if (!line) return
      // Pular cabeçalho
      if (
        idx === 0 &&
        (line.toLowerCase().includes('titulo') || line.toLowerCase().includes('title'))
      ) {
        return
      }
      const sep = line.includes(';') ? ';' : ','
      const parts = line.split(sep).map((p) => p.trim().replace(/^"|"$/g, ''))
      const title = parts[0] || ''
      const category = parts[1] || 'Importado'
      const min_wpm = Number(parts[2]) || 25

      if (!title) {
        parsed.push({
          line: idx + 1,
          title: '—',
          category,
          min_wpm,
          status: 'error',
          msg: 'Linha sem título de lição',
        })
      } else if (min_wpm < 15 || min_wpm > 150) {
        parsed.push({
          line: idx + 1,
          title,
          category,
          min_wpm,
          status: 'warn',
          msg: 'Meta de WPM fora da faixa usual (15–150)',
        })
      } else {
        parsed.push({
          line: idx + 1,
          title,
          category,
          min_wpm,
          status: 'ok',
          msg: 'Válido para inserção',
        })
      }
    })

    setImportRows(parsed)
    toast({
      title: 'Validação Concluída',
      description: `${parsed.length} linhas validadas com sucesso!`,
    })
  }

  const handleApplyImport = () => {
    const validRows = importRows.filter((r) => r.status !== 'error')
    if (validRows.length === 0) {
      toast({
        title: 'Atenção',
        description: 'Nenhuma linha válida encontrada para importar.',
        variant: 'destructive',
      })
      return
    }

    const newLessons = validRows.map((r, idx) => ({
      id: `imported_${Date.now()}_${idx}`,
      title: r.title,
      category: r.category,
      program_name: 'Importação Externa',
      level: 'iniciante',
      min_wpm: r.min_wpm,
      min_accuracy: 90,
      visible: true,
      order: form.lessons_override.length + idx + 1,
    }))

    setForm((prev) => ({
      ...prev,
      lessons_override: [...prev.lessons_override, ...newLessons],
    }))

    toast({
      title: 'Importação Anexada',
      description: `${newLessons.length} novas lições foram anexadas à aba Lições & Conteúdo! Clique em Salvar para persistir.`,
    })
    setImportRows([])
    setImportRawText('')
    setActiveTab('licoes')
  }

  // Toggle de todos os módulos
  const handleToggleAllModules = (activate: boolean) => {
    setForm((prev) => ({
      ...prev,
      modules_active: {
        typing_lab: activate,
        quizzes: activate,
        certificates: activate,
        gamification: activate,
        community: activate,
        forum: activate,
        reports: activate,
        ranking: activate,
        playbook: activate,
      },
    }))
    toast({
      title: 'Módulos',
      description: activate
        ? 'Todos os módulos foram ativados!'
        : 'Todos os módulos foram desativados.',
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="dialog-fullscreen-mobile max-w-5xl max-h-[92vh] flex flex-col p-0 overflow-hidden border-violet-200 dark:border-violet-900 bg-white dark:bg-neutral-900 rounded-[24px] shadow-2xl">
        <DialogHeader className="p-6 pb-3 border-b border-neutral-100 dark:border-neutral-800 bg-violet-50/50 dark:bg-violet-950/20">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white shadow-xs">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <DialogTitle className="text-xl font-black text-neutral-900 dark:text-white flex items-center gap-2">
                Edição Avançada Master — Typing Lab
                <Badge
                  variant="outline"
                  className="text-[10px] bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 border-violet-300"
                >
                  11 Abas
                </Badge>
              </DialogTitle>
              <DialogDescription className="text-xs text-neutral-500 dark:text-neutral-400">
                Painel exclusivo de governança completa: pedagógico, SEO em tempo real, embed,
                importador, regras e identidade.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            {/* LISTAGEM DAS 12 ABAS (COM MECÂNICOS AVANÇADOS) */}
            <TabsList className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-1 bg-neutral-100 dark:bg-neutral-800/80 p-1.5 rounded-2xl mb-4 h-auto">
              <TabsTrigger
                value="geral"
                className="rounded-xl text-[11px] font-bold py-2 gap-1 data-[state=active]:bg-white dark:data-[state=active]:bg-neutral-900 shadow-xs"
              >
                <Settings className="h-3 w-3" />
                Geral
              </TabsTrigger>
              <TabsTrigger
                value="mecanicos"
                className="rounded-xl text-[11px] font-bold py-2 gap-1 data-[state=active]:bg-white dark:data-[state=active]:bg-neutral-900 shadow-xs text-violet-700 dark:text-violet-300"
              >
                <Flame className="h-3 w-3 text-rose-500 animate-pulse" />
                Mecânicos
              </TabsTrigger>
              <TabsTrigger
                value="pedagogico"
                className="rounded-xl text-[11px] font-bold py-2 gap-1 data-[state=active]:bg-white dark:data-[state=active]:bg-neutral-900 shadow-xs"
              >
                <GraduationCap className="h-3 w-3" />
                Pedagógico
              </TabsTrigger>
              <TabsTrigger
                value="modulos"
                className="rounded-xl text-[11px] font-bold py-2 gap-1 data-[state=active]:bg-white dark:data-[state=active]:bg-neutral-900 shadow-xs"
              >
                <Boxes className="h-3 w-3" />
                Módulos
              </TabsTrigger>
              <TabsTrigger
                value="integracoes"
                className="rounded-xl text-[11px] font-bold py-2 gap-1 data-[state=active]:bg-white dark:data-[state=active]:bg-neutral-900 shadow-xs"
              >
                <Workflow className="h-3 w-3" />
                Integrações
              </TabsTrigger>
              <TabsTrigger
                value="seo"
                className="rounded-xl text-[11px] font-bold py-2 gap-1 data-[state=active]:bg-white dark:data-[state=active]:bg-neutral-900 shadow-xs"
              >
                <Search className="h-3 w-3" />
                SEO
              </TabsTrigger>
              <TabsTrigger
                value="embed"
                className="rounded-xl text-[11px] font-bold py-2 gap-1 data-[state=active]:bg-white dark:data-[state=active]:bg-neutral-900 shadow-xs"
              >
                <Code className="h-3 w-3" />
                Embed
              </TabsTrigger>
              <TabsTrigger
                value="importar"
                className="rounded-xl text-[11px] font-bold py-2 gap-1 data-[state=active]:bg-white dark:data-[state=active]:bg-neutral-900 shadow-xs"
              >
                <Upload className="h-3 w-3" />
                Importar
              </TabsTrigger>
              <TabsTrigger
                value="subdominio"
                className="rounded-xl text-[11px] font-bold py-2 gap-1 data-[state=active]:bg-white dark:data-[state=active]:bg-neutral-900 shadow-xs"
              >
                <Globe className="h-3 w-3" />
                Subdomínio
              </TabsTrigger>
              <TabsTrigger
                value="aparencia"
                className="rounded-xl text-[11px] font-bold py-2 gap-1 data-[state=active]:bg-white dark:data-[state=active]:bg-neutral-900 shadow-xs"
              >
                <Palette className="h-3 w-3" />
                Aparência
              </TabsTrigger>
              <TabsTrigger
                value="licoes"
                className="rounded-xl text-[11px] font-bold py-2 gap-1 data-[state=active]:bg-white dark:data-[state=active]:bg-neutral-900 shadow-xs"
              >
                <Layers className="h-3 w-3" />
                Lições ({form.lessons_override.length})
              </TabsTrigger>
              <TabsTrigger
                value="textos"
                className="rounded-xl text-[11px] font-bold py-2 gap-1 data-[state=active]:bg-white dark:data-[state=active]:bg-neutral-900 shadow-xs"
              >
                <Type className="h-3 w-3" />
                Textos
              </TabsTrigger>
            </TabsList>

            {/* ABA 1: GERAL */}
            <TabsContent value="geral" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-neutral-900 dark:text-white">
                    Configurações Gerais do Portal & Laboratório
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Defina o título principal do ecossistema, contatos de suporte e chave de modo
                    manutenção.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleResetSection('geral')}
                  className="text-xs text-neutral-500 hover:text-violet-600 gap-1 rounded-lg"
                >
                  <RotateCcw className="h-3 w-3" />
                  Restaurar Geral
                </Button>
              </div>

              <div className="space-y-4 bg-neutral-50 dark:bg-neutral-950/40 p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Nome do Laboratório / Portal
                    </label>
                    <Input
                      value={form.portal_name}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, portal_name: e.target.value }))
                      }
                      className="h-9 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Tagline / Slogan
                    </label>
                    <Input
                      value={form.tagline}
                      onChange={(e) => setForm((prev) => ({ ...prev, tagline: e.target.value }))}
                      className="h-9 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                    Descrição Institucional
                  </label>
                  <Textarea
                    rows={2}
                    value={form.portal_description}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, portal_description: e.target.value }))
                    }
                    className="text-xs"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                    Mensagem de Boas-Vindas aos Novos Praticantes
                  </label>
                  <Input
                    value={form.welcome_message}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, welcome_message: e.target.value }))
                    }
                    className="h-9 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      E-mail Oficial de Contato
                    </label>
                    <Input
                      type="email"
                      value={form.contact_email}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, contact_email: e.target.value }))
                      }
                      className="h-9 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      WhatsApp de Atendimento (com DDI/DDD)
                    </label>
                    <Input
                      value={form.contact_whatsapp}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, contact_whatsapp: e.target.value }))
                      }
                      className="h-9 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30">
                  <div className="space-y-0.5">
                    <span className="font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                      <ShieldAlert className="h-4 w-4 text-amber-600" />
                      Modo Manutenção
                    </span>
                    <p className="text-[11px] text-amber-700 dark:text-amber-300">
                      Quando ativado, os alunos veem um aviso de manutenção programada ao abrir o
                      laboratório.
                    </p>
                  </div>
                  <Switch
                    checked={form.maintenance_mode}
                    onCheckedChange={(c) => setForm((prev) => ({ ...prev, maintenance_mode: c }))}
                  />
                </div>
              </div>
            </TabsContent>

            {/* ABA MECÂNICOS AVANÇADOS & MOTOR DE TREINO */}
            <TabsContent value="mecanicos" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-neutral-900 dark:text-white flex items-center gap-2">
                    Mecânicos Avançados do Motor de Digitação
                    <Badge className="bg-gradient-to-r from-violet-600 to-rose-600 text-white text-[10px] font-black uppercase">
                      Gamificação Ativa
                    </Badge>
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Ative ou desative globalmente combos, pressão, vidas/corações, metrônomo de
                    cadência e detecção de teclas fracas.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleResetSection('mecanicos')}
                  className="text-xs text-neutral-500 hover:text-violet-600 gap-1 rounded-lg"
                >
                  <RotateCcw className="h-3 w-3" />
                  Restaurar Mecânicos
                </Button>
              </div>

              <div className="space-y-3 bg-neutral-50 dark:bg-neutral-950/40 p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 text-xs">
                {/* 1. Combo e Multiplicador de XP */}
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                  <div className="space-y-0.5">
                    <span className="font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                      <Flame className="w-4 h-4 text-rose-500" />
                      Combo & Streak de Acertos Consecutivos (Multiplicador de XP)
                    </span>
                    <p className="text-[11px] text-neutral-500">
                      Recompensa sequências sem erro: 10 acertos dão 1.2x, 25 dão 1.5x e 50 dão 2.0x
                      no XP da sessão.
                    </p>
                  </div>
                  <Switch
                    checked={form.mechanics?.combo_multiplier_enabled !== false}
                    onCheckedChange={(c) =>
                      setForm((prev) => ({
                        ...prev,
                        mechanics: { ...prev.mechanics, combo_multiplier_enabled: c },
                      }))
                    }
                  />
                </div>

                {/* 2. Penalidade de Precisão (Vidas / Corações) */}
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                  <div className="space-y-0.5">
                    <span className="font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                      <Heart className="w-4 h-4 text-red-500" />
                      Penalidade de Precisão (Vidas / Corações de Desafio)
                    </span>
                    <p className="text-[11px] text-neutral-500">
                      Em modo desafio, o aluno inicia com corações que se esgotam a cada erro,
                      exigindo foco máximo.
                    </p>
                  </div>
                  <Switch
                    checked={form.mechanics?.accuracy_penalty_hearts_enabled !== false}
                    onCheckedChange={(c) =>
                      setForm((prev) => ({
                        ...prev,
                        mechanics: { ...prev.mechanics, accuracy_penalty_hearts_enabled: c },
                      }))
                    }
                  />
                </div>

                {/* 3. Modo Palavras Difíceis */}
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                  <div className="space-y-0.5">
                    <span className="font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                      <Zap className="w-4 h-4 text-amber-500" />
                      Modo &quot;Palavras Difíceis&quot; (Acentos, Cedilha, Dígitos e Símbolos)
                    </span>
                    <p className="text-[11px] text-neutral-500">
                      Filtra automaticamente termos de alta complexidade ortográfica do texto para
                      treino concentrado.
                    </p>
                  </div>
                  <Switch
                    checked={form.mechanics?.hard_words_mode_enabled !== false}
                    onCheckedChange={(c) =>
                      setForm((prev) => ({
                        ...prev,
                        mechanics: { ...prev.mechanics, hard_words_mode_enabled: c },
                      }))
                    }
                  />
                </div>

                {/* 4. Modo Ritmo / Cadência */}
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                  <div className="space-y-0.5">
                    <span className="font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                      <Gauge className="w-4 h-4 text-blue-500" />
                      Modo Ritmo / Cadência (Metrônomo Visual & BPM Alvo)
                    </span>
                    <p className="text-[11px] text-neutral-500">
                      Metrônomo visual pulsante para o aluno manter batimento rítmico estável de
                      digitação.
                    </p>
                  </div>
                  <Switch
                    checked={form.mechanics?.rhythm_metronome_enabled !== false}
                    onCheckedChange={(c) =>
                      setForm((prev) => ({
                        ...prev,
                        mechanics: { ...prev.mechanics, rhythm_metronome_enabled: c },
                      }))
                    }
                  />
                </div>

                {/* 5. Modo Zombie / Pressão */}
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                  <div className="space-y-0.5">
                    <span className="font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                      <Activity className="w-4 h-4 text-emerald-500" />
                      Modo Zombie / Pressão (Barra de Invasão por Erros)
                    </span>
                    <p className="text-[11px] text-neutral-500">
                      Cada erro faz a barra de derrota avançar; acertos rápidos empurram a barra de
                      volta.
                    </p>
                  </div>
                  <Switch
                    checked={form.mechanics?.zombie_pressure_enabled !== false}
                    onCheckedChange={(c) =>
                      setForm((prev) => ({
                        ...prev,
                        mechanics: { ...prev.mechanics, zombie_pressure_enabled: c },
                      }))
                    }
                  />
                </div>

                {/* 6. Curva de Velocidade & Calcanhares de Aquiles */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                    <div className="space-y-0.5">
                      <span className="font-bold text-neutral-900 dark:text-white">
                        Curva de Velocidade por Trecho
                      </span>
                      <p className="text-[10px] text-neutral-400">
                        Exibe gráfico temporal de WPM pós-sessão
                      </p>
                    </div>
                    <Switch
                      checked={form.mechanics?.speed_curve_enabled !== false}
                      onCheckedChange={(c) =>
                        setForm((prev) => ({
                          ...prev,
                          mechanics: { ...prev.mechanics, speed_curve_enabled: c },
                        }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                    <div className="space-y-0.5">
                      <span className="font-bold text-neutral-900 dark:text-white">
                        Teclas &quot;Calcanhar de Aquiles&quot;
                      </span>
                      <p className="text-[10px] text-neutral-400">
                        Rastreia teclas com maior erro e gera treino focado
                      </p>
                    </div>
                    <Switch
                      checked={form.mechanics?.achilles_heel_keys_enabled !== false}
                      onCheckedChange={(c) =>
                        setForm((prev) => ({
                          ...prev,
                          mechanics: { ...prev.mechanics, achilles_heel_keys_enabled: c },
                        }))
                      }
                    />
                  </div>
                </div>

                {/* Parâmetros numéricos */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      XP Base por Sessão
                    </label>
                    <Input
                      type="number"
                      min={10}
                      max={200}
                      value={form.mechanics?.base_xp_per_session ?? 35}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          mechanics: {
                            ...prev.mechanics,
                            base_xp_per_session: Number(e.target.value) || 35,
                          },
                        }))
                      }
                      className="h-9 text-xs font-bold"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Meta Padrão WPM
                    </label>
                    <Input
                      type="number"
                      min={15}
                      max={120}
                      value={form.mechanics?.target_wpm_default ?? 55}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          mechanics: {
                            ...prev.mechanics,
                            target_wpm_default: Number(e.target.value) || 55,
                          },
                        }))
                      }
                      className="h-9 text-xs font-bold"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Vidas Iniciais (Modo Desafio)
                    </label>
                    <Input
                      type="number"
                      min={1}
                      max={10}
                      value={form.mechanics?.initial_hearts_count ?? 5}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          mechanics: {
                            ...prev.mechanics,
                            initial_hearts_count: Number(e.target.value) || 5,
                          },
                        }))
                      }
                      className="h-9 text-xs font-bold"
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* ABA 2: PEDAGÓGICO */}
            <TabsContent value="pedagogico" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-neutral-900 dark:text-white">
                    Diretrizes e Regras Pedagógicas
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Critérios de notas, aprovação em lições, presença mínima e emissão de
                    certificados.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleResetSection('pedagogico')}
                  className="text-xs text-neutral-500 hover:text-violet-600 gap-1 rounded-lg"
                >
                  <RotateCcw className="h-3 w-3" />
                  Restaurar Pedagógico
                </Button>
              </div>

              <div className="space-y-4 bg-neutral-50 dark:bg-neutral-950/40 p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Sistema de Avaliação
                    </label>
                    <select
                      value={form.grading_system}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, grading_system: e.target.value as any }))
                      }
                      className="w-full h-9 px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-bold"
                    >
                      <option value="percentual">Percentual (0 a 100%)</option>
                      <option value="pontos_10">Escala de Pontos (0 a 10)</option>
                      <option value="conceito">Conceitual (A, B, C, D)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Nota Mínima de Aprovação (%)
                    </label>
                    <Input
                      type="number"
                      min={50}
                      max={100}
                      value={form.min_grade_pass}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          min_grade_pass: Number(e.target.value) || 70,
                        }))
                      }
                      className="h-9 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Tentativas Máximas em Quizzes
                    </label>
                    <Input
                      type="number"
                      min={1}
                      max={10}
                      value={form.quiz_max_attempts}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          quiz_max_attempts: Number(e.target.value) || 3,
                        }))
                      }
                      className="h-9 text-xs font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                  <div className="p-3 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-neutral-800 dark:text-neutral-200">
                        Frequência Obrigatória
                      </span>
                      <Switch
                        checked={form.attendance_required}
                        onCheckedChange={(c) =>
                          setForm((prev) => ({ ...prev, attendance_required: c }))
                        }
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-neutral-400">Presença mínima exigida:</span>
                      <Input
                        type="number"
                        min={50}
                        max={100}
                        value={form.min_attendance_pct}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            min_attendance_pct: Number(e.target.value) || 75,
                          }))
                        }
                        className="h-7 w-20 text-xs font-bold"
                      />
                      <span className="text-xs font-bold">%</span>
                    </div>
                  </div>

                  <div className="p-3 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-neutral-800 dark:text-neutral-200">
                        Certificação Automática
                      </span>
                      <Switch
                        checked={form.auto_certificate_enabled}
                        onCheckedChange={(c) =>
                          setForm((prev) => ({ ...prev, auto_certificate_enabled: c }))
                        }
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-neutral-400">
                        Progresso mínimo exigido:
                      </span>
                      <Input
                        type="number"
                        min={50}
                        max={100}
                        value={form.auto_certificate_min_progress}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            auto_certificate_min_progress: Number(e.target.value) || 100,
                          }))
                        }
                        className="h-7 w-20 text-xs font-bold"
                      />
                      <span className="text-xs font-bold">%</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                    <div>
                      <span className="font-bold block">Trilha Sequencial Obrigatória</span>
                      <span className="text-[10px] text-neutral-400">
                        Exige concluir a lição anterior para liberar a próxima
                      </span>
                    </div>
                    <Switch
                      checked={form.sequential_modules_locked}
                      onCheckedChange={(c) =>
                        setForm((prev) => ({ ...prev, sequential_modules_locked: c }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                    <div>
                      <span className="font-bold block">Liberação Gradual (Drip Content)</span>
                      <span className="text-[10px] text-neutral-400">
                        Libera lições em intervalos de dias pré-programados
                      </span>
                    </div>
                    <Switch
                      checked={form.drip_content_enabled}
                      onCheckedChange={(c) =>
                        setForm((prev) => ({ ...prev, drip_content_enabled: c }))
                      }
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* ABA 3: MÓDULOS */}
            <TabsContent value="modulos" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-neutral-900 dark:text-white">
                    Módulos Ativos do Ecossistema
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Ative ou desative módulos individuais para os alunos deste ambiente.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleToggleAllModules(true)}
                    className="text-xs font-bold rounded-lg"
                  >
                    Ativar Todos
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleResetSection('modulos')}
                    className="text-xs text-neutral-500 hover:text-violet-600 gap-1 rounded-lg"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Restaurar
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {[
                  {
                    key: 'typing_lab',
                    label: 'Laboratório de Digitação',
                    desc: 'Prática de velocidade e precisão',
                  },
                  { key: 'quizzes', label: 'Quizzes & Simulados', desc: 'Avaliações com gabarito' },
                  {
                    key: 'certificates',
                    label: 'Certificados Oficiais',
                    desc: 'Emissão e validação pública com QR',
                  },
                  {
                    key: 'gamification',
                    label: 'Gamificação & XP',
                    desc: 'Níveis, pontos e loja de recompensas',
                  },
                  {
                    key: 'community',
                    label: 'Comunidade & Feed',
                    desc: 'Postagens, reações e troca de ideias',
                  },
                  {
                    key: 'forum',
                    label: 'Fórum de Dúvidas',
                    desc: 'Perguntas e respostas com moderação',
                  },
                  {
                    key: 'reports',
                    label: 'Relatórios do Aluno',
                    desc: 'Painel de evolução e histórico',
                  },
                  {
                    key: 'ranking',
                    label: 'Ranking Semanal & Geral',
                    desc: 'Tabela de líderes por turma e global',
                  },
                  {
                    key: 'playbook',
                    label: 'Playbook do Aluno',
                    desc: 'Guia do estudante e regras pedagógicas',
                  },
                ].map((mod) => (
                  <div
                    key={mod.key}
                    className="p-3.5 bg-neutral-50 dark:bg-neutral-950/40 rounded-2xl border border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-bold text-xs text-neutral-900 dark:text-neutral-100 block">
                        {mod.label}
                      </span>
                      <span className="text-[10px] text-neutral-400">{mod.desc}</span>
                    </div>
                    <Switch
                      checked={(form.modules_active as any)[mod.key] ?? true}
                      onCheckedChange={(c) =>
                        setForm((prev) => ({
                          ...prev,
                          modules_active: {
                            ...prev.modules_active,
                            [mod.key]: c,
                          },
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            </TabsContent>

            {/* ABA 4: INTEGRAÇÕES */}
            <TabsContent value="integracoes" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-neutral-900 dark:text-white">
                    Integrações Externas & Mensageria
                  </h3>
                  <p className="text-xs text-neutral-500">
                    IDs e rotas de mensageria, analytics e pixels que persistem no portal.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleResetSection('integracoes')}
                  className="text-xs text-neutral-500 hover:text-violet-600 gap-1 rounded-lg"
                >
                  <RotateCcw className="h-3 w-3" />
                  Restaurar Integrações
                </Button>
              </div>

              <div className="space-y-4 bg-neutral-50 dark:bg-neutral-950/40 p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                    WhatsApp Suri AI — Webhook Endpoint
                  </label>
                  <Input
                    value={form.integration_whatsapp_suri_endpoint}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        integration_whatsapp_suri_endpoint: e.target.value,
                      }))
                    }
                    className="h-9 text-xs font-mono"
                    placeholder="https://.../backend/v1/suri/webhook"
                  />
                  <span className="text-[10px] text-neutral-400">
                    Endpoint para disparo das notificações via WhatsApp
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Token / API Key Suri AI (Opcional)
                    </label>
                    <Input
                      type="password"
                      value={form.integration_whatsapp_suri_token}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          integration_whatsapp_suri_token: e.target.value,
                        }))
                      }
                      className="h-9 text-xs font-mono"
                      placeholder="••••••••••••"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      E-mail Transacional Remetente
                    </label>
                    <Input
                      type="email"
                      value={form.integration_email_sender}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, integration_email_sender: e.target.value }))
                      }
                      className="h-9 text-xs"
                      placeholder="notificacoes@mudarcurso.com.br"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Google Analytics 4 (GA4 ID)
                    </label>
                    <Input
                      value={form.integration_ga4_id}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, integration_ga4_id: e.target.value }))
                      }
                      className="h-9 text-xs font-mono"
                      placeholder="G-XXXXXXXXXX"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Meta Pixel ID (Facebook / Instagram Ads)
                    </label>
                    <Input
                      value={form.integration_meta_pixel_id}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, integration_meta_pixel_id: e.target.value }))
                      }
                      className="h-9 text-xs font-mono"
                      placeholder="123456789012345"
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* ABA 5: SEO & CHECKLIST AO VIVO */}
            <TabsContent value="seo" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-neutral-900 dark:text-white">
                    Otimização para Mecanismos de Busca (SEO) & Redes Sociais
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Checklist de saúde em tempo real enquanto você digita, com prévias no Google e
                    WhatsApp.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleResetSection('seo')}
                  className="text-xs text-neutral-500 hover:text-violet-600 gap-1 rounded-lg"
                >
                  <RotateCcw className="h-3 w-3" />
                  Restaurar SEO
                </Button>
              </div>

              {/* CHECKLIST DE SAÚDE AO VIVO */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-violet-500/10 via-purple-500/10 to-transparent border border-violet-200 dark:border-violet-900/60 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-black text-xs text-violet-900 dark:text-violet-200">
                      Checklist de Saúde SEO em Tempo Real
                    </span>
                    <Badge
                      variant="outline"
                      className={`text-xs font-black ${
                        seoChecklist.score >= 80
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                          : seoChecklist.score >= 50
                            ? 'bg-amber-50 text-amber-700 border-amber-300'
                            : 'bg-red-50 text-red-700 border-red-300'
                      }`}
                    >
                      {seoChecklist.score}% de Conformidade
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-bold">
                    <span className="text-emerald-600 flex items-center gap-0.5">
                      <CheckCircle2 className="h-3.5 w-3.5" /> {seoChecklist.oksCount} OKs
                    </span>
                    <span className="text-amber-600 flex items-center gap-0.5">
                      <AlertTriangle className="h-3.5 w-3.5" /> {seoChecklist.warnsCount} Alertas
                    </span>
                    <span className="text-red-600 flex items-center gap-0.5">
                      <XCircle className="h-3.5 w-3.5" /> {seoChecklist.errorsCount} Erros
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {seoChecklist.items.map((item) => (
                    <div
                      key={item.id}
                      className="p-2 rounded-xl bg-white/80 dark:bg-neutral-900/80 border border-neutral-200/80 dark:border-neutral-800 text-[11px] flex items-start gap-2"
                    >
                      {item.type === 'ok' && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                      )}
                      {item.type === 'warn' && (
                        <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                      )}
                      {item.type === 'error' && (
                        <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <span className="font-bold text-neutral-800 dark:text-neutral-200 block">
                          {item.label}
                        </span>
                        <span className="text-neutral-500 text-[10px] leading-tight block">
                          {item.message}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* CAMPOS DE SEO */}
              <div className="space-y-4 bg-neutral-50 dark:bg-neutral-950/40 p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 text-xs">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300">
                      Meta Title (Título na Aba do Navegador & Google)
                    </label>
                    <span
                      className={`text-[10px] font-mono font-bold ${
                        form.seo_meta_title.length > 60 ? 'text-red-500' : 'text-neutral-400'
                      }`}
                    >
                      {form.seo_meta_title.length} / 60
                    </span>
                  </div>
                  <Input
                    maxLength={70}
                    value={form.seo_meta_title}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, seo_meta_title: e.target.value }))
                    }
                    className="h-9 text-xs font-bold"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300">
                      Meta Description (Resumo no Google & Snippets)
                    </label>
                    <span
                      className={`text-[10px] font-mono font-bold ${
                        form.seo_meta_description.length > 160 ? 'text-red-500' : 'text-neutral-400'
                      }`}
                    >
                      {form.seo_meta_description.length} / 160
                    </span>
                  </div>
                  <Textarea
                    rows={2}
                    maxLength={180}
                    value={form.seo_meta_description}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, seo_meta_description: e.target.value }))
                    }
                    className="text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Palavras-Chave (separadas por vírgula)
                    </label>
                    <Input
                      value={form.seo_keywords}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, seo_keywords: e.target.value }))
                      }
                      className="h-9 text-xs"
                      placeholder="digitacao, teste de wpm, teclado abnt2"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Canonical URL
                    </label>
                    <Input
                      value={form.seo_canonical_url}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, seo_canonical_url: e.target.value }))
                      }
                      className="h-9 text-xs font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                    Imagem de Compartilhamento Open Graph (OG Image 1200x630)
                  </label>
                  <Input
                    value={form.seo_og_image}
                    onChange={(e) => setForm((prev) => ({ ...prev, seo_og_image: e.target.value }))}
                    className="h-9 text-xs font-mono"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-neutral-900 border">
                    <span className="font-bold text-xs">Publicado</span>
                    <Switch
                      checked={form.seo_published}
                      onCheckedChange={(c) => setForm((prev) => ({ ...prev, seo_published: c }))}
                    />
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-neutral-900 border">
                    <span className="font-bold text-xs">Destaque</span>
                    <Switch
                      checked={form.seo_featured}
                      onCheckedChange={(c) => setForm((prev) => ({ ...prev, seo_featured: c }))}
                    />
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-neutral-900 border">
                    <span className="font-bold text-xs text-amber-700 dark:text-amber-400">
                      NoIndex (Ocultar)
                    </span>
                    <Switch
                      checked={form.seo_noindex}
                      onCheckedChange={(c) => setForm((prev) => ({ ...prev, seo_noindex: c }))}
                    />
                  </div>
                </div>

                {/* PRÉVIA GOOGLE SERP E WHATSAPP */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                  {/* Google Preview */}
                  <div className="p-3 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                      Prévia no Google (SERP)
                    </span>
                    <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-mono block truncate">
                      {form.seo_canonical_url || portalUrl}
                    </span>
                    <span className="text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline block truncate">
                      {form.seo_meta_title || 'Título da Página'}
                    </span>
                    <p className="text-[11px] text-neutral-600 dark:text-neutral-400 line-clamp-2">
                      {form.seo_meta_description ||
                        'Descrição da página nos resultados de pesquisa.'}
                    </p>
                  </div>

                  {/* WhatsApp Preview */}
                  <div className="p-3 bg-[#e5ddd5]/30 dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                      Card de Compartilhamento WhatsApp
                    </span>
                    <div className="rounded-lg overflow-hidden border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800">
                      {form.seo_og_image ? (
                        <img
                          src={form.seo_og_image}
                          alt="Prévia OG"
                          className="w-full h-24 object-cover"
                          onError={(e) => {
                            ;(e.target as any).src =
                              'https://img.usecurling.com/p/600/315?q=code%20keyboard'
                          }}
                        />
                      ) : (
                        <div className="w-full h-24 bg-neutral-200 dark:bg-neutral-700 flex items-center justify-center text-xs text-neutral-400">
                          Sem imagem OG
                        </div>
                      )}
                      <div className="p-2 space-y-0.5">
                        <span className="text-xs font-bold text-neutral-900 dark:text-white line-clamp-1 block">
                          {form.seo_meta_title || 'Título do Typing Lab'}
                        </span>
                        <p className="text-[10px] text-neutral-500 line-clamp-2">
                          {form.seo_meta_description || 'Descrição do laboratório.'}
                        </p>
                        <span className="text-[9px] text-neutral-400 block font-mono">
                          {form.seo_canonical_url.replace(/^https?:\/\//, '')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* ABA 6: EMBED */}
            <TabsContent value="embed" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-neutral-900 dark:text-white">
                    Código de Incorporação (Embed & Widget)
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Incorpore o Laboratório de Digitação em outros portais, LMSs ou páginas externas
                    da escola.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={portalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-bold text-violet-600 hover:underline flex items-center gap-1"
                  >
                    Abrir URL Direta <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>

              <div className="space-y-4 bg-neutral-50 dark:bg-neutral-950/40 p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 text-xs">
                {/* iFrame Code */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300">
                      Opção 1: Código iFrame (Universal)
                    </label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopyCode(iframeCode, 'iframe')}
                      className="h-7 text-xs font-bold gap-1 rounded-lg"
                    >
                      <Copy className="h-3 w-3" />
                      {copiedCode === 'iframe' ? 'Copiado!' : 'Copiar iFrame'}
                    </Button>
                  </div>
                  <pre className="p-3 rounded-xl bg-neutral-900 text-neutral-100 font-mono text-[11px] overflow-x-auto whitespace-pre">
                    {iframeCode}
                  </pre>
                </div>

                {/* Script Code */}
                <div className="space-y-1.5 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300">
                      Opção 2: Tag Script Dinâmica
                    </label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopyCode(scriptEmbedCode, 'script')}
                      className="h-7 text-xs font-bold gap-1 rounded-lg"
                    >
                      <Copy className="h-3 w-3" />
                      {copiedCode === 'script' ? 'Copiado!' : 'Copiar Script'}
                    </Button>
                  </div>
                  <pre className="p-3 rounded-xl bg-neutral-900 text-neutral-100 font-mono text-[11px] overflow-x-auto whitespace-pre">
                    {scriptEmbedCode}
                  </pre>
                </div>
              </div>
            </TabsContent>

            {/* ABA 7: IMPORTAR */}
            <TabsContent value="importar" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-neutral-900 dark:text-white">
                    Importação em Lote de Lições & Textos
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Cole CSV ou JSON com validação linha a linha em badges coloridas antes de
                    importar.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setImportRawText(
                      'titulo,categoria,min_wpm\n' +
                        'Treino Alfa de Teclas Guia,Fundamentos,20\n' +
                        'Exercício de Alternância Rápida,Velocidade,35\n' +
                        'Texto de Precisão sem Erros,Maestria,45',
                    )
                  }
                  className="text-xs font-bold rounded-lg"
                >
                  Carregar Exemplo CSV
                </Button>
              </div>

              <div className="space-y-3 bg-neutral-50 dark:bg-neutral-950/40 p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                    Cole o conteúdo em formato CSV (separador vírgula ou ponto-e-vírgula) ou JSON
                  </label>
                  <Textarea
                    rows={4}
                    value={importRawText}
                    onChange={(e) => setImportRawText(e.target.value)}
                    placeholder="titulo,categoria,min_wpm"
                    className="text-xs font-mono"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleValidateImport}
                    className="text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white rounded-xl gap-1.5"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Validar Linhas
                  </Button>
                  {importRows.length > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleApplyImport}
                      className="text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl gap-1.5"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Anexar {importRows.filter((r) => r.status !== 'error').length} Lições ao
                      Catálogo
                    </Button>
                  )}
                </div>

                {importRows.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-neutral-200 dark:border-neutral-800 max-h-[220px] overflow-y-auto">
                    <span className="text-[10px] font-bold text-neutral-400 block uppercase">
                      Resultado da Validação Linha a Linha:
                    </span>
                    {importRows.map((r) => (
                      <div
                        key={r.line}
                        className="p-2 bg-white dark:bg-neutral-900 rounded-xl border flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono text-neutral-400">#{r.line}</span>
                          <span className="font-bold text-neutral-900 dark:text-neutral-100">
                            {r.title}
                          </span>
                          <span className="text-[10px] text-neutral-400">
                            ({r.category} · {r.min_wpm} WPM)
                          </span>
                        </div>
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-bold ${
                            r.status === 'ok'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                              : r.status === 'warn'
                                ? 'bg-amber-50 text-amber-700 border-amber-300'
                                : 'bg-red-50 text-red-700 border-red-300'
                          }`}
                        >
                          {r.msg}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            {/* ABA 8: SUBDOMÍNIO */}
            <TabsContent value="subdominio" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-neutral-900 dark:text-white">
                    Configuração de Subdomínio & DNS (CNAME)
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Aponte seu domínio personalizado para o Laboratório de Digitação da instituição.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleResetSection('subdominio')}
                  className="text-xs text-neutral-500 hover:text-violet-600 gap-1 rounded-lg"
                >
                  <RotateCcw className="h-3 w-3" />
                  Restaurar
                </Button>
              </div>

              <div className="space-y-4 bg-neutral-50 dark:bg-neutral-950/40 p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                    Subdomínio Personalizado Desejado
                  </label>
                  <Input
                    value={form.custom_subdomain}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, custom_subdomain: e.target.value }))
                    }
                    className="h-9 text-xs font-mono font-bold"
                    placeholder="lab.seusite.com.br"
                  />
                </div>

                <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-2">
                  <span className="font-bold text-xs text-neutral-900 dark:text-white block">
                    Instruções para o Painel de DNS da sua Hospedagem:
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px] font-mono">
                    <div className="p-2 bg-neutral-100 dark:bg-neutral-800 rounded-lg">
                      <span className="text-[9px] text-neutral-400 block uppercase">Tipo</span>
                      <strong className="text-violet-600 dark:text-violet-400">CNAME</strong>
                    </div>
                    <div className="p-2 bg-neutral-100 dark:bg-neutral-800 rounded-lg">
                      <span className="text-[9px] text-neutral-400 block uppercase">
                        Nome / Host
                      </span>
                      <strong>lab</strong> (ou o prefixo escolhido)
                    </div>
                    <div className="p-2 bg-neutral-100 dark:bg-neutral-800 rounded-lg flex items-center justify-between">
                      <div>
                        <span className="text-[9px] text-neutral-400 block uppercase">Destino</span>
                        <strong className="truncate">portal.mudarcurso.com.br</strong>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => handleCopyCode('portal.mudarcurso.com.br', 'cname')}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  <p className="text-[10px] text-neutral-400 pt-1">
                    Após adicionar a entrada CNAME, o certificado SSL (HTTPS) é provisionado
                    automaticamente em até 24h.
                  </p>
                </div>
              </div>
            </TabsContent>

            {/* ABA 9: APARÊNCIA & REGRAS */}
            <TabsContent value="aparencia" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-neutral-900 dark:text-white">
                    Aparência, Teclado e Regras da Sessão
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Defina o layout de teclado padrão, a duração das sessões e o tema cromático do
                    laboratório.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleResetSection('aparencia')}
                  className="text-xs text-neutral-500 hover:text-violet-600 gap-1 rounded-lg"
                >
                  <RotateCcw className="h-3 w-3" />
                  Restaurar
                </Button>
              </div>

              <div className="space-y-4 bg-neutral-50 dark:bg-neutral-950/40 p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 text-xs">
                {/* Seletor de Cores */}
                <div>
                  <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-2">
                    Cor de Destaque Oficial do Lab (--lab-accent)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {PRESET_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, accent_color: c.hex }))}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition ${
                          form.accent_color === c.hex
                            ? 'border-neutral-900 dark:border-white shadow-xs scale-105'
                            : 'border-neutral-200 dark:border-neutral-700 opacity-80 hover:opacity-100'
                        }`}
                      >
                        <span className="w-3.5 h-3.5 rounded-full" style={{ background: c.hex }} />
                        <span>{c.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Layout do Teclado Padrão
                    </label>
                    <select
                      value={form.default_keyboard_layout}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          default_keyboard_layout: e.target.value as 'ABNT2' | 'US',
                        }))
                      }
                      className="w-full h-9 px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-bold"
                    >
                      <option value="ABNT2">ABNT2 Brasil (com tecla Ç dedicada)</option>
                      <option value="US">ANSI Internacional (US)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Duração Padrão da Sessão (segundos)
                    </label>
                    <Input
                      type="number"
                      min={15}
                      max={600}
                      value={form.default_session_duration}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          default_session_duration: Number(e.target.value) || 60,
                        }))
                      }
                      className="h-9 text-xs font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                  <div className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                    <div>
                      <span className="font-bold block">Exibir Teclado Virtual por padrão</span>
                      <span className="text-[10px] text-neutral-400">
                        Teclado gráfico na parte inferior
                      </span>
                    </div>
                    <Switch
                      checked={form.show_keyboard_default}
                      onCheckedChange={(c) =>
                        setForm((prev) => ({ ...prev, show_keyboard_default: c }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                    <div>
                      <span className="font-bold block">Destacar Próxima Tecla</span>
                      <span className="text-[10px] text-neutral-400">
                        Iluminação roxa na tecla a ser pressionada
                      </span>
                    </div>
                    <Switch
                      checked={form.highlight_next_key_default}
                      onCheckedChange={(c) =>
                        setForm((prev) => ({ ...prev, highlight_next_key_default: c }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                    <div>
                      <span className="font-bold block">WPM em Tempo Real</span>
                      <span className="text-[10px] text-neutral-400">
                        Atualização instantânea do velocímetro
                      </span>
                    </div>
                    <Switch
                      checked={form.live_wpm_default}
                      onCheckedChange={(c) => setForm((prev) => ({ ...prev, live_wpm_default: c }))}
                    />
                  </div>

                  <div className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                    <div>
                      <span className="font-bold block">Penalidade de Backspace</span>
                      <span className="text-[10px] text-neutral-400">
                        Desconto proporcional na velocidade
                      </span>
                    </div>
                    <Switch
                      checked={form.backspace_penalty_default}
                      onCheckedChange={(c) =>
                        setForm((prev) => ({ ...prev, backspace_penalty_default: c }))
                      }
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* ABA 10: LIÇÕES & CONTEÚDO */}
            <TabsContent value="licoes" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-neutral-900 dark:text-white">
                    Lições de Prática Disponíveis para os Alunos
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Reordene, renomeie ou oculte lições para os alunos sem apagar o material.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs font-bold">
                    {form.lessons_override.filter((l) => l.visible).length} de{' '}
                    {form.lessons_override.length} visíveis
                  </Badge>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleResetSection('licoes')}
                    className="text-xs text-neutral-500 hover:text-violet-600 gap-1 rounded-lg"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Restaurar
                  </Button>
                </div>
              </div>

              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {form.lessons_override.map((lesson, idx) => (
                  <div
                    key={lesson.id || idx}
                    className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                      lesson.visible
                        ? 'bg-white dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 shadow-xs'
                        : 'bg-neutral-100/50 dark:bg-neutral-900/50 border-dashed border-neutral-300 dark:border-neutral-700 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 flex-1 min-w-0">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-600/10 text-violet-700 dark:text-violet-300 font-black text-xs shrink-0">
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <Input
                          value={lesson.title}
                          onChange={(e) => handleUpdateLessonTitle(idx, e.target.value)}
                          className="h-8 text-xs font-bold bg-transparent border-transparent hover:border-neutral-300 focus:border-violet-500"
                        />
                        <div className="flex items-center gap-2 text-[10px] text-neutral-400 px-3">
                          <span>{lesson.program_name}</span>
                          <span>&bull;</span>
                          <span>Min: {lesson.min_wpm} WPM</span>
                          <span>&bull;</span>
                          <span>Precisão: {lesson.min_accuracy}%</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 rounded-lg"
                        disabled={idx === 0}
                        onClick={() => handleMoveLesson(idx, 'up')}
                        title="Subir na ordem"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 rounded-lg"
                        disabled={idx === form.lessons_override.length - 1}
                        onClick={() => handleMoveLesson(idx, 'down')}
                        title="Descer na ordem"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 rounded-lg"
                        onClick={() => handleToggleLessonVisible(idx)}
                        title={lesson.visible ? 'Ocultar lição dos alunos' : 'Exibir lição'}
                      >
                        {lesson.visible ? (
                          <Eye className="h-3.5 w-3.5 text-neutral-500" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5 text-amber-500" />
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>

            {/* ABA 11: TEXTOS & IDENTIDADE */}
            <TabsContent value="textos" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-neutral-900 dark:text-white">
                    Textos e Mensagens Motivacionais
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Estes textos aparecem no cabeçalho superior, no rodapé e no card de suporte ao
                    aluno.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleResetSection('textos')}
                  className="text-xs text-neutral-500 hover:text-violet-600 gap-1 rounded-lg"
                >
                  <RotateCcw className="h-3 w-3" />
                  Restaurar Textos
                </Button>
              </div>

              <div className="space-y-3 bg-neutral-50 dark:bg-neutral-950/40 p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Título Principal da Página
                    </label>
                    <Input
                      value={form.hero_title}
                      onChange={(e) => setForm((prev) => ({ ...prev, hero_title: e.target.value }))}
                      className="h-9 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Badge de Destaque
                    </label>
                    <Input
                      value={form.hero_badge}
                      onChange={(e) => setForm((prev) => ({ ...prev, hero_badge: e.target.value }))}
                      className="h-9 text-xs font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                    Descrição do Hero (Apresentação do Laboratório)
                  </label>
                  <Textarea
                    rows={2}
                    value={form.hero_description}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, hero_description: e.target.value }))
                    }
                    className="text-xs"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                    Frase Motivacional no Rodapé
                  </label>
                  <Input
                    value={form.motivational_quote}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, motivational_quote: e.target.value }))
                    }
                    className="h-9 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Título do Card de Ajuda
                    </label>
                    <Input
                      value={form.help_card_title}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, help_card_title: e.target.value }))
                      }
                      className="h-9 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Conteúdo de Ajuda / Orientação Pedagógica
                    </label>
                    <Textarea
                      rows={2}
                      value={form.help_card_text}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, help_card_text: e.target.value }))
                      }
                      className="text-xs"
                    />
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <DialogFooter className="p-4 px-6 border-t border-neutral-100 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-950/20 flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => handleResetSection('tudo')}
            className="text-xs text-neutral-500 hover:text-red-600 gap-1 rounded-xl"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar Tudo Padrão
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="rounded-xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={handleSave}
              className="rounded-xl text-xs font-black bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white gap-1.5 shadow-md"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Salvando...' : 'Salvar Alterações'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
