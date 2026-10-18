import { useState, useEffect } from 'react'
import {
  Compass,
  Plus,
  Trash2,
  CheckCircle2,
  Sparkles,
  Link as LinkIcon,
  HelpCircle,
  Tag,
  Save,
  Loader2,
  AlertCircle,
  Layers,
  GraduationCap,
  FolderKanban,
  Megaphone,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import {
  OnboardingScopeType,
  OnboardingConfigRecord,
  OnboardingChecklistItem,
} from '@/types/community'
import {
  getOnboardingConfigByScope,
  saveOnboardingConfig,
  generateCourseOnboardingWithAI,
  listCourseModules,
  type GenerateCourseOnboardingResult,
} from '@/services/community'
import { useAuth } from '@/contexts/AuthContext'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Wand2, Bot, RefreshCw, AlertCircle, Eye, Check } from 'lucide-react'

interface UniversalOnboardingConfigProps {
  scopeType: OnboardingScopeType
  scopeId: string
  scopeTitle?: string
  scopeSubtitle?: string
  scopeDescription?: string
  scopePrimaryColor?: string
  modules?: Array<string | { title: string }>
  onSaved?: (saved: OnboardingConfigRecord) => void
  compact?: boolean
}

const SCOPE_META: Record<
  OnboardingScopeType,
  { label: string; icon: typeof Compass; color: string; desc: string }
> = {
  course: {
    label: 'Curso',
    icon: GraduationCap,
    color:
      'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800',
    desc: 'Exibido aos alunos ao ingressar ou abrir o curso na Sala de Aula.',
  },
  package: {
    label: 'Pacote / Trilha',
    icon: Layers,
    color:
      'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800',
    desc: 'Exibido ao ingressar na trilha/pacote de formação profissional.',
  },
  module: {
    label: 'Módulo',
    icon: FolderKanban,
    color:
      'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800',
    desc: 'Exibido ao aluno ao abrir este módulo específico na Sala de Aula.',
  },
  promotion: {
    label: 'Promoção / Oferta',
    icon: Megaphone,
    color:
      'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800',
    desc: 'Exibido em banners ou destaques de checkout/sala de aula para promoções.',
  },
}

