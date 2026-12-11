import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Crown,
  Check,
  ArrowRight,
  GraduationCap,
  ShieldCheck,
  Clock,
  Sparkles,
  BookOpen,
  Users,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Surface } from '@/components/community/CommunityUI'
import { EmptyState } from '@/components/design/PortalPrimitives'
import pb from '@/lib/pocketbase/client'
import type { CourseRecord } from '@/types/community'
import { detectTrackForCourse } from '@/components/classroom/StandardizeCatalogModal'
import { useCourseSearch } from '@/hooks/useCourseSearch'
import { FeedContentTypeFilter } from '@/components/feed/FeedContentTypeFilter'
import { WishlistButton } from '@/components/course/WishlistButton'
import { usePublicCourseReviews, getCourseRatingDisplay } from '@/services/publicCourseReviews'
import { RatingBadge } from '@/components/ratings/RatingStars'
import { canCreateContent } from '@/lib/embedPermissions'
import { useAuth } from '@/contexts/AuthContext'
import { SkeletonCardRows } from '@/components/design/PortalPrimitives'

// Painel Admin Master — mesmo motor de edição da Sala de Aula (carregamento lazy).
const PlanosECursosAdminPanel = lazy(() =>
  import('@/components/classroom/PlanosECursosAdminPanel').then((m) => ({
    default: m.PlanosECursosAdminPanel,
  })),
)

/**
 * Página "Planos e Cursos": plano Premium (R$ 29,90/mês — valor definido pelo usuário,
 * não inventado) + cursos reais da coleção `courses` do banco.
 */
