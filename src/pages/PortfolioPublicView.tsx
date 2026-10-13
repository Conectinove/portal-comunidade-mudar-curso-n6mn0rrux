import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  Instagram,
  Layers,
  LoaderCircle,
  Share2,
  Sparkles,
  User,
  GraduationCap,
  ArrowLeft,
  Crown,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  getPortfolioByUsername,
  listPortfolioItems,
  getPortfolioPhotoUrl,
  getPortfolioItemImageUrl,
  type PortfolioRecord,
  type PortfolioItemRecord,
} from '@/services/portfolio'
import { BrandLogo } from '@/components/common/BrandLogo'
import { NewsletterBand } from '@/components/common/NewsletterBand'
import { ExitIntentPopup } from '@/components/common/ExitIntentPopup'

export default function PortfolioPublicView() {
  const { username } = useParams<{ username: string }>()
  const [loading, setLoading] = useState(true)
  const [portfolio, setPortfolio] = useState<PortfolioRecord | null>(null)
  const [items, setItems] = useState<PortfolioItemRecord[]>([])
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!username) {
      setLoading(false)
      return
    }

    setLoading(true)
    getPortfolioByUsername(username)
      .then(async (port) => {
        setPortfolio(port)
        if (port) {
          const list = await listPortfolioItems(port.id)
          setItems(list)
        }
      })
      .catch((err) => {
        console.error('Erro ao carregar portfólio público:', err)
      })
      .finally(() => setLoading(false))
  }, [username])

  const handleShare = () => {
    if (typeof window === 'undefined') return
    const currentUrl = window.location.href
    if (navigator.share) {
      navigator
        .share({
          title: `Portfólio Profissional de ${portfolio?.display_name || username} - MudarCurso`,
          text: portfolio?.bio || 'Confira meus trabalhos e projetos práticos no MudarCurso!',
          url: currentUrl,
        })
        .catch(() => {
          navigator.clipboard.writeText(currentUrl)
          setCopied(true)
          toast.success('Link do portfólio copiado para a área de transferência! 📋')
          setTimeout(() => setCopied(false), 2500)
        })
    } else {
      navigator.clipboard.writeText(currentUrl)
      setCopied(true)
      toast.success('Link do portfólio copiado para a área de transferência! 📋')
      setTimeout(() => setCopied(false), 2500)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <LoaderCircle className="h-10 w-10 animate-spin text-violet-600 mb-4" />
        <p className="text-sm font-bold text-muted-foreground">
          Carregando portfólio profissional…
        </p>
      </div>
    )
  }

  if (!portfolio) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <div className="h-16 w-16 rounded-3xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300 grid place-items-center mb-4">
          <Briefcase className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-black text-foreground">Portfólio não encontrado</h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-md">
          Não encontramos nenhum portfólio cadastrado com o nome de usuário{' '}
          <strong className="text-foreground">@{username}</strong>.
        </p>
        <div className="mt-6 flex items-center gap-3">
          <Button asChild variant="outline" className="rounded-2xl">
            <Link to="/comunidade/feed">Ir para o Feed</Link>
          </Button>
          <Button asChild className="rounded-2xl bg-violet-600 text-white font-bold">
            <Link to="/curso/serpro">Criar meu Portfólio</Link>
          </Button>
        </div>
      </div>
    )
  }

  const photoUrl = getPortfolioPhotoUrl(portfolio)

  // Agrupa itens por curso / seções
  const groupedCoursesMap = new Map<string, { title: string; items: PortfolioItemRecord[] }>()

  items.forEach((item) => {
    const courseTitle =
      item.course_title ||
      (item.expand?.course ? item.expand.course.title : 'Projetos Práticos & Autorais')
    if (!groupedCoursesMap.has(courseTitle)) {
      groupedCoursesMap.set(courseTitle, { title: courseTitle, items: [] })
    }
    groupedCoursesMap.get(courseTitle)!.items.push(item)
  })

  const courseGroups = Array.from(groupedCoursesMap.values())

  return (
    <div className="min-h-screen bg-[#FAFAFC] dark:bg-[#0b0816] text-foreground">
      {/* Top Header Público */}
      <header className="sticky top-0 z-40 border-b border-violet-100/80 bg-white/90 backdrop-blur-md dark:border-white/5 dark:bg-[#120F24]/90 px-4 sm:px-8 py-3.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link to="/comunidade/feed" className="flex items-center gap-2.5">
            <BrandLogo variant="horizontal" size="sm" />
            <span className="hidden sm:inline-block rounded-full bg-violet-100 dark:bg-violet-950 px-2 py-0.5 text-[10px] font-black text-violet-700 dark:text-violet-300">
              PORTFÓLIO PROFISSIONAL
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleShare}
              className="rounded-xl border-violet-200 text-xs font-bold gap-1.5 hover:bg-violet-50 dark:border-white/10"
            >
              <Share2 className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
              <span>{copied ? 'Link Copiado!' : 'Compartilhar'}</span>
            </Button>

            <Button
              asChild
              size="sm"
              className="rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-xs font-black text-white shadow-xs hover:opacity-95"
            >
              <Link to="/comunidade/feed">
                <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Voltar ao Portal
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-8">
        {/* Cartão de Perfil Principal */}
        <section className="relative overflow-hidden rounded-[32px] border border-violet-100 bg-white p-6 sm:p-10 shadow-sm dark:border-white/5 dark:bg-[#171330]">
          {/* Fundo decorativo sutil */}
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-gradient-to-br from-violet-500/15 via-pink-500/10 to-transparent blur-3xl pointer-events-none" />

          <div className="relative flex flex-col md:flex-row items-start md:items-center gap-6 sm:gap-8">
            {/* Foto de perfil grande com badge */}
            <div className="relative shrink-0">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={portfolio.display_name}
                  className="h-28 w-28 sm:h-36 sm:w-36 rounded-3xl object-cover ring-4 ring-violet-500/20 shadow-md"
                />
              ) : (
                <div className="h-28 w-28 sm:h-36 sm:w-36 rounded-3xl bg-gradient-to-tr from-violet-600 to-pink-600 text-white grid place-items-center text-4xl sm:text-5xl font-black shadow-md">
                  {portfolio.display_name.charAt(0).toUpperCase()}
                </div>
              )}
              <div
                className="absolute -bottom-2 -right-2 flex items-center gap-1 rounded-full bg-amber-500 text-white px-2.5 py-0.5 text-[10px] font-black shadow-md"
                title="Membro Premium MudarCurso"
              >
                <Crown className="h-3 w-3" />
                <span>PRO</span>
              </div>
            </div>

            {/* Dados do Criador */}
            <div className="flex-1 space-y-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-black text-foreground">
                    {portfolio.display_name}
                  </h1>
                  <span className="text-xs font-bold text-muted-foreground">
                    @{portfolio.username}
                  </span>
                </div>

                {(portfolio.profession || portfolio.company) && (
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs sm:text-sm text-muted-foreground">
                    {portfolio.profession && (
                      <span className="inline-flex items-center gap-1.5 font-bold text-violet-600 dark:text-violet-400">
                        <Briefcase className="h-4 w-4" />
                        {portfolio.profession}
                      </span>
                    )}
                    {portfolio.company && (
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Building2 className="h-4 w-4" />
                        {portfolio.company}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {portfolio.bio && (
                <p className="text-xs sm:text-sm text-foreground/90 max-w-2xl leading-relaxed">
                  {portfolio.bio}
                </p>
              )}

              {/* Redes e Links Externos */}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                {portfolio.instagram && (
                  <a
                    href={`https://instagram.com/${portfolio.instagram.replace(/^@/, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-violet-100 bg-violet-50/50 px-3 py-1.5 text-xs font-black text-[#E1306C] hover:bg-violet-100 dark:border-white/5 dark:bg-white/5 dark:hover:bg-white/10 transition"
                  >
                    <Instagram className="h-3.5 w-3.5" />@{portfolio.instagram.replace(/^@/, '')}
                  </a>
                )}

                {portfolio.website && (
                  <a
                    href={
                      portfolio.website.startsWith('http')
                        ? portfolio.website
                        : `https://${portfolio.website}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-violet-100 bg-violet-50/50 px-3 py-1.5 text-xs font-black text-violet-700 hover:bg-violet-100 dark:border-white/5 dark:bg-white/5 dark:text-violet-300 dark:hover:bg-white/10 transition"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    <span>Website Oficial</span>
                    <ExternalLink className="h-3 w-3 opacity-60" />
                  </a>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleShare}
                  className="rounded-xl border-dashed border-violet-300 text-xs font-bold hover:bg-violet-50 dark:border-violet-700"
                >
                  <Copy className="mr-1.5 h-3.5 w-3.5" /> Copiar Link
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Estatísticas Rápidas */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-violet-100 bg-white p-4 text-center dark:border-white/5 dark:bg-[#171330]">
            <span className="block text-2xl font-black text-violet-600 dark:text-violet-400">
              {items.length}
            </span>
            <span className="text-[11px] font-bold text-muted-foreground uppercase">
              Projetos no Portfólio
            </span>
          </div>

          <div className="rounded-2xl border border-violet-100 bg-white p-4 text-center dark:border-white/5 dark:bg-[#171330]">
            <span className="block text-2xl font-black text-pink-600 dark:text-pink-400">
              {courseGroups.length}
            </span>
            <span className="text-[11px] font-bold text-muted-foreground uppercase">
              Cursos Vinculados
            </span>
          </div>

          <div className="rounded-2xl border border-violet-100 bg-white p-4 text-center dark:border-white/5 dark:bg-[#171330]">
            <span className="block text-2xl font-black text-emerald-600 dark:text-emerald-400">
              100%
            </span>
            <span className="text-[11px] font-bold text-muted-foreground uppercase">
              Verificado Comunidade
            </span>
          </div>

          <div className="rounded-2xl border border-violet-100 bg-white p-4 text-center dark:border-white/5 dark:bg-[#171330]">
            <span className="block text-2xl font-black text-amber-500">PRO</span>
            <span className="text-[11px] font-bold text-muted-foreground uppercase">
              Plano de Carreira
            </span>
          </div>
        </section>

        {/* Seções por Curso: "possibilidade de criar seu portfólio de cada curso" */}
        <section className="space-y-8">
          <div className="flex items-center justify-between border-b border-violet-100 pb-3 dark:border-white/5">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-violet-600 dark:text-violet-400" />
              <h2 className="text-lg font-black text-foreground">Trabalhos e Entregas por Curso</h2>
            </div>
            <span className="text-xs text-muted-foreground">
              {courseGroups.length} {courseGroups.length === 1 ? 'seção' : 'seções'} organizadas
            </span>
          </div>

          {courseGroups.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-violet-200 dark:border-white/10 p-12 text-center space-y-3">
              <Briefcase className="h-10 w-10 text-muted-foreground mx-auto stroke-1" />
              <h3 className="text-base font-black text-foreground">
                Nenhum projeto adicionado ainda
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Este criador ainda está preparando seus trabalhos práticos para publicação.
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              {courseGroups.map((group) => (
                <div
                  key={group.title}
                  className="rounded-[28px] border border-violet-100 bg-white p-5 sm:p-7 shadow-xs dark:border-white/5 dark:bg-[#171330] space-y-5"
                >
                  {/* Cabeçalho do Curso */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-violet-100/60 dark:border-white/5 pb-4">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-600 text-white shadow-xs">
                        <GraduationCap className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-black text-foreground">{group.title}</h3>
                        <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400">
                          {group.items.length}{' '}
                          {group.items.length === 1 ? 'trabalho entregue' : 'trabalhos entregues'}
                        </span>
                      </div>
                    </div>

                    <span className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 px-2.5 py-1 text-[10px] font-black">
                      <CheckCircle2 className="h-3 w-3" /> Projeto Validado
                    </span>
                  </div>

                  {/* Grid de Trabalhos do Curso */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {group.items.map((item) => {
                      const imgUrl = getPortfolioItemImageUrl(item)
                      return (
                        <div
                          key={item.id}
                          className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-violet-100 bg-violet-50/20 p-4 transition-all hover:border-violet-300 hover:shadow-md dark:border-white/5 dark:bg-white/5 dark:hover:border-violet-500/40"
                        >
                          <div className="space-y-3">
                            {imgUrl ? (
                              <div className="overflow-hidden rounded-xl bg-violet-100 dark:bg-violet-950">
                                <img
                                  src={imgUrl}
                                  alt={item.title}
                                  className="h-44 w-full object-cover transition duration-300 group-hover:scale-105"
                                />
                              </div>
                            ) : (
                              <div className="h-28 w-full rounded-xl bg-violet-100/60 dark:bg-white/5 grid place-items-center text-muted-foreground text-xs font-bold">
                                Sem anexo visual
                              </div>
                            )}

                            <div>
                              <h4 className="text-sm font-black text-foreground group-hover:text-violet-600 transition">
                                {item.title}
                              </h4>
                              {item.description && (
                                <p className="mt-1 text-xs text-muted-foreground leading-relaxed line-clamp-3">
                                  {item.description}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="pt-4 mt-3 border-t border-violet-100/60 dark:border-white/5 flex items-center justify-between">
                            {item.link ? (
                              <a
                                href={item.link}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-black text-violet-600 hover:underline dark:text-violet-400"
                              >
                                Ver projeto completo <ExternalLink className="h-3 w-3 ml-0.5" />
                              </a>
                            ) : (
                              <span className="text-[10px] text-muted-foreground">
                                Projeto Autoral
                              </span>
                            )}

                            <span className="text-[10px] text-muted-foreground">
                              {new Date(item.created).toLocaleDateString('pt-BR')}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Rodapé do Portfólio com CTA */}
        <footer className="mt-12 rounded-[28px] border border-violet-200/80 bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 p-8 text-center text-white shadow-lg space-y-4">
          <h3 className="text-xl sm:text-2xl font-black">
            Gostou dos projetos práticos deste criador?
          </h3>
          <p className="max-w-xl mx-auto text-xs sm:text-sm text-white/90 leading-relaxed">
            Faça parte da Comunidade MudarCurso, acesse cursos completos com inteligência artificial
            e crie sua própria vitrine profissional.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Button
              asChild
              className="rounded-2xl bg-white text-violet-900 font-black hover:bg-white/90 shadow-md text-xs sm:text-sm px-6 py-2.5"
            >
              <Link to="/comunidade/feed">Explorar Comunidade MudarCurso</Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleShare}
              className="rounded-2xl border-white/40 text-white hover:bg-white/10 text-xs sm:text-sm"
            >
              <Share2 className="mr-1.5 h-3.5 w-3.5" /> Compartilhar Este Portfólio
            </Button>
          </div>
        </footer>
      </main>

      {/* Faixa e Popup de Captação de Leads */}
      <NewsletterBand />
      <ExitIntentPopup />
    </div>
  )
}
