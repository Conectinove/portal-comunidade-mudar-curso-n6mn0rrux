import React, { useState, useEffect } from 'react'
import {
  Compass,
  Sparkles,
  BookOpen,
  CheckCircle2,
  Clock,
  ArrowRight,
  TrendingUp,
  Layers,
  Award,
  ChevronRight,
  AlertCircle,
  GraduationCap,
  PlayCircle,
  RotateCcw,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { Surface, PageHeader, LoadingState } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { useAuth } from '@/contexts/AuthContext'
import { TrackMilestonesProgressBar } from '@/components/classroom/TrackMilestonesProgressBar'
import { TrackChallengesSection } from '@/components/classroom/TrackChallengesSection'
import { LearningTracksView } from '@/components/classroom/LearningTracksView'
import {
  getLearningTracksWithProgress,
  getRealLearningTracksStats,
  type LearningTrackWithCourses as LearningTrackWithProgress,
} from '@/services/learningTracksService'

export default function TrilhasAprendizado() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [activeMainMode, setActiveMainMode] = useState<'manager' | 'progress'>('manager')
  const [tracks, setTracks] = useState<LearningTrackWithProgress[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null)
  const [realStats, setRealStats] = useState<{
    totalCourses: number
    totalTracks: number
    totalCategories: number
    aiGeneratedTracks: number
    inProgressTracks: number
    completedTracks: number
  }>({
    totalCourses: 0,
    totalTracks: 0,
    totalCategories: 0,
    aiGeneratedTracks: 0,
    inProgressTracks: 0,
    completedTracks: 0,
  })

  const loadTracks = React.useCallback(async () => {
    try {
      const [data, statsData] = await Promise.all([
        getLearningTracksWithProgress(user?.id),
        getRealLearningTracksStats().catch((err) => {
          console.warn('Falha silenciosa ao obter estatísticas reais em TrilhasAprendizado:', err)
          return {
            totalCourses: 0,
            totalTracks: 0,
            totalCategories: 0,
            aiGeneratedTracks: 0,
            inProgressTracks: 0,
            completedTracks: 0,
          }
        }),
      ])
      setTracks(data)
      setRealStats(statsData)
      if (data.length > 0 && !selectedTrackId) {
        setSelectedTrackId(data[0].id)
      }
    } catch (err) {
      console.error('Erro ao carregar trilhas:', err)
      toast.error('Não foi possível carregar as trilhas de aprendizado.')
    } finally {
      setLoading(false)
    }
  }, [user?.id, selectedTrackId])

  useEffect(() => {
    setLoading(true)
    void loadTracks()
  }, [loadTracks])

  const selectedTrack = tracks.find((t) => t.id === selectedTrackId) || tracks[0] || null

  if (loading) {
    return <LoadingState label="Carregando suas trilhas de aprendizado..." />
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        eyebrow="JORNADA PEDAGÓGICA & CURADORIA IA"
        title="Trilhas de Aprendizado"
        description="Crie trilhas inteligentes com IA, gerencie suas formações salvas e acelere sua evolução com templates oficiais e acompanhamento de progresso."
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center rounded-xl bg-violet-100/70 dark:bg-violet-950/60 p-1 border border-violet-200 dark:border-violet-800">
              <Button
                size="sm"
                variant={activeMainMode === 'manager' ? 'default' : 'ghost'}
                onClick={() => setActiveMainMode('manager')}
                className={`h-7 px-3 text-xs font-bold rounded-lg ${
                  activeMainMode === 'manager' ? 'bg-violet-600 text-white' : 'text-foreground'
                }`}
              >
                <Sparkles className="mr-1 h-3.5 w-3.5" />
                Criador & Trilhas
              </Button>
              <Button
                size="sm"
                variant={activeMainMode === 'progress' ? 'default' : 'ghost'}
                onClick={() => setActiveMainMode('progress')}
                className={`h-7 px-3 text-xs font-bold rounded-lg ${
                  activeMainMode === 'progress' ? 'bg-violet-600 text-white' : 'text-foreground'
                }`}
              >
                <Compass className="mr-1 h-3.5 w-3.5" />
                Progresso Guiado
              </Button>
            </div>
            <Link to="/comunidade/sala-de-aula">
              <Button
                variant="outline"
                className="rounded-full text-xs font-bold border-violet-200"
              >
                <GraduationCap className="mr-1.5 h-4 w-4 text-violet-600" />
                Catálogo
              </Button>
            </Link>
          </div>
        }
      />

      {/* Cards de Estatísticas Consolidadas do Topo (Dados Reais do Banco) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Surface className="p-3.5 rounded-2xl border border-violet-200/80 dark:border-violet-900/50 bg-gradient-to-br from-violet-50/50 to-transparent dark:from-violet-950/30 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white font-black shrink-0 shadow-xs">
            <Layers className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-muted-foreground block truncate">
              Total de Trilhas
            </span>
            <div className="text-lg sm:text-xl font-black text-foreground">
              {realStats.totalTracks}
            </div>
          </div>
        </Surface>

        <Surface className="p-3.5 rounded-2xl border border-amber-200/80 dark:border-amber-900/50 bg-gradient-to-br from-amber-50/50 to-transparent dark:from-amber-950/30 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-white font-black shrink-0 shadow-xs">
            <Clock className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-muted-foreground block truncate">
              Em Progresso
            </span>
            <div className="text-lg sm:text-xl font-black text-amber-700 dark:text-amber-300">
              {realStats.inProgressTracks}
            </div>
          </div>
        </Surface>

        <Surface className="p-3.5 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/50 bg-gradient-to-br from-emerald-50/50 to-transparent dark:from-emerald-950/30 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white font-black shrink-0 shadow-xs">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-muted-foreground block truncate">
              Concluídas
            </span>
            <div className="text-lg sm:text-xl font-black text-emerald-700 dark:text-emerald-300">
              {realStats.completedTracks}
            </div>
          </div>
        </Surface>

        <Surface className="p-3.5 rounded-2xl border border-purple-200/80 dark:border-purple-900/50 bg-gradient-to-br from-purple-50/50 to-transparent dark:from-purple-950/30 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600 text-white font-black shrink-0 shadow-xs">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-muted-foreground block truncate">
              Geradas com IA
            </span>
            <div className="text-lg sm:text-xl font-black text-purple-700 dark:text-purple-300">
              {realStats.aiGeneratedTracks}
            </div>
          </div>
        </Surface>
      </div>

      {activeMainMode === 'manager' ? (
        <LearningTracksView
          onSelectCourse={(courseId) => navigate(`/comunidade/curso/${courseId}`)}
        />
      ) : tracks.length === 0 ? (
        <div className="p-8 text-center border rounded-2xl bg-card space-y-3">
          <Compass className="mx-auto h-10 w-10 text-violet-500" />
          <h3 className="text-base font-bold text-foreground">
            Nenhuma trilha com progresso ativo
          </h3>
          <p className="text-xs text-muted-foreground">
            Crie sua primeira trilha com inteligência artificial para acompanhar o progresso aula a
            aula.
          </p>
          <Button
            onClick={() => setActiveMainMode('manager')}
            className="gradient-button rounded-full text-xs font-bold"
          >
            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            Criar Trilha Agora
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Coluna Esquerda: Listagem de Trilhas Disponíveis */}
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-violet-600" />
                Trilhas Disponíveis ({tracks.length})
              </h3>
            </div>

            <div className="space-y-2.5">
              {tracks.map((track) => {
                const isSelected = selectedTrack?.id === track.id
                const trackColor = track.color || '#8B5CF6'

                return (
                  <Surface
                    key={track.id}
                    onClick={() => setSelectedTrackId(track.id)}
                    className={`p-4 cursor-pointer transition border rounded-2xl relative overflow-hidden ${
                      isSelected
                        ? 'border-violet-500 shadow-md ring-2 ring-violet-500/20 bg-violet-50/20 dark:bg-violet-950/20'
                        : 'border-border/60 hover:border-violet-300 dark:hover:border-violet-800'
                    }`}
                  >
                    <div
                      className="absolute top-0 left-0 w-1.5 h-full"
                      style={{ backgroundColor: trackColor }}
                    />

                    <div className="pl-1.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <h4 className="text-sm font-black text-foreground truncate">
                            {track.title}
                          </h4>
                          <p className="text-[11px] text-muted-foreground line-clamp-1">
                            {track.description || 'Trilha oficial MudarCurso'}
                          </p>
                        </div>
                        <Badge
                          variant="secondary"
                          className="text-[10px] shrink-0 font-bold"
                          style={{ color: trackColor }}
                        >
                          {track.coursesCount} {track.coursesCount === 1 ? 'curso' : 'cursos'}
                        </Badge>
                      </div>

                      {/* Progresso da Trilha */}
                      <div className="space-y-1 pt-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-muted-foreground">Progresso</span>
                          <span className="font-black text-foreground">
                            {track.progressPercent}%
                          </span>
                        </div>
                        <Progress value={track.progressPercent} className="h-1.5" />
                      </div>

                      {track.progressPercent === 100 && (
                        <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 pt-0.5">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Trilha concluída com êxito!</span>
                        </div>
                      )}
                    </div>
                  </Surface>
                )
              })}
            </div>
          </div>

          {/* Coluna Direita: Detalhe da Trilha Selecionada */}
          <div className="lg:col-span-8 space-y-5">
            {selectedTrack ? (
              <div className="space-y-5">
                {/* Header do Card de Detalhe */}
                <Surface className="p-6 rounded-3xl border-violet-100 dark:border-violet-900/40 relative overflow-hidden bg-gradient-to-br from-violet-500/5 via-background to-transparent">
                  <div
                    className="absolute -top-12 -right-12 w-48 h-48 rounded-full blur-3xl opacity-20 pointer-events-none"
                    style={{ backgroundColor: selectedTrack.color || '#8B5CF6' }}
                  />

                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-sm"
                          style={{ backgroundColor: selectedTrack.color || '#8B5CF6' }}
                        >
                          <Compass className="h-5 w-5" />
                        </span>
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-violet-600 dark:text-violet-400 block">
                            TRILHA EM DESTAQUE
                          </span>
                          <h2 className="text-xl font-black text-foreground">
                            {selectedTrack.title}
                          </h2>
                        </div>
                      </div>

                      <Badge
                        className="rounded-full px-3 py-1 font-bold text-xs"
                        style={{
                          backgroundColor: `${selectedTrack.color || '#8B5CF6'}15`,
                          color: selectedTrack.color || '#8B5CF6',
                          borderColor: `${selectedTrack.color || '#8B5CF6'}40`,
                        }}
                      >
                        {selectedTrack.coursesCount} cursos na formação
                      </Badge>
                    </div>

                    {selectedTrack.description && (
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {selectedTrack.description}
                      </p>
                    )}

                    {/* Barra de Progresso Geral da Trilha */}
                    <div className="rounded-2xl bg-white/70 dark:bg-white/5 border border-border/60 p-4 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-foreground flex items-center gap-1.5">
                          <TrendingUp className="h-4 w-4 text-violet-600" />
                          Progresso Geral da Trilha
                        </span>
                        <span className="font-black text-violet-600 text-sm">
                          {selectedTrack.progressPercent}% Concluído
                        </span>
                      </div>

                      <TrackMilestonesProgressBar
                        progressPercent={selectedTrack.progressPercent}
                        milestones={selectedTrack.milestones}
                        trackTitle={selectedTrack.title}
                        trackId={selectedTrack.id}
                        onRewardClaimed={() => {
                          void loadTracks()
                        }}
                      />

                      <p className="text-[11px] text-muted-foreground pt-1">
                        O progresso é calculado ponderando a conclusão das aulas de cada curso
                        integrante. Conquiste os marcos em 25%, 50%, 75% e 100% para liberar XP e
                        insígnias!
                      </p>
                    </div>

                    {/* Desafios de Gamificação da Trilha */}
                    <TrackChallengesSection
                      trackId={selectedTrack.id}
                      trackTitle={selectedTrack.title}
                      trackProgressPercent={selectedTrack.progressPercent}
                      completedLessonsCount={selectedTrack.completedLessons}
                      completedCoursesCount={
                        (selectedTrack.courses || []).filter((c) => c.progress_percent === 100)
                          .length
                      }
                      quizBestScore={82}
                      typingBestWpm={45}
                      onRewardClaimed={() => {
                        void loadTracks()
                      }}
                    />

                    {/* Próximo Curso Recomendado */}
                    {selectedTrack.nextCourse ? (
                      <div className="rounded-2xl border border-violet-200 bg-violet-50/60 dark:bg-violet-950/30 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="space-y-0.5">
                          <span className="text-[10px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1">
                            <Sparkles className="h-3 w-3" />
                            Próximo Passo Recomendado
                          </span>
                          <h4 className="text-sm font-black text-foreground">
                            {selectedTrack.nextCourse.course_title}
                          </h4>
                          <p className="text-xs text-muted-foreground">
                            {selectedTrack.nextCourse.completed_lessons} de{' '}
                            {selectedTrack.nextCourse.total_lessons} aulas concluídas (
                            {selectedTrack.nextCourse.progress_percent}%)
                          </p>
                        </div>

                        <Link to={`/comunidade/curso/${selectedTrack.nextCourse.course_id}`}>
                          <Button
                            size="sm"
                            className="gradient-button rounded-xl text-xs font-bold gap-1.5"
                          >
                            <PlayCircle className="h-4 w-4" />
                            <span>Continuar Curso</span>
                          </Button>
                        </Link>
                      </div>
                    ) : (
                      selectedTrack.coursesCount > 0 &&
                      selectedTrack.progressPercent === 100 && (
                        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 dark:bg-emerald-950/30 p-4 flex items-center gap-3">
                          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                          <div>
                            <h4 className="text-sm font-black text-emerald-900 dark:text-emerald-200">
                              Parabéns! Você concluiu todos os cursos desta trilha.
                            </h4>
                            <p className="text-xs text-emerald-700 dark:text-emerald-300">
                              Acesse a aba de Certificados para visualizar suas emissões oficiais.
                            </p>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </Surface>

                {/* Grade de Cursos na Ordem Pedagógica */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5 text-violet-600" />
                      Cursos em Sequência ({selectedTrack.courses.length})
                    </h3>
                  </div>

                  {selectedTrack.courses.length === 0 ? (
                    <Surface className="p-8 text-center space-y-2">
                      <p className="text-xs text-muted-foreground">
                        Esta trilha ainda não possui cursos vinculados pela coordenação.
                      </p>
                    </Surface>
                  ) : (
                    <div className="space-y-3">
                      {selectedTrack.courses.map((item, index) => {
                        const isCompleted = item.progress_percent === 100
                        const isNext = selectedTrack.nextCourse?.course_id === item.course_id

                        return (
                          <Surface
                            key={item.id}
                            className={`p-4 rounded-2xl transition border ${
                              isNext
                                ? 'border-violet-400 bg-violet-50/20 dark:bg-violet-950/20'
                                : 'border-border/60'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="flex items-start gap-3 min-w-0">
                                <div
                                  className={`flex h-8 w-8 items-center justify-center rounded-xl font-black text-xs shrink-0 ${
                                    isCompleted
                                      ? 'bg-emerald-600 text-white'
                                      : isNext
                                        ? 'bg-violet-600 text-white'
                                        : 'bg-muted text-muted-foreground'
                                  }`}
                                >
                                  {isCompleted ? <CheckCircle2 className="h-4 w-4" /> : index + 1}
                                </div>

                                <div className="space-y-1 min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h4 className="text-sm font-black text-foreground truncate">
                                      {item.course_title}
                                    </h4>
                                    {isNext && (
                                      <Badge className="bg-violet-600 text-white text-[10px] font-bold">
                                        Próximo
                                      </Badge>
                                    )}
                                    {isCompleted && (
                                      <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px] font-bold">
                                        Concluído
                                      </Badge>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                    <span>
                                      {item.completed_lessons} de {item.total_lessons} aulas
                                      concluídas
                                    </span>
                                    <span>•</span>
                                    <span className="font-bold text-foreground">
                                      {item.progress_percent}%
                                    </span>
                                  </div>

                                  {/* Mini barra de progresso */}
                                  <Progress
                                    value={item.progress_percent}
                                    className="h-1.5 max-w-xs mt-1"
                                  />
                                </div>
                              </div>

                              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                                <Link to={`/comunidade/curso/${item.course_id}`}>
                                  <Button
                                    size="sm"
                                    variant={isNext ? 'default' : 'outline'}
                                    className={`rounded-xl text-xs font-bold gap-1 ${
                                      isNext ? 'gradient-button' : ''
                                    }`}
                                  >
                                    <span>{isCompleted ? 'Revisar' : 'Acessar'}</span>
                                    <ChevronRight className="h-3.5 w-3.5" />
                                  </Button>
                                </Link>
                              </div>
                            </div>
                          </Surface>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  )
}
