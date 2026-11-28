import React, { useCallback, useEffect, useState } from 'react'
import { Megaphone, Pencil, Plus, Trash2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  createBanner,
  deleteBanner,
  listBanners,
  updateBanner,
  type BannerPosition,
  type PortalBanner,
} from '@/services/bannersService'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { useToast } from '@/hooks/use-toast'

const POSITION_LABELS: Record<BannerPosition, string> = {
  topo: 'Topo do Feed',
  sidebar: 'Barra Lateral (Sidebar)',
  feed: 'Entre Posts do Feed',
}

interface BannerFormState {
  title: string
  image_url: string
  link_url: string
  position: BannerPosition
  sort: number
  active: boolean
}

const EMPTY_FORM: BannerFormState = {
  title: '',
  image_url: '',
  link_url: '',
  position: 'topo',
  sort: 0,
  active: true,
}

/**
 * Painel de CRUD de banners do portal (coleção `banners` via bannersService).
 * Criar/editar/ativar-desativar/excluir, com posição (topo/sidebar/feed) e ordem.
 */
export const AdminBannersPanel: React.FC = () => {
  const { toast } = useToast()
  const [banners, setBanners] = useState<PortalBanner[] | null>(null)
  const [saving, setSaving] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<BannerFormState>(EMPTY_FORM)

  const load = useCallback(async () => {
    try {
      const list = await listBanners()
      setBanners(list)
    } catch (err) {
      console.error('[AdminBannersPanel] Erro ao carregar banners:', err)
      setBanners([])
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setDialogOpen(true)
  }

  const openEdit = (b: PortalBanner) => {
    setEditingId(b.id)
    setForm({
      title: b.title,
      image_url: b.image_url,
      link_url: b.link_url,
      position: b.position,
      sort: b.sort,
      active: b.active,
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!form.title.trim()) {
      toast({
        title: 'Título obrigatório',
        description: 'Informe um título para identificar o banner.',
        variant: 'destructive',
      })
      return
    }
    if (form.image_url.trim() && !form.image_url.trim().startsWith('http')) {
      toast({
        title: 'URL de imagem inválida',
        description: 'A imagem deve ser uma URL iniciada por http:// ou https://',
        variant: 'destructive',
      })
      return
    }

    setSaving(true)
    try {
      const payload = {
        title: form.title.trim(),
        image_url: form.image_url.trim(),
        link_url: form.link_url.trim(),
        position: form.position,
        sort: Number(form.sort) || 0,
        active: form.active,
      }
      if (editingId) {
        await updateBanner(editingId, payload)
        toast({ title: 'Banner atualizado', description: `"${payload.title}" foi salvo.` })
      } else {
        await createBanner(payload)
        toast({ title: 'Banner criado', description: `"${payload.title}" já está no portal.` })
      }
      setDialogOpen(false)
      await load()
    } catch (err: any) {
      console.error('[AdminBannersPanel] Erro ao salvar banner:', err)
      toast({
        title: 'Erro ao salvar banner',
        description: err?.message || 'Verifique os campos e tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async (b: PortalBanner) => {
    try {
      await updateBanner(b.id, { active: !b.active })
      setBanners((prev) =>
        (prev || []).map((x) => (x.id === b.id ? { ...x, active: !b.active } : x)),
      )
      toast({
        title: !b.active ? 'Banner ativado' : 'Banner desativado',
        description: !b.active
          ? `"${b.title}" voltou a aparecer no feed (${POSITION_LABELS[b.position]}).`
          : `"${b.title}" saiu do portal imediatamente.`,
      })
    } catch (err: any) {
      console.error('[AdminBannersPanel] Erro ao alternar banner:', err)
      toast({
        title: 'Erro ao alternar banner',
        description: err?.message || 'Tente novamente.',
        variant: 'destructive',
      })
    }
  }

  const handleDelete = async (b: PortalBanner) => {
    if (!window.confirm(`Excluir o banner "${b.title}"? Esta ação não pode ser desfeita.`)) return
    try {
      await deleteBanner(b.id)
      toast({ title: 'Banner excluído', description: `"${b.title}" foi removido.` })
      await load()
    } catch (err: any) {
      console.error('[AdminBannersPanel] Erro ao excluir banner:', err)
      toast({
        title: 'Erro ao excluir banner',
        description: err?.message || 'Tente novamente.',
        variant: 'destructive',
      })
    }
  }

  return (
    <Card className="shadow-sm border-border/80">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-violet-500/10 text-violet-600 dark:text-violet-400 rounded-lg">
              <Megaphone className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg">Banners do Portal</CardTitle>
              <CardDescription className="text-xs">
                Crie banners promocionais e escolha onde aparecem: topo do feed, sidebar ou entre
                posts. Desativar remove do portal imediatamente.
              </CardDescription>
            </div>
          </div>
          <Button size="sm" onClick={openCreate} className="gap-1.5 shrink-0">
            <Plus className="h-4 w-4" />
            Novo Banner
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {banners === null ? (
          <SkeletonCardRows rows={2} />
        ) : banners.length === 0 ? (
          <EmptyState
            icon={<Megaphone className="h-5 w-5" />}
            title="Nenhum banner criado ainda"
            description="Clique em “Novo Banner” para criar o primeiro e exibi-lo no feed da comunidade."
          />
        ) : (
          <ul className="space-y-2">
            {banners.map((b) => (
              <li
                key={b.id}
                className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-border bg-card p-3"
              >
                {b.image_url ? (
                  <img
                    src={b.image_url}
                    alt={b.title || 'Banner'}
                    width={96}
                    height={54}
                    loading="lazy"
                    className="h-[54px] w-24 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <span className="flex h-[54px] w-24 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                    <Megaphone className="h-5 w-5" />
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-foreground">{b.title}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline" className="text-[10px]">
                      {POSITION_LABELS[b.position] || b.position}
                    </Badge>
                    <Badge variant="secondary" className="text-[10px]">
                      Ordem {b.sort}
                    </Badge>
                    <span
                      className={`text-[10px] font-semibold ${
                        b.active
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-muted-foreground'
                      }`}
                    >
                      {b.active ? '● Ativo no portal' : '○ Inativo (oculto)'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center gap-1.5 mr-1">
                    <Switch
                      id={`banner-active-${b.id}`}
                      checked={b.active}
                      onCheckedChange={() => void handleToggleActive(b)}
                      aria-label={`Ativar ou desativar banner ${b.title}`}
                    />
                    <Label
                      htmlFor={`banner-active-${b.id}`}
                      className="text-[11px] text-muted-foreground cursor-pointer"
                    >
                      Ativo
                    </Label>
                  </div>
                  <Button
                    size="icon"
                    variant="outline"
                    className="h-8 w-8"
                    onClick={() => openEdit(b)}
                    aria-label={`Editar banner ${b.title}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="outline"
                    className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30"
                    onClick={() => void handleDelete(b)}
                    aria-label={`Excluir banner ${b.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Editar Banner' : 'Novo Banner'}</DialogTitle>
            <DialogDescription>
              O banner aparece no feed da comunidade na posição escolhida, na ordem definida.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-1">
            <div className="space-y-2">
              <Label htmlFor="banner_title">Título *</Label>
              <Input
                id="banner_title"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Ex.: Turma de Redação 1000 — matrículas abertas"
                autoComplete="off"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="banner_image_url">URL da Imagem</Label>
              <Input
                id="banner_image_url"
                type="url"
                value={form.image_url}
                onChange={(e) => setForm((f) => ({ ...f, image_url: e.target.value }))}
                placeholder="https://... (deixe vazio para usar o ícone padrão)"
                autoComplete="off"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="banner_link_url">Link de Destino</Label>
              <Input
                id="banner_link_url"
                type="url"
                value={form.link_url}
                onChange={(e) => setForm((f) => ({ ...f, link_url: e.target.value }))}
                placeholder="https://... (opcional — abre em nova aba)"
                autoComplete="off"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="banner_position">Posição</Label>
                <Select
                  value={form.position}
                  onValueChange={(v) => setForm((f) => ({ ...f, position: v as BannerPosition }))}
                >
                  <SelectTrigger id="banner_position">
                    <SelectValue placeholder="Escolha a posição" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="topo">Topo do Feed</SelectItem>
                    <SelectItem value="sidebar">Barra Lateral (Sidebar)</SelectItem>
                    <SelectItem value="feed">Entre Posts do Feed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="banner_sort">Ordem</Label>
                <Input
                  id="banner_sort"
                  inputMode="numeric"
                  value={String(form.sort)}
                  onChange={(e) => setForm((f) => ({ ...f, sort: Number(e.target.value) || 0 }))}
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border p-3">
              <div>
                <Label htmlFor="banner_active" className="text-sm">
                  Banner ativo
                </Label>
                <p className="text-xs text-muted-foreground">
                  Desativado some do portal na hora, sem excluir.
                </p>
              </div>
              <Switch
                id="banner_active"
                checked={form.active}
                onCheckedChange={(v) => setForm((f) => ({ ...f, active: v }))}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={() => void handleSave()} disabled={saving}>
              {saving ? 'Salvando…' : editingId ? 'Salvar Alterações' : 'Criar Banner'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

export default AdminBannersPanel
