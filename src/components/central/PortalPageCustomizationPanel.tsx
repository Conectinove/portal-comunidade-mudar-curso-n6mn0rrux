/**
 * Painel de Personalização de Páginas do portal (/central).
 * Permite a Admin Master/Professor configurar, por página-alvo:
 * banner (título/subtítulo/gradiente), cor de destaque e seções ocultas —
 * com preview ao vivo e persistência em app_settings (central_customization_config.pages).
 */
import { useEffect, useState } from 'react'
import { Eye, Loader2, Palette, Save } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import {
  getAllPageCustomizations,
  getCentralCustomizationConfig,
  savePageCustomization,
  PORTAL_CUSTOMIZABLE_PAGES,
  DASHBOARD_METRIC_CARDS,
  type CentralCustomizationConfig,
  type PageCustomizationEntry,
} from '@/services/centralCustomizationService'

/** Seções ocultáveis do Painel da Central (ids consumidos pelo CentralDashboard). */
export const CENTRAL_PAGE_SECTIONS: { id: string; label: string }[] = [
  { id: 'boas-vindas', label: 'Cabeçalho de boas-vindas' },
  { id: 'metricas', label: 'Cards de métricas' },
  { id: 'configuracoes', label: 'Configurações da publicação' },
  { id: 'crescimento', label: 'Crescimento e última apresentação' },
  { id: 'ofertas', label: 'Ofertas de anúncios' },
]

/** Seções ocultáveis do Dashboard do Aluno (ids de section no DashboardAluno). */
const DASHBOARD_PAGE_SECTIONS: { id: string; label: string }[] = [
  { id: 'resumo', label: 'Ação imediata (continuar estudos)' },
  { id: 'anuncios-admin', label: 'Painel de analíticos do feed (Admin)' },
]

const GRADIENT_OPTIONS: {
  value: NonNullable<PageCustomizationEntry['gradient']>
  label: string
  previewClass: string
}[] = [
  {
    value: 'padrao',
    label: 'Padrão (card neutro)',
    previewClass: 'bg-card border border-border',
  },
  {
    value: 'gradiente',
    label: 'Gradiente violeta → rosa',
    previewClass: 'bg-gradient-to-r from-violet-500 to-pink-500',
  },
  {
    value: 'minimalista',
    label: 'Minimalista (sem fundo)',
    previewClass: 'bg-transparent border border-dashed border-border',
  },
]

function sectionsForPage(pageId: string): { id: string; label: string }[] {
  return pageId === 'dashboard' ? DASHBOARD_PAGE_SECTIONS : CENTRAL_PAGE_SECTIONS
}

interface PortalPageCustomizationPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Chamado após salvar com a configuração completa mesclada (opcional). */
  onSaved?: (config: CentralCustomizationConfig) => void
}

