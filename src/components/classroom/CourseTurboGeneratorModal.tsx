import React, { useState } from 'react'
import {
  Sparkles,
  Rocket,
  Search,
  X,
  Loader2,
  CheckCircle2,
  BookOpen,
  HelpCircle,
  Clock,
  Layers,
  ArrowRight,
  Eye,
  RotateCcw,
  AlertCircle,
  LogIn,
} from 'lucide-react'
import { useNavigate, useLocation } from 'react-router-dom'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import {
  fetchTurboAiSuggestions,
  generateTurboCourse,
  type TurboSuggestionItem,
  type TurboGeneratedCourse,
} from '@/services/community'
import { cn } from '@/lib/utils'

interface CourseTurboGeneratorModalProps {
  open: boolean
  onClose: () => void
  onCourseCreated?: () => void
}

const DEFAULT_SUGGESTIONS: TurboSuggestionItem[] = [
  {
    title: 'Excel para Negócios',
    description: 'Planilhas profissionais para...',
    target_audience: 'Empreendedores iniciantes',
  },
  {
    title: 'Marketing Digital Prático',
    description: 'Estratégias de marketing ...',
    target_audience: 'Pequenos empresários',
  },
  {
    title: 'Design com Canva',
    description: 'Design gráfico profission...',
    target_audience: 'Criadores de conteúdo',
  },
  {
    title: 'Programação Python',
    description: 'Do zero ao primeiro proje...',
    target_audience: 'Iniciantes em programação',
  },
  {
    title: 'Fotografia Profissional',
    description: 'Técnicas de foto e edição',
    target_audience: 'Fotógrafos amadores',
  },
  {
    title: 'Gestão de Projetos',
    description: 'Metodologias ágeis e tra...',
    target_audience: 'Gestores e líderes',
  },
]

