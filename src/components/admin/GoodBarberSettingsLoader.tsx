import { useCallback, useEffect, useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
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
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import type { UserRecord } from '@/lib/roles'
import { GoodBarberAdminSection } from '@/components/admin/GoodBarberAdminSection'

interface GbSettings {
  id: string
  token: string
  webzine_id: string
  base_url: string
}

/**
 * Wrapper da seção GoodBarber na Gestão:
 * carrega (ou cria) o registro único de goodbarber_settings e injeta
 * os valores no componente de abas. Regras da coleção garantem que
 * apenas Admin Master lê/escreve estes dados.
 */
export function GoodBarberSettingsLoader({ user }: { user: UserRecord }) {
  const [settings, setSettings] = useState<GbSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [showToken, setShowToken] = useState(false)
  const [form, setForm] = useState({
    token: '',
    webzine_id: '',
    base_url: 'https://SEUAPP.goodbarber.com',
  })
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const list = await pb.collection('goodbarber_settings').getList<GbSettings>(1, 1)
      if (list.items.length > 0) {
        const s = list.items[0]
        setSettings(s)
        setForm({ token: s.token, webzine_id: s.webzine_id, base_url: s.base_url })
      }
    } catch (err) {
      console.error('[GoodBarber] Erro ao carregar configuração:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleSave = async () => {
    if (!form.token.trim() || !form.webzine_id.trim()) {
      toast.error('Preencha o token e o webzine_id antes de salvar.')
      return
    }
    setSaving(true)
    try {
      if (settings) {
        await pb.collection('goodbarber_settings').update(settings.id, {
          token: form.token.trim(),
          webzine_id: form.webzine_id.trim(),
          base_url: form.base_url.trim() || 'https://SEUAPP.goodbarber.com',
        })
        toast.success('Configuração salva com sucesso!')
      } else {
        const created = await pb.collection('goodbarber_settings').create<GbSettings>({
          token: form.token.trim(),
          webzine_id: form.webzine_id.trim(),
          base_url: form.base_url.trim() || 'https://SEUAPP.goodbarber.com',
        })
        setSettings(created)
        toast.success('Configuração criada com sucesso!')
      }
      await load()
    } catch (err) {
      console.error('[GoodBarber] Erro ao salvar:', err)
      toast.error('Não foi possível salvar a configuração. Verifique sua permissão (Admin Master).')
    } finally {
      setSaving(false)
    }
  }

  const handleTest = async () => {
    setTesting(true)
    try {
      const res = await pb.send('/backend/v1/goodbarber/test', { method: 'POST' })
      if (res?.success) {
        toast.success('Conexão com o GoodBarber estabelecida com sucesso!')
      } else {
        toast.error(res?.error || 'Não foi possível conectar ao GoodBarber.')
      }
    } catch (err: any) {
      console.error('[GoodBarber] Teste de conexão falhou:', err)
      toast.error(
        err?.response?.message || 'Falha ao testar conexão. Verifique o token e o webzine_id.',
      )
    } finally {
      setTesting(false)
    }
  }

  const handleDelete = async () => {
    if (!settings) return
    setSaving(true)
    try {
      await pb.collection('goodbarber_settings').delete(settings.id)
      setSettings(null)
      setForm({ token: '', webzine_id: '', base_url: 'https://SEUAPP.goodbarber.com' })
      toast.success('Configuração removida.')
    } catch (err) {
      console.error('[GoodBarber] Erro ao remover:', err)
      toast.error('Não foi possível remover a configuração.')
    } finally {
      setSaving(false)
      setDeleteOpen(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-violet-600" />
      </div>
    )
  }

  if (!settings) {
    return (
      <div className="space-y-6">
        <div className="rounded-[24px] border border-violet-100/90 bg-gradient-to-r from-white to-violet-50/40 p-6 dark:border-violet-900/50 dark:bg-card/90">
          <h2 className="text-lg font-black text-foreground">GoodBarber — Configuração inicial</h2>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Informe o token gerado no back office do GoodBarber (Menu Configurações &gt; API) e o
            identificador do webzine. Esses dados ficam armazenados no servidor e nunca são expostos
            ao frontend.
          </p>
          <div className="grid gap-4 mt-5 max-w-xl">
            <div className="space-y-1.5">
              <Label htmlFor="gb-token">Token da API</Label>
              <Input
                id="gb-token"
                type="password"
                autoComplete="off"
                placeholder="Token gerado no back office GoodBarber"
                value={form.token}
                onChange={(e) => setForm((f) => ({ ...f, token: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gb-webzine">Webzine ID</Label>
              <Input
                id="gb-webzine"
                autoComplete="off"
                placeholder="Ex.: 123456"
                value={form.webzine_id}
                onChange={(e) => setForm((f) => ({ ...f, webzine_id: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gb-base">URL base do app</Label>
              <Input
                id="gb-base"
                type="url"
                placeholder="https://SEUAPP.goodbarber.com"
                value={form.base_url}
                onChange={(e) => setForm((f) => ({ ...f, base_url: e.target.value }))}
              />
            </div>
            <div>
              <Button onClick={handleSave} disabled={saving} className="gap-2">
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Salvar configuração
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Card de status + ações rápidas */}
      <div className="rounded-[24px] border border-violet-100/90 bg-gradient-to-r from-white to-violet-50/40 p-5 dark:border-violet-900/50 dark:bg-card/90">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-lg font-black text-foreground">GoodBarber — Status da conexão</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Webzine <span className="font-bold">{settings.webzine_id}</span> ·{' '}
              <span className="font-mono text-xs">{settings.base_url}</span> · token{' '}
              {showToken ? settings.token : '••••••••'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
              <Switch id="gb-show-token" checked={showToken} onCheckedChange={setShowToken} />
              <Label htmlFor="gb-show-token" className="cursor-pointer">
                Mostrar token
              </Label>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={handleTest}
              disabled={testing}
              className="gap-1.5"
            >
              {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              Testar conexão
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setDeleteOpen(true)}
              className="gap-1.5"
            >
              Remover
            </Button>
          </div>
        </div>
      </div>

      <GoodBarberAdminSection user={user} webzineId={settings.webzine_id} />

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remover configuração do GoodBarber?</DialogTitle>
            <DialogDescription>
              A integração deixará de funcionar até você configurar um novo token. Esta ação não
              pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Remover
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
