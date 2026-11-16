import { useState } from 'react'
import { BellRing, Loader2, Newspaper, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useNewsPublisher } from '@/hooks/useNewsPublisher'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import type { NewsItemRecord } from '@/lib/news'

interface NewsForm {
  title: string
  content: string
  published: boolean
}

const NEWS_FORM_RESET: NewsForm = { title: '', content: '', published: true }

/** Painel de publicação de notícias (FRENTE 4) — criar/editar/publicar news_items. */
export function GestaoNewsPublisherTab() {
  const { items, loading, saving, save, remove } = useNewsPublisher()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [draft, setDraft] = useState<NewsItemRecord | null>(null)
  const [form, setForm] = useState<NewsForm>(NEWS_FORM_RESET)

  const openCreate = () => {
    setDraft(null)
    setForm(NEWS_FORM_RESET)
    setDialogOpen(true)
  }

  const openEdit = (item: NewsItemRecord) => {
    setDraft(item)
    setForm({ title: item.title, content: item.content, published: item.published })
    setDialogOpen(true)
  }

  const handleSubmit = async () => {
    if (!form.title.trim() || !form.content.trim()) {
      toast.error('Preencha o título e o conteúdo da notícia.')
      return
    }
    const ok = await save(draft, form)
    if (ok) {
      setDialogOpen(false)
    }
  }

  const handleRemove = async (item: NewsItemRecord) => {
    const ok = await remove(item)
    if (ok && draft?.id === item.id) {
      setDialogOpen(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base font-bold">
              <Newspaper className="h-5 w-5 text-orange-500" />
              Publicar Notícias
            </CardTitle>
            <Button size="sm" className="gap-1.5" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Nova notícia
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <SkeletonCardRows rows={2} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Newspaper className="h-5 w-5" />}
              title="Nenhuma notícia criada ainda"
              description="Publique a primeira novidade para a comunidade — ela aparece ao vivo no /comunidade, sem recarregar."
              action={
                <Button size="sm" className="gap-1.5" onClick={openCreate}>
                  <Plus className="h-4 w-4" />
                  Nova notícia
                </Button>
              }
            />
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 rounded-xl border border-border/70 bg-muted/30 p-4 transition-colors duration-200 hover:border-primary/30 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-foreground">{item.title}</h3>
                    <Badge
                      variant="outline"
                      className={
                        item.published
                          ? 'border-emerald-500/50 text-emerald-600'
                          : 'border-muted-foreground/40 text-muted-foreground'
                      }
                    >
                      {item.published ? 'Publicada' : 'Rascunho'}
                    </Badge>
                    {item.published && item.notified && (
                      <Badge
                        variant="outline"
                        className="gap-1 border-violet-500/50 text-violet-600"
                        title={
                          typeof item.notified_count === 'number'
                            ? `Notificações enviadas para ${item.notified_count} usuário(s)`
                            : 'Notificações enviadas'
                        }
                      >
                        <BellRing className="h-3 w-3" />
                        Notificado
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-sm text-muted-foreground">
                    {item.content}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => openEdit(item)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 text-red-600 hover:bg-red-500/10"
                    onClick={() => handleRemove(item)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Excluir
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{draft ? 'Editar notícia' : 'Nova notícia'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="news-title">Título</Label>
              <Input
                id="news-title"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Título da notícia"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="news-content">Conteúdo</Label>
              <Textarea
                id="news-content"
                value={form.content}
                onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                placeholder="Escreva o conteúdo da notícia…"
                rows={6}
              />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/30 px-4 py-3">
              <div>
                <p className="text-sm font-bold text-foreground">Publicada</p>
                <p className="text-xs text-muted-foreground">
                  Notícias publicadas aparecem ao vivo no dashboard da comunidade.
                </p>
              </div>
              <Switch
                checked={form.published}
                onCheckedChange={(v) => setForm((f) => ({ ...f, published: v }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSubmit} disabled={saving} className="gap-1.5">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {draft ? 'Salvar alterações' : 'Criar notícia'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
