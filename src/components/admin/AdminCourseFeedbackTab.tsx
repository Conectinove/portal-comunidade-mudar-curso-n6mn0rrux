import React, { useState, useEffect, useMemo } from 'react'
import {
  Star,
  MessageSquare,
  AlertTriangle,
  Download,
  Filter,
  Search,
  BookOpen,
  Trash2,
  ExternalLink,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  getAllCourseFeedbacks,
  deleteCourseFeedback,
  type CourseFeedbackRecord,
} from '@/services/courseFeedbackService'
import { toast } from 'sonner'

export function AdminCourseFeedbackTab() {
  const [feedbacks, setFeedbacks] = useState<CourseFeedbackRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [ratingFilter, setRatingFilter] = useState<
    'all' | 'low' | 'high' | '5' | '4' | '3' | '2' | '1'
  >('all')
  const [selectedCourse, setSelectedCourse] = useState<string>('all')

  const loadData = async () => {
    setLoading(true)
    try {
      const data = await getAllCourseFeedbacks()
      setFeedbacks(data)
    } catch {
      toast.error('Erro ao carregar avaliações.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  // Lista única de cursos presentes nos feedbacks
  const uniqueCourses = useMemo(() => {
    const map = new Map<string, string>()
    for (const f of feedbacks) {
      if (f.course) {
        const title = f.expand?.course?.title || f.expand?.course?.name || f.course
        map.set(f.course, title)
      }
    }
    return Array.from(map.entries()).map(([id, title]) => ({ id, title }))
  }, [feedbacks])

  // Filtragem
  const filteredFeedbacks = useMemo(() => {
    return feedbacks.filter((f) => {
      // Filtro de nota
      if (ratingFilter === 'low' && f.rating > 2) return false
      if (ratingFilter === 'high' && f.rating < 4) return false
      if (['1', '2', '3', '4', '5'].includes(ratingFilter) && f.rating !== Number(ratingFilter))
        return false

      // Filtro de curso
      if (selectedCourse !== 'all' && f.course !== selectedCourse) return false

      // Filtro de busca textual
      if (search.trim()) {
        const term = search.toLowerCase()
        const userMatch =
          f.expand?.user?.name?.toLowerCase().includes(term) ||
          f.expand?.user?.email?.toLowerCase().includes(term)
        const commentMatch = f.comment?.toLowerCase().includes(term)
        const courseMatch = (f.expand?.course?.title || '').toLowerCase().includes(term)
        const moduloMatch = (f.modulo || '').toLowerCase().includes(term)
        if (!userMatch && !commentMatch && !courseMatch && !moduloMatch) return false
      }

      return true
    })
  }, [feedbacks, ratingFilter, selectedCourse, search])

  // Métricas agregadas
  const metrics = useMemo(() => {
    const total = feedbacks.length
    if (total === 0) {
      return { total: 0, average: 5.0, lowCount: 0, highCount: 0 }
    }
    let sum = 0
    let low = 0
    let high = 0
    for (const f of feedbacks) {
      sum += f.rating
      if (f.rating <= 2) low += 1
      if (f.rating >= 4) high += 1
    }
    return {
      total,
      average: Number((sum / total).toFixed(1)),
      lowCount: low,
      highCount: high,
    }
  }, [feedbacks])

  // Exclusão de feedback
  const handleDelete = async (id: string) => {
    if (!confirm('Deseja realmente remover esta avaliação?')) return
    const ok = await deleteCourseFeedback(id)
    if (ok) {
      toast.success('Avaliação removida com sucesso.')
      setFeedbacks((prev) => prev.filter((item) => item.id !== id))
    } else {
      toast.error('Erro ao excluir avaliação.')
    }
  }

  // Exportação CSV
  const handleExportCsv = () => {
    if (feedbacks.length === 0) {
      toast.info('Não há avaliações para exportar.')
      return
    }

    const headers = ['ID', 'Data', 'Curso', 'Aluno', 'E-mail', 'Nota', 'Módulo', 'Comentário']
    const rows = filteredFeedbacks.map((f) => [
      `"${f.id}"`,
      `"${new Date(f.created).toLocaleDateString('pt-BR')}"`,
      `"${(f.expand?.course?.title || f.course).replace(/"/g, '""')}"`,
      `"${(f.expand?.user?.name || '').replace(/"/g, '""')}"`,
      `"${(f.expand?.user?.email || '').replace(/"/g, '""')}"`,
      f.rating,
      `"${(f.modulo || '').replace(/"/g, '""')}"`,
      `"${(f.comment || '').replace(/"/g, '""')}"`,
    ])

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `feedbacks_cursos_${new Date().toISOString().split('T')[0]}.csv`
    link.click()
    URL.revokeObjectURL(url)
    toast.success('Relatório CSV exportado com sucesso!')
  }

  return (
    <div className="space-y-6">
      {/* Header do Painel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
            <Sparkles className="h-3.5 w-3.5 text-pink-500" />
            <span>Qualidade & Pedagogia</span>
          </div>
          <h2 className="mt-1 text-2xl font-black text-slate-900 dark:text-white font-display">
            Feedback e Avaliações de Cursos
          </h2>
          <p className="text-xs text-muted-foreground">
            Acompanhe a satisfação dos alunos, alertas de notas baixas e opiniões reais sobre as
            aulas.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={handleExportCsv}
            size="sm"
            variant="outline"
            className="rounded-xl border-violet-200 text-xs font-bold gap-1.5 hover:bg-violet-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exportar CSV</span>
          </Button>
          <Button
            onClick={() => void loadData()}
            size="sm"
            className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold shadow-xs"
          >
            Atualizar
          </Button>
        </div>
      </div>

      {/* Cartões de KPI no Topo */}
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        <div className="rounded-2xl border border-violet-100 bg-white p-4 shadow-xs dark:border-violet-900 dark:bg-card">
          <span className="text-[11px] font-bold text-muted-foreground uppercase">
            Total de Avaliações
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {metrics.total}
            </span>
            <span className="text-xs text-violet-600 font-bold">100% reais</span>
          </div>
        </div>

        <div className="rounded-2xl border border-violet-100 bg-white p-4 shadow-xs dark:border-violet-900 dark:bg-card">
          <span className="text-[11px] font-bold text-muted-foreground uppercase">
            Média Geral do Portal
          </span>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {metrics.average.toFixed(1)}
            </span>
            <div className="flex">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`h-3.5 w-3.5 ${
                    s <= Math.round(metrics.average)
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-slate-200 dark:text-slate-800'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-violet-100 bg-white p-4 shadow-xs dark:border-violet-900 dark:bg-card">
          <span className="text-[11px] font-bold text-muted-foreground uppercase">
            Altamente Recomendados
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
              {metrics.highCount}
            </span>
            <span className="text-xs text-muted-foreground font-bold">notas 4 ou 5</span>
          </div>
        </div>

        {/* Alerta de Notas Baixas em Destaque */}
        <div
          className={`rounded-2xl border p-4 shadow-xs ${
            metrics.lowCount > 0
              ? 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30'
              : 'border-violet-100 bg-white dark:border-violet-900 dark:bg-card'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <AlertTriangle
              className={`h-3.5 w-3.5 ${metrics.lowCount > 0 ? 'text-amber-600' : 'text-slate-400'}`}
            />
            <span className="text-[11px] font-bold text-muted-foreground uppercase">
              Alerta de Atenção
            </span>
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`text-2xl font-black ${metrics.lowCount > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-slate-900'}`}
            >
              {metrics.lowCount}
            </span>
            <span className="text-xs text-muted-foreground font-bold">notas ≤ 2</span>
          </div>
        </div>
      </div>

      {/* Barra de Filtros e Busca */}
      <div className="rounded-2xl border border-violet-100 bg-white p-4 shadow-xs dark:border-violet-900 dark:bg-card flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por aluno, comentário ou curso..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 rounded-xl border-violet-200 text-xs focus:ring-violet-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Seletor de Curso */}
          <Select value={selectedCourse} onValueChange={setSelectedCourse}>
            <SelectTrigger className="w-full md:w-56 rounded-xl border-violet-200 text-xs">
              <SelectValue placeholder="Todos os Cursos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Cursos</SelectItem>
              {uniqueCourses.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Seletor de Nota */}
          <Select value={ratingFilter} onValueChange={(val: any) => setRatingFilter(val)}>
            <SelectTrigger className="w-full md:w-44 rounded-xl border-violet-200 text-xs">
              <SelectValue placeholder="Filtrar por Nota" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as notas</SelectItem>
              <SelectItem value="low">⚠️ Críticas (≤ 2 estrelas)</SelectItem>
              <SelectItem value="high">🌟 Excelentes (4 e 5)</SelectItem>
              <SelectItem value="5">5 estrelas</SelectItem>
              <SelectItem value="4">4 estrelas</SelectItem>
              <SelectItem value="3">3 estrelas</SelectItem>
              <SelectItem value="2">2 estrelas</SelectItem>
              <SelectItem value="1">1 estrela</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Lista de Avaliações */}
      {loading ? (
        <div className="p-12 text-center text-xs text-muted-foreground">
          Carregando avaliações pedagógicas...
        </div>
      ) : filteredFeedbacks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-violet-200 p-12 text-center dark:border-violet-800">
          <MessageSquare className="mx-auto h-8 w-8 text-violet-400 opacity-60 mb-2" />
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Nenhuma avaliação encontrada com os filtros selecionados.
          </h4>
          <p className="text-xs text-muted-foreground mt-1">
            Tente limpar a busca ou mudar os filtros de nota e curso.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredFeedbacks.map((item) => {
            const courseTitle =
              item.expand?.course?.title || item.expand?.course?.name || 'Curso MudarCurso'
            const userName = item.expand?.user?.name || 'Aluno'
            const userEmail = item.expand?.user?.email || ''
            const isCritical = item.rating <= 2

            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 sm:p-5 transition shadow-2xs ${
                  isCritical
                    ? 'border-amber-300 bg-amber-50/40 dark:border-amber-900/60 dark:bg-amber-950/20'
                    : 'border-violet-100 bg-white dark:border-violet-900/50 dark:bg-card'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-black text-violet-950 dark:text-white">
                        {courseTitle}
                      </span>
                      {item.modulo && (
                        <Badge
                          variant="outline"
                          className="text-[10px] border-violet-200 text-violet-700 dark:text-violet-300"
                        >
                          {item.modulo}
                        </Badge>
                      )}
                      {isCritical && (
                        <Badge variant="destructive" className="text-[10px] gap-1 font-bold">
                          <AlertTriangle className="h-3 w-3" />
                          Nota Baixa (Atenção)
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <strong className="text-slate-700 dark:text-slate-300">{userName}</strong>
                      {userEmail && <span>· {userEmail}</span>}
                      <span>· {new Date(item.created).toLocaleDateString('pt-BR')}</span>
                    </div>
                  </div>

                  {/* Estrelas e Ação de Deletar */}
                  <div className="flex items-center gap-3 self-end sm:self-auto">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`h-4 w-4 ${
                            s <= item.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-200 dark:text-slate-800'
                          }`}
                        />
                      ))}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => void handleDelete(item.id)}
                      className="h-8 w-8 text-muted-foreground hover:text-red-600 rounded-lg"
                      title="Excluir avaliação"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Comentário do Aluno */}
                {item.comment ? (
                  <p className="mt-3 text-xs sm:text-sm text-slate-700 dark:text-slate-200 bg-white/70 dark:bg-zinc-900/60 p-3 rounded-xl border border-violet-100/60 dark:border-violet-900/40 leading-relaxed font-medium italic">
                    "{item.comment}"
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-muted-foreground italic">
                    O aluno deixou apenas a nota em estrelas sem comentário em texto.
                  </p>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
