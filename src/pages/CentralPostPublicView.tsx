import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import { usePageMeta } from '@/hooks/usePageMeta'
import { CentralInteractiveBlock } from '@/components/central/CentralInteractiveBlock'
import { CentralPostShareModal } from '@/components/central/CentralPostShareModal'
import { NewsletterFooterBlock } from '@/components/central/NewsletterFooterBlock'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { trackCentralPostEvent } from '@/services/centralAnalyticsService'
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  Edit3,
  Globe,
  Lock,
  MessageCircle,
  MessageSquare,
  Share2,
  Sparkles,
  User,
} from 'lucide-react'
import {
  DEFAULT_PARAGRAPH_STYLES,
  type CentralBlock,
  type CentralPost,
  type CentralPostStyles,
} from '@/services/centralNewsletterService'
import { PostCommentsSection } from '@/components/community/PostCommentsSection'
import { listComments, addComment, deleteComment } from '@/services/community'
import type { CommentRecord } from '@/types/community'
import { notifyPostCommented, notifyCommentReplied } from '@/services/feedNotificationService'
import { GuestAuthDialog } from '@/components/community/GuestAuthDialog'

export default function CentralPostPublicView() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user } = useAuth()
  const permissions = getUserPermissions(user)

  const [post, setPost] = useState<CentralPost | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [shareModalOpen, setShareModalOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const trackedViewRef = useRef(false)
  const trackedReadRef = useRef(false)

  // Comentários do post
  const [comments, setComments] = useState<CommentRecord[]>([])
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [guestAuthOpen, setGuestAuthOpen] = useState(false)
  const [guestActionText, setGuestActionText] = useState('comentar')

  useEffect(() => {
    let isMounted = true

    async function fetchPost() {
      if (!id) {
        setError('Post não informado.')
        setLoading(false)
        return
      }

      setLoading(true)
      setError(null)

      try {
        // Tenta buscar por ID direto ou por slug
        let record = null
        try {
          record = await pb.collection('central_posts').getOne(id, { requestKey: null })
        } catch {
          // Busca por slug se não for ID
          try {
            record = await pb
              .collection('central_posts')
              .getFirstListItem(`slug = "${id}"`, { requestKey: null })
          } catch {
            record = null
          }
        }

        if (!record) {
          throw new Error('Publicação não encontrada.')
        }

        const advStyles = record.advanced_styles || {}
        const data: CentralPost = {
          id: record.id,
          title: record.title || 'Boletim Oficial',
          subtitle: record.subtitle || '',
          slug: record.slug || '',
          content_html: record.content_html || '',
          content_text: record.content_text || '',
          status: record.status || 'rascunho',
          author_name: record.author_name || 'Equipe Editorial',
          cover_image: record.cover_image || '',
          published_at: record.published_at || record.created,
          created: record.created,
          updated: record.updated,
          recipients_count: record.recipients_count || 0,
          open_rate: record.open_rate || 0,
          click_rate: record.click_rate || 0,
          words_count: record.words_count || 0,
          canvas_bg_color: record.canvas_bg_color || '#6B03ED',
          post_bg_color: record.post_bg_color || '#F8EAFF',
          border_color: record.border_color || '#6B03ED',
          margin_px: record.margin_px ?? 51,
          margin_mode: record.margin_mode || 'individual',
          padding_px: record.padding_px ?? 30,
          padding_mode: record.padding_mode || 'all',
          border_radius_px: record.border_radius_px ?? 10,
          border_width_px: record.border_width_px ?? 0,
          advanced_styles: advStyles,
        }

        if (isMounted) {
          setPost(data)
          // Carregar comentários da publicação
          if (record?.id) {
            setCommentsLoading(true)
            listComments(record.id)
              .then((list) => {
                if (isMounted) setComments(list)
              })
              .catch((err) => {
                console.warn('Erro ao carregar comentários do post central:', err)
              })
              .finally(() => {
                if (isMounted) setCommentsLoading(false)
              })
          }
          // Rastrear visualização real
          if (!trackedViewRef.current && record?.id) {
            trackedViewRef.current = true
            const fromSource =
              searchParams.get('source') === 'feed' || document.referrer.includes('/comunidade')
                ? 'feed'
                : 'direct'
            void trackCentralPostEvent({
              postId: record.id,
              eventType: 'view',
              source: fromSource,
            })
          }
        }
      } catch (err: any) {
        console.error('Erro ao carregar post público:', err)
        if (isMounted) {
          setError(err?.message || 'Não foi possível carregar esta publicação.')
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    fetchPost()

    return () => {
      isMounted = false
    }
  }, [id, searchParams])

  // Rastrear conclusão de leitura com base no scroll
  useEffect(() => {
    if (!post?.id) return

    const handleScroll = () => {
      if (trackedReadRef.current) return
      const scrollY = window.scrollY || document.documentElement.scrollTop
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight
      if (totalHeight > 0) {
        const percent = (scrollY / totalHeight) * 100
        if (percent >= 80) {
          trackedReadRef.current = true
          void trackCentralPostEvent({
            postId: post.id,
            eventType: 'read_complete',
            scrollDepth: percent,
          })
        }
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
    }
  }, [post?.id])

  // Configuração de SEO e Metatags para WhatsApp e Redes
  const pageTitle =
    post?.advanced_styles?.meta_title ||
    (post?.title ? `${post.title} · Portal MudarCurso` : 'Boletim · Portal MudarCurso')
  const pageDescription =
    post?.advanced_styles?.meta_description ||
    post?.subtitle ||
    'Confira esta edição exclusiva com as novidades, dicas e avisos do Portal MudarCurso.'
  const pageImage =
    post?.advanced_styles?.og_image ||
    post?.cover_image ||
    'https://portal.mudarcurso.com.br/og-image.png'

  usePageMeta({
    title: pageTitle,
    description: pageDescription,
    ogImage: pageImage,
    ogType: 'article',
  })

  // Copiar link
  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      toast.success('Link público copiado!')
      setTimeout(() => setCopied(false), 2500)
    }
  }

  // Compartilhar WhatsApp direto
  const handleShareZap = () => {
    if (!post) return
    const text = `📰 *${post.title}*\n${post.subtitle ? `${post.subtitle}\n\n` : '\n'}Leia no Portal MudarCurso:\n${window.location.href}`
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank')
  }

  // Handlers de Comentários
  const handleAddComment = async (text: string): Promise<boolean> => {
    if (!post?.id) return false
    if (!user) {
      setGuestActionText('comentar')
      setGuestAuthOpen(true)
      return false
    }

    try {
      const { comment, isPending } = await addComment(post.id, text)
      setComments((prev) => [...prev, comment])
      if (isPending) {
        toast.info('Comentário enviado e aguardando aprovação.')
      } else {
        toast.success('Comentário publicado! +5 XP 🎉')
      }

      // Disparar notificação in-app para o autor
      void notifyPostCommented({
        postId: post.id,
        targetAuthorId: (post as any).author || undefined,
        actorName: user.name || 'Membro da Comunidade',
        commentSnippet: text,
        postTitle: post.title,
      })
      return true
    } catch (err: any) {
      console.error('Erro ao adicionar comentário:', err)
      toast.error(err?.message || 'Não foi possível enviar o comentário.')
      return false
    }
  }

  const handleAddReply = async (parentComment: CommentRecord, text: string): Promise<boolean> => {
    if (!post?.id) return false
    if (!user) {
      setGuestActionText('responder comentário')
      setGuestAuthOpen(true)
      return false
    }

    try {
      const { comment, isPending } = await addComment(post.id, text, parentComment.id)
      setComments((prev) => [...prev, comment])
      if (isPending) {
        toast.info('Resposta enviada e aguardando aprovação.')
      } else {
        toast.success('Resposta enviada! +5 XP 🎉')
      }

      // Notificar quem foi respondido
      if (parentComment?.id) {
        void notifyCommentReplied({
          parentCommentId: parentComment.id,
          actorName: user.name || 'Membro da Comunidade',
          replySnippet: text,
        })
      }
      return true
    } catch (err: any) {
      console.error('Erro ao responder comentário:', err)
      toast.error(err?.message || 'Não foi possível enviar a resposta.')
      return false
    }
  }

  const handleCommentDeleted = async (commentId: string) => {
    try {
      await deleteComment(commentId)
      setComments((prev) => prev.filter((c) => c.id !== commentId && c.parent !== commentId))
      toast.success('Comentário excluído.')
    } catch (err: any) {
      console.error('Erro ao excluir comentário:', err)
      toast.error('Erro ao excluir comentário.')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="h-10 w-10 rounded-full border-4 border-violet-600 border-t-transparent animate-spin mb-4" />
        <p className="text-sm font-bold text-muted-foreground">Carregando publicação...</p>
      </div>
    )
  }

  // Se for rascunho e não for admin_master, bloqueia
  const isDraft = post?.status !== 'publicado'
  const canViewDraft = permissions.isAdminMaster || permissions.isProfessor

  if (error || !post || (isDraft && !canViewDraft)) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4 text-center">
        <div className="max-w-md w-full p-8 rounded-3xl bg-card border border-border shadow-xl space-y-4">
          <div className="h-12 w-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-black text-foreground">
            {isDraft ? 'Publicação em Rascunho' : 'Publicação Não Encontrada'}
          </h2>
          <p className="text-xs text-muted-foreground">
            {isDraft
              ? 'Este boletim ainda não foi publicado e está visível apenas para os editores da publicação.'
              : error || 'O link pode estar quebrado ou ter sido removido.'}
          </p>
          <div className="pt-2 flex justify-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/comunidade/central')}
              className="rounded-xl text-xs font-bold"
            >
              Ir para a Central
            </Button>
            {isDraft && !user && (
              <Button
                size="sm"
                onClick={() => navigate('/login')}
                className="rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white"
              >
                Fazer Login
              </Button>
            )}
          </div>
        </div>
      </div>
    )
  }

  // Extrai estilos salvos exatamente do post
  const advancedStyles: Partial<CentralPostStyles> & { blocks?: CentralBlock[] } =
    post.advanced_styles || {}
  const blocks: CentralBlock[] = advancedStyles.blocks || []

  const canvasBg = advancedStyles.canvasBg || '#532299'
  const postBg = advancedStyles.postBg || '#ffffff'
  const textColor = advancedStyles.textColor || '#111827'
  const fontFamily = advancedStyles.fontFamily || 'Inter, sans-serif'
  const borderRadius = advancedStyles.borderRadius !== undefined ? advancedStyles.borderRadius : 24
  const padding = advancedStyles.padding !== undefined ? advancedStyles.padding : 32
  const borderWidth = advancedStyles.borderWidth !== undefined ? advancedStyles.borderWidth : 0
  const borderColor = advancedStyles.borderColor || 'transparent'
  const margin = advancedStyles.margin !== undefined ? advancedStyles.margin : 24
  const paragraphStyles = {
    ...DEFAULT_PARAGRAPH_STYLES,
    ...(advancedStyles.paragraphStyles || {}),
  }

  const dateValue = post.published_at || post.created
  const formattedDate = dateValue
    ? new Date(dateValue).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    : 'Recentemente'

  return (
    <div
      className="min-h-screen text-foreground transition-colors duration-200 flex flex-col items-center justify-start antialiased"
      style={{ backgroundColor: canvasBg }}
    >
      {/* Barra de Notificação Superior (se for Rascunho) */}
      {isDraft && (
        <div className="w-full bg-amber-500 text-slate-950 px-4 py-2 text-center text-xs font-black flex items-center justify-center gap-2 shadow-sm">
          <span>
            ⚠️ Modo Pré-visualização: Este post está em RASCUNHO (visível apenas para você).
          </span>
          <Button
            size="sm"
            onClick={() => navigate(`/comunidade/central/posts/${post.id}/editor`)}
            className="h-6 px-2 text-[10px] bg-slate-950 text-white hover:bg-slate-900 rounded-md font-bold"
          >
            Editar no Editor
          </Button>
        </div>
      )}

      {/* Barra Flutuante de Compartilhamento e Voltar */}
      <header className="w-full max-w-4xl px-4 pt-6 pb-2 flex items-center justify-between gap-3 text-white">
        <Link
          to="/comunidade/central"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-white/90 hover:text-white bg-black/20 hover:bg-black/40 backdrop-blur-md px-3.5 py-2 rounded-xl transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Portal MudarCurso</span>
        </Link>

        <div className="flex items-center gap-2">
          {permissions.isAdminMaster && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate(`/comunidade/central/posts/${post.id}/editor`)}
              className="h-9 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white border-white/20 backdrop-blur-md gap-1.5"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>Editar</span>
            </Button>
          )}

          <Button
            size="sm"
            onClick={handleShareZap}
            className="h-9 rounded-xl text-xs font-black bg-[#25D366] hover:bg-[#1EBE5D] text-white gap-1.5 shadow-md"
          >
            <MessageCircle className="h-3.5 w-3.5 fill-white" />
            <span>Zap</span>
          </Button>

          <Button
            size="sm"
            onClick={() => setShareModalOpen(true)}
            className="h-9 rounded-xl text-xs font-black bg-white text-slate-900 hover:bg-white/90 gap-1.5 shadow-md"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Compartilhar</span>
          </Button>
        </div>
      </header>

      {/* CARD PRINCIPAL DO POST COM OS ESTILOS PERSISTIDOS */}
      <main className="w-full max-w-[800px] px-4 pb-16">
        <article
          className="w-full shadow-2xl transition-all duration-150 relative space-y-6"
          style={{
            backgroundColor: postBg,
            borderColor,
            borderWidth: `${borderWidth}px`,
            borderStyle: borderWidth > 0 ? 'solid' : 'none',
            borderRadius: `${borderRadius}px`,
            padding: `${padding}px`,
            marginTop: `${margin}px`,
            marginBottom: `${margin}px`,
            color: textColor,
            fontFamily,
          }}
        >
          {/* Badge de Status / Categoria */}
          <div className="flex items-center justify-between gap-2 border-b border-black/10 dark:border-white/10 pb-4">
            <div className="flex items-center gap-2">
              <Badge className="bg-violet-600 text-white text-[11px] font-black px-2.5 py-0.5 border-0">
                Boletim Oficial
              </Badge>
              {isDraft && (
                <Badge
                  variant="outline"
                  className="text-[10px] font-bold text-amber-600 border-amber-300"
                >
                  Rascunho
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs text-muted-foreground font-semibold">
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {formattedDate}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <User className="h-3.5 w-3.5" />
                {post.author_name || 'Portal MudarCurso'}
              </span>
            </div>
          </div>
          {/* Imagem de Capa se houver */}
          {post.cover_image && (
            <div className="rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 shadow-sm max-h-[380px]">
              <img
                src={post.cover_image}
                alt={post.title}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
          )}
          {/* Cabeçalho do Post */}
          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight text-inherit">
              {post.title}
            </h1>

            {post.subtitle && (
              <p className="text-lg sm:text-xl font-bold text-pink-600 dark:text-pink-400 leading-snug">
                {post.subtitle}
              </p>
            )}
          </div>
          {/* Blocos Interativos Renderizados com Estilo */}
          <div className="space-y-4 pt-2">
            {blocks && blocks.length > 0 ? (
              blocks.map((block) => (
                <CentralInteractiveBlock
                  key={block.id}
                  block={block}
                  isEditing={false}
                  onUpdateBlock={() => {}}
                  inheritedStyles={paragraphStyles}
                />
              ))
            ) : post.content_html ? (
              <div
                className="prose dark:prose-invert max-w-none text-base leading-relaxed"
                dangerouslySetInnerHTML={{ __html: post.content_html }}
              />
            ) : post.content_text ? (
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{post.content_text}</p>
            ) : (
              <p className="text-sm text-muted-foreground italic">
                Nenhum bloco de conteúdo adicional para esta edição.
              </p>
            )}
          </div>
          {/* Rodapé do Post com Chamada e Redes */}
          <div className="pt-8 mt-8 border-t border-black/10 dark:border-white/10 space-y-5">
            <div className="rounded-2xl bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-900/50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h4 className="text-sm font-black text-foreground flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-violet-600" />
                  Gostou deste conteúdo?
                </h4>
                <p className="text-xs text-muted-foreground">
                  Compartilhe com seus amigos ou entre na Comunidade do Portal MudarCurso.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={handleShareZap}
                  className="rounded-xl text-xs font-black bg-[#25D366] hover:bg-[#1EBE5D] text-white gap-1.5"
                >
                  <MessageCircle className="h-3.5 w-3.5 fill-white" />
                  Zap
                </Button>
                <Button
                  size="sm"
                  onClick={handleCopyLink}
                  variant="outline"
                  className="rounded-xl text-xs font-bold gap-1"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copiado' : 'Copiar'}
                </Button>
              </div>
            </div>

            <div className="text-center text-xs text-muted-foreground">
              <p className="font-semibold">Portal MudarCurso · Educação que transforma</p>
              <p className="text-[10px] mt-1 opacity-70">
                Esta publicação é pública e aberta na web.
              </p>
            </div>
          </div>
          {/* Rodapé de Newsletter Estilo beehiiv (se habilitado ou padrão se nenhum bloco explícito) */}
          {post.advanced_styles?.show_newsletter_footer !== false &&
            !blocks.some((b) => b.type === 'footer_newsletter') && (
              <div className="pt-4">
                <NewsletterFooterBlock
                  postId={post.id}
                  postTitle={post.title}
                  postUrl={typeof window !== 'undefined' ? window.location.href : undefined}
                  isEditing={false}
                />
              </div>
            )}

          {/* Seção de Comentários Integrada no Post Público */}
          <div className="mt-10 pt-8 border-t border-black/10 dark:border-white/10">
            <div className="flex items-center gap-2 mb-6">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                <MessageSquare className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-black text-foreground">Comentários da Comunidade</h3>
                <p className="text-xs text-muted-foreground">
                  Participe da conversa, tire dúvidas e compartilhe sua visão sobre este tema.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-violet-100 bg-card p-4 sm:p-6 shadow-xs dark:border-violet-900/40">
              <PostCommentsSection
                postId={post.id}
                comments={comments}
                loading={commentsLoading}
                onAddComment={handleAddComment}
                onAddReply={handleAddReply}
                onCommentDeleted={handleCommentDeleted}
                onRequireAuth={(action) => {
                  setGuestActionText(action)
                  setGuestAuthOpen(true)
                }}
                isAdmin={Boolean(permissions.canAccessAdmin || permissions.canAccessGestao)}
              />
            </div>
          </div>
        </article>
      </main>

      {/* Diálogo de Login para Visitante ao Tentar Comentar */}
      <GuestAuthDialog
        open={guestAuthOpen}
        onOpenChange={setGuestAuthOpen}
        actionText={guestActionText}
        feature="comentar"
      />

      {/* Modal de Compartilhamento */}
      <CentralPostShareModal
        open={shareModalOpen}
        onOpenChange={setShareModalOpen}
        post={{
          id: post.id,
          title: post.title,
          subtitle: post.subtitle,
          slug: post.slug,
          cover_image: post.cover_image,
          author_name: post.author_name,
        }}
      />
    </div>
  )
}
