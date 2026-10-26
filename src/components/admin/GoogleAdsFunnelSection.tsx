/**
 * Componente modular de Conversões e Atribuição do Google Ads para Funis.
 * Apresenta:
 * - Card de status "Google Ads: Ativo / Inativo" com ID AW- mascarado (sem vazar credenciais)
 * - Tabela de atribuição por campanha (cruzando utm_source e utm_campaign)
 * - Leads gerados, Checkouts iniciados, Matrículas pagas, Receita BRL e Taxa de Conversão
 */
import React from 'react'
import {
  Target,
  Sparkles,
  TrendingUp,
  DollarSign,
  UserPlus,
  ShoppingCart,
  GraduationCap,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { GoogleAdsFunnelSummary } from '@/services/googleAdsFunnelService'

interface GoogleAdsFunnelSectionProps {
  data: GoogleAdsFunnelSummary | null
  loading?: boolean
  titleSuffix?: string
}

export const GoogleAdsFunnelSection: React.FC<GoogleAdsFunnelSectionProps> = ({
  data,
  loading = false,
  titleSuffix = '',
}) => {
  const isConfigured = Boolean(data?.status?.isConfigured && data?.status?.enabled)
  const maskedId = data?.status?.conversionIdMasked || 'Não configurado'

  const formatBRL = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val)
  }

  return (
    <Card className="border-violet-200 dark:border-violet-900 shadow-sm overflow-hidden">
      {/* Cabeçalho da Seção com Card de Status do Google Ads */}
      <CardHeader className="border-b border-border/60 bg-gradient-to-r from-violet-500/5 via-transparent to-pink-500/5 pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <CardTitle className="text-base font-black text-foreground">
                  Conversões do Google Ads {titleSuffix}
                </CardTitle>
                <Badge
                  variant={isConfigured ? 'default' : 'outline'}
                  className={`text-[10px] font-bold ${
                    isConfigured
                      ? 'bg-emerald-600 text-white border-transparent'
                      : 'border-amber-300 text-amber-700 dark:text-amber-300 bg-amber-50/50 dark:bg-amber-950/20'
                  }`}
                >
                  {isConfigured ? (
                    <span className="flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> Google Ads: Ativo ({maskedId})
                    </span>
                  ) : (
                    <span className="flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" /> Google Ads: Inativo / Não Configurado
                    </span>
                  )}
                </Badge>
              </div>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                Atribuição multicanal por campanha cruzando{' '}
                <code className="font-mono text-[11px]">utm_source</code> e{' '}
                <code className="font-mono text-[11px]">utm_campaign</code> com leads e matrículas.
              </CardDescription>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto text-xs">
            {data?.status?.hasPurchaseLabel && (
              <Badge
                variant="outline"
                className="text-[10px] bg-muted/40 font-bold border-violet-200 text-violet-700 dark:text-violet-300"
              >
                Tag Compra Ativa
              </Badge>
            )}
            {data?.status?.hasLeadLabel && (
              <Badge
                variant="outline"
                className="text-[10px] bg-muted/40 font-bold border-pink-200 text-pink-700 dark:text-pink-300"
              >
                Tag Lead Ativa
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-6 space-y-5">
        {/* Aviso de Privacidade: IDs e Labels sensíveis mascarados */}
        <div className="flex items-center justify-between text-[11px] text-muted-foreground bg-muted/30 px-3.5 py-2 rounded-xl border border-border/50">
          <span className="flex items-center gap-1.5 font-medium">
            <Sparkles className="h-3.5 w-3.5 text-violet-600 shrink-0" />
            Dados anonimizados com privacidade estrita: IDs AW- e labels são mantidos protegidos no
            servidor.
          </span>
          <span className="font-mono font-bold text-foreground shrink-0 hidden sm:inline">
            AW: {maskedId}
          </span>
        </div>

        {/* 4 Cards de Totais da Atribuição */}
        {data && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-3.5 rounded-xl border border-violet-100 dark:border-violet-900/60 bg-card space-y-1">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Leads Google Ads
                </span>
                <UserPlus className="h-4 w-4 text-violet-600" />
              </div>
              <div className="text-xl sm:text-2xl font-black text-foreground">
                {data.totals.totalLeadsGoogleAds}
              </div>
              <p className="text-[10px] text-muted-foreground font-medium">
                Captados via busca / anúncios
              </p>
            </div>

            <div className="p-3.5 rounded-xl border border-pink-100 dark:border-pink-900/60 bg-card space-y-1">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Checkouts Iniciados
                </span>
                <ShoppingCart className="h-4 w-4 text-pink-600" />
              </div>
              <div className="text-xl sm:text-2xl font-black text-foreground">
                {data.totals.totalCheckoutsIniciados}
              </div>
              <p className="text-[10px] text-muted-foreground font-medium">Alcançaram o checkout</p>
            </div>

            <div className="p-3.5 rounded-xl border border-emerald-100 dark:border-emerald-900/60 bg-card space-y-1">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Matrículas Pagas
                </span>
                <GraduationCap className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {data.totals.totalMatriculas}
              </div>
              <p className="text-[10px] text-emerald-600 font-bold">
                Conv. geral: {data.totals.taxaConversaoGeral}%
              </p>
            </div>

            <div className="p-3.5 rounded-xl border border-indigo-100 dark:border-indigo-900/60 bg-gradient-to-br from-violet-500/10 to-transparent space-y-1">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Receita Gerada
                </span>
                <DollarSign className="h-4 w-4 text-indigo-600" />
              </div>
              <div className="text-xl sm:text-2xl font-black text-foreground">
                {formatBRL(data.totals.receitaTotalBrl)}
              </div>
              <p className="text-[10px] text-muted-foreground font-medium">
                Via tráfego Google Ads
              </p>
            </div>
          </div>
        )}

        {/* Tabela de Atribuição por Campanha */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
              <span>Desempenho por Campanha</span>
            </h4>
            <span className="text-[11px] text-muted-foreground">
              {data?.campaigns.length || 0} campanhas ativas mapeadas
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 border-b border-border text-muted-foreground font-bold uppercase text-[10px]">
                <tr>
                  <th className="py-2.5 px-3">Campanha (utm_campaign)</th>
                  <th className="py-2.5 px-3">Origem</th>
                  <th className="py-2.5 px-3 text-center">
                    Leads Gerados
                    {data?.status?.labels?.lead_creative && (
                      <span className="block font-mono text-[9px] text-violet-600 dark:text-violet-400 font-normal">
                        label: {data.status.labels.lead_creative}
                      </span>
                    )}
                  </th>
                  <th className="py-2.5 px-3 text-center">Checkouts</th>
                  <th className="py-2.5 px-3 text-center">
                    Matrículas (Compras)
                    {data?.status?.labels?.purchase && (
                      <span className="block font-mono text-[9px] text-emerald-600 dark:text-emerald-400 font-normal">
                        label: {data.status.labels.purchase}
                      </span>
                    )}
                  </th>
                  <th className="py-2.5 px-3 text-right">Taxa Conv.</th>
                  <th className="py-2.5 px-3 text-right">Receita (R$)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 bg-card">
                {data && data.campaigns.length > 0 ? (
                  data.campaigns.map((camp, idx) => (
                    <tr
                      key={camp.campaign + idx}
                      className="hover:bg-violet-50/30 dark:hover:bg-violet-950/20 transition-colors"
                    >
                      <td className="py-3 px-3">
                        <div className="font-bold text-foreground line-clamp-1">
                          {camp.campaign}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <Badge
                          variant="outline"
                          className="text-[10px] font-mono py-0 text-muted-foreground"
                        >
                          {camp.source}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-foreground">
                        {camp.leads}
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-pink-600 dark:text-pink-400">
                        {camp.checkoutsIniciados}
                      </td>
                      <td className="py-3 px-3 text-center font-black text-emerald-600 dark:text-emerald-400">
                        {camp.matriculas}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <span className="inline-flex items-center gap-0.5 font-black text-[11px] text-violet-600 dark:text-violet-400">
                          <TrendingUp className="h-3 w-3" />
                          {camp.taxaConversao}%
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-black text-foreground">
                        {formatBRL(camp.receitaBrl)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-xs text-muted-foreground">
                      Nenhuma campanha encontrada no período.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
export default GoogleAdsFunnelSection
