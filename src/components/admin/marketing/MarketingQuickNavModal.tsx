// src/components/admin/marketing/MarketingQuickNavModal.tsx
import { useState } from 'react'
import { Search, ExternalLink, ArrowRight, Sparkles, Layers, Compass } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export interface QuickNavItem {
  id: string
  title: string
  category: 'Aba Marketing' | 'Página Promovida' | 'Ferramenta' | 'Painel Admin'
  description: string
  targetType: 'tab' | 'route' | 'external'
  target: string
  badge?: string
  iconColor?: string
}

const QUICK_NAV_ITEMS: QuickNavItem[] = [
  // Páginas do Sistema
  {
    id: 'feed_comunidade',
    title: 'Feed da Comunidade (Página Modelo)',
    category: 'Página Promovida',
    description: 'Página de referência para campanhas, artigos, debates e networking.',
    targetType: 'route',
    target: '/comunidade/feed',
    badge: 'Referência',
    iconColor: 'text-violet-600',
  },
  {
    id: 'home_publica',
    title: 'Home Institucional Pública',
    category: 'Página Promovida',
    description: 'Página inicial com catálogo, depoimentos e chamadas de matrícula.',
    targetType: 'route',
    target: '/home',
  },
  {
    id: 'catalogo_cursos',
    title: 'Catálogo Oficial de Cursos',
    category: 'Página Promovida',
    description: 'Grade completa de cursos profissionalizantes e imersões.',
    targetType: 'route',
    target: '/catalogo',
  },
  {
    id: 'quiz_carreira',
    title: 'Quiz Vocacional (101 Profissões)',
    category: 'Página Promovida',
    description: 'Isca de engajamento para captação de leads e descoberta de vocação.',
    targetType: 'route',
    target: '/quiz-carreira',
    badge: 'Captação',
  },
  {
    id: 'landing_serpro',
    title: 'Landing Page Formação SERPRÓ',
    category: 'Página Promovida',
    description: 'Página de vendas focada na capacitação para carreiras públicas.',
    targetType: 'route',
    target: '/curso/serpro',
  },
  {
    id: 'checkout_serpro',
    title: 'Checkout Seguro SERPRÓ',
    category: 'Página Promovida',
    description: 'Fluxo de pagamento PIX, Cartão e Boleto.',
    targetType: 'route',
    target: '/matricula/serpro',
  },
  {
    id: 'sitemap_xml',
    title: 'sitemap.xml Dinâmico',
    category: 'Ferramenta',
    description: 'Arquivo XML indexador dinâmico de rotas e cursos.',
    targetType: 'route',
    target: '/sitemap.xml',
    badge: 'SEO',
  },
  {
    id: 'robots_txt',
    title: 'robots.txt Oficial',
    category: 'Ferramenta',
    description: 'Instruções para robôs de busca (Googlebot/Bingbot).',
    targetType: 'route',
    target: '/robots.txt',
    badge: 'SEO',
  },

  // Abas do Painel de Marketing
  {
    id: 'tab_dashboard',
    title: 'Dashboard Geral de Marketing',
    category: 'Aba Marketing',
    description: 'Visão panorâmica de cupons, cliques UTM, promoções e métricas.',
    targetType: 'tab',
    target: 'dashboard',
  },
  {
    id: 'tab_tracking',
    title: 'Rastreamento Profissional',
    category: 'Aba Marketing',
    description: 'Configuração de GTM, GA4, Meta Pixel e tags de telemetria.',
    targetType: 'tab',
    target: 'tracking',
    badge: 'GA4 / Pixel',
  },
  {
    id: 'tab_seo',
    title: 'SEO por Página & Validador',
    category: 'Aba Marketing',
    description: 'Metadados, titles, descrições e Open Graph por rota.',
    targetType: 'tab',
    target: 'seo',
  },
  {
    id: 'tab_domain_audit',
    title: 'Auditoria de Domínio & 1 Clique',
    category: 'Aba Marketing',
    description: 'Diagnóstico geral e aplicação em lote das correções sugeridas.',
    targetType: 'tab',
    target: 'domain-audit',
    badge: 'Lote',
  },
  {
    id: 'tab_campaigns',
    title: 'Campanhas Centrais & Funil',
    category: 'Aba Marketing',
    description: 'Briefings, narrativa em atos e fluxos da Donna no WhatsApp.',
    targetType: 'tab',
    target: 'campaigns',
  },
  {
    id: 'tab_coupons',
    title: 'Gerenciador de Cupons',
    category: 'Aba Marketing',
    description: 'Criação e controle de códigos de desconto com limites.',
    targetType: 'tab',
    target: 'coupons',
  },
  {
    id: 'tab_utm_builder',
    title: 'UTM Builder & Histórico',
    category: 'Aba Marketing',
    description: 'Gerador de links rastreados para anúncios e WhatsApp.',
    targetType: 'tab',
    target: 'utm-builder',
  },
  {
    id: 'tab_meta_preview',
    title: 'Prévia de Snippets Sociais',
    category: 'Aba Marketing',
    description: 'Simulador de card de compartilhamento para WhatsApp e Google.',
    targetType: 'tab',
    target: 'meta-preview',
  },

  // Paineis Administrativos
  {
    id: 'admin_landing_pages',
    title: 'Gerenciador de Landing Pages',
    category: 'Painel Admin',
    description: 'Editor visual e construtor de páginas que vendem.',
    targetType: 'route',
    target: '/admin?tab=landing-pages',
  },
  {
    id: 'admin_email_marketing',
    title: 'E-mail Marketing & Broadcast',
    category: 'Painel Admin',
    description: 'Disparos em massa e campanhas transacionais.',
    targetType: 'route',
    target: '/admin?tab=email-marketing',
  },
  {
    id: 'admin_matriculas',
    title: 'Gestão de Matrículas Presenciais',
    category: 'Painel Admin',
    description: 'Wizard de matrículas, turmas e contratos.',
    targetType: 'route',
    target: '/admin?tab=matriculas',
  },
]

