import React, { useState } from 'react'
import {
  Store,
  Search,
  Bell,
  Download,
  Palette,
  Package,
  Globe,
  UserPlus,
  Upload,
  Layers,
  BarChart3,
  TrendingUp,
  Percent,
  CheckCircle2,
  Users,
  Target,
  ArrowUpRight,
  ExternalLink,
} from 'lucide-react'
import { Surface } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { ImportarAlunosModal } from './ImportarAlunosModal'

export interface PortalVendasOverviewProps {
  onNavigateSection?: (sectionId: string) => void
  onOpenImportModal?: () => void
}

export function PortalVendasOverview({
  onNavigateSection,
  onOpenImportModal,
}: PortalVendasOverviewProps) {
  const [internalImportOpen, setInternalImportOpen] = useState(false)

  const handleOpenImport = () => {
    if (onOpenImportModal) {
      onOpenImportModal()
    } else {
      setInternalImportOpen(true)
    }
  }

  // Ações Rápidas
  const quickActions = [
    {
      id: 'novo-bundle',
      label: 'Novo Bundle',
      icon: Package,
      action: () => {
        toast.info('Criar Novo Bundle: Pacote promocional com cursos integrados.')
        onNavigateSection?.('venda-cursos')
      },
    },
    {
      id: 'nova-landing-page',
      label: 'Nova Landing Page',
      icon: Globe,
      action: () => {
        toast.info('Abrindo Construtor de Landing Pages que Vendem.')
        onNavigateSection?.('campanhas')
      },
    },
    {
      id: 'convidar-afiliado',
      label: 'Convidar Afiliado',
      icon: UserPlus,
      action: () => {
        toast.info('Link de indicação e convite de afiliados gerado!')
        onNavigateSection?.('indicacoes')
      },
    },
    {
      id: 'importar-alunos',
      label: 'Importar Alunos',
      icon: Upload,
      action: handleOpenImport,
    },
    {
      id: 'funis-de-venda',
      label: 'Funis de Venda',
      icon: Layers,
      action: () => {
        onNavigateSection?.('dashboard-conversao')
      },
    },
    {
      id: 'analytics',
      label: 'Analytics',
      icon: BarChart3,
      action: () => {
        onNavigateSection?.('relatorios')
      },
    },
  ]

  return (
    <div className="space-y-6">
      {/* 4 Cards Principais da Captura:
          Card 1 (Roxo Gradiente): R$2.0k Receita Mensal | ↗ 399.8%
          Card 2: 98 Total Pedidos | 26 este mês
          Card 3: 6 Afiliados Ativos
          Card 4: 0.0% Taxa de Conversão
      */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Receita Mensal Roxo da captura */}
        <div className="rounded-3xl bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-600 p-6 text-white shadow-lg relative overflow-hidden flex flex-col justify-between min-h-[140px]">
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md text-white">
              <span className="text-lg font-black">$</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/25 px-2.5 py-0.5 text-xs font-black backdrop-blur-md">
              <ArrowUpRight className="h-3 w-3" /> 399.8%
            </span>
          </div>
          <div className="mt-4">
            <strong className="text-3xl font-black tracking-tight block">R$2.0k</strong>
            <span className="text-xs text-white/80 font-bold">Receita Mensal</span>
          </div>
        </div>

        {/* Card 2: 98 Total Pedidos */}
        <Surface className="p-6 border-violet-100 bg-white/80 dark:border-violet-950/40 dark:bg-card/80 flex flex-col justify-between min-h-[140px]">
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-pink-100 text-pink-600 dark:bg-pink-950/60 dark:text-pink-300">
              <Package className="h-5 w-5" />
            </span>
            <Badge className="bg-purple-600 text-white font-black text-xs py-0.5 px-2.5 rounded-full">
              26 este mês
            </Badge>
          </div>
          <div className="mt-4">
            <strong className="text-3xl font-black text-foreground block">98</strong>
            <span className="text-xs text-muted-foreground font-bold">Total Pedidos</span>
          </div>
        </Surface>

        {/* Card 3: 6 Afiliados Ativos */}
        <Surface className="p-6 border-violet-100 bg-white/80 dark:border-violet-950/40 dark:bg-card/80 flex flex-col justify-between min-h-[140px]">
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-100 text-purple-600 dark:bg-purple-950/60 dark:text-purple-300">
              <Users className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-4">
            <strong className="text-3xl font-black text-foreground block">6</strong>
            <span className="text-xs text-muted-foreground font-bold">Afiliados Ativos</span>
          </div>
        </Surface>

        {/* Card 4: 0.0% Taxa de Conversão */}
        <Surface className="p-6 border-violet-100 bg-white/80 dark:border-violet-950/40 dark:bg-card/80 flex flex-col justify-between min-h-[140px]">
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300">
              <TrendingUp className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-4">
            <strong className="text-3xl font-black text-foreground block">0.0%</strong>
            <span className="text-xs text-muted-foreground font-bold">Taxa de Conversão</span>
          </div>
        </Surface>
      </div>

      {/* Meta Mensal conforme captura: R$ 1.999,00 / R$ 50.000 — 4% da meta atingida */}
      <Surface className="p-5 border-violet-100/80 bg-white/80 dark:border-violet-950/40 dark:bg-card/80 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-purple-100 text-purple-600 dark:bg-purple-950/60 dark:text-purple-300">
              <Target className="h-4 w-4" />
            </span>
            <strong className="text-sm font-black text-foreground">Meta Mensal</strong>
          </div>
          <span className="text-sm font-black text-violet-700 dark:text-violet-300">
            R$ 1.999,00 / R$ 50.000
          </span>
        </div>
        <Progress value={4} className="h-2.5 bg-muted [&>div]:bg-violet-600" />
        <span className="text-xs text-muted-foreground font-semibold block">
          4% da meta atingida
        </span>
      </Surface>

      {/* AÇÕES RÁPIDAS COMO NA CAPTURA */}
      <div className="space-y-3">
        <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
          Ações Rápidas de Vendas & Aquisição
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickActions.map((act) => {
            const Icon = act.icon
            return (
              <button
                key={act.id}
                type="button"
                onClick={act.action}
                className="flex items-center justify-center gap-2 rounded-2xl border border-violet-100 bg-white/80 p-3.5 text-xs font-black text-foreground shadow-xs transition-all hover:border-violet-300 hover:bg-violet-50/60 hover:text-violet-700 hover:shadow-md dark:border-violet-900/40 dark:bg-card/80 dark:hover:bg-violet-950/30"
              >
                <Icon className="h-4 w-4 text-violet-600 dark:text-violet-400 shrink-0" />
                <span className="truncate">{act.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Resumo Complementar de Desempenho */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Surface className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black text-foreground">Top Cursos Mais Vendidos</h4>
            <Badge variant="outline" className="text-[10px] font-bold">
              30 dias
            </Badge>
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between p-2 rounded-xl bg-muted/30">
              <span className="font-bold">Formação SERPRÓ 360</span>
              <strong className="text-violet-600 font-black">54 vendas</strong>
            </div>
            <div className="flex items-center justify-between p-2 rounded-xl bg-muted/30">
              <span className="font-bold">Curso Web Design</span>
              <strong className="text-violet-600 font-black">28 vendas</strong>
            </div>
            <div className="flex items-center justify-between p-2 rounded-xl bg-muted/30">
              <span className="font-bold">Profissões do Futuro</span>
              <strong className="text-violet-600 font-black">16 vendas</strong>
            </div>
          </div>
        </Surface>

        <Surface className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black text-foreground">Campanhas em Destaque</h4>
            <Badge className="bg-emerald-600 text-white text-[10px] font-bold">Ativas</Badge>
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="p-2 rounded-xl bg-muted/30 flex justify-between items-center">
              <div>
                <strong className="font-bold block">Meta Ads — SERPRÓ Presencial</strong>
                <span className="text-[10px] text-muted-foreground">CTR 4.2% · R$ 1.200 gasto</span>
              </div>
              <Badge className="bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300 text-[10px] font-bold">
                Instagram
              </Badge>
            </div>
            <div className="p-2 rounded-xl bg-muted/30 flex justify-between items-center">
              <div>
                <strong className="font-bold block">Google Ads — MudarCurso Polos</strong>
                <span className="text-[10px] text-muted-foreground">CTR 6.8% · R$ 1.800 gasto</span>
              </div>
              <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 text-[10px] font-bold">
                Pesquisa
              </Badge>
            </div>
          </div>
        </Surface>

        <Surface className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black text-foreground">Avisos da Donna IA</h4>
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Seu maior gargalo de conversão no momento está entre{' '}
            <strong>Visitantes → Leads (25.0%)</strong>. Sugerimos ativar popups de saída nas
            landing pages e teste A/B no botão de matrícula.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onNavigateSection?.('dashboard-conversao')}
            className="w-full rounded-2xl text-xs font-bold border-violet-200 text-violet-700 dark:border-violet-800 dark:text-violet-300"
          >
            Ver Análise do Funil Completo
          </Button>
        </Surface>
      </div>

      <ImportarAlunosModal open={internalImportOpen} onClose={() => setInternalImportOpen(false)} />
    </div>
  )
}
