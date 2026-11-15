import { useState, type FormEvent, useEffect, useRef } from 'react'
import {
  ImagePlus,
  LoaderCircle,
  Plus,
  Send,
  Sparkles,
  X,
  Shield,
  Eye,
  Link as LinkIcon,
  Upload,
  Search,
  Wand2,
  Image as ImageIcon,
  Check,
  Globe,
  Tag,
  FileText,
  Trash2,
  Calendar,
  GraduationCap,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/contexts/AuthContext'
import { createPost, listCourses, runPostAiAssist } from '@/services/community'
import { generateImage } from '@/lib/proceduralImageGenerator'
import type { CourseRecord, PostBlockItem, PostRecord } from '@/types/community'
import { InteractiveBlockPicker } from './InteractiveBlockPicker'
import { IaMasterAssistantModal } from '@/components/common/IaMasterAssistantModal'
import { FeedAiToolkitModal } from './FeedAiToolkitModal'

export interface RedditAdminComposerModalProps {
  open?: boolean
  isOpen?: boolean
  onOpenChange?: (open: boolean) => void
  onClose?: () => void
  onCreated?: (post: PostRecord) => void
  onPostCreated?: () => void
  communities?: Array<{ id: string; name: string; display_name?: string; slug: string }>
  defaultCommunityId?: string
  defaultTitle?: string
  initialContent?: string
  suggestedFormat?: string
}

export function RedditAdminComposerModal({
  open,
  isOpen,
  onOpenChange,
  onClose,
  onCreated,
  onPostCreated,
  communities = [],
  defaultCommunityId,
  defaultTitle,
  initialContent,
}: RedditAdminComposerModalProps) {
  const isModalOpen = open ?? isOpen ?? false
  const handleOpenChange = (nextOpen: boolean) => {
    if (onOpenChange) onOpenChange(nextOpen)
    if (!nextOpen && onClose) onClose()
  }

  const { user } = useAuth()
  const [title, setTitle] = useState(defaultTitle || '')
  const [subtitle, setSubtitle] = useState('')
  const [content, setContent] = useState(initialContent || '')
  const [selectedCommunityId, setSelectedCommunityId] = useState(defaultCommunityId || '')

  // Capa / Thumbnail
  const [image, setImage] = useState<File | undefined>()
  const [coverUrl, setCoverUrl] = useState('')
  const [coverMode, setCoverMode] = useState<'upload' | 'url'>('upload')
  const [coverPreview, setCoverPreview] = useState('')
  const [generatingAiCover, setGeneratingAiCover] = useState(false)

  // SEO & Metadados
  const [slug, setSlug] = useState('')
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false)
  const [metaTitle, setMetaTitle] = useState('')
  const [metaDescription, setMetaDescription] = useState('')
  const [keywords, setKeywords] = useState('')
  const [ogImage, setOgImage] = useState('')
  const [ogImageMode, setOgImageMode] = useState<'cover' | 'custom'>('cover')

  // Abas do compositor
  const [composerTab, setComposerTab] = useState<'geral' | 'capa' | 'blocos' | 'seo'>('geral')
  const [blocks, setBlocks] = useState<PostBlockItem[]>([])
  const [pinToTop, setPinToTop] = useState(false)
  const [promotedCourseId, setPromotedCourseId] = useState('')
  const [catalogCourses, setCatalogCourses] = useState<CourseRecord[]>([])
  const [loadingCourses, setLoadingCourses] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [publishDirectly, setPublishDirectly] = useState(true)
  const [isScheduled, setIsScheduled] = useState(false)
  const [scheduledAt, setScheduledAt] = useState('')
  const [iaMasterOpen, setIaMasterOpen] = useState(false)
  const [feedAiToolkitOpen, setFeedAiToolkitOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const ogFileInputRef = useRef<HTMLInputElement>(null)
  const isAdminMaster = user?.role === 'admin_master'

  useEffect(() => {
    if (defaultCommunityId) {
      setSelectedCommunityId(defaultCommunityId)
    }
    if (defaultTitle && !title) {
      setTitle(defaultTitle)
    }
    if (initialContent && !content) {
      setContent(initialContent)
    }
  }, [defaultCommunityId, defaultTitle, initialContent])

  useEffect(() => {
    return () => {
      if (coverPreview && coverPreview.startsWith('blob:')) {
        URL.revokeObjectURL(coverPreview)
      }
    }
  }, [coverPreview])

  // Carrega o catálogo de cursos ativos/publicados para o seletor de curso divulgado
  useEffect(() => {
    if (!isModalOpen || catalogCourses.length > 0 || loadingCourses) return
    setLoadingCourses(true)
    listCourses()
      .then((items) =>
        setCatalogCourses(items.filter((c) => c.active !== false && c.is_published !== false)),
      )
      .catch((err) => console.warn('Não foi possível carregar o catálogo de cursos:', err))
      .finally(() => setLoadingCourses(false))
  }, [isModalOpen])

  // Normalização de Slug automática ao digitar o Título
  const normalizeSlug = (text: string) => {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60)
  }

  useEffect(() => {
    if (!slugManuallyEdited && title.trim()) {
      setSlug(normalizeSlug(title))
    }
    // Auto-preencher Meta Title se ainda não foi editado
    if (!metaTitle || metaTitle === title.slice(0, metaTitle.length)) {
      setMetaTitle(title.slice(0, 60))
    }
  }, [title, slugManuallyEdited])

  useEffect(() => {
    // Auto-preencher Meta Description a partir de subtitle ou content se vazio
    if (!metaDescription && (subtitle || content)) {
      const source = subtitle || content
      setMetaDescription(source.slice(0, 160))
    }
  }, [subtitle, content])

  const chooseImage = (file?: File) => {
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      toast.error('Use uma imagem JPG, PNG, WEBP ou GIF.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('A imagem deve ter no máximo 5 MB.')
      return
    }
    if (coverPreview && coverPreview.startsWith('blob:')) URL.revokeObjectURL(coverPreview)
    setImage(file)
    setCoverUrl('')
    setCoverMode('upload')
    const blobUrl = URL.createObjectURL(file)
    setCoverPreview(blobUrl)
  }

  const handleApplyImageUrl = (url: string) => {
    setCoverUrl(url)
    if (coverPreview && coverPreview.startsWith('blob:')) URL.revokeObjectURL(coverPreview)
    setImage(undefined)
    setCoverPreview(url.trim())
  }

  const handleGenerateAiCover = async () => {
    const promptTheme = title.trim() || subtitle.trim() || content.trim() || 'Comunidade MudarCurso'
    setGeneratingAiCover(true)
    try {
      const generated = await generateImage({
        theme: promptTheme,
      })
      setImage(generated.file)
      setCoverUrl(generated.dataUrl)
      if (coverPreview && coverPreview.startsWith('blob:')) URL.revokeObjectURL(coverPreview)
      setCoverPreview(generated.dataUrl)
      toast.success('Imagem de capa gerada com sucesso via IA! 🎨')
    } catch (err: any) {
      console.error('Erro ao gerar imagem de capa:', err)
      toast.error('Não foi possível gerar a capa por IA. Tente novamente.')
    } finally {
      setGeneratingAiCover(false)
    }
  }

  const handleClearCover = () => {
    if (coverPreview && coverPreview.startsWith('blob:')) URL.revokeObjectURL(coverPreview)
    setImage(undefined)
    setCoverUrl('')
    setCoverPreview('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() && !content.trim()) {
      toast.error('Preencha ao menos o título ou o texto da publicação.')
      return
    }

    setPublishing(true)
    try {
      const fullContent = content.trim() || title.trim()
      const postTitle = title.trim() || undefined
      const postSubtitle = subtitle.trim() || undefined

      // Slug final
      const rawSlug = slug.trim() || normalizeSlug(title || fullContent.slice(0, 40))
      const randomSuffix = Math.random().toString(36).substring(2, 7)
      const finalSlug = rawSlug ? `${rawSlug}-${randomSuffix}` : `post-${randomSuffix}`

      // Imagem de capa URL (quando colar URL ou data-URI gerado pela IA)
      const finalCoverImage = coverMode === 'url' && coverUrl.trim() ? coverUrl.trim() : undefined

      // Metadados de SEO
      const finalMetaTitle = metaTitle.trim() || postTitle || undefined
      const finalMetaDesc =
        metaDescription.trim() || postSubtitle || fullContent.slice(0, 160) || undefined
      const finalKeywords = keywords.trim() || undefined
      const finalOgImage =
        ogImageMode === 'cover'
          ? coverPreview || finalCoverImage || undefined
          : ogImage.trim() || undefined

      // Se agendamento estiver ativo, valida se data está preenchida
      if (isScheduled && !scheduledAt) {
        toast.error('Informe a data e horário para o agendamento.')
        setPublishing(false)
        return
      }

      const finalScheduledAt =
        isScheduled && scheduledAt ? new Date(scheduledAt).toISOString() : undefined

      const post = await createPost(
        fullContent,
        image,
        !publishDirectly, // requireApproval: true se não publicar diretamente
        {
          title: postTitle,
          subtitle: postSubtitle,
          slug: finalSlug,
          layout: 'editorial',
          community: selectedCommunityId || undefined,
          cover_image:
            finalCoverImage ||
            (coverPreview && coverPreview.startsWith('data:') ? coverPreview : undefined),
          blocks: blocks.length > 0 ? blocks : undefined,
          pin_to_top: pinToTop,
          promoted_course: promotedCourseId || undefined,
          seo_title: finalMetaTitle,
          seo_description: finalMetaDesc,
          meta_title: finalMetaTitle,
          meta_description: finalMetaDesc,
          keywords: finalKeywords,
          og_title: finalMetaTitle,
          og_description: finalMetaDesc,
          og_image: finalOgImage,
          twitter_title: finalMetaTitle,
          twitter_description: finalMetaDesc,
          twitter_image: finalOgImage,
          scheduled_at: finalScheduledAt,
        },
      )

      if (onCreated) {
        onCreated({
          ...post,
          expand: { author: user || undefined },
          liked: false,
          comments_count: 0,
        })
      }
      if (onPostCreated) {
        onPostCreated()
      }

      toast.success(
        finalScheduledAt
          ? `Publicação agendada com sucesso para ${new Date(scheduledAt).toLocaleString('pt-BR')}! ⏰`
          : publishDirectly
            ? 'Publicação no Feed criada com sucesso! 🚀'
            : 'Publicação salva como pendente de aprovação! 📋',
      )

      setTitle('')
      setSubtitle('')
      setContent('')
      setSlug('')
      setSlugManuallyEdited(false)
      setMetaTitle('')
      setMetaDescription('')
      setKeywords('')
      setOgImage('')
      setBlocks([])
      setPinToTop(false)
      setPromotedCourseId('')
      setIsScheduled(false)
      setScheduledAt('')
      setImage(undefined)
      setCoverUrl('')
      setCoverMode('upload')
      setComposerTab('geral')
      if (coverPreview && coverPreview.startsWith('blob:')) URL.revokeObjectURL(coverPreview)
      setCoverPreview('')
      handleOpenChange(false)
    } catch (err: any) {
      console.error('Erro ao criar post de admin:', err)
      toast.error(err?.message || 'Não foi possível publicar. Tente novamente.')
    } finally {
      setPublishing(false)
    }
  }

  return (
    <Dialog open={isModalOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl border border-violet-100 bg-card p-6 shadow-2xl dark:border-[#2e285d] dark:bg-[#1E1B4B]">
        <DialogHeader className="border-b border-violet-100 pb-4 dark:border-white/10">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#7C3AED] to-[#F472B6] text-white shadow-md">
                <FileText className="h-5 w-5" />
              </span>
              <div>
                <DialogTitle className="text-lg font-black text-foreground flex items-center gap-2">
                  Editor Oficial de Publicação
                  <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-black text-[#7C3AED] dark:bg-violet-950 dark:text-violet-300">
                    <Shield className="h-3 w-3" /> Admin Master
                  </span>
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Compositor editorial rico: título, subtítulo, capa IA, blocos interativos e SEO
                  avançado.
                </DialogDescription>
              </div>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <Tabs
            value={composerTab}
            onValueChange={(val) => setComposerTab(val as 'geral' | 'capa' | 'blocos' | 'seo')}
            className="w-full"
          >
            <TabsList className="grid grid-cols-4 mb-4 bg-muted/50 rounded-2xl h-11 p-1">
              <TabsTrigger value="geral" className="text-xs font-bold rounded-xl">
                ✍️ Conteúdo
              </TabsTrigger>
              <TabsTrigger
                value="capa"
                className="text-xs font-bold rounded-xl flex items-center gap-1.5"
              >
                <ImageIcon className="h-3.5 w-3.5 text-violet-600" />
                Capa {coverPreview ? '✓' : ''}
              </TabsTrigger>
              <TabsTrigger
                value="blocos"
                className="text-xs font-bold rounded-xl flex items-center gap-1.5"
              >
                <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                Blocos ({blocks.length})
              </TabsTrigger>
              <TabsTrigger
                value="seo"
                className="text-xs font-bold rounded-xl flex items-center gap-1.5"
              >
                <Search className="h-3.5 w-3.5 text-violet-600" />
                SEO & Metadados
              </TabsTrigger>
            </TabsList>

            {/* ================= ABA 1: CONTEÚDO ================= */}
            <TabsContent value="geral" className="space-y-4 m-0">
              {isAdminMaster && (
                <div className="border border-violet-200 bg-gradient-to-r from-violet-500/10 via-fuchsia-500/10 to-pink-500/10 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs dark:border-violet-900/60">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-violet-600 to-fuchsia-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-violet-500/25">
                      <Sparkles className="h-5 w-5 text-amber-300" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-foreground">
                          IA Master · Assistente de Redação do Feed
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.2 rounded-full bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                          PRO
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Gere ideias de posts com gancho, título de alto impacto e corpo estruturado
                        com prévia editável antes de aplicar.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      onClick={() => setFeedAiToolkitOpen(true)}
                      size="sm"
                      className="bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:opacity-95 text-white font-bold text-xs h-9 px-3.5 rounded-xl shadow-sm flex items-center gap-1.5"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                      Estilos &amp; Ganchos IA
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setIaMasterOpen(true)}
                      size="sm"
                      variant="outline"
                      className="border-violet-300 text-violet-700 dark:border-violet-700 dark:text-violet-300 font-bold text-xs h-9 px-3 rounded-xl flex items-center gap-1.5"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      IA Master Geral
                    </Button>
                  </div>
                </div>
              )}
              {communities.length > 0 && (
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1.5">
                    Publicar na Comunidade
                  </label>
                  <select
                    value={selectedCommunityId}
                    onChange={(e) => setSelectedCommunityId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-violet-100 bg-white dark:bg-black/20 text-xs font-bold text-foreground focus:outline-hidden focus:ring-2 focus:ring-violet-500"
                  >
                    <option value="">Comunidade Principal (MudarCurso)</option>
                    {communities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.display_name || c.name} ({c.slug})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1.5">
                  Título da Publicação *
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex.: Novo módulo de Inteligência Artificial liberado no Planner 360!"
                  maxLength={250}
                  className="h-11 rounded-xl border-violet-100 bg-white/70 font-semibold focus-visible:ring-violet-500 dark:border-white/10 dark:bg-black/20"
                  required
                />
                <span className="block text-right text-[10px] text-muted-foreground mt-1">
                  {title.length}/250
                </span>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1.5">
                  Subtítulo / Linha de Apoio
                </label>
                <Input
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Ex.: Conheça os 6 novos agentes e a automação de rotinas semanais para estudantes."
                  maxLength={300}
                  className="h-10 rounded-xl border-violet-100 bg-white/70 text-xs font-medium focus-visible:ring-violet-500 dark:border-white/10 dark:bg-black/20"
                />
                <span className="block text-right text-[10px] text-muted-foreground mt-1">
                  {subtitle.length}/300
                </span>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1.5">
                  Corpo / Texto da Publicação
                </label>
                <Textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Compartilhe os detalhes, links, orientações para os alunos da comunidade..."
                  rows={5}
                  maxLength={5000}
                  className="resize-none rounded-xl border-violet-100 bg-white/70 font-normal focus-visible:ring-violet-500 dark:border-white/10 dark:bg-black/20"
                />
                <span className="block text-right text-[10px] text-muted-foreground mt-1">
                  {content.length}/5000
                </span>
              </div>
            </TabsContent>

            {/* ================= ABA 2: GERENCIAR CAPA ================= */}
            <TabsContent value="capa" className="space-y-4 m-0">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-violet-100 dark:border-white/10 pb-3">
                <div>
                  <h4 className="text-xs font-black text-foreground uppercase tracking-wider">
                    Capa e Miniatura da Publicação
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    Gere uma capa procedural com IA ou envie uma foto personalizada.
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={handleGenerateAiCover}
                  disabled={generatingAiCover}
                  size="sm"
                  className="rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-white font-bold text-xs gap-1.5 shadow-xs"
                >
                  {generatingAiCover ? (
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="h-3.5 w-3.5" />
                  )}
                  Gerar Imagem com IA
                </Button>
              </div>

              {coverPreview ? (
                <div className="space-y-3">
                  <div className="relative overflow-hidden rounded-2xl border border-violet-200 dark:border-white/10 max-h-72 bg-muted/20">
                    <img
                      src={coverPreview}
                      alt="Prévia da capa"
                      className="max-h-72 w-full object-cover"
                    />
                    <div className="absolute top-2 right-2 flex items-center gap-1.5 bg-black/60 backdrop-blur-xs p-1 rounded-xl">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={handleClearCover}
                        className="h-7 text-xs font-bold text-white hover:bg-red-600 hover:text-white px-2 gap-1 rounded-lg"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remover Capa
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground bg-muted/30 p-2.5 rounded-xl">
                    <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                      <Check className="h-3.5 w-3.5" /> Capa selecionada e pronta para publicação
                    </span>
                    <Button
                      type="button"
                      variant="link"
                      size="sm"
                      onClick={() => {
                        setOgImage(coverPreview)
                        setOgImageMode('cover')
                        toast.success('Capa sincronizada com a imagem de OpenGraph (OG)!')
                      }}
                      className="text-xs h-auto p-0 font-bold text-violet-600"
                    >
                      Usar no SEO / OG
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-muted-foreground">Origem da Capa:</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCoverMode('upload')}
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-lg transition ${
                          coverMode === 'upload'
                            ? 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Upload de Arquivo
                      </button>
                      <button
                        type="button"
                        onClick={() => setCoverMode('url')}
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-lg transition ${
                          coverMode === 'url'
                            ? 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Colar URL
                      </button>
                    </div>
                  </div>

                  {coverMode === 'upload' ? (
                    <div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        className="hidden"
                        onChange={(e) => chooseImage(e.target.files?.[0])}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full flex items-center justify-center gap-2 rounded-2xl border border-dashed border-violet-200 bg-violet-50/50 p-8 text-xs font-bold text-[#7C3AED] hover:bg-violet-100/60 dark:border-white/10 dark:bg-white/[.02] dark:hover:bg-white/[.05] h-auto"
                      >
                        <Upload className="h-5 w-5" />
                        <div className="text-center">
                          <span className="block font-black">
                            Clique para enviar imagem do seu computador
                          </span>
                          <span className="text-[10px] text-muted-foreground font-normal">
                            JPG, PNG, WEBP ou GIF (máximo 5 MB)
                          </span>
                        </div>
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="relative">
                        <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          type="url"
                          placeholder="https://exemplo.com/imagem-capa.jpg"
                          value={coverUrl}
                          onChange={(e) => handleApplyImageUrl(e.target.value)}
                          className="pl-9 h-11 rounded-xl text-xs"
                        />
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Cole uma URL pública acessível de imagem na web.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </TabsContent>

            {/* ================= ABA 3: BLOCOS INTERATIVOS ================= */}
            <TabsContent value="blocos" className="space-y-4 m-0">
              <InteractiveBlockPicker
                onInsertBlock={(newBlock) => {
                  setBlocks((prev) => [...prev, newBlock])
                }}
              />

              {blocks.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-foreground">
                      Blocos Adicionados ao Post ({blocks.length}):
                    </span>
                    <button
                      type="button"
                      onClick={() => setBlocks([])}
                      className="text-[11px] text-red-500 hover:underline font-bold"
                    >
                      Limpar todos
                    </button>
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {blocks.map((b, idx) => (
                      <div
                        key={b.id}
                        className="p-2.5 rounded-xl border bg-muted/30 flex items-center justify-between text-xs"
                      >
                        <div className="min-w-0 pr-2">
                          <span className="font-bold text-foreground block truncate">
                            #{idx + 1} [{b.type.toUpperCase()}]: {b.title || 'Bloco incorporado'}
                          </span>
                          <span className="text-[10px] text-muted-foreground truncate block">
                            ID: {b.id} {b.url ? `· ${b.url.slice(0, 30)}...` : ''}
                          </span>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            setBlocks((prev) => prev.filter((item) => item.id !== b.id))
                          }
                          className="h-7 w-7 text-muted-foreground hover:text-red-500 shrink-0"
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>

            {/* ================= ABA 4: SEO & METADADOS ================= */}
            <TabsContent value="seo" className="space-y-4 m-0">
              <div className="border-b border-violet-100 dark:border-white/10 pb-2">
                <h4 className="text-xs font-black text-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <Search className="h-3.5 w-3.5 text-violet-600" />
                  Otimização para Mecanismos de Busca (SEO) & Redes Sociais
                </h4>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Controle a URL amigável (slug), meta títulos, descrições e a prévia nos resultados
                  do Google.
                </p>
              </div>

              {/* Slug */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1.5">
                  Slug da URL (Endereço Público)
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground font-mono bg-muted/50 px-2.5 py-2 rounded-xl border">
                    /post/
                  </span>
                  <Input
                    value={slug}
                    onChange={(e) => {
                      setSlugManuallyEdited(true)
                      setSlug(normalizeSlug(e.target.value))
                    }}
                    placeholder="meu-artigo-educacional"
                    className="h-10 rounded-xl font-mono text-xs"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSlugManuallyEdited(false)
                      setSlug(normalizeSlug(title || 'post'))
                    }}
                    className="h-10 text-xs shrink-0 rounded-xl font-bold"
                  >
                    Auto-sugerir
                  </Button>
                </div>
                <span className="block text-[10px] text-muted-foreground mt-1">
                  Acentos e caracteres especiais são normalizados automaticamente.
                </span>
              </div>

              {/* Meta Title */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground">
                    Meta Title (Título SEO)
                  </label>
                  <span
                    className={`text-[10px] font-mono font-bold ${
                      metaTitle.length > 60
                        ? 'text-red-500'
                        : metaTitle.length >= 40
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-500'
                    }`}
                  >
                    {metaTitle.length}/60 caracteres {metaTitle.length > 60 ? '(extenso)' : ''}
                  </span>
                </div>
                <Input
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder="Título para o Google e aba do navegador..."
                  maxLength={100}
                  className="h-10 rounded-xl text-xs font-semibold"
                />
              </div>

              {/* Meta Description */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground">
                    Meta Description (Descrição SEO)
                  </label>
                  <span
                    className={`text-[10px] font-mono font-bold ${
                      metaDescription.length > 160
                        ? 'text-red-500'
                        : metaDescription.length >= 100
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-500'
                    }`}
                  >
                    {metaDescription.length}/160 caracteres{' '}
                    {metaDescription.length > 160 ? '(extenso)' : ''}
                  </span>
                </div>
                <Textarea
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder="Resumo que aparecerá nos resultados de busca do Google e prévias..."
                  rows={3}
                  maxLength={250}
                  className="resize-none rounded-xl text-xs"
                />
              </div>

              {/* Keywords */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5 text-violet-600" />
                  Palavras-chave (Keywords)
                </label>
                <Input
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="educação, informática, inteligência artificial, carreira, mudarcurso"
                  className="h-10 rounded-xl text-xs"
                />
                <span className="block text-[10px] text-muted-foreground mt-1">
                  Tags separadas por vírgula para indexação interna e motores de busca.
                </span>
              </div>

              {/* Imagem OG (OpenGraph) */}
              <div className="space-y-2 p-3.5 rounded-2xl border bg-muted/20">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5 text-violet-600" />
                    Imagem de Compartilhamento (OG Image)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const targetImg = coverPreview || coverUrl
                        if (targetImg) {
                          setOgImage(targetImg)
                          setOgImageMode('cover')
                          toast.success('Imagem da capa aplicada no OG Image! 🖼')
                        } else {
                          toast.error('Nenhuma capa definida ainda. Defina uma capa na aba "Capa".')
                        }
                      }}
                      className="h-7 text-[11px] font-bold rounded-lg"
                    >
                      Usar capa do post
                    </Button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Input
                    value={ogImage}
                    onChange={(e) => {
                      setOgImage(e.target.value)
                      setOgImageMode('custom')
                    }}
                    placeholder="https://exemplo.com/og-banner.jpg"
                    className="h-9 text-xs rounded-xl"
                  />
                  {ogImage && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setOgImage('')}
                      className="h-9 text-xs text-red-500"
                    >
                      Limpar
                    </Button>
                  )}
                </div>

                {(ogImage || coverPreview) && (
                  <div className="flex items-center gap-3 pt-1">
                    <img
                      src={ogImage || coverPreview}
                      alt="Prévia OG"
                      className="h-12 w-20 object-cover rounded-lg border"
                    />
                    <span className="text-[11px] text-muted-foreground">
                      {ogImageMode === 'cover' ? 'Usando a capa do post' : 'Imagem personalizada'}
                    </span>
                  </div>
                )}
              </div>

              {/* Preview do Google Snippet */}
              <div className="p-4 rounded-2xl border border-violet-100 bg-white dark:bg-black/30 space-y-1.5 shadow-2xs">
                <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                  <Globe className="h-3 w-3 text-emerald-600" />
                  Prévia do Resultado no Google
                </span>
                <div className="space-y-0.5 pt-1">
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-400 truncate font-sans">
                    https://mudarcurso.com.br/post/{slug || 'titulo-do-artigo'}
                  </div>
                  <div className="text-sm font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer line-clamp-1">
                    {metaTitle || title || 'Título da Publicação · MudarCurso'}
                  </div>
                  <div className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                    {metaDescription ||
                      subtitle ||
                      content.slice(0, 160) ||
                      'Descrição completa da publicação para mecanismos de busca e redes sociais.'}
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>

          {/* Opções de Publicação: Visibilidade Imediata, Agendamento & Fixar no Topo */}
          <div className="space-y-2 rounded-2xl bg-violet-50/60 p-3.5 text-xs dark:bg-white/[.02] border border-violet-100/70 dark:border-white/5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-[#7C3AED]" />
                <div>
                  <strong className="block text-foreground font-black">
                    Visibilidade Imediata
                  </strong>
                  <span className="text-[11px] text-muted-foreground">
                    {isScheduled
                      ? 'Desativado — post será publicado automaticamente na data e hora agendada'
                      : publishDirectly
                        ? 'Aparecerá imediatamente no feed de todos os alunos e visitantes'
                        : 'Ficará na fila de moderação pendente'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                disabled={isScheduled}
                onClick={() => setPublishDirectly(!publishDirectly)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                  isScheduled
                    ? 'opacity-40 cursor-not-allowed bg-slate-300 dark:bg-slate-700'
                    : publishDirectly
                      ? 'bg-[#7C3AED]'
                      : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                    !isScheduled && publishDirectly ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Agendar Publicação */}
            <div className="pt-2 border-t border-violet-100/60 dark:border-white/5 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-pink-500" />
                  <div>
                    <strong className="block text-foreground font-black flex items-center gap-1.5">
                      Agendar Publicação
                      {isScheduled && (
                        <span className="rounded-md bg-pink-100 px-1.5 py-0.2 text-[10px] font-black text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                          Ativo
                        </span>
                      )}
                    </strong>
                    <span className="text-[11px] text-muted-foreground">
                      Define dia e horário futuros. O post fica invisível ao público até o cron
                      publicar.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = !isScheduled
                    setIsScheduled(next)
                    if (next && !scheduledAt) {
                      // Sugere 1 hora à frente
                      const inOneHour = new Date(Date.now() + 60 * 60 * 1000)
                      inOneHour.setMinutes(Math.ceil(inOneHour.getMinutes() / 5) * 5)
                      const pad = (n: number) => String(n).padStart(2, '0')
                      const localIso = `${inOneHour.getFullYear()}-${pad(inOneHour.getMonth() + 1)}-${pad(inOneHour.getDate())}T${pad(inOneHour.getHours())}:${pad(inOneHour.getMinutes())}`
                      setScheduledAt(localIso)
                    }
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                    isScheduled
                      ? 'bg-gradient-to-r from-[#7C3AED] to-[#F472B6]'
                      : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      isScheduled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {isScheduled && (
                <div className="rounded-xl border border-pink-200 bg-pink-50/50 p-3 dark:border-pink-900/40 dark:bg-pink-950/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-bold text-pink-900 dark:text-pink-200">
                      Data e horário da publicação automática:
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setScheduledAt('')
                        setIsScheduled(false)
                      }}
                      className="text-[10px] font-bold text-rose-600 hover:text-rose-800 dark:text-rose-400 hover:underline"
                    >
                      Limpar agendamento
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="datetime-local"
                      value={scheduledAt}
                      onChange={(e) => setScheduledAt(e.target.value)}
                      className="h-9 flex-1 rounded-xl border-pink-300 bg-white text-xs font-bold dark:border-pink-900 dark:bg-slate-900"
                    />
                    {scheduledAt && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setScheduledAt('')}
                        className="h-9 px-2 text-xs font-bold text-muted-foreground hover:text-foreground"
                        title="Limpar data/hora"
                      >
                        Limpar
                      </Button>
                    )}
                  </div>
                  <p className="text-[10px] text-pink-800/80 dark:text-pink-300/80">
                    O post será salvo como <strong>agendado</strong> e o cron publicará sozinho
                    quando o horário chegar.
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-violet-100/60 dark:border-white/5">
              <div className="flex items-center gap-2">
                <span className="text-sm">📌</span>
                <div>
                  <strong className="block text-foreground font-black">
                    Fixar no topo do Feed
                  </strong>
                  <span className="text-[11px] text-muted-foreground">
                    O post ganhará destaque prioritário acima de todas as outras publicações
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPinToTop(!pinToTop)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                  pinToTop ? 'bg-[#7C3AED]' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                    pinToTop ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Curso Divulgado (promoted_course) */}
            <div className="flex items-start justify-between gap-3 pt-2 border-t border-violet-100/60 dark:border-white/5 flex-col sm:flex-row">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-950">
                  <GraduationCap className="h-4 w-4 text-violet-600 dark:text-violet-300" />
                </span>
                <div>
                  <strong className="block text-foreground font-black">
                    Curso Divulgado (opcional)
                  </strong>
                  <span className="text-[11px] text-muted-foreground">
                    Exibe um bloco de oferta com capa, preço e botão Comprar (checkout Asaas) no
                    card do post no Feed
                  </span>
                </div>
              </div>
              <div className="w-full sm:w-72 shrink-0">
                <select
                  value={promotedCourseId}
                  onChange={(e) => setPromotedCourseId(e.target.value)}
                  disabled={loadingCourses}
                  className="h-11 w-full rounded-xl border border-violet-200 bg-white px-3 text-xs font-bold text-foreground shadow-xs focus:outline-hidden focus:ring-2 focus:ring-violet-500/40 dark:border-violet-900/60 dark:bg-slate-900"
                >
                  <option value="">
                    {loadingCourses ? 'Carregando cursos…' : 'Nenhum curso divulgado'}
                  </option>
                  {catalogCourses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.title}
                      {typeof course.price === 'number' && course.price > 0
                        ? ` — ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(course.price)}`
                        : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-violet-100 dark:border-white/10">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              className="rounded-xl font-bold"
              disabled={publishing}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={publishing || (!title.trim() && !content.trim())}
              className="rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#F472B6] px-6 font-black text-white shadow-md hover:opacity-95"
            >
              {publishing ? (
                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
              ) : isScheduled ? (
                <Calendar className="mr-2 h-4 w-4" />
              ) : (
                <Send className="mr-2 h-4 w-4" />
              )}
              {isScheduled
                ? 'Agendar Publicação'
                : publishDirectly
                  ? 'Publicar no Feed'
                  : 'Salvar como Rascunho'}
            </Button>
          </div>
        </form>

        {isAdminMaster && (
          <IaMasterAssistantModal
            open={iaMasterOpen}
            onOpenChange={setIaMasterOpen}
            title="IA Master · Assistente do Feed"
            description="Gere ou aprimore a publicação para a comunidade. Você pode editar o resultado antes de aplicar no editor."
            contextType="post_refine"
            initialContext={title || 'Publicação para Alunos MudarCurso'}
            currentContent={content || subtitle || title || ''}
            quickPrompts={[
              'Criar anúncio empolgante de novidade na plataforma com emojis e chamada para ação',
              'Compartilhar dica prática de estudo com método passo a passo em tópicos',
              'Elaborar post de motivação e disciplina com pergunta instigante ao final',
              'Montar resumo semanal de aprendizado com orientações para a comunidade',
            ]}
            onApply={(refined) => {
              // Separa título e corpo inteligentemente se a IA gerou formato com # Título
              const lines = refined.split('\n').filter((l) => l.trim().length > 0)
              if (lines.length > 0) {
                const firstLine = lines[0].replace(/^[#*]+\s*/, '').trim()
                if (firstLine && (!title.trim() || firstLine.length < 120)) {
                  setTitle(firstLine.slice(0, 240))
                  const rest = lines.slice(1).join('\n\n').trim()
                  if (rest) {
                    setContent(rest)
                  } else {
                    setContent(refined)
                  }
                } else {
                  setContent(refined)
                }
              } else {
                setContent(refined)
              }
              toast.success('Sugestão da IA Master aplicada ao compositor!')
            }}
          />
        )}

        {/* Modal de Recursos Avançados de IA para o Feed (Tons, Ganchos, Hashtags, Melhoria Separada) */}
        {isAdminMaster && (
          <FeedAiToolkitModal
            open={feedAiToolkitOpen}
            onOpenChange={setFeedAiToolkitOpen}
            currentTitle={title}
            currentContent={content}
            currentSubtitle={subtitle}
            onApplyTitle={(newTitle) => setTitle(newTitle)}
            onApplyContent={(newContent) => setContent(newContent)}
            onApplyBoth={(newTitle, newContent) => {
              setTitle(newTitle)
              setContent(newContent)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

export default RedditAdminComposerModal