export function PortalPageCustomizationPanel({
  open,
  onOpenChange,
  onSaved,
}: PortalPageCustomizationPanelProps) {
  const [pageId, setPageId] = useState('central')
  const [drafts, setDrafts] = useState<Record<string, PageCustomizationEntry>>({})
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    let mounted = true
    setLoading(true)
    getCentralCustomizationConfig()
      .then((cfg) => {
        if (!mounted) return
        const all = getAllPageCustomizations(cfg)
        const next: Record<string, PageCustomizationEntry> = {}
        PORTAL_CUSTOMIZABLE_PAGES.forEach((p) => {
          next[p.id] = all[p.id] ? { ...all[p.id] } : {}
        })
        setDrafts(next)
      })
      .catch(() => {
        toast.error('Não foi possível carregar a personalização salva.')
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [open])

  const draft = drafts[pageId] || {}
  const setDraft = (patch: Partial<PageCustomizationEntry>) => {
    setDrafts((prev) => ({ ...prev, [pageId]: { ...(prev[pageId] || {}), ...patch } }))
  }

  const toggleHiddenSection = (sectionId: string, hidden: boolean) => {
    const current = draft.hiddenSections || []
    const next = hidden ? [...current, sectionId] : current.filter((s) => s !== sectionId)
    setDraft({ hiddenSections: next })
  }

  const toggleHiddenMetricCard = (cardId: string, hidden: boolean) => {
    const current = draft.hiddenMetricCards || []
    const next = hidden ? [...current, cardId] : current.filter((c) => c !== cardId)
    setDraft({ hiddenMetricCards: next })
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      const entry: PageCustomizationEntry = {
        bannerTitle: draft.bannerTitle?.trim() || undefined,
        bannerSubtitle: draft.bannerSubtitle?.trim() || undefined,
        gradient: draft.gradient || 'padrao',
        accentColor: draft.accentColor?.trim() || undefined,
        hiddenSections: draft.hiddenSections?.length ? draft.hiddenSections : undefined,
        hiddenMetricCards: draft.hiddenMetricCards?.length ? draft.hiddenMetricCards : undefined,
      }
      const merged = await savePageCustomization(pageId, entry)
      toast.success('Personalização salva', {
        description: `Página ${PORTAL_CUSTOMIZABLE_PAGES.find((p) => p.id === pageId)?.label || pageId} atualizada.`,
      })
      onSaved?.(merged)
      onOpenChange(false)
    } catch (err) {
      console.error('Erro ao salvar personalização da página:', err)
      toast.error('Erro ao salvar personalização no banco.')
    } finally {
      setSaving(false)
    }
  }

  const gradientPreview =
    GRADIENT_OPTIONS.find((g) => g.value === (draft.gradient || 'padrao'))?.previewClass ||
    'bg-card border border-border'
  const previewTitle = draft.bannerTitle?.trim() || 'Olá Ronaldo 👋'
  const previewSubtitle =
    draft.bannerSubtitle?.trim() || 'Veja como está o desempenho da sua publicação.'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-black">
            <Palette className="h-4 w-4 text-violet-600" />
            Personalizar Páginas do Portal
          </DialogTitle>
          <DialogDescription>
            Configure o banner, a cor de destaque e a visibilidade das seções de cada página. Sem
            configuração, a página usa o comportamento padrão.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Carregando personalização…
          </div>
        ) : (
          <div className="space-y-5">
            {/* Página-alvo */}
            <div className="space-y-2">
              <Label htmlFor="page-target" className="text-xs font-black">
                Página
              </Label>
              <Select value={pageId} onValueChange={setPageId}>
                <SelectTrigger
                  id="page-target"
                  className="h-11 sm:h-10 rounded-xl text-xs font-bold"
                >
                  <SelectValue placeholder="Selecione a página" />
                </SelectTrigger>
                <SelectContent>
                  {PORTAL_CUSTOMIZABLE_PAGES.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Preview ao vivo */}
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5 text-xs font-black">
                <Eye className="h-3.5 w-3.5" />
                Pré-visualização do banner
              </Label>
              <div
                className={cn(
                  'rounded-2xl p-4 transition-all',
                  draft.gradient === 'minimalista' ? 'p-0 border-0' : '',
                  gradientPreview,
                )}
              >
                <p className="text-base font-black tracking-tight text-foreground">
                  {previewTitle}
                </p>
                <p
                  className={cn(
                    'text-xs font-medium',
                    draft.gradient === 'gradiente'
                      ? 'text-violet-700 dark:text-violet-300'
                      : 'text-muted-foreground',
                  )}
                >
                  {previewSubtitle}
                </p>
              </div>
            </div>

            {/* Título / subtítulo */}
            <div className="space-y-2">
              <Label htmlFor="banner-title" className="text-xs font-black">
                Título do banner
              </Label>
              <Input
                id="banner-title"
                value={draft.bannerTitle || ''}
                onChange={(e) => setDraft({ bannerTitle: e.target.value })}
                placeholder="Ex.: Olá Ronaldo 👋"
                className="h-11 sm:h-10 rounded-xl text-xs"
                autoComplete="off"
              />
              <Label htmlFor="banner-subtitle" className="text-xs font-black">
                Subtítulo do banner
              </Label>
              <Input
                id="banner-subtitle"
                value={draft.bannerSubtitle || ''}
                onChange={(e) => setDraft({ bannerSubtitle: e.target.value })}
                placeholder="Ex.: Veja como está o desempenho da sua publicação."
                className="h-11 sm:h-10 rounded-xl text-xs"
                autoComplete="off"
              />
            </div>

            {/* Gradiente */}
            <div className="space-y-2">
              <Label htmlFor="banner-gradient" className="text-xs font-black">
                Estilo do banner
              </Label>
              <Select
                value={draft.gradient || 'padrao'}
                onValueChange={(val) =>
                  setDraft({ gradient: val as PageCustomizationEntry['gradient'] })
                }
              >
                <SelectTrigger
                  id="banner-gradient"
                  className="h-11 sm:h-10 rounded-xl text-xs font-bold"
                >
                  <SelectValue placeholder="Selecione o estilo" />
                </SelectTrigger>
                <SelectContent>
                  {GRADIENT_OPTIONS.map((g) => (
                    <SelectItem key={g.value} value={g.value}>
                      {g.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Cor de destaque */}
            <div className="space-y-2">
              <Label htmlFor="accent-color" className="text-xs font-black">
                Cor de destaque
              </Label>
              <div className="flex items-center gap-2">
                <input
                  id="accent-color"
                  type="color"
                  value={draft.accentColor || '#6B03ED'}
                  onChange={(e) => setDraft({ accentColor: e.target.value })}
                  className="h-11 w-12 cursor-pointer rounded-xl border border-border bg-card p-1"
                  aria-label="Escolher cor de destaque"
                />
                <Input
                  value={draft.accentColor || '#6B03ED'}
                  onChange={(e) => setDraft({ accentColor: e.target.value })}
                  className="h-11 sm:h-10 rounded-xl text-xs font-bold"
                  autoComplete="off"
                  aria-label="Cor de destaque em hexadecimal"
                />
              </div>
            </div>

            {/* Seções ocultáveis */}
            <div className="space-y-2">
              <Label className="text-xs font-black">Seções visíveis</Label>
              <div className="space-y-2">
                {sectionsForPage(pageId).map((section) => {
                  const hidden = (draft.hiddenSections || []).includes(section.id)
                  return (
                    <div
                      key={section.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-card p-3"
                    >
                      <span className="text-xs font-bold text-foreground">{section.label}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-muted-foreground">
                          {hidden ? 'Oculta' : 'Visível'}
                        </span>
                        <Switch
                          checked={!hidden}
                          onCheckedChange={(checked) => toggleHiddenSection(section.id, !checked)}
                          aria-label={`Alternar visibilidade da seção ${section.label}`}
                          className="data-[state=checked]:bg-violet-600"
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Cartões de métricas ocultáveis (só no Dashboard do Aluno) */}
            {pageId === 'dashboard' && (
              <div className="space-y-2">
                <Label className="text-xs font-black">Cartões de métricas do aluno</Label>
                <p className="text-[10px] text-muted-foreground">
                  Oculte cartões individuais da seção "Minhas Métricas" do Dashboard do Aluno.
                </p>
                <div className="space-y-2">
                  {DASHBOARD_METRIC_CARDS.map((card) => {
                    const hidden = (draft.hiddenMetricCards || []).includes(card.id)
                    return (
                      <div
                        key={card.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-card p-3"
                      >
                        <span className="text-xs font-bold text-foreground">{card.label}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold text-muted-foreground">
                            {hidden ? 'Oculto' : 'Visível'}
                          </span>
                          <Switch
                            checked={!hidden}
                            onCheckedChange={(checked) => toggleHiddenMetricCard(card.id, !checked)}
                            aria-label={`Alternar visibilidade do cartão ${card.label}`}
                            className="data-[state=checked]:bg-violet-600"
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        <DialogFooter className="gap-2">
          <Badge variant="outline" className="mr-auto text-[10px] font-black">
            Admin Master · Professor
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={saving}
            className="min-h-[44px] sm:min-h-0 rounded-xl text-xs font-bold"
          >
            Cancelar
          </Button>
          <Button
            size="sm"
            onClick={handleSave}
            disabled={saving || loading}
            className="min-h-[44px] sm:min-h-0 rounded-xl bg-violet-600 text-xs font-black text-white hover:bg-violet-700 gap-1.5"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Salvar personalização
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
