import React, { useState, useEffect, useMemo } from 'react'
import {
  History,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  RefreshCw,
  Search,
  Filter,
  Calendar,
  Phone,
  FileText,
  Clock,
  Sparkles,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'

export interface SuriLogRecord {
  id: string
  direction: 'inbound' | 'outbound'
  event: 'message_received' | 'send_attempt' | 'webhook_test' | 'delivery_status'
  channel_id?: string
  phone?: string
  status: 'ok' | 'erro'
  status_code?: number
  response_time_ms?: number
  payload_summary?: string
  error_message?: string
  conversation_ref?: string
  raw_payload?: Record<string, unknown>
  created: string
  updated: string
}

export function maskPhoneBr(rawPhone?: string): string {
  if (!rawPhone) return '(XX) 9****-**--'
  const digits = String(rawPhone).replace(/\D/g, '')
  if (digits.length < 10) return rawPhone

  // Se tiver prefixo país 55
  const local = digits.startsWith('55') && digits.length >= 12 ? digits.slice(2) : digits
  const ddd = local.slice(0, 2)
  const last2 = local.slice(-2)
  return `(${ddd}) 98***-**${last2}`
}

export function formatEventFriendly(event: string): string {
  switch (event) {
    case 'message_received':
      return 'Mensagem Recebida'
    case 'send_attempt':
      return 'Tentativa de Envio'
    case 'webhook_test':
      return 'Teste de Conexão'
    case 'delivery_status':
      return 'Status de Entrega'
    default:
      return event
  }
}

export function formatErrorFriendly(rawError?: string, statusCode?: number): string {
  if (!rawError && !statusCode) return 'Sem erros registrados'
  const err = (rawError || '').toLowerCase()
  if (err.includes('stringtoescape')) {
    return 'URL de Webhook inválida na Suri ou campo telefone ausente no mapeamento.'
  }
  if (err.includes('24 hour') || err.includes('24h') || err.includes('131047')) {
    return 'Janela de 24 horas encerrada no WhatsApp. O cliente precisa enviar uma mensagem primeiro.'
  }
  if (err.includes('not a valid whatsapp') || err.includes('131026')) {
    return 'Número informado não possui WhatsApp ativo.'
  }
  if (err.includes('404')) {
    return 'Rota da Suri não encontrada (404). O envio exige Webhook Customizado.'
  }
  if (statusCode === 403) {
    return 'Envio bloqueado: gate comms_whatsapp_enabled ou atendimento IA desligado.'
  }
  if (statusCode === 500) {
    return 'Falha de comunicação ou timeout com o servidor da Suri.'
  }
  return rawError || `Código HTTP ${statusCode}`
}

export function SuriAuditLogsTab() {
  const { toast } = useToast()
  const [logs, setLogs] = useState<SuriLogRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [directionFilter, setDirectionFilter] = useState<'all' | 'inbound' | 'outbound'>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'ok' | 'erro'>('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [page, setPage] = useState(1)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const perPage = 15

  const loadLogs = async () => {
    setLoading(true)
    try {
      const records = await pb.collection('suri_logs').getList<SuriLogRecord>(1, 100, {
        sort: '-created',
        requestKey: null,
      })
      setLogs(records.items || [])
    } catch (err) {
      console.warn('Erro ao carregar suri_logs:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadLogs()
  }, [])

  // KPIs de hoje
  const kpis = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10)
    let sentToday = 0
    let receivedToday = 0
    let errorsToday = 0

    logs.forEach((log) => {
      const logDay = log.created ? log.created.slice(0, 10) : ''
      if (logDay === today) {
        if (log.direction === 'outbound') sentToday++
        if (log.direction === 'inbound') receivedToday++
        if (log.status === 'erro') errorsToday++
      }
    })

    return { sentToday, receivedToday, errorsToday, total: logs.length }
  }, [logs])

  // Filtragem
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (directionFilter !== 'all' && log.direction !== directionFilter) return false
      if (statusFilter !== 'all' && log.status !== statusFilter) return false
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase()
        const matchPhone = (log.phone || '').toLowerCase().includes(query)
        const matchSummary = (log.payload_summary || '').toLowerCase().includes(query)
        const matchError = (log.error_message || '').toLowerCase().includes(query)
        const matchEvent = (log.event || '').toLowerCase().includes(query)
        if (!matchPhone && !matchSummary && !matchError && !matchEvent) return false
      }
      return true
    })
  }, [logs, directionFilter, statusFilter, searchTerm])

  const paginatedLogs = useMemo(() => {
    const start = (page - 1) * perPage
    return filteredLogs.slice(start, start + perPage)
  }, [filteredLogs, page, perPage])

  const totalPages = Math.ceil(filteredLogs.length / perPage) || 1

  const handleCopyLogDetails = (log: SuriLogRecord) => {
    const payloadText = JSON.stringify(log.raw_payload || {}, null, 2)
    const report = [
      `=== LOG AUDITORIA SURI AI ===`,
      `ID: ${log.id}`,
      `Data: ${new Date(log.created).toLocaleString('pt-BR')}`,
      `Direção: ${log.direction === 'inbound' ? 'Recebido (Inbound)' : 'Enviado (Outbound)'}`,
      `Evento: ${formatEventFriendly(log.event)}`,
      `Status: ${log.status.toUpperCase()} (HTTP ${log.status_code || '-'})`,
      `Telefone (Mascarado): ${maskPhoneBr(log.phone)}`,
      `Resumo: ${log.payload_summary || '-'}`,
      `Erro Amigável: ${formatErrorFriendly(log.error_message, log.status_code)}`,
      `Payload Seguro:`,
      payloadText,
    ].join('\n')

    void navigator.clipboard.writeText(report)
    setCopiedId(log.id)
    toast({
      title: 'Detalhes copiados!',
      description: 'Relatório anonimizado pronto para colar no suporte ou diagnóstico.',
    })
    setTimeout(() => setCopiedId(null), 2500)
  }

  return (
    <div className="space-y-4 pt-2">
      {/* 3 KPIs Principais */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="p-4 rounded-2xl border bg-card/60 space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-black uppercase tracking-wider">Enviados Hoje</span>
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600">
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-foreground">{kpis.sentToday}</div>
          <p className="text-[10px] text-muted-foreground">Disparos outbound registrados</p>
        </Card>

        <Card className="p-4 rounded-2xl border bg-card/60 space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-black uppercase tracking-wider">Recebidos Hoje</span>
            <div className="p-1.5 rounded-lg bg-violet-500/10 text-violet-600">
              <ArrowDownLeft className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-foreground">{kpis.receivedToday}</div>
          <p className="text-[10px] text-muted-foreground">Mensagens dos alunos via webhook</p>
        </Card>

        <Card className="p-4 rounded-2xl border bg-card/60 space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-black uppercase tracking-wider">Erros Hoje</span>
            <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <div
            className={`text-2xl font-black ${kpis.errorsToday > 0 ? 'text-rose-600' : 'text-foreground'}`}
          >
            {kpis.errorsToday}
          </div>
          <p className="text-[10px] text-muted-foreground">Falhas com diagnóstico amigável</p>
        </Card>
      </div>

      {/* Barra de Filtros e Busca */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-muted/30 p-2.5 rounded-2xl border">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value)
                setPage(1)
              }}
              placeholder="Buscar por telefone, resumo ou evento..."
              className="text-xs h-8 pl-8 rounded-xl"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant={directionFilter === 'all' ? 'default' : 'outline'}
              onClick={() => {
                setDirectionFilter('all')
                setPage(1)
              }}
              className="h-8 text-[11px] px-2.5 rounded-xl font-bold"
            >
              Todos
            </Button>
            <Button
              size="sm"
              variant={directionFilter === 'outbound' ? 'default' : 'outline'}
              onClick={() => {
                setDirectionFilter('outbound')
                setPage(1)
              }}
              className="h-8 text-[11px] px-2.5 rounded-xl font-bold"
            >
              Enviados
            </Button>
            <Button
              size="sm"
              variant={directionFilter === 'inbound' ? 'default' : 'outline'}
              onClick={() => {
                setDirectionFilter('inbound')
                setPage(1)
              }}
              className="h-8 text-[11px] px-2.5 rounded-xl font-bold"
            >
              Recebidos
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant={statusFilter === 'all' ? 'secondary' : 'ghost'}
              onClick={() => {
                setStatusFilter('all')
                setPage(1)
              }}
              className="h-8 text-[11px] px-2 rounded-xl"
            >
              Status: Todos
            </Button>
            <Button
              size="sm"
              variant={statusFilter === 'ok' ? 'secondary' : 'ghost'}
              onClick={() => {
                setStatusFilter('ok')
                setPage(1)
              }}
              className="h-8 text-[11px] px-2 rounded-xl text-emerald-600 font-bold"
            >
              Sucesso
            </Button>
            <Button
              size="sm"
              variant={statusFilter === 'erro' ? 'secondary' : 'ghost'}
              onClick={() => {
                setStatusFilter('erro')
                setPage(1)
              }}
              className="h-8 text-[11px] px-2 rounded-xl text-rose-600 font-bold"
            >
              Erros
            </Button>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={loadLogs}
            disabled={loading}
            className="h-8 text-xs rounded-xl gap-1 shrink-0"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>
      </div>

      {/* Tabela de Logs */}
      {paginatedLogs.length === 0 ? (
        <div className="p-8 text-center space-y-2 border border-dashed rounded-2xl bg-muted/20">
          <History className="h-6 w-6 text-muted-foreground mx-auto" />
          <p className="text-xs font-bold text-foreground">Nenhum log encontrado</p>
          <p className="text-[11px] text-muted-foreground max-w-md mx-auto">
            Assim que mensagens forem enviadas, recebidas ou testadas pelo servidor via Suri, o
            histórico de auditoria detalhado aparecerá aqui.
          </p>
        </div>
      ) : (
        <div className="border rounded-2xl overflow-hidden divide-y bg-card">
          {paginatedLogs.map((log) => {
            const isOut = log.direction === 'outbound'
            const isOk = log.status === 'ok'
            const friendlyErr = formatErrorFriendly(log.error_message, log.status_code)

            return (
              <div
                key={log.id}
                className="p-3.5 hover:bg-muted/40 transition-colors space-y-2 text-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge
                      variant="outline"
                      className={`text-[10px] font-bold px-2 py-0.5 gap-1 ${
                        isOut
                          ? 'border-blue-300 text-blue-700 bg-blue-50 dark:bg-blue-950/40 dark:text-blue-300'
                          : 'border-violet-300 text-violet-700 bg-violet-50 dark:bg-violet-950/40 dark:text-violet-300'
                      }`}
                    >
                      {isOut ? (
                        <>
                          <ArrowUpRight className="h-3 w-3" /> Enviado (Outbound)
                        </>
                      ) : (
                        <>
                          <ArrowDownLeft className="h-3 w-3" /> Recebido (Inbound)
                        </>
                      )}
                    </Badge>

                    <Badge
                      variant="outline"
                      className={`text-[10px] font-bold px-2 py-0.5 gap-1 ${
                        isOk
                          ? 'border-emerald-300 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'border-rose-300 text-rose-700 bg-rose-50 dark:bg-rose-950/40 dark:text-rose-300'
                      }`}
                    >
                      {isOk ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" /> OK ({log.status_code || 200})
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="h-3 w-3" /> Erro ({log.status_code || 'Falha'})
                        </>
                      )}
                    </Badge>

                    <span className="font-extrabold text-foreground text-xs">
                      {formatEventFriendly(log.event)}
                    </span>

                    {log.phone && (
                      <span className="font-mono text-[11px] text-muted-foreground flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {maskPhoneBr(log.phone)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(log.created).toLocaleString('pt-BR')}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleCopyLogDetails(log)}
                      className="h-7 px-2 text-[10px] font-bold text-violet-600 gap-1"
                    >
                      {copiedId === log.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" /> Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" /> Copiar detalhes
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {/* Conteúdo do Log */}
                {log.payload_summary && (
                  <div className="p-2 rounded-xl bg-muted/40 text-foreground font-mono text-[11px] line-clamp-2">
                    {log.payload_summary}
                  </div>
                )}

                {/* Badge e Explicação de Erro em Linguagem Simples */}
                {!isOk && (
                  <div className="p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-900 dark:text-rose-200 space-y-1">
                    <div className="font-bold text-[11px] flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
                      Explicação do Erro:
                    </div>
                    <p className="text-[11px] leading-relaxed">{friendlyErr}</p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Paginação */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
          <span>
            Mostrando {filteredLogs.length} logs (página {page} de {totalPages})
          </span>
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="h-7 w-7 p-0 rounded-lg"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="h-7 w-7 p-0 rounded-lg"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export default SuriAuditLogsTab
