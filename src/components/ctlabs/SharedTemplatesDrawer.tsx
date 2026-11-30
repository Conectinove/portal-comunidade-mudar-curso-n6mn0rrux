import { useEffect, useMemo, useState } from 'react'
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
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Copy,
  Eye,
  EyeOff,
  LayoutTemplate,
  Loader2,
  RefreshCw,
  Save,
  Search,
  Trash2,
  Wand2,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  type PortalTemplateRecord,
  type SharedTemplateScope,
  usePortalTemplateApply,
  usePortalTemplates,
} from '@/hooks/usePortalTemplates'

interface SharedTemplatesDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  scope: SharedTemplateScope
  /** Aplica o config do tema no store correspondente do portal. */
  onApplyConfig: (config: Record<string, unknown>) => void
  /**
   * Gate de duplicação: quando verdadeiro (canCreateContent), mostra o botão
   * "Duplicar" em cada modelo da galeria.
   */
  canDuplicate?: boolean
}

const SCOPE_LABEL: Record<SharedTemplateScope, string> = {
  ctlabs: 'CtLabs',
  'typing-lab': 'Lab de Digitação',
  'lab-aulas': 'Lab Aulas',
  shared: 'Compartilhado',
}

const HEX_RE = /^#[0-9a-fA-F]{3,8}$/

/** Normaliza o config do template (string JSON ou objeto) em um record. */
function parseTemplateConfig(tpl: PortalTemplateRecord): Record<string, unknown> {
  if (typeof tpl.config === 'string') {
    try {
      return JSON.parse(tpl.config) as Record<string, unknown>
    } catch {
      return {}
    }
  }
  if (tpl.config && typeof tpl.config === 'object') {
    return tpl.config as Record<string, unknown>
  }
  return {}
}

interface TemplateTheme {
  accent: string
  heroTitle: string
  heroDescription: string
  heroBadge: string
}

function templateTheme(tpl: PortalTemplateRecord): TemplateTheme {
  const cfg = parseTemplateConfig(tpl)
  const pickHex = (v: unknown) => (typeof v === 'string' && HEX_RE.test(v) ? (v as string) : '')
  const pickText = (v: unknown) => (typeof v === 'string' ? v : '')
  return {
    accent: pickHex(cfg.accent) || pickHex(cfg.accent_color),
    heroTitle: pickText(cfg.hero_title),
    heroDescription: pickText(cfg.hero_description),
    heroBadge: pickText(cfg.hero_badge),
  }
}

function templateUseCount(tpl: PortalTemplateRecord): number {
  return typeof tpl.use_count === 'number' ? tpl.use_count : 0
}

/**
 * Drawer "Modelos avançados" para /typing-lab e Lab Aulas (mesmo padrão do
 * CtLabs): reusa o hook usePortalTemplates (coleção ctlabs_portal_templates,
 * filtro por scope) e grava a preferência local via usePortalTemplateApply.
 * Inclui busca em tempo real, prévia do tema antes de aplicar (com
 * confirmação) e badge de métrica de uso (use_count).
 */