interface MarketingQuickNavModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelectTab: (tabSlug: string) => void
}

export function MarketingQuickNavModal({
  open,
  onOpenChange,
  onSelectTab,
}: MarketingQuickNavModalProps) {
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('todas')

  const filteredItems = QUICK_NAV_ITEMS.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.description.toLowerCase().includes(search.toLowerCase()) ||
      item.target.toLowerCase().includes(search.toLowerCase())

    const matchesCat = selectedCategory === 'todas' || item.category === selectedCategory

    return matchesSearch && matchesCat
  })

  const handleAction = (item: QuickNavItem) => {
    onOpenChange(false)
    if (item.targetType === 'tab') {
      onSelectTab(item.target)
    } else {
      window.open(item.target, '_blank')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] rounded-[24px] p-6 space-y-4">
        <DialogHeader className="space-y-1">
          <div className="flex items-center gap-2 text-violet-600">
            <Compass className="h-5 w-5" />
            <DialogTitle className="text-xl font-black">
              Navegação Rápida & Links de Marketing
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            Acesse qualquer aba de marketing, página pública divulgada ou ferramenta SEO com 1
            clique.
          </DialogDescription>
        </DialogHeader>

        {/* Campo de Busca Rápida */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por menu, aba, página (/comunidade/feed, etc) ou ferramenta..."
            className="pl-10 h-11 rounded-xl text-xs font-medium"
            autoFocus
          />
        </div>

        {/* Filtros de Categoria */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {[
            { id: 'todas', label: 'Todos' },
            { id: 'Página Promovida', label: 'Páginas Promovidas' },
            { id: 'Aba Marketing', label: 'Abas do Painel' },
            { id: 'Ferramenta', label: 'Ferramentas SEO' },
            { id: 'Painel Admin', label: 'Painel Admin' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={cn(
                'px-3 py-1.5 rounded-xl font-bold text-xs whitespace-nowrap transition-colors',
                selectedCategory === cat.id
                  ? 'bg-violet-600 text-white'
                  : 'bg-muted text-muted-foreground hover:text-foreground',
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Lista de Resultados */}
        <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
          {filteredItems.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              Nenhum item encontrado para &quot;{search}&quot;.
            </div>
          ) : (
            filteredItems.map((item) => (
              <div
                key={item.id}
                onClick={() => handleAction(item)}
                className="group flex items-center justify-between p-3.5 rounded-2xl border border-border bg-card hover:border-violet-300 hover:bg-violet-50/50 dark:hover:bg-violet-950/20 cursor-pointer transition-all duration-150 gap-3"
              >
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black text-foreground group-hover:text-violet-700 dark:group-hover:text-violet-300">
                      {item.title}
                    </span>
                    {item.badge && (
                      <Badge className="bg-violet-600 text-white text-[10px] font-black h-4 px-1.5">
                        {item.badge}
                      </Badge>
                    )}
                    <span className="text-[10px] font-bold text-muted-foreground rounded-md bg-muted px-2 py-0.5">
                      {item.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground line-clamp-1">
                    {item.description}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] font-mono text-muted-foreground hidden sm:inline-block">
                    {item.target}
                  </span>
                  {item.targetType === 'tab' ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 px-2 text-violet-600 group-hover:bg-violet-100 dark:group-hover:bg-violet-900/40 text-xs font-bold"
                    >
                      Abrir Aba <ArrowRight className="h-3.5 w-3.5 ml-1" />
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 px-2 text-emerald-600 group-hover:bg-emerald-100 dark:group-hover:bg-emerald-900/40 text-xs font-bold"
                    >
                      Acessar <ExternalLink className="h-3.5 w-3.5 ml-1" />
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
export default MarketingQuickNavModal
