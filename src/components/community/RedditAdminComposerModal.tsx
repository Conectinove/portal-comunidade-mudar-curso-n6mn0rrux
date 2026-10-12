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
import { useAuth } from '@/contexts/AuthContext'
import { createPost } from '@/services/community'
import type { PostBlockItem, PostRecord } from '@/types/community'
import { InteractiveBlockPicker } from './InteractiveBlockPicker'

export interface RedditAdminComposerModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (post: PostRecord) => void
  communities?: Array<{ id: string; name: string; display_name?: string; slug: string }>
  defaultCommunityId?: string
}

export function RedditAdminComposerModal({
  open,
  onOpenChange,
  onCreated,
  communities = [],
  defaultCommunityId,
}: RedditAdminComposerModalProps) {
  const { user } = useAuth()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [selectedCommunityId, setSelectedCommunityId] = useState(defaultCommunityId || '')
  const [image, setImage] = useState<File | undefined>()
  const [imageUrl, setImageUrl] = useState('')
  const [useUrlMode, setUseUrlMode] = useState(false)
  const [preview, setPreview] = useState('')
  const [composerTab, setComposerTab] = useState<'geral' | 'blocos'>('geral')
  const [blocks, setBlocks] = useState<PostBlockItem[]>([])
  const [publishing, setPublishing] = useState(false)
  const [publishDirectly, setPublishDirectly] = useState(true)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (defaultCommunityId) {
      setSelectedCommunityId(defaultCommunityId)
    }
  }, [defaultCommunityId])

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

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
    if (preview && !useUrlMode) URL.revokeObjectURL(preview)
    setImage(file)
    setImageUrl('')
    setUseUrlMode(false)
    setPreview(URL.createObjectURL(file))
  }

  const handleApplyImageUrl = (url: string) => {
    setImageUrl(url)
    if (preview && !useUrlMode) URL.revokeObjectURL(preview)
    setImage(undefined)
    setPreview(url.trim())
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
      const baseSlug = (postTitle || fullContent.slice(0, 40))
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 50)
      const randomSuffix = Math.random().toString(36).substring(2, 8)
      const slug = `${baseSlug || 'post'}-${randomSuffix}`

      const post = await createPost(
        fullContent,
        image,
        !publishDirectly, // requireApproval: true se não publicar diretamente
        {
          title: postTitle,
          slug,
          layout: 'editorial',
          community: selectedCommunityId || undefined,
          cover_image: useUrlMode && imageUrl.trim() ? imageUrl.trim() : undefined,
          blocks: blocks.length > 0 ? blocks : undefined,
        },
      )

      onCreated({
        ...post,
        expand: { author: user || undefined },
        liked: false,
        comments_count: 0,
      })

      toast.success(
        publishDirectly
          ? 'Publicação no Feed criada com sucesso! 🚀'
          : 'Publicação salva como pendente de aprovação! 📋',
      )

      setTitle('')
      setContent('')
      setBlocks([])
      setImage(undefined)
      setImageUrl('')
      setUseUrlMode(false)
      setComposerTab('geral')
      if (preview && !useUrlMode) URL.revokeObjectURL(preview)
      setPreview('')
      onOpenChange(false)
    } catch (err: any) {
      console.error('Erro ao criar post de admin:', err)
      toast.error(err?.message || 'Não foi possível publicar. Tente novamente.')
    } finally {
      setPublishing(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl rounded-3xl border border-violet-100 bg-card p-6 shadow-2xl dark:border-[#2e285d] dark:bg-[#1E1B4B]">
        <DialogHeader className="border-b border-violet-100 pb-4 dark:border-white/10">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#7C3AED] to-[#F472B6] text-white shadow-xs">
              <Plus className="h-5 w-5" />
            </span>
            <div>
              <DialogTitle className="text-lg font-black text-foreground flex items-center gap-2">
                Criar Publicação Oficial
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-black text-[#7C3AED] dark:bg-violet-950 dark:text-violet-300">
                  <Shield className="h-3 w-3" /> Apenas Admins
                </span>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Publicar diretamente no canal oficial{' '}
                <span className="font-bold text-foreground">r/mudarcurso</span>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <Tabs
            value={composerTab}
            onValueChange={(val) => setComposerTab(val as 'geral' | 'blocos')}
            className="w-full"
          >
            <TabsList className="grid grid-cols-2 mb-3 bg-muted/50 rounded-xl h-10 p-1">
              <TabsTrigger value="geral" className="text-xs font-bold rounded-lg">
                Texto & Mídia
              </TabsTrigger>
              <TabsTrigger
                value="blocos"
                className="text-xs font-bold rounded-lg flex items-center gap-1.5"
              >
                <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                Blocos Interativos ({blocks.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="geral" className="space-y-4 m-0">
              {communities.length > 0 && (
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1.5">
                    Publicar na Comunidade:
                  </label>
                  <select
                    value={selectedCommunityId}
                    onChange={(e) => setSelectedCommunityId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-violet-100 bg-white dark:bg-black/20 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
                  >
                    <option value="">Selecione uma comunidade...</option>
                    {communities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.display_name || c.name} ({c.name})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1.5">
                  Título da Postagem *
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
                  Corpo / Texto da Publicação
                </label>
                <Textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Compartilhe os detalhes, links, orientações para os alunos da comunidade..."
                  rows={4}
                  maxLength={4000}
                  className="resize-none rounded-xl border-violet-100 bg-white/70 font-normal focus-visible:ring-violet-500 dark:border-white/10 dark:bg-black/20"
                />
                <span className="block text-right text-[10px] text-muted-foreground mt-1">
                  {content.length}/4000
                </span>
              </div>

              {/* Anexar Imagem: Upload real ou Colar URL */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground">
                    Imagem do Post (Upload ou URL)
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setUseUrlMode(false)}
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-lg transition ${
                        !useUrlMode
                          ? 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Upload de Arquivo
                    </button>
                    <button
                      type="button"
                      onClick={() => setUseUrlMode(true)}
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-lg transition ${
                        useUrlMode
                          ? 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Colar URL
                    </button>
                  </div>
                </div>

                {preview ? (
                  <div className="relative overflow-hidden rounded-2xl border border-violet-100 dark:border-white/10">
                    <img
                      src={preview}
                      alt="Prévia"
                      className="max-h-64 w-full object-cover"
                      onError={() => {
                        toast.error('Não foi possível carregar a imagem desta URL.')
                        setPreview('')
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!useUrlMode && preview) URL.revokeObjectURL(preview)
                        setPreview('')
                        setImage(undefined)
                        setImageUrl('')
                      }}
                      className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5 text-white transition hover:bg-black"
                      title="Remover imagem"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : useUrlMode ? (
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="url"
                        placeholder="Cole a URL pública da imagem (https://...)"
                        value={imageUrl}
                        onChange={(e) => handleApplyImageUrl(e.target.value)}
                        className="pl-9 h-10 rounded-xl text-xs font-medium"
                      />
                    </div>
                  </div>
                ) : (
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
                      className="w-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-violet-200 bg-violet-50/50 p-4 text-xs font-bold text-[#7C3AED] hover:bg-violet-100/60 dark:border-white/10 dark:bg-white/[.02] dark:hover:bg-white/[.05] h-auto"
                    >
                      <Upload className="h-4 w-4" />
                      <span>Clique para enviar foto/banner (JPG, PNG, WEBP, máx 5MB)</span>
                    </Button>
                  </div>
                )}
              </div>
            </TabsContent>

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
                            ID: {b.id}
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
          </Tabs>

          {/* Opção Publicar Direto vs Pendente */}
          <div className="flex items-center justify-between rounded-xl bg-violet-50/60 p-3 text-xs dark:bg-white/[.02]">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-[#7C3AED]" />
              <div>
                <strong className="block text-foreground font-black">Visibilidade Imediata</strong>
                <span className="text-[11px] text-muted-foreground">
                  {publishDirectly
                    ? 'Aparecerá imediatamente no feed de todos os alunos e visitantes'
                    : 'Ficará na fila de moderação pendente'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPublishDirectly(!publishDirectly)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                publishDirectly ? 'bg-[#7C3AED]' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                  publishDirectly ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-violet-100 dark:border-white/10">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-xl font-bold"
              disabled={publishing}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={publishing || (!title.trim() && !content.trim())}
              className="rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#F472B6] px-5 font-black text-white shadow-md hover:opacity-95"
            >
              {publishing ? (
                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-2 h-4 w-4" />
              )}
              {publishDirectly ? 'Publicar no Feed' : 'Salvar como Rascunho'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
