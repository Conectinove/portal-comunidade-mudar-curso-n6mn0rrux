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
} from 'lucide-react'
import { Surface, Confetti } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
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
import {
  createLearningTrack,
  deleteLearningTrack,
  duplicateLearningTrack,
  generateAiLearningTrack,
  listLearningTracks,
  getLearningTracksStats,
  listUserLessonProgress,
} from '@/services/community'
import type { LearningTrackRecord, LearningTrackCourseItem } from '@/types/community'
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
  const [activeTab, setActiveTab] = useState<'create' | 'saved' | 'templates'>('saved')

  // Dados das trilhas e estatísticas
  const [tracks, setTracks] = useState<LearningTrackRecord[]>([])
  const [stats, setStats] = useState({
    totalCourses: 210,
    totalTracks: 20,
    totalCategories: 18,
    aiGeneratedTracks: 16,
  })
  const [loading, setLoading] = useState(false)
  const [confetti, setConfetti] = useState(false)
  const [completedLessonCourseIds, setCompletedLessonCourseIds] = useState<Set<string>>(new Set())

  // Formulário da aba "Criar com IA" / Configurar Nova Trilha
  const [objective, setObjective] = useState('')
  const [selectedAudience, setSelectedAudience] = useState('Jovem Primeiro Emprego')
  const [selectedLevel, setSelectedLevel] = useState('Intermediário')
  const [selectedCategory, setSelectedCategory] = useState<string>('Tecnologia & Dados')
  const [isGenerating, setIsGenerating] = useState(false)
  const [lastGeneratedAt, setLastGeneratedAt] = useState<number>(0)
  const [generationError, setGenerationError] = useState<string | null>(null)

  // Modais de Visualização e Confirmação
  const [previewTrack, setPreviewTrack] = useState<LearningTrackRecord | null>(null)
  const [trackToDelete, setTrackToDelete] = useState<LearningTrackRecord | null>(null)
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null)

  // Carregar lista de trilhas, stats e progresso
  const loadTracksData = async () => {
    setLoading(true)
    try {
      const [list, statsData, userProgress] = await Promise.all([
        listLearningTracks().catch((err) => {
          console.warn('Falha silenciosa ao obter trilhas:', err)
          return []
        }),
        getLearningTracksStats().catch((err) => {
          console.warn('Falha silenciosa ao obter estatísticas:', err)
          return {
            totalCourses: 210,
            totalTracks: 20,
            totalCategories: 18,
            aiGeneratedTracks: 16,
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
      const res = await generateAiLearningTrack({
        objective: objective.trim(),
        target_audience: selectedAudience,
        level: selectedLevel,
        category: selectedCategory,
        save: true,
      })

      if (res.success && res.track) {
        setConfetti(true)
        toast.success('Trilha criada com Inteligência Artificial!', {
          description: `"${res.track.title}" foi salva com sucesso nas suas Trilhas.`,
        })
        await loadTracksData()
        setActiveTab('saved')
      } else {
        throw new Error('Não foi possível gerar a trilha.')
      }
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

  // Usar Template
  const handleUseTemplate = async (template: LearningTrackRecord) => {
    if (!user) {
      toast.error('Sessão expirada — faça login novamente para salvar a trilha.')
      return
    }
    setActionLoadingId(template.id)
    try {
      await createLearningTrack({
        title: template.title,
        description: template.description,
        target_audience: template.target_audience,
        level: template.level,
        category: template.category,
        courses: template.courses,
        is_ai_generated: false,
        is_template: false,
      })
      setConfetti(true)
      toast.success('Template adicionado às suas Trilhas Salvas!')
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
    if (title.includes('Design')) return '🎨'
    if (title.includes('Web') || title.includes('Stack')) return '💻'
    if (title.includes('Marketing')) return '📱'
    if (title.includes('Office') || title.includes('Produtividade')) return '📊'
    if (title.includes('Idiomas')) return '🌍'
    if (title.includes('Gastronomia')) return '🍳'
    return '🎓'
  }

  return (
    <div className="space-y-4">
      <Confetti active={confetti} onDone={() => setConfetti(false)} />

      {/* CABEÇALHO OFICIAL EM FAIXA ÚNICA REFINADA */}
      <Surface className="p-3.5 sm:p-4 rounded-2xl border border-violet-200/80 dark:border-violet-900/50 bg-gradient-to-r from-violet-500/5 via-fuchsia-500/5 to-transparent shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="h-9 w-9 rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white flex items-center justify-center text-lg shadow-2xs shrink-0">
              🧠
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-black tracking-tight text-foreground truncate">
                  Trilhas Completas de Aprendizado
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 dark:bg-violet-950 px-2 py-0.5 text-[9px] font-black text-violet-700 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800 shrink-0">
                  <Sparkles className="h-2.5 w-2.5" /> IA
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-muted-foreground truncate">
                Crie trilhas personalizadas com IA · {stats.totalCourses} cursos disponíveis ·{' '}
                {tracks.length} trilhas no sistema
              </p>
            </div>
          </div>

          {/* Quick Stats Compactos na Faixa */}
          <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
            <span className="inline-flex items-center gap-1 rounded-lg bg-violet-50/80 dark:bg-violet-950/60 border border-violet-200/60 dark:border-violet-800 px-2 py-1 text-[10px] font-bold text-violet-700 dark:text-violet-300">
              <span>📚</span> {stats.totalCourses} cursos
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-fuchsia-50/80 dark:bg-fuchsia-950/60 border border-fuchsia-200/60 dark:border-fuchsia-800 px-2 py-1 text-[10px] font-bold text-fuchsia-700 dark:text-fuchsia-300">
              <Sparkles className="h-3 w-3" /> {stats.aiGeneratedTracks || 16} por IA
            </span>
          </div>
        </div>

        {/* NAVEGAÇÃO DE 3 ABAS COM PÍLULAS COMPACTAS */}
        <div className="flex items-center gap-1.5 pt-2 border-t border-violet-100 dark:border-violet-900/50">
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className={cn(
              'px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-2xs',
              activeTab === 'create'
                ? 'bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white shadow-xs'
                : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
            )}
          >
            <Sparkles className="h-3 w-3" />
            Criar com IA
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={cn(
              'px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-2xs',
              activeTab === 'saved'
                ? 'bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white shadow-xs'
                : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
            )}
          >
            <Layers className="h-3 w-3" />
            Trilhas Salvas ({savedTracks.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('templates')}
            className={cn(
              'px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-2xs',
              activeTab === 'templates'
                ? 'bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white shadow-xs'
                : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
            )}
          >
            <BookOpen className="h-3 w-3" />
            Templates ({templateTracks.length})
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

              {/* Público-Alvo (Chips compactos) */}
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
              </div>

              {/* Categoria Oficial Higienizada (sem 'Geral', 'Gerado por IA', 'Cursos Lab' ou 'desenvolvimento-pessoal') */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <span className="text-sm">🏷️</span> Categoria da Trilha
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
                          ? 'border-purple-600 bg-purple-600 text-white'
                          : 'border-violet-200 dark:border-violet-800 bg-card text-foreground/80 hover:border-purple-400',
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Nível do Aluno */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <span className="text-sm">📈</span> Nível de Proficiência
                </Label>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSelectedLevel(lvl)}
                      className={cn(
                        'rounded-full px-3 py-0.5 text-[11px] font-bold transition-all border shadow-2xs',
                        selectedLevel === lvl
                          ? 'border-fuchsia-600 bg-fuchsia-600 text-white'
                          : 'border-violet-200 dark:border-violet-800 bg-card text-foreground/80 hover:border-fuchsia-400',
                      )}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Botão de Geração com Gradiente Oficial e Proteção Debounce/Loading */}
              <div className="pt-1">
                <Button
                  type="submit"
                  disabled={isGenerating || !objective.trim()}
                  className="w-full sm:w-auto h-9 px-5 rounded-xl bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] hover:opacity-95 text-white font-black text-xs shadow-xs gap-1.5 disabled:opacity-50"
                >
                  {isGenerating ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      Consultando IA e Montando Sequência...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      Gerar Trilha Inteligente
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Surface>

          {/* ESTATÍSTICAS REAIS (CARD LATERAL COMPACTO) */}
          <div className="space-y-3">
            <Surface className="p-4 sm:p-5 rounded-2xl border border-violet-200 dark:border-violet-900/50 space-y-3.5 shadow-xs">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-violet-600" />
                <h3 className="text-sm font-black text-foreground">Estatísticas</h3>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {/* 1. Cursos Disponíveis */}
                <div className="p-2.5 rounded-xl bg-violet-50/60 dark:bg-violet-950/40 border border-violet-100 dark:border-violet-900/40 text-center space-y-0.5">
                  <div className="text-xl font-black text-violet-700 dark:text-violet-300">
                    {stats.totalCourses}
                  </div>
                  <div className="text-[10px] font-bold text-muted-foreground leading-tight">
                    Cursos Disponíveis
                  </div>
                </div>

                {/* 2. Trilhas Criadas */}
                <div className="p-2.5 rounded-xl bg-fuchsia-50/60 dark:bg-fuchsia-950/40 border border-violet-100 dark:border-violet-900/40 text-center space-y-0.5">
                  <div className="text-xl font-black text-fuchsia-700 dark:text-fuchsia-300">
                    {stats.totalTracks}
                  </div>
                  <div className="text-[10px] font-bold text-muted-foreground leading-tight">
                    Trilhas Criadas
                  </div>
                </div>

                {/* 3. Categorias */}
                <div className="p-2.5 rounded-xl bg-purple-50/60 dark:bg-purple-950/40 border border-violet-100 dark:border-violet-900/40 text-center space-y-0.5">
                  <div className="text-xl font-black text-purple-700 dark:text-purple-300">
                    {stats.totalCategories}
                  </div>
                  <div className="text-[10px] font-bold text-muted-foreground leading-tight">
                    Categorias
                  </div>
                </div>

                {/* 4. Geradas por IA */}
                <div className="p-2.5 rounded-xl bg-pink-50/60 dark:bg-pink-950/40 border border-violet-100 dark:border-violet-900/40 text-center space-y-0.5">
                  <div className="text-xl font-black text-pink-700 dark:text-pink-300">
                    {stats.aiGeneratedTracks || 16}
                  </div>
                  <div className="text-[10px] font-bold text-muted-foreground leading-tight">
                    Geradas por IA
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl border border-violet-100 dark:border-violet-900/40 bg-card space-y-1">
                <span className="text-[10px] font-black text-foreground block">
                  💡 Como funciona a geração?
                </span>
                <p className="text-[10px] text-muted-foreground leading-relaxed">
                  A IA analisa o objetivo pedagógico, cruza com a matriz de cursos e monta a ordem
                  cronológica ideal para máxima empregabilidade.
                </p>
              </div>
            </Surface>
          </div>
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
                  className="h-8 rounded-xl bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] hover:opacity-95 text-white text-xs font-black shadow-xs gap-1.5"
                >
                  <Sparkles className="h-3 w-3" />
                  Criar Minha Primeira Trilha
                </Button>
              </div>
            </Surface>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {savedTracks.map((track) => (
                <Surface
                  key={track.id}
                  className="group relative p-3.5 sm:p-4 rounded-2xl border border-violet-200/80 dark:border-violet-900/60 shadow-xs h-full flex flex-col hover:border-violet-400 transition-all bg-card"
                >
                  <div className="space-y-2.5">
                    {/* Faixa Superior: Ícone + Título + Ações */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="h-8 w-8 rounded-xl bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 flex items-center justify-center text-base shrink-0 shadow-2xs mt-0.5">
                          🧠
                        </span>
                        <div className="min-w-0">
                          <h3
                            className="text-xs font-black text-foreground tracking-tight line-clamp-2 min-h-[2.75rem] flex items-center leading-snug"
                            title={track.title}
                          >
                            {track.title}
                          </h3>
                          <div className="flex items-center gap-1.5 flex-wrap text-[10px] text-muted-foreground pt-0.5">
                            <span className="font-semibold">
                              {track.courses?.length || 0} cursos
                            </span>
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

                      {/* Botões de Ação: Ícones discretos visíveis no hover (sempre visíveis no mobile) */}
                      <div className="flex items-center gap-1 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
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

                    <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2 min-h-[2.5rem]">
                      {track.description}
                    </p>
                  </div>

                  {/* Sequência de Cursos em Pílulas Compactas Conectadas na base */}
                  <div className="mt-auto pt-3 border-t border-violet-100 dark:border-violet-900/40 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <BookOpen className="h-2.5 w-2.5" />
                        Sequência sugerida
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
                            className="inline-flex items-center rounded-md bg-violet-600/10 text-violet-700 dark:bg-violet-950/80 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800/60 px-1.5 py-0.5 text-[10px] font-bold truncate max-w-[120px]"
                            title={c.title}
                          >
                            {idx + 1}. {c.title}
                          </span>
                          {idx < Math.min(2, (track.courses?.length || 0) - 1) && (
                            <ArrowRight className="h-2.5 w-2.5 text-muted-foreground/60 shrink-0" />
                          )}
                        </React.Fragment>
                      ))}

                      {(track.courses?.length || 0) > 3 && (
                        <span className="rounded-md border border-violet-200 dark:border-violet-800 bg-card px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground">
                          +{(track.courses?.length || 0) - 3}
                        </span>
                      )}
                    </div>
                  </div>
                </Surface>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          ABA 3: TEMPLATES (GRID DENSO DE 2-3 COLUNAS)
          ========================================================= */}
      {activeTab === 'templates' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {templateTracks.map((tpl) => (
            <Surface
              key={tpl.id}
              className="group p-3.5 sm:p-4 rounded-2xl border border-violet-200/80 dark:border-violet-900/50 shadow-xs h-full flex flex-col hover:border-violet-400 transition-all bg-card"
            >
              <div className="space-y-2.5">
                {/* Topo: Ícone + Título com altura fixa de ~2.75rem e line-clamp-2 */}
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

              {/* Rodapé alinhado na base via mt-auto */}
              <div className="mt-auto pt-3 border-t border-violet-100 dark:border-violet-900/40">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPreviewTrack(tpl)}
                  className="w-full rounded-xl border-violet-300 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 h-8 text-xs font-black gap-1 shadow-2xs"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Ver preview
                </Button>
              </div>
            </Surface>
          ))}{' '}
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
                  <Badge variant="outline" className="rounded-full text-[10px]">
                    Nível: {previewTrack.level}
                  </Badge>
                )}
                {previewTrack.category && (
                  <Badge variant="outline" className="rounded-full text-[10px]">
                    Categoria: {previewTrack.category}
                  </Badge>
                )}
              </div>

              {/* Sequência detalhada de Cursos */}
              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                  <FolderKanban className="h-3.5 w-3.5" />
                  Sequência Cronológica dos Cursos ({previewTrack.courses?.length || 0})
                </h4>

                <div className="space-y-2 max-h-[40vh] overflow-y-auto pr-1">
                  {(previewTrack.courses || []).map((c, idx) => (
                    <div
                      key={c.id || idx}
                      className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card/70 flex items-center justify-between gap-3 shadow-2xs"
                    >
                      <div className="flex items-center gap-3">
                        <span className="h-7 w-7 rounded-full bg-violet-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div>
                          <div className="text-xs font-black text-foreground">{c.title}</div>
                          <div className="text-[10px] text-muted-foreground">
                            Etapa {idx + 1} de {previewTrack.courses?.length || 0}
                          </div>
                        </div>
                      </div>
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Ação: se for template, oferece botão 'Usar este template' */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-violet-100 dark:border-violet-900/40">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPreviewTrack(null)}
                  className="rounded-xl text-xs font-bold"
                >
                  Fechar
                </Button>
                {previewTrack.is_template && (
                  <Button
                    type="button"
                    disabled={actionLoadingId === previewTrack.id}
                    onClick={() => void handleUseTemplate(previewTrack)}
                    className="rounded-xl bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] hover:opacity-95 text-white text-xs font-black shadow-md gap-1.5"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {actionLoadingId === previewTrack.id ? 'Salvando...' : 'Usar este template'}
                  </Button>
                )}
              </div>
            </div>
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
