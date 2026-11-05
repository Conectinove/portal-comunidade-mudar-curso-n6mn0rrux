import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Heart,
  HelpCircle,
  Layers,
  Layout as LayoutIcon,
  Link as LinkIcon,
  List,
  LoaderCircle,
  Mail,
  MessageCircle,
  Minus,
  Quote,
  Send,
  Share2,
  Sparkles,
  Type,
  User,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { NewsletterBand } from '@/components/common/NewsletterBand'
import { ExitIntentPopup } from '@/components/common/ExitIntentPopup'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/contexts/AuthContext'
import {
  addComment,
  deleteCommentRecord,
  getPostBySlug,
  listComments,
  moderateComment,
  togglePostLike,
} from '@/services/community'
import type { CommentRecord, PostBlockItem, PostEmbedItem, PostRecord } from '@/types/community'
import { getUserPermissions } from '@/lib/roles'
import { MemberAvatar } from '@/components/community/CommunityUI'
import { InteractiveBlockRenderer } from '@/components/community/InteractiveBlockRenderer'
import { GuestAuthDialog } from '@/components/community/GuestAuthDialog'
import pb from '@/lib/pocketbase/client'

export default function PostPublicView() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [post, setPost] = useState<PostRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [liked, setLiked] = useState(false)
  const [likesCount, setLikesCount] = useState(0)
  const [leadEmail, setLeadEmail] = useState('')
  const [leadCaptured, setLeadCaptured] = useState(false)
  const [guestModalOpen, setGuestModalOpen] = useState(false)

  // Comentários do Post no detalhe
  const [comments, setComments] = useState<CommentRecord[]>([])
  const [loadingComments, setLoadingComments] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [submittingComment, setSubmittingComment] = useState(false)
  const [replyingTo, setReplyingTo] = useState<CommentRecord | null>(null)
  const [replyText, setReplyText] = useState('')
  const [submittingReply, setSubmittingReply] = useState(false)
  const [modifyingCommentId, setModifyingCommentId] = useState<string | null>(null)

  const perms = getUserPermissions(user)
  const isAdmin = perms.isAdminMaster

  useEffect(() => {
    if (!slug) return
    let active = true
    setLoading(true)
    getPostBySlug(slug)
      .then((data) => {
        if (!active) return
        if (data) {
          setPost(data)
          setLiked(Boolean(data.liked))
          setLikesCount(data.likes_count || 0)

          if (data.allow_comments !== false) {
            setLoadingComments(true)
            listComments(data.id)
              .then((loaded) => setComments(loaded))
              .catch(() => {})
              .finally(() => setLoadingComments(false))
          }

          // 1. Título do Documento / Aba
          const resolvedTitle = data.meta_title || data.seo_title || data.title || 'Artigo Oficial'
          document.title = `${resolvedTitle} · MudarCurso`

          // 2. Meta Tags (description, keywords, OG e Twitter)
          const resolvedDesc =
            data.meta_description ||
            data.seo_description ||
            data.subtitle ||
            data.content?.slice(0, 160) ||
            'Publicação da Comunidade MudarCurso.'
          const resolvedImage = data.og_image || data.cover_image || ''
          const resolvedKeywords = data.keywords || ''
          const currentUrl = window.location.href

          const setOrCreateMeta = (attr: 'name' | 'property', key: string, content: string) => {
            if (!content) return
            let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
            if (!el) {
              el = document.createElement('meta')
              el.setAttribute(attr, key)
              document.head.appendChild(el)
            }
            el.setAttribute('content', content)
          }

          setOrCreateMeta('name', 'description', resolvedDesc)
          if (resolvedKeywords) {
            setOrCreateMeta('name', 'keywords', resolvedKeywords)
          }
          setOrCreateMeta('property', 'og:title', resolvedTitle)
          setOrCreateMeta('property', 'og:description', resolvedDesc)
          setOrCreateMeta('property', 'og:url', currentUrl)
          setOrCreateMeta('property', 'og:type', 'article')
          if (resolvedImage) {
            setOrCreateMeta('property', 'og:image', resolvedImage)
            setOrCreateMeta('name', 'twitter:image', resolvedImage)
          }
          setOrCreateMeta('name', 'twitter:card', 'summary_large_image')
          setOrCreateMeta('name', 'twitter:title', resolvedTitle)
          setOrCreateMeta('name', 'twitter:description', resolvedDesc)
        } else {
          setPost(null)
        }
      })
      .catch(() => {
        if (active) setPost(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [slug])

  const handleLike = async () => {
    if (!post) return
    const nextLiked = !liked
    setLiked(nextLiked)
    setLikesCount((prev) => Math.max(0, prev + (nextLiked ? 1 : -1)))
    try {
      await togglePostLike(post.id, liked)
    } catch {
      setLiked(liked)
      setLikesCount(post.likes_count || 0)
    }
  }

  const handleLeadCapture = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!leadEmail.trim() || !leadEmail.includes('@')) {
      toast.error('Informe um e-mail válido.')
      return
    }
    setLeadCaptured(true)

    // Disparo no backend (hook) para integração ao CRM ativo (com registro em crm_logs)
    try {
      await pb.send('/backend/v1/crm/feed-event', {
        method: 'POST',
        body: {
          action_type: 'cta_lead',
          post_id: post.id,
          post_title: post.title || post.content.slice(0, 60),
          email: leadEmail.trim(),
          nome: user?.name || 'Leitor do Feed',
          user_id: user?.id || '',
        },
      })
    } catch (crmErr) {
      console.warn('[PostPublicView] Falha silenciosa no envio ao CRM:', crmErr)
    }

    toast.success('Inscrição confirmada com sucesso! ✨', {
      description: 'Você receberá os novos artigos e resumos direto no seu e-mail.',
    })
  }

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href)
    toast.success('Link do artigo copiado para a área de transferência!')

    // Gatilho CRM: convite / indicação compartilhada a partir de post público
    if (post) {
      void pb
        .send('/backend/v1/crm/feed-event', {
          method: 'POST',
          body: {
            action_type: 'convite_compartilhado',
            post_id: post.id,
            post_title: post.title || post.content.slice(0, 60),
            email: user?.email || '',
            nome: user?.name || 'Visitante do Feed',
            user_id: user?.id || '',
            metadata: {
              shared_from: 'public_view',
            },
          },
        })
        .catch(() => {
          /* falha silenciosa */
        })
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background">
        <LoaderCircle className="h-8 w-8 animate-spin text-violet-600 mb-3" />
        <p className="text-sm font-bold text-muted-foreground">Carregando publicação...</p>
      </div>
    )
  }

  if (!post) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background text-center">
        <div className="p-4 rounded-3xl bg-violet-50 dark:bg-violet-950/40 text-violet-600 mb-4">
          <BookOpen className="h-10 w-10" />
        </div>
        <h1 className="text-2xl font-black text-foreground">Publicação não encontrada</h1>
        <p className="text-sm text-muted-foreground mt-2 max-w-md">
          O artigo solicitado não existe ou pode ter sido movido. Verifique o link ou explore o Feed
          da comunidade.
        </p>
        <div className="mt-6 flex gap-3">
          <Button
            onClick={() => navigate('/comunidade/feed')}
            className="rounded-full font-black bg-violet-600 text-white"
          >
            Ir para o Feed
          </Button>
        </div>
      </div>
    )
  }

  const title = post.title || post.content.slice(0, 70) || 'Publicação'
  const subtitle = post.subtitle || ''
  const summary = post.summary || ''
  const coverImage = post.cover_image || post.og_image || ''
  const authorName = post.expand?.author?.name || 'Comunidade MudarCurso'
  const authorPhoto = post.expand?.author?.avatar
  const createdDate = new Date(post.created).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
  const layout = post.layout || 'editorial'
  const blocks: PostBlockItem[] =
    Array.isArray(post.content_blocks) && post.content_blocks.length > 0
      ? (post.content_blocks as PostBlockItem[])
      : Array.isArray(post.blocks) && post.blocks.length > 0
        ? post.blocks
        : []
  const embeds: PostEmbedItem[] = Array.isArray(post.embeds) ? post.embeds : []

  // Componente que renderiza um bloco individual
  const renderBlock = (block: PostBlockItem) => {
    switch (block.type) {
      case 'heading':
        return (
          <h2
            key={block.id}
            className="text-xl sm:text-2xl font-black text-foreground tracking-tight mt-8 mb-4"
          >
            {block.title || block.content}
          </h2>
        )
      case 'paragraph':
        return (
          <p
            key={block.id}
            className="text-base sm:text-lg text-foreground/90 leading-relaxed font-normal my-4 whitespace-pre-wrap"
          >
            {block.content}
          </p>
        )
      case 'quote':
        return (
          <blockquote
            key={block.id}
            className="my-6 border-l-4 border-violet-600 pl-4 py-1 italic bg-violet-50/50 dark:bg-violet-950/20 rounded-r-2xl"
          >
            <p className="text-base sm:text-lg text-foreground font-medium">"{block.content}"</p>
            {block.caption && (
              <cite className="block text-xs font-bold text-muted-foreground mt-2">
                — {block.caption}
              </cite>
            )}
          </blockquote>
        )
      case 'list':
        return (
          <ul
            key={block.id}
            className="my-4 space-y-2 list-disc list-inside text-base sm:text-lg text-foreground/90 leading-relaxed"
          >
            {(block.items || []).map((item, idx) => (
              <li key={idx} className="pl-1">
                {item}
              </li>
            ))}
          </ul>
        )
      case 'image':
        return (
          <figure key={block.id} className="my-6 rounded-2xl overflow-hidden border border-border">
            <img
              src={block.url}
              alt={block.caption || 'Imagem'}
              className="w-full max-h-[500px] object-cover"
            />
            {block.caption && (
              <figcaption className="p-2.5 text-center text-xs text-muted-foreground bg-muted/40">
                {block.caption}
              </figcaption>
            )}
          </figure>
        )
      case 'divider':
        return (
          <hr
            key={block.id}
            className="my-8 border-t-2 border-dashed border-violet-200 dark:border-violet-900"
          />
        )
      case 'cta':
        return (
          <div
            key={block.id}
            className="my-8 p-6 rounded-3xl bg-gradient-to-r from-violet-600 to-pink-600 text-white text-center shadow-lg"
          >
            <h3 className="text-xl font-black">{block.title || 'Deseja ir além?'}</h3>
            {block.content && (
              <p className="text-sm text-violet-100 mt-2 max-w-md mx-auto">{block.content}</p>
            )}
            {block.buttonText && (
              <a
                href={block.buttonUrl || '#'}
                className="mt-4 inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white text-violet-700 font-black text-sm shadow hover:bg-violet-50 transition"
              >
                {block.buttonText} <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
        )
      case 'quiz':
      case 'nps':
      case 'course':
      case 'referral':
      case 'iframe_tool':
        return (
          <InteractiveBlockRenderer
            key={block.id}
            block={block}
            onRequireAuth={() => setGuestModalOpen(true)}
            isGuest={!pb.authStore.isValid}
          />
        )
      default:
        return (
          <p key={block.id} className="text-base leading-relaxed my-3">
            {block.content}
          </p>
        )
    }
  }

  // Componente que renderiza um embed
  const renderEmbed = (emb: PostEmbedItem) => {
    let embedSrc = emb.url
    if (emb.type === 'youtube' && emb.url.includes('youtube.com/watch?v=')) {
      const vid = emb.url.split('v=')[1]?.split('&')[0]
      if (vid) embedSrc = `https://www.youtube.com/embed/${vid}`
    } else if (emb.type === 'youtube' && emb.url.includes('youtu.be/')) {
      const vid = emb.url.split('youtu.be/')[1]?.split('?')[0]
      if (vid) embedSrc = `https://www.youtube.com/embed/${vid}`
    }

    return (
      <div key={emb.id} className="my-6 rounded-2xl overflow-hidden border border-border shadow-sm">
        <div className="relative aspect-video bg-black/90">
          <iframe
            src={embedSrc}
            title={emb.caption || 'Embed player'}
            className="absolute inset-0 w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
        {emb.caption && (
          <div className="p-2.5 text-xs text-muted-foreground bg-muted/40 text-center">
            {emb.caption}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top Navigation Bar Pública */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 backdrop-blur-md px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/comunidade/feed"
            className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition"
          >
            <ArrowLeft className="h-4 w-4" /> Feed
          </Link>
          <span className="text-border">|</span>
          <span className="text-xs font-black bg-gradient-to-r from-violet-600 to-pink-600 bg-clip-text text-transparent">
            MudarCurso Editorial
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleShare}
            className="rounded-full text-xs font-bold gap-1.5 text-muted-foreground hover:text-foreground"
          >
            <Share2 className="h-3.5 w-3.5" /> Compartilhar
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleLike}
            className={`rounded-full text-xs font-bold gap-1.5 transition ${
              liked
                ? 'border-pink-300 text-pink-600 bg-pink-50 dark:bg-pink-950/40'
                : 'text-muted-foreground hover:text-pink-600'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-current' : ''}`} />
            {likesCount} Curtir
          </Button>
        </div>
      </header>

      {/* Conteúdo Principal — Renderizado de acordo com o LAYOUT selecionado */}
      <main className="flex-1 pb-16">
        {/* ================= LAYOUT 1: HERO GRANDE ================= */}
        {layout === 'hero' && (
          <div>
            {coverImage && (
              <div className="relative w-full h-[360px] sm:h-[480px] bg-muted overflow-hidden">
                <img
                  src={coverImage}
                  alt={title}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
                <div className="absolute bottom-6 left-0 right-0 max-w-4xl mx-auto px-4 sm:px-6">
                  <h1 className="text-2xl sm:text-4xl font-black text-foreground tracking-tight drop-shadow-sm">
                    {title}
                  </h1>
                  {subtitle && (
                    <p className="text-base sm:text-xl text-muted-foreground font-medium mt-2 max-w-2xl">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="max-w-3xl mx-auto px-4 sm:px-6 mt-8">
              {!coverImage && (
                <div className="mb-8">
                  <h1 className="text-3xl sm:text-5xl font-black tracking-tight">{title}</h1>
                  {subtitle && <p className="text-lg text-muted-foreground mt-2">{subtitle}</p>}
                </div>
              )}

              {/* Meta autor e data */}
              <div className="flex items-center gap-3 py-4 border-y border-border/70 mb-8 text-xs text-muted-foreground">
                <div className="h-9 w-9 rounded-full bg-violet-600 text-white flex items-center justify-center font-bold text-sm">
                  {authorName[0]}
                </div>
                <div>
                  <strong className="block text-foreground font-bold">{authorName}</strong>
                  <span>{createdDate} · 4 min de leitura</span>
                </div>
              </div>

              {/* Resumo executivo / TL;DR */}
              {summary && (
                <div className="p-4 rounded-2xl bg-violet-50/60 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/40 text-sm font-medium leading-relaxed mb-6">
                  <span className="font-black text-violet-700 dark:text-violet-300 block mb-1">
                    TL;DR:
                  </span>
                  {summary}
                </div>
              )}

              {/* Blocos ou Conteúdo Base */}
              {blocks.length > 0 ? (
                blocks.map(renderBlock)
              ) : (
                <div className="text-base sm:text-lg leading-relaxed whitespace-pre-wrap">
                  {post.content}
                </div>
              )}

              {/* Embeds */}
              {embeds.map(renderEmbed)}
            </div>
          </div>
        )}

        {/* ================= LAYOUT 2: MAGAZINE / 2 COLUNAS ================= */}
        {layout === 'magazine' && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
            <div className="mb-6">
              <span className="text-xs font-black uppercase tracking-wider text-pink-600 dark:text-pink-400">
                Editorial MudarCurso
              </span>
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-foreground mt-1.5">
                {title}
              </h1>
              {subtitle && (
                <p className="text-base sm:text-lg text-muted-foreground mt-2">{subtitle}</p>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Coluna Principal */}
              <div className="lg:col-span-8 space-y-4">
                {coverImage && (
                  <div className="rounded-3xl overflow-hidden border max-h-[420px]">
                    <img
                      src={coverImage}
                      alt={title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {summary && (
                  <div className="p-4 rounded-2xl bg-violet-50/60 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/40 text-sm font-medium leading-relaxed">
                    <span className="font-black text-violet-700 dark:text-violet-300 block mb-1">
                      Destaques:
                    </span>
                    {summary}
                  </div>
                )}

                {blocks.length > 0 ? (
                  blocks.map(renderBlock)
                ) : (
                  <div className="text-base sm:text-lg leading-relaxed whitespace-pre-wrap">
                    {post.content}
                  </div>
                )}

                {embeds.map(renderEmbed)}
              </div>

              {/* Barra Lateral Magazine */}
              <div className="lg:col-span-4 space-y-6">
                <div className="p-5 rounded-3xl bg-muted/30 border space-y-3 sticky top-20">
                  <h4 className="text-xs font-black uppercase text-muted-foreground tracking-wider">
                    Sobre a publicação
                  </h4>
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-violet-600 text-white flex items-center justify-center font-bold">
                      {authorName[0]}
                    </div>
                    <div>
                      <strong className="block text-sm font-black">{authorName}</strong>
                      <span className="text-xs text-muted-foreground">{createdDate}</span>
                    </div>
                  </div>

                  <hr className="border-border/60" />

                  <div>
                    <h5 className="text-xs font-bold text-foreground mb-1">Estrutura do Artigo</h5>
                    <ul className="text-xs text-muted-foreground space-y-1.5">
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-violet-600" /> Leitura aprofundada
                      </li>
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-violet-600" />{' '}
                        {blocks.length || 1} seções estruturadas
                      </li>
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-violet-600" /> Metodologia Planner
                        360
                      </li>
                    </ul>
                  </div>

                  <Button
                    onClick={handleShare}
                    variant="outline"
                    className="w-full rounded-2xl text-xs font-bold gap-2"
                  >
                    <Share2 className="h-3.5 w-3.5" /> Compartilhar com Colegas
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= LAYOUT 3: MINIMAL / NEWSLETTER ================= */}
        {layout === 'minimal' && (
          <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
            <div className="text-center space-y-3 mb-8">
              <span className="text-xs font-black text-violet-600 uppercase tracking-widest">
                Newsletter MudarCurso
              </span>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                {title}
              </h1>
              {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
              <div className="text-xs text-muted-foreground font-mono pt-1">
                {createdDate} · por {authorName}
              </div>
            </div>

            {summary && (
              <div className="p-4 rounded-2xl border-l-4 border-l-violet-600 bg-muted/30 text-xs sm:text-sm font-medium leading-relaxed my-6">
                {summary}
              </div>
            )}

            <div className="space-y-4">
              {blocks.length > 0 ? (
                blocks.map(renderBlock)
              ) : (
                <div className="text-base leading-relaxed whitespace-pre-wrap">{post.content}</div>
              )}
              {embeds.map(renderEmbed)}
            </div>
          </div>
        )}

        {/* ================= LAYOUT 4: EDITORIAL CLÁSSICO (DEFAULT) ================= */}
        {layout === 'editorial' && (
          <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
            <header className="space-y-3 border-b border-border/70 pb-6">
              <span className="text-xs font-black uppercase tracking-wider text-violet-600 dark:text-violet-400">
                Artigo Editorial
              </span>
              <h1 className="text-2xl sm:text-4xl font-black text-foreground tracking-tight leading-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
                  {subtitle}
                </p>
              )}

              <div className="flex items-center justify-between pt-3 text-xs text-muted-foreground">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-full bg-violet-600 text-white flex items-center justify-center font-bold text-xs">
                    {authorName[0]}
                  </div>
                  <div>
                    <strong className="block text-foreground font-bold">{authorName}</strong>
                    <span>{createdDate}</span>
                  </div>
                </div>

                <span className="font-mono text-[11px] bg-muted px-2.5 py-1 rounded-full">
                  Coluna Única
                </span>
              </div>
            </header>

            {coverImage && (
              <div className="rounded-3xl overflow-hidden border my-6 max-h-[460px]">
                <img
                  src={coverImage}
                  alt={title}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {summary && (
              <div className="p-4 rounded-2xl bg-violet-50/60 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/40 text-sm font-medium leading-relaxed">
                <strong className="font-black text-violet-700 dark:text-violet-300 block mb-1">
                  TL;DR:
                </strong>
                {summary}
              </div>
            )}

            <div className="space-y-4">
              {blocks.length > 0 ? (
                blocks.map(renderBlock)
              ) : (
                <div className="text-base sm:text-lg leading-relaxed whitespace-pre-wrap">
                  {post.content}
                </div>
              )}
              {embeds.map(renderEmbed)}
            </div>
          </article>
        )}

        {/* Card de Captação de Leads no rodapé do artigo (se ativado) */}
        {post.lead_capture_enabled && (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 mt-12">
            <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-violet-600 via-purple-600 to-pink-600 text-white shadow-xl">
              <div className="max-w-xl mx-auto text-center space-y-3">
                <div className="inline-flex p-3 rounded-2xl bg-white/10 backdrop-blur-xs mb-1">
                  <Mail className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-xl sm:text-2xl font-black">
                  {post.lead_capture_title || 'Quer receber resumos como este no seu e-mail?'}
                </h3>
                <p className="text-xs sm:text-sm text-violet-100 leading-relaxed">
                  Junte-se à nossa comunidade e receba semanalmente conteúdos curados, dicas de
                  estudo e hábitos para o mercado de trabalho.
                </p>

                {leadCaptured ? (
                  <div className="p-3.5 rounded-2xl bg-white/20 backdrop-blur-xs text-xs font-bold text-white flex items-center justify-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                    Você já está inscrito! Confira sua caixa de entrada em instantes.
                  </div>
                ) : (
                  <form
                    onSubmit={handleLeadCapture}
                    className="flex flex-col sm:flex-row gap-2 pt-2"
                  >
                    <Input
                      type="email"
                      value={leadEmail}
                      onChange={(e) => setLeadEmail(e.target.value)}
                      placeholder="Digite seu melhor e-mail..."
                      className="bg-white text-foreground rounded-full text-xs h-10 px-4 placeholder:text-muted-foreground border-0"
                    />
                    <Button
                      type="submit"
                      className="rounded-full bg-slate-900 hover:bg-black text-white font-black text-xs h-10 px-6 shrink-0 shadow-md"
                    >
                      {post.lead_capture_cta || 'Quero receber gratuitamente'}
                    </Button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Seção Completa de Comentários (respeitando allow_comments) */}
        {post.allow_comments !== false && (
          <section className="max-w-3xl mx-auto px-4 sm:px-6 mt-12">
            <div className="rounded-3xl border border-violet-100 bg-white p-6 dark:border-[#2e285d] dark:bg-[#1E1B4B]/80 shadow-xs">
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <div className="flex items-center gap-2">
                  <MessageCircle className="h-5 w-5 text-violet-600" />
                  <h3 className="text-lg font-black text-foreground">
                    Comentários ({comments.length})
                  </h3>
                </div>
                <span className="text-xs text-muted-foreground">Participe da conversa</span>
              </div>

              {/* Form para novo comentário */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  if (!user) {
                    setGuestModalOpen(true)
                    return
                  }
                  if (!commentText.trim()) return
                  setSubmittingComment(true)
                  try {
                    const { comment: saved, isPending } = await addComment(
                      post.id,
                      commentText.trim(),
                    )
                    if (isPending) {
                      toast.success(
                        'Comentário enviado para moderação! Ficará visível assim que aprovado pela equipe.',
                      )
                    } else {
                      setComments((prev) => [...prev, saved])
                      toast.success('Comentário publicado com sucesso!')
                    }
                    setCommentText('')
                  } catch {
                    toast.error('Não foi possível enviar o comentário.')
                  } finally {
                    setSubmittingComment(false)
                  }
                }}
                className="mt-4 flex gap-2"
              >
                <Input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={
                    user
                      ? 'Escreva um comentário amigável...'
                      : 'Crie sua conta para participar da conversa...'
                  }
                  onFocus={() => {
                    if (!user) setGuestModalOpen(true)
                  }}
                  className="rounded-full bg-violet-50/50 dark:bg-black/20 text-xs px-4"
                />
                <Button
                  type="submit"
                  disabled={submittingComment || (!user ? false : !commentText.trim())}
                  className="rounded-full bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs px-5"
                >
                  {submittingComment ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : (
                    'Comentar'
                  )}
                </Button>
              </form>

              {/* Lista de comentários */}
              <div className="mt-6 space-y-4">
                {loadingComments && (
                  <div className="flex justify-center py-6">
                    <LoaderCircle className="h-6 w-6 animate-spin text-violet-600" />
                  </div>
                )}

                {!loadingComments && comments.length === 0 && (
                  <p className="text-center text-xs text-muted-foreground py-6">
                    Nenhum comentário ainda. Seja a primeira pessoa a interagir!
                  </p>
                )}

                {comments
                  .filter((c) => !c.parent)
                  .map((c) => {
                    const replies = comments.filter((r) => r.parent === c.id)
                    const isAuthor = user?.id && c.author === user.id
                    const canModerate = isAdmin || isAuthor
                    const isPending = c.status === 'pendente'

                    return (
                      <div key={c.id} className="space-y-2">
                        <div className="flex gap-3 p-3 rounded-2xl bg-violet-50/40 dark:bg-black/20 border border-violet-100/50 dark:border-white/5">
                          <MemberAvatar user={c.expand?.author} size="sm" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <strong className="text-xs font-black text-foreground">
                                  {c.expand?.author?.name || 'Membro'}
                                </strong>
                                {isPending && (
                                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                    Pendente
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] text-muted-foreground">
                                {new Date(c.created).toLocaleDateString('pt-BR')}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-foreground/90 whitespace-pre-wrap leading-relaxed">
                              {c.content}
                            </p>

                            <div className="mt-2 flex items-center justify-between pt-1 border-t border-violet-100/40 dark:border-white/5">
                              <button
                                type="button"
                                onClick={() => {
                                  if (!user) {
                                    setGuestModalOpen(true)
                                    return
                                  }
                                  setReplyingTo(replyingTo?.id === c.id ? null : c)
                                  setReplyText('')
                                }}
                                className="text-[11px] font-bold text-violet-600 hover:underline"
                              >
                                {replyingTo?.id === c.id ? 'Cancelar' : 'Responder'}
                              </button>

                              {canModerate && (
                                <div className="flex items-center gap-1">
                                  {isAdmin && isPending && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          setModifyingCommentId(c.id)
                                          try {
                                            await moderateComment(c.id, 'aprovado')
                                            setComments((prev) =>
                                              prev.map((item) =>
                                                item.id === c.id
                                                  ? { ...item, status: 'aprovado' }
                                                  : item,
                                              ),
                                            )
                                            toast.success('Comentário aprovado!')
                                          } finally {
                                            setModifyingCommentId(null)
                                          }
                                        }}
                                        disabled={modifyingCommentId === c.id}
                                        className="rounded-full px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-950 dark:text-emerald-300"
                                      >
                                        Aprovar
                                      </button>
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          setModifyingCommentId(c.id)
                                          try {
                                            await moderateComment(c.id, 'rejeitado')
                                            setComments((prev) =>
                                              prev.filter((item) => item.id !== c.id),
                                            )
                                            toast.success('Comentário rejeitado.')
                                          } finally {
                                            setModifyingCommentId(null)
                                          }
                                        }}
                                        disabled={modifyingCommentId === c.id}
                                        className="rounded-full px-2 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-300"
                                      >
                                        Rejeitar
                                      </button>
                                    </>
                                  )}
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      setModifyingCommentId(c.id)
                                      try {
                                        await deleteCommentRecord(c.id)
                                        setComments((prev) =>
                                          prev.filter(
                                            (item) => item.id !== c.id && item.parent !== c.id,
                                          ),
                                        )
                                        toast.success('Comentário excluído.')
                                      } finally {
                                        setModifyingCommentId(null)
                                      }
                                    }}
                                    disabled={modifyingCommentId === c.id}
                                    className="text-[11px] text-red-600 hover:underline"
                                  >
                                    Excluir
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Input de resposta */}
                        {replyingTo?.id === c.id && (
                          <div className="ml-8 flex gap-2">
                            <Input
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder={`Respondendo a ${c.expand?.author?.name || 'membro'}...`}
                              className="rounded-full text-xs h-8 px-3"
                              autoFocus
                            />
                            <Button
                              type="button"
                              size="sm"
                              disabled={submittingReply || !replyText.trim()}
                              onClick={async () => {
                                setSubmittingReply(true)
                                try {
                                  const { comment: saved, isPending } = await addComment(
                                    post.id,
                                    replyText.trim(),
                                    c.id,
                                  )
                                  if (isPending) {
                                    toast.success('Resposta enviada para moderação!')
                                  } else {
                                    setComments((prev) => [...prev, saved])
                                    toast.success('Resposta publicada!')
                                  }
                                  setReplyText('')
                                  setReplyingTo(null)
                                } catch {
                                  toast.error('Erro ao enviar resposta.')
                                } finally {
                                  setSubmittingReply(false)
                                }
                              }}
                              className="rounded-full bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-8 px-3"
                            >
                              {submittingReply ? (
                                <LoaderCircle className="h-3 w-3 animate-spin" />
                              ) : (
                                'Enviar'
                              )}
                            </Button>
                          </div>
                        )}

                        {/* Respostas em 1 nível */}
                        {replies.length > 0 && (
                          <div className="ml-8 space-y-2 border-l-2 border-violet-200 dark:border-violet-900/60 pl-3">
                            {replies.map((reply) => {
                              const isReplyAuthor = user?.id && reply.author === user.id
                              const canModerateReply = isAdmin || isReplyAuthor
                              const isReplyPending = reply.status === 'pendente'

                              return (
                                <div
                                  key={reply.id}
                                  className="flex gap-2 p-2.5 rounded-2xl bg-white dark:bg-[#1E1B4B]/60 border border-violet-100/40 dark:border-white/5"
                                >
                                  <MemberAvatar user={reply.expand?.author} size="sm" />
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="flex items-center gap-1">
                                        <strong className="text-xs font-black text-foreground">
                                          {reply.expand?.author?.name || 'Membro'}
                                        </strong>
                                        {isReplyPending && (
                                          <span className="rounded-full bg-amber-100 px-1.5 py-0.2 text-[9px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                            Pendente
                                          </span>
                                        )}
                                      </div>
                                      <span className="text-[10px] text-muted-foreground">
                                        {new Date(reply.created).toLocaleDateString('pt-BR')}
                                      </span>
                                    </div>
                                    <p className="mt-1 text-xs text-foreground/90 whitespace-pre-wrap leading-relaxed">
                                      {reply.content}
                                    </p>

                                    {canModerateReply && (
                                      <div className="mt-1.5 flex items-center justify-end gap-1">
                                        {isAdmin && isReplyPending && (
                                          <>
                                            <button
                                              type="button"
                                              onClick={async () => {
                                                setModifyingCommentId(reply.id)
                                                try {
                                                  await moderateComment(reply.id, 'aprovado')
                                                  setComments((prev) =>
                                                    prev.map((item) =>
                                                      item.id === reply.id
                                                        ? { ...item, status: 'aprovado' }
                                                        : item,
                                                    ),
                                                  )
                                                  toast.success('Resposta aprovada!')
                                                } finally {
                                                  setModifyingCommentId(null)
                                                }
                                              }}
                                              disabled={modifyingCommentId === reply.id}
                                              className="rounded-full px-2 py-0.5 text-[9px] font-bold bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-950 dark:text-emerald-300"
                                            >
                                              Aprovar
                                            </button>
                                            <button
                                              type="button"
                                              onClick={async () => {
                                                setModifyingCommentId(reply.id)
                                                try {
                                                  await moderateComment(reply.id, 'rejeitado')
                                                  setComments((prev) =>
                                                    prev.filter((item) => item.id !== reply.id),
                                                  )
                                                  toast.success('Resposta rejeitada.')
                                                } finally {
                                                  setModifyingCommentId(null)
                                                }
                                              }}
                                              disabled={modifyingCommentId === reply.id}
                                              className="rounded-full px-2 py-0.5 text-[9px] font-bold bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-300"
                                            >
                                              Rejeitar
                                            </button>
                                          </>
                                        )}
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            setModifyingCommentId(reply.id)
                                            try {
                                              await deleteCommentRecord(reply.id)
                                              setComments((prev) =>
                                                prev.filter((item) => item.id !== reply.id),
                                              )
                                              toast.success('Resposta excluída.')
                                            } finally {
                                              setModifyingCommentId(null)
                                            }
                                          }}
                                          disabled={modifyingCommentId === reply.id}
                                          className="text-[11px] text-red-600 hover:underline"
                                        >
                                          Excluir
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )
                  })}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Faixa de Newsletter e Popup de Saída */}
      <NewsletterBand />
      <ExitIntentPopup />

      {/* Footer simples */}
      <footer className="border-t border-border/70 py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Comunidade MudarCurso · Todos os direitos reservados.
      </footer>

      {/* Dialog para visitantes interagirem com blocos */}
      <GuestAuthDialog
        open={guestModalOpen}
        onOpenChange={setGuestModalOpen}
        actionLabel="Interagir com Blocos e Enquetes"
        feature="geral"
        customTitle="Crie sua conta para participar da votação"
        customDescription="O Portal MudarCurso é aberto para leitura, mas para votar nas enquetes e enviar respostas às pesquisas, cadastre-se gratuitamente."
      />
    </div>
  )
}
