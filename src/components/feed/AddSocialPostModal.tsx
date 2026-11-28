import { useEffect, useState } from 'react'
import { Globe, Plus, X, Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from '@/hooks/use-toast'
import { createSocialPost, type SocialPlatform } from '@/services/feedSections'

/**
 * Painel Admin Master: adicionar manualmente um post de rede social
 * (URL do post + plataforma) na coleção social_posts.
 * A automação via Zapier/Make pode popular a coleção depois — o formulário
 * documenta isso no rodapé.
 */

const PLATFORM_OPTIONS: { id: SocialPlatform; label: string }[] = [
  { id: 'instagram', label: 'Instagram' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'x', label: 'X / Twitter' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'outro', label: 'Outra rede' },
]

interface AddSocialPostModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated?: () => void
}

export function AddSocialPostModal({ open, onOpenChange, onCreated }: AddSocialPostModalProps) {
  const [platform, setPlatform] = useState<SocialPlatform>('instagram')
  const [permalink, setPermalink] = useState('')
  const [author, setAuthor] = useState('')
  const [content, setContent] = useState('')
  const [mediaUrl, setMediaUrl] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setPlatform('instagram')
      setPermalink('')
      setAuthor('')
      setContent('')
      setMediaUrl('')
    }
  }, [open])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const url = permalink.trim()
    if (!url) return
    setSaving(true)
    try {
      await createSocialPost({
        platform,
        permalink: url,
        author: author.trim() || 'Comunidade MudarCurso',
        content: content.trim() || undefined,
        media_url: mediaUrl.trim() || undefined,
        published_at: new Date().toISOString().replace('T', ' ').slice(0, 19) + 'Z',
        likes_count: 0,
        comments_count: 0,
      })
      toast({ title: 'Post de rede social adicionado ao feed unificado' })
      onOpenChange(false)
      onCreated?.()
    } catch (err) {
      console.warn('Erro ao criar social_post:', err)
      toast({
        title: 'Não foi possível adicionar o post',
        description: 'Confira a URL e tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-black">
            <Globe className="h-4 w-4 text-violet-500" />
            Adicionar post de rede social
          </DialogTitle>
          <DialogDescription>
            Cole a URL pública do post e escolha a plataforma. Ele entra no feed unificado do Feed
            da comunidade.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="sp-platform">Plataforma</Label>
            <Select value={platform} onValueChange={(v) => setPlatform(v as SocialPlatform)}>
              <SelectTrigger id="sp-platform" className="min-h-[44px] w-full">
                <SelectValue placeholder="Escolha a plataforma" />
              </SelectTrigger>
              <SelectContent>
                {PLATFORM_OPTIONS.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sp-permalink">URL do post</Label>
            <Input
              id="sp-permalink"
              type="url"
              required
              value={permalink}
              onChange={(e) => setPermalink(e.target.value)}
              placeholder="https://www.instagram.com/p/…"
              className="min-h-[44px]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sp-author">Autor / perfil</Label>
            <Input
              id="sp-author"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="@mudarcurso"
              autoComplete="off"
              className="min-h-[44px]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sp-content">Texto do post (opcional)</Label>
            <Input
              id="sp-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Legenda ou resumo da publicação"
              autoComplete="off"
              className="min-h-[44px]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sp-media">URL da imagem (opcional)</Label>
            <Input
              id="sp-media"
              type="url"
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              placeholder="https://…/imagem.jpg"
              className="min-h-[44px]"
            />
          </div>

          <DialogFooter className="gap-2 pt-1 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="min-h-[44px] rounded-full text-xs font-bold"
            >
              <X className="mr-1 h-3.5 w-3.5" />
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={saving || !permalink.trim()}
              className="min-h-[44px] rounded-full text-xs font-bold"
            >
              {saving ? (
                <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="mr-1 h-3.5 w-3.5" />
              )}
              {saving ? 'Adicionando…' : 'Adicionar ao feed'}
            </Button>
          </DialogFooter>
        </form>

        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Automação: a coleção <code className="font-mono">social_posts</code> pode ser populada
          automaticamente via Zapier/Make (POST na API do PocketBase) — cada post novo aparece no
          feed sem intervenção manual.
        </p>
      </DialogContent>
    </Dialog>
  )
}

export default AddSocialPostModal
