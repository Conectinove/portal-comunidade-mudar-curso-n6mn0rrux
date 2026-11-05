// src/components/typing/TypingProgressReportModal.tsx
// Modal e Seção de Relatório de Progresso do Aluno no /typing-lab
// Métricas de WPM/PPM e Precisão com gráficos Recharts, melhor/pior sessão, médias semanais, comparativo de 7d vs 30d, e exportação em CSV e PDF (jsPDF)

import React, { useState, useMemo, useEffect } from 'react'
import {
  TrendingUp,
  Award,
  AlertCircle,
  Calendar,
  FileSpreadsheet,
  Download,
  Filter,
  RefreshCw,
  Trophy,
  Zap,
  Target,
  ArrowUpRight,
  ArrowDownRight,
  Users,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { jsPDF } from 'jspdf'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts'
import { fetchTypingSessions, type ProgressReportTypingSession } from '@/services/labTypingSessions'
import {
  computeExtendedReportStats,
  ExtendedReportSections,
  type ExtendedReportStats,
} from './TypingExtendedReportSection'

export interface TypingProgressReportModalProps {
  open: boolean
  onClose?: () => void
  onOpenChange?: (open: boolean) => void
  userId?: string
  userName?: string
  isAdminMaster?: boolean
  currentWpm?: number
  currentAccuracy?: number
  report?: any
  loading?: boolean
}

interface PeriodComparison {
  wpm7d: number
  wpm30d: number
  wpmChangePct: number
  acc7d: number
  acc30d: number
  accChangePct: number
  sessions7d: number
  sessions30d: number
}

export function TypingProgressReportModal({
  open,
  onClose,
  onOpenChange,
  userId,
  userName = 'Aluno',
  isAdminMaster = false,
  currentWpm,
  currentAccuracy,
  report: _externalReport,
  loading: _externalLoading,
}: TypingProgressReportModalProps) {
  const handleClose = () => {
    if (onClose) onClose()
    if (onOpenChange) onOpenChange(false)
  }
  const [sessions, setSessions] = useState<ProgressReportTypingSession[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [metricView, setMetricView] = useState<'wpm' | 'accuracy' | 'both'>('both')
  const [filterPeriod, setFilterPeriod] = useState<'all' | '30d' | '7d'>('all')

  // Carrega sessões
  const loadSessions = async () => {
    setLoading(true)
    try {
      // Se for admin, pode visualizar tudo ou passar o userId específico
      const data = await fetchTypingSessions(userId, 100)
      setSessions(data)
    } catch (err) {
      console.error('[TypingProgressReportModal] Erro ao carregar histórico:', err)
      toast.error('Erro ao buscar dados das sessões de digitação.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) {
      loadSessions()
    }
  }, [open, userId])

  // Sessões filtradas por período para exibição
  const filteredSessions = useMemo(() => {
    if (filterPeriod === 'all') return sessions
    const now = Date.now()
    const days = filterPeriod === '7d' ? 7 : 30
    const cutoff = now - days * 24 * 60 * 60 * 1000
    return sessions.filter((s) => new Date(s.created).getTime() >= cutoff)
  }, [sessions, filterPeriod])

  // Melhor e Pior Sessão
  const highlights = useMemo(() => {
    if (filteredSessions.length === 0) {
      return { best: null, worst: null, avgWpm: 0, avgAcc: 0, totalHours: 0 }
    }

    let best = filteredSessions[0]
    let worst = filteredSessions[0]
    let sumWpm = 0
    let sumAcc = 0
    let totalSecs = 0

    filteredSessions.forEach((s) => {
      if (s.wpm > best.wpm) best = s
      if (s.wpm < worst.wpm) worst = s
      sumWpm += s.wpm
      sumAcc += s.accuracy
      totalSecs += s.duration_seconds || 60
    })

    return {
      best,
      worst,
      avgWpm: Math.round(sumWpm / filteredSessions.length),
      avgAcc: Math.round(sumAcc / filteredSessions.length),
      totalHours: Number((totalSecs / 3600).toFixed(1)),
    }
  }, [filteredSessions])

  // Comparativo de Período: Últimos 7 dias vs 30 dias
  const comparison = useMemo<PeriodComparison>(() => {
    const now = Date.now()
    const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000
    const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000

    const s7 = sessions.filter((s) => new Date(s.created).getTime() >= sevenDaysAgo)
    const s30 = sessions.filter((s) => new Date(s.created).getTime() >= thirtyDaysAgo)

    const avgWpm7 =
      s7.length > 0 ? Math.round(s7.reduce((acc, s) => acc + s.wpm, 0) / s7.length) : 0
    const avgWpm30 =
      s30.length > 0 ? Math.round(s30.reduce((acc, s) => acc + s.wpm, 0) / s30.length) : 0
    const wpmChange = avgWpm30 > 0 ? Math.round(((avgWpm7 - avgWpm30) / avgWpm30) * 100) : 0

    const avgAcc7 =
      s7.length > 0 ? Math.round(s7.reduce((acc, s) => acc + s.accuracy, 0) / s7.length) : 0
    const avgAcc30 =
      s30.length > 0 ? Math.round(s30.reduce((acc, s) => acc + s.accuracy, 0) / s30.length) : 0
    const accChange = avgAcc30 > 0 ? Math.round(((avgAcc7 - avgAcc30) / avgAcc30) * 100) : 0

    return {
      wpm7d: avgWpm7,
      wpm30d: avgWpm30,
      wpmChangePct: wpmChange,
      acc7d: avgAcc7,
      acc30d: avgAcc30,
      accChangePct: accChange,
      sessions7d: s7.length,
      sessions30d: s30.length,
    }
  }, [sessions])

  // Estatísticas analíticas aprofundadas (Teclas problemáticas, cadência dia/hora, consistência, tipos de exercício, streak)
  const extendedStats = useMemo<ExtendedReportStats>(() => {
    return computeExtendedReportStats(filteredSessions)
  }, [filteredSessions])

  // Dados para o Gráfico Cronológico (ordenado da mais antiga para a mais recente)
  const chartData = useMemo(() => {
    const sorted = [...filteredSessions].sort(
      (a, b) => new Date(a.created).getTime() - new Date(b.created).getTime(),
    )

    return sorted.map((s, index) => {
      const date = new Date(s.created)
      const label = `${date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} #${index + 1}`
      return {
        id: s.id,
        label,
        wpm: s.wpm,
        ppm: s.wpm * 5, // Palavras por minuto para Caracteres por minuto padrão (5 chars/palavra)
        accuracy: s.accuracy,
        errors: s.errors_count,
        title: s.lesson_title || `Sessão ${index + 1}`,
      }
    })
  }, [filteredSessions])

  // Exportação CSV
  const handleExportCSV = () => {
    if (filteredSessions.length === 0) {
      toast.error('Nenhum dado para exportar no período selecionado.')
      return
    }

    const headers = [
      'ID',
      'Data/Hora',
      'Dia da Semana',
      'Título da Lição',
      'Tipo de Exercício',
      'WPM',
      'PPM (estimado)',
      'Precisão (%)',
      'Erros',
      'Duração (s)',
    ]
    const dayNames = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
    const rows = filteredSessions.map((s) => {
      const d = new Date(s.created)
      const title = (s.lesson_title || 'Prática').toLowerCase()
      let typeLabel = 'Normal'
      if (title.includes('código') || title.includes('code') || title.includes('program'))
        typeLabel = 'Código'
      else if (title.includes('ditado') || title.includes('áudio')) typeLabel = 'Ditado'
      else if (title.includes('transcri')) typeLabel = 'Transcrição'
      else if (title.includes('pontua') || title.includes('símbolo')) typeLabel = 'Pontuação'

      return [
        s.id,
        d.toLocaleString('pt-BR'),
        dayNames[d.getDay()],
        `"${(s.lesson_title || 'Prática').replace(/"/g, '""')}"`,
        typeLabel,
        s.wpm,
        s.wpm * 5,
        s.accuracy,
        s.errors_count,
        s.duration_seconds || 0,
      ]
    })

    // Adiciona bloco analítico de resumo no topo do CSV
    const summaryLines = [
      `RELATÓRIO OFICIAL DE PROGRESSO - TYPING LAB`,
      `Aluno:;${userName};Período:;${filterPeriod === 'all' ? 'Todo o Histórico' : filterPeriod};Data de Emissão:;${new Date().toLocaleDateString('pt-BR')}`,
      `Ofensiva Atual:;${extendedStats.streakDays} dias consecutivos;Índice de Estabilidade:;${extendedStats.consistency.consistencyScore}/100 (Desvio: ±${extendedStats.consistency.stdDev} WPM);Recorde WPM:;${extendedStats.records.maxWpm} WPM`,
      `Top Teclas Mais Erradas:;${extendedStats.topKeys.map((k) => `${k.key} (${k.count} erros)`).join(' | ') || 'Nenhuma'}`,
      ``,
    ]

    const csvContent = [
      summaryLines.join('\n'),
      headers.join(';'),
      ...rows.map((r) => r.join(';')),
    ].join('\n')
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute(
      'download',
      `relatorio_digitacao_${userName.toLowerCase().replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`,
    )
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    toast.success('Relatório CSV exportado com sucesso!')
  }

  // Exportação PDF via jsPDF
  const handleExportPDF = () => {
    if (filteredSessions.length === 0) {
      toast.error('Nenhum dado para exportar no período selecionado.')
      return
    }

    try {
      const doc = new jsPDF({ unit: 'mm', format: 'a4' })
      const pageWidth = doc.internal.pageSize.getWidth()
      const margin = 16
      let y = margin

      // Cabeçalho institucional
      doc.setFillColor(109, 40, 217) // Roxo violeta
      doc.rect(0, 0, pageWidth, 28, 'F')

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(16)
      doc.setTextColor(255, 255, 255)
      doc.text('Relatório Oficial de Progresso · Typing Lab', margin, 12)

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9)
      doc.setTextColor(230, 220, 255)
      doc.text(
        `Aluno: ${userName} · Emissão: ${new Date().toLocaleString('pt-BR')} · Comunidade Mudar Curso`,
        margin,
        20,
      )

      y = 38

      // Resumo executivo / Cards em caixa
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(12)
      doc.setTextColor(30, 27, 75)
      doc.text('1. Resumo Consolidado de Desempenho', margin, y)
      y += 6

      doc.setFillColor(248, 247, 254)
      doc.roundedRect(margin, y, pageWidth - margin * 2, 28, 3, 3, 'F')

      doc.setFontSize(9)
      doc.setTextColor(80, 70, 100)
      doc.text(`Total de Sessões: ${filteredSessions.length}`, margin + 5, y + 8)
      doc.text(
        `Velocidade Média: ${highlights.avgWpm} WPM (~${highlights.avgWpm * 5} PPM)`,
        margin + 5,
        y + 15,
      )
      doc.text(`Precisão Média: ${highlights.avgAcc}%`, margin + 5, y + 22)

      doc.text(`Tempo Praticado: ~${highlights.totalHours} horas`, margin + 70, y + 8)
      doc.text(
        `Melhor Sessão: ${highlights.best?.wpm || 0} WPM (${highlights.best?.accuracy || 0}%)`,
        margin + 70,
        y + 15,
      )
      doc.text(
        `Sessão mais desafiadora: ${highlights.worst?.wpm || 0} WPM (${highlights.worst?.accuracy || 0}%)`,
        margin + 70,
        y + 22,
      )

      doc.text(
        `Últimos 7d: ${comparison.wpm7d} WPM (${comparison.wpmChangePct >= 0 ? '+' : ''}${comparison.wpmChangePct}%)`,
        margin + 130,
        y + 8,
      )
      doc.text(`Últimos 30d: ${comparison.wpm30d} WPM`, margin + 130, y + 15)
      doc.text(
        `Precisão 7d: ${comparison.acc7d}% (${comparison.accChangePct >= 0 ? '+' : ''}${comparison.accChangePct}%)`,
        margin + 130,
        y + 22,
      )

      y += 34

      // Seção 2: Métricas Analíticas Avançadas (Ofensiva, Estabilidade, Teclas Problemáticas)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(11)
      doc.setTextColor(30, 27, 75)
      doc.text('2. Métricas Avançadas & Diagnóstico de Teclado', margin, y)
      y += 5

      doc.setFillColor(245, 243, 255)
      doc.roundedRect(margin, y, pageWidth - margin * 2, 22, 2.5, 2.5, 'F')

      doc.setFontSize(8.5)
      doc.setTextColor(70, 60, 95)
      doc.text(`Ofensiva Atual: ${extendedStats.streakDays} dias consecutivos`, margin + 5, y + 6)
      doc.text(
        `Recorde Máximo: ${extendedStats.records.maxWpm} WPM (~${extendedStats.records.maxWpm * 5} PPM)`,
        margin + 5,
        y + 12,
      )
      doc.text(`Precisão Máxima: ${extendedStats.records.maxAccuracy}%`, margin + 5, y + 18)

      doc.text(
        `Índice de Estabilidade: ${extendedStats.consistency.consistencyScore}/100`,
        margin + 70,
        y + 6,
      )
      doc.text(
        `Desvio Padrão: ±${extendedStats.consistency.stdDev} WPM (${extendedStats.consistency.stabilityLabel})`,
        margin + 70,
        y + 12,
      )
      const topKeysStr =
        extendedStats.topKeys
          .slice(0, 5)
          .map((k) => `${k.key} (${k.count})`)
          .join(', ') || 'Nenhuma'
      doc.text(`Top Teclas Críticas: ${topKeysStr}`, margin + 70, y + 18)

      y += 28

      // Tabela de Sessões Recentes
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(11)
      doc.setTextColor(30, 27, 75)
      doc.text('3. Histórico Detalhado das Sessões de Prática', margin, y)
      y += 6

      // Cabeçalho da Tabela
      doc.setFillColor(235, 230, 250)
      doc.rect(margin, y, pageWidth - margin * 2, 7, 'F')
      doc.setFontSize(8)
      doc.setTextColor(50, 40, 80)
      doc.text('Data / Hora', margin + 3, y + 5)
      doc.text('Lição / Treino', margin + 35, y + 5)
      doc.text('WPM', margin + 110, y + 5)
      doc.text('PPM', margin + 125, y + 5)
      doc.text('Precisão', margin + 140, y + 5)
      doc.text('Erros', margin + 158, y + 5)
      doc.text('Duração', margin + 172, y + 5)
      y += 8

      // Linhas da Tabela
      doc.setFont('helvetica', 'normal')
      const maxRows = Math.min(filteredSessions.length, 25)
      for (let i = 0; i < maxRows; i++) {
        const s = filteredSessions[i]
        if (y > 270) {
          doc.addPage()
          y = margin
        }

        if (i % 2 === 1) {
          doc.setFillColor(250, 249, 255)
          doc.rect(margin, y - 4, pageWidth - margin * 2, 6, 'F')
        }

        doc.setFontSize(7.5)
        doc.setTextColor(60, 60, 60)
        doc.text(
          new Date(s.created).toLocaleDateString('pt-BR') +
            ' ' +
            new Date(s.created).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
          margin + 3,
          y,
        )
        doc.text((s.lesson_title || 'Prática Livre').slice(0, 38), margin + 35, y)
        doc.text(String(s.wpm), margin + 110, y)
        doc.text(String(s.wpm * 5), margin + 125, y)
        doc.text(`${s.accuracy}%`, margin + 140, y)
        doc.text(String(s.errors_count), margin + 158, y)
        doc.text(`${s.duration_seconds || 60}s`, margin + 172, y)
        y += 6
      }

      // Rodapé
      const pageHeight = doc.internal.pageSize.getHeight()
      doc.setFontSize(8)
      doc.setTextColor(150, 150, 150)
      doc.text(
        'Comunidade Mudar Curso · Typing Lab & Digitação Eficiente · Documento emitido eletronicamente',
        margin,
        pageHeight - 8,
      )

      doc.save(
        `relatorio_typing_lab_${userName.toLowerCase().replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`,
      )
      toast.success('Relatório PDF baixado com sucesso!')
    } catch (err) {
      console.error('[handleExportPDF] Erro ao gerar PDF:', err)
      toast.error('Erro ao gerar arquivo PDF.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && handleClose()}>
      <DialogContent className="max-w-5xl max-h-[92vh] overflow-y-auto p-0 bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-2xl">
        {/* Top Header */}
        <div className="bg-gradient-to-r from-violet-700 via-indigo-700 to-purple-800 p-6 text-white rounded-t-2xl relative">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-white/10 backdrop-blur-xs rounded-xl border border-white/20">
                <TrendingUp className="w-6 h-6 text-violet-200" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <DialogTitle className="text-xl font-black text-white tracking-tight">
                    Relatório de Progresso e Evolução do Aluno
                  </DialogTitle>
                  {isAdminMaster && (
                    <Badge className="bg-amber-400 text-neutral-950 font-black text-[10px]">
                      Visão Pedagógica
                    </Badge>
                  )}
                </div>
                <DialogDescription className="text-violet-100 text-xs mt-0.5">
                  Acompanhamento cronológico de PPM/WPM, precisão, desvios e análise comparativa de
                  períodos.
                </DialogDescription>
              </div>
            </div>

            {/* Ações de Exportação */}
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExportCSV}
                className="rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white border-white/30 gap-1.5"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Exportar CSV</span>
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleExportPDF}
                className="rounded-xl text-xs font-bold bg-white text-violet-900 hover:bg-violet-50 gap-1.5 shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar Relatório PDF</span>
              </Button>
            </div>
          </div>

          {/* Filtros de Período */}
          <div className="flex items-center gap-2 mt-6 flex-wrap">
            <span className="text-xs font-bold text-violet-200 flex items-center gap-1.5 mr-1">
              <Filter className="w-3.5 h-3.5" /> Período:
            </span>
            {(['all', '30d', '7d'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setFilterPeriod(p)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  filterPeriod === p
                    ? 'bg-white text-violet-900 shadow-xs'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                {p === 'all'
                  ? 'Todo o Histórico'
                  : p === '30d'
                    ? 'Últimos 30 Dias'
                    : 'Últimos 7 Dias'}
              </button>
            ))}

            <div className="ml-auto flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={loadSessions}
                disabled={loading}
                className="h-8 px-2 text-violet-100 hover:text-white hover:bg-white/10 text-xs rounded-xl gap-1"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Atualizar</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Conteúdo do Relatório */}
        <div className="p-6 space-y-6">
          {/* CARDS DE DESTAQUE: Melhor Sessão, Pior Sessão, Média Geral e Tempo */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            {/* Card 1: Melhor Sessão */}
            <div className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-emerald-600" /> Melhor Sessão
                </span>
                <Badge className="bg-emerald-600 text-white text-[10px]">Pico</Badge>
              </div>
              <div className="flex items-baseline gap-1.5 pt-1">
                <span className="text-2xl font-black text-emerald-950 dark:text-emerald-100">
                  {highlights.best?.wpm || 0}
                </span>
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  WPM (~{(highlights.best?.wpm || 0) * 5} PPM)
                </span>
              </div>
              <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                Precisão: {highlights.best?.accuracy || 0}% · {highlights.best?.errors_count || 0}{' '}
                erros
              </p>
            </div>

            {/* Card 2: Sessão Mais Desafiadora */}
            <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600" /> Pior Sessão
                </span>
                <Badge variant="outline" className="text-amber-700 border-amber-300 text-[10px]">
                  Piso
                </Badge>
              </div>
              <div className="flex items-baseline gap-1.5 pt-1">
                <span className="text-2xl font-black text-amber-950 dark:text-amber-100">
                  {highlights.worst?.wpm || 0}
                </span>
                <span className="text-xs font-bold text-amber-700 dark:text-amber-400">
                  WPM (~{(highlights.worst?.wpm || 0) * 5} PPM)
                </span>
              </div>
              <p className="text-[11px] text-amber-700 dark:text-amber-400">
                Precisão: {highlights.worst?.accuracy || 0}% · {highlights.worst?.errors_count || 0}{' '}
                erros
              </p>
            </div>

            {/* Card 3: Média do Período */}
            <div className="p-4 rounded-2xl border border-violet-200 dark:border-violet-900/60 bg-violet-50/50 dark:bg-violet-950/20 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-violet-800 dark:text-violet-300 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-violet-600" /> Média Geral
                </span>
                <Badge variant="outline" className="text-violet-700 border-violet-300 text-[10px]">
                  {filteredSessions.length} sessões
                </Badge>
              </div>
              <div className="flex items-baseline gap-1.5 pt-1">
                <span className="text-2xl font-black text-violet-950 dark:text-violet-100">
                  {highlights.avgWpm}
                </span>
                <span className="text-xs font-bold text-violet-700 dark:text-violet-400">
                  WPM (~{highlights.avgWpm * 5} PPM)
                </span>
              </div>
              <p className="text-[11px] text-violet-700 dark:text-violet-400">
                Precisão média: {highlights.avgAcc}%
              </p>
            </div>

            {/* Card 4: Tempo Total Praticado */}
            <div className="p-4 rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/20 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-blue-600" /> Prática Acumulada
                </span>
                <Badge variant="outline" className="text-blue-700 border-blue-300 text-[10px]">
                  Dedicação
                </Badge>
              </div>
              <div className="flex items-baseline gap-1.5 pt-1">
                <span className="text-2xl font-black text-blue-950 dark:text-blue-100">
                  {highlights.totalHours}
                </span>
                <span className="text-xs font-bold text-blue-700 dark:text-blue-400">horas</span>
              </div>
              <p className="text-[11px] text-blue-700 dark:text-blue-400">
                Constância gera fluência automática
              </p>
            </div>
          </div>

          {/* BLOCOS NOVOS APROFUNDADOS: OFENSIVA, RECORDES, TOP TECLAS ERRADAS, CONSISTÊNCIA, CADÊNCIA & MODALIDADES */}
          <ExtendedReportSections stats={extendedStats} />

          {/* COMPARATIVO DE PERÍODO: 7 DIAS VS 30 DIAS */}
          <div className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-800/40 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-violet-600" />
                <h3 className="text-xs font-bold text-neutral-900 dark:text-white">
                  Comparativo de Ritmo: Últimos 7 dias vs Últimos 30 dias
                </h3>
              </div>
              <span className="text-[11px] text-neutral-500">
                Evolução recente indica se o aluno acelerou ou estabilizou
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              {/* Velocidade WPM */}
              <div className="p-3 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800">
                <span className="text-[11px] font-bold text-neutral-500 block mb-1">
                  Velocidade de Digitação
                </span>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-lg font-black text-neutral-900 dark:text-white">
                      {comparison.wpm7d} WPM
                    </span>
                    <span className="text-[11px] text-neutral-400 ml-1.5">
                      (vs {comparison.wpm30d} nos 30d)
                    </span>
                  </div>
                  <div
                    className={`flex items-center text-xs font-bold px-2 py-0.5 rounded-lg ${
                      comparison.wpmChangePct >= 0
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                    }`}
                  >
                    {comparison.wpmChangePct >= 0 ? (
                      <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
                    ) : (
                      <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />
                    )}
                    <span>{Math.abs(comparison.wpmChangePct)}%</span>
                  </div>
                </div>
              </div>

              {/* Precisão */}
              <div className="p-3 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800">
                <span className="text-[11px] font-bold text-neutral-500 block mb-1">
                  Precisão dos Caracteres
                </span>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-lg font-black text-neutral-900 dark:text-white">
                      {comparison.acc7d}%
                    </span>
                    <span className="text-[11px] text-neutral-400 ml-1.5">
                      (vs {comparison.acc30d}% nos 30d)
                    </span>
                  </div>
                  <div
                    className={`flex items-center text-xs font-bold px-2 py-0.5 rounded-lg ${
                      comparison.accChangePct >= 0
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                    }`}
                  >
                    {comparison.accChangePct >= 0 ? (
                      <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
                    ) : (
                      <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />
                    )}
                    <span>{Math.abs(comparison.accChangePct)}%</span>
                  </div>
                </div>
              </div>

              {/* Volume de Treino */}
              <div className="p-3 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800">
                <span className="text-[11px] font-bold text-neutral-500 block mb-1">
                  Volume de Sessões Realizadas
                </span>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-lg font-black text-neutral-900 dark:text-white">
                      {comparison.sessions7d} sessões
                    </span>
                    <span className="text-[11px] text-neutral-400 ml-1.5">
                      (de {comparison.sessions30d} no mês)
                    </span>
                  </div>
                  <Badge
                    variant="outline"
                    className="text-neutral-600 dark:text-neutral-400 text-[10px]"
                  >
                    Cadência
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          {/* GRÁFICO RECHARTS DE EVOLUÇÃO TEMPORAL */}
          <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-violet-600" />
                <h3 className="text-xs font-bold text-neutral-900 dark:text-white">
                  Curva de Evolução Temporal (WPM/PPM & Precisão)
                </h3>
              </div>

              <div className="flex items-center gap-1.5 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl">
                {(['both', 'wpm', 'accuracy'] as const).map((view) => (
                  <button
                    key={view}
                    type="button"
                    onClick={() => setMetricView(view)}
                    className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition ${
                      metricView === view
                        ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-2xs'
                        : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
                    }`}
                  >
                    {view === 'both'
                      ? 'WPM + Precisão'
                      : view === 'wpm'
                        ? 'Apenas WPM/PPM'
                        : 'Apenas Precisão'}
                  </button>
                ))}
              </div>
            </div>

            {chartData.length > 0 ? (
              <div className="h-64 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorWpm" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="colorAcc" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} domain={[0, 'dataMax + 10']} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload
                          return (
                            <div className="bg-white dark:bg-neutral-800 p-3 rounded-xl border border-neutral-200 dark:border-neutral-700 shadow-lg text-xs space-y-1">
                              <p className="font-bold text-neutral-900 dark:text-white">
                                {data.title}
                              </p>
                              <p className="text-violet-600 dark:text-violet-400 font-bold">
                                {data.wpm} WPM (~{data.ppm} PPM)
                              </p>
                              <p className="text-emerald-600 dark:text-emerald-400 font-bold">
                                Precisão: {data.accuracy}% ({data.errors} erros)
                              </p>
                              <p className="text-[10px] text-neutral-400">{data.label}</p>
                            </div>
                          )
                        }
                        return null
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} />
                    {(metricView === 'both' || metricView === 'wpm') && (
                      <Area
                        type="monotone"
                        dataKey="wpm"
                        name="Velocidade (WPM)"
                        stroke="#8b5cf6"
                        strokeWidth={2.5}
                        fillOpacity={1}
                        fill="url(#colorWpm)"
                      />
                    )}
                    {(metricView === 'both' || metricView === 'accuracy') && (
                      <Area
                        type="monotone"
                        dataKey="accuracy"
                        name="Precisão (%)"
                        stroke="#10b981"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorAcc)"
                      />
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-44 flex flex-col items-center justify-center text-neutral-400 text-xs">
                <p>Nenhuma sessão registrada no período selecionado.</p>
                <p className="text-[11px] mt-1 text-neutral-500">
                  Pratique no Typing Lab para ver sua curva de evolução em tempo real!
                </p>
              </div>
            )}
          </div>

          {/* TABELA DE SESSÕES */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
                Últimas Sessões Registradas ({filteredSessions.length})
              </h4>
            </div>

            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 dark:bg-neutral-800/80 text-neutral-600 dark:text-neutral-400 font-bold border-b border-neutral-200 dark:border-neutral-800">
                  <tr>
                    <th className="p-3">Data</th>
                    <th className="p-3">Lição / Conteúdo</th>
                    <th className="p-3 text-right">WPM</th>
                    <th className="p-3 text-right">PPM</th>
                    <th className="p-3 text-right">Precisão</th>
                    <th className="p-3 text-right">Erros</th>
                    <th className="p-3 text-right">Duração</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {filteredSessions.slice(0, 15).map((s) => (
                    <tr
                      key={s.id}
                      className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition"
                    >
                      <td className="p-3 text-neutral-500 font-mono text-[11px]">
                        {new Date(s.created).toLocaleDateString('pt-BR')}{' '}
                        {new Date(s.created).toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="p-3 font-medium text-neutral-800 dark:text-neutral-200">
                        {s.lesson_title || 'Prática Livre'}
                      </td>
                      <td className="p-3 text-right font-black text-violet-600 dark:text-violet-400">
                        {s.wpm}
                      </td>
                      <td className="p-3 text-right text-neutral-500 font-mono">{s.wpm * 5}</td>
                      <td className="p-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                        {s.accuracy}%
                      </td>
                      <td className="p-3 text-right text-rose-500 font-medium">{s.errors_count}</td>
                      <td className="p-3 text-right text-neutral-400 text-[11px]">
                        {s.duration_seconds || 60}s
                      </td>
                    </tr>
                  ))}
                  {filteredSessions.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-neutral-400 text-xs">
                        Nenhum registro encontrado para este aluno ou período.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
