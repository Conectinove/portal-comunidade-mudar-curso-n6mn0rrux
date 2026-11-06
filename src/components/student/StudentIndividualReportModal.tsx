import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  TrendingUp,
  ShieldCheck,
  GraduationCap,
  Sparkles,
  Flame,
  HelpCircle,
  Award,
  Keyboard,
  Zap,
  Target,
  Clock,
  Printer,
  Download,
  Calendar,
  CheckCircle2,
  ExternalLink,
  User,
  Filter,
  BarChart3,
  Layers,
  Trophy,
} from 'lucide-react'
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import {
  getStudentPerformance,
  type StudentPerformanceData,
} from '@/services/studentPerformanceService'
import { StudentCompetencyReportCard } from '@/components/student/StudentCompetencyReportCard'

export interface StudentIndividualReportModalProps {
  open: boolean
  onClose: () => void
  studentId: string
  studentName?: string
  studentEmail?: string
  studentUser?: {
    id?: string
    name?: string
    email?: string
    avatarUrl?: string
    avatar?: string
  } | null
}

type PeriodOption = '7' | '30' | '90' | '180'

export function StudentIndividualReportModal({
  open,
  onClose,
  studentId,
  studentName,
  studentEmail,
  studentUser,
}: StudentIndividualReportModalProps) {
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<StudentPerformanceData | null>(null)
  const [resolvedUser, setResolvedUser] = useState<{
    id: string
    name: string
    email?: string
    avatarUrl?: string
  } | null>(null)

  // Filtros de período e seções configuráveis
  const [period, setPeriod] = useState<PeriodOption>('30')
  const [sections, setSections] = useState({
    kpis: true,
    cursos: true,
    desafios: true,
    digitacao: true,
    simulados: true,
    metas: true,
    engajamento: true,
    certificacoes: true,
    badges: true,
    evolucao: true,
    competencias: true,
  })
  const loadStudentData = useCallback(async () => {
    if (!studentId) return
    setLoading(true)
    try {
      // 1. Busca dados do usuário caso nome/email não tenham sido passados
      let name = studentUser?.name || studentName || 'Aluno(a)'
      let email = studentUser?.email || studentEmail
      let avatarUrl: string | undefined = studentUser?.avatarUrl

      if (studentUser?.avatar && !avatarUrl) {
        avatarUrl = pb.files.getURL(studentUser as any, studentUser.avatar)
      }

      if (!studentUser) {
        try {
          const u = await pb.collection('users').getOne(studentId)
          if (u) {
            name = u.name || name
            email = u.email || email
            if (u.avatar) {
              avatarUrl = pb.files.getURL(u, u.avatar)
            }
          }
        } catch {
          /* fallback nos props */
        }
      }

      setResolvedUser({ id: studentId, name, email, avatarUrl })

      // 2. Busca consolidação de desempenho
      const perf = await getStudentPerformance(studentId)
      setData(perf)
    } catch (err: any) {
      console.warn('[StudentIndividualReportModal] Erro ao carregar:', err)
      toast.error('Não foi possível carregar os dados completos do aluno.')
    } finally {
      setLoading(false)
    }
  }, [studentId, studentName, studentEmail, studentUser])

  useEffect(() => {
    if (open && studentId) {
      void loadStudentData()
    }
  }, [open, studentId, loadStudentData])

  // Sessões de digitação filtradas pelo período selecionado
  const filteredTypingSessions = useMemo(() => {
    if (!data?.typingSessions) return []
    const daysLimit = Number(period)
    const thresholdMs = Date.now() - daysLimit * 24 * 60 * 60 * 1000

    return data.typingSessions
      .filter((s) => {
        const d = new Date(`${s.date}T00:00:00`).getTime()
        return !isNaN(d) && d >= thresholdMs
      })
      .sort((a, b) => a.date.localeCompare(b.date))
  }, [data?.typingSessions, period])

  // Dados para o mini-gráfico de evolução Recharts
  const chartData = useMemo(() => {
    return filteredTypingSessions.map((s, idx) => ({
      idx: idx + 1,
      data: s.date.slice(5).replace('-', '/'),
      wpm: s.wpm,
      accuracy: s.accuracy,
      licao: s.licao,
    }))
  }, [filteredTypingSessions])

  const handlePrint = () => {
    window.print()
  }

  const handleDownloadHtml = () => {
    if (!data || !resolvedUser) return

    const htmlContent = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Relatório Individual de Desempenho — ${resolvedUser.name}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 32px; color: #1e1b4b; background: #fff; line-height: 1.5; }
    .header { border-bottom: 2px solid #8b5cf6; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-start; }
    .title { font-size: 22px; font-weight: 900; color: #5b21b6; margin: 0; }
    .subtitle { font-size: 13px; color: #6b7280; margin-top: 4px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
    .kpi-card { border: 1px solid #ddd6fe; border-radius: 12px; padding: 14px; background: #fdfcff; }
    .kpi-label { font-size: 10px; font-weight: 800; text-transform: uppercase; color: #7c3aed; }
    .kpi-value { font-size: 22px; font-weight: 900; color: #1e1b4b; margin-top: 4px; }
    .kpi-desc { font-size: 10px; color: #6b7280; }
    .section { margin-bottom: 24px; }
    .section-title { font-size: 14px; font-weight: 800; color: #5b21b6; margin-bottom: 8px; border-left: 4px solid #8b5cf6; padding-left: 8px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 8px; }
    th { background: #f5f3ff; text-align: left; padding: 8px 10px; font-size: 10px; text-transform: uppercase; color: #6b7280; border-bottom: 1px solid #ddd6fe; }
    td { padding: 8px 10px; border-bottom: 1px solid #f3f4f6; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 9999px; font-size: 10px; font-weight: bold; }
    .badge-ok { background: #d1fae5; color: #065f46; }
    .badge-warn { background: #fef3c7; color: #92400e; }
    .footer { margin-top: 36px; padding-top: 16px; border-top: 1px solid #e5e7eb; font-size: 11px; color: #9ca3af; text-align: center; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #7c3aed;">Portal Comunidade MudarCurso · Ficha Individual</div>
      <h1 class="title">${resolvedUser.name}</h1>
      <div class="subtitle">${resolvedUser.email || 'Sem e-mail cadastrado'} · Período: últimos ${period} dias · Gerado em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div>
    </div>
    <div style="font-size: 12px; font-weight: 800; background: #8b5cf6; color: #fff; padding: 6px 14px; border-radius: 20px;">Relatório Individual</div>
  </div>

  ${
    sections.kpis
      ? `
  <div class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-label">Frequência</div>
      <div class="kpi-value">${data.attendanceRate !== null ? `${data.attendanceRate}%` : '—'}</div>
      <div class="kpi-desc">${data.presentCount} presenças em ${data.totalAttendanceRecords} aulas</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Aulas Concluídas</div>
      <div class="kpi-value">${data.completedLessonsCount} / ${data.totalLessonsCount > 0 ? data.totalLessonsCount : '—'}</div>
      <div class="kpi-desc">${data.courseAverageProgressPercent !== null ? `${data.courseAverageProgressPercent}% concluído` : 'Grade curricular'}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">XP & Nível</div>
      <div class="kpi-value">${data.xpTotal !== null ? `${data.xpTotal.toLocaleString('pt-BR')} XP` : '—'}</div>
      <div class="kpi-desc">Nível ${data.level || 1} · ${data.rankingPosition !== null ? `Posição #${data.rankingPosition}` : 'Sem ranking'}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Ofensiva de Estudos</div>
      <div class="kpi-value">${data.streak !== null ? `${data.streak} dias` : '—'}</div>
      <div class="kpi-desc">Constância de estudo</div>
    </div>
  </div>

  <div class="kpi-grid" style="margin-top: -12px;">
    <div class="kpi-card">
      <div class="kpi-label">Certificações Externas</div>
      <div class="kpi-value">${data.externalCertificationsCount > 0 ? data.externalCertificationsCount : '—'}</div>
      <div class="kpi-desc">${data.totalWorkloadHoursCertifications > 0 ? `${data.totalWorkloadHoursCertifications}h de cursos externos` : 'Sem registros'}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Meta de Digitação</div>
      <div class="kpi-value">${data.typingGoalTargetWpm ? `${data.typingGoalTargetWpm} WPM` : '—'}</div>
      <div class="kpi-desc">${data.typingGoalAchieved ? '✓ Atingida' : data.typingGoalTargetWpm ? 'Em andamento' : 'Não definida'}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Feed Comunidade</div>
      <div class="kpi-value">${data.feedPostsCount + data.feedCommentsCount > 0 ? data.feedPostsCount + data.feedCommentsCount : '—'}</div>
      <div class="kpi-desc">${data.feedPostsCount} posts · ${data.feedCommentsCount} com. · ${data.feedLikesCount} curt.</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Missões Concluídas</div>
      <div class="kpi-value">${data.completedMissionsCount > 0 ? data.completedMissionsCount : '—'}</div>
      <div class="kpi-desc">${data.rewardsClaimedCount > 0 ? `${data.rewardsClaimedCount} resgates de prêmios` : 'Engajamento'}</div>
    </div>
  </div>
  `
      : ''
  }

  ${
    sections.desafios && data.challengesSummary && data.challengesSummary.totalParticipations > 0
      ? `
  <div class="section">
    <div class="section-title">Desafios & Recompensas em XP (${data.challengesSummary.completedCount} de ${data.challengesSummary.totalParticipations} concluídos · ${data.challengesSummary.totalXpEarned} XP ganho)</div>
    <div class="kpi-grid" style="grid-template-columns: repeat(4, 1fr); margin-top: 10px;">
      <div class="kpi-card">
        <div class="kpi-label">Desafios Participados</div>
        <div class="kpi-value">${data.challengesSummary.totalParticipations}</div>
        <div class="kpi-desc">Missões engajadas</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Desafios Concluídos</div>
        <div class="kpi-value">${data.challengesSummary.completedCount}</div>
        <div class="kpi-desc">100% cumpridos</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Prêmios Resgatados</div>
        <div class="kpi-value">${data.challengesSummary.claimedCount}</div>
        <div class="kpi-desc">Resgates de XP</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">XP em Desafios</div>
        <div class="kpi-value">${data.challengesSummary.totalXpEarned} XP</div>
        <div class="kpi-desc">Pontos acumulados</div>
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th>Desafio</th>
          <th>Progresso</th>
          <th>Status</th>
          <th>Recompensa</th>
        </tr>
      </thead>
      <tbody>
        ${data.challengesSummary.list
          .map(
            (c) => `
          <tr>
            <td><strong>${c.title}</strong></td>
            <td>${c.progress} / ${c.target_value} ${c.unit_label || ''}</td>
            <td><span class="badge ${c.completed ? 'badge-ok' : 'badge-warn'}">${c.completed ? 'Concluído' : 'Em andamento'}</span></td>
            <td>+${c.xp_reward} XP ${c.reward_claimed ? '(Resgatado)' : ''}</td>
          </tr>
        `,
          )
          .join('')}
      </tbody>
    </table>
  </div>
  `
      : ''
  }

  ${
    sections.digitacao
      ? `
  <div class="section">
    <div class="section-title">Desempenho no Typing Lab</div>
    <div class="kpi-grid" style="grid-template-columns: repeat(4, 1fr); margin-top: 10px;">
      <div class="kpi-card">
        <div class="kpi-label">Melhor WPM</div>
        <div class="kpi-value">${data.typingBestWpm !== null ? `${data.typingBestWpm} WPM` : '—'}</div>
        <div class="kpi-desc">Velocidade máxima</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">WPM Médio</div>
        <div class="kpi-value">${data.typingAvgWpm !== null ? `${data.typingAvgWpm} WPM` : '—'}</div>
        <div class="kpi-desc">Média do período</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Precisão Média</div>
        <div class="kpi-value">${data.typingAvgAccuracy !== null ? `${data.typingAvgAccuracy}%` : '—'}</div>
        <div class="kpi-desc">Acurácia no teclado</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Sessões Realizadas</div>
        <div class="kpi-value">${data.typingTotalSessions}</div>
        <div class="kpi-desc">${data.typingMinutesPracticed} min de prática</div>
      </div>
    </div>
  </div>
  `
      : ''
  }

  ${
    sections.simulados
      ? `
  <div class="section">
    <div class="section-title">Simulados & Questionários</div>
    <p style="font-size: 12px; color: #4b5563;">
      Simulados realizados: <strong>${data.quizAttemptsCount}</strong> · Média de aproveitamento: <strong>${data.quizAverageScore !== null ? `${data.quizAverageScore}%` : '—'}</strong> · Melhor pontuação: <strong>${data.quizBestScore !== null ? `${data.quizBestScore}%` : '—'}</strong>
    </p>
  </div>
  `
      : ''
  }

  ${
    sections.engajamento && data.communityEngagementScore
      ? `
  <div class="section">
    <div class="section-title">Engajamento Comunitário & Pedagógico (${data.communityEngagementScore.total} pts · Nível ${data.communityEngagementScore.level})</div>
    <div class="kpi-grid" style="grid-template-columns: repeat(5, 1fr); margin-top: 10px;">
      <div class="kpi-card"><div class="kpi-label">Fórum</div><div class="kpi-value">${data.communityEngagementScore.breakdown.forumThreads}</div><div class="kpi-desc">Tópicos</div></div>
      <div class="kpi-card"><div class="kpi-label">Enquetes</div><div class="kpi-value">${data.communityEngagementScore.breakdown.pollVotes}</div><div class="kpi-desc">Votos</div></div>
      <div class="kpi-card"><div class="kpi-label">Feedbacks</div><div class="kpi-value">${data.communityEngagementScore.breakdown.videoFeedbacks}</div><div class="kpi-desc">Avaliações</div></div>
      <div class="kpi-card"><div class="kpi-label">Flashcards</div><div class="kpi-value">${data.communityEngagementScore.breakdown.flashcardsCount}</div><div class="kpi-desc">Cards</div></div>
      <div class="kpi-card"><div class="kpi-label">Certificados</div><div class="kpi-value">${data.communityEngagementScore.breakdown.certificatesCount}</div><div class="kpi-desc">Emitidos</div></div>
      <div class="kpi-card"><div class="kpi-label">Presença</div><div class="kpi-value">${data.communityEngagementScore.breakdown.attendanceCount}</div><div class="kpi-desc">Chamadas</div></div>
      <div class="kpi-card"><div class="kpi-label">Typing Lab</div><div class="kpi-value">${data.communityEngagementScore.breakdown.typingSessionsCount}</div><div class="kpi-desc">Sessões</div></div>
      <div class="kpi-card"><div class="kpi-label">Downloads</div><div class="kpi-value">${data.communityEngagementScore.breakdown.materialsDownloadedCount}</div><div class="kpi-desc">Materiais</div></div>
      <div class="kpi-card"><div class="kpi-label">Feed</div><div class="kpi-value">${data.communityEngagementScore.breakdown.feedPosts}</div><div class="kpi-desc">Publicações</div></div>
      <div class="kpi-card"><div class="kpi-label">Mood Diário</div><div class="kpi-value">${data.communityEngagementScore.breakdown.moodEntries}</div><div class="kpi-desc">Check-ins</div></div>
      <div class="kpi-card"><div class="kpi-label">Avaliações</div><div class="kpi-value">${data.communityEngagementScore.breakdown.courseReviewsCount || 0}</div><div class="kpi-desc">Cursos</div></div>
      <div class="kpi-card"><div class="kpi-label">Tarefas</div><div class="kpi-value">${data.communityEngagementScore.breakdown.lessonSubmissionsCount || 0}</div><div class="kpi-desc">Entregas</div></div>
    </div>
  </div>
  `
      : ''
  }

  ${
    sections.metas && data.goals.length > 0
      ? `
  <div class="section">
    <div class="section-title">Metas da Jornada (${data.completedGoals} de ${data.totalGoals} concluídas)</div>
    <table>
      <thead>
        <tr>
          <th>Meta</th>
          <th>Status</th>
          <th>Evidência</th>
        </tr>
      </thead>
      <tbody>
        ${data.goals
          .map(
            (g) => `
          <tr>
            <td><strong>${g.title}</strong></td>
            <td><span class="badge ${g.status === 'concluida' || g.status === 'validada' ? 'badge-ok' : 'badge-warn'}">${g.status}</span></td>
            <td>${g.evidence_text || g.evidence_url ? 'Anexada' : 'Pendente'}</td>
          </tr>
        `,
          )
          .join('')}
      </tbody>
    </table>
  </div>
  `
      : ''
  }

  ${
    sections.certificacoes && data.certificationsList && data.certificationsList.length > 0
      ? `
  <div class="section">
    <div class="section-title">Certificações Externas (${data.externalCertificationsCount} registradas · ${data.totalWorkloadHoursCertifications}h totais)</div>
    <table>
      <thead>
        <tr>
          <th>Certificado / Exame</th>
          <th>Instituição Emitente</th>
          <th>Data Conclusão</th>
          <th>Carga Horária</th>
          <th>Credencial</th>
        </tr>
      </thead>
      <tbody>
        ${data.certificationsList
          .map(
            (c) => `
          <tr>
            <td><strong>${c.title}</strong></td>
            <td>${c.issuer}</td>
            <td>${c.issue_date || '—'}</td>
            <td>${c.workload_hours > 0 ? `${c.workload_hours}h` : '—'}</td>
            <td>${c.credential_url ? `<a href="${c.credential_url}" target="_blank">Validar Credencial</a>` : '—'}</td>
          </tr>
        `,
          )
          .join('')}
      </tbody>
    </table>
  </div>
  `
      : ''
  }

  ${
    sections.badges && data.badges.length > 0
      ? `
  <div class="section">
    <div class="section-title">Badges e Conquistas (${data.badges.length})</div>
    <p style="font-size: 12px; color: #4b5563;">
      ${data.badges.map((b) => `<span style="display:inline-block; margin-right:8px; padding:4px 10px; background:#f5f3ff; border:1px solid #ddd6fe; border-radius:12px; font-weight:bold;">${b.icon || '🏆'} ${b.name}</span>`).join('')}
    </p>
  </div>
  `
      : ''
  }

  <div class="footer">
    Documento emitido pelo Portal Comunidade MudarCurso. Ficha individual para acompanhamento pedagógico.
  </div>
</body>
</html>
`

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `relatorio-individual-${(resolvedUser.name || 'aluno').toLowerCase().replace(/[^a-z0-9]/g, '-')}-${new Date().toISOString().slice(0, 10)}.html`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Relatório individual baixado em HTML!')
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto rounded-[28px] border-violet-200 dark:border-violet-900/60 p-0 shadow-2xl">
        {/* Top Header Planner 360 Violeta com Avatar e Destaque */}
        <div className="relative overflow-hidden bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 p-6 text-white rounded-t-[28px] shadow-sm">
          <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                {resolvedUser?.avatarUrl ? (
                  <img
                    src={resolvedUser.avatarUrl}
                    alt={resolvedUser.name}
                    className="h-16 w-16 rounded-2xl object-cover ring-4 ring-white/20 shadow-md"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md text-white font-black text-xl ring-4 ring-white/20 shadow-md">
                    {(resolvedUser?.name || 'A').slice(0, 2).toUpperCase()}
                  </div>
                )}
                <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[10px] font-black text-amber-950 shadow">
                  ★
                </span>
              </div>

              <div className="space-y-1 min-w-0">
                <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/15 backdrop-blur-xs text-[11px] font-black uppercase tracking-wider text-violet-100">
                  <BarChart3 className="h-3 w-3" /> Ficha Individual · Planner 360
                </div>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight truncate">
                  {resolvedUser?.name || 'Aluno(a)'}
                </h2>
                <p className="text-xs text-violet-100/90 flex flex-wrap items-center gap-2">
                  <span className="truncate">
                    {resolvedUser?.email || 'Acompanhamento acadêmico'}
                  </span>
                  <span>•</span>
                  <span>ID: {studentId.slice(0, 8)}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handlePrint}
                className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs font-bold rounded-xl h-8 gap-1.5"
              >
                <Printer className="h-3.5 w-3.5" />
                Imprimir
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDownloadHtml}
                className="bg-white text-violet-900 hover:bg-violet-50 border-none text-xs font-black rounded-xl h-8 gap-1.5 shadow-sm"
              >
                <Download className="h-3.5 w-3.5" />
                Baixar HTML
              </Button>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Barra de Filtros: Período + Toggle de Seções */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-violet-50/60 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 text-xs">
            {/* Seletor de Período */}
            <div className="flex items-center gap-2">
              <span className="font-bold text-muted-foreground flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-violet-600" /> Período:
              </span>
              <div className="inline-flex rounded-xl bg-white dark:bg-neutral-900 p-0.5 border border-violet-200 dark:border-violet-800">
                {(['7', '30', '90', '180'] as PeriodOption[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPeriod(p)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition ${
                      period === p
                        ? 'bg-violet-600 text-white shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {p}d
                  </button>
                ))}
              </div>
            </div>

            {/* Toggles de Seções */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-muted-foreground flex items-center gap-1 mr-1">
                <Layers className="h-3.5 w-3.5 text-violet-600" /> Seções:
              </span>
              {[
                { key: 'kpis', label: 'KPIs' },
                { key: 'cursos', label: 'Cursos & Aulas' },
                { key: 'desafios', label: 'Desafios' },
                { key: 'digitacao', label: 'Digitação' },
                { key: 'simulados', label: 'Simulados' },
                { key: 'metas', label: 'Metas' },
                { key: 'engajamento', label: 'Engajamento' },
                { key: 'certificacoes', label: 'Certificações' },
                { key: 'badges', label: 'Badges' },
                { key: 'evolucao', label: 'Gráficos' },
              ].map(({ key, label }) => {
                const active = sections[key as keyof typeof sections]
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      setSections((prev) => ({
                        ...prev,
                        [key]: !prev[key as keyof typeof sections],
                      }))
                    }
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition ${
                      active
                        ? 'bg-violet-100 text-violet-800 border-violet-300 dark:bg-violet-900 dark:text-violet-200 dark:border-violet-700'
                        : 'bg-transparent text-muted-foreground border-transparent hover:border-muted'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </div>

          {loading ? (
            <div className="space-y-6 animate-pulse">
              {/* Skeletons KPIs */}
              <div className="space-y-3">
                <div className="h-4 w-44 rounded-md bg-violet-100 dark:bg-violet-900/40" />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="p-4 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-violet-50/30 dark:bg-violet-950/20 space-y-2"
                    >
                      <div className="flex justify-between items-center">
                        <div className="h-3 w-16 rounded bg-violet-200/60 dark:bg-violet-800/40" />
                        <div className="h-4 w-4 rounded-full bg-violet-200/60 dark:bg-violet-800/40" />
                      </div>
                      <div className="h-7 w-20 rounded bg-violet-200/80 dark:bg-violet-800/60" />
                      <div className="h-2.5 w-24 rounded bg-violet-100 dark:bg-violet-900/40" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Skeleton Gráfico */}
              <div className="p-4 rounded-3xl border border-violet-100 dark:border-violet-900/40 bg-card space-y-3">
                <div className="h-4 w-52 rounded bg-violet-100 dark:bg-violet-900/40" />
                <div className="h-44 w-full rounded-2xl bg-violet-50/40 dark:bg-violet-950/20" />
              </div>
            </div>
          ) : !data ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              Nenhum dado encontrado para este aluno.
            </div>
          ) : (
            <>
              {/* Seção 1: KPIs Pessoais */}
              {sections.kpis && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-muted-foreground">
                    <TrendingUp className="h-3.5 w-3.5 text-violet-600" />
                    <span>Métricas Acadêmicas Gerais</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {/* Frequência */}
                    <div className="p-4 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-violet-50/50 to-white dark:from-violet-950/20 dark:to-card">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-muted-foreground">
                          Frequência
                        </span>
                        <ShieldCheck className="h-4 w-4 text-violet-600" />
                      </div>
                      <div className="text-2xl font-black mt-2 text-foreground">
                        {data.attendanceRate !== null ? `${data.attendanceRate}%` : '—'}
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {data.totalAttendanceRecords > 0
                          ? `${data.presentCount} presenças em ${data.totalAttendanceRecords} aulas`
                          : 'Sem chamadas'}
                      </p>
                    </div>

                    {/* Aulas Concluídas */}
                    <div className="p-4 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-indigo-50/50 to-white dark:from-indigo-950/20 dark:to-card">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-muted-foreground">
                          Aulas Concluídas
                        </span>
                        <GraduationCap className="h-4 w-4 text-indigo-600" />
                      </div>
                      <div className="text-2xl font-black mt-2 text-foreground">
                        {data.completedLessonsCount > 0 ? data.completedLessonsCount : '—'}
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {data.totalLessonsCount > 0
                          ? `de ${data.totalLessonsCount} aulas (${data.courseAverageProgressPercent ?? 0}%)`
                          : 'Progresso da grade'}
                      </p>
                    </div>

                    {/* XP & Nível */}
                    <div className="p-4 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-amber-50/50 to-white dark:from-amber-950/20 dark:to-card">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-muted-foreground">
                          XP & Nível
                        </span>
                        <Sparkles className="h-4 w-4 text-amber-500" />
                      </div>
                      <div className="text-2xl font-black mt-2 text-foreground">
                        {data.xpTotal !== null ? `${data.xpTotal.toLocaleString('pt-BR')} XP` : '—'}
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        Nível {data.level || 1} ·{' '}
                        {data.rankingPosition !== null
                          ? `#${data.rankingPosition} no ranking`
                          : 'Gamificação'}
                      </p>
                    </div>

                    {/* Ofensiva */}
                    <div className="p-4 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-rose-50/50 to-white dark:from-rose-950/20 dark:to-card">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-muted-foreground">
                          Ofensiva de Estudos
                        </span>
                        <Flame className="h-4 w-4 text-rose-500" />
                      </div>
                      <div className="text-2xl font-black mt-2 text-foreground">
                        {data.streak !== null ? `${data.streak} dias` : '—'}
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        Dias seguidos de estudo
                      </p>
                    </div>
                  </div>

                  {/* Sub-grade de novos KPIs Expandidos (Frente 4) */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                    {/* Certificações Externas */}
                    <div className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card">
                      <span className="text-[10px] font-bold text-muted-foreground block">
                        Certificações Externas
                      </span>
                      <span className="text-xl font-black text-violet-700 dark:text-violet-300 mt-1 block">
                        {data.externalCertificationsCount > 0
                          ? data.externalCertificationsCount
                          : '—'}
                      </span>
                      <span className="text-[10px] text-muted-foreground block mt-0.5">
                        {data.totalWorkloadHoursCertifications > 0
                          ? `${data.totalWorkloadHoursCertifications}h comprovadas`
                          : 'Sem horas cadastradas'}
                      </span>
                    </div>

                    {/* Meta de Digitação */}
                    <div className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card">
                      <span className="text-[10px] font-bold text-muted-foreground block">
                        Meta de Digitação
                      </span>
                      <span className="text-xl font-black text-foreground mt-1 block">
                        {data.typingGoalTargetWpm ? `${data.typingGoalTargetWpm} WPM` : '—'}
                      </span>
                      <span className="text-[10px] text-muted-foreground block mt-0.5">
                        {data.typingGoalAchieved ? (
                          <span className="text-emerald-600 font-bold">✓ Meta atingida!</span>
                        ) : data.typingGoalTargetWpm ? (
                          'Em busca da meta'
                        ) : (
                          'Não configurada'
                        )}
                      </span>
                    </div>

                    {/* Participação no Feed */}
                    <div className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card">
                      <span className="text-[10px] font-bold text-muted-foreground block">
                        Engajamento no Feed
                      </span>
                      <span className="text-xl font-black text-foreground mt-1 block">
                        {data.feedPostsCount + data.feedCommentsCount > 0
                          ? data.feedPostsCount + data.feedCommentsCount
                          : '—'}
                      </span>
                      <span className="text-[10px] text-muted-foreground block mt-0.5">
                        {data.feedPostsCount} posts · {data.feedCommentsCount} com. ·{' '}
                        {data.feedLikesCount} curt.
                      </span>
                    </div>

                    {/* Recompensas & Missões */}
                    <div className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card">
                      <span className="text-[10px] font-bold text-muted-foreground block">
                        Recompensas & Missões
                      </span>
                      <span className="text-xl font-black text-foreground mt-1 block">
                        {data.completedMissionsCount > 0 ? data.completedMissionsCount : '—'}
                      </span>
                      <span className="text-[10px] text-muted-foreground block mt-0.5">
                        {data.rewardsClaimedCount > 0
                          ? `${data.rewardsClaimedCount} resgates realizados`
                          : 'Missões concluídas'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Seção Cursos & Conclusão de Aulas */}
              {sections.cursos && (
                <div className="p-4 rounded-3xl border border-violet-100 dark:border-violet-900/40 bg-card space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                      <GraduationCap className="h-3.5 w-3.5 text-violet-600" />
                      Progresso Acadêmico em Cursos & Aulas
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[10px] font-bold border-violet-200 text-violet-700"
                    >
                      {data.courseAverageProgressPercent !== null
                        ? `${data.courseAverageProgressPercent}% Conclusão Geral`
                        : 'Em andamento'}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40">
                      <span className="text-[10px] font-bold text-muted-foreground block">
                        Cursos Matriculados
                      </span>
                      <span className="text-xl font-black text-violet-800 dark:text-violet-300 mt-1 block">
                        {data.coursesEnrolledCount > 0 ? data.coursesEnrolledCount : 1}
                      </span>
                      <span className="text-[10px] text-muted-foreground mt-0.5 block">
                        {data.coursesCompletedCount} curso(s) 100% concluído(s)
                      </span>
                    </div>

                    <div className="p-3 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40">
                      <span className="text-[10px] font-bold text-muted-foreground block">
                        Aulas Concluídas vs Total
                      </span>
                      <span className="text-xl font-black text-indigo-700 dark:text-indigo-400 mt-1 block">
                        {data.completedLessonsCount} /{' '}
                        {data.totalLessonsCount > 0 ? data.totalLessonsCount : '—'}
                      </span>
                      <span className="text-[10px] text-muted-foreground mt-0.5 block">
                        {data.totalLessonsCount > 0
                          ? `${Math.round((data.completedLessonsCount / data.totalLessonsCount) * 100)}% das aulas finalizadas`
                          : 'Aulas da grade'}
                      </span>
                    </div>

                    <div className="p-3 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40">
                      <span className="text-[10px] font-bold text-muted-foreground block">
                        Notas Médias em Provas
                      </span>
                      <span className="text-xl font-black text-emerald-700 dark:text-emerald-400 mt-1 block">
                        {data.quizAverageScore !== null ? `${data.quizAverageScore}%` : '—'}
                      </span>
                      <span className="text-[10px] text-muted-foreground mt-0.5 block">
                        {data.quizAttemptsCount > 0
                          ? `${data.quizAttemptsCount} simulado(s) realizado(s)`
                          : 'Sem provas no período'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Seção 1.5: Desafios & Recompensas em XP (Frente 4) */}
              {sections.desafios && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-muted-foreground">
                      <Trophy className="h-3.5 w-3.5 text-amber-500" />
                      <span>Desafios & Recompensas Gamificadas</span>
                    </div>
                    {data.challengesSummary.totalParticipations > 0 && (
                      <Badge
                        variant="outline"
                        className="text-[10px] font-bold border-amber-300 text-amber-700 dark:text-amber-400"
                      >
                        {data.challengesSummary.completedCount} de{' '}
                        {data.challengesSummary.totalParticipations} concluídos
                      </Badge>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3.5 rounded-2xl border border-amber-100 dark:border-amber-900/40 bg-gradient-to-br from-amber-50/50 to-white dark:from-amber-950/20 dark:to-card">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-muted-foreground">
                          Participações
                        </span>
                        <Target className="h-4 w-4 text-amber-500" />
                      </div>
                      <div className="text-2xl font-black mt-1.5 text-foreground">
                        {data.challengesSummary.totalParticipations > 0
                          ? data.challengesSummary.totalParticipations
                          : '—'}
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5">Desafios engajados</p>
                    </div>

                    <div className="p-3.5 rounded-2xl border border-amber-100 dark:border-amber-900/40 bg-gradient-to-br from-emerald-50/50 to-white dark:from-emerald-950/20 dark:to-card">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-muted-foreground">
                          Concluídos
                        </span>
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      </div>
                      <div className="text-2xl font-black mt-1.5 text-emerald-600 dark:text-emerald-400">
                        {data.challengesSummary.completedCount > 0
                          ? data.challengesSummary.completedCount
                          : '—'}
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        Missões 100% cumpridas
                      </p>
                    </div>

                    <div className="p-3.5 rounded-2xl border border-amber-100 dark:border-amber-900/40 bg-gradient-to-br from-purple-50/50 to-white dark:from-purple-950/20 dark:to-card">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-muted-foreground">
                          XP em Desafios
                        </span>
                        <Sparkles className="h-4 w-4 text-purple-600" />
                      </div>
                      <div className="text-2xl font-black mt-1.5 text-foreground">
                        {data.challengesSummary.totalXpEarned > 0
                          ? `${data.challengesSummary.totalXpEarned.toLocaleString('pt-BR')} XP`
                          : '—'}
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {data.challengesSummary.claimedCount} prêmio(s) resgatado(s)
                      </p>
                    </div>

                    <div className="p-3.5 rounded-2xl border border-amber-100 dark:border-amber-900/40 bg-gradient-to-br from-violet-50/50 to-white dark:from-violet-950/20 dark:to-card">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-muted-foreground">
                          XP no Período
                        </span>
                        <TrendingUp className="h-4 w-4 text-violet-600" />
                      </div>
                      <div className="text-2xl font-black mt-1.5 text-foreground">
                        {data.xpPeriodEarned > 0
                          ? `+${data.xpPeriodEarned.toLocaleString('pt-BR')} XP`
                          : '—'}
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        Histórico registrado
                      </p>
                    </div>
                  </div>

                  {data.challengesSummary.list.length > 0 && (
                    <div className="p-4 rounded-3xl border border-amber-100 dark:border-amber-900/40 bg-card space-y-2.5">
                      <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                        <Trophy className="h-3.5 w-3.5 text-amber-500" />
                        Lista de Desafios do Aluno
                      </span>
                      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {data.challengesSummary.list.map((ch) => (
                          <div
                            key={ch.id}
                            className="p-2.5 rounded-xl border border-amber-100 dark:border-amber-900/30 bg-amber-50/30 dark:bg-amber-950/10 flex items-center justify-between text-xs gap-2"
                          >
                            <div className="min-w-0">
                              <span className="font-bold text-foreground truncate block">
                                {ch.title}
                              </span>
                              <span className="text-[10px] text-muted-foreground">
                                Progresso: {ch.progress} / {ch.target_value}{' '}
                                {ch.unit_label || 'atividades'}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <Badge
                                className={
                                  ch.completed
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 text-[10px] font-bold'
                                    : 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 text-[10px] font-bold'
                                }
                              >
                                {ch.completed ? 'Concluído' : 'Em andamento'}
                              </Badge>
                              <Badge
                                variant="outline"
                                className="text-[10px] font-bold text-purple-700 border-purple-200"
                              >
                                +{ch.xp_reward} XP {ch.reward_claimed ? '✓' : ''}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Gráfico de Evolução de XP no Período */}
                  {data.xpEvolution && data.xpEvolution.length >= 2 && (
                    <div className="p-4 rounded-3xl border border-violet-100 dark:border-violet-900/40 bg-card space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                          <TrendingUp className="h-3.5 w-3.5 text-violet-600" />
                          Evolução Acumulada de XP
                        </span>
                        <Badge
                          variant="outline"
                          className="text-[10px] font-bold border-violet-200 text-violet-700"
                        >
                          {data.xpEvolution.length} lançamentos
                        </Badge>
                      </div>
                      <div className="h-36 w-full pt-1">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart
                            data={data.xpEvolution.map((e, idx) => ({
                              idx: idx + 1,
                              data: e.date.slice(5).replace('-', '/'),
                              xp: e.accumulated,
                              reason: e.reason,
                              amount: e.amount,
                            }))}
                            margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
                          >
                            <defs>
                              <linearGradient id="xpArea" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0} />
                              </linearGradient>
                            </defs>
                            <XAxis dataKey="data" stroke="#888888" fontSize={10} tickLine={false} />
                            <YAxis stroke="#888888" fontSize={10} tickLine={false} />
                            <Tooltip
                              content={({ active, payload }) => {
                                if (!active || !payload || !payload.length) return null
                                const item = payload[0].payload
                                return (
                                  <div className="rounded-xl border border-violet-200 bg-background/95 p-2 shadow-md text-xs backdrop-blur-xs">
                                    <p className="font-bold text-foreground">{item.reason}</p>
                                    <p className="text-violet-600 font-extrabold">
                                      {item.xp} XP total
                                    </p>
                                    <p className="text-emerald-600 font-semibold">
                                      +{item.amount} XP
                                    </p>
                                    <p className="text-[10px] text-muted-foreground">{item.data}</p>
                                  </div>
                                )
                              }}
                            />
                            <Area
                              type="monotone"
                              dataKey="xp"
                              stroke="#8b5cf6"
                              strokeWidth={2}
                              fillOpacity={1}
                              fill="url(#xpArea)"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Seção 2: Métricas do Typing Lab */}
              {sections.digitacao && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-muted-foreground">
                    <Keyboard className="h-3.5 w-3.5 text-violet-600" />
                    <span>Digitação no Typing Lab (Período: {period} dias)</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-muted-foreground">
                          Melhor WPM
                        </span>
                        <Zap className="h-3.5 w-3.5 text-violet-600" />
                      </div>
                      <div className="text-xl font-black mt-1.5 text-foreground">
                        {data.typingBestWpm !== null ? `${data.typingBestWpm} WPM` : '—'}
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5">Recorde histórico</p>
                    </div>

                    <div className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-muted-foreground">
                          WPM Médio
                        </span>
                        <TrendingUp className="h-3.5 w-3.5 text-indigo-600" />
                      </div>
                      <div className="text-xl font-black mt-1.5 text-foreground">
                        {data.typingAvgWpm !== null ? `${data.typingAvgWpm} WPM` : '—'}
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {data.typingTrendDelta !== null
                          ? `${data.typingTrendDelta > 0 ? '+' : ''}${data.typingTrendDelta} WPM nos últimos 7d`
                          : 'Ritmo médio'}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-muted-foreground">
                          Precisão Média
                        </span>
                        <Target className="h-3.5 w-3.5 text-emerald-600" />
                      </div>
                      <div className="text-xl font-black mt-1.5 text-emerald-600 dark:text-emerald-400">
                        {data.typingAvgAccuracy !== null ? `${data.typingAvgAccuracy}%` : '—'}
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {data.typingBestAccuracy !== null
                          ? `Pico: ${data.typingBestAccuracy}%`
                          : 'Acurácia'}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-muted-foreground">
                          Streak Lab
                        </span>
                        <Flame className="h-3.5 w-3.5 text-amber-500" />
                      </div>
                      <div className="text-xl font-black mt-1.5 text-foreground">
                        {data.typingStreakDays > 0 ? `${data.typingStreakDays} dias` : '—'}
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {data.typingTotalSessions} sessões ({data.typingMinutesPracticed} min)
                      </p>
                    </div>
                  </div>

                  {/* Linha extra de KPI da Meta de Digitação (Frente 3) */}
                  <div className="p-3 rounded-xl border border-violet-200/70 dark:border-violet-900/50 bg-violet-50/50 dark:bg-violet-950/20 flex items-center justify-between gap-2">
                    <div className="text-xs">
                      <strong className="text-foreground font-black">
                        Meta Personalizada de Digitação:
                      </strong>{' '}
                      {data.typingGoalTargetWpm ? (
                        <span className="text-muted-foreground">
                          Alvo de {data.typingGoalTargetWpm} WPM
                          {data.typingGoalTargetAccuracy
                            ? ` com ${data.typingGoalTargetAccuracy}% de precisão`
                            : ''}
                          {' · '}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Nenhuma meta definida · </span>
                      )}
                      <span
                        className={
                          data.typingGoalAchieved
                            ? 'text-emerald-600 font-bold'
                            : 'text-amber-600 font-bold'
                        }
                      >
                        {data.typingGoalAchieved ? '✓ Conquistada' : 'Em progresso'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Seção: Relatório de Competências do Aluno (Evolução Temporal & Recomendações) */}
              {sections.competencias && (
                <StudentCompetencyReportCard
                  studentId={resolvedUser?.id || studentId}
                  studentName={resolvedUser?.name || studentName}
                />
              )}

              {/* Seção 3: Gráfico Recharts de Evolução de Digitação */}
              {sections.evolucao && (
                <div className="p-4 rounded-3xl border border-violet-100 dark:border-violet-900/40 bg-card space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                      <TrendingUp className="h-3.5 w-3.5 text-violet-600" />
                      Evolução de Velocidade (WPM) ao Longo do Tempo
                    </span>
                    <Badge variant="outline" className="text-[10px] font-bold border-violet-200">
                      {chartData.length} sessões no período
                    </Badge>
                  </div>

                  {chartData.length >= 2 ? (
                    <div className="h-48 w-full pt-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={chartData}
                          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                        >
                          <defs>
                            <linearGradient id="violetArea" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                              <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0} />
                            </linearGradient>
                          </defs>
                          <XAxis dataKey="data" stroke="#888888" fontSize={10} tickLine={false} />
                          <YAxis stroke="#888888" fontSize={10} tickLine={false} />
                          <Tooltip
                            content={({ active, payload }) => {
                              if (!active || !payload || !payload.length) return null
                              const item = payload[0].payload
                              return (
                                <div className="rounded-xl border border-violet-200 bg-background/95 p-2 shadow-md text-xs backdrop-blur-xs">
                                  <p className="font-bold text-foreground">{item.licao}</p>
                                  <p className="text-violet-600 font-extrabold">{item.wpm} WPM</p>
                                  <p className="text-emerald-600 font-semibold">
                                    {item.accuracy}% Precisão
                                  </p>
                                  <p className="text-[10px] text-muted-foreground">{item.data}</p>
                                </div>
                              )
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="wpm"
                            stroke="#8b5cf6"
                            strokeWidth={2.5}
                            fillOpacity={1}
                            fill="url(#violetArea)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="p-6 text-center text-xs text-muted-foreground border border-dashed rounded-2xl bg-violet-50/30 dark:bg-violet-950/10">
                      Sessões insuficientes para traçar o gráfico no período de {period} dias.
                      Pratique mais exercícios no Typing Lab!
                    </div>
                  )}
                </div>
              )}

              {/* Seção 4: Simulados */}
              {sections.simulados && (
                <div className="p-4 rounded-3xl border border-violet-100 dark:border-violet-900/40 bg-card space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                      <HelpCircle className="h-3.5 w-3.5 text-emerald-600" />
                      Desempenho em Simulados & Questionários
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[10px] font-bold border-emerald-200 text-emerald-700"
                    >
                      {data.quizAttemptsCount} tentativa(s)
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40">
                      <span className="text-[10px] font-bold text-muted-foreground block">
                        Média Geral
                      </span>
                      <span className="text-xl font-black text-emerald-700 dark:text-emerald-400 mt-1 block">
                        {data.quizAverageScore !== null ? `${data.quizAverageScore}%` : '—'}
                      </span>
                    </div>
                    <div className="p-3 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40">
                      <span className="text-[10px] font-bold text-muted-foreground block">
                        Melhor Nota
                      </span>
                      <span className="text-xl font-black text-emerald-700 dark:text-emerald-400 mt-1 block">
                        {data.quizBestScore !== null ? `${data.quizBestScore}%` : '—'}
                      </span>
                    </div>
                    <div className="p-3 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40">
                      <span className="text-[10px] font-bold text-muted-foreground block">
                        Status
                      </span>
                      <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 mt-2 block">
                        {data.quizAttemptsCount > 0
                          ? data.quizAverageScore && data.quizAverageScore >= 70
                            ? 'Aproveitamento Excelente'
                            : 'Em desenvolvimento'
                          : 'Nenhum simulado'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Seção 4.5: Engajamento Comunitário & Pedagógico */}
              {sections.engajamento && data.communityEngagementScore && (
                <div className="p-4 rounded-3xl border border-violet-100 dark:border-violet-900/40 bg-card space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                      Engajamento Comunitário & Presença Pedagógica
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[10px] font-bold border-violet-200 text-violet-700 dark:text-violet-300"
                    >
                      {data.communityEngagementScore.total} pts ·{' '}
                      {data.communityEngagementScore.level}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    <div className="p-2.5 rounded-xl border border-border/60 bg-muted/20">
                      <span className="text-[10px] text-muted-foreground font-bold block">
                        Tópicos Fórum
                      </span>
                      <span className="text-base font-black text-foreground mt-0.5 block">
                        {data.communityEngagementScore.breakdown.forumThreads}
                      </span>
                      <span className="text-[9px] text-muted-foreground block">
                        {data.communityEngagementScore.breakdown.forumThreads * 15} pts
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl border border-border/60 bg-muted/20">
                      <span className="text-[10px] text-muted-foreground font-bold block">
                        Votos Enquetes
                      </span>
                      <span className="text-base font-black text-foreground mt-0.5 block">
                        {data.communityEngagementScore.breakdown.pollVotes}
                      </span>
                      <span className="text-[9px] text-muted-foreground block">
                        {data.communityEngagementScore.breakdown.pollVotes * 5} pts
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl border border-border/60 bg-muted/20">
                      <span className="text-[10px] text-muted-foreground font-bold block">
                        Vídeo Feedbacks
                      </span>
                      <span className="text-base font-black text-foreground mt-0.5 block">
                        {data.communityEngagementScore.breakdown.videoFeedbacks}
                      </span>
                      <span className="text-[9px] text-muted-foreground block">
                        {data.communityEngagementScore.breakdown.videoFeedbacks * 10} pts
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl border border-border/60 bg-muted/20">
                      <span className="text-[10px] text-muted-foreground font-bold block">
                        Flashcards
                      </span>
                      <span className="text-base font-black text-foreground mt-0.5 block">
                        {data.communityEngagementScore.breakdown.flashcardsCount}
                      </span>
                      <span className="text-[9px] text-muted-foreground block">
                        {data.communityEngagementScore.breakdown.flashcardsCount * 10} pts
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl border border-border/60 bg-muted/20">
                      <span className="text-[10px] text-muted-foreground font-bold block">
                        Certificados
                      </span>
                      <span className="text-base font-black text-foreground mt-0.5 block">
                        {data.communityEngagementScore.breakdown.certificatesCount}
                      </span>
                      <span className="text-[9px] text-muted-foreground block">
                        {data.communityEngagementScore.breakdown.certificatesCount * 50} pts
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl border border-border/60 bg-muted/20">
                      <span className="text-[10px] text-muted-foreground font-bold block">
                        Presença
                      </span>
                      <span className="text-base font-black text-foreground mt-0.5 block">
                        {data.communityEngagementScore.breakdown.attendanceCount}
                      </span>
                      <span className="text-[9px] text-muted-foreground block">
                        {data.communityEngagementScore.breakdown.attendanceCount * 25} pts
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl border border-border/60 bg-muted/20">
                      <span className="text-[10px] text-muted-foreground font-bold block">
                        Typing Lab
                      </span>
                      <span className="text-base font-black text-foreground mt-0.5 block">
                        {data.communityEngagementScore.breakdown.typingSessionsCount}
                      </span>
                      <span className="text-[9px] text-muted-foreground block">
                        {data.communityEngagementScore.breakdown.typingSessionsCount * 8} pts
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl border border-border/60 bg-muted/20">
                      <span className="text-[10px] text-muted-foreground font-bold block">
                        Downloads
                      </span>
                      <span className="text-base font-black text-foreground mt-0.5 block">
                        {data.communityEngagementScore.breakdown.materialsDownloadedCount}
                      </span>
                      <span className="text-[9px] text-muted-foreground block">
                        {data.communityEngagementScore.breakdown.materialsDownloadedCount * 6} pts
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl border border-border/60 bg-muted/20">
                      <span className="text-[10px] text-muted-foreground font-bold block">
                        Feed Posts
                      </span>
                      <span className="text-base font-black text-foreground mt-0.5 block">
                        {data.communityEngagementScore.breakdown.feedPosts}
                      </span>
                      <span className="text-[9px] text-muted-foreground block">
                        {data.communityEngagementScore.breakdown.feedPosts * 12} pts
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl border border-border/60 bg-muted/20">
                      <span className="text-[10px] text-muted-foreground font-bold block">
                        Mood Diário
                      </span>
                      <span className="text-base font-black text-foreground mt-0.5 block">
                        {data.communityEngagementScore.breakdown.moodEntries}
                      </span>
                      <span className="text-[9px] text-muted-foreground block">
                        {data.communityEngagementScore.breakdown.moodEntries * 4} pts
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl border border-border/60 bg-muted/20">
                      <span className="text-[10px] text-muted-foreground font-bold block">
                        Avaliações Cursos
                      </span>
                      <span className="text-base font-black text-foreground mt-0.5 block">
                        {data.communityEngagementScore.breakdown.courseReviewsCount || 0}
                      </span>
                      <span className="text-[9px] text-muted-foreground block">
                        {(data.communityEngagementScore.breakdown.courseReviewsCount || 0) * 20} pts
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl border border-border/60 bg-muted/20">
                      <span className="text-[10px] text-muted-foreground font-bold block">
                        Tarefas & Lições
                      </span>
                      <span className="text-base font-black text-foreground mt-0.5 block">
                        {data.communityEngagementScore.breakdown.lessonSubmissionsCount || 0}
                      </span>
                      <span className="text-[9px] text-muted-foreground block">
                        {(data.communityEngagementScore.breakdown.lessonSubmissionsCount || 0) * 15}{' '}
                        pts
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Seção 5: Metas com Evidências */}
              {sections.metas && data.goals.length > 0 && (
                <div className="p-4 rounded-3xl border border-violet-100 dark:border-violet-900/40 bg-card space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-violet-600" />
                      Metas da Jornada ({data.completedGoals} de {data.totalGoals} concluídas)
                    </span>
                  </div>

                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {data.goals.map((g) => {
                      const isDone = g.status === 'concluida' || g.status === 'validada'
                      return (
                        <div
                          key={g.id}
                          className="p-2.5 rounded-xl border border-violet-100 dark:border-violet-900/30 bg-muted/20 flex items-center justify-between text-xs gap-2"
                        >
                          <span className="font-bold text-foreground truncate">{g.title}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            <Badge
                              className={
                                isDone
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 text-[10px] font-bold'
                                  : 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 text-[10px] font-bold'
                              }
                            >
                              {isDone ? 'Concluída' : 'Em andamento'}
                            </Badge>
                            {(g.evidence_text || g.evidence_url) && (
                              <Badge
                                variant="outline"
                                className="text-[9px] text-violet-600 border-violet-200"
                              >
                                Evidência anexada
                              </Badge>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Seção 5.5: Certificações Externas (Frente 1 & 4) */}
              {sections.certificacoes &&
                data.certificationsList &&
                data.certificationsList.length > 0 && (
                  <div className="p-4 rounded-3xl border border-violet-100 dark:border-violet-900/40 bg-card space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                        <Award className="h-3.5 w-3.5 text-violet-600" />
                        Certificações Externas ({data.externalCertificationsCount})
                      </span>
                      <Badge
                        variant="outline"
                        className="text-[10px] border-violet-200 text-violet-700"
                      >
                        {data.totalWorkloadHoursCertifications}h acumuladas
                      </Badge>
                    </div>

                    <div className="space-y-2">
                      {data.certificationsList.map((cert) => (
                        <div
                          key={cert.id}
                          className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl border border-violet-100 bg-violet-50/40 dark:border-violet-900/40 dark:bg-violet-950/20"
                        >
                          <div className="min-w-0">
                            <strong className="block truncate text-xs font-black text-foreground">
                              {cert.title}
                            </strong>
                            <span className="text-[10px] text-muted-foreground">
                              {cert.issuer} · {cert.issue_date || 'sem data'} ·{' '}
                              {cert.workload_hours > 0 ? `${cert.workload_hours}h` : '—'}
                            </span>
                          </div>
                          {cert.credential_url ? (
                            <a
                              href={cert.credential_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] font-bold text-violet-600 hover:underline"
                            >
                              Ver Credencial ↗
                            </a>
                          ) : (
                            <span className="text-[10px] text-muted-foreground">Sem URL</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* Seção 6: Badges Conquistados */}
              {sections.badges && data.badges.length > 0 && (
                <div className="p-4 rounded-3xl border border-violet-100 dark:border-violet-900/40 bg-card space-y-3">
                  <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                    <Award className="h-3.5 w-3.5 text-purple-600" />
                    Badges & Conquistas ({data.badges.length})
                  </span>

                  <div className="flex flex-wrap gap-2">
                    {data.badges.map((b) => (
                      <div
                        key={b.id}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-violet-200/70 bg-violet-50/50 dark:bg-violet-950/30 text-xs font-bold text-foreground"
                      >
                        <span>{b.icon}</span>
                        <span>{b.name}</span>
                        {b.earned_at && (
                          <span className="text-[10px] text-muted-foreground ml-1">
                            ({b.earned_at.slice(0, 10)})
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
