import { useEffect, useId, useMemo, useState } from 'react'
import { InsertBetweenBlockDivider } from '@/components/classroom/InsertBetweenBlockDivider'
import { ArrowUp, ArrowDown } from 'lucide-react'
import {
  AlertCircle,
  Bot,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Eye,
  FileEdit,
  Globe,
  Heading,
  Image as ImageIcon,
  Layers,
  Layout as LayoutIcon,
  Link as LinkIcon,
  List,
  Loader2,
  MessageSquare,
  Minus,
  Plus,
  Quote,
  Radio,
  RefreshCw,
  Search,
  Send,
  Share2,
  Sliders,
  Sparkles,
  Trash2,
  Type,
  Video,
  X,
  HelpCircle,
  BarChart3,
  BookOpen,
  Wand2,
} from 'lucide-react'
import { toast } from 'sonner'
import { InteractiveBlockPicker } from './InteractiveBlockPicker'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  deletePostRecord,
  duplicatePostRecord,
  generatePostCoverImage,
  runPostAiAssist,
  updatePostRecord,
} from '@/services/community'
import type {
  PostBlockItem,
  PostEmbedItem,
  PostLayoutType,
  PostRecord,
  PostVisibility,
} from '@/types/community'
import { PublishChannelsModal } from './PublishChannelsModal'

export interface EditPostModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  post: PostRecord
  onPostUpdated: (updated: PostRecord) => void
  onPostDeleted?: (postId: string) => void
  onPostDuplicated?: (duplicated: PostRecord) => void
}

const LAYOUT_OPTIONS: Array<{
  id: PostLayoutType
  title: string
  desc: string
  badge?: string
}> = [
  {
    id: 'editorial',
    title: 'Editorial clássico',
    desc: 'Coluna única, leitura longa.',
  },
  {
    id: 'magazine',
    title: 'Magazine / 2 colunas',
    desc: 'Capa + sumário lateral.',
  },
  {
    id: 'minimal',
    title: 'Minimal / Newsletter',
    desc: 'Blocos curtos, CTA forte.',
  },
  {
    id: 'hero',
    title: 'Visual / Hero grande',
    desc: 'Imagem cheia no topo.',
  },
]