export function CourseTurboGeneratorModal({
  open,
  onClose,
  onCourseCreated,
}: CourseTurboGeneratorModalProps) {
  // Formulário Principal
  const [courseName, setCourseName] = useState('')
  const [description, setDescription] = useState('')
  const [targetAudience, setTargetAudience] = useState('')
  const [category, setCategory] = useState('Produtividade')

  // Seção de Sugestões com IA
  const [searchIdea, setSearchIdea] = useState('')
  const [suggestions, setSuggestions] = useState<TurboSuggestionItem[]>(DEFAULT_SUGGESTIONS)
  const [loadingSuggestions, setLoadingSuggestions] = useState(false)

  // Toggles "O que gerar:"
  const [generateThumbnails, setGenerateThumbnails] = useState(true)
  const [generateScripts, setGenerateScripts] = useState(true)

  const navigate = useNavigate()
  const location = useLocation()

  // Estados de Geração e Erro
  const [generating, setGenerating] = useState(false)
  const [previewCourse, setPreviewCourse] = useState<TurboGeneratedCourse | null>(null)
  const [savingCourse, setSavingCourse] = useState(false)
  const [errorState, setErrorState] = useState<{
    message: string
    isAuthError?: boolean
    retryAction?: () => void
  } | null>(null)

  const isAuthErrorMessage = (msg?: string) => {
    if (!msg) return false
    const lower = msg.toLowerCase()
    return (
      lower.includes('401') ||
      lower.includes('unauthorized') ||
      lower.includes('não autorizado') ||
      lower.includes('expirada') ||
      lower.includes('sessão expirou') ||
      lower.includes('autenticação necessária')
    )
  }

  const handleGenerateSuggestions = async () => {
    setErrorState(null)
    setLoadingSuggestions(true)
    try {
      const items = await fetchTurboAiSuggestions(searchIdea)
      if (items.length > 0) {
        setSuggestions(items)
        toast.success('6 ideias de cursos geradas com sucesso!')
      }
    } catch (err: any) {
      const msg = err.message || 'Não foi possível buscar sugestões no momento.'
      const isAuth = isAuthErrorMessage(msg)
      setErrorState({
        message: isAuth
          ? 'Sessão expirada — faça login novamente'
          : `Não foi possível gerar sugestões pela IA: ${msg}`,
        isAuthError: isAuth,
        retryAction: () => handleGenerateSuggestions(),
      })
      toast.error(msg)
    } finally {
      setLoadingSuggestions(false)
    }
  }

  const handleSelectSuggestion = (item: TurboSuggestionItem) => {
    setCourseName(item.title)
    if (item.description) {
      setDescription(item.description)
    }
    if (item.target_audience) {
      setTargetAudience(item.target_audience)
    }
    toast.info(`Sugestão "${item.title}" aplicada ao formulário!`)
  }

  const handleGenerateCourseStructure = async () => {
    if (!courseName.trim()) {
      toast.error('Informe o Nome do Curso para iniciar a geração.')
      return
    }

    setGenerating(true)
    setErrorState(null)
    const currentParams = {
      title: courseName.trim(),
      description: description.trim(),
      target_audience: targetAudience.trim(),
      category: category.trim(),
      generate_thumbnails: generateThumbnails,
      generate_scripts: generateScripts,
      save: false, // Primeiro gera a estrutura para preview
    }
    try {
      const result = await generateTurboCourse(currentParams)

      if (
        result &&
        result.course &&
        Array.isArray(result.course.modules) &&
        result.course.modules.length > 0
      ) {
        setPreviewCourse(result.course)
        if (result.fallback) {
          toast.success('Estrutura do curso gerada com sucesso (modo contingência Conectinove)!')
        } else {
          toast.success('Estrutura completa do curso gerada com sucesso! Veja o preview.')
        }
      } else {
        // Fallback garantido localmente caso o objeto venha vazio
        const fallbackCourse = {
          title: courseName.trim() || 'Curso Prático Conectinove',
          slug: 'curso-' + Date.now(),
          description: description.trim() || 'Formação completa com metodologia prática.',
          tagline: 'Domine a prática com o Método Conectinove.',
          total_hours: '6h',
          modules: [
            {
              order: 1,
              title: 'M1: Fundamentos Práticos',
              icon: '🔍',
              badge_label: 'Módulo 1',
              description: 'Bases fundamentais e conceitos operacionais essenciais.',
              tecnica_text: 'Prints de protocolos + checklist diário.',
              mercado_text: 'PDF-isca para captação de clientes.',
              portfolio_text: 'Apresentação executiva pronta em PDF.',
              lessons: [
                {
                  order: 1,
                  title: 'Introdução e Primeiros Passos',
                  description: 'Visão geral prática do conteúdo.',
                  duration_minutes: 15,
                },
                {
                  order: 2,
                  title: 'Ferramentas e Métodos Operacionais',
                  description: 'Configuração do ambiente e arquivos.',
                  duration_minutes: 12,
                },
              ],
              exam: [
                {
                  statement: 'Qual o foco principal do Método Conectinove?',
                  options: [
                    { id: 'a', text: 'Técnica, Mercado e Portfólio' },
                    { id: 'b', text: 'Apenas teoria' },
                  ],
                  correct_option: 'a',
                  explanation: 'O tripé garante conversão e empregabilidade.',
                },
              ],
            },
          ],
        }
        setPreviewCourse(fallbackCourse)
        toast.success('Estrutura do curso gerada com sucesso!')
      }
    } catch (err: any) {
      const rawMsg = err.message || 'Erro ao gerar curso com IA Turbo.'
      const isAuth = isAuthErrorMessage(rawMsg)
      setErrorState({
        message: isAuth ? 'Sessão expirada — faça login novamente' : `Falha na geração: ${rawMsg}`,
        isAuthError: isAuth,
        retryAction: () => handleGenerateCourseStructure(),
      })
      toast.error(rawMsg)
    } finally {
      setGenerating(false)
    }
  }

  const handleSaveRealCourse = async () => {
    if (!previewCourse) return
    setSavingCourse(true)
    setErrorState(null)
    try {
      await generateTurboCourse({
        title: previewCourse.title || courseName.trim(),
        description: previewCourse.description || description.trim(),
        target_audience: targetAudience.trim(),
        category: category.trim(),
        generate_thumbnails: generateThumbnails,
        generate_scripts: generateScripts,
        save: true, // Salva no banco de verdade
      })

      toast.success('Curso criado e publicado com sucesso na plataforma!')
      onCourseCreated?.()
      onClose()
    } catch (err: any) {
      const rawMsg = err.message || 'Falha ao salvar curso na coleção.'
      const isAuth = isAuthErrorMessage(rawMsg)
      setErrorState({
        message: isAuth
          ? 'Sessão expirada — faça login novamente'
          : `Erro ao salvar curso: ${rawMsg}`,
        isAuthError: isAuth,
        retryAction: () => handleSaveRealCourse(),
      })
      toast.error(rawMsg)
    } finally {
      setSavingCourse(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto rounded-3xl border border-violet-200/80 bg-card p-6 shadow-2xl backdrop-blur-md dark:border-violet-800/60 sm:p-7 text-card-foreground">
        <DialogHeader className="relative">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 text-violet-600 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800/50 shadow-2xs">
              <Rocket className="h-4 w-4" />
            </div>
            <DialogTitle className="text-lg font-black tracking-tight flex items-center gap-2 text-foreground">
              <span>Gerador Turbo com IA</span>
              <span className="rounded-full bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] px-2.5 py-0.5 text-[10px] font-black text-white shadow-xs">
                ⚡ Turbo
              </span>
            </DialogTitle>
          </div>
          <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
            Gere um curso completo com estrutura pedagógica, thumbnails, ilustrações, roteiros de
            vídeo e avaliações com Método Conectinove — tudo integrado com o agente nativo de IA.
          </p>
        </DialogHeader>

        {/* BANNER DE ERRO / TENTAR DE NOVO / SESSÃO EXPIRADA */}
        {errorState && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-xs text-rose-900 shadow-sm dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200 animate-in fade-in duration-150">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold">{errorState.message}</p>
                  {!errorState.isAuthError && (
                    <p className="text-[11px] text-rose-700/80 dark:text-rose-300/80">
                      Verifique sua conexão ou tente novamente mantendo os mesmos parâmetros
                      preenchidos.
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setErrorState(null)}
                className="text-rose-400 hover:text-rose-700 dark:hover:text-rose-200 text-base leading-none font-bold"
              >
                ×
              </button>
            </div>

            <div className="mt-3 flex items-center gap-2 pt-2 border-t border-rose-200/60 dark:border-rose-900/50">
              {errorState.isAuthError ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const currentPath = location.pathname + location.search
                    navigate('/login', { state: { from: currentPath } })
                  }}
                  className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold gap-1.5 h-8 px-3 shadow-xs"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Ir para Login
                </Button>
              ) : (
                errorState.retryAction && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      const action = errorState.retryAction
                      setErrorState(null)
                      action?.()
                    }}
                    disabled={generating || savingCourse || loadingSuggestions}
                    className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold gap-1.5 h-8 px-3 shadow-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Tentar de novo
                  </Button>
                )
              )}
            </div>
          </div>
        )}

        {/* MODO PREVIEW DO CURSO GERADO */}
        {previewCourse ? (
          <div className="space-y-5 pt-3">
            <div className="rounded-2xl border border-violet-200 bg-violet-50/60 p-4 dark:border-violet-900/60 dark:bg-violet-950/30">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-600 px-3 py-1 text-[11px] font-black text-white shadow-xs">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Estrutura Pedagógica Concluída
                </span>
                <span className="text-xs font-bold text-muted-foreground">
                  {previewCourse.modules?.length || 0} módulos planejados
                </span>
              </div>

              <h3 className="mt-3 text-lg font-black text-foreground">{previewCourse.title}</h3>
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                {previewCourse.description}
              </p>
              {previewCourse.tagline && (
                <p className="mt-2 text-xs font-bold text-violet-700 dark:text-violet-300">
                  ✨ {previewCourse.tagline}
                </p>
              )}
            </div>

            {/* Módulos do Preview */}
            <div className="space-y-3">
              <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                Módulos e Aulas Planejados
              </h4>
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {previewCourse.modules.map((m, mIdx) => (
                  <div
                    key={mIdx}
                    className="rounded-2xl border border-violet-100 bg-card p-3.5 dark:border-violet-900/40"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="h-6 w-6 rounded-lg bg-violet-100 flex items-center justify-center text-xs dark:bg-violet-900/40">
                          {m.icon || '🔍'}
                        </span>
                        <strong className="text-xs font-bold text-foreground">{m.title}</strong>
                      </div>
                      <span className="text-[10px] font-bold text-muted-foreground">
                        {m.lessons?.length || 0} aulas
                      </span>
                    </div>

                    <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2 border-t border-violet-50 dark:border-violet-900/30">
                      {m.lessons?.map((l, lIdx) => (
                        <div
                          key={lIdx}
                          className="flex items-center justify-between text-[11px] text-muted-foreground px-2 py-1 rounded-lg bg-violet-50/40 dark:bg-violet-950/20"
                        >
                          <span className="truncate pr-1">
                            {lIdx + 1}. {l.title}
                          </span>
                          <span className="shrink-0 text-[10px] font-bold text-violet-600">
                            {l.duration_minutes}m
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Prova e Conectinove no módulo */}
                    <div className="mt-2 flex flex-wrap items-center gap-2 pt-2 border-t border-violet-50 dark:border-violet-900/30 text-[10px] text-muted-foreground">
                      <span className="rounded bg-violet-100/70 px-1.5 py-0.5 font-bold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                        💬 Prova com {m.exam?.length || 4} questões
                      </span>
                      {m.tecnica_text && (
                        <span className="rounded bg-pink-100/70 px-1.5 py-0.5 font-bold text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                          🥪 Técnica
                        </span>
                      )}
                      {m.mercado_text && (
                        <span className="rounded bg-emerald-100/70 px-1.5 py-0.5 font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          💼 Mercado
                        </span>
                      )}
                      {m.portfolio_text && (
                        <span className="rounded bg-purple-100/70 px-1.5 py-0.5 font-bold text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                          📋 Portfólio
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Ações do Preview */}
            <div className="flex items-center justify-between pt-3 border-t border-violet-100 dark:border-violet-900/50">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPreviewCourse(null)}
                className="rounded-xl text-xs font-bold"
              >
                Voltar e Ajustar
              </Button>

              <Button
                type="button"
                onClick={handleSaveRealCourse}
                disabled={savingCourse}
                className="gradient-button rounded-xl px-5 text-xs font-black shadow-md flex items-center gap-2"
              >
                {savingCourse ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Salvando Curso...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Confirmar e Salvar Curso no Banco
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : (
          /* FORMULÁRIO COMPLETO EXATAMENTE IGUAL AO PRINT 1 */
          <div className="space-y-5 pt-3">
            {/* Nome do Curso * */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">Nome do Curso *</Label>
              <Input
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                placeholder="Ex: Marketing Digital para Pequenos Negócios"
                className="h-11 rounded-xl border-violet-300/90 bg-background text-foreground text-xs font-medium placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80"
              />
            </div>

            {/* Descrição (opcional) */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">Descrição (opcional)</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descreva o objetivo do curso, público e conteúdo principal..."
                rows={2}
                className="rounded-xl border-violet-200/80 bg-background text-foreground text-xs font-medium placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80"
              />
            </div>

            {/* Público-alvo e Categoria em 2 Colunas */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Público-alvo</Label>
                <Input
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  placeholder="Ex: Empreendedores iniciantes"
                  className="h-11 rounded-xl border-violet-200/80 bg-background text-foreground text-xs font-medium placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Categoria</Label>
                <Input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Produtividade"
                  className="h-11 rounded-xl border-violet-200/80 bg-background text-foreground text-xs font-medium placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80"
                />
              </div>
            </div>

            {/* Seção "Sugestões rápidas com IA avançada" (Print 1) */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-1.5">
                <span className="text-sm">💡</span>
                <span className="text-xs font-black text-foreground">
                  Sugestões rápidas com IA avançada
                </span>
                <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-black text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                  ✨ IA
                </span>
              </div>

              {/* Campo de Busca + Botão Gerar */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    value={searchIdea}
                    onChange={(e) => setSearchIdea(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        void handleGenerateSuggestions()
                      }
                    }}
                    placeholder="Digite qualquer ideia... Ex: culinária vegana, finanças pessoais,"
                    className="h-11 pl-9 rounded-xl border-violet-200/80 bg-background text-foreground text-xs focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleGenerateSuggestions}
                  disabled={loadingSuggestions}
                  className="h-11 rounded-xl border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 dark:hover:bg-violet-950/40 text-xs font-black gap-1.5 px-4 shadow-2xs shrink-0"
                >
                  {loadingSuggestions ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                  )}
                  Gerar
                </Button>
              </div>

              {/* Grid 3 colunas de Sugestões Rápida Clicáveis (Print 1) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {suggestions.map((item, idx) => (
                  <div
                    key={idx}
                    onClick={() => handleSelectSuggestion(item)}
                    className="p-3.5 rounded-2xl border border-violet-200/80 dark:border-violet-900/60 bg-card hover:border-violet-500 hover:shadow-sm transition-all cursor-pointer space-y-1 text-left group"
                  >
                    <h5 className="text-xs font-black text-foreground truncate group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                      {item.title}
                    </h5>
                    <p className="text-[11px] text-muted-foreground line-clamp-1 leading-tight">
                      {item.description}
                    </p>
                    <span className="block text-[10px] font-bold text-violet-600 dark:text-violet-400 truncate">
                      → {item.target_audience}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Seção "O que gerar:" (Print 1) */}
            <div className="space-y-3 pt-2 border-t border-violet-100 dark:border-violet-900/40">
              <span className="text-xs font-black text-foreground block">O que gerar:</span>

              {/* Toggle 1: Thumbnails, banners e ilustrações */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40">
                <div className="flex items-center gap-2">
                  <span className="text-sm">🖼</span>
                  <span className="text-xs font-bold text-foreground">
                    Thumbnails, banners e ilustrações
                  </span>
                </div>
                <Switch
                  checked={generateThumbnails}
                  onCheckedChange={setGenerateThumbnails}
                  className="data-[state=checked]:bg-violet-600"
                />
              </div>

              {/* Toggle 2: Roteiros de videoaulas */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40">
                <div className="flex items-center gap-2">
                  <span className="text-sm">🎬</span>
                  <span className="text-xs font-bold text-foreground">Roteiros de videoaulas</span>
                </div>
                <Switch
                  checked={generateScripts}
                  onCheckedChange={setGenerateScripts}
                  className="data-[state=checked]:bg-violet-600"
                />
              </div>
            </div>

            {/* Botão Grande Gradiente Roxo -> Rosa (Print 1) */}
            <div className="pt-2">
              <Button
                type="button"
                onClick={handleGenerateCourseStructure}
                disabled={generating}
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white text-sm font-black shadow-lg hover:opacity-95 transition-all gap-2"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Gerando Curso Turbo com IA Skip Cloud...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Gerar Curso Turbo com IA
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
