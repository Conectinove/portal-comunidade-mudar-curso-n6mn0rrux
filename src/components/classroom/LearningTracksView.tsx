import React, { useState, useEffect } from 'react'
import {
  Sparkles,
  BookOpen,
  LayoutGrid,
  Eye,
  Copy,
  Trash2,
  RefreshCw,
  Plus,
  ArrowRight,
  TrendingUp,
  FolderKanban,
  CheckCircle2,
  AlertCircle,
  Clock,
  Layers,
  Compass,
} from 'lucide-react'
import { Surface, Confetti } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { UniversalOnboardingConfig } from './UniversalOnboardingConfig'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { TrackMilestonesProgressBar } from '@/components/classroom/TrackMilestonesProgressBar'
import {
  createLearningTrack,
  deleteLearningTrack,
  duplicateLearningTrack,
  listUserLessonProgress,
  toggleLearningTrackChoices,
  updateLearningTrack,
} from '@/services/community'
import {
  generateAiTrackWithCatalog,
  listUserSavedTracks,
  getRealLearningTracksStats,
  SIX_OFFICIAL_TRACK_TEMPLATES,
  createTrackFromTemplateWithCatalog,
  type StaticTemplateItem,
} from '@/services/learningTracksService'
import type { LearningTrackRecord } from '@/types/community'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

const TARGET_AUDIENCES = [
  'Jovem Primeiro Emprego',
  'Profissional em Transição',
  'Empreendedor Iniciante',
  'Freelancer Digital',
  'Estudante Universitário',
]

const LEVELS = ['Iniciante', 'Intermediário', 'Avançado', 'Completo']

// Categorias oficiais reais da plataforma (sem 'Gerado por IA', 'Geral', 'Cursos Lab' ou 'desenvolvimento-pessoal')
export const CATEGORIAS_TRILHAS_REAIS = [
  'Tecnologia & Dados',
  'Marketing & Vendas',
  'Beleza & Estética',
  'Saúde & Bem-Estar',
  'Educação & Treinamentos',
  'Administração & Finanças',
  'Logística & Serviços',
  'Agro & Alimentação',
  'Construção & Manutenção',
  'Economia Criativa & Arte',
  'Digital & E-commerce',
] as const

export interface LearningTracksViewProps {
  onSelectCourse?: (courseId: string) => void
}

