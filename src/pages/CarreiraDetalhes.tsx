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
          title: career?.name || 'Guia de Carreira',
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
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-48 w-full rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-64 col-span-2 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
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
  const tools = details.tools_and_technologies || []
  const careerPaths = details.career_paths || []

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
              {details.summary || career.description}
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
        {/* Coluna Esquerda: O que faz, Responsabilidades, Trilhas */}
        <div className="lg:col-span-2 space-y-8">
          {/* Seção: O que faz na prática */}
          <section className="bg-card rounded-2xl border border-border/60 p-6 md:p-8 space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-primary" />
              O que faz na prática
            </h2>
            <p className="text-muted-foreground leading-relaxed text-base">
              {details.what_they_do ||
                `Na prática, o profissional de ${career.name} atua em projetos das indústrias criativas na área de ${career.area}, combinando repertório técnico e visão de negócio para transformar ideias em resultados de alto impacto.`}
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

          {/* Seção: Principais Responsabilidades */}
          {responsibilities.length > 0 && (
            <section className="bg-card rounded-2xl border border-border/60 p-6 md:p-8 space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                Principais Responsabilidades
              </h2>
              <ul className="space-y-3">
                {responsibilities.map((resp, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-foreground/90">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 mt-2 shrink-0" />
                    <span>{resp}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Seção: Trilhas de Formação Sugeridas */}
          {learningTracks.length > 0 && (
            <section className="bg-card rounded-2xl border border-border/60 p-6 md:p-8 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-violet-600" />
                  Trilhas de Formação
                </h2>
                <Badge variant="outline" className="border-violet-500/30 text-violet-600">
                  Recomendado
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                Caminhos recomendados de aprendizado contínuo dentro do ecossistema de cursos da
                MudarCurso.
              </p>

              <div className="space-y-3">
                {learningTracks.map((track, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-border/70 bg-muted/20 hover:bg-muted/40 transition-colors space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-foreground text-sm sm:text-base">
                        {track.title}
                      </span>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        {track.duration && <span>⏱️ {track.duration}</span>}
                        {track.level && (
                          <Badge variant="secondary" className="text-[11px] font-normal">
                            {track.level}
                          </Badge>
                        )}
                      </div>
                    </div>
                    {track.description && (
                      <p className="text-xs sm:text-sm text-muted-foreground">
                        {track.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Dica para Iniciantes */}
          {details.entry_level_advice && (
            <section className="p-6 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 space-y-2">
              <span className="font-bold text-sm text-amber-700 dark:text-amber-400 flex items-center gap-2">
                <Flame className="w-4 h-4" />
                Como dar o primeiro passo nesta carreira
              </span>
              <p className="text-sm text-foreground/80 leading-relaxed">
                {details.entry_level_advice}
              </p>
            </section>
          )}
        </div>

        {/* Coluna Direita: Habilidades, Ferramentas, Cursos e Relacionadas */}
        <div className="space-y-6">
          {/* Habilidades Técnicas & Essenciais */}
          <div className="p-6 rounded-2xl bg-card border border-border/60 space-y-4">
            <h3 className="font-bold text-foreground flex items-center gap-2 text-base">
              <Sparkles className="w-4 h-4 text-primary" />
              Habilidades Técnicas
            </h3>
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

          {/* Ferramentas e Tecnologias */}
          {tools.length > 0 && (
            <div className="p-6 rounded-2xl bg-card border border-border/60 space-y-3">
              <h3 className="font-bold text-foreground flex items-center gap-2 text-base">
                <Wrench className="w-4 h-4 text-indigo-600" />
                Ferramentas Mais Usadas
              </h3>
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

          {/* Cursos Sugeridos no Catálogo */}
          <div className="p-6 rounded-2xl bg-card border border-border/60 space-y-4">
            <h3 className="font-bold text-foreground flex items-center gap-2 text-base">
              <BookOpen className="w-4 h-4 text-primary" />
              Cursos Relacionados
            </h3>
            <p className="text-xs text-muted-foreground">
              Acelere sua evolução nesta profissão com aulas práticas e certificações.
            </p>
            <div className="space-y-2">
              {suggestedCourses.length > 0 ? (
                suggestedCourses.map((c, i) => (
                  <Link
                    key={i}
                    to="/catalogo"
                    className="p-3 rounded-xl border border-border/70 bg-background hover:border-primary/40 flex items-center justify-between text-xs font-semibold text-foreground group transition-colors"
                  >
                    <span>{c.title}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                ))
              ) : (
                <Link
                  to="/catalogo"
                  className="p-3 rounded-xl border border-border/70 bg-background hover:border-primary/40 flex items-center justify-between text-xs font-semibold text-foreground group transition-colors"
                >
                  <span>Explorar Catálogo de Formações</span>
                  <ChevronRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary" />
                </Link>
              )}
            </div>
          </div>

          {/* Caminhos de Carreira */}
          {careerPaths.length > 0 && (
            <div className="p-6 rounded-2xl bg-card border border-border/60 space-y-3">
              <h3 className="font-bold text-foreground flex items-center gap-2 text-base">
                <Layers className="w-4 h-4 text-muted-foreground" />
                Evolução da Carreira
              </h3>
              <div className="space-y-2 text-xs">
                {careerPaths.map((cp, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-foreground/80 font-medium">
                    <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-[10px]">
                      {idx + 1}
                    </span>
                    <span>{cp}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Mini Banner Quiz */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white space-y-3 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-violet-200">
              Dúvida na escolha?
            </span>
            <p className="text-sm font-semibold leading-snug">
              Descubra se seu perfil combina com {career.name} no nosso teste vocacional.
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