export default function PlanosECursos() {
  const [courses, setCourses] = useState<CourseRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const { user } = useAuth()
  // Convenção do portal (CentralPostAdvancedEditor): quem pode criar conteúdo
  // vê a Edição Avançada — admin, admin_master, professor, aluno_premium, creator.
  // useMemo ANTES de qualquer retorno antecipado (sem hooks condicionais).
  const isAdminContentCreator = useMemo(() => canCreateContent(user?.role), [user?.role])
  // Nota média por curso — MESMA fonte da página /avaliacoes (course_reviews agregado).
  const { ratingsByCourse } = usePublicCourseReviews()
  const {
    query,
    setQuery,
    category,
    setCategory,
    priceRangeId,
    setPriceRangeId,
    contentTypes,
    toggleContentType,
    categories,
    priceRanges,
    filtered,
    hasActiveFilters,
    clearFilters,
  } = useCourseSearch(courses)

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    pb.collection('courses')
      .getFullList<CourseRecord>({
        filter: 'is_published = true',
        sort: '-is_destaque_home,-created',
        fields:
          'id,title,slug,description,category,price,original_price,course_cover,module_banner_image,accent_color,font_family,instructor_name,is_destaque_home,is_promocao_semana,rating,is_published',
        requestKey: null,
      })
      .then((records) => {
        if (!cancelled) setCourses(records)
      })
      .catch(() => {
        // Sem permissão de list ou erro de rede: mantém a lista vazia com estado de erro amigável
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const premiumPriceLabel = '29,90'

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-12 space-y-12">
      {/* Cabeçalho */}
      <header className="space-y-3 text-center">
        <Badge className="bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-[11px] font-black uppercase tracking-wider shadow-md">
          <Sparkles className="mr-1 h-3 w-3" />
          Planos e Cursos
        </Badge>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-foreground">
          Escolha como aprender no MudarCurso
        </h1>
        <p className="mx-auto max-w-2xl text-sm sm:text-base text-muted-foreground">
          Assine o Premium para desbloquear todo o portal ou escolha um curso avulso da nossa grade
          oficial — tudo com certificado e garantia.
        </p>
      </header>

      {/* Painel Admin Master — Edição Avançada (criar/editar aulas, personalizar curso,
          conectar landings). O próprio painel já renderiza null sem permissão
          (canCreateContent) e mantém todos os hooks antes do guarda. */}
      <Suspense fallback={null}>
        <PlanosECursosAdminPanel />
      </Suspense>

      {/* Seção 1: Plano Premium */}
      <section aria-labelledby="premium-plan-title" className="space-y-4">
        <h2 id="premium-plan-title" className="sr-only">
          Plano de assinatura Premium
        </h2>
        <Surface className="relative overflow-hidden rounded-[28px] border-2 border-amber-300/70 bg-gradient-to-br from-amber-50/70 via-white to-violet-50/70 p-6 sm:p-10 shadow-lg dark:border-amber-600/40 dark:bg-card/90">
          <div className="absolute -top-16 -right-16 h-48 w-48 rounded-full bg-amber-400/20 blur-3xl pointer-events-none" />
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-tr from-amber-400 to-violet-600 text-white shadow-md">
                  <Crown className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-foreground">Plano Premium</h3>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Assinatura mensal recorrente
                  </p>
                </div>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-sm font-bold text-muted-foreground">R$</span>
                <span className="text-5xl font-black tracking-tight text-foreground">
                  {premiumPriceLabel}
                </span>
                <span className="text-sm font-bold text-muted-foreground">/mês</span>
              </div>
              <p className="text-xs font-semibold text-muted-foreground">
                Cobrança recorrente via Asaas. Cancele quando quiser.
              </p>

              <ul className="space-y-2.5 pt-2">
                {[
                  'Materiais de apoio exclusivos com cadeado Premium',
                  'Certificados diferenciados e validação por QR Code',
                  'Badge 👑 de assinante no feed e no ranking',
                  'Suporte prioritário dentro da comunidade',
                ].map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2 text-sm text-foreground/90">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    <span className="font-semibold">{benefit}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap gap-3 pt-3">
                <Button
                  asChild
                  size="lg"
                  className="rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 font-black shadow-md hover:from-violet-700 hover:to-fuchsia-700"
                >
                  <Link to="/comunidade/premium">
                    Assinar o Premium
                    <ArrowRight className="ml-1 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: Sparkles, label: 'Experiência completa', desc: 'Todo o portal liberado' },
                { icon: ShieldCheck, label: 'Cancele anytime', desc: 'Sem multa nem fidelidade' },
                { icon: Clock, label: 'Acesso imediato', desc: 'Comece em minutos' },
                { icon: Users, label: 'Comunidade ativa', desc: 'Grupos e ranking XP' },
              ].map(({ icon: Icon, label, desc }) => (
                <div
                  key={label}
                  className="rounded-2xl border bg-card/80 p-4 space-y-1.5 shadow-xs"
                >
                  <Icon className="h-5 w-5 text-violet-500" />
                  <p className="text-xs font-black text-foreground">{label}</p>
                  <p className="text-[11px] text-muted-foreground">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </Surface>
      </section>

      {/* Seção 2: Cursos reais do banco */}
      <section aria-labelledby="courses-title" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h2
              id="courses-title"
              className="flex items-center gap-2 text-xl sm:text-2xl font-black tracking-tight text-foreground"
            >
              <BookOpen className="h-5 w-5 text-violet-500" />
              Cursos avulsos
            </h2>
            <p className="text-sm text-muted-foreground">
              Formações oficiais publicadas no portal — valores reais de inscrição.
            </p>
          </div>
          <Button asChild variant="outline" size="sm" className="rounded-full font-bold">
            <Link to="/catalogo">
              Ver catálogo completo
              <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        {/* Busca + filtros (client-side sobre a lista publicada) */}
        <div className="rounded-3xl border bg-card/70 p-4 shadow-xs space-y-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="busca-cursos"
              type="search"
              value={query}
              onChange={(ev) => setQuery(ev.target.value)}
              placeholder="Buscar curso por nome, descrição ou instrutor…"
              className="pl-9 rounded-full"
              aria-label="Buscar cursos por nome, descrição ou instrutor"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="filtro-categoria" className="text-xs font-bold">
                Categoria
              </Label>
              <select
                id="filtro-categoria"
                value={category}
                onChange={(ev) => setCategory(ev.target.value)}
                className="w-full rounded-full border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="todas">Todas as categorias</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="filtro-preco" className="text-xs font-bold">
                Faixa de preço
              </Label>
              <select
                id="filtro-preco"
                value={priceRangeId}
                onChange={(ev) => setPriceRangeId(ev.target.value)}
                className="w-full rounded-full border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="todas">Todos os preços</option>
                {priceRanges.map((range) => (
                  <option key={range.id} value={range.id}>
                    {range.label}
                  </option>
                ))}
              </select>
            </div>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="rounded-full font-bold"
              >
                <X className="mr-1 h-3.5 w-3.5" /> Limpar filtros
              </Button>
            )}
          </div>

          {/* Chips de tipo de conteúdo (mesma barra do feed) — filtro client-side */}
          <div className="space-y-1.5">
            <span className="block text-xs font-bold">Tipo de conteúdo</span>
            <FeedContentTypeFilter
              selected={contentTypes}
              onToggle={toggleContentType}
              onClear={clearFilters}
            />
          </div>

          <p className="text-xs font-semibold text-muted-foreground" aria-live="polite">
            {isLoading
              ? 'Carregando cursos…'
              : `${filtered.length} ${filtered.length === 1 ? 'curso encontrado' : 'cursos encontrados'}`}
          </p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-72 rounded-3xl border bg-muted/40 animate-pulse"
                aria-hidden="true"
              />
            ))}
          </div>
        ) : courses.length === 0 ? (
          <EmptyState
            icon={<GraduationCap className="h-6 w-6" />}
            title="Nenhum curso publicado no momento"
            description="Volte em breve — novas formações entram no ar continuamente."
            className="rounded-3xl border-dashed"
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<SlidersHorizontal className="h-5 w-5" />}
            title={
              contentTypes.length > 0
                ? 'Nenhum curso com esse tipo de conteúdo'
                : 'Nenhum curso encontrado'
            }
            description={
              contentTypes.length > 0
                ? 'Nenhuma aula deste(s) tipo(s) entre os cursos publicados. Limpe os filtros para ver todos os cursos.'
                : 'Tente outro termo de busca ou limpe os filtros para ver todos os cursos.'
            }
            action={
              <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                <X className="mr-1 h-3.5 w-3.5" /> Limpar filtros
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filtered.map((course) => {
              const track = detectTrackForCourse(course)
              const accentColor = course.accent_color || track.accent
              // Nota média do agregado público (mesma fonte da /avaliacoes),
              // com fallback para o campo rating do curso.
              const ratingDisplay = getCourseRatingDisplay(
                course.id,
                ratingsByCourse,
                course.rating,
              )
              const coverImage =
                course.course_cover ||
                course.module_banner_image ||
                `https://img.usecurling.com/p/800/450?q=${encodeURIComponent(track.coverKeyword)}`
              const hasPrice = typeof course.price === 'number' && course.price > 0

              return (
                <article
                  key={course.id}
                  className="group flex flex-col overflow-hidden rounded-3xl border bg-card shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                  style={{ borderColor: `${accentColor}55` }}
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-muted">
                    <img
                      src={coverImage}
                      alt={`Capa do curso ${course.title}`}
                      width={800}
                      height={450}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />

                    <span
                      className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-white shadow-md"
                      style={{ backgroundColor: accentColor }}
                    >
                      {track.name}
                    </span>
                    <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                      {hasPrice ? (
                        <span className="text-lg font-black text-white">
                          <span className="mr-1 text-[10px] font-bold text-white/80">R$</span>
                          {Number(course.price).toLocaleString('pt-BR', {
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 0,
                          })}
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-md">
                          Gratuito
                        </span>
                      )}
                      <span className="rounded-full bg-black/55 px-2 py-1 backdrop-blur-sm">
                        <RatingBadge average={ratingDisplay.average} count={ratingDisplay.count} />
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col gap-2 p-4 sm:p-5">
                    <h3 className="text-base font-black leading-snug tracking-tight text-foreground group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                      {course.title}
                    </h3>
                    <p className="line-clamp-2 text-xs text-muted-foreground">
                      {course.description ||
                        'Formação prática pelo Método MUDAR com certificado oficial.'}
                    </p>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                      <span className="text-[11px] font-semibold text-muted-foreground">
                        {course.instructor_name?.trim()
                          ? `Instrutor: ${course.instructor_name}`
                          : 'Equipe MudarCurso'}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <Button asChild size="sm" className="flex-1 rounded-full font-black">
                        <Link to={`/curso/${course.id}`}>
                          {hasPrice ? 'Garantir vaga' : 'Começar grátis'}
                          <ArrowRight className="ml-1 h-3.5 w-3.5" />
                        </Link>
                      </Button>
                      <WishlistButton
                        courseId={course.id}
                        variant="secondary"
                        iconOnly
                        className="shrink-0 rounded-full px-3"
                      />
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </main>
  )
}