export function SharedTemplatesDrawer({
  open,
  onOpenChange,
  scope,
  onApplyConfig,
  canDuplicate = false,
}: SharedTemplatesDrawerProps) {
  const { shared, isLoading, error, refresh, saveTemplate, deleteTemplate, duplicateTemplate } =
    usePortalTemplates(scope)
  const { applyTemplate, getStored } = usePortalTemplateApply(scope)
  const [name, setName] = useState('')
  const [search, setSearch] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [applyTarget, setApplyTarget] = useState<PortalTemplateRecord | null>(null)
  const [previewTpl, setPreviewTpl] = useState<PortalTemplateRecord | null>(null)
  const [current, setCurrent] = useState<PortalTemplateRecord | null>(null)

  useEffect(() => {
    if (open) setCurrent(getStored())
  }, [open, getStored])

  const normalizedSearch = search.trim().toLowerCase()
  const filtered = useMemo(() => {
    if (!normalizedSearch) return shared
    return shared.filter((tpl) => {
      const theme = templateTheme(tpl)
      const haystack = [
        tpl.name,
        SCOPE_LABEL[(tpl.scope as SharedTemplateScope) || scope] || tpl.scope,
        theme.heroTitle,
        theme.heroDescription,
        theme.heroBadge,
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(normalizedSearch)
    })
  }, [shared, normalizedSearch, scope])

  const handleApplyConfirmed = async () => {
    if (!applyTarget) return
    const tpl = applyTarget
    setApplyTarget(null)
    setPreviewTpl(null)
    applyTemplate(tpl, onApplyConfig)
    setCurrent(tpl)
    // Métrica de uso: incrementa use_count no backend e recarrega a galeria.
    try {
      await pbIncrementUseCount(tpl)
    } catch {
      /* contador é best-effort — aplicação local já aconteceu */
    }
    void refresh()
  }

  const handleSaveCurrent = async () => {
    if (!name.trim()) {
      toast.error('Dê um nome ao modelo antes de salvar.')
      return
    }
    setIsSaving(true)
    try {
      // Salva o tema ATUAL do portal (capturado via onApplyConfig inverso: usamos o config atual do DOM/store)
      const themeConfig = collectPortalTheme()
      await saveTemplate({ name: name.trim(), scope, config: themeConfig })
      setName('')
      toast.success(`Modelo "${name.trim()}" salvo na galeria compartilhada!`)
    } catch {
      toast.error('Não foi possível salvar o modelo.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    try {
      await deleteTemplate(deleteId)
      if (previewTpl?.id === deleteId) setPreviewTpl(null)
      toast.success('Modelo removido da galeria.')
    } catch {
      toast.error('Não foi possível remover o modelo.')
    } finally {
      setDeleteId(null)
    }
  }

  const handleDuplicate = async (tpl: PortalTemplateRecord) => {
    try {
      const clone = await duplicateTemplate(tpl)
      toast.success(`Modelo "${clone.name || tpl.name}" duplicado na galeria!`)
    } catch {
      toast.error('Não foi possível duplicar o modelo.')
    }
  }

  const previewTheme = previewTpl ? templateTheme(previewTpl) : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-black">
            <LayoutTemplate className="w-4 h-4 text-violet-600" />
            Modelos avançados — {SCOPE_LABEL[scope]}
          </DialogTitle>
          <DialogDescription>
            Galeria única sincronizada via backend (coleção ctlabs_portal_templates). Prévie o tema
            antes de aplicar — a escolha fica salva neste dispositivo.
          </DialogDescription>
        </DialogHeader>

        {current && (
          <div className="rounded-xl border border-violet-200 dark:border-violet-900 bg-violet-50/60 dark:bg-violet-950/30 p-3 text-xs text-violet-800 dark:text-violet-200 flex items-center gap-2">
            <Wand2 className="w-4 h-4 shrink-0" />
            Modelo atual: <strong>{current.name}</strong>
            <Badge variant="outline" className="ml-auto">
              {SCOPE_LABEL[(current.scope as SharedTemplateScope) || scope] || current.scope}
            </Badge>
          </div>
        )}

        {/* Busca em tempo real por nome/descrição/escopo */}
        <div className="grid gap-1.5">
          <Label htmlFor="shared-template-search" className="sr-only">
            Buscar modelos
          </Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 pointer-events-none" />
            <Input
              id="shared-template-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar modelos por nome ou descrição…"
              autoComplete="off"
              className="pl-9"
            />
          </div>
        </div>

        {/* Prévia do tema do template selecionado */}
        {previewTpl && previewTheme && (
          <div className="rounded-xl border border-violet-200 dark:border-violet-900 overflow-hidden">
            <div
              className="p-4"
              style={{
                background: previewTheme.accent
                  ? `linear-gradient(135deg, ${previewTheme.accent}, ${previewTheme.accent}22)`
                  : undefined,
              }}
            >
              <div className="bg-white/80 dark:bg-neutral-900/80 rounded-lg p-3 border border-neutral-200 dark:border-neutral-800">
                {previewTheme.heroBadge && (
                  <span
                    className="inline-block text-[10px] font-black uppercase tracking-wide rounded-full px-2 py-0.5 mb-1.5 text-white"
                    style={{ background: previewTheme.accent || '#8b5cf6' }}
                  >
                    {previewTheme.heroBadge}
                  </span>
                )}
                <p className="text-sm font-black text-neutral-900 dark:text-white">
                  {previewTheme.heroTitle || previewTpl.name}
                </p>
                {previewTheme.heroDescription && (
                  <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-0.5">
                    {previewTheme.heroDescription}
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-white dark:bg-neutral-900 border-t border-neutral-200 dark:border-neutral-800">
              <span className="text-[11px] text-neutral-500 flex items-center gap-1.5">
                {previewTheme.accent ? (
                  <>
                    <span
                      className="inline-block w-3 h-3 rounded-full border border-neutral-300 dark:border-neutral-700"
                      style={{ background: previewTheme.accent }}
                      aria-hidden="true"
                    />
                    Accent {previewTheme.accent}
                  </>
                ) : (
                  'Accent padrão do portal'
                )}
                {' · '}
                {templateUseCount(previewTpl)} aplicações
              </span>
              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setPreviewTpl(null)}>
                  Fechar prévia
                </Button>
                <Button type="button" size="sm" onClick={() => setApplyTarget(previewTpl)}>
                  Aplicar modelo
                </Button>
              </div>
            </div>
          </div>
        )}

        <ScrollArea className="max-h-[38vh] pr-2">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-neutral-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              Carregando modelos…
            </div>
          ) : error && shared.length === 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-200">
              {error}
            </div>
          ) : shared.length === 0 ? (
            <div className="rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 p-6 text-center text-xs text-neutral-500">
              Nenhum modelo nesta galeria ainda. Salve o tema atual em um modelo para reutilizá-lo.
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 p-6 text-center text-xs text-neutral-500">
              Nenhum modelo encontrado para "{search.trim()}".
            </div>
          ) : (
            <ul className="space-y-2">
              {filtered.map((tpl) => (
                <li
                  key={tpl.id}
                  className="flex items-center gap-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-neutral-900 dark:text-white truncate">
                      {tpl.name}
                    </p>
                    <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                      <Badge variant="outline" className="text-[10px]">
                        {SCOPE_LABEL[(tpl.scope as SharedTemplateScope) || scope] || tpl.scope}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="text-[10px] border-violet-200 dark:border-violet-900 text-violet-700 dark:text-violet-300"
                      >
                        usado {templateUseCount(tpl)}×
                      </Badge>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Prévia do modelo ${tpl.name}`}
                    className="h-8 w-8 shrink-0"
                    onClick={() => setPreviewTpl(tpl)}
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </Button>
                  {canDuplicate && (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={`Duplicar modelo ${tpl.name}`}
                      title={`Duplicar "${tpl.name}" na galeria`}
                      className="h-8 w-8 shrink-0"
                      onClick={() => void handleDuplicate(tpl)}
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    className="shrink-0"
                    onClick={() => setApplyTarget(tpl)}
                  >
                    Aplicar
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Excluir modelo ${tpl.name}`}
                    className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 shrink-0"
                    onClick={() => setDeleteId(tpl.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </ScrollArea>

        <div className="flex items-end gap-2 pt-1">
          <div className="flex-1 grid gap-1.5">
            <Label htmlFor="shared-template-name">Salvar tema atual como modelo</Label>
            <Input
              id="shared-template-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Tema Violeta Elétrico"
              autoComplete="off"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Recarregar galeria"
            onClick={() => void refresh()}
            className="h-9 w-9 shrink-0"
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
          <Button type="button" onClick={() => void handleSaveCurrent()} disabled={isSaving}>
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Salvar modelo
          </Button>
        </div>

        {/* Confirmação de aplicação do modelo */}
        <AlertDialog
          open={applyTarget !== null}
          onOpenChange={(open) => !open && setApplyTarget(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Aplicar o modelo "{applyTarget?.name}"?</AlertDialogTitle>
              <AlertDialogDescription>
                O tema atual do portal (accent e textos do hero) será substituído pelo tema do
                modelo. A escolha fica salva neste dispositivo e o uso do modelo é contabilizado.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault()
                  void handleApplyConfirmed()
                }}
              >
                Aplicar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir modelo?</AlertDialogTitle>
              <AlertDialogDescription>
                O modelo sai da galeria compartilhada para todos os portais. Esta ação não pode ser
                desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                className="bg-red-600 hover:bg-red-700 text-white"
                onClick={(e) => {
                  e.preventDefault()
                  void handleDelete()
                }}
              >
                Excluir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  )
}

/** Incrementa o contador de uso do template no backend (use_count + 1). */
async function pbIncrementUseCount(tpl: PortalTemplateRecord): Promise<void> {
  const pb = (await import('@/lib/pocketbase/client')).default
  const current = templateUseCount(tpl)
  await pb
    .collection('ctlabs_portal_templates')
    .update(tpl.id, { use_count: current + 1 }, { requestKey: null })
}

/** Coleta o tema visual atual do portal (accent + overrides de hero) para salvar como modelo. */
function collectPortalTheme(): Record<string, unknown> {
  try {
    const accent =
      getComputedStyle(document.documentElement).getPropertyValue('--lab-accent') ||
      getComputedStyle(document.body).getPropertyValue('--lab-accent') ||
      ''
    return {
      accent: accent.trim(),
      hero_title: localStorage.getItem('portal_hero_title') || undefined,
      hero_description: localStorage.getItem('portal_hero_description') || undefined,
      hero_badge: localStorage.getItem('portal_hero_badge') || undefined,
    }
  } catch {
    return {}
  }
}