export function UniversalOnboardingConfig({
  scopeType,
  scopeId,
  scopeTitle,
  scopeSubtitle,
  scopeDescription,
  scopePrimaryColor = '#6366f1',
  modules: initialModules,
  onSaved,
  compact = false,
}: UniversalOnboardingConfigProps) {
  const { toast } = useToast()
  const { user } = useAuth()
  const isAdminMaster = user?.role === 'admin_master'

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Estado do Gerador IA Avançado
  const [generatingAi, setGeneratingAi] = useState(false)
  const [previewModalOpen, setPreviewModalOpen] = useState(false)
  const [aiGeneratedData, setAiGeneratedData] = useState<GenerateCourseOnboardingResult | null>(
    null,
  )
  const [editableAiTitle, setEditableAiTitle] = useState('')
  const [editableAiMessage, setEditableAiMessage] = useState('')
  const [editableAiSteps, setEditableAiSteps] = useState<OnboardingChecklistItem[]>([])

  const [active, setActive] = useState(true)
  const [title, setTitle] = useState('')
  const [subtitle, setSubtitle] = useState('')
  const [welcomeMessage, setWelcomeMessage] = useState('')
  const [promoBadge, setPromoBadge] = useState('')
  const [promoBannerText, setPromoBannerText] = useState('')
  const [promoCtaText, setPromoCtaText] = useState('')
  const [promoCtaUrl, setPromoCtaUrl] = useState('')
  const [checklist, setChecklist] = useState<OnboardingChecklistItem[]>([])

  const scopeInfo = SCOPE_META[scopeType]
  const ScopeIcon = scopeInfo.icon

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!scopeId) {
        setLoading(false)
        return
      }
      setLoading(true)
      try {
        const found = await getOnboardingConfigByScope(scopeType, scopeId)
        if (cancelled) return
        if (found) {
          setActive(found.active !== false)
          setTitle(found.title || '')
          setSubtitle(found.subtitle || '')
          setWelcomeMessage(found.welcome_message || '')
          setPromoBadge(found.promo_badge || '')
          setPromoBannerText(found.promo_banner_text || '')
          setPromoCtaText(found.promo_cta_text || '')
          setPromoCtaUrl(found.promo_cta_url || '')
          setChecklist(
            Array.isArray(found.checklist_items) && found.checklist_items.length > 0
              ? found.checklist_items
              : getDefaultItems(scopeType, scopeTitle),
          )
        } else {
          // Valores padrão amigáveis
          setActive(true)
          setTitle(
            scopeType === 'module'
              ? `Boas-vindas ao Módulo: ${scopeTitle || 'Novo Módulo'}`
              : scopeType === 'package'
                ? `Boas-vindas ao Pacote: ${scopeTitle || 'Formação'}`
                : scopeType === 'promotion'
                  ? `Oferta Especial: ${scopeTitle || 'Aproveite'}`
                  : `Boas-vindas ao Curso: ${scopeTitle || 'Meu Curso'}`,
          )
          setSubtitle(scopeSubtitle || 'Siga os primeiros passos para aproveitar 100% o conteúdo.')
          setWelcomeMessage(
            scopeType === 'module'
              ? 'Conclua as aulas deste módulo para desbloquear a prova final e emitir o selo.'
              : 'Preparamos um guia prático para direcionar seus primeiros estudos.',
          )
          setChecklist(getDefaultItems(scopeType, scopeTitle))
        }
      } catch (err) {
        console.warn('Erro ao carregar onboarding:', err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [scopeType, scopeId, scopeTitle, scopeSubtitle])

  function getDefaultItems(type: OnboardingScopeType, name?: string): OnboardingChecklistItem[] {
    if (type === 'module') {
      return [
        {
          id: 'step_1',
          title: 'Assistir à 1ª aula do módulo',
          desc: 'Entenda os conceitos fundamentais para praticar com segurança.',
          icon: 'play',
        },
        {
          id: 'step_2',
          title: 'Baixar material complementar e resumo',
          desc: 'Acesse os PDFs e planilhas disponibilizados.',
          icon: 'download',
        },
        {
          id: 'step_3',
          title: 'Realizar o teste prático ou simulado',
          desc: 'Valide seu conhecimento para liberar a próxima etapa.',
          icon: 'check',
        },
      ]
    }
    if (type === 'package') {
      return [
        {
          id: 'step_1',
          title: 'Conhecer a grade da trilha',
          desc: 'Veja os cursos integrados desta formação profissional.',
          icon: 'book',
        },
        {
          id: 'step_2',
          title: 'Ingressar na comunidade de alunos',
          desc: 'Tire dúvidas direto com tutores e colegas.',
          icon: 'users',
        },
        {
          id: 'step_3',
          title: 'Definir meta semanal de estudos',
          desc: 'Dedique ao menos 30 minutos diários para certificar rápido.',
          icon: 'target',
        },
      ]
    }
    if (type === 'promotion') {
      return [
        {
          id: 'step_1',
          title: 'Conhecer os benefícios do plano',
          desc: 'Acesso vitalício, certificados e mentoria semanal inclusos.',
          icon: 'gift',
        },
        {
          id: 'step_2',
          title: 'Garantir cupom de desconto',
          desc: 'Aproveite a condição exclusiva antes do encerramento.',
          icon: 'percent',
        },
      ]
    }
    return [
      {
        id: 'step_1',
        title: 'Assistir ao vídeo de boas-vindas',
        desc: 'Conheça seu instrutor e o método de aprendizagem.',
        icon: 'play',
      },
      {
        id: 'step_2',
        title: 'Explorar os módulos do programa',
        desc: 'Verifique a ordem recomendada das aulas.',
        icon: 'layers',
      },
      {
        id: 'step_3',
        title: 'Completar o primeiro exercício prático',
        desc: 'Coloque a mão na massa desde o primeiro dia.',
        icon: 'check',
      },
    ]
  }

  function handleAddChecklistItem() {
    const newItem: OnboardingChecklistItem = {
      id: `step_${Date.now()}`,
      title: 'Novo passo do onboarding',
      desc: 'Descrição orientativa para o aluno.',
      icon: 'check',
    }
    setChecklist((prev) => [...prev, newItem])
  }

  function handleUpdateChecklistItem(index: number, patch: Partial<OnboardingChecklistItem>) {
    setChecklist((prev) => {
      const copy = [...prev]
      copy[index] = { ...copy[index], ...patch }
      return copy
    })
  }

  function handleRemoveChecklistItem(index: number) {
    setChecklist((prev) => prev.filter((_, i) => i !== index))
  }

  async function handleGenerateAIOnboarding() {
    setGeneratingAi(true)
    try {
      // Coleta lista de módulos caso não tenha vindo via props
      let effectiveModulesList = initialModules || []
      if (effectiveModulesList.length === 0 && scopeType === 'course') {
        try {
          const fetchedMods = await listCourseModules()
          if (Array.isArray(fetchedMods) && fetchedMods.length > 0) {
            effectiveModulesList = fetchedMods.map((m) => m.title)
          }
        } catch {
          // ignora
        }
      }

      const generated = await generateCourseOnboardingWithAI({
        courseTitle: scopeTitle || title || 'Curso',
        courseDescription: scopeDescription || subtitle || welcomeMessage || '',
        modules: effectiveModulesList,
        primaryColor: scopePrimaryColor || '#6366f1',
      })

      const mappedSteps: OnboardingChecklistItem[] = (generated.checklist_steps || []).map(
        (st, idx) => ({
          id: st.id || `step_ai_${idx + 1}`,
          title: st.title || `Passo ${idx + 1}`,
          desc: st.desc || st.description || '',
          icon:
            st.icon &&
            ['play', 'book', 'users', 'check', 'target', 'download', 'gift'].includes(st.icon)
              ? st.icon
              : 'check',
          target_url: st.target_url || st.link || '',
          link: st.target_url || st.link || '',
        }),
      )

      setAiGeneratedData(generated)
      setEditableAiTitle(generated.welcome_title || '')
      setEditableAiMessage(generated.welcome_message || '')
      setEditableAiSteps(mappedSteps)
      setPreviewModalOpen(true)

      toast({
        title: 'Onboarding com IA gerado!',
        description: 'Revise o título, mensagem e checklist antes de aplicar.',
      })
    } catch (err: unknown) {
      console.error('Erro ao gerar onboarding via IA:', err)
      const msg = err instanceof Error ? err.message : 'Tente novamente.'
      toast({
        title: 'Erro ao gerar com IA',
        description: msg,
        variant: 'destructive',
      })
    } finally {
      setGeneratingAi(false)
    }
  }

  function handleApplyAiOnboarding() {
    if (editableAiTitle.trim()) {
      setTitle(editableAiTitle.trim())
    }
    if (editableAiMessage.trim()) {
      setWelcomeMessage(editableAiMessage.trim())
    }
    if (editableAiSteps.length > 0) {
      setChecklist(editableAiSteps)
    }
    setPreviewModalOpen(false)
    toast({
      title: 'Conteúdo aplicado com sucesso!',
      description: 'Clique em "Salvar Configuração" para gravar definitivamente no banco.',
    })
  }

  async function handleSave() {
    if (!scopeId) {
      toast({
        title: 'ID do escopo ausente',
        description: 'Não é possível salvar onboarding sem um identificador válido.',
        variant: 'destructive',
      })
      return
    }
    if (!title.trim()) {
      toast({
        title: 'Título obrigatório',
        description: 'Informe um título de boas-vindas para o onboarding.',
        variant: 'destructive',
      })
      return
    }

    setSaving(true)
    try {
      const saved = await saveOnboardingConfig({
        scope_type: scopeType,
        scope_id: scopeId,
        title: title.trim(),
        subtitle: subtitle.trim(),
        welcome_message: welcomeMessage.trim(),
        checklist_items: checklist,
        promo_badge: promoBadge.trim(),
        promo_banner_text: promoBannerText.trim(),
        promo_cta_text: promoCtaText.trim(),
        promo_cta_url: promoCtaUrl.trim(),
        active,
      })

      toast({
        title: 'Onboarding salvo com sucesso!',
        description: `Configuração atualizada para este ${scopeInfo.label.toLowerCase()}.`,
      })
      if (onSaved) onSaved(saved)
    } catch (err: unknown) {
      console.error('Erro ao salvar onboarding:', err)
      const msg = err instanceof Error ? err.message : 'Tente novamente.'
      toast({
        title: 'Erro ao salvar onboarding',
        description: msg,
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8 text-muted-foreground gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-primary" />
        <span className="text-sm">Carregando configuração de onboarding...</span>
      </div>
    )
  }

  return (
    <div className={`space-y-5 ${compact ? 'text-xs' : 'text-sm'}`}>
      {/* Header com badge de escopo */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-card/60 dark:bg-card/40">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg border ${scopeInfo.color}`}>
            <ScopeIcon className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">
                Onboarding por {scopeInfo.label}
              </span>
              <Badge variant="outline" className="text-[11px] font-medium uppercase tracking-wider">
                {scopeType}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">{scopeInfo.desc}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* BOTÃO GERADOR IA AVANÇADO (exclusivo admin_master) */}
          {isAdminMaster && (
            <Button
              type="button"
              size="sm"
              onClick={handleGenerateAIOnboarding}
              disabled={generatingAi}
              className="h-8 text-xs font-bold gap-1.5 bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 hover:from-purple-700 hover:via-indigo-700 hover:to-pink-700 text-white shadow-sm border border-purple-400/30"
              title="Gerar título, mensagem de acolhimento e checklist de passos com IA a partir dos dados do curso"
            >
              {generatingAi ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Gerando com IA...</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-3.5 h-3.5 text-yellow-300" />
                  <span>Gerador IA Avançado</span>
                </>
              )}
            </Button>
          )}

          <div className="flex items-center gap-2">
            <Switch
              id={`onboarding-active-${scopeId}`}
              checked={active}
              onCheckedChange={setActive}
            />
            <Label
              htmlFor={`onboarding-active-${scopeId}`}
              className="text-xs font-medium cursor-pointer"
            >
              {active ? 'Ativo' : 'Desativado'}
            </Label>
          </div>
        </div>
      </div>

      {/* Dados Principais */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5 md:col-span-2">
          <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            Título do Onboarding / Boas-vindas
          </Label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={`Ex: Bem-vindo ao ${scopeInfo.label}!`}
            className="h-9 text-sm"
          />
        </div>

        <div className="space-y-1.5 md:col-span-2">
          <Label className="text-xs font-medium text-muted-foreground">
            Subtítulo ou resumo curto
          </Label>
          <Input
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="Ex: Primeiros passos recomendados para obter máximo aproveitamento."
            className="h-9 text-sm"
          />
        </div>

        <div className="space-y-1.5 md:col-span-2">
          <Label className="text-xs font-medium text-muted-foreground">
            Mensagem de Boas-vindas e Orientações (visível no card/modal do aluno)
          </Label>
          <Textarea
            value={welcomeMessage}
            onChange={(e) => setWelcomeMessage(e.target.value)}
            rows={3}
            placeholder="Escreva uma mensagem acolhedora com dicas sobre metodologia, suporte e como tirar dúvidas..."
            className="text-sm"
          />
        </div>
      </div>

      {/* Checklist de Primeiros Passos */}
      <div className="space-y-3 pt-2 border-t border-border">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Checklist de Primeiros Passos ({checklist.length})
            </h4>
            <p className="text-[11px] text-muted-foreground">
              Passos interativos que o aluno marca como concluídos ao iniciar.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleAddChecklistItem}
            className="h-8 text-xs gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Adicionar Passo
          </Button>
        </div>

        {checklist.length === 0 ? (
          <div className="p-4 rounded-lg border border-dashed border-border text-center text-xs text-muted-foreground">
            Nenhum passo no checklist. Clique em "+ Adicionar Passo" para criar.
          </div>
        ) : (
          <div className="space-y-2">
            {checklist.map((item, index) => (
              <div
                key={item.id || index}
                className="p-3 rounded-lg border border-border bg-card/40 hover:bg-card/80 transition-colors space-y-2"
              >
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[11px] font-bold flex items-center justify-center shrink-0">
                    {index + 1}
                  </span>
                  <Input
                    value={item.title}
                    onChange={(e) => handleUpdateChecklistItem(index, { title: e.target.value })}
                    placeholder="Título do passo (ex: Assistir à aula 1)"
                    className="h-8 text-xs font-medium flex-1"
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => handleRemoveChecklistItem(index)}
                    className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
                    title="Remover passo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pl-7">
                  <Input
                    value={item.desc || ''}
                    onChange={(e) => handleUpdateChecklistItem(index, { desc: e.target.value })}
                    placeholder="Descrição orientativa curta"
                    className="h-7 text-[11px]"
                  />
                  <div className="flex items-center gap-1.5">
                    <LinkIcon className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    <Input
                      value={item.target_url || item.link || ''}
                      onChange={(e) =>
                        handleUpdateChecklistItem(index, {
                          target_url: e.target.value,
                          link: e.target.value,
                        })
                      }
                      placeholder="Link/URL de ação rápida (opcional)"
                      className="h-7 text-[11px] font-mono"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bloco de Promoção / Destaque Opcional */}
      <div className="space-y-3 pt-2 border-t border-border">
        <div className="flex items-center gap-2">
          <Tag className="w-3.5 h-3.5 text-amber-500" />
          <h4 className="text-xs font-semibold text-foreground">
            Banner Promocional ou Oferta Integrada (Opcional)
          </h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label className="text-[11px] text-muted-foreground">Badge / Selo</Label>
            <Input
              value={promoBadge}
              onChange={(e) => setPromoBadge(e.target.value)}
              placeholder="Ex: PROMOÇÃO 50% OFF"
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1 md:col-span-2">
            <Label className="text-[11px] text-muted-foreground">Texto do Banner</Label>
            <Input
              value={promoBannerText}
              onChange={(e) => setPromoBannerText(e.target.value)}
              placeholder="Ex: Garanta a certificação profissional com desconto exclusivo hoje!"
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px] text-muted-foreground">Texto do Botão (CTA)</Label>
            <Input
              value={promoCtaText}
              onChange={(e) => setPromoCtaText(e.target.value)}
              placeholder="Ex: Quero Aproveitar"
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1 md:col-span-2">
            <Label className="text-[11px] text-muted-foreground">Link do Botão (CTA URL)</Label>
            <Input
              value={promoCtaUrl}
              onChange={(e) => setPromoCtaUrl(e.target.value)}
              placeholder="Ex: /checkout ou link do WhatsApp de vendas"
              className="h-8 text-xs font-mono"
            />
          </div>
        </div>
      </div>

      {/* Botão de Salvar */}
      <div className="flex items-center justify-between pt-3 border-t border-border">
        <p className="text-[11px] text-muted-foreground flex items-center gap-1">
          <HelpCircle className="w-3 h-3" /> As mudanças entram em vigor imediatamente para os
          alunos.
        </p>
        <Button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-sm"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Salvando...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" /> Salvar Configuração de Onboarding
            </>
          )}
        </Button>
      </div>

      {/* MODAL DE PREVIEW EDITÁVEL DO GERADOR IA AVANÇADO */}
      <Dialog open={previewModalOpen} onOpenChange={setPreviewModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border-purple-200 dark:border-purple-900 bg-card p-6 shadow-2xl">
          <DialogHeader>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 text-white shadow-xs">
                  <Bot className="w-5 h-5" />
                </span>
                <div>
                  <DialogTitle className="text-base font-black text-foreground flex items-center gap-2">
                    Gerador IA Avançado — Onboarding do Curso
                    {aiGeneratedData?.mode === 'ai' ? (
                      <Badge className="bg-purple-600 hover:bg-purple-700 text-[10px] text-white">
                        IA Ativa
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="text-[10px] border-amber-400 text-amber-600 dark:text-amber-400"
                      >
                        Determinístico
                      </Badge>
                    )}
                  </DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                    Revise e edite os textos gerados pela IA antes de aplicar à configuração oficial
                    do curso.
                  </DialogDescription>
                </div>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Banner com accent do curso */}
            <div
              className="p-3 rounded-xl border flex items-center justify-between gap-3 text-xs"
              style={{
                borderColor: `${scopePrimaryColor}40`,
                backgroundColor: `${scopePrimaryColor}10`,
              }}
            >
              <div className="flex items-center gap-2">
                <span
                  className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs"
                  style={{ backgroundColor: scopePrimaryColor }}
                />
                <span className="font-semibold text-foreground">
                  Curso: {scopeTitle || 'Curso'}
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground font-mono">
                Cor: {scopePrimaryColor}
              </span>
            </div>

            {/* Título gerado */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                Título de Boas-vindas (editável)
              </Label>
              <Input
                value={editableAiTitle}
                onChange={(e) => setEditableAiTitle(e.target.value)}
                placeholder="Ex: Boas-vindas ao Curso!"
                className="h-9 text-xs font-semibold"
              />
            </div>

            {/* Mensagem gerada */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">
                Mensagem de Boas-vindas e Acolhimento (editável)
              </Label>
              <Textarea
                value={editableAiMessage}
                onChange={(e) => setEditableAiMessage(e.target.value)}
                rows={4}
                placeholder="Mensagem inspiradora gerada para acolher o aluno..."
                className="text-xs resize-none"
              />
            </div>

            {/* Checklist gerado */}
            <div className="space-y-2 pt-1 border-t border-border">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Checklist Inicial de Passos do Aluno ({editableAiSteps.length})
                </Label>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setEditableAiSteps((prev) => [
                      ...prev,
                      {
                        id: `step_ai_${Date.now()}`,
                        title: 'Novo passo do onboarding',
                        desc: 'Orientação curta para o estudante.',
                        icon: 'check',
                      },
                    ])
                  }}
                  className="h-7 text-xs gap-1"
                >
                  <Plus className="w-3 h-3" /> Adicionar Passo
                </Button>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {editableAiSteps.map((step, idx) => (
                  <div
                    key={step.id || idx}
                    className="p-2.5 rounded-lg border border-border bg-card/60 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 text-[10px] font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <Input
                        value={step.title}
                        onChange={(e) => {
                          const val = e.target.value
                          setEditableAiSteps((prev) => {
                            const c = [...prev]
                            c[idx] = { ...c[idx], title: val }
                            return c
                          })
                        }}
                        placeholder="Título do passo..."
                        className="h-7 text-xs font-medium flex-1"
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setEditableAiSteps((prev) => prev.filter((_, i) => i !== idx))
                        }}
                        className="h-6 w-6 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                    <div className="pl-7">
                      <Input
                        value={step.desc || ''}
                        onChange={(e) => {
                          const val = e.target.value
                          setEditableAiSteps((prev) => {
                            const c = [...prev]
                            c[idx] = { ...c[idx], desc: val }
                            return c
                          })
                        }}
                        placeholder="Descrição orientativa..."
                        className="h-6 text-[11px]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter className="flex items-center justify-between gap-2 pt-4 border-t border-border sm:justify-between">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleGenerateAIOnboarding}
              disabled={generatingAi}
              className="text-xs gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${generatingAi ? 'animate-spin' : ''}`} />
              Gerar Novamente
            </Button>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setPreviewModalOpen(false)}
                className="text-xs"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleApplyAiOnboarding}
                className="text-xs font-bold gap-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-sm"
              >
                <Check className="w-3.5 h-3.5" />
                Aplicar no Onboarding
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
