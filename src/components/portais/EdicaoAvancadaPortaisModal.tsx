import React, { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  X,
  Globe,
  Palette,
  LayoutGrid,
  GraduationCap,
  Plug,
  Search,
  Shield,
  Settings,
  Code2,
  Upload,
  ExternalLink,
  Sparkles,
} from 'lucide-react'
import { extractIframeSrc } from '@/services/portalCustomPagesService'
import { getPortalConfig } from '@/services/portalConfigService'
import type { PortalNavItemConfig } from '@/services/portalConfigService'
import { CustomPagesSection } from './CustomPagesSection'
import { PortalEmbedViewerModal } from './PortalEmbedViewerModal'
import GeralTab from './tabs/GeralTab'
import AbasTab from './tabs/AbasTab'
import ImportarTab from './tabs/ImportarTab'

type AdvancedTabId =
  | 'geral'
  | 'abas'
  | 'aparencia'
  | 'modulos'
  | 'pedagogico'
  | 'integracoes'
  | 'seo'
  | 'compliance'
  | 'avancado'
  | 'embed'
  | 'importar'
  | 'subdominio'

const TABS: Array<{
  id: AdvancedTabId
  label: string
  icon: React.ComponentType<{ className?: string }>
}> = [
  { id: 'geral', label: 'Geral', icon: Globe },
  { id: 'abas', label: 'Abas', icon: LayoutGrid },
  { id: 'aparencia', label: 'Aparência', icon: Palette },
  { id: 'modulos', label: 'Módulos', icon: LayoutGrid },
  { id: 'pedagogico', label: 'Pedagógico', icon: GraduationCap },
  { id: 'integracoes', label: 'Integrações', icon: Plug },
  { id: 'seo', label: 'SEO', icon: Search },
  { id: 'compliance', label: 'Compliance', icon: Shield },
  { id: 'avancado', label: 'Avançado', icon: Settings },
  { id: 'embed', label: 'Embed', icon: Code2 },
  { id: 'importar', label: 'Importar', icon: Upload },
  { id: 'subdominio', label: 'Subdomínio', icon: ExternalLink },
]

interface EdicaoAvancadaPortaisModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export const EdicaoAvancadaPortaisModal: React.FC<EdicaoAvancadaPortaisModalProps> = ({
  open,
  onOpenChange,
}) => {
  const [activeTab, setActiveTab] = useState<AdvancedTabId>('geral')
  const [previewUrl, setPreviewUrl] = useState<{ url: string; name: string } | null>(null)
  const [navItems, setNavItems] = useState<PortalNavItemConfig[]>([])

  useEffect(() => {
    if (!open) return
    setActiveTab('geral')
    let cancelled = false
    getPortalConfig()
      .then((config) => {
        if (cancelled) return
        setNavItems([...(config.navigation || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)))
      })
      .catch((err) => console.warn('[EdicaoAvancadaPortais] Falha ao carregar navegação:', err))
    return () => {
      cancelled = true
    }
  }, [open])

  if (!open) return null

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className="max-w-5xl w-[95vw] max-h-[92vh] overflow-hidden p-0 bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 flex flex-col"
          aria-describedby={undefined}
        >
          <DialogHeader className="px-6 pt-5 pb-4 shrink-0">
            <DialogTitle className="text-xl font-black text-zinc-900 dark:text-white flex items-center gap-2.5">
              <Globe className="w-5 h-5 text-violet-600" />
              Edição Avançada — Portais e páginas
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Configure aparência, módulos, integrações, SEO e páginas personalizadas de todos os
              portais do app.
            </DialogDescription>
          </DialogHeader>

          {/* Grade de abas */}
          <nav aria-label="Seções da edição avançada" className="px-6 shrink-0">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 bg-violet-50/60 dark:bg-violet-950/20 rounded-2xl p-1.5 border border-violet-100 dark:border-violet-900/40">
              {TABS.map((tab) => {
                const Icon = tab.icon
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-controls="portais-advanced-tabpanel"
                    id={`portais-tab-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      'flex items-center justify-center gap-1.5 px-2 py-2 rounded-xl text-[11px] font-bold transition-all',
                      isActive
                        ? 'bg-white dark:bg-zinc-900 text-violet-700 dark:text-violet-300 shadow-sm ring-1 ring-violet-200 dark:ring-violet-800'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-violet-700 dark:hover:text-violet-300 hover:bg-white/60 dark:hover:bg-zinc-900/60',
                    )}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                )
              })}
            </div>
          </nav>

          {/* Painel de conteúdo */}
          <div
            id="portais-advanced-tabpanel"
            role="tabpanel"
            aria-labelledby={`portais-tab-${activeTab}`}
            className="flex-1 overflow-y-auto px-6 py-5 min-h-0"
          >
            {activeTab === 'geral' && <GeralTab />}
            {activeTab === 'abas' && <AbasTab navigation={navItems} onChange={setNavItems} />}
            {activeTab === 'aparencia' && <PlaceholderTab label="Aparência" />}
            {activeTab === 'modulos' && <PlaceholderTab label="Módulos" />}
            {activeTab === 'pedagogico' && <PlaceholderTab label="Pedagógico" />}
            {activeTab === 'integracoes' && <PlaceholderTab label="Integrações" />}
            {activeTab === 'seo' && <PlaceholderTab label="SEO" />}
            {activeTab === 'compliance' && <PlaceholderTab label="Compliance" />}
            {activeTab === 'avancado' && <PlaceholderTab label="Avançado" />}
            {activeTab === 'subdominio' && <PlaceholderTab label="Subdomínio" />}

            {activeTab === 'embed' && (
              <div className="space-y-5">
                <CustomPagesSection
                  open={open && activeTab === 'embed'}
                  onPreview={(page) =>
                    setPreviewUrl({
                      url:
                        page.mode === 'html_iframe'
                          ? extractIframeSrc(page.raw_html || page.source_url).url
                          : page.source_url,
                      name: page.name,
                    })
                  }
                />
              </div>
            )}

            {activeTab === 'importar' && (
              <ImportarTab onPreview={(url, name) => setPreviewUrl({ url, name })} />
            )}
          </div>

          <div className="px-6 py-3 border-t border-zinc-100 dark:border-zinc-800 shrink-0 flex items-center justify-between bg-zinc-50/60 dark:bg-zinc-900/60">
            <div className="flex items-center gap-2 text-[11px] text-zinc-500">
              <Sparkles className="w-3.5 h-3.5 text-violet-500" />
              Páginas importadas ficam disponíveis em{' '}
              <code className="font-mono">/minha-pagina</code>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs font-bold"
            >
              <X className="w-4 h-4 mr-1" />
              Fechar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <PortalEmbedViewerModal
        open={!!previewUrl}
        onOpenChange={(o) => !o && setPreviewUrl(null)}
        title={previewUrl?.name || ''}
        url={previewUrl?.url || ''}
        badge="Pré-visualização"
      />
    </>
  )
}

const PlaceholderTab: React.FC<{ label: string }> = ({ label }) => (
  <div className="p-8 text-center space-y-2 rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/30">
    <p className="text-sm font-bold text-zinc-700 dark:text-zinc-300">Configurações de {label}</p>
    <p className="text-xs text-zinc-500 max-w-md mx-auto">
      Esta seção acompanha a estrutura completa da Edição Avançada de Portais. O conteúdo
      operacional desta aba será ativado na próxima iteração — as abas Geral, Abas, Embed e Importar
      já estão totalmente funcionais.
    </p>
  </div>
)