export function LearningTracksView({ onSelectCourse }: LearningTracksViewProps = {}) {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<'create' | 'saved' | 'templates'>('create')

  // Dados das trilhas e estatísticas
  const [tracks, setTracks] = useState<LearningTrackRecord[]>([])
  const [stats, setStats] = useState({
    totalCourses: 210,
    totalTracks: 20,
    totalCategories: 18,
    aiGeneratedTracks: 16,
    inProgressTracks: 0,
    completedTracks: 0,
  })
  const [_loading, setLoading] = useState(false)
  const [confetti, setConfetti] = useState(false)
  const [_completedLessonCourseIds, setCompletedLessonCourseIds] = useState<Set<string>>(new Set())

  // Formulário da aba "Criar com IA" / Configurar Nova Trilha
  const [objective, setObjective] = useState('')
  const [selectedAudience, setSelectedAudience] = useState('Jovem Primeiro Emprego')
  const [selectedLevel, setSelectedLevel] = useState('Intermediário')
  const [selectedCategory, setSelectedCategory] = useState<string>('Tecnologia & Dados')
  const [isGenerating, setIsGenerating] = useState(false)
  const [lastGeneratedAt, setLastGeneratedAt] = useState<number>(0)
  const [generationError, setGenerationError] = useState<string | null>(null)

  // Preview editável antes de salvar na aba Criar com IA
  const [editableDraft, setEditableDraft] = useState<{
    title: string
    description: string
    target_audience: string
    level: string
    category: string
    courses: Array<{ id: string; title: string }>
  } | null>(null)
  const [isSavingDraft, setIsSavingDraft] = useState(false)

  // Modais de Visualização e Confirmação
  const [previewTrack, setPreviewTrack] = useState<LearningTrackRecord | null>(null)
  const [trackToDelete, setTrackToDelete] = useState<LearningTrackRecord | null>(null)
  const [onboardingTrack, setOnboardingTrack] = useState<LearningTrackRecord | null>(null)
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null)
  const [togglingChoicesId, setTogglingChoicesId] = useState<string | null>(null)

  // Carregar lista de trilhas, stats e progresso
  const loadTracksData = async () => {
    setLoading(true)
    try {
      const [list, statsData, userProgress] = await Promise.all([
        listUserSavedTracks().catch((err) => {
          console.warn('Falha ao listar trilhas salvas:', err)
          return []
        }),
        getRealLearningTracksStats().catch((err) => {
          console.warn('Falha silenciosa ao obter estatísticas:', err)
          return {
            totalCourses: 0,
            totalTracks: 0,
            totalCategories: 0,
            aiGeneratedTracks: 0,
            inProgressTracks: 0,
            completedTracks: 0,
          }
        }),
        listUserLessonProgress().catch(() => []),
      ])
      setTracks(list)
      setStats(statsData)

      // Identificar quais cursos possuem progresso registrado
      const startedIds = new Set<string>()
      userProgress.forEach((p) => {
        if (p.status === 'em_andamento' || p.status === 'concluida') {
          // Se tiver lessonId ou curso
          startedIds.add(p.lesson)
        }
      })
      setCompletedLessonCourseIds(startedIds)
    } catch (err) {
      console.warn('Erro ao carregar trilhas:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadTracksData()
  }, [])

  // Geração com IA com Debounce e proteção de duplo clique
  const handleGenerateTrack = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!objective.trim()) {
      toast.error('Descreva o objetivo principal da trilha.')
      return
    }

    if (!user) {
      toast.error('Sessão expirada — faça login novamente para gerar trilhas.')
      return
    }

    // Debounce: impedir cliques repetidos em menos de 2.5 segundos ou se já estiver gerando
    const now = Date.now()
    if (isGenerating || (lastGeneratedAt && now - lastGeneratedAt < 2500)) {
      return
    }

    setLastGeneratedAt(now)
    setIsGenerating(true)
    setGenerationError(null)

    try {
      const draft = await generateAiTrackWithCatalog({
        objective: objective.trim(),
        target_audience: selectedAudience,
        level: selectedLevel,
        category: selectedCategory,
      })

      setEditableDraft(draft)
      toast.success('Trilha gerada pela IA! Revise e edite os campos antes de salvar.')
    } catch (err: any) {
      console.error(err)
      const msg =
        err?.message || 'Não foi possível conectar ao motor de IA. Tente novamente em instantes.'
      setGenerationError(msg)
      toast.error('Falha ao gerar trilha com IA.')
    } finally {
      setIsGenerating(false)
    }
  }

  // Salvar o draft editável gerado por IA
  const handleSaveEditableDraft = async () => {
    if (!editableDraft) return
    if (!user) {
      toast.error('Faça login para salvar a trilha na sua conta.')
      return
    }
    if (!editableDraft.title.trim()) {
      toast.error('Informe um título para a trilha.')
      return
    }
    if (!editableDraft.courses || editableDraft.courses.length === 0) {
      toast.error('A trilha precisa conter ao menos uma etapa com curso.')
      return
    }

    setIsSavingDraft(true)
    try {
      const created = await createLearningTrack({
        title: editableDraft.title.trim(),
        description: editableDraft.description,
        target_audience: editableDraft.target_audience,
        level: editableDraft.level,
        category: editableDraft.category,
        courses: editableDraft.courses,
        is_ai_generated: true,
        is_template: false,
        status: 'em_andamento',
        choices_confirmed: false,
      })

      setConfetti(true)
      toast.success('Trilha salva com sucesso na sua conta!', {
        description: `"${created.title}" já está disponível na aba Trilhas Salvas.`,
      })
      setEditableDraft(null)
      await loadTracksData()
      setActiveTab('saved')
    } catch (err: any) {
      console.error('Erro ao salvar trilha editável:', err)
      toast.error('Não foi possível salvar a trilha no banco de dados.')
    } finally {
      setIsSavingDraft(false)
    }
  }

  // Usar Template estático ou do banco com resolução de cursos reais do catálogo
  const handleUseStaticTemplate = async (template: StaticTemplateItem) => {
    if (!user) {
      toast.error('Sessão expirada — faça login novamente para salvar a trilha.')
      return
    }
    setActionLoadingId(template.id)
    try {
      const created = await createTrackFromTemplateWithCatalog(template)
      setConfetti(true)
      toast.success('Trilha criada a partir do template com sucesso!', {
        description: `"${created.title}" vinculada aos cursos reais do catálogo e salva nas suas Trilhas.`,
      })
      await loadTracksData()
      setActiveTab('saved')
    } catch (err) {
      console.error(err)
      toast.error('Erro ao salvar trilha a partir do template.')
    } finally {
      setActionLoadingId(null)
    }
  }

  // Usar Template (quando aberto pelo modal preview) com resolução de cursos reais do catálogo
  const handleUseTemplate = async (template: LearningTrackRecord | StaticTemplateItem) => {
    if (!user) {
      toast.error('Sessão expirada — faça login novamente para salvar a trilha.')
      return
    }
    setActionLoadingId(template.id)
    try {
      const created = await createTrackFromTemplateWithCatalog(template)
      setConfetti(true)
      toast.success('Template adicionado às suas Trilhas Salvas!', {
        description: `"${created.title}" sincronizada com o catálogo de cursos.`,
      })
      await loadTracksData()
      setPreviewTrack(null)
      setActiveTab('saved')
    } catch (err) {
      console.error(err)
      toast.error('Erro ao adicionar template à sua conta.')
    } finally {
      setActionLoadingId(null)
    }
  }

  // Alternar a conclusão das escolhas da trilha/série
  const handleToggleChoices = async (track: LearningTrackRecord, forceValue?: boolean) => {
    if (!user) {
      toast.error('Faça login para salvar o status das suas escolhas.')
      return
    }
    const nextValue = forceValue !== undefined ? forceValue : !track.choices_confirmed
    setTogglingChoicesId(track.id)
    try {
      // Se for concluir tudo, garantir que todos os cursos fiquem marcados como confirmed
      const updatedCourses = Array.isArray(track.courses)
        ? track.courses.map((c) => ({
            ...c,
            confirmed: nextValue ? true : c.confirmed,
            confirmed_at: nextValue ? c.confirmed_at || new Date().toISOString() : c.confirmed_at,
          }))
        : []

      const updated = await toggleLearningTrackChoices(track.id, nextValue, updatedCourses)

      setTracks((prev) =>
        prev.map((t) =>
          t.id === track.id
            ? {
                ...t,
                choices_confirmed: updated.choices_confirmed,
                status: updated.status,
                courses: updated.courses,
              }
            : t,
        ),
      )

      if (previewTrack && previewTrack.id === track.id) {
        setPreviewTrack((prev) =>
          prev
            ? {
                ...prev,
                choices_confirmed: updated.choices_confirmed,
                status: updated.status,
                courses: updated.courses,
              }
            : null,
        )
      }

      if (nextValue) {
        setConfetti(true)
        toast.success('Escolhas concluídas com sucesso!', {
          description: `A trilha "${track.title}" teve suas escolhas confirmadas e salvas.`,
        })
      } else {
        toast.info('Trilha reaberta para edições de cursos.')
      }
    } catch (err) {
      console.error(err)
      toast.error('Não foi possível atualizar o status de conclusão das escolhas.')
    } finally {
      setTogglingChoicesId(null)
    }
  }

  // Alternar um curso individual como confirmado dentro de uma trilha
  const handleToggleCourseConfirmed = async (track: LearningTrackRecord, courseIndex: number) => {
    if (!user) {
      toast.error('Faça login para salvar suas escolhas de curso.')
      return
    }
    const courses = Array.isArray(track.courses) ? [...track.courses] : []
    if (!courses[courseIndex]) return

    const currentConfirmed = Boolean(courses[courseIndex].confirmed)
    const nextConfirmed = !currentConfirmed

    courses[courseIndex] = {
      ...courses[courseIndex],
      confirmed: nextConfirmed,
      confirmed_at: nextConfirmed ? new Date().toISOString() : undefined,
    }

    // Se todos os cursos agora estão confirmados, podemos auto-confirmar a trilha
    const allConfirmed = courses.length > 0 && courses.every((c) => Boolean(c.confirmed))
    const choicesConfirmed = allConfirmed ? true : track.choices_confirmed

    setTogglingChoicesId(track.id)
    try {
      const updated = await updateLearningTrack(track.id, {
        courses,
        choices_confirmed: choicesConfirmed,
        status: choicesConfirmed ? 'concluida' : 'em_andamento',
      })

      setTracks((prev) =>
        prev.map((t) =>
          t.id === track.id
            ? {
                ...t,
                courses: updated.courses,
                choices_confirmed: updated.choices_confirmed,
                status: updated.status,
              }
            : t,
        ),
      )

      if (previewTrack && previewTrack.id === track.id) {
        setPreviewTrack((prev) =>
          prev
            ? {
                ...prev,
                courses: updated.courses,
                choices_confirmed: updated.choices_confirmed,
                status: updated.status,
              }
            : null,
        )
      }

      if (allConfirmed && !track.choices_confirmed) {
        setConfetti(true)
        toast.success('Todos os cursos confirmados!', {
          description: `Você completou todas as escolhas da trilha "${track.title}".`,
        })
      } else if (nextConfirmed) {
        toast.success(`Curso "${courses[courseIndex].title}" confirmado na sua trilha!`)
      } else {
        toast.info(`Confirmação do curso desmarcada.`)
      }
    } catch (err) {
      console.error(err)
      toast.error('Erro ao atualizar escolha do curso.')
    } finally {
      setTogglingChoicesId(null)
    }
  }

  // Duplicar Trilha
  const handleDuplicate = async (track: LearningTrackRecord) => {
    if (!user) {
      toast.error('Sessão expirada — faça login novamente.')
      return
    }
    setActionLoadingId(track.id)
    try {
      await duplicateLearningTrack(track.id)
      toast.success(`Trilha "${track.title}" duplicada com sucesso!`)
      await loadTracksData()
    } catch (err) {
      console.error(err)
      toast.error('Erro ao duplicar trilha.')
    } finally {
      setActionLoadingId(null)
    }
  }

  // Excluir Trilha
  const handleDeleteConfirm = async () => {
    if (!trackToDelete) return
    setActionLoadingId(trackToDelete.id)
    try {
      await deleteLearningTrack(trackToDelete.id)
      toast.success('Trilha excluída com sucesso.')
      setTrackToDelete(null)
      await loadTracksData()
    } catch (err) {
      console.error(err)
      toast.error('Não foi possível excluir esta trilha.')
    } finally {
      setActionLoadingId(null)
    }
  }

  // Filtros de listas
  const savedTracks = tracks.filter((t) => !t.is_template)
  const templateTracks = tracks.filter((t) => t.is_template)

  const getTemplateEmoji = (title: string) => {
    if (title.includes('Marketing')) return '📱'
    if (title.includes('Informática') || title.includes('Office') || title.includes('Web'))
      return '💻'
    if (title.includes('Redação')) return '✍️'
    if (title.includes('Concurso') || title.includes('SERPRÓ')) return '🏛️'
    if (title.includes('Vendas') || title.includes('Afiliados')) return '💰'
    if (title.includes('Webinar') || title.includes('Eventos')) return '🎙️'
    if (title.includes('Design')) return '🎨'
    return '🎓'
  }

  return (
    <div className="space-y-4">
      <Confetti active={confetti} onDone={() => setConfetti(false)} />

      {/* CABEÇALHO OFICIAL EM ESTILO CLEAN DO PORTAL */}
      <Surface className="p-4 sm:p-5 rounded-2xl border border-violet-200/80 dark:border-violet-900/50 bg-card shadow-xs space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="h-10 w-10 rounded-xl bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 flex items-center justify-center text-xl shrink-0 shadow-2xs">
              🧠
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-black tracking-tight text-foreground truncate">
                  Gerenciador de Trilhas de Cursos
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 dark:bg-violet-950/60 px-2.5 py-0.5 text-[10px] font-bold text-violet-700 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800">
                  <Sparkles className="h-2.5 w-2.5" /> IA Curadoria
                </span>
                {savedTracks.filter((t) => t.choices_confirmed).length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 text-[10px] font-black text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    <CheckCircle2 className="h-2.5 w-2.5" />
                    {savedTracks.filter((t) => t.choices_confirmed).length} série(s) concluída(s)
                  </span>
                )}
              </div>
              <p className="text-[11px] sm:text-xs text-muted-foreground truncate">
                Crie trilhas personalizadas com IA, gerencie suas séries e conclua a seleção de
                cursos.
              </p>
            </div>
          </div>

          {/* Quick Stats Compactos na Faixa */}
          <div className="flex items-center gap-2 self-start sm:self-center shrink-0 flex-wrap">
            <span className="inline-flex items-center gap-1 rounded-xl bg-violet-50/80 dark:bg-violet-950/60 border border-violet-200/60 dark:border-violet-800 px-2.5 py-1 text-[11px] font-bold text-violet-700 dark:text-violet-300">
              <Layers className="h-3 w-3" /> {stats.totalTracks} criadas
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2.5 py-1 text-[11px] font-bold text-amber-700 dark:text-amber-300">
              <Clock className="h-3 w-3" /> {stats.inProgressTracks || 0} em andamento
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" /> {stats.completedTracks || 0} concluídas
            </span>
          </div>
        </div>

        {/* NAVEGAÇÃO DE 3 ABAS COM PÍLULAS COMPACTAS (Igual à imagem anexada) */}
        <div className="flex items-center gap-1.5 pt-2 border-t border-violet-100 dark:border-violet-900/50">
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className={cn(
              'px-3.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-2xs',
              activeTab === 'create'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
            )}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Criar com IA
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={cn(
              'px-3.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-2xs',
              activeTab === 'saved'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
            )}
          >
            <Layers className="h-3.5 w-3.5" />
            Trilhas Salvas ({savedTracks.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('templates')}
            className={cn(
              'px-3.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-2xs',
              activeTab === 'templates'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
            )}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Templates ({SIX_OFFICIAL_TRACK_TEMPLATES.length})
          </button>
        </div>
      </Surface>

      {/* =========================================================
          ABA 1: CRIAR COM IA + ESTATÍSTICAS
          ========================================================= */}
      {activeTab === 'create' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Formulário de Configuração da Nova Trilha */}
          <Surface className="lg:col-span-2 p-4 sm:p-5 rounded-2xl border border-violet-200 dark:border-violet-900/50 space-y-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-lg">🎯</span>
                <div>
                  <h2 className="text-sm font-black text-foreground">Configurar Nova Trilha</h2>
                  <p className="text-[11px] text-muted-foreground">
                    Descreva o objetivo e a IA montará a sequência ideal
                  </p>
                </div>
              </div>
            </div>

            {/* Banner de Erro Resiliente se a geração falhar */}
            {generationError && (
              <div className="p-3 rounded-xl border border-amber-300/80 bg-amber-500/10 dark:border-amber-800 dark:bg-amber-950/20 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-bold text-xs">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{generationError}</span>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void handleGenerateTrack()}
                    className="h-6 text-[11px] font-black rounded-lg border-amber-400 text-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/50 gap-1 px-2"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Tentar de novo (↺)
                  </Button>
                </div>
                <p className="text-[10px] text-muted-foreground">
                  Seu objetivo digitado foi preservado no campo abaixo.
                </p>
              </div>
            )}

            <form onSubmit={handleGenerateTrack} className="space-y-4">
              <div>
                <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <span className="text-sm">💡</span> Objetivo Principal *
                </Label>
                <Textarea
                  rows={3}
                  required
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  placeholder="Ex: Formar profissionais completos em design gráfico, desde os fundamentos até portfólio profissional..."
                  className="mt-1.5 rounded-xl resize-none text-xs"
                />
              </div>

              {/* Público-Alvo com pílulas + campo aberto opcional */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <span className="text-sm">👥</span> Público-Alvo
                </Label>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {TARGET_AUDIENCES.map((aud) => (
                    <button
                      key={aud}
                      type="button"
                      onClick={() => setSelectedAudience(aud)}
                      className={cn(
                        'rounded-full px-3 py-0.5 text-[11px] font-bold transition-all border shadow-2xs',
                        selectedAudience === aud
                          ? 'border-violet-600 bg-violet-600 text-white'
                          : 'border-violet-200 dark:border-violet-800 bg-card text-foreground/80 hover:border-violet-400',
                      )}
                    >
                      {aud}
                    </button>
                  ))}
                </div>
                <Input
                  type="text"
                  placeholder="Ou descreva um público específico..."
                  value={selectedAudience}
                  onChange={(e) => setSelectedAudience(e.target.value)}
                  className="h-8 rounded-xl text-xs mt-1 border-violet-200 dark:border-violet-800"
                />
              </div>

              {/* Nível de Dificuldade e Duração Estimada lado a lado */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <span className="text-sm">📈</span> Nível de Dificuldade
                  </Label>
                  <Select value={selectedLevel} onValueChange={(val) => setSelectedLevel(val)}>
                    <SelectTrigger className="h-9 rounded-xl text-xs border-violet-200 dark:border-violet-800">
                      <SelectValue placeholder="Selecione o nível" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-violet-200 dark:border-violet-800">
                      {LEVELS.map((lvl) => (
                        <SelectItem key={lvl} value={lvl} className="text-xs">
                          {lvl}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-violet-600" /> Duração Estimada
                  </Label>
                  <Select defaultValue="3 meses">
                    <SelectTrigger className="h-9 rounded-xl text-xs border-violet-200 dark:border-violet-800">
                      <SelectValue placeholder="Selecione a duração" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-violet-200 dark:border-violet-800">
                      <SelectItem value="1 mês" className="text-xs">
                        1 mês (intensivo)
                      </SelectItem>
                      <SelectItem value="3 meses" className="text-xs">
                        3 meses (recomendado)
                      </SelectItem>
                      <SelectItem value="6 meses" className="text-xs">
                        6 meses (completo)
                      </SelectItem>
                      <SelectItem value="1 ano" className="text-xs">
                        12 meses (formação contínua)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Categorias Preferidas (opcional com pílulas) */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <span className="text-sm">🎓</span> Categorias Preferidas (opcional)
                </Label>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {CATEGORIAS_TRILHAS_REAIS.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[10.5px] font-bold transition-all border shadow-2xs',
                        selectedCategory === cat
                          ? 'border-violet-600 bg-violet-600 text-white'
                          : 'border-violet-200 dark:border-violet-800 bg-card text-foreground/80 hover:border-violet-400',
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Botão de Geração com Gradiente Oficial e Proteção Debounce/Loading */}
              <div className="pt-1">
                <Button
                  type="submit"
                  disabled={isGenerating || !objective.trim()}
                  className="w-full sm:w-auto h-9 px-5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-black text-xs shadow-xs gap-1.5 disabled:opacity-50"
                >
                  {isGenerating ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      Consultando IA e Montando Sequência...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      Gerar Trilha com IA
                    </>
                  )}
                </Button>
              </div>
            </form>

            {/* PREVIEW EDITÁVEL DA TRILHA GERADA PELA IA ANTES DE SALVAR */}
            {editableDraft && (
              <div className="mt-4 p-4 rounded-2xl border-2 border-violet-400 dark:border-violet-600 bg-violet-50/40 dark:bg-violet-950/20 space-y-3.5">
                <div className="flex items-start justify-between gap-2 border-b border-violet-200 dark:border-violet-800 pb-2.5">
                  <div className="space-y-0.5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
                      <Sparkles className="h-3.5 w-3.5" /> Preview Editável da Trilha
                    </span>
                    <p className="text-xs text-muted-foreground">
                      Revise o título, descrição e etapas com cursos reais antes de gravar na sua
                      conta.
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className="bg-white dark:bg-card text-violet-700 border-violet-300"
                  >
                    {editableDraft.courses.length} cursos mapeados
                  </Badge>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-foreground">Título da Trilha</Label>
                    <Input
                      value={editableDraft.title}
                      onChange={(e) =>
                        setEditableDraft({ ...editableDraft, title: e.target.value })
                      }
                      className="h-9 rounded-xl text-xs font-bold bg-white dark:bg-card"
                      placeholder="Ex: Formação Especialista..."
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-foreground">
                      Descrição / Proposta de Valor
                    </Label>
                    <Textarea
                      value={editableDraft.description}
                      onChange={(e) =>
                        setEditableDraft({ ...editableDraft, description: e.target.value })
                      }
                      rows={2}
                      className="rounded-xl text-xs bg-white dark:bg-card resize-none"
                    />
                  </div>

                  {/* Etapas / Cursos Vinculados Editáveis */}
                  <div className="space-y-2">
                    <Label className="text-xs font-bold text-foreground flex items-center justify-between">
                      <span>Etapas e Cursos Vinculados</span>
                      <span className="text-[11px] text-muted-foreground font-normal">
                        Você pode editar o nome ou remover etapas
                      </span>
                    </Label>
                    <div className="space-y-2">
                      {editableDraft.courses.map((c, idx) => (
                        <div
                          key={c.id || idx}
                          className="flex items-center gap-2 p-2.5 rounded-xl border border-violet-200/80 dark:border-violet-800/80 bg-white dark:bg-card shadow-2xs"
                        >
                          <span className="h-6 w-6 rounded-lg bg-violet-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="flex-1 min-w-0">
                            <Input
                              value={c.title}
                              onChange={(e) => {
                                const nextCourses = [...editableDraft.courses]
                                nextCourses[idx] = { ...nextCourses[idx], title: e.target.value }
                                setEditableDraft({ ...editableDraft, courses: nextCourses })
                              }}
                              className="h-7 text-xs font-semibold rounded-lg bg-transparent border-dashed"
                            />
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              const nextCourses = editableDraft.courses.filter((_, i) => i !== idx)
                              setEditableDraft({ ...editableDraft, courses: nextCourses })
                            }}
                            className="h-7 w-7 p-0 text-rose-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg shrink-0"
                            title="Remover etapa"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Ações do Preview */}
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-violet-200 dark:border-violet-800">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setEditableDraft(null)}
                      className="h-8 rounded-xl text-xs font-bold"
                    >
                      Descartar Preview
                    </Button>
                    <Button
                      type="button"
                      disabled={isSavingDraft || !editableDraft.title.trim()}
                      onClick={() => void handleSaveEditableDraft()}
                      className="h-8 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs gap-1.5"
                    >
                      {isSavingDraft ? (
                        <>
                          <RefreshCw className="h-3 w-3 animate-spin" />
                          Salvando na Conta...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Salvar Trilha na Minha Conta
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </Surface>
          {/* ESTATÍSTICAS REAIS E DICAS DE SUCESSO (Visual idêntico à imagem de referência) */}
          <div className="space-y-3">
            <Surface className="p-4 sm:p-5 rounded-2xl border border-violet-200 dark:border-violet-900/50 space-y-4 shadow-xs">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-violet-600" />
                <h3 className="text-sm font-black text-foreground">Estatísticas</h3>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {/* 1. Trilhas Criadas */}
                <div className="p-3 rounded-xl bg-violet-50/50 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/40 text-center space-y-0.5">
                  <div className="text-xl font-black text-violet-700 dark:text-violet-300">
                    {stats.totalTracks}
                  </div>
                  <div className="text-[10px] font-bold text-muted-foreground leading-tight">
                    Trilhas Criadas
                  </div>
                </div>

                {/* 2. Em Andamento */}
                <div className="p-3 rounded-xl bg-amber-50/50 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/40 text-center space-y-0.5">
                  <div className="text-xl font-black text-amber-700 dark:text-amber-300">
                    {stats.inProgressTracks || 0}
                  </div>
                  <div className="text-[10px] font-bold text-muted-foreground leading-tight">
                    Em Andamento
                  </div>
                </div>

                {/* 3. Concluídas */}
                <div className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 text-center space-y-0.5">
                  <div className="text-xl font-black text-emerald-700 dark:text-emerald-300">
                    {stats.completedTracks || 0}
                  </div>
                  <div className="text-[10px] font-bold text-muted-foreground leading-tight">
                    Concluídas
                  </div>
                </div>

                {/* 4. Geradas por IA */}
                <div className="p-3 rounded-xl bg-violet-50/50 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/40 text-center space-y-0.5">
                  <div className="text-xl font-black text-violet-700 dark:text-violet-300">
                    {stats.aiGeneratedTracks || 0}
                  </div>
                  <div className="text-[10px] font-bold text-muted-foreground leading-tight">
                    Geradas por IA
                  </div>
                </div>
              </div>

              {/* Dicas para Melhores Resultados */}
              <div className="p-3.5 rounded-xl border border-violet-100 dark:border-violet-900/40 bg-card space-y-2">
                <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                  <span>✨</span> Dicas para Melhores Resultados
                </span>
                <ul className="text-[11px] text-muted-foreground space-y-1.5 leading-relaxed">
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400 shrink-0 mt-0.5" />
                    <span>Seja específico no objetivo da formação</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400 shrink-0 mt-0.5" />
                    <span>Defina bem o público-alvo pretendido</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400 shrink-0 mt-0.5" />
                    <span>Escolha a categoria principal da série</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400 shrink-0 mt-0.5" />
                    <span>Ao revisar, clique em &quot;Concluir Escolhas&quot; para registrar</span>
                  </li>
                </ul>
              </div>
            </Surface>
          </div>{' '}
        </div>
      )}

      {/* =========================================================
          ABA 2: TRILHAS SALVAS (GRID DENSO DE 2-3 COLUNAS)
          ========================================================= */}
      {activeTab === 'saved' && (
        <div className="space-y-3">
          {savedTracks.length === 0 ? (
            <Surface className="p-8 rounded-2xl border border-dashed border-violet-200 dark:border-violet-800 text-center space-y-2.5">
              <span className="text-3xl">🧠</span>
              <h3 className="text-sm font-black text-foreground">
                Nenhuma trilha personalizada salva ainda
              </h3>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Crie sua primeira trilha com inteligência artificial na aba &quot;Criar com IA&quot;
                ou explore os modelos prontos na aba &quot;Templates&quot;.
              </p>
              <div className="pt-1">
                <Button
                  onClick={() => setActiveTab('create')}
                  className="h-8 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black shadow-xs gap-1.5"
                >
                  <Sparkles className="h-3 w-3" />
                  Criar Minha Primeira Trilha
                </Button>
              </div>
            </Surface>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {savedTracks.map((track) => {
                const totalCourses = track.courses?.length || 0
                const confirmedCoursesCount = (track.courses || []).filter((c) =>
                  Boolean(c.confirmed),
                ).length
                const isConfirmed = Boolean(track.choices_confirmed)
                const isTogglingThis = togglingChoicesId === track.id

                return (
                  <Surface
                    key={track.id}
                    className={cn(
                      'group relative p-3.5 sm:p-4 rounded-2xl border shadow-xs h-full flex flex-col transition-all bg-card',
                      isConfirmed
                        ? 'border-emerald-300/80 dark:border-emerald-800/70 bg-gradient-to-b from-emerald-500/5 via-transparent to-transparent ring-1 ring-emerald-500/20'
                        : 'border-violet-200/80 dark:border-violet-900/60 hover:border-violet-400',
                    )}
                  >
                    <div className="space-y-2.5">
                      {/* Faixa Superior: Ícone + Título + Ações */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={cn(
                              'h-8 w-8 rounded-xl flex items-center justify-center text-base shrink-0 shadow-2xs mt-0.5',
                              isConfirmed
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300',
                            )}
                          >
                            {isConfirmed ? '✅' : '🧠'}
                          </span>
                          <div className="min-w-0">
                            <h3
                              className="text-xs font-black text-foreground tracking-tight line-clamp-2 min-h-[2.75rem] flex items-center leading-snug"
                              title={track.title}
                            >
                              {track.title}
                            </h3>
                            <div className="flex items-center gap-1.5 flex-wrap text-[10px] text-muted-foreground pt-0.5">
                              <span className="font-semibold">{totalCourses} cursos</span>
                              {track.is_ai_generated && (
                                <>
                                  <span>·</span>
                                  <span className="inline-flex items-center gap-0.5 text-violet-600 dark:text-violet-400 font-bold">
                                    <Sparkles className="h-2.5 w-2.5" /> IA
                                  </span>
                                </>
                              )}
                              {track.level && (
                                <>
                                  <span>·</span>
                                  <span>{track.level}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Botões de Ação: Ícones discretos */}
                        <div className="flex items-center gap-1 shrink-0 opacity-100 sm:opacity-90 sm:group-hover:opacity-100 transition-opacity">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setPreviewTrack(track)}
                            className="h-7 w-7 p-0 rounded-lg text-violet-700 dark:text-violet-300 hover:bg-violet-100/70 dark:hover:bg-violet-900/50"
                            title="Ver detalhes da trilha"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={actionLoadingId === track.id}
                            onClick={() => void handleDuplicate(track)}
                            className="h-7 w-7 p-0 rounded-lg text-violet-700 dark:text-violet-300 hover:bg-violet-100/70 dark:hover:bg-violet-900/50"
                            title="Duplicar trilha"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={actionLoadingId === track.id}
                            onClick={() => setTrackToDelete(track)}
                            className="h-7 w-7 p-0 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            title="Excluir trilha"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>

                      {/* Selo de Escolhas Concluídas / Status */}
                      <div className="flex items-center justify-between gap-1.5 flex-wrap pt-0.5">
                        {isConfirmed ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-black text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                            Escolhas concluídas
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 dark:bg-violet-950/40 border border-violet-200/60 dark:border-violet-800/60 px-2.5 py-0.5 text-[10px] font-bold text-violet-700 dark:text-violet-300">
                            <Clock className="h-3 w-3" />
                            {confirmedCoursesCount > 0
                              ? `${confirmedCoursesCount} de ${totalCourses} escolhidos`
                              : 'Em definição'}
                          </span>
                        )}

                        {track.category && (
                          <span className="text-[10px] font-medium text-muted-foreground truncate max-w-[130px]">
                            {track.category}
                          </span>
                        )}
                      </div>

                      <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2 min-h-[2.5rem]">
                        {track.description}
                      </p>
                    </div>

                    {/* Sequência de Cursos em Pílulas Compactas Conectadas na base */}
                    <div className="mt-auto pt-3 border-t border-violet-100 dark:border-violet-900/40 space-y-2">
                      <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <BookOpen className="h-2.5 w-2.5" />
                          Sequência da série
                        </span>
                        {track.target_audience && (
                          <span className="truncate max-w-[120px]" title={track.target_audience}>
                            {track.target_audience}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 flex-wrap">
                        {(track.courses || []).slice(0, 3).map((c, idx) => (
                          <React.Fragment key={c.id || idx}>
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold truncate max-w-[120px] border',
                                c.confirmed || isConfirmed
                                  ? 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 border-emerald-300/60 dark:border-emerald-800/60'
                                  : 'bg-violet-600/10 text-violet-700 dark:bg-violet-950/80 dark:text-violet-300 border-violet-200/60 dark:border-violet-800/60',
                              )}
                              title={c.title}
                            >
                              {(c.confirmed || isConfirmed) && (
                                <CheckCircle2 className="h-2.5 w-2.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              )}
                              <span>
                                {idx + 1}. {c.title}
                              </span>
                            </span>
                            {idx < Math.min(2, totalCourses - 1) && (
                              <ArrowRight className="h-2.5 w-2.5 text-muted-foreground/60 shrink-0" />
                            )}
                          </React.Fragment>
                        ))}

                        {totalCourses > 3 && (
                          <span className="rounded-md border border-violet-200 dark:border-violet-800 bg-card px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground">
                            +{totalCourses - 3}
                          </span>
                        )}
                      </div>

                      {/* Botões de Ação na base do Card: Ver e Concluir Escolhas */}
                      <div className="grid grid-cols-2 gap-1.5 pt-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setPreviewTrack(track)}
                          className="h-8 rounded-xl border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40 text-xs font-bold gap-1 shadow-2xs"
                        >
                          <Eye className="h-3 w-3 text-violet-600" />
                          <span>Ver</span>
                        </Button>

                        <Button
                          type="button"
                          size="sm"
                          disabled={isTogglingThis}
                          onClick={() => void handleToggleChoices(track)}
                          className={cn(
                            'h-8 rounded-xl text-xs font-black shadow-2xs gap-1 transition-all',
                            isConfirmed
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                              : 'bg-violet-600 hover:bg-violet-700 text-white',
                          )}
                          title={
                            isConfirmed
                              ? 'Clique para reabrir escolhas e alterar cursos'
                              : 'Concluir e confirmar as escolhas desta série'
                          }
                        >
                          {isTogglingThis ? (
                            <RefreshCw className="h-3 w-3 animate-spin" />
                          ) : isConfirmed ? (
                            <>
                              <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                              <span>Concluída</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-3 w-3" />
                              <span>Concluir</span>
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </Surface>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          ABA 3: TEMPLATES (GRID COM OS 6 TEMPLATES ESTÁTICOS OFICIAIS)
          ========================================================= */}
      {activeTab === 'templates' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {SIX_OFFICIAL_TRACK_TEMPLATES.map((tpl) => (
            <Surface
              key={tpl.id}
              className="group p-3.5 sm:p-4 rounded-2xl border border-violet-200/80 dark:border-violet-900/50 shadow-xs h-full flex flex-col hover:border-violet-400 transition-all bg-card"
            >
              <div className="space-y-2.5">
                {/* Topo: Ícone + Título com altura fixa e line-clamp-2 */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="text-2xl shrink-0 mt-0.5">{getTemplateEmoji(tpl.title)}</span>
                    <div className="min-w-0">
                      <h3
                        className="text-xs font-black text-foreground tracking-tight line-clamp-2 min-h-[2.75rem] flex items-center leading-snug"
                        title={tpl.title}
                      >
                        {tpl.title}
                      </h3>
                      <div className="flex items-center gap-1.5 flex-wrap text-[10px] text-muted-foreground pt-0.5">
                        <span className="font-semibold">{tpl.courses?.length || 0} cursos</span>
                        {tpl.category && (
                          <>
                            <span>·</span>
                            <span className="truncate max-w-[150px]">{tpl.category}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <span className="rounded-full bg-violet-100 dark:bg-violet-950 px-2 py-0.5 text-[9px] font-black text-violet-700 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800 shrink-0">
                    Template
                  </span>
                </div>

                {/* Descrição com altura padronizada e line-clamp-2 */}
                <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2 min-h-[2.5rem]">
                  {tpl.description}
                </p>

                {/* Badges de Público e Nível compactos */}
                <div className="flex items-center gap-1.5 flex-wrap min-h-[1.5rem]">
                  {tpl.target_audience && (
                    <span className="rounded-full bg-violet-600/10 text-violet-700 dark:bg-violet-950 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800 px-2 py-0.5 text-[9px] font-black truncate max-w-[140px]">
                      {tpl.target_audience}
                    </span>
                  )}
                  {tpl.level && (
                    <span className="rounded-full border border-violet-200 dark:border-violet-800 bg-white dark:bg-card px-2 py-0.5 text-[9px] font-bold text-muted-foreground">
                      {tpl.level}
                    </span>
                  )}
                </div>
              </div>

              {/* Rodapé: Botões "Ver preview" e "Criar trilha a partir deste template" */}
              <div className="mt-auto pt-3 border-t border-violet-100 dark:border-violet-900/40 grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const clonedForPreview: LearningTrackRecord = {
                      id: tpl.id,
                      user: user?.id || '',
                      title: tpl.title,
                      description: tpl.description,
                      target_audience: tpl.target_audience,
                      level: tpl.level,
                      category: tpl.category,
                      total_duration_hours: tpl.total_duration_hours,
                      journey_steps: tpl.journey_steps,
                      courses: (tpl.courses || []).map((c) => ({
                        ...c,
                        confirmed: false,
                      })),
                      is_ai_generated: false,
                      is_template: true,
                      status: 'em_andamento',
                      choices_confirmed: false,
                      created: new Date().toISOString(),
                      updated: new Date().toISOString(),
                    }
                    setPreviewTrack(clonedForPreview)
                  }}
                  className="rounded-xl border-violet-300 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 h-8 text-[11px] font-black gap-1 shadow-2xs"
                >
                  <Eye className="h-3 w-3" />
                  Ver preview
                </Button>

                <Button
                  type="button"
                  disabled={actionLoadingId === tpl.id}
                  onClick={() => void handleUseStaticTemplate(tpl)}
                  className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white h-8 text-[11px] font-black gap-1 shadow-xs"
                >
                  {actionLoadingId === tpl.id ? (
                    <RefreshCw className="h-3 w-3 animate-spin" />
                  ) : (
                    <Plus className="h-3 w-3" />
                  )}
                  Criar trilha
                </Button>
              </div>
            </Surface>
          ))}
        </div>
      )}

      {/* =========================================================
          MODAL: PREVIEW DA TRILHA COM SEQUÊNCIA DE CURSOS
          ========================================================= */}
      <Dialog open={!!previewTrack} onOpenChange={(v) => !v && setPreviewTrack(null)}>
        <DialogContent className="max-w-2xl rounded-3xl border border-violet-200 bg-card p-6 shadow-2xl dark:border-violet-800">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <span className="text-2xl">
                {previewTrack ? getTemplateEmoji(previewTrack.title) : '🎓'}
              </span>
              <DialogTitle className="text-lg font-black text-foreground">
                {previewTrack?.title}
              </DialogTitle>
            </div>
          </DialogHeader>

          {previewTrack && (
            <div className="space-y-5 pt-2">
              <p className="text-xs text-muted-foreground leading-relaxed">
                {previewTrack.description}
              </p>

              <div className="flex items-center gap-2 flex-wrap">
                {previewTrack.target_audience && (
                  <Badge variant="secondary" className="rounded-full text-[10px]">
                    Público: {previewTrack.target_audience}
                  </Badge>
                )}
                {previewTrack.level && (
                  <Badge
                    variant="outline"
                    className="rounded-full text-[10px] font-bold border-violet-300 dark:border-violet-700"
                  >
                    Nível: {previewTrack.level}
                  </Badge>
                )}
                {previewTrack.category && (
                  <Badge variant="outline" className="rounded-full text-[10px]">
                    Categoria: {previewTrack.category}
                  </Badge>
                )}
                {Boolean(previewTrack.total_duration_hours) && (
                  <Badge
                    variant="secondary"
                    className="rounded-full text-[10px] bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300"
                  >
                    ⏱️ {previewTrack.total_duration_hours}h estimadas
                  </Badge>
                )}
                {Boolean(previewTrack.courses?.length) && (
                  <Badge
                    variant="secondary"
                    className="rounded-full text-[10px] bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300"
                  >
                    📚 {previewTrack.courses?.length} cursos
                  </Badge>
                )}
              </div>

              {/* Etapa a Etapa da Jornada Curricular (journey_steps) */}
              {previewTrack.journey_steps && previewTrack.journey_steps.length > 0 && (
                <div className="p-4 rounded-2xl bg-gradient-to-br from-violet-50/70 via-purple-50/40 to-indigo-50/50 dark:from-violet-950/30 dark:via-purple-950/20 dark:to-indigo-950/30 border border-violet-200/80 dark:border-violet-800/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                      Jornada de Aprendizado Passo a Passo ({previewTrack.journey_steps.length}{' '}
                      etapas)
                    </span>
                    {previewTrack.total_duration_hours && (
                      <span className="text-[11px] font-bold text-violet-700 dark:text-violet-300">
                        Total ~{previewTrack.total_duration_hours}h
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {previewTrack.journey_steps.map((st) => (
                      <div
                        key={st.step}
                        className="p-3 rounded-xl bg-card/90 border border-violet-100 dark:border-violet-900/50 shadow-2xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 text-[10px] font-black">
                            Etapa {st.step}
                          </span>
                          {st.estimated_hours && (
                            <span className="text-[10px] text-muted-foreground font-semibold">
                              {st.estimated_hours}h
                            </span>
                          )}
                        </div>
                        <h4 className="text-xs font-bold text-foreground leading-snug">
                          {st.title}
                        </h4>
                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                          {st.goal}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Barra de Progresso com Marcos de Gamificação */}
              <div className="p-4 rounded-2xl bg-violet-50/40 dark:bg-violet-950/20 border border-violet-200/60 dark:border-violet-900/60 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-foreground flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                    Marcos de Conquista & Gamificação
                  </span>
                  <span className="font-black text-violet-600 text-sm">
                    {Math.round(
                      ((previewTrack.courses || []).filter((c) =>
                        Boolean(c.confirmed || previewTrack.choices_confirmed),
                      ).length /
                        Math.max(1, (previewTrack.courses || []).length)) *
                        100,
                    )}
                    %
                  </span>
                </div>

                <TrackMilestonesProgressBar
                  progressPercent={
                    ((previewTrack.courses || []).filter((c) =>
                      Boolean(c.confirmed || previewTrack.choices_confirmed),
                    ).length /
                      Math.max(1, (previewTrack.courses || []).length)) *
                    100
                  }
                  trackTitle={previewTrack.title}
                  trackId={previewTrack.id}
                />
              </div>

              {/* Painel de Status das Escolhas e Sequência */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-2xl bg-violet-50/60 dark:bg-violet-950/40 border border-violet-200/60 dark:border-violet-800/60">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <FolderKanban className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                      <span className="text-xs font-black text-foreground">
                        Sequência e Escolhas de Cursos ({previewTrack.courses?.length || 0})
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {previewTrack.is_template
                        ? 'Você pode visualizar a sequência curricular sugerida neste template.'
                        : 'Marque cada curso individualmente ou conclua as escolhas da série de uma vez.'}
                    </p>
                  </div>

                  {!previewTrack.is_template && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={togglingChoicesId === previewTrack.id}
                      onClick={() => void handleToggleChoices(previewTrack)}
                      className={cn(
                        'h-8 px-3 rounded-xl text-xs font-black shadow-xs gap-1.5 shrink-0 transition-all',
                        previewTrack.choices_confirmed
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-violet-600 hover:bg-violet-700 text-white',
                      )}
                    >
                      {togglingChoicesId === previewTrack.id ? (
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      ) : previewTrack.choices_confirmed ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>✅ Escolhas Concluídas (Reabrir)</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Concluir Escolhas da Série</span>
                        </>
                      )}
                    </Button>
                  )}
                </div>

                {/* Lista Interativa de Cursos com Checkbox / Botão de Conclusão */}
                <div className="space-y-2 max-h-[42vh] overflow-y-auto pr-1">
                  {(previewTrack.courses || []).map((c, idx) => {
                    const isCourseConfirmed = Boolean(c.confirmed || previewTrack.choices_confirmed)
                    return (
                      <div
                        key={c.id || idx}
                        className={cn(
                          'p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 shadow-2xs',
                          isCourseConfirmed
                            ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-900/60 ring-1 ring-emerald-500/10'
                            : 'bg-card border-violet-100 dark:border-violet-900/40 hover:border-violet-300',
                        )}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={cn(
                              'h-7 w-7 rounded-full font-black text-xs flex items-center justify-center shrink-0 transition-colors',
                              isCourseConfirmed
                                ? 'bg-emerald-600 text-white'
                                : 'bg-violet-600 text-white',
                            )}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-black text-foreground truncate">
                                {c.title}
                              </span>
                              {isCourseConfirmed && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 px-1.5 py-0.2 text-[9px] font-bold text-emerald-700 dark:text-emerald-300">
                                  Confirmado
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-muted-foreground flex items-center gap-1.5 flex-wrap">
                              <span>
                                Etapa {idx + 1} de {previewTrack.courses?.length || 0}
                              </span>
                              {c.duration_hours ? (
                                <span>· {c.duration_hours}h estimadas</span>
                              ) : null}
                              {(c as any).modules_count ? (
                                <span>· {(c as any).modules_count} módulos</span>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {onSelectCourse && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                onSelectCourse(c.id)
                                setPreviewTrack(null)
                              }}
                              className="h-7 px-2 text-[10px] font-bold text-violet-700 dark:text-violet-300 hover:bg-violet-100/60"
                            >
                              Ver no Catálogo
                            </Button>
                          )}

                          {!previewTrack.is_template ? (
                            <Button
                              type="button"
                              size="sm"
                              variant={isCourseConfirmed ? 'default' : 'outline'}
                              disabled={togglingChoicesId === previewTrack.id}
                              onClick={() => void handleToggleCourseConfirmed(previewTrack, idx)}
                              className={cn(
                                'h-7 px-2.5 rounded-xl text-[11px] font-black transition-all gap-1',
                                isCourseConfirmed
                                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                  : 'border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300',
                              )}
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              <span>{isCourseConfirmed ? 'Escolhido' : 'Escolher'}</span>
                            </Button>
                          ) : (
                            <CheckCircle2 className="h-4 w-4 text-violet-400 shrink-0" />
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Rodapé do Modal */}
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-violet-100 dark:border-violet-900/40">
                <div className="text-[11px] text-muted-foreground">
                  {!previewTrack.is_template && (
                    <span>
                      {previewTrack.choices_confirmed ? (
                        <strong className="text-emerald-600 dark:text-emerald-400">
                          ✅ Escolhas finalizadas nesta série
                        </strong>
                      ) : (
                        <span>
                          {(previewTrack.courses || []).filter((c) => Boolean(c.confirmed)).length}{' '}
                          de {previewTrack.courses?.length || 0} cursos confirmados
                        </span>
                      )}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      const t = previewTrack
                      setPreviewTrack(null)
                      setOnboardingTrack(t)
                    }}
                    className="rounded-xl text-xs font-bold gap-1 text-primary border-primary/30"
                  >
                    <Compass className="h-3.5 w-3.5" /> Onboarding da Trilha
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setPreviewTrack(null)}
                    className="rounded-xl text-xs font-bold"
                  >
                    Fechar
                  </Button>
                  {previewTrack.is_template ? (
                    <Button
                      type="button"
                      disabled={actionLoadingId === previewTrack.id}
                      onClick={() => void handleUseTemplate(previewTrack)}
                      className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black shadow-xs gap-1.5"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {actionLoadingId === previewTrack.id ? 'Salvando...' : 'Usar este template'}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      disabled={togglingChoicesId === previewTrack.id}
                      onClick={() => void handleToggleChoices(previewTrack)}
                      className={cn(
                        'rounded-xl text-xs font-black shadow-xs gap-1.5',
                        previewTrack.choices_confirmed
                          ? 'bg-amber-600 hover:bg-amber-700 text-white'
                          : 'bg-violet-600 hover:bg-violet-700 text-white',
                      )}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {previewTrack.choices_confirmed ? 'Reabrir Escolhas' : 'Concluir Escolhas'}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* =========================================================
          MODAL: ONBOARDING DO PACOTE / TRILHA
          ========================================================= */}
      <Dialog open={!!onboardingTrack} onOpenChange={(v) => !v && setOnboardingTrack(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-violet-200 bg-card p-6 shadow-2xl dark:border-violet-800">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-foreground flex items-center gap-2">
              <Compass className="h-5 w-5 text-primary" />
              Configurar Onboarding da Trilha / Pacote
            </DialogTitle>
          </DialogHeader>
          {onboardingTrack && (
            <UniversalOnboardingConfig
              scopeType="package"
              scopeId={onboardingTrack.id}
              scopeTitle={onboardingTrack.title}
              scopeSubtitle={onboardingTrack.description}
              onSaved={() => setOnboardingTrack(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* =========================================================
          CONFIRMAÇÃO DE EXCLUSÃO
          ========================================================= */}
      <AlertDialog open={!!trackToDelete} onOpenChange={(v) => !v && setTrackToDelete(null)}>
        <AlertDialogContent className="rounded-3xl border border-violet-200 dark:border-violet-800">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-black text-foreground">
              Excluir Trilha de Aprendizado?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground">
              Esta ação removerá a trilha &quot;{trackToDelete?.title}&quot; da sua conta. Os cursos
              originais continuarão disponíveis normalmente no catálogo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl text-xs font-bold">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleDeleteConfirm()}
              className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black"
            >
              Sim, Excluir Trilha
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
