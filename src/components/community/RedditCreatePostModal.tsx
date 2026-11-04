import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Plus,
  Image as ImageIcon,
  Sparkles,
  Tag,
  Loader2,
  Check,
  Send,
  X,
  FileText,
  Users,
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/contexts/AuthContext'
import type { PostRecord, CommunityRecord } from '@/types/community'
import { createPost, listCommunities } from '@/services/community'

export interface RedditCreatePostModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (post: PostRecord) => void
  defaultCommunityId?: string
}

export function RedditCreatePostModal({
  open,
  onOpenChange,
  onCreated,
  defaultCommunityId,
}: RedditCreatePostModalProps) {
  const { user } = useAuth()
  const { toast } = useToast()

  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [selectedCommunityId, setSelectedCommunityId] = useState<string>('')
  const [communities, setCommunities] = useState<CommunityRecord[]>([])
  const [loadingCommunities, setLoadingCommunities] = useState(false)

  // Tags
  const [tagInput, setTagInput] = useState('')
  const [tags, setTags] = useState<string[]>(['Estudos', 'Planner360'])

  // Mídia
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string>('')

  const [submitting, setSubmitting] = useState(false)

  // Carregar comunidades disponíveis
  useEffect(() => {
    if (!open) return
    let active = true
    setLoadingCommunities(true)
    listCommunities()
      .then((items) => {
        if (!active) return
        setCommunities(items)
        if (defaultCommunityId) {
          setSelectedCommunityId(defaultCommunityId)
        } else if (items.length > 0 && !selectedCommunityId) {
          // Seleciona a oficial ou a primeira
          const official = items.find((c) => c.is_official || c.slug === 'mudarcurso')
          setSelectedCommunityId(official?.id || items[0].id)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingCommunities(false)
      })

    return () => {
      active = false
    }
  }, [open, defaultCommunityId])

  const handleAddTag = () => {
    const raw = tagInput.trim().replace(/^#/, '')
    if (!raw) return
    if (!tags.includes(raw)) {
      setTags([...tags, raw])
    }
    setTagInput('')
  }

  const handleRemoveTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag))
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const handleClearImage = () => {
    setImageFile(null)
    if (imagePreview && imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview)
    }
    setImagePreview('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      toast({
        title: 'Título obrigatório',
        description: 'Dê um título ao seu post para chamar a atenção da comunidade.',
        variant: 'destructive',
      })
      return
    }

    if (!content.trim()) {
      toast({
        title: 'Corpo da postagem obrigatório',
        description: 'Escreva a sua dúvida, conquista ou reflexão para compartilhar.',
        variant: 'destructive',
      })
      return
    }

    setSubmitting(true)
    try {
      const selectedComm = communities.find((c) => c.id === selectedCommunityId)
      const keywordsString = tags.join(', ')

      const created = await createPost(content.trim(), imageFile || undefined, false, {
        title: title.trim(),
        community: selectedCommunityId || undefined,
        keywords: keywordsString,
        post_type: 'regular',
      })

      // Enriquecer objeto com autor para renderização instantânea
      const hydratedPost: PostRecord = {
        ...created,
        expand: {
          author: user || undefined,
          community: selectedComm || undefined,
        },
        liked: false,
        likes_count: 0,
        comments_count: 0,
      }

      onCreated(hydratedPost)

      toast({
        title: 'Publicado com sucesso! 🚀',
        description: 'Seu post já está visível para toda a comunidade no topo do feed.',
      })

      // Reset
      setTitle('')
      setContent('')
      handleClearImage()
      setTags(['Estudos', 'Planner360'])
      onOpenChange(false)
    } catch (err: any) {
      console.error('Erro ao criar post no feed:', err)
      toast({
        title: 'Erro ao publicar',
        description: err?.message || 'Não foi possível publicar. Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border-border bg-card p-6 shadow-2xl">
        <DialogHeader className="border-b border-border/60 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <FileText className="h-5 w-5" />
            </span>
            <div>
              <DialogTitle className="text-base font-black text-foreground">
                Criar Publicação no Feed
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Compartilhe dúvidas, metodologias, conquistas e ideias com os colegas.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Seletor de Comunidade Estilo Reddit */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-primary" />
              Escolha a comunidade de destino
            </label>
            <div className="flex items-center gap-2">
              <select
                value={selectedCommunityId}
                onChange={(e) => setSelectedCommunityId(e.target.value)}
                className="w-full h-10 px-3 rounded-2xl border border-border bg-background text-xs font-bold text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary shadow-2xs"
                disabled={loadingCommunities}
              >
                {communities.length === 0 ? (
                  <option value="">Carregando comunidades...</option>
                ) : (
                  communities.map((comm) => (
                    <option key={comm.id} value={comm.id}>
                      r/{comm.slug} — {comm.display_name || comm.name}{' '}
                      {comm.is_official ? '(Oficial)' : ''}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {/* Título */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-foreground">
                Título do Post <span className="text-destructive">*</span>
              </label>
              <span className="text-[11px] text-muted-foreground">{title.length}/150</span>
            </div>
            <Input
              value={title}
              maxLength={150}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="ex: Como vocês organizam os simulados no Planner 360?"
              className="rounded-2xl text-xs font-semibold h-10"
              autoFocus
            />
          </div>

          {/* Corpo do Texto */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-foreground">
                Texto da publicação <span className="text-destructive">*</span>
              </label>
              <span className="text-[11px] text-muted-foreground">Markdown suportado</span>
            </div>
            <Textarea
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Escreva sua dúvida, reflexão ou detalhe sua conquista..."
              className="rounded-2xl text-xs resize-none p-3.5 font-normal leading-relaxed"
            />
          </div>

          {/* Tags estilo Reddit */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-primary" />
              Tags & Temas (opcional)
            </label>
            <div className="flex items-center gap-2">
              <Input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddTag()
                  }
                }}
                placeholder="Adicionar tag (pressione Enter)"
                className="rounded-2xl text-xs h-9 flex-1"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddTag}
                className="rounded-full text-xs font-bold h-9 px-3"
              >
                + Adicionar
              </Button>
            </div>

            {/* Chips de tags */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary/10 text-primary border border-primary/20"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="hover:text-destructive transition"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Anexar Imagem */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-primary" />
              Anexar Imagem (opcional)
            </label>

            {imagePreview ? (
              <div className="relative rounded-2xl border border-border overflow-hidden max-h-48 group">
                <img src={imagePreview} alt="Anexo" className="w-full h-48 object-cover" />
                <button
                  type="button"
                  onClick={handleClearImage}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 transition"
                  title="Remover imagem"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="flex items-center justify-center gap-2 w-full h-12 px-4 border border-dashed border-border rounded-2xl cursor-pointer hover:bg-muted/40 transition text-xs font-semibold text-muted-foreground">
                <ImageIcon className="w-4 h-4 text-primary" />
                <span>Clique para anexar um print ou foto (JPG, PNG)</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* Botões de Ação */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-full text-xs font-bold px-4"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={submitting || !title.trim() || !content.trim()}
              className="rounded-full text-xs font-bold px-5 gap-1.5 shadow-sm"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Publicando...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  Publicar no Feed
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
