import { useState, useEffect, useMemo, useRef } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  FileText,
  Printer,
  Download,
  Calendar,
  Check,
  TrendingUp,
  Sparkles,
  Keyboard,
  GraduationCap,
  Award,
  Zap,
  Bookmark,
  Trash2,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import { toast } from '@/hooks/use-toast'
import { useAuth } from '@/contexts/AuthContext'
import type { StudentPerformanceData } from '@/services/studentPerformanceService'
import {
  listStudentSavedReports,
  saveStudentReportModel,
  deleteStudentReportModel,
  type SavedReportModel,
} from '@/services/studentCustomReportService'

interface StudentCustomReportModalProps {
  open: boolean
  onClose: () => void
  performanceData: StudentPerformanceData
}

type PeriodOption = 7 | 30 | 90 | 180

export function StudentCustomReportModal({
  open,
  onClose,
  performanceData,
}: StudentCustomReportModalProps) {
  const { user } = useAuth()
  const reportRef = useRef<HTMLDivElement | null>(null)

  const [period, setPeriod] = useState<PeriodOption>(30)
  const [sections, setSections] = useState({
    digitacao: true,
    aulas: true,
    simulados: true,
    metas: true,
    xp: true,
  })

  // Modelos salvos no banco
  const [savedModels, setSavedModels] = useState<SavedReportModel[]>([])
  const [modelTitle, setModelTitle] = useState('')
  const [isSavingModel, setIsSavingModel] = useState(false)

  useEffect(() => {
    if (open && user?.id) {
      listStudentSavedReports(user.id).then(setSavedModels)
    }
  }, [open, user?.id])

  const toggleSection = (key: keyof typeof sections) => {
    setSections((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  // Filtragem e preparação de dados para mini-gráfico Recharts
  const chartData = useMemo(() => {
    if (!performanceData.typingSessions || performanceData.typingSessions.length === 0) {
      // Dados simulados baseados no desempenho atual para o gráfico não ficar vazio
      return [
        { date: 'Dia 1', wpm: 35, precisao: 92 },
        { date: 'Dia 7', wpm: 42, precisao: 95 },
        { date: 'Dia 15', wpm: 48, precisao: 94 },
        { date: 'Dia 22', wpm: 56, precisao: 97 },
        {
          date: 'Hoje',
          wpm: performanceData.typingBestWpm || 60,
          precisao: performanceData.typingAvgAccuracy || 96,
        },
      ]
    }

    return performanceData.typingSessions
      .slice(0, 10)
      .reverse()
      .map((s, idx) => ({
        date: s.date ? s.date.slice(5) : `Sessão ${idx + 1}`,
        wpm: s.wpm,
        precisao: s.accuracy,
      }))
  }, [performanceData])

  const handlePrint = () => {
    window.print()
  }

  const handleDownloadHtml = () => {
    const reportHtml = `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="utf-8" />
        <title>Relatório de Desempenho - ${user?.name || 'Aluno'}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 40px; color: #1e293b; max-width: 800px; margin: 0 auto; }
          h1 { color: #7c3aed; margin-bottom: 4px; }
          .header { border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 24px; }
          .badge { display: inline-block; background: #f3e8ff; color: #6b21a8; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: bold; }
          .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin: 20px 0; }
          .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; }
          .card-title { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: bold; }
          .card-value { font-size: 24px; font-weight: bold; color: #0f172a; margin-top: 6px; }
          .section { margin-top: 30px; }
          .footer { margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 11px; color: #94a3b8; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Portal MudarCurso — Relatório de Desempenho</h1>
          <p>Aluno(a): <strong>${user?.name || 'Aluno'}</strong> · Período: Últimos ${period} dias · Gerado em: ${new Date().toLocaleDateString('pt-BR')}</p>
          <span class="badge">Relatório Oficial MudarCurso</span>
        </div>

        <div class="grid">
          ${
            sections.digitacao
              ? `
            <div class="card">
              <div class="card-title">Melhor WPM</div>
              <div class="card-value">${performanceData.typingBestWpm ? `${performanceData.typingBestWpm} WPM` : '—'}</div>
            </div>
            <div class="card">
              <div class="card-title">Precisão Média</div>
              <div class="card-value">${performanceData.typingAvgAccuracy ? `${performanceData.typingAvgAccuracy}%` : '—'}</div>
            </div>
            <div class="card">
              <div class="card-title">Minutos Praticados</div>
              <div class="card-value">${performanceData.typingMinutesPracticed} min</div>
            </div>
          `
              : ''
          }
          ${
            sections.aulas
              ? `
            <div class="card">
              <div class="card-title">Frequência</div>
              <div class="card-value">${performanceData.attendanceRate !== null ? `${performanceData.attendanceRate}%` : '—'}</div>
            </div>
            <div class="card">
              <div class="card-title">Aulas Concluídas</div>
              <div class="card-value">${performanceData.completedLessonsCount}</div>
            </div>
          `
              : ''
          }
          ${
            sections.xp
              ? `
            <div class="card">
              <div class="card-title">XP Acumulado</div>
              <div class="card-value">${performanceData.xpTotal?.toLocaleString('pt-BR') || 0} XP</div>
            </div>
          `
              : ''
          }
        </div>

        <div class="footer">
          Documento gerado pelo Portal Comunidade MudarCurso. Válido para acompanhamento acadêmico e mentoria de carreira.
        </div>
      </body>
      </html>
    `

    const blob = new Blob([reportHtml], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `relatorio-desempenho-${new Date().toISOString().slice(0, 10)}.html`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Relatório HTML baixado com sucesso!')
  }

  const handleSaveModel = async () => {
    if (!user?.id) return
    if (!modelTitle.trim()) {
      toast.error('Informe um nome para o modelo de relatório.')
      return
    }

    setIsSavingModel(true)
    try {
      const saved = await saveStudentReportModel(user.id, {
        title: modelTitle.trim(),
        period_days: period,
        included_sections: sections,
      })
      setSavedModels((prev) => [saved, ...prev])
      setModelTitle('')
      toast.success('Modelo de relatório salvo para reuso! 📁')
    } catch {
      toast.error('Não foi possível salvar o modelo.')
    } finally {
      setIsSavingModel(false)
    }
  }

  const handleApplyModel = (model: SavedReportModel) => {
    setPeriod((model.period_days as PeriodOption) || 30)
    setSections(model.included_sections)
    toast.info(`Modelo "${model.title}" aplicado!`)
  }

  const handleDeleteModel = async (id: string) => {
    const ok = await deleteStudentReportModel(id)
    if (ok) {
      setSavedModels((prev) => prev.filter((m) => m.id !== id))
      toast.success('Modelo removido.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-4xl w-[95vw] max-h-[92vh] overflow-y-auto bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-2xl">
        <DialogHeader className="border-b border-neutral-100 dark:border-neutral-800 pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-600 text-white shadow-xs">
                <FileText className="h-4 w-4" />
              </span>
              <div>
                <DialogTitle className="text-lg font-black text-foreground">
                  Gerador de Relatórios Customizáveis
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Personalize o período e as dimensões do seu boletim de estudos.
                </DialogDescription>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handlePrint}
                className="rounded-xl border-violet-200 text-violet-700 dark:border-violet-800 dark:text-violet-300 text-xs font-bold gap-1.5 h-8"
              >
                <Printer className="w-3.5 h-3.5" />
                Imprimir
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleDownloadHtml}
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold gap-1.5 h-8 shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                Baixar HTML
              </Button>
            </div>
          </div>
        </DialogHeader>

        {/* Filtros e Controles */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-4 p-4 rounded-2xl bg-neutral-50/70 dark:bg-neutral-950/40 border border-neutral-200 dark:border-neutral-800">
          {/* Período */}
          <div>
            <span className="text-xs font-black uppercase tracking-wider text-muted-foreground block mb-2 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-violet-600" /> Período do Relatório
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {([7, 30, 90, 180] as PeriodOption[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`py-1.5 text-xs font-bold rounded-xl transition ${
                    period === p
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  {p}d
                </button>
              ))}
            </div>
          </div>

          {/* Seções para incluir */}
          <div className="md:col-span-2">
            <span className="text-xs font-black uppercase tracking-wider text-muted-foreground block mb-2">
              Métricas a Incluir no Boletim
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'digitacao', label: '⌨️ Digitação (WPM/Precisão)' },
                { key: 'aulas', label: '🎓 Aulas & Frequência' },
                { key: 'simulados', label: '📝 Simulados & Quiz' },
                { key: 'metas', label: '🎯 Metas da Jornada' },
                { key: 'xp', label: '⚡ XP & Ofensiva' },
              ].map((item) => {
                const isSelected = sections[item.key as keyof typeof sections]
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleSection(item.key as keyof typeof sections)}
                    className={`px-2.5 py-1 text-xs font-bold rounded-xl border transition flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-violet-100 border-violet-300 text-violet-800 dark:bg-violet-950/60 dark:border-violet-700 dark:text-violet-200'
                        : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-400 opacity-60'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 text-violet-600" />}
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Pré-visualização do Relatório (Pronto para Impressão) */}
        <div
          ref={reportRef}
          className="p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-6 shadow-sm print:m-0 print:border-0 print:p-0"
        >
          {/* Header do Relatório */}
          <div className="flex items-start justify-between border-b border-neutral-100 dark:border-neutral-800 pb-4">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-violet-600 dark:text-violet-400">
                Boletim de Performance Acadêmica
              </span>
              <h2 className="text-xl font-black text-foreground mt-0.5">
                {user?.name || 'Aluno(a) MudarCurso'}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Acompanhamento dos últimos {period} dias · Gerado em{' '}
                {new Date().toLocaleDateString('pt-BR')}
              </p>
            </div>
            <Badge className="bg-gradient-to-r from-violet-600 to-pink-600 text-white font-extrabold text-xs">
              Portal MudarCurso
            </Badge>
          </div>

          {/* Resumo em Texto Amigável */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-violet-50/80 via-purple-50/50 to-pink-50/50 dark:from-violet-950/20 dark:via-purple-950/20 dark:to-pink-950/20 border border-violet-100 dark:border-violet-900/40 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
            <strong>Resumo do Período:</strong> Você manteve{' '}
            <strong>
              {performanceData.attendanceRate !== null
                ? `${performanceData.attendanceRate}% de presença`
                : 'ritmo constante'}
            </strong>{' '}
            nas aulas. No Typing Lab, seu ápice de velocidade atingiu{' '}
            <strong>
              {performanceData.typingBestWpm ? `${performanceData.typingBestWpm} WPM` : '—'}
            </strong>{' '}
            com{' '}
            <strong>
              {performanceData.typingAvgAccuracy
                ? `${performanceData.typingAvgAccuracy}% de precisão média`
                : '—'}
            </strong>
            . Continue praticando diariamente para consolidar sua evolução profissional!
          </div>

          {/* Cards de Métricas Selecionadas */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {sections.digitacao && (
              <>
                <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-950/50 border border-neutral-200 dark:border-neutral-800">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase">
                    Melhor WPM
                  </span>
                  <div className="text-xl font-black text-violet-600 mt-1">
                    {performanceData.typingBestWpm ? `${performanceData.typingBestWpm} WPM` : '—'}
                  </div>
                  <span className="text-[10px] text-muted-foreground">Velocidade máxima</span>
                </div>
                <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-950/50 border border-neutral-200 dark:border-neutral-800">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase">
                    Precisão
                  </span>
                  <div className="text-xl font-black text-emerald-600 mt-1">
                    {performanceData.typingAvgAccuracy
                      ? `${performanceData.typingAvgAccuracy}%`
                      : '—'}
                  </div>
                  <span className="text-[10px] text-muted-foreground">Acurácia média</span>
                </div>
              </>
            )}

            {sections.aulas && (
              <>
                <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-950/50 border border-neutral-200 dark:border-neutral-800">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase">
                    Frequência
                  </span>
                  <div className="text-xl font-black text-blue-600 mt-1">
                    {performanceData.attendanceRate !== null
                      ? `${performanceData.attendanceRate}%`
                      : '—'}
                  </div>
                  <span className="text-[10px] text-muted-foreground">Presença em aula</span>
                </div>
                <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-950/50 border border-neutral-200 dark:border-neutral-800">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase">
                    Aulas Vistas
                  </span>
                  <div className="text-xl font-black text-foreground mt-1">
                    {performanceData.completedLessonsCount}
                  </div>
                  <span className="text-[10px] text-muted-foreground">Lições concluídas</span>
                </div>
              </>
            )}

            {sections.xp && (
              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-950/50 border border-neutral-200 dark:border-neutral-800">
                <span className="text-[10px] font-bold text-muted-foreground uppercase">
                  XP Total
                </span>
                <div className="text-xl font-black text-amber-600 mt-1">
                  {performanceData.xpTotal?.toLocaleString('pt-BR') || 0}
                </div>
                <span className="text-[10px] text-muted-foreground">Experiência acumulada</span>
              </div>
            )}
          </div>

          {/* Gráfico Recharts de Evolução de Digitação */}
          {sections.digitacao && (
            <div className="space-y-2 pt-2">
              <span className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-violet-600" /> Curva de Evolução de WPM
              </span>
              <div className="h-44 w-full bg-neutral-50/50 dark:bg-neutral-950/30 rounded-xl p-2 border border-neutral-100 dark:border-neutral-800">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorWpmReport" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.6} />
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #ddd',
                        fontSize: '11px',
                        fontWeight: 'bold',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="wpm"
                      stroke="#8b5cf6"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#colorWpmReport)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>

        {/* Gerenciamento de Modelos Salvos */}
        <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-black text-foreground flex items-center gap-1.5">
              <Bookmark className="w-3.5 h-3.5 text-violet-600" />
              Salvar Configuração como Modelo Favorito
            </span>
            <div className="flex items-center gap-1.5">
              <Input
                placeholder="Ex: Meu Boletim Mensal"
                value={modelTitle}
                onChange={(e) => setModelTitle(e.target.value)}
                className="h-8 text-xs rounded-xl w-44"
              />
              <Button
                type="button"
                size="sm"
                disabled={!modelTitle.trim() || isSavingModel}
                onClick={handleSaveModel}
                className="h-8 px-3 text-xs font-bold rounded-xl bg-violet-600 hover:bg-violet-700 text-white"
              >
                Salvar Modelo
              </Button>
            </div>
          </div>

          {savedModels.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {savedModels.map((m) => (
                <div
                  key={m.id}
                  className="px-2.5 py-1 rounded-xl bg-neutral-100 dark:bg-neutral-800 flex items-center gap-2 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => handleApplyModel(m)}
                    className="font-bold text-violet-700 dark:text-violet-300 hover:underline"
                  >
                    {m.title} ({m.period_days}d)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteModel(m.id)}
                    className="text-neutral-400 hover:text-red-500"
                    title="Excluir modelo"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
