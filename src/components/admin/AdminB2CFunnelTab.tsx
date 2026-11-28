import React, { useState, useEffect } from 'react'
import {
  TrendingUp,
  Users,
  Eye,
  UserPlus,
  ShoppingCart,
  GraduationCap,
  Sparkles,
  ArrowRight,
  Download,
  Printer,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Share2,
  DollarSign,
  Filter,
  RefreshCw,
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { useToast } from '@/hooks/use-toast'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { fetchB2CFunnelData, type B2CFunnelData } from '@/services/b2cFunnelService'
import {
  getGoogleAdsFunnelData,
  type GoogleAdsFunnelSummary,
} from '@/services/googleAdsFunnelService'
import { facebookAdsService, type MetaAdsStatus } from '@/services/facebookAdsService'
import { GoogleAdsFunnelSection } from './GoogleAdsFunnelSection'

export const AdminB2CFunnelTab: React.FC = () => {
  const { toast } = useToast()
  const [periodDays, setPeriodDays] = useState<number>(30)
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<B2CFunnelData | null>(null)
  const [googleAdsData, setGoogleAdsData] = useState<GoogleAdsFunnelSummary | null>(null)
  const [fbAdsStatus, setFbAdsStatus] = useState<MetaAdsStatus | null>(null)

  const loadData = async () => {
    setLoading(true)
    try {
      const [res, gAds, fbStatus] = await Promise.all([
        fetchB2CFunnelData(periodDays),
        getGoogleAdsFunnelData(periodDays),
        facebookAdsService.getStatus().catch(() => null),
      ])
      setData(res)
      setGoogleAdsData(gAds)
      if (fbStatus) setFbAdsStatus(fbStatus)
    } catch (err: any) {
      toast({
        title: 'Erro ao carregar Funil B2C',
        description: err?.message || 'Falha na conexão.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [periodDays])

  const handleExportCsv = () => {
    if (!data) return
    const rows = [
      ['Etapa', 'Quantidade', 'Conversão Anterior (%)', 'Conversão Geral (%)', 'Abandono (%)'],
      ...data.steps.map((s) => [
        s.label,
        s.count.toString(),
        s.conversionFromPrev.toString() + '%',
        s.conversionFromFirst.toString() + '%',
        s.dropRate.toString() + '%',
      ]),
      [],
      ['KPIs Gerais'],
      ['Total Visitantes', data.kpis.totalVisitantes.toString()],
      ['Total Leads', data.kpis.totalLeads.toString()],
      ['Total Matrículas', data.kpis.totalMatriculas.toString()],
      ['Receita Total (R$)', data.kpis.receitaTotal.toString()],
      ['Ticket Médio (R$)', data.kpis.ticketMedio.toString()],
      ['Taxa Global (%)', data.kpis.taxaConversaoGlobal.toString() + '%'],
      [],
      ['Origem dos Alunos por Canal'],
      ...data.origens.map((o) => [o.channel, o.count.toString(), o.percentage.toString() + '%']),
    ]

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(';')).join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `funil_vendas_b2c_${periodDays}d.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast({ title: 'Planilha CSV exportada com sucesso!' })
  }

  const handlePrint = () => {
    window.print()
  }

  return (
    <div className="space-y-6">
      {/* Top Header / Filtros & Ações */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-sm">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black tracking-tight flex items-center gap-2">
                Funil de Vendas B2C
                <Badge className="bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300 font-bold border-pink-200">
                  Jornada do Aluno
                </Badge>
                {googleAdsData?.status?.isConfigured && googleAdsData.status.enabled ? (
                  <Badge className="bg-emerald-600 text-white font-bold border-transparent text-[10px] hidden sm:inline-flex">
                    Google Ads: Ativo
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="border-amber-300 text-amber-700 dark:text-amber-300 text-[10px] hidden sm:inline-flex"
                  >
                    Google Ads: Inativo
                  </Badge>
                )}
                {fbAdsStatus?.configured && fbAdsStatus.enabled ? (
                  <Badge className="bg-blue-600 text-white font-bold border-transparent text-[10px] hidden sm:inline-flex">
                    Facebook Ads: Ativo ({fbAdsStatus.pixel_id_masked || 'Pixel'})
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="border-amber-300 text-amber-700 dark:text-amber-300 text-[10px] hidden sm:inline-flex"
                  >
                    Facebook Ads: Inativo
                  </Badge>
                )}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Acompanhe a conversão completa: do visitante do portal até a matrícula paga de R$
                497.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto justify-end">
          <div className="flex items-center gap-1 rounded-xl bg-muted/60 p-1 border">
            <Button
              variant={periodDays === 7 ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setPeriodDays(7)}
              className="text-xs h-7 px-2.5 font-bold"
            >
              7 dias
            </Button>
            <Button
              variant={periodDays === 14 ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setPeriodDays(14)}
              className="text-xs h-7 px-2.5 font-bold"
            >
              14 dias
            </Button>
            <Button
              variant={periodDays === 30 ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setPeriodDays(30)}
              className="text-xs h-7 px-2.5 font-bold"
            >
              30 dias
            </Button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={loading}
            className="text-xs h-9 gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            className="text-xs h-9 gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handlePrint}
            className="text-xs h-9 gap-1.5 hidden sm:flex"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir
          </Button>
        </div>
      </div>

      {/* Estado vazio honesto: sem dados reais em nenhuma etapa */}
      {data &&
        data.kpis.totalVisitantes === 0 &&
        data.kpis.totalLeads === 0 &&
        data.kpis.totalMatriculas === 0 && (
          <EmptyState
            icon={<TrendingUp className="h-6 w-6" aria-hidden="true" />}
            title="Funil B2C sem dados reais ainda"
            description="Nenhuma visita, lead ou matrícula foi registrada nas coleções do portal (central_post_events, creative_leads, checkout_leads, enrollments) neste período. Nenhum número é simulado: os KPIs aparecem assim que os primeiros dados reais chegarem."
          />
        )}

      {/* 4 KPIs Principais */}
      {data &&
        (data.kpis.totalVisitantes > 0 ||
          data.kpis.totalLeads > 0 ||
          data.kpis.totalMatriculas > 0) && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-violet-100 dark:border-violet-900 bg-gradient-to-br from-violet-50/40 to-card">
              <CardHeader className="pb-2">
                <CardDescription className="text-xs font-bold text-muted-foreground uppercase flex items-center justify-between">
                  <span>Total de Matrículas</span>
                  <GraduationCap className="w-4 h-4 text-violet-600" />
                </CardDescription>
                <CardTitle className="text-2xl sm:text-3xl font-black text-foreground">
                  {data.kpis.totalMatriculas}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-[11px] text-muted-foreground pt-0">
                Taxa de conversão final:{' '}
                <strong className="text-violet-600 font-bold">
                  {data.kpis.taxaConversaoGlobal}%
                </strong>
              </CardContent>
            </Card>

            <Card className="border-pink-100 dark:border-pink-900 bg-gradient-to-br from-pink-50/40 to-card">
              <CardHeader className="pb-2">
                <CardDescription className="text-xs font-bold text-muted-foreground uppercase flex items-center justify-between">
                  <span>Receita Gerada</span>
                  <DollarSign className="w-4 h-4 text-pink-600" />
                </CardDescription>
                <CardTitle className="text-2xl sm:text-3xl font-black text-pink-600 dark:text-pink-400">
                  R$ {data.kpis.receitaTotal.toLocaleString('pt-BR')}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-[11px] text-muted-foreground pt-0">
                {data.kpis.asaasConfigured ? (
                  <span className="text-emerald-600 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Asaas Produção Ativo
                  </span>
                ) : (
                  <span className="text-amber-600 font-bold flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> Aguardando configuração Asaas
                  </span>
                )}
              </CardContent>
            </Card>

            <Card className="border-emerald-100 dark:border-emerald-900 bg-gradient-to-br from-emerald-50/40 to-card">
              <CardHeader className="pb-2">
                <CardDescription className="text-xs font-bold text-muted-foreground uppercase flex items-center justify-between">
                  <span>Ticket Médio B2C</span>
                  <DollarSign className="w-4 h-4 text-emerald-600" />
                </CardDescription>
                <CardTitle className="text-2xl sm:text-3xl font-black text-foreground">
                  R$ {data.kpis.ticketMedio}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-[11px] text-muted-foreground pt-0">
                Preço oficial por curso MudarCurso (R$ 497)
              </CardContent>
            </Card>

            <Card className="border-indigo-100 dark:border-indigo-900 bg-gradient-to-br from-indigo-50/40 to-card">
              <CardHeader className="pb-2">
                <CardDescription className="text-xs font-bold text-muted-foreground uppercase flex items-center justify-between">
                  <span>Visitantes no Topo</span>
                  <Eye className="w-4 h-4 text-indigo-600" />
                </CardDescription>
                <CardTitle className="text-2xl sm:text-3xl font-black text-foreground">
                  {data.kpis.totalVisitantes.toLocaleString('pt-BR')}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-[11px] text-muted-foreground pt-0">
                {data.kpis.totalLeads} leads captados
                {data.kpis.totalVisitantes > 0 &&
                  ` (${Math.round((data.kpis.totalLeads / data.kpis.totalVisitantes) * 100)}%)`}
              </CardContent>
            </Card>
          </div>
        )}

      {/* Visualização Vertical do Funil B2C */}
      {data &&
        (data.kpis.totalVisitantes > 0 ||
          data.kpis.totalLeads > 0 ||
          data.kpis.totalMatriculas > 0) && (
          <Card className="border-violet-200 dark:border-violet-900 shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-black">
                    Etapas da Jornada de Vendas B2C
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Conversão percentual entre etapas e análise de abandono por degrau
                  </CardDescription>
                </div>
                <Badge variant="outline" className="text-xs font-mono">
                  {periodDays} dias analisados
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-2">
              <div className="space-y-3">
                {data.steps.map((step, idx) => {
                  const isLast = idx === data.steps.length - 1
                  return (
                    <div key={step.id} className="relative">
                      <div className="p-4 rounded-2xl border border-border bg-card hover:bg-muted/30 transition-all">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-10 h-10 rounded-xl bg-gradient-to-r ${step.color} text-white flex items-center justify-center font-black text-sm shadow-xs`}
                            >
                              {idx + 1}
                            </div>
                            <div>
                              <strong className="text-sm font-black text-foreground block">
                                {step.label}
                              </strong>
                              <span className="text-xs text-muted-foreground">
                                {step.count.toLocaleString('pt-BR')} pessoas
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-6">
                            {idx > 0 && (
                              <div className="text-right">
                                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                                  Conversão da Etapa
                                </span>
                                <strong className="text-sm font-black text-violet-600 dark:text-violet-400">
                                  {step.conversionFromPrev}%
                                </strong>
                              </div>
                            )}

                            <div className="text-right">
                              <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                                Do Topo
                              </span>
                              <strong className="text-sm font-black text-foreground">
                                {step.conversionFromFirst}%
                              </strong>
                            </div>

                            {idx > 0 && (
                              <div className="text-right">
                                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                                  Abandono
                                </span>
                                <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                                  -{step.dropRate}%
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Barra de progresso visual */}
                        <div className="mt-3">
                          <Progress
                            value={step.conversionFromFirst}
                            className="h-2 bg-muted [&>div]:bg-gradient-to-r [&>div]:from-violet-600 [&>div]:to-pink-600"
                          />
                        </div>
                      </div>

                      {!isLast && (
                        <div className="flex justify-center my-1">
                          <div className="w-0.5 h-3 bg-violet-300 dark:bg-violet-800" />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        )}

      {/* SEÇÃO CONVERSÕES DO GOOGLE ADS COM ATRIBUIÇÃO POR CAMPANHA */}
      <GoogleAdsFunnelSection data={googleAdsData} loading={loading} titleSuffix="— Funil B2C" />

      {/* Grid: Origens dos Alunos + Tendência Diária */}
      {data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Origem por canal */}
          <Card className="border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-black flex items-center gap-2">
                <Share2 className="w-4 h-4 text-violet-600" />
                Origem dos Alunos por Canal (UTM & Fontes)
              </CardTitle>
              <CardDescription className="text-xs">
                Distribuição percentual dos leads e matrículas por ponto de contato
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              {data.origens.length === 0 ? (
                <EmptyState
                  icon={<Share2 className="h-5 w-5" aria-hidden="true" />}
                  title="Nenhum lead captado no período"
                  description="Quando os primeiros leads chegarem (formulários, checkout ou WhatsApp), a origem por canal aparece aqui automaticamente."
                />
              ) : (
                <div className="space-y-3">
                  {data.origens.map((origem) => (
                    <div key={origem.channel} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-foreground">{origem.channel}</span>
                        <span className="font-mono text-violet-600 dark:text-violet-400">
                          {origem.count} ({origem.percentage}%)
                        </span>
                      </div>
                      <Progress value={origem.percentage} className="h-2" />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Tendência Diária */}
          <Card className="border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-black flex items-center gap-2">
                <Calendar className="w-4 h-4 text-pink-600" />
                Tendência Diária de Vendas
              </CardTitle>
              <CardDescription className="text-xs">
                Volume diário de visitantes, leads captados e matrículas realizadas
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              {data.trend.every(
                (pt) => pt.visitantes === 0 && pt.leads === 0 && pt.matriculas === 0,
              ) ? (
                <EmptyState
                  icon={<Calendar className="h-5 w-5" aria-hidden="true" />}
                  title="Sem atividade registrada no período"
                  description="A tendência diária aparece assim que houver visitas, leads ou matrículas reais registradas nas coleções do portal."
                />
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground pb-2 border-b">
                    <span>Data</span>
                    <span className="text-center w-20">Visitantes</span>
                    <span className="text-center w-20">Leads</span>
                    <span className="text-right w-24">Matrículas</span>
                  </div>
                  <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                    {data.trend.map((pt, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between text-xs p-2 rounded-lg bg-muted/20 hover:bg-muted/40 transition-colors font-mono"
                      >
                        <span className="font-sans font-bold text-foreground">{pt.date}</span>
                        <span className="text-center w-20 text-muted-foreground">
                          {pt.visitantes}
                        </span>
                        <span className="text-center w-20 text-violet-600 font-bold">
                          {pt.leads}
                        </span>
                        <span className="text-right w-24 text-emerald-600 font-black">
                          +{pt.matriculas}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Amostra das Últimas Matrículas (Telefone Sempre Mascarado) */}
      {data && data.recentEnrollments.length > 0 && (
        <Card className="border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-black flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-emerald-600" />
              Últimas Matrículas B2C Registradas
            </CardTitle>
            <CardDescription className="text-xs">
              Dados protegidos com conformidade de privacidade (WhatsApp mascarado no padrão (XX)
              9****-**12)
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {data.recentEnrollments.map((enr) => (
                <div
                  key={enr.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 px-6 gap-2 hover:bg-muted/20 transition-colors"
                >
                  <div className="space-y-0.5">
                    <strong className="text-xs font-black text-foreground block">
                      {enr.aluno}
                    </strong>
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <span>{enr.email}</span>
                      <span>•</span>
                      <span className="font-mono text-violet-600">{enr.whatsapp}</span>
                      <span>•</span>
                      <span>{enr.curso}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-black text-emerald-600 font-mono">
                      R$ {enr.valor.toFixed(2)}
                    </span>
                    <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px] font-bold">
                      {enr.status === 'paga' ? 'Confirmada' : enr.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default AdminB2CFunnelTab
