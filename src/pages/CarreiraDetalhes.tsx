import React, { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Compass,
  Sparkles,
  DollarSign,
  TrendingUp,
  CheckCircle2,
  BookOpen,
  Wrench,
  HelpCircle,
  Share2,
  Award,
  Layers,
  GraduationCap,
  Briefcase,
  ChevronRight,
  Flame,
  Sun,
  ThumbsUp,
  AlertTriangle,
  Lightbulb,
  Rocket,
  Clock,
  ExternalLink,
  Target,
} from 'lucide-react'
import {
  getCareerBySlug,
  getRelatedCareers,
  awardCareerExplorationXp,
  type CareerRecord,
} from '@/services/careers'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'

export const CarreiraDetalhesPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { toast } = useToast()

  const [career, setCareer] = useState<CareerRecord | null>(null)
  const [related, setRelated] = useState<CareerRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [xpAwarded, setXpAwarded] = useState(false)

  useEffect(() => {
    let isMounted = true
    const loadCareer = async () => {
      if (!slug) return
      setLoading(true)
      try {
        const item = await getCareerBySlug(slug)
        if (isMounted) {
          setCareer(item)
          if (item) {
            const rel = await getRelatedCareers(item.area, item.slug, 6)
            if (isMounted) setRelated(rel)

            // Concede bônus de XP se logado
            if (user?.id) {
              const xpRes = await awardCareerExplorationXp(user.id, item.slug)
              if (xpRes.awarded && isMounted) {
                setXpAwarded(true)
                toast({
                  title: '✨ Conquista Desbloqueada!',
                  description: `Você ganhou +${xpRes.xp} XP por explorar a carreira de ${item.name}!`,
                })
              }
            }
          }
        }
      } catch (err) {
        console.error('Erro ao carregar detalhes da carreira:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadCareer()
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return () => {
      isMounted = false
    }
  }, [slug, user?.id, toast])

  const handleShare = () => {
    if (navigator.share) {
      navigator
        .share({
          title: career?.name
            ? `${career.name} — Guia de Carreira | MudarCurso`
            : 'Guia de Carreira',
          text: `Confira o guia completo da carreira de ${career?.name} na Comunidade MudarCurso`,
          url: window.location.href,
        })
        .catch(() => {})
    } else {
      navigator.clipboard.writeText(window.location.href)
      toast({
        title: 'Link copiado!',
        description: 'O link da carreira foi copiado para sua área de transferência.',
      })
    }
  }

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-48 w-full rounded-3xl" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <Skeleton className="h-96 lg:col-span-2 rounded-3xl" />
          <Skeleton className="h-96 rounded-3xl" />
        </div>
      </div>
    )
  }

  if (!career) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
          <Compass className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-foreground">Carreira não encontrada</h2>
        <p className="text-muted-foreground text-sm">
          A profissão que você está procurando não foi localizada em nossa base de dados.
        </p>
        <Button onClick={() => navigate('/comunidade/carreiras')} className="mt-4">
          Voltar para Carreiras
        </Button>
      </div>
    )
  }

  const details = career.details || {}
  const learningTracks = details.learning_tracks || []
  const suggestedCourses = details.suggested_courses || []
  const responsibilities = details.key_responsibilities || []
  const essentialSkills = details.essential_skills || career.skills || []
  const softSkills = details.soft_skills || []

  // Campos estendidos com fallback robusto
  const aboutText =
    career.about_text ||
    details.what_they_do ||
    `${career.description} Na prática, o profissional de ${career.name} atua em projetos das indústrias criativas na área de ${career.area}, combinando repertório técnico e visão de negócio. É uma função com entrada em nível ${career.level.toLowerCase()} e evolução rápida para quem constrói portfólio consistente.`

  const dayInTheLife =
    career.day_in_the_life ||
    `O dia a dia de um(a) ${career.name} inclui alinhamento inicial de briefing e prioridades com a equipe, execução focada das entregas centrais de ${career.name.toLowerCase()}, revisões técnicas com o time ou cliente e acompanhamento dos resultados do projeto.`

  const pros =
    career.pros && career.pros.length > 0
      ? career.pros
      : [
          'Trabalho criativo, flexível e com impacto prático real',
          'Possibilidade de atuação remota ou híbrida em múltiplos mercados',
          'Demanda crescente no mercado e valorização de profissionais qualificados',
          'Evolução acelerada com foco em portfólio e projetos reais',
        ]

  const cons =
    career.cons && career.cons.length > 0
      ? career.cons
      : [
          'Prazos dinâmicos e gerenciamento de demandas simultâneas',
          'Necessidade de aprendizado e atualização contínua de competências',
          'Renda variável ou maior exigência de comprovação no início da jornada',
        ]

  const tools =
    career.tools && career.tools.length > 0
      ? career.tools
      : details.tools_and_technologies && details.tools_and_technologies.length > 0
        ? details.tools_and_technologies
        : ['Notion', 'Figma', 'Slack', 'Google Workspace']

  const entryTips =
    career.entry_tips && career.entry_tips.length > 0
      ? career.entry_tips
      : details.entry_level_advice
        ? [details.entry_level_advice]
        : [
            `Construa 2 a 3 projetos práticos completos de ${career.name.toLowerCase()} em portfólio acessível.`,
            'Participe de comunidades da área para trocar experiências e buscar mentoria.',
            'Aprenda a comunicar com clareza o valor de negócio das suas entregas técnicas.',
          ]

  const careerTimeline =
    career.career_timeline && career.career_timeline.length > 0
      ? career.career_timeline
      : details.career_paths && details.career_paths.length > 0
        ? details.career_paths
        : [
            `${career.name} Júnior`,
            `${career.name} Pleno`,
            `${career.name} Sênior`,
            `Liderança Técnica / Head de ${career.area}`,
          ]

  const growthPotential =
    career.growth_potential ||
    details.market_trends ||
    `Com experiência e consistência nas entregas, o profissional de ${career.name} pode evoluir para posições de liderança técnica, gestão de projetos multidisciplinares ou atuação autônoma de alto ticket na área de ${career.area}.`

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-20 space-y-8">
      {/* Top Breadcrumb & Ações */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/40 pb-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Link
            to="/comunidade/carreiras"
            className="hover:text-primary transition-colors flex items-center gap-1.5 font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            Todas as carreiras
          </Link>
          <span>/</span>
          <span className="text-muted-foreground">{career.area}</span>
          <span>/</span>
          <span className="text-foreground font-semibold">{career.name}</span>
        </div>

        <div className="flex items-center gap-2">
          {xpAwarded && (
            <Badge
              variant="secondary"
              className="bg-amber-500/10 text-amber-700 dark:text-amber-400 gap-1 border-amber-500/20"
            >
              <Award className="w-3.5 h-3.5" />
              +15 XP Conquistado
            </Badge>
          )}
          <Button variant="outline" size="sm" onClick={handleShare} className="gap-1.5">
            <Share2 className="w-3.5 h-3.5" />
            Compartilhar
          </Button>
          <Button
            size="sm"
            onClick={() => navigate('/quiz-carreira')}
            className="gap-1.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 text-white shadow-2xs"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            Quiz de Carreira
          </Button>
        </div>
      </div>

      {/* Hero Header da Carreira */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-card via-card/95 to-primary/5 border border-border/70 p-6 sm:p-10 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-4 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
                <span className="text-base">{career.emoji || '💼'}</span>
                <span>{career.area}</span>
              </span>
              {career.featured && (
                <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 hover:bg-amber-500/20 border-amber-500/30 gap-1 font-semibold">
                  <Sparkles className="w-3 h-3" />
                  Carreira em Destaque
                </Badge>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-foreground font-display">
              {career.name}
            </h1>

            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
              {career.description}
            </p>
          </div>

          {/* Card Resumo de Salário e Nível */}
          <div className="w-full md:w-auto shrink-0 bg-background/90 backdrop-blur-xs p-5 rounded-2xl border border-border/80 shadow-2xs min-w-[260px] space-y-4">
            <div>
              <span className="text-xs text-muted-foreground block font-medium">
                Faixa Salarial Estimada
              </span>
              <span className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-1 mt-1">
                <DollarSign className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{career.salary_display || 'A combinar'}</span>
              </span>
            </div>

            <div className="pt-3 border-t border-border/50">
              <span className="text-xs text-muted-foreground block font-medium">
                Nível de Entrada Recomendado
              </span>
              <span className="text-sm font-semibold text-foreground flex items-center gap-1.5 mt-1">
                <TrendingUp className="w-4 h-4 text-primary shrink-0" />
                <span>{career.level}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Conteúdo Principal Dividido em Colunas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Coluna Esquerda: Sobre, Dia a dia, Pontos +/- , Trilhas, Dicas, Evolução */}
        <div className="lg:col-span-2 space-y-8">
          {/* Seção 1: Sobre a carreira */}
          <section className="bg-card rounded-2xl border border-border/60 p-6 md:p-8 space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-primary" />
              Sobre a carreira
            </h2>
            <p className="text-muted-foreground leading-relaxed text-base whitespace-pre-line">
              {aboutText}
            </p>
            {details.why_it_matters && (
              <div className="mt-4 p-4 rounded-xl bg-primary/5 border border-primary/15 text-sm text-foreground/90">
                <span className="font-semibold block mb-1 text-primary">
                  Por que essa função é crucial?
                </span>
                {details.why_it_matters}
              </div>
            )}
          </section>

          {/* Seção 2: Um dia na vida de um(a) [profissão] */}
          <section className="bg-card rounded-2xl border border-border/60 p-6 md:p-8 space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
              <Sun className="w-5 h-5 text-amber-500" />
              Um dia na vida de um(a) {career.name}
            </h2>
            <p className="text-muted-foreground leading-relaxed text-base whitespace-pre-line">
              {dayInTheLife}
            </p>

            {responsibilities.length > 0 && (
              <div className="pt-4 border-t border-border/50 space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                  Atividades recorrentes da rotina:
                </span>
                <ul className="space-y-2.5">
                  {responsibilities.map((resp, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-foreground/90">
                      <span className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" />
                      <span>{resp}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Seção 3: Pontos Positivos e Desafios (Pontos de Atenção) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Pontos Positivos */}
            <section className="bg-card rounded-2xl border border-emerald-500/20 p-6 space-y-4">
              <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                <ThumbsUp className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                Pontos positivos
              </h3>
              <ul className="space-y-2.5">
                {pros.map((pro, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-foreground/90">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>{pro}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Desafios / Pontos de Atenção */}
            <section className="bg-card rounded-2xl border border-amber-500/20 p-6 space-y-4">
              <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                Desafios e pontos de atenção
              </h3>
              <ul className="space-y-2.5">
                {cons.map((con, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-foreground/90">
                    <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0 mt-2" />
                    <span>{con}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Seção 4: Trilhas de Formação Recomendadas */}
          {learningTracks.length > 0 && (
            <section className="bg-card rounded-2xl border border-border/60 p-6 md:p-8 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-violet-600" />
                  Trilhas de formação
                </h2>
                <Badge variant="outline" className="border-violet-500/30 text-violet-600">
                  Recomendado
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                Caminhos recomendados de aprendizado contínuo dentro do ecossistema de cursos da
                MudarCurso para dominar esta profissão do básico ao avançado.
              </p>

              <div className="space-y-3">
                {learningTracks.map((track, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-border/70 bg-muted/20 hover:bg-muted/40 transition-colors space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-foreground text-sm sm:text-base flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-extrabold shrink-0">
                          {idx + 1}
                        </span>
                        {track.title}
                      </span>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        {track.duration && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {track.duration}
                          </span>
                        )}
                        {track.level && (
                          <Badge variant="secondary" className="text-[11px] font-normal">
                            {track.level}
                          </Badge>
                        )}
                      </div>
                    </div>
                    {track.description && (
                      <p className="text-xs sm:text-sm text-muted-foreground pl-8">
                        {track.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Seção 5: Dicas de entrada na área */}
          <section className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent rounded-2xl border border-amber-500/25 p-6 md:p-8 space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold text-amber-900 dark:text-amber-300 flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              Dicas de entrada na área
            </h2>
            <p className="text-sm text-muted-foreground">
              Passos práticos e acionáveis recomendados por mentores da MudarCurso para quem está
              começando:
            </p>
            <div className="space-y-3">
              {entryTips.map((tip, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 p-3.5 rounded-xl bg-background/80 border border-amber-500/20 text-sm text-foreground/90"
                >
                  <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{tip}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Seção 6: Potencial de crescimento e evolução de carreira */}
          <section className="bg-card rounded-2xl border border-border/60 p-6 md:p-8 space-y-5">
            <h2 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
              <Rocket className="w-5 h-5 text-violet-600" />
              Potencial de crescimento e evolução
            </h2>
            <p className="text-muted-foreground text-sm leading-relaxed">{growthPotential}</p>

            {/* Timeline visual dos cargos */}
            {careerTimeline.length > 0 && (
              <div className="pt-4 border-t border-border/50 space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-primary" />
                  Progressão típica de cargos:
                </span>
                <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-primary/20">
                  {careerTimeline.map((step, idx) => (
                    <div key={idx} className="relative flex items-start gap-3 group">
                      <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-primary/20 border-2 border-primary flex items-center justify-center group-hover:scale-110 transition-transform bg-background">
                        <span className="text-[10px] font-bold text-primary">{idx + 1}</span>
                      </div>
                      <div className="p-3 rounded-xl bg-muted/30 border border-border/60 flex-1 group-hover:border-primary/40 transition-colors">
                        <span className="font-semibold text-sm text-foreground block">{step}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Coluna Direita: Habilidades, Ferramentas, Cursos Recomendados e CTA */}
        <div className="space-y-6">
          {/* Habilidades Técnicas & Essenciais */}
          <div className="p-6 rounded-2xl bg-card border border-border/60 space-y-4">
            <h3 className="font-bold text-foreground flex items-center gap-2 text-base">
              <Sparkles className="w-4 h-4 text-primary" />
              Habilidades Necessárias
            </h3>
            <p className="text-xs text-muted-foreground">
              Competências técnicas mais demandadas pelos contratantes:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {essentialSkills.map((sk) => (
                <span
                  key={sk}
                  className="px-3 py-1 rounded-lg bg-background border border-border/70 text-xs font-medium text-foreground/90"
                >
                  {sk}
                </span>
              ))}
            </div>

            {softSkills.length > 0 && (
              <div className="pt-4 border-t border-border/40 space-y-2">
                <span className="text-xs font-semibold text-muted-foreground block">
                  Soft Skills Valorizadas
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {softSkills.map((sk) => (
                    <span
                      key={sk}
                      className="px-2.5 py-1 rounded-lg bg-muted text-xs text-muted-foreground font-medium"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Ferramentas do Dia a Dia */}
          {tools.length > 0 && (
            <div className="p-6 rounded-2xl bg-card border border-border/60 space-y-3">
              <h3 className="font-bold text-foreground flex items-center gap-2 text-base">
                <Wrench className="w-4 h-4 text-indigo-600" />
                Ferramentas do dia a dia
              </h3>
              <p className="text-xs text-muted-foreground">
                Softwares, plataformas e utilitários mais usados na função:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {tools.map((t) => (
                  <span
                    key={t}
                    className="px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 text-xs font-semibold"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Cursos Relacionados no Catálogo */}
          <div className="p-6 rounded-2xl bg-card border border-border/60 space-y-4">
            <h3 className="font-bold text-foreground flex items-center gap-2 text-base">
              <BookOpen className="w-4 h-4 text-primary" />
              Cursos para começar
            </h3>
            <p className="text-xs text-muted-foreground">
              Acelere sua evolução nesta profissão com aulas práticas, labs e certificados oficiais.
            </p>
            <div className="space-y-2">
              {suggestedCourses.length > 0 ? (
                suggestedCourses.map((c, i) => (
                  <Link
                    key={i}
                    to="/catalogo"
                    className="p-3 rounded-xl border border-border/70 bg-background hover:border-primary/40 flex items-center justify-between text-xs font-semibold text-foreground group transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Target className="w-3.5 h-3.5 text-primary" />
                      {c.title}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                ))
              ) : (
                <Link
                  to="/catalogo"
                  className="p-3 rounded-xl border border-border/70 bg-background hover:border-primary/40 flex items-center justify-between text-xs font-semibold text-foreground group transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Target className="w-3.5 h-3.5 text-primary" />
                    Explorar Catálogo de Formações
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary" />
                </Link>
              )}
            </div>

            <Button
              asChild
              variant="outline"
              size="sm"
              className="w-full text-xs font-semibold gap-1.5 mt-2"
            >
              <Link to="/catalogo">
                <span>Ver todos os cursos</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            </Button>
          </div>

          {/* Mini Banner Quiz */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white space-y-3 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-violet-200">
              Dúvida na escolha?
            </span>
            <p className="text-sm font-semibold leading-snug">
              Descubra se seu perfil combina com {career.name} no nosso teste vocacional gratuito.
            </p>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => navigate('/quiz-carreira')}
              className="w-full bg-white text-violet-900 hover:bg-white/90 font-bold"
            >
              Fazer Quiz Vocacional
            </Button>
          </div>
        </div>
      </div>

      {/* Carreiras Relacionadas na Mesma Área */}
      {related.length > 0 && (
        <section className="pt-8 border-t border-border/50 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl sm:text-2xl font-bold text-foreground">
                Outras profissões em {career.area}
              </h3>
              <p className="text-sm text-muted-foreground">
                Explore mais opções na mesma indústria criativa
              </p>
            </div>
            <Link
              to="/comunidade/carreiras"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Ver todas as 114 carreiras →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {related.map((rel) => (
              <Link
                key={rel.slug}
                to={`/comunidade/carreiras/${rel.slug}`}
                className="p-4 rounded-xl border border-border/70 bg-card hover:border-primary/50 transition-all hover:shadow-xs flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-semibold text-muted-foreground flex items-center gap-1">
                      <span>{rel.emoji || '💼'}</span>
                      <span>{rel.area}</span>
                    </span>
                    <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      {rel.salary_display}
                    </span>
                  </div>
                  <h4 className="font-bold text-foreground group-hover:text-primary transition-colors text-sm">
                    {rel.name}
                  </h4>
                  <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                    {rel.description}
                  </p>
                </div>
                <div className="pt-3 mt-3 border-t border-border/40 text-[11px] font-semibold text-primary flex items-center gap-1">
                  <span>Ver detalhes</span>
                  <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
export default CarreiraDetalhesPage
