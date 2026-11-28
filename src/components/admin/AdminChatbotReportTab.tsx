import React, { useState, useEffect } from 'react'
import {
  Bot,
  MessageSquare,
  Clock,
  Sparkles,
  Smartphone,
  Globe,
  CheckCircle2,
  AlertCircle,
  Download,
  Printer,
  Calendar,
  RefreshCw,
  Search,
  ExternalLink,
  ShieldCheck,
  UserCheck,
  Zap,
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Input } from '@/components/ui/input'
import { useToast } from '@/hooks/use-toast'
import { EmptyState } from '@/components/design/PortalPrimitives'
import {
  fetchChatbotAnalytics,
  type ChatbotPerformanceData,
  type ChatbotLogItem,
} from '@/services/chatbotAnalyticsService'

export const AdminChatbotReportTab: React.FC = () => {
  const { toast } = useToast()
  const [data, setData] = useState<ChatbotPerformanceData | null>(null)
  const [loading, setLoading] = useState(true)
  const [periodDays, setPeriodDays] = useState<number>(30)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterCanal, setFilterCanal] = useState<'todos' | 'web' | 'whatsapp'>('todos')

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await fetchChatbotAnalytics(periodDays)
      setData(res)
    } catch (err: any) {
      toast({
        title: 'Erro ao carregar relatório do Chatbot',
        description: err?.message || 'Falha de conexão',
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
      ['Canal', 'Data', 'Telefone/Usuário', 'Categoria', 'Tempo (ms)', 'Pergunta', 'Status'],
      ...data.ultimasConversas.map((c) => [
        c.canal,
        new Date(c.created).toLocaleString('pt-BR'),
        c.sender_phone || c.user_id || 'Anônimo',
        c.categoria,
        c.tempo_resposta_ms.toString(),
        `"${c.pergunta.replace(/"/g, '""')}"`,
        c.resolvido ? 'Resolvido IA' : 'Encaminhado Humano',
      ]),
    ]
    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(';')).join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `performance_chatbot_${periodDays}d.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast({ title: 'Relatório CSV exportado!' })
  }

  const handlePrint = () => {
    window.print()
  }

  const filteredConversas = (data?.ultimasConversas || []).filter((item) => {
    if (filterCanal !== 'todos' && item.canal !== filterCanal) return false
    if (!searchTerm) return true
    const term = searchTerm.toLowerCase()
    return (
      item.pergunta.toLowerCase().includes(term) ||
      item.resposta.toLowerCase().includes(term) ||
      (item.sender_phone && item.sender_phone.toLowerCase().includes(term))
    )
  })

  return (
    <div className="space-y-6">
      {/* Header & Ações */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-purple-600 text-white shadow-sm">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black tracking-tight flex items-center gap-2">
                Performance do Chatbot & Assistente IA
                <Badge className="bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300 font-bold border-violet-200">
                  Agente Nativo + WhatsApp
                </Badge>
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Métricas de atendimento automatizado, taxa de resolução, tempo de resposta e saúde
                do canal WhatsApp.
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

      {/* Card de Saúde do Canal WhatsApp */}
      {data && (
        <Card className="border-emerald-200 dark:border-emerald-900 bg-gradient-to-r from-emerald-50/50 via-card to-emerald-50/20 dark:from-emerald-950/20 dark:via-card dark:to-emerald-950/10 shadow-xs">
          <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`p-2.5 rounded-xl text-white ${
                  data.saudeWhatsApp.conectado ? 'bg-emerald-600' : 'bg-amber-500'
                }`}
              >
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <strong className="text-sm font-black text-foreground">
                    {data.saudeWhatsApp.canal}
                  </strong>
                  <Badge
                    className={`text-[10px] font-bold ${
                      data.saudeWhatsApp.conectado
                        ? 'bg-emerald-600 text-white'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {data.saudeWhatsApp.conectado
                      ? '● Conectado & Operante'
                      : 'Pendente de Configuração'}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {data.saudeWhatsApp.mensagemStatus}
                </p>
              </div>
            </div>

            <div className="text-xs font-mono text-muted-foreground max-w-sm truncate text-right">
              <span className="block text-[10px] uppercase font-bold text-muted-foreground">
                Endpoint Custom Webhook
              </span>
              <span className="truncate block">{data.saudeWhatsApp.webhookUrl}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Estado vazio honesto: sem logs reais de conversa */}
      {data && data.kpis.conversas30d === 0 && (
        <EmptyState
          icon={<MessageSquare className="h-6 w-6" aria-hidden="true" />}
          title="Nenhuma conversa registrada ainda"
          description="O Assistente MudarCurso ainda não tem interações registradas na coleção chatbot_logs neste período. Nenhum número é simulado: os KPIs, assuntos e horários de pico aparecem assim que as primeiras conversas reais acontecerem."
        />
      )}

      {/* 4 KPIs Principais */}
      {data && data.kpis.conversas30d > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-violet-100 dark:border-violet-900 bg-gradient-to-br from-violet-50/40 to-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-bold uppercase text-muted-foreground flex items-center justify-between">
                <span>Conversas ({periodDays}d)</span>
                <MessageSquare className="w-4 h-4 text-violet-600" />
              </CardDescription>
              <CardTitle className="text-2xl sm:text-3xl font-black text-foreground">
                {data.kpis.conversas30d}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-[11px] text-muted-foreground pt-0">
              <strong className="text-violet-600 font-bold">{data.kpis.conversasHoje} hoje</strong>{' '}
              • {data.kpis.conversas7d} nos últimos 7 dias
            </CardContent>
          </Card>

          <Card className="border-indigo-100 dark:border-indigo-900 bg-gradient-to-br from-indigo-50/40 to-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-bold uppercase text-muted-foreground flex items-center justify-between">
                <span>Tempo Médio Resposta</span>
                <Clock className="w-4 h-4 text-indigo-600" />
              </CardDescription>
              <CardTitle className="text-2xl sm:text-3xl font-black text-indigo-600 dark:text-indigo-400">
                {(data.kpis.tempoMedioRespostaMs / 1000).toFixed(2)}s
              </CardTitle>
            </CardHeader>
            <CardContent className="text-[11px] text-muted-foreground pt-0">
              IA nativa processada em streaming de alta velocidade
            </CardContent>
          </Card>

          <Card className="border-emerald-100 dark:border-emerald-900 bg-gradient-to-br from-emerald-50/40 to-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-bold uppercase text-muted-foreground flex items-center justify-between">
                <span>Resolução sem Humano</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </CardDescription>
              <CardTitle className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">
                {data.kpis.taxaResolucaoSemHumano}%
              </CardTitle>
            </CardHeader>
            <CardContent className="text-[11px] text-muted-foreground pt-0">
              Dúvidas solucionadas autonomamente pelo agente
            </CardContent>
          </Card>

          <Card className="border-pink-100 dark:border-pink-900 bg-gradient-to-br from-pink-50/40 to-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-bold uppercase text-muted-foreground flex items-center justify-between">
                <span>WhatsApp vs Web</span>
                <Smartphone className="w-4 h-4 text-pink-600" />
              </CardDescription>
              <CardTitle className="text-2xl sm:text-3xl font-black text-foreground">
                {data.kpis.pctWhatsApp}%{' '}
                <span className="text-xs font-normal text-muted-foreground">WA</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-[11px] text-muted-foreground pt-0">
              {data.kpis.pctWhatsApp}% WhatsApp • {data.kpis.pctWeb}% Web Chatbot
            </CardContent>
          </Card>
        </div>
      )}

      {/* Grid: Assuntos mais Perguntados + Horários de Pico */}
      {data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Assuntos */}
          <Card className="border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-black flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-violet-600" />
                Assuntos Mais Perguntados (Categorias do Chatbot)
              </CardTitle>
              <CardDescription className="text-xs">
                Distribuição temática das dúvidas enviadas pelos visitantes e alunos
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-0">
              {data.assuntosMaisPerguntados.length === 0 ? (
                <EmptyState
                  icon={<Sparkles className="h-5 w-5" aria-hidden="true" />}
                  title="Sem dúvidas categorizadas"
                  description="Assim que o assistente responder as primeiras perguntas, a distribuição por tema aparece aqui."
                />
              ) : (
                data.assuntosMaisPerguntados.map((item) => (
                  <div key={item.categoria} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-foreground">{item.label}</span>
                      <span className="font-mono text-violet-600 dark:text-violet-400">
                        {item.count} ({item.percentage}%)
                      </span>
                    </div>
                    <Progress value={item.percentage} className="h-2" />
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Horários de Pico */}
          <Card className="border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-black flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-600" />
                Horários de Pico de Atendimento
              </CardTitle>
              <CardDescription className="text-xs">
                Faixas do dia com maior concentração de interações com o Assistente
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 pt-0">
              <div className="grid grid-cols-4 gap-2">
                {data.horariosPico.map((h) => (
                  <div
                    key={h.hora}
                    className="p-3 rounded-xl border bg-muted/20 text-center space-y-1 hover:border-violet-300 transition-colors"
                  >
                    <span className="text-xs font-mono text-muted-foreground block">{h.hora}</span>
                    <strong className="text-base font-black text-violet-600 dark:text-violet-400 block">
                      {h.conversas}
                    </strong>
                    <span className="text-[9px] text-muted-foreground">conversas</span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground text-center pt-2">
                {data.horariosPico.every((h) => h.conversas === 0)
                  ? 'Nenhuma interação registrada por horário ainda.'
                  : 'Faixas com maior concentração de interações no período analisado.'}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Lista das Últimas Conversas Registradas */}
      {data && (
        <Card className="border-border">
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="text-sm font-black flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-violet-600" />
                  Histórico de Conversas Recentes
                </CardTitle>
                <CardDescription className="text-xs">
                  Atendimentos realizados no Web Chat e no WhatsApp oficial (telefones protegidos no
                  padrão (XX) 9****-**12)
                </CardDescription>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 rounded-lg bg-muted/60 p-1 border">
                  <Button
                    variant={filterCanal === 'todos' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setFilterCanal('todos')}
                    className="text-xs h-7 px-2 font-bold"
                  >
                    Todos
                  </Button>
                  <Button
                    variant={filterCanal === 'web' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setFilterCanal('web')}
                    className="text-xs h-7 px-2 font-bold gap-1"
                  >
                    <Globe className="w-3 h-3" /> Web
                  </Button>
                  <Button
                    variant={filterCanal === 'whatsapp' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setFilterCanal('whatsapp')}
                    className="text-xs h-7 px-2 font-bold gap-1"
                  >
                    <Smartphone className="w-3 h-3" /> WhatsApp
                  </Button>
                </div>

                <div className="relative w-48">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
                  <Input
                    placeholder="Filtrar por pergunta..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="h-8 text-xs pl-8"
                  />
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {filteredConversas.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-8">
                  Nenhuma conversa encontrada com os filtros selecionados.
                </p>
              ) : (
                filteredConversas.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 px-6 hover:bg-muted/20 transition-colors space-y-2"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-bold ${
                            item.canal === 'whatsapp'
                              ? 'text-emerald-700 dark:text-emerald-300 border-emerald-300 bg-emerald-50/50'
                              : 'text-indigo-700 dark:text-indigo-300 border-indigo-300 bg-indigo-50/50'
                          }`}
                        >
                          {item.canal === 'whatsapp' ? '💬 WhatsApp' : '🌐 Web Chat'}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px] font-bold">
                          {item.categoria}
                        </Badge>
                        <span className="text-xs font-mono text-muted-foreground font-bold">
                          {item.sender_phone || item.user_id || 'Visitante Anônimo'}
                        </span>
                        <span className="text-xs text-muted-foreground">•</span>
                        <span className="text-xs text-muted-foreground font-mono">
                          {new Date(item.created).toLocaleString('pt-BR')}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] font-mono text-muted-foreground">
                          {item.tempo_resposta_ms}ms
                        </span>
                        <Badge
                          className={`text-[10px] font-bold ${
                            item.resolvido
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          }`}
                        >
                          {item.resolvido ? 'Resolvido IA' : 'Encaminhado Humano'}
                        </Badge>
                      </div>
                    </div>

                    <div className="space-y-1 text-xs">
                      <p className="font-bold text-foreground">
                        <span className="text-violet-600 font-black">Aluno:</span> {item.pergunta}
                      </p>
                      <p className="text-muted-foreground bg-muted/40 p-2.5 rounded-xl border border-border/50 text-[11px] leading-relaxed">
                        <strong className="text-foreground block mb-0.5 text-[10px] uppercase tracking-wide">
                          Assistente MudarCurso:
                        </strong>
                        {item.resposta}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default AdminChatbotReportTab