export function EditPostModal({
  open,
  onOpenChange,
  post,
  onPostUpdated,
  onPostDeleted,
  onPostDuplicated,
}: EditPostModalProps) {
  const [activeTab, setActiveTab] = useState<
    'geral' | 'conteudo' | 'blocos' | 'embed' | 'midia_seo' | 'configuracoes'
  >('geral')

  // Estado Geral & Layout
  const [title, setTitle] = useState(post.title || '')
  const [subtitle, setSubtitle] = useState(post.subtitle || '')
  const [slug, setSlug] = useState(post.slug || '')
  const [layout, setLayout] = useState<PostLayoutType>(post.layout || 'editorial')
  const [summary, setSummary] = useState(post.summary || '')
  const [content, setContent] = useState(post.content || '')
  const [coverImage, setCoverImage] = useState(post.cover_image || '')

  // Estado Blocos (compatível com blocks e content_blocks da migração 0246)
  const initialBlocks = useMemo<PostBlockItem[]>(() => {
    if (Array.isArray(post.content_blocks) && post.content_blocks.length > 0) {
      return post.content_blocks as PostBlockItem[]
    }
    if (Array.isArray(post.blocks) && post.blocks.length > 0) {
      return post.blocks
    }
    return [
      {
        id: 'b-1',
        type: 'paragraph',
        content:
          post.content || 'Comece a escrever o conteúdo detalhado deste artigo em blocos ricos...',
      } as PostBlockItem,
    ]
  }, [post.content_blocks, post.blocks, post.content])

  const [blocks, setBlocks] = useState<PostBlockItem[]>(initialBlocks)

  // Estado Embeds
  const [embeds, setEmbeds] = useState<PostEmbedItem[]>(
    Array.isArray(post.embeds) && post.embeds.length > 0 ? post.embeds : [],
  )

  // Estado SEO & Redes
  const [seoTitle, setSeoTitle] = useState(post.seo_title || '')
  const [seoDescription, setSeoDescription] = useState(post.seo_description || '')
  const [ogTitle, setOgTitle] = useState(post.og_title || '')
  const [ogDescription, setOgDescription] = useState(post.og_description || '')
  const [ogImage, setOgImage] = useState(post.og_image || '')
  const [twitterTitle, setTwitterTitle] = useState(post.twitter_title || '')
  const [twitterDescription, setTwitterDescription] = useState(post.twitter_description || '')
  const [twitterImage, setTwitterImage] = useState(post.twitter_image || '')

  // Estado Captação de Leads
  const [leadCaptureEnabled, setLeadCaptureEnabled] = useState(Boolean(post.lead_capture_enabled))
  const [leadCaptureTitle, setLeadCaptureTitle] = useState(
    post.lead_capture_title || 'Quer receber resumos como este no seu e-mail?',
  )
  const [leadCaptureCta, setLeadCaptureCta] = useState(
    post.lead_capture_cta || 'Quero receber gratuitamente',
  )
  const [leadCaptureTag, setLeadCaptureTag] = useState(post.lead_capture_tag || 'newsletter-feed')

  // Estado Visibilidade & Configurações avançadas
  const [visibility, setVisibility] = useState<PostVisibility>(post.visibility || 'public')
  const [pinToTop, setPinToTop] = useState(Boolean(post.pin_to_top))
  const [allowComments, setAllowComments] = useState(post.allow_comments ?? true)
  const [status, setStatus] = useState(post.status || 'publicado')

  // Estados de Operação / Carregamento
  const [saving, setSaving] = useState(false)
  const [generatingCover, setGeneratingCover] = useState(false)
  const [aiLoading, setAiLoading] = useState<string | null>(null)
  const [showChannelsModal, setShowChannelsModal] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [duplicating, setDuplicating] = useState(false)

  // Atualizar estados locais quando a prop 'post' mudar
  useEffect(() => {
    setTitle(post.title || '')
    setSubtitle(post.subtitle || '')
    setSlug(post.slug || '')
    setLayout(post.layout || 'editorial')
    setSummary(post.summary || '')
    setContent(post.content || '')
    setCoverImage(post.cover_image || '')
    const fallbackBlock: PostBlockItem = {
      id: 'b-1',
      type: 'paragraph',
      content: post.content || '',
    }
    const postBlocks: PostBlockItem[] =
      Array.isArray(post.content_blocks) && post.content_blocks.length > 0
        ? (post.content_blocks as PostBlockItem[])
        : Array.isArray(post.blocks) && post.blocks.length > 0
          ? post.blocks
          : [fallbackBlock]
    setBlocks(postBlocks)
    setEmbeds(Array.isArray(post.embeds) ? post.embeds : [])
    setSeoTitle(post.seo_title || '')
    setSeoDescription(post.seo_description || '')
    setOgTitle(post.og_title || '')
    setOgDescription(post.og_description || '')
    setOgImage(post.og_image || '')
    setTwitterTitle(post.twitter_title || '')
    setTwitterDescription(post.twitter_description || '')
    setTwitterImage(post.twitter_image || '')
    setLeadCaptureEnabled(Boolean(post.lead_capture_enabled))
    setLeadCaptureTitle(post.lead_capture_title || 'Quer receber resumos como este no seu e-mail?')
    setLeadCaptureCta(post.lead_capture_cta || 'Quero receber gratuitamente')
    setLeadCaptureTag(post.lead_capture_tag || 'newsletter-feed')
    setVisibility(post.visibility || 'public')
    setPinToTop(Boolean(post.pin_to_top))
    setAllowComments(post.allow_comments ?? true)
    setStatus(post.status || 'publicado')
  }, [post])

  // Gerador automático de Slug a partir do título
  const handleGenerateSlugFromTitle = (customTitle?: string) => {
    const raw = customTitle || title || content.slice(0, 40) || 'novo-post'
    const generated = raw
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
    setSlug(generated)
    return generated
  }

  // Sanitizador de slug ao vivo
  const sanitizeSlug = (val: string) => {
    return val
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
  }

  // Ações de IA da Lovable AI
  const handleAiAction = async (
    action: 'title_subtitle' | 'tldr_meta' | 'cover_prompt' | 'rewrite_summary',
  ) => {
    setAiLoading(action)
    try {
      const res = await runPostAiAssist({
        action,
        title,
        content: summary || content,
      })

      if (action === 'title_subtitle') {
        if (res.title) {
          setTitle(res.title)
          if (!slug || slug.includes('post-')) handleGenerateSlugFromTitle(res.title)
        }
        if (res.subtitle) setSubtitle(res.subtitle)
        toast.success('Título e subtítulo gerados pela Lovable AI! ✨')
      } else if (action === 'tldr_meta') {
        if (res.tldr) setSummary(res.tldr)
        if (res.meta_title) {
          setSeoTitle(res.meta_title)
          setOgTitle(res.meta_title)
          setTwitterTitle(res.meta_title)
        }
        if (res.meta_description) {
          setSeoDescription(res.meta_description)
          setOgDescription(res.meta_description)
          setTwitterDescription(res.meta_description)
        }
        toast.success('TL;DR e Meta Description gerados com sucesso! 🚀')
      } else if (action === 'cover_prompt') {
        const query = res.suggested_query || 'technology study digital'
        const generatedCover = `https://img.usecurling.com/p/1200/630?q=${encodeURIComponent(query)}&color=violet`
        setCoverImage(generatedCover)
        setOgImage(generatedCover)
        setTwitterImage(generatedCover)
        toast.success('Prompt e imagem de capa sugeridos com sucesso! 🎨', {
          description: res.style_tip || 'Estilo visual configurado.',
        })
      } else if (action === 'rewrite_summary') {
        if (res.rewritten) {
          setSummary(res.rewritten)
          toast.success('Resumo reescrito com gancho magnético! ✍️')
        }
      }
    } catch (err) {
      toast.error('Não foi possível gerar com IA no momento. Aplicando sugestão inteligente local.')
    } finally {
      setAiLoading(null)
    }
  }

  // Atalho de teclado: Ctrl+S ou Cmd+S para salvar rapidamente
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        void handleSave(true)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    open,
    title,
    subtitle,
    slug,
    layout,
    summary,
    content,
    coverImage,
    blocks,
    embeds,
    status,
    visibility,
    pinToTop,
    allowComments,
  ])

  // Persistir alterações
  const handleSave = async (showToast = true) => {
    setSaving(true)
    try {
      const finalSlug = slug ? sanitizeSlug(slug) : handleGenerateSlugFromTitle()
      const payload: Partial<PostRecord> = {
        title: title.trim(),
        subtitle: subtitle.trim(),
        slug: finalSlug,
        layout,
        summary: summary.trim(),
        content: content.trim() || summary.trim() || title.trim(),
        cover_image: coverImage.trim(),
        blocks,
        content_blocks: blocks,
        embeds,
        seo_title: seoTitle.trim(),
        seo_description: seoDescription.trim(),
        og_title: ogTitle.trim() || seoTitle.trim() || title.trim(),
        og_description: ogDescription.trim() || seoDescription.trim() || summary.trim(),
        og_image: ogImage.trim() || coverImage.trim(),
        twitter_title: twitterTitle.trim() || seoTitle.trim() || title.trim(),
        twitter_description: twitterDescription.trim() || seoDescription.trim() || summary.trim(),
        twitter_image: twitterImage.trim() || coverImage.trim(),
        lead_capture_enabled: leadCaptureEnabled,
        lead_capture_title: leadCaptureTitle.trim(),
        lead_capture_cta: leadCaptureCta.trim(),
        lead_capture_tag: leadCaptureTag.trim(),
        visibility,
        pin_to_top: pinToTop,
        allow_comments: allowComments,
        status: status as PostRecord['status'],
      }

      const updated = await updatePostRecord(post.id, payload)
      onPostUpdated(updated)
      if (showToast) {
        toast.success('Configurações do post salvas com sucesso! ✨')
      }
      return updated
    } catch (err) {
      toast.error(
        'Erro ao salvar alterações do post: ' + (err instanceof Error ? err.message : String(err)),
      )
      return null
    } finally {
      setSaving(false)
    }
  }

  // Excluir Post
  const handleDeletePost = async () => {
    setDeleting(true)
    try {
      await deletePostRecord(post.id)
      toast.success('Publicação excluída com sucesso.')
      setShowDeleteConfirm(false)
      onOpenChange(false)
      if (onPostDeleted) onPostDeleted(post.id)
    } catch (err) {
      toast.error('Erro ao excluir post: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setDeleting(false)
    }
  }

  // Duplicar Post
  const handleDuplicatePost = async () => {
    setDuplicating(true)
    try {
      const duplicated = await duplicatePostRecord(post.id)
      toast.success('Publicação duplicada com sucesso como rascunho!', {
        description: `Novo slug: ${duplicated.slug}`,
      })
      if (onPostDuplicated) onPostDuplicated(duplicated)
      onOpenChange(false)
    } catch (err) {
      toast.error(
        'Erro ao duplicar publicação: ' + (err instanceof Error ? err.message : String(err)),
      )
    } finally {
      setDuplicating(false)
    }
  }

  // Gerar capa com IA procedural: PNG gerado no browser, upload no PB (campo "image")
  // e capa persistida (cover_image = URL do arquivo anexado).
  const handleGenerateCoverImage = async () => {
    setGeneratingCover(true)
    try {
      const theme =
        title.trim() || summary.trim().slice(0, 60) || 'Novidades da Comunidade MudarCurso'
      // Gera o PNG procedural e faz upload no campo "image" do post no PocketBase;
      // a URL pública do arquivo volta como capa (cover_image) pronta para persistir.
      const uploadedUrl = await generatePostCoverImage(post.id, theme)
      setCoverImage(uploadedUrl)
      setOgImage((current) => current || uploadedUrl)
      setTwitterImage((current) => current || uploadedUrl)
      toast.success('Capa gerada com IA e anexada ao post! 🎨', {
        description: 'Clique em Salvar para confirmar a nova capa.',
      })
    } catch (err) {
      console.error('Erro ao gerar/upload da capa com IA:', err)
      // Fallback: capa por query (sem upload)
      const query = title.trim() ? title.trim().slice(0, 30) : 'student laptop workspace'
      const fallbackCover = `https://img.usecurling.com/p/1200/630?q=${encodeURIComponent(query)}&color=violet`
      setCoverImage(fallbackCover)
      setOgImage((current) => current || fallbackCover)
      setTwitterImage((current) => current || fallbackCover)
      toast.info('Imagem de capa sugerida sem upload. Tente novamente para anexar o arquivo.')
    } finally {
      setGeneratingCover(false)
    }
  }

  // Gerenciamento de Blocos
  const addBlock = (type: PostBlockItem['type']) => {
    const newBlock: PostBlockItem = {
      id: `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type,
      content: type === 'paragraph' ? 'Novo parágrafo...' : '',
      title: type === 'heading' ? 'Subtítulo da Seção' : type === 'cta' ? 'Chamada para Ação' : '',
      items: type === 'list' ? ['Item 1', 'Item 2', 'Item 3'] : undefined,
      url: type === 'image' ? 'https://img.usecurling.com/p/800/450?q=study%20digital' : '',
      caption: '',
      buttonText: type === 'cta' ? 'Acessar agora' : undefined,
      buttonUrl: type === 'cta' ? 'https://www.mudarcurso.com.br' : undefined,
    }
    setBlocks((prev: PostBlockItem[]) => [...prev, newBlock])
    toast.success(`Bloco de ${type} adicionado!`)
  }

  const updateBlock = (blockId: string, partial: Partial<PostBlockItem>) => {
    setBlocks((prev: PostBlockItem[]) =>
      prev.map((b) => (b.id === blockId ? { ...b, ...partial } : b)),
    )
  }

  const removeBlock = (blockId: string) => {
    setBlocks((prev: PostBlockItem[]) => prev.filter((b) => b.id !== blockId))
  }

  // Mover bloco para cima ou para baixo
  const moveBlock = (index: number, direction: 'up' | 'down') => {
    setBlocks((prev: PostBlockItem[]) => {
      const targetIndex = direction === 'up' ? index - 1 : index + 1
      if (targetIndex < 0 || targetIndex >= prev.length) return prev
      const copy = [...prev]
      const [item] = copy.splice(index, 1)
      copy.splice(targetIndex, 0, item)
      return copy
    })
  }

  // Inserir bloco em uma posição específica usando InsertBetweenBlockDivider
  const insertBlockAt = (
    index: number,
    template: Parameters<typeof InsertBetweenBlockDivider>[0]['onInsertBlock'] extends (
      blockTemplate: infer T,
    ) => void
      ? T
      : any,
  ) => {
    const newId = `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const t = template as Record<string, any>
    const typeMapping: Record<string, PostBlockItem['type']> = {
      heading: 'heading',
      paragraph: 'paragraph',
      quote: 'quote',
      list: 'list',
      image: 'image',
      video: 'video',
      audio: 'embed',
      embed: 'embed',
      carousel: 'image',
      poll: 'quiz',
      callout: 'callout',
      cta: 'cta',
      quiz: 'quiz',
      assignment: 'cta',
      divider: 'divider',
      spacer: 'divider',
      code: 'code',
    }
    const resolvedType: PostBlockItem['type'] = typeMapping[t.type] || 'paragraph'

    const newBlock: PostBlockItem = {
      id: newId,
      type: resolvedType,
      content: t.content || t.statement || t.assignmentInstructions || '',
      title: t.title || t.quizTitle || t.assignmentTitle || t.pollQuestion || '',
      items: t.listItems || t.items,
      url: t.url || t.embedUrl || '',
      caption: t.caption || t.quoteAuthor || '',
      buttonText: t.ctaLabel || t.buttonText,
      buttonUrl: t.ctaUrl || t.buttonUrl,
      config: t.config,
    }
    setBlocks((prev: PostBlockItem[]) => {
      const copy = [...prev]
      copy.splice(index, 0, newBlock)
      return copy
    })
  }

  // Gerenciamento de Embeds
  const addEmbed = (type: PostEmbedItem['type'] = 'youtube') => {
    const newEmbed: PostEmbedItem = {
      id: `emb-${Date.now()}`,
      type,
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      caption: 'Vídeo explicativo complementar',
    }
    setEmbeds((prev) => [...prev, newEmbed])
    toast.success('Bloco de embed adicionado!')
  }

  const updateEmbed = (embedId: string, partial: Partial<PostEmbedItem>) => {
    setEmbeds((prev) => prev.map((e) => (e.id === embedId ? { ...e, ...partial } : e)))
  }

  const removeEmbed = (embedId: string) => {
    setEmbeds((prev) => prev.filter((e) => e.id !== embedId))
  }

  // Contadores ao vivo e previews
  const effectiveSeoTitle =
    seoTitle || title || 'Segurança digital básica: 8 hábitos para não cair em golpe'
  const effectiveSeoDesc =
    seoDescription ||
    summary ||
    'Dicas essenciais para proteger seus dados, reconhecer fraudes e estudar com total tranquilidade no portal.'
  const effectiveCover =
    ogImage || coverImage || 'https://img.usecurling.com/p/1200/630?q=digital%20security%20cyber'
  const currentPublicSlug = slug || 'seguranca-digital-basica-8-habitos-para-nao-cair-em-golpe'

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-full max-w-4xl p-0 overflow-hidden rounded-none sm:rounded-3xl border-violet-100 dark:border-violet-900 bg-background shadow-2xl flex flex-col h-[100dvh] sm:h-auto sm:max-h-[92vh] inset-0 sm:inset-auto">
          {/* Header Superior */}
          <div className="flex items-center justify-between border-b border-border/80 px-4 sm:px-6 py-3.5 sm:py-4 bg-muted/30 shrink-0">
            <div className="flex items-center gap-2.5 sm:gap-3 pr-8">
              <span className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-xs">
                <FileEdit className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="text-base sm:text-lg font-black tracking-tight text-foreground truncate">
                  Editar Post
                </DialogTitle>
                <DialogDescription className="text-[11px] sm:text-xs text-muted-foreground line-clamp-1">
                  Personalize layout, blocos de conteúdo e distribuição.
                </DialogDescription>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full bg-violet-100/80 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                {status === 'publicado' ? 'Publicado' : 'Rascunho'}
              </span>
              <a
                href={`/p/${currentPublicSlug}`}
                target="_blank"
                rel="noreferrer"
                className="hidden md:inline-flex items-center gap-1 text-xs font-bold text-violet-600 hover:text-violet-700 dark:text-violet-400 p-2 hover:bg-violet-50 dark:hover:bg-white/5 rounded-xl transition"
                title="Abrir página pública em nova aba"
              >
                <Eye className="h-4 w-4" /> Visualizar
              </a>
            </div>
          </div>

          {/* Abas do Editor: Geral, Conteúdo, Blocos, Embed, Mídia & SEO, Configurações */}
          <Tabs
            value={activeTab}
            onValueChange={(val) => setActiveTab(val as typeof activeTab)}
            className="flex-1 flex flex-col overflow-hidden"
          >
            <div className="border-b border-border/70 px-6 bg-muted/10">
              <TabsList className="bg-transparent h-12 p-0 gap-1 sm:gap-2 flex overflow-x-auto no-scrollbar">
                <TabsTrigger
                  value="geral"
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-violet-600 data-[state=active]:bg-transparent data-[state=active]:text-violet-600 font-bold text-xs h-12 px-3"
                >
                  <Globe className="h-3.5 w-3.5 mr-1.5" /> Geral
                </TabsTrigger>
                <TabsTrigger
                  value="conteudo"
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-violet-600 data-[state=active]:bg-transparent data-[state=active]:text-violet-600 font-bold text-xs h-12 px-3"
                >
                  <Type className="h-3.5 w-3.5 mr-1.5" /> Conteúdo
                </TabsTrigger>
                <TabsTrigger
                  value="blocos"
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-violet-600 data-[state=active]:bg-transparent data-[state=active]:text-violet-600 font-bold text-xs h-12 px-3"
                >
                  <Layers className="h-3.5 w-3.5 mr-1.5" /> Blocos ({blocks.length})
                </TabsTrigger>
                <TabsTrigger
                  value="embed"
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-violet-600 data-[state=active]:bg-transparent data-[state=active]:text-violet-600 font-bold text-xs h-12 px-3"
                >
                  <Code2 className="h-3.5 w-3.5 mr-1.5" /> Embed ({embeds.length})
                </TabsTrigger>
                <TabsTrigger
                  value="midia_seo"
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-violet-600 data-[state=active]:bg-transparent data-[state=active]:text-violet-600 font-bold text-xs h-12 px-3"
                >
                  <Search className="h-3.5 w-3.5 mr-1.5" /> Mídia & SEO
                </TabsTrigger>
                <TabsTrigger
                  value="configuracoes"
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-violet-600 data-[state=active]:bg-transparent data-[state=active]:text-violet-600 font-bold text-xs h-12 px-3"
                >
                  <Sliders className="h-3.5 w-3.5 mr-1.5" /> Configurações
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Conteúdo das Abas (Scrollável) */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* ================= ABA GERAL ================= */}
              <TabsContent value="geral" className="m-0 space-y-6">
                {/* Seção URL & Layout da publicação */}
                <div className="p-5 rounded-2xl border border-violet-100 dark:border-white/5 bg-card shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                      <LayoutIcon className="h-4 w-4 text-violet-600" />
                      URL & Layout da publicação
                    </h3>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleGenerateSlugFromTitle()}
                      className="text-xs text-violet-600 hover:text-violet-700 h-7 px-2 font-bold"
                    >
                      <RefreshCw className="h-3 w-3 mr-1" /> Gerar slug do título
                    </Button>
                  </div>

                  {/* Campo URL pública */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-muted-foreground">URL pública</Label>
                    <div className="flex rounded-xl border border-input bg-muted/30 focus-within:ring-2 focus-within:ring-violet-400 overflow-hidden">
                      <span className="bg-muted px-3 py-2 text-xs font-mono text-muted-foreground border-r select-none shrink-0 flex items-center">
                        https://www.mudarcurso.com.br/p/
                      </span>
                      <Input
                        value={slug}
                        onChange={(e) => setSlug(sanitizeSlug(e.target.value))}
                        placeholder="seguranca-digital-basica-8-habitos-para-nao-cair-em-golpe"
                        className="border-0 focus-visible:ring-0 text-xs font-mono h-9 bg-transparent"
                      />
                    </div>
                  </div>

                  {/* Seletor Layout com 4 opções */}
                  <div className="space-y-2 pt-1">
                    <Label className="text-xs font-bold text-muted-foreground">
                      Layout da Leitura
                    </Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {LAYOUT_OPTIONS.map((opt) => {
                        const isSelected = layout === opt.id
                        return (
                          <div
                            key={opt.id}
                            onClick={() => setLayout(opt.id)}
                            className={`p-3.5 rounded-2xl border cursor-pointer transition flex items-start gap-3 ${
                              isSelected
                                ? 'border-violet-600 bg-violet-50/60 dark:bg-violet-950/40 shadow-xs'
                                : 'border-border hover:border-violet-300 dark:hover:border-violet-800'
                            }`}
                          >
                            <span
                              className={`h-4 w-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0 ${
                                isSelected
                                  ? 'border-violet-600 bg-violet-600'
                                  : 'border-muted-foreground'
                              }`}
                            >
                              {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                            </span>
                            <div className="min-w-0">
                              <strong className="block text-xs font-black text-foreground">
                                {opt.title}{' '}
                                {isSelected && (
                                  <span className="text-[10px] text-violet-600 dark:text-violet-400 font-bold">
                                    (Ativo)
                                  </span>
                                )}
                              </strong>
                              <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                                {opt.desc}
                              </p>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>

                {/* Seção Geração com IA */}
                <div className="p-5 rounded-2xl border border-purple-200/80 bg-gradient-to-br from-violet-500/10 via-purple-500/5 to-pink-500/10 dark:border-purple-900/50 shadow-xs space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="p-1.5 rounded-xl bg-violet-600 text-white">
                        <Sparkles className="h-4 w-4" />
                      </span>
                      <h3 className="text-sm font-black text-foreground">Geração com IA</h3>
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-purple-700 dark:text-purple-300 bg-purple-100 dark:bg-purple-950 px-2 py-0.5 rounded-full">
                      Lovable AI
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Use a Lovable AI para acelerar a redação. Sempre revise antes de publicar.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={aiLoading !== null}
                      onClick={() => handleAiAction('title_subtitle')}
                      className="justify-start h-auto py-2.5 px-3 rounded-xl text-xs font-bold border-violet-200 hover:bg-white dark:border-violet-800 dark:hover:bg-white/5 text-foreground"
                    >
                      {aiLoading === 'title_subtitle' ? (
                        <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin text-violet-600" />
                      ) : (
                        <Bot className="h-3.5 w-3.5 mr-2 text-violet-600" />
                      )}
                      Gerar título + subtítulo
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={aiLoading !== null}
                      onClick={() => handleAiAction('tldr_meta')}
                      className="justify-start h-auto py-2.5 px-3 rounded-xl text-xs font-bold border-violet-200 hover:bg-white dark:border-violet-800 dark:hover:bg-white/5 text-foreground"
                    >
                      {aiLoading === 'tldr_meta' ? (
                        <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin text-purple-600" />
                      ) : (
                        <Search className="h-3.5 w-3.5 mr-2 text-purple-600" />
                      )}
                      TL;DR + meta description
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={aiLoading !== null}
                      onClick={() => handleAiAction('cover_prompt')}
                      className="justify-start h-auto py-2.5 px-3 rounded-xl text-xs font-bold border-violet-200 hover:bg-white dark:border-violet-800 dark:hover:bg-white/5 text-foreground"
                    >
                      {aiLoading === 'cover_prompt' ? (
                        <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin text-pink-600" />
                      ) : (
                        <ImageIcon className="h-3.5 w-3.5 mr-2 text-pink-600" />
                      )}
                      Sugerir prompt de imagem de capa
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={aiLoading !== null}
                      onClick={() => handleAiAction('rewrite_summary')}
                      className="justify-start h-auto py-2.5 px-3 rounded-xl text-xs font-bold border-violet-200 hover:bg-white dark:border-violet-800 dark:hover:bg-white/5 text-foreground"
                    >
                      {aiLoading === 'rewrite_summary' ? (
                        <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin text-amber-600" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5 mr-2 text-amber-600" />
                      )}
                      Reescrever resumo/parágrafo
                    </Button>
                  </div>
                </div>

                {/* Seção Captação de leads */}
                <div className="p-5 rounded-2xl border border-violet-100 dark:border-white/5 bg-card shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-black text-foreground">Captação de leads</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Exiba um banner ou caixa de captura de e-mail ao final do post para
                        conversão.
                      </p>
                    </div>
                    <Switch checked={leadCaptureEnabled} onCheckedChange={setLeadCaptureEnabled} />
                  </div>

                  {leadCaptureEnabled && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-dashed">
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs font-bold text-muted-foreground">
                          Título do Card de Captura
                        </Label>
                        <Input
                          value={leadCaptureTitle}
                          onChange={(e) => setLeadCaptureTitle(e.target.value)}
                          placeholder="Gostou desse conteúdo? Receba os próximos artigos direto no e-mail."
                          className="text-xs rounded-xl"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold text-muted-foreground">
                          Texto do Botão CTA
                        </Label>
                        <Input
                          value={leadCaptureCta}
                          onChange={(e) => setLeadCaptureCta(e.target.value)}
                          placeholder="Quero receber gratuitamente"
                          className="text-xs rounded-xl"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold text-muted-foreground">
                          Tag de Origem do Lead
                        </Label>
                        <Input
                          value={leadCaptureTag}
                          onChange={(e) => setLeadCaptureTag(e.target.value)}
                          placeholder="newsletter-feed"
                          className="text-xs rounded-xl font-mono"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Seção Miniatura & Engajamento */}
                <div className="p-5 rounded-2xl border border-violet-100 dark:border-white/5 bg-card shadow-xs space-y-4">
                  <h3 className="text-sm font-black text-foreground">Miniatura & Engajamento</h3>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-muted-foreground">
                      URL da Imagem de Capa
                    </Label>
                    <div className="flex flex-wrap gap-2">
                      <Input
                        value={coverImage}
                        onChange={(e) => setCoverImage(e.target.value)}
                        placeholder="https://img.usecurling.com/p/1200/630?q=study"
                        className="text-xs rounded-xl flex-1 min-w-[200px] font-mono"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={generatingCover}
                        onClick={() => void handleGenerateCoverImage()}
                        className="rounded-xl text-xs font-bold shrink-0 gap-1.5 border-fuchsia-200 text-fuchsia-600 hover:bg-fuchsia-50 hover:text-fuchsia-700 dark:border-fuchsia-900/50 dark:text-fuchsia-300"
                      >
                        {generatingCover ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Wand2 className="h-3.5 w-3.5" />
                        )}
                        Gerar Imagem com IA
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const query = title ? title.slice(0, 30) : 'student laptop workspace'
                          setCoverImage(
                            `https://img.usecurling.com/p/1200/630?q=${encodeURIComponent(query)}&color=violet`,
                          )
                          toast.success('Imagem gerada!')
                        }}
                        className="rounded-xl text-xs font-bold shrink-0"
                      >
                        Sugerir Capa
                      </Button>
                    </div>
                  </div>

                  {coverImage && (
                    <div className="relative overflow-hidden rounded-2xl border border-violet-100 dark:border-white/5 max-h-52">
                      <img
                        src={coverImage}
                        alt="Capa do post"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
              </TabsContent>

              {/* ================= ABA CONTEÚDO ================= */}
              <TabsContent value="conteudo" className="m-0 space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-muted-foreground">
                    Título Principal do Post
                  </Label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex: Segurança digital básica: 8 hábitos para não cair em golpe"
                    className="text-sm font-bold rounded-xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-muted-foreground">
                    Subtítulo / Linha de Apoio
                  </Label>
                  <Input
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="Ex: Guia prático de prevenção, senhas fortes e rotinas seguras na internet."
                    className="text-xs rounded-xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-bold text-muted-foreground">
                      Resumo Executivo (TL;DR)
                    </Label>
                    <span className="text-[11px] text-muted-foreground">
                      {summary.length} caracteres
                    </span>
                  </div>
                  <Textarea
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    rows={3}
                    placeholder="Breve resumo em 2-3 frases destacando os pontos principais do artigo..."
                    className="text-xs rounded-xl resize-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-bold text-muted-foreground">
                      Texto Completo / Redação Base
                    </Label>
                    <span className="text-[11px] text-muted-foreground">
                      {content.length} caracteres
                    </span>
                  </div>
                  <Textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={8}
                    placeholder="Escreva ou cole a redação completa do post aqui..."
                    className="text-xs rounded-xl leading-relaxed"
                  />
                </div>
              </TabsContent>

              {/* ================= ABA BLOCOS ================= */}
              <TabsContent value="blocos" className="m-0 space-y-4">
                {/* Seção Superior: Inserir Blocos Interativos */}
                <InteractiveBlockPicker
                  onInsertBlock={(newBlock: PostBlockItem) => {
                    setBlocks((prev: PostBlockItem[]) => [...prev, newBlock])
                  }}
                />
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-muted/40 border">
                  <div>
                    <h3 className="text-sm font-black text-foreground">
                      Blocos Estruturais Básicos
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Adicione parágrafos, subtítulos, citações, listas, imagens e CTAs.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => addBlock('heading')}
                      className="h-7 text-xs font-bold rounded-lg gap-1"
                    >
                      <Heading className="h-3 w-3" /> Título
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => addBlock('paragraph')}
                      className="h-7 text-xs font-bold rounded-lg gap-1"
                    >
                      <Type className="h-3 w-3" /> Parágrafo
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => addBlock('list')}
                      className="h-7 text-xs font-bold rounded-lg gap-1"
                    >
                      <List className="h-3 w-3" /> Lista
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => addBlock('quote')}
                      className="h-7 text-xs font-bold rounded-lg gap-1"
                    >
                      <Quote className="h-3 w-3" /> Citação
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => addBlock('image')}
                      className="h-7 text-xs font-bold rounded-lg gap-1"
                    >
                      <ImageIcon className="h-3 w-3" /> Imagem
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => addBlock('divider')}
                      className="h-7 text-xs font-bold rounded-lg gap-1"
                    >
                      <Minus className="h-3 w-3" /> Divisor
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => addBlock('cta')}
                      className="h-7 text-xs font-bold rounded-lg gap-1"
                    >
                      <Sparkles className="h-3 w-3" /> CTA
                    </Button>
                  </div>
                </div>
                <div className="space-y-2">
                  <InsertBetweenBlockDivider
                    index={0}
                    onInsertBlock={(template) => insertBlockAt(0, template)}
                  />

                  {blocks.map((block, index) => (
                    <div key={block.id} className="space-y-2">
                      <div className="p-4 rounded-2xl border border-violet-100 dark:border-white/5 bg-card shadow-xs space-y-3 relative group transition-all hover:border-violet-300 dark:hover:border-violet-800">
                        <div className="flex items-center justify-between pb-2 border-b border-violet-100/60 dark:border-white/5">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-black uppercase tracking-wider text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950 px-2.5 py-0.5 rounded-full">
                              Bloco {index + 1}: {block.type}
                            </span>
                            <span className="text-[10px] font-mono text-muted-foreground">
                              {block.content?.length || block.title?.length || 0} caracteres
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              disabled={index === 0}
                              onClick={() => moveBlock(index, 'up')}
                              title="Mover para cima"
                              className="h-7 w-7 text-muted-foreground hover:text-violet-600 rounded-lg disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              disabled={index === blocks.length - 1}
                              onClick={() => moveBlock(index, 'down')}
                              title="Mover para baixo"
                              className="h-7 w-7 text-muted-foreground hover:text-violet-600 rounded-lg disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => removeBlock(block.id)}
                              title="Excluir bloco"
                              className="h-7 w-7 text-muted-foreground hover:text-red-500 rounded-lg"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                        {block.type === 'heading' && (
                          <Input
                            value={block.title || block.content || ''}
                            onChange={(e) =>
                              updateBlock(block.id, {
                                title: e.target.value,
                                content: e.target.value,
                              })
                            }
                            placeholder="Digite o subtítulo..."
                            className="text-sm font-bold rounded-xl"
                          />
                        )}
                        {block.type === 'paragraph' && (
                          <Textarea
                            value={block.content || ''}
                            onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                            rows={3}
                            placeholder="Escreva o parágrafo..."
                            className="text-xs rounded-xl resize-none leading-relaxed"
                          />
                        )}
                        {block.type === 'quote' && (
                          <div className="space-y-2">
                            <Textarea
                              value={block.content || ''}
                              onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                              rows={2}
                              placeholder="Texto da citação..."
                              className="text-xs italic rounded-xl resize-none border-l-4 border-l-violet-600"
                            />
                            <Input
                              value={block.caption || ''}
                              onChange={(e) => updateBlock(block.id, { caption: e.target.value })}
                              placeholder="Autor da frase / Fonte"
                              className="text-xs rounded-xl"
                            />
                          </div>
                        )}
                        {block.type === 'list' && (
                          <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground">
                              Itens da lista (um por linha):
                            </Label>
                            <Textarea
                              value={(block.items || []).join('\n')}
                              onChange={(e) =>
                                updateBlock(block.id, {
                                  items: e.target.value.split('\n').filter(Boolean),
                                })
                              }
                              rows={3}
                              className="text-xs rounded-xl font-mono"
                            />
                          </div>
                        )}
                        {block.type === 'image' && (
                          <div className="space-y-2">
                            <Input
                              value={block.url || ''}
                              onChange={(e) => updateBlock(block.id, { url: e.target.value })}
                              placeholder="URL da imagem..."
                              className="text-xs rounded-xl font-mono"
                            />
                            <Input
                              value={block.caption || ''}
                              onChange={(e) => updateBlock(block.id, { caption: e.target.value })}
                              placeholder="Legenda da imagem..."
                              className="text-xs rounded-xl"
                            />
                            {block.url && (
                              <img
                                src={block.url}
                                alt={block.caption}
                                className="max-h-40 rounded-xl object-cover"
                              />
                            )}
                          </div>
                        )}
                        {block.type === 'divider' && (
                          <div className="py-2">
                            <hr className="border-t-2 border-dashed border-violet-200 dark:border-violet-900" />
                          </div>
                        )}
                        {block.type === 'cta' && (
                          <div className="space-y-2 p-3 rounded-xl bg-violet-50/50 dark:bg-violet-950/30 border border-violet-200/60 dark:border-violet-900/60">
                            <Input
                              value={block.title || ''}
                              onChange={(e) => updateBlock(block.id, { title: e.target.value })}
                              placeholder="Título da chamada (ex: Matricule-se com Desconto)"
                              className="text-xs font-bold rounded-lg"
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <Input
                                value={block.buttonText || ''}
                                onChange={(e) =>
                                  updateBlock(block.id, { buttonText: e.target.value })
                                }
                                placeholder="Texto do Botão"
                                className="text-xs rounded-lg"
                              />
                              <Input
                                value={block.buttonUrl || ''}
                                onChange={(e) =>
                                  updateBlock(block.id, { buttonUrl: e.target.value })
                                }
                                placeholder="Link do Botão"
                                className="text-xs rounded-lg font-mono"
                              />
                            </div>
                          </div>
                        )}
                        {/* Preview/Configuração de Bloco Interativo no Editor */}
                        {['quiz', 'nps', 'course', 'referral', 'iframe_tool'].includes(
                          block.type,
                        ) && (
                          <div className="p-3 rounded-xl bg-violet-50/40 dark:bg-violet-950/20 border border-violet-200/60 dark:border-violet-800/40 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-black text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                                {block.type === 'quiz' && <HelpCircle className="h-3.5 w-3.5" />}
                                {block.type === 'nps' && <BarChart3 className="h-3.5 w-3.5" />}
                                {block.type === 'course' && <BookOpen className="h-3.5 w-3.5" />}
                                {block.type === 'referral' && <Share2 className="h-3.5 w-3.5" />}
                                {block.type === 'iframe_tool' && <Globe className="h-3.5 w-3.5" />}
                                Bloco Interativo: {block.type.toUpperCase()}
                              </span>
                              <span className="text-[10px] font-mono text-muted-foreground">
                                Configurado e ativo
                              </span>
                            </div>

                            <Input
                              value={block.title || ''}
                              onChange={(e) => updateBlock(block.id, { title: e.target.value })}
                              placeholder="Título exibido no bloco..."
                              className="text-xs font-bold rounded-lg bg-white dark:bg-black/20"
                            />

                            {block.type === 'iframe_tool' && (
                              <Input
                                value={block.url || (block.config as any)?.url || ''}
                                onChange={(e) => {
                                  const nextUrl = e.target.value
                                  updateBlock(block.id, {
                                    url: nextUrl,
                                    config: { ...(block.config || {}), url: nextUrl },
                                  })
                                }}
                                placeholder="URL do Iframe..."
                                className="text-xs font-mono rounded-lg bg-white dark:bg-black/20"
                              />
                            )}

                            <p className="text-[11px] text-muted-foreground italic">
                              Este bloco será renderizado interativamente com suporte a votos,
                              registros reais ou navegação responsiva direta no feed.
                            </p>
                          </div>
                        )}{' '}
                      </div>

                      <InsertBetweenBlockDivider
                        index={index + 1}
                        onInsertBlock={(template) => insertBlockAt(index + 1, template)}
                      />
                    </div>
                  ))}
                </div>{' '}
              </TabsContent>

              {/* ================= ABA EMBED ================= */}
              <TabsContent value="embed" className="m-0 space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-muted/40 border">
                  <div>
                    <h3 className="text-sm font-black text-foreground">
                      Mídias Incorporadas (Embeds)
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Adicione vídeos do YouTube, Vimeo, podcasts do Spotify ou posts de redes
                      sociais.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => addEmbed()}
                    className="h-8 text-xs font-bold rounded-xl gap-1.5 bg-violet-600 text-white hover:bg-violet-700"
                  >
                    <Plus className="h-3.5 w-3.5" /> Adicionar Embed
                  </Button>
                </div>

                {embeds.length === 0 ? (
                  <div className="text-center py-12 border-2 border-dashed rounded-2xl text-muted-foreground text-xs">
                    Nenhum embed configurado ainda. Clique no botão acima para adicionar.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {embeds.map((emb, idx) => (
                      <div
                        key={emb.id}
                        className="p-4 rounded-2xl border border-violet-100 dark:border-white/5 bg-card shadow-xs space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950 px-2 py-0.5 rounded-full">
                            Embed #{idx + 1}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeEmbed(emb.id)}
                            className="h-7 w-7 text-muted-foreground hover:text-red-500 rounded-lg"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <Label className="text-xs font-bold text-muted-foreground">
                              Plataforma
                            </Label>
                            <Select
                              value={emb.type}
                              onValueChange={(val) =>
                                updateEmbed(emb.id, { type: val as PostEmbedItem['type'] })
                              }
                            >
                              <SelectTrigger className="text-xs rounded-xl h-9 mt-1">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="youtube">YouTube</SelectItem>
                                <SelectItem value="vimeo">Vimeo</SelectItem>
                                <SelectItem value="spotify">Spotify</SelectItem>
                                <SelectItem value="instagram">Instagram</SelectItem>
                                <SelectItem value="twitter">X (Twitter)</SelectItem>
                                <SelectItem value="custom">Código HTML Personalizado</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="sm:col-span-2">
                            <Label className="text-xs font-bold text-muted-foreground">
                              URL ou Código Embed
                            </Label>
                            <Input
                              value={emb.url}
                              onChange={(e) => updateEmbed(emb.id, { url: e.target.value })}
                              placeholder="https://www.youtube.com/watch?v=..."
                              className="text-xs rounded-xl font-mono h-9 mt-1"
                            />
                          </div>
                        </div>

                        <div>
                          <Label className="text-xs font-bold text-muted-foreground">
                            Legenda explicativa
                          </Label>
                          <Input
                            value={emb.caption || ''}
                            onChange={(e) => updateEmbed(emb.id, { caption: e.target.value })}
                            placeholder="Ex: Assista a explicação completa no vídeo gravado pelo tutor."
                            className="text-xs rounded-xl h-9 mt-1"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>

              {/* ================= ABA MÍDIA & SEO ================= */}
              <TabsContent value="midia_seo" className="m-0 space-y-6">
                {/* Seção Configurações de SEO */}
                <div className="p-5 rounded-2xl border border-violet-100 dark:border-white/5 bg-card shadow-xs space-y-4">
                  <h3 className="text-sm font-black text-foreground">Configurações de SEO</h3>

                  {/* Título Meta */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold text-muted-foreground">Título meta</Label>
                      <span
                        className={`text-[11px] font-bold ${seoTitle.length > 60 ? 'text-amber-500' : 'text-muted-foreground'}`}
                      >
                        {seoTitle.length}/200 caracteres · recomendação: 60
                      </span>
                    </div>
                    <Input
                      value={seoTitle}
                      onChange={(e) => setSeoTitle(e.target.value)}
                      maxLength={200}
                      placeholder="Ex: Segurança digital básica: 8 hábitos para não cair em golpe"
                      className="text-xs rounded-xl"
                    />
                  </div>

                  {/* Meta descrição */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold text-muted-foreground">
                        Meta descrição
                      </Label>
                      <span
                        className={`text-[11px] font-bold ${seoDescription.length > 145 ? 'text-amber-500' : 'text-muted-foreground'}`}
                      >
                        {seoDescription.length}/500 caracteres · recomendação: 145
                      </span>
                    </div>
                    <Textarea
                      value={seoDescription}
                      onChange={(e) => setSeoDescription(e.target.value)}
                      maxLength={500}
                      rows={3}
                      placeholder="Resumo envolvente que convida o usuário a clicar nos resultados de busca do Google..."
                      className="text-xs rounded-xl resize-none"
                    />
                  </div>
                </div>

                {/* Pré-visualização de busca Google */}
                <div className="p-5 rounded-2xl border border-violet-100 dark:border-white/5 bg-card shadow-xs space-y-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                    Pré-visualização nos resultados do Google
                  </span>
                  <div className="p-4 rounded-xl bg-muted/20 border space-y-1">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
                      <span>www.mudarcurso.com.br</span>
                      <span>›</span>
                      <span>p</span>
                      <span>›</span>
                      <span className="truncate">{currentPublicSlug}</span>
                    </div>
                    <h4 className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer line-clamp-1">
                      {effectiveSeoTitle}
                    </h4>
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {effectiveSeoDesc}
                    </p>
                  </div>
                </div>

                {/* Previews Open Graph e X (Twitter) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Open Graph (Facebook / LinkedIn) */}
                  <div className="p-4 rounded-2xl border border-violet-100 dark:border-white/5 bg-card shadow-xs space-y-3">
                    <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                      Open Graph (Facebook / LinkedIn)
                    </span>
                    <div className="rounded-xl border overflow-hidden bg-muted/20">
                      <div className="h-36 bg-muted relative overflow-hidden">
                        <img
                          src={effectiveCover}
                          alt="Preview OG"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-3 space-y-1">
                        <span className="text-[10px] uppercase font-mono text-muted-foreground">
                          mudarcurso.com.br
                        </span>
                        <strong className="block text-xs font-black text-foreground line-clamp-1">
                          {ogTitle || effectiveSeoTitle}
                        </strong>
                        <p className="text-[11px] text-muted-foreground line-clamp-2">
                          {ogDescription || effectiveSeoDesc}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* X (Twitter) */}
                  <div className="p-4 rounded-2xl border border-violet-100 dark:border-white/5 bg-card shadow-xs space-y-3">
                    <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                      X (Twitter)
                    </span>
                    <div className="rounded-xl border overflow-hidden bg-muted/20">
                      <div className="h-36 bg-muted relative overflow-hidden">
                        <img
                          src={effectiveCover}
                          alt="Preview X"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-3 space-y-1">
                        <span className="text-[10px] uppercase font-mono text-muted-foreground">
                          mudarcurso.com.br
                        </span>
                        <strong className="block text-xs font-black text-foreground line-clamp-1">
                          {twitterTitle || effectiveSeoTitle}
                        </strong>
                        <p className="text-[11px] text-muted-foreground line-clamp-2">
                          {twitterDescription || effectiveSeoDesc}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* ================= ABA CONFIGURAÇÕES ================= */}
              <TabsContent value="configuracoes" className="m-0 space-y-6">
                {/* Seção Visibilidade */}
                <div className="p-5 rounded-2xl border border-violet-100 dark:border-white/5 bg-card shadow-xs space-y-4">
                  <h3 className="text-sm font-black text-foreground">Visibilidade</h3>
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setVisibility('public')}
                        className={`p-3 rounded-xl border text-left transition ${
                          visibility === 'public'
                            ? 'border-violet-600 bg-violet-50/60 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300'
                            : 'border-border hover:bg-muted/40'
                        }`}
                      >
                        <strong className="block text-xs font-black">Público (Todos)</strong>
                        <span className="text-[11px] text-muted-foreground">
                          Livre para visitantes e buscadores
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setVisibility('members')}
                        className={`p-3 rounded-xl border text-left transition ${
                          visibility === 'members'
                            ? 'border-violet-600 bg-violet-50/60 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300'
                            : 'border-border hover:bg-muted/40'
                        }`}
                      >
                        <strong className="block text-xs font-black">Somente Membros</strong>
                        <span className="text-[11px] text-muted-foreground">
                          Exige login na comunidade
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setVisibility('premium')}
                        className={`p-3 rounded-xl border text-left transition ${
                          visibility === 'premium'
                            ? 'border-violet-600 bg-violet-50/60 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300'
                            : 'border-border hover:bg-muted/40'
                        }`}
                      >
                        <strong className="block text-xs font-black">Exclusivo Premium</strong>
                        <span className="text-[11px] text-muted-foreground">
                          Apenas alunos matriculados
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 border-t space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <strong className="text-xs font-black text-foreground">
                          Fixar no topo do Feed
                        </strong>
                        <p className="text-[11px] text-muted-foreground">
                          Mantém o post em destaque na página inicial do feed.
                        </p>
                      </div>
                      <Switch checked={pinToTop} onCheckedChange={setPinToTop} />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <strong className="text-xs font-black text-foreground">
                          Permitir comentários
                        </strong>
                        <p className="text-[11px] text-muted-foreground">
                          Habilita área de respostas e engajamento no post.
                        </p>
                      </div>
                      <Switch checked={allowComments} onCheckedChange={setAllowComments} />
                    </div>
                  </div>
                </div>

                {/* Seção Configurações avançadas */}
                <div className="p-5 rounded-2xl border border-violet-100 dark:border-white/5 bg-card shadow-xs space-y-4">
                  <h3 className="text-sm font-black text-foreground">Configurações avançadas</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs font-bold text-muted-foreground">
                        Status da Publicação
                      </Label>
                      <Select
                        value={status}
                        onValueChange={(val) => setStatus(val as typeof status)}
                      >
                        <SelectTrigger className="text-xs rounded-xl h-9 mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="publicado">Publicado (Ao Vivo)</SelectItem>
                          <SelectItem value="pendente">Pendente / Em Moderação</SelectItem>
                          <SelectItem value="reprovado">Reprovado / Oculto</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label className="text-xs font-bold text-muted-foreground">
                        Identificador do Post (ID)
                      </Label>
                      <Input
                        value={post.id}
                        readOnly
                        className="text-xs rounded-xl font-mono h-9 mt-1 bg-muted/40 cursor-text"
                      />
                    </div>
                  </div>
                </div>
              </TabsContent>
            </div>
          </Tabs>

          {/* Footer com Ações: Salvar configurações, Excluir, Duplicar, Cancelar, Salvar, Publicar em canais */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 px-4 sm:px-6 py-3 sm:py-4 bg-muted/30 border-t border-border pb-[max(0.75rem,env(safe-area-inset-bottom))] shrink-0">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => setShowDeleteConfirm(true)}
                className="rounded-full text-xs font-bold gap-1 px-3 sm:px-4 flex-1 sm:flex-none min-h-[40px] touch-target"
              >
                <Trash2 className="h-3.5 w-3.5" /> Excluir
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={duplicating}
                onClick={handleDuplicatePost}
                className="rounded-full text-xs font-bold gap-1 px-3 sm:px-4 flex-1 sm:flex-none min-h-[40px] touch-target"
              >
                {duplicating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                Duplicar
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="rounded-full text-xs font-bold px-3 sm:px-4 min-h-[40px] touch-target"
              >
                Cancelar
              </Button>

              <Button
                type="button"
                size="sm"
                disabled={saving}
                onClick={() => handleSave(true)}
                className="rounded-full text-xs font-black px-4 sm:px-5 bg-violet-600 text-white hover:bg-violet-700 shadow-sm min-h-[40px] touch-target flex-1 sm:flex-none"
              >
                Salvar
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={async () => {
                  const saved = await handleSave(false)
                  if (saved) setShowChannelsModal(true)
                }}
                className="rounded-full text-xs font-black px-4 sm:px-5 bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 text-white shadow-md hover:opacity-95 min-h-[40px] touch-target flex-1 sm:flex-none"
              >
                <Share2 className="h-3.5 w-3.5 mr-1.5" />
                Publicar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Publicar em Todos os Canais */}
      <PublishChannelsModal
        open={showChannelsModal}
        onOpenChange={setShowChannelsModal}
        post={{
          ...post,
          title,
          subtitle,
          slug,
          summary,
          content,
          cover_image: coverImage,
        }}
        onPostUpdated={(up) => {
          onPostUpdated(up)
        }}
      />

      {/* Diálogo de Confirmação de Exclusão */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent className="max-w-md rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-destructive flex items-center gap-2">
              <AlertCircle className="h-5 w-5" /> Confirmar Exclusão
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-2">
              Tem certeza que deseja excluir esta publicação? Esta ação é definitiva e removerá o
              post, curtidas e comentários do feed.
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-end gap-2 pt-4 border-t mt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowDeleteConfirm(false)}
              className="rounded-full text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={deleting}
              onClick={handleDeletePost}
              className="rounded-full text-xs font-black"
            >
              {deleting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
              ) : (
                <Trash2 className="h-3.5 w-3.5 mr-1" />
              )}
              Sim, Excluir Post
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
