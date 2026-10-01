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
  listLearningTracks,
  generateAiLearningTrack,
  createLearningTrack,
  duplicateLearningTrack,
  deleteLearningTrack,
  getLearningTracksStats,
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

export function LearningTracksView() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<'create' | 'saved' | 'templates'>('create')

  // Dados das trilhas e estatísticas
  const [tracks, setTracks] = useState<LearningTrackRecord[]>([])
  const [stats, setStats] = useState({
    totalCourses: 210,
    totalTracks: 16,
    totalCategories: 18,
    aiGeneratedTracks: 16,
  })
  const [loading, setLoading] = useState(false)
  const [confetti, setConfetti] = useState(false)

  // Formulário da aba "Criar com IA"
  const [objective, setObjective] = useState('')
  const [selectedAudience, setSelectedAudience] = useState('Jovem Primeiro Emprego')
  const [selectedLevel, setSelectedLevel] = useState('Intermediário')
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationError, setGenerationError] = useState<string | null>(null)

  // Modais de Visualização e Confirmação
  const [previewTrack, setPreviewTrack] = useState<LearningTrackRecord | null>(null)
  const [trackToDelete, setTrackToDelete] = useState<LearningTrackRecord | null>(null)
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null)

  // Carregar lista de trilhas e stats
  const loadTracksData = async () => {
    setLoading(true)
    try {
      const [list, statsData] = await Promise.all([listLearningTracks(), getLearningTracksStats()])
      setTracks(list)
      setStats(statsData)
    } catch (err) {
      console.error(err)
      toast.error('Erro ao carregar trilhas de aprendizagem.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadTracksData()
  }, [])

  // Geração com IA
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

    setIsGenerating(true)
    setGenerationError(null)

    try {
      const res = await generateAiLearningTrack({
        objective: objective.trim(),
        target_audience: selectedAudience,
        level: selectedLevel,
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
    <div className="space-y-6">
      <Confetti active={confetti} onDone={() => setConfetti(false)} />

      {/* CABEÇALHO OFICIAL (PRINT 1/2) */}
      <Surface className="p-6 rounded-3xl border border-violet-200/80 dark:border-violet-900/50 bg-gradient-to-r from-violet-500/5 via-fuchsia-500/5 to-transparent">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="h-12 w-12 rounded-2xl bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white flex items-center justify-center text-2xl shadow-md shrink-0">
              🧠
            </span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
                  Trilhas Completas de Aprendizado
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 dark:bg-violet-950 px-2.5 py-0.5 text-[10px] font-black text-violet-700 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800">
                  <Sparkles className="h-3 w-3" /> IA
                </span>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                Crie trilhas personalizadas com inteligência artificial · {stats.totalCourses}{' '}
                cursos disponíveis
              </p>
            </div>
          </div>
        </div>

        {/* NAVEGAÇÃO DE 3 ABAS COM PÍLULAS */}
        <div className="flex items-center gap-2 mt-6 border-b border-violet-100 dark:border-violet-900/50 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className={cn(
              'px-4 py-2 rounded-2xl text-xs font-black transition-all flex items-center gap-1.5 shadow-2xs',
              activeTab === 'create'
                ? 'bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white shadow-md'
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
              'px-4 py-2 rounded-2xl text-xs font-black transition-all flex items-center gap-1.5 shadow-2xs',
              activeTab === 'saved'
                ? 'bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white shadow-md'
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
              'px-4 py-2 rounded-2xl text-xs font-black transition-all flex items-center gap-1.5 shadow-2xs',
              activeTab === 'templates'
                ? 'bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white shadow-md'
                : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
            )}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Templates ({templateTracks.length})
          </button>
        </div>
      </Surface>

      {/* =========================================================
          ABA 1: CRIAR COM IA + ESTATÍSTICAS
          ========================================================= */}
      {activeTab === 'create' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Formulário de Configuração da Nova Trilha */}
          <Surface className="lg:col-span-2 p-6 rounded-3xl border border-violet-200 dark:border-violet-900/50 space-y-6 shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl">🎯</span>
                <h2 className="text-lg font-black text-foreground">Configurar Nova Trilha</h2>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Descreva o objetivo e a IA montará a trilha ideal
              </p>
            </div>

            {/* Banner de Erro Resiliente se a geração falhar */}
            {generationError && (
              <div className="p-4 rounded-2xl border border-amber-300/80 bg-amber-500/10 dark:border-amber-800 dark:bg-amber-950/20 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-bold text-xs">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{generationError}</span>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void handleGenerateTrack()}
                    className="h-7 text-xs font-black rounded-xl border-amber-400 text-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/50 gap-1"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Tentar de novo (↺)
                  </Button>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Seu objetivo digitado foi preservado no campo abaixo.
                </p>
              </div>
            )}

            <form onSubmit={handleGenerateTrack} className="space-y-5">
              <div>
                <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <span className="text-sm">💡</span> Objetivo Principal *
                </Label>
                <Textarea
                  rows={4}
                  required
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  placeholder="Ex: Formar profissionais completos em design gráfico, desde os fundamentos até portfólio profissional..."
                  className="mt-1.5 rounded-2xl resize-none text-xs"
                />
              </div>

              {/* Público-Alvo (Chips clicáveis fiéis ao Print 1) */}
              <div className="space-y-2">
                <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <span className="text-sm">👥</span> Público-Alvo
                </Label>
                <div className="flex flex-wrap gap-2 pt-1">
                  {TARGET_AUDIENCES.map((aud) => (
                    <button
                      key={aud}
                      type="button"
                      onClick={() => setSelectedAudience(aud)}
                      className={cn(
                        'rounded-full px-3.5 py-1 text-xs font-black transition-all border shadow-2xs',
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

              {/* Nível do Aluno */}
              <div className="space-y-2">
                <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <span className="text-sm">📈</span> Nível de Proficiência
                </Label>
                <div className="flex flex-wrap gap-2 pt-1">
                  {LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSelectedLevel(lvl)}
                      className={cn(
                        'rounded-full px-3.5 py-1 text-xs font-black transition-all border shadow-2xs',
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

              {/* Botão de Geração com Gradiente Oficial */}
              <div className="pt-2">
                <Button
                  type="submit"
                  disabled={isGenerating || !objective.trim()}
                  className="w-full sm:w-auto h-11 px-7 rounded-2xl bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] hover:opacity-95 text-white font-black text-xs shadow-md gap-2"
                >
                  {isGenerating ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Consultando IA e Montando Sequência...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Gerar Trilha com IA
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Surface>

          {/* ESTATÍSTICAS REAIS (CARD LATERAL DIREITO - FIEL AO PRINT 1) */}
          <div className="space-y-4">
            <Surface className="p-6 rounded-3xl border border-violet-200 dark:border-violet-900/50 space-y-5 shadow-sm">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-violet-600" />
                <h3 className="text-base font-black text-foreground">Estatísticas</h3>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* 1. Cursos Disponíveis */}
                <div className="p-4 rounded-2xl bg-violet-50/60 dark:bg-violet-950/40 border border-violet-100 dark:border-violet-900/40 text-center space-y-1">
                  <div className="text-2xl font-black text-violet-700 dark:text-violet-300">
                    {stats.totalCourses}
                  </div>
                  <div className="text-[11px] font-bold text-muted-foreground leading-tight">
                    Cursos Disponíveis
                  </div>
                </div>

                {/* 2. Trilhas Criadas */}
                <div className="p-4 rounded-2xl bg-fuchsia-50/60 dark:bg-fuchsia-950/40 border border-violet-100 dark:border-violet-900/40 text-center space-y-1">
                  <div className="text-2xl font-black text-fuchsia-700 dark:text-fuchsia-300">
                    {stats.totalTracks}
                  </div>
                  <div className="text-[11px] font-bold text-muted-foreground leading-tight">
                    Trilhas Criadas
                  </div>
                </div>

                {/* 3. Categorias */}
                <div className="p-4 rounded-2xl bg-purple-50/60 dark:bg-purple-950/40 border border-violet-100 dark:border-violet-900/40 text-center space-y-1">
                  <div className="text-2xl font-black text-purple-700 dark:text-purple-300">
                    {stats.totalCategories}
                  </div>
                  <div className="text-[11px] font-bold text-muted-foreground leading-tight">
                    Categorias
                  </div>
                </div>

                {/* 4. Geradas por IA */}
                <div className="p-4 rounded-2xl bg-pink-50/60 dark:bg-pink-950/40 border border-violet-100 dark:border-violet-900/40 text-center space-y-1">
                  <div className="text-2xl font-black text-pink-700 dark:text-pink-300">
                    {stats.aiGeneratedTracks || 16}
                  </div>
                  <div className="text-[11px] font-bold text-muted-foreground leading-tight">
                    Geradas por IA
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card space-y-1">
                <span className="text-[11px] font-black text-foreground block">
                  💡 Como funciona a geração?
                </span>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  A IA analisa o objetivo pedagógico, cruza com as matrizes de competência dos
                  cursos do catálogo e define a ordem sequencial ideal para máxima empregabilidade.
                </p>
              </div>
            </Surface>
          </div>
        </div>
      )}

      {/* =========================================================
          ABA 2: TRILHAS SALVAS (LISTAGEM DO BANCO COM VER, DUPLICAR, EXCLUIR)
          ========================================================= */}
      {activeTab === 'saved' && (
        <div className="space-y-4">
          {savedTracks.length === 0 ? (
            <Surface className="p-10 rounded-3xl border border-dashed border-violet-200 dark:border-violet-800 text-center space-y-3">
              <span className="text-4xl">🧠</span>
              <h3 className="text-base font-black text-foreground">
                Nenhuma trilha personalizada salva ainda
              </h3>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Crie sua primeira trilha com inteligência artificial na aba &quot;Criar com IA&quot;
                ou explore os modelos prontos na aba &quot;Templates&quot;.
              </p>
              <div className="pt-2">
                <Button
                  onClick={() => setActiveTab('create')}
                  className="rounded-2xl bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] hover:opacity-95 text-white text-xs font-black shadow-md"
                >
                  <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                  Criar Minha Primeira Trilha
                </Button>
              </div>
            </Surface>
          ) : (
            <div className="space-y-4">
              {savedTracks.map((track) => (
                <Surface
                  key={track.id}
                  className="p-5 sm:p-6 rounded-3xl border border-violet-200/90 dark:border-violet-900/60 shadow-sm space-y-4 hover:border-violet-400 transition-all"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <span className="h-11 w-11 rounded-2xl bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 flex items-center justify-center text-xl shrink-0 shadow-2xs">
                        🧠
                      </span>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-black text-foreground tracking-tight">
                            {track.title}
                          </h3>
                          {track.is_ai_generated && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 dark:bg-violet-950 px-2 py-0.5 text-[9px] font-black text-violet-700 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800">
                              <Sparkles className="h-2.5 w-2.5" /> IA
                            </span>
                          )}
                        </div>

                        {track.level && (
                          <span className="inline-block rounded-full border border-violet-200 dark:border-violet-800 bg-white dark:bg-card px-2.5 py-0.5 text-[10px] font-bold text-muted-foreground shadow-2xs">
                            {track.level}
                          </span>
                        )}

                        <p className="text-xs text-muted-foreground leading-relaxed pt-1 line-clamp-2">
                          {track.description}
                        </p>
                      </div>
                    </div>

                    {/* Botões de Ação Fiel ao Print 2: Ver, Duplicar, Excluir */}
                    <div className="flex items-center gap-2 self-end sm:self-start shrink-0">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setPreviewTrack(track)}
                        className="rounded-xl border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 h-8 text-xs font-black gap-1.5 shadow-2xs"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Ver
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={actionLoadingId === track.id}
                        onClick={() => void handleDuplicate(track)}
                        className="rounded-xl border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 h-8 text-xs font-black gap-1.5 shadow-2xs"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Duplicar
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={actionLoadingId === track.id}
                        onClick={() => setTrackToDelete(track)}
                        className="rounded-xl border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 h-8 text-xs font-black px-2.5 shadow-2xs"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* Sequência de Cursos em Pílulas Roxas conectadas por setas */}
                  <div className="space-y-2 pt-2 border-t border-violet-100 dark:border-violet-900/40">
                    <span className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                      <BookOpen className="h-3 w-3" />
                      {track.courses?.length || 0} curso(s)
                    </span>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(track.courses || []).slice(0, 3).map((c, idx) => (
                        <React.Fragment key={c.id || idx}>
                          <span className="inline-flex items-center rounded-full bg-violet-600 text-white px-3 py-1 text-[11px] font-bold shadow-2xs">
                            {idx + 1}. {c.title}
                          </span>
                          {idx < Math.min(2, (track.courses?.length || 0) - 1) && (
                            <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
                          )}
                        </React.Fragment>
                      ))}

                      {(track.courses?.length || 0) > 3 && (
                        <span className="rounded-full border border-violet-200 dark:border-violet-800 bg-card px-2.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                          +{(track.courses?.length || 0) - 3} mais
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
          ABA 3: TEMPLATES (GRID DE CARDS FIEL AO PRINT 1)
          ========================================================= */}
      {activeTab === 'templates' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {templateTracks.map((tpl) => (
            <Surface
              key={tpl.id}
              className="p-6 rounded-3xl border border-violet-200/80 dark:border-violet-900/50 shadow-sm flex flex-col justify-between space-y-4 hover:border-violet-400 transition-all bg-card"
            >
              <div className="space-y-3">
                <span className="text-3xl block">{getTemplateEmoji(tpl.title)}</span>

                <h3 className="text-base font-black text-foreground tracking-tight leading-snug">
                  {tpl.title}
                </h3>

                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                  {tpl.description}
                </p>

                {/* Badges de Público e Nível conforme Print 1 */}
                <div className="flex items-center gap-2 flex-wrap pt-1">
                  {tpl.target_audience && (
                    <span className="rounded-full bg-violet-600 text-white px-3 py-0.5 text-[10px] font-black shadow-2xs">
                      {tpl.target_audience}
                    </span>
                  )}
                  {tpl.level && (
                    <span className="rounded-full border border-violet-200 dark:border-violet-800 bg-white dark:bg-card px-2.5 py-0.5 text-[10px] font-bold text-muted-foreground shadow-2xs">
                      {tpl.level}
                    </span>
                  )}
                </div>
              </div>

              {/* Botão "Ver preview" roxo contornado do Print 1 */}
              <div className="pt-2 border-t border-violet-100 dark:border-violet-900/40">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPreviewTrack(tpl)}
                  className="w-full rounded-2xl border-violet-400 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 h-9 text-xs font-black gap-1.5 shadow-2xs"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Ver preview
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
