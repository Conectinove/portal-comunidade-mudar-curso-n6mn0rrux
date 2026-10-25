// src/components/admin/marketing/MarketingBacklinksCompetitorsTab.tsx
import { useState } from 'react'
import { Network, Users, ExternalLink, Globe, Sparkles, Plus, Trash2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface BacklinkItem {
  id: string
  domain: string
  links: string
  targetPage: string
  status: string
}

const INITIAL_BACKLINKS: BacklinkItem[] = [
  {
    id: 'bl-1',
    domain: 'conectinove.com.br',
    links: '450 links',
    targetPage: '/comunidade/feed',
    status: 'DoFollow (Parceiro Oficial)',
  },
  {
    id: 'bl-2',
    domain: 'noticiasrondonia.com.br',
    links: '120 links',
    targetPage: '/comunidade/feed',
    status: 'DoFollow (Assessoria)',
  },
  {
    id: 'bl-3',
    domain: 'educacaoeprofissoes.blog.br',
    links: '85 links',
    targetPage: '/catalogo',
    status: 'DoFollow (Educacional)',
  },
  {
    id: 'bl-4',
    domain: 'linkedin.com/company/mudarcurso',
    links: '320 links',
    targetPage: '/comunidade/feed',
    status: 'NoFollow (Social)',
  },
]

export function MarketingBacklinksTab() {
  const [backlinks, setBacklinks] = useState<BacklinkItem[]>(INITIAL_BACKLINKS)
  const [newDomain, setNewDomain] = useState('')
  const [newTarget, setNewTarget] = useState('/comunidade/feed')

  const handleAdd = () => {
    if (!newDomain.trim()) return
    const item: BacklinkItem = {
      id: `bl-${Date.now()}`,
      domain: newDomain.trim().replace(/^https?:\/\//, ''),
      links: '1 link',
      targetPage: newTarget.trim() || '/comunidade/feed',
      status: 'DoFollow (Mapeado)',
    }
    setBacklinks([item, ...backlinks])
    setNewDomain('')
    toast.success(`Domínio de referência ${item.domain} adicionado!`)
  }

  return (
    <Card className="rounded-[20px] border-border shadow-sm">
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-black flex items-center gap-2">
              <Network className="h-5 w-5 text-violet-600" />
              Perfil de Backlinks & Autoridade de Domínio
            </CardTitle>
            <CardDescription className="text-xs">
              Mapeamento de referências externas apontando para o Feed da Comunidade e páginas de
              cursos.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              window.open('https://search.google.com/search-console', '_blank')
              toast.info('Abrindo Google Search Console...')
            }}
            className="rounded-xl text-xs font-bold"
          >
            <ExternalLink className="h-3.5 w-3.5 mr-1" /> Google Search Console
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Métricas de autoridade */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-xl border bg-muted/20">
            <span className="text-[11px] font-bold text-muted-foreground">
              Domain Rating Estimado (DR)
            </span>
            <p className="text-2xl font-black text-foreground">42 / 100</p>
            <span className="text-[10px] text-emerald-600 font-bold">
              ● Domínio institucional estável
            </span>
          </div>
          <div className="p-4 rounded-xl border bg-muted/20">
            <span className="text-[11px] font-bold text-muted-foreground">
              Backlinks Institucionais
            </span>
            <p className="text-2xl font-black text-foreground">1.420</p>
            <span className="text-[10px] text-muted-foreground">
              Portais de notícias, prefeituras e blogs
            </span>
          </div>
          <div className="p-4 rounded-xl border bg-muted/20">
            <span className="text-[11px] font-bold text-muted-foreground">
              Apontando para /feed
            </span>
            <p className="text-2xl font-black text-violet-600">890</p>
            <span className="text-[10px] text-violet-600 font-bold">
              Página de maior tração orgânica
            </span>
          </div>
        </div>

        {/* Adicionar domínio */}
        <div className="flex gap-2">
          <Input
            value={newDomain}
            onChange={(e) => setNewDomain(e.target.value)}
            placeholder="Adicionar novo domínio parceiro (ex: portalguapore.com.br)"
            className="h-10 rounded-xl text-xs"
          />
          <Input
            value={newTarget}
            onChange={(e) => setNewTarget(e.target.value)}
            placeholder="Rota de destino: /comunidade/feed"
            className="h-10 rounded-xl text-xs font-mono max-w-[200px]"
          />
          <Button
            onClick={handleAdd}
            className="h-10 rounded-xl gradient-button text-white font-black text-xs px-4"
          >
            Adicionar
          </Button>
        </div>

        {/* Lista */}
        <div className="space-y-2 pt-1">
          {backlinks.map((b) => (
            <div
              key={b.id}
              className="flex items-center justify-between p-3 rounded-xl border bg-card text-xs gap-2"
            >
              <div>
                <span className="font-mono font-bold text-foreground block">{b.domain}</span>
                <span className="text-[10px] text-muted-foreground font-mono">
                  Destino: <strong className="text-violet-600">{b.targetPage}</strong>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground text-[11px]">
                  {b.links} · <strong className="text-violet-600">{b.status}</strong>
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setBacklinks(backlinks.filter((x) => x.id !== b.id))}
                  className="h-7 w-7 p-0 text-muted-foreground hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

export function MarketingCompetitorsTab() {
  return (
    <Card className="rounded-[20px] border-border shadow-sm">
      <CardHeader>
        <CardTitle className="text-base font-black flex items-center gap-2">
          <Users className="h-5 w-5 text-violet-600" />
          Benchmark Educacional & Concorrentes
        </CardTitle>
        <CardDescription className="text-xs">
          Comparativo de canais orgânicos e diferencial competitivo centrado na comunidade e feed ao
          vivo.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {[
          {
            player: 'Portais Tradicionais de Concurso & Redação',
            rank: 'DR 48',
            keywords: '3.400 kw',
            overlap: '34%',
            destaque: 'Foco em apostilas teóricas — falta comunidade prática e feed ao vivo',
          },
          {
            player: 'Escolas Locais de Informática Básica',
            rank: 'DR 39',
            keywords: '1.900 kw',
            overlap: '28%',
            destaque: 'Sem espaço de debates ou mentoria continuada',
          },
          {
            player: 'Plataformas EAD de Vendas & Negócios',
            rank: 'DR 45',
            keywords: '4.100 kw',
            overlap: '41%',
            destaque: 'Preço elevado e sem suporte comunitário',
          },
        ].map((c, i) => (
          <div
            key={i}
            className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl border bg-card text-xs gap-2"
          >
            <div>
              <span className="font-black text-foreground block">{c.player}</span>
              <span className="text-[11px] text-muted-foreground">{c.destaque}</span>
            </div>
            <span className="text-muted-foreground self-end sm:self-auto shrink-0">
              {c.rank} • {c.keywords} • Sobreposição:{' '}
              <strong className="text-violet-600">{c.overlap}</strong>
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
