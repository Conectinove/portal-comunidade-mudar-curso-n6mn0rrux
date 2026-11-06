import { useState, useEffect, useCallback } from 'react'
import { Bell, Mail, MessageCircle, Globe, CheckCircle2, Save, ShieldAlert } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import {
  getStudentGoalNotificationPreferences,
  saveStudentGoalNotificationPreferences,
  requestBrowserNotificationPermission,
  type StudentGoalNotificationPreferences,
  DEFAULT_GOAL_PREFS,
} from '@/services/studentGoalNotificationService'

export function StudentGoalPreferencesCard() {
  const { user } = useAuth()
  const { toast } = useToast()

  const [prefs, setPrefs] = useState<StudentGoalNotificationPreferences>(DEFAULT_GOAL_PREFS)
  const [browserPerm, setBrowserPerm] = useState<NotificationPermission>('default')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  // Verifica permissão do navegador
  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setBrowserPerm(Notification.permission)
    }
  }, [])

  // Carrega preferências salvas
  const loadPrefs = useCallback(async () => {
    if (!user?.id) return
    setLoading(true)
    try {
      const data = await getStudentGoalNotificationPreferences(user.id)
      setPrefs(data)
    } catch (err) {
      console.warn('Erro ao carregar preferências de notificação:', err)
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    void loadPrefs()
  }, [loadPrefs])

  // Alterna toggle
  const handleToggle = (key: keyof StudentGoalNotificationPreferences) => {
    setPrefs((prev) => ({
      ...prev,
      [key]: !prev[key],
    }))
  }

  // Pede permissão de navegador
  const handleRequestBrowserPermission = async () => {
    const res = await requestBrowserNotificationPermission()
    setBrowserPerm(res)
    if (res === 'granted') {
      setPrefs((prev) => ({ ...prev, channel_browser: true }))
      toast({
        title: 'Notificações ativadas no navegador! 🔔',
        description: 'Você receberá alertas nativos quando o portal estiver aberto.',
      })
    } else if (res === 'denied') {
      toast({
        title: 'Permissão negada',
        description: 'Você pode reativar nas configurações do seu navegador.',
        variant: 'destructive',
      })
    }
  }

  // Salva preferências
  const handleSave = async () => {
    if (!user?.id) return
    setSaving(true)
    try {
      await saveStudentGoalNotificationPreferences(user.id, prefs)
      toast({
        title: 'Preferências salvas com sucesso! ✨',
        description: 'Seus canais e alertas de metas foram atualizados.',
      })
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar preferências',
        description: err?.message || 'Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="rounded-3xl border border-violet-100 bg-white p-5 animate-pulse dark:border-zinc-800 dark:bg-zinc-900">
        <div className="h-6 w-48 bg-violet-100 rounded-lg mb-4" />
        <div className="space-y-3">
          <div className="h-10 bg-violet-50 rounded-xl" />
          <div className="h-10 bg-violet-50 rounded-xl" />
        </div>
      </div>
    )
  }

  return (
    <section
      aria-label="Preferências de Notificações de Metas"
      className="rounded-3xl border border-violet-200/90 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-violet-100 dark:border-zinc-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
              <Bell className="h-5 w-5" />
            </span>
            <h3 className="font-display font-black text-xl text-zinc-900 dark:text-white">
              Canais e Notificações de Metas
            </h3>
            <Badge className="bg-emerald-600 text-white font-bold text-xs">Multicanal</Badge>
          </div>
          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            Escolha por quais canais você deseja receber confirmações de metas criadas, lembretes de
            prazo e parabéns por metas concluídas.
          </p>
        </div>

        <Button
          onClick={handleSave}
          disabled={saving}
          className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-9 rounded-xl shadow-xs"
        >
          <Save className="mr-1.5 h-4 w-4" />
          {saving ? 'Salvando...' : 'Salvar Preferências'}
        </Button>
      </div>

      {/* Grid de Canais */}
      <div className="space-y-3">
        <h4 className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
          Canais de Entrega
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Canal Portal */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl border border-violet-100 bg-violet-50/30 dark:border-zinc-800 dark:bg-zinc-900/60">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="h-8 w-8 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center shrink-0 dark:bg-violet-950 dark:text-violet-300">
                <Bell className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <Label className="text-xs font-extrabold text-zinc-900 dark:text-white block cursor-pointer">
                  Sino do Portal
                </Label>
                <span className="text-[11px] text-zinc-500 block truncate">
                  Alertas em tempo real no cabeçalho do portal
                </span>
              </div>
            </div>
            <Switch
              checked={prefs.channel_portal}
              onCheckedChange={() => handleToggle('channel_portal')}
            />
          </div>

          {/* Canal E-mail */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl border border-blue-100 bg-blue-50/30 dark:border-zinc-800 dark:bg-zinc-900/60">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="h-8 w-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 dark:bg-blue-950 dark:text-blue-300">
                <Mail className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <Label className="text-xs font-extrabold text-zinc-900 dark:text-white block cursor-pointer">
                  E-mail Transacional
                </Label>
                <span className="text-[11px] text-zinc-500 block truncate">
                  {user?.email ? user.email : 'Envia para o e-mail cadastrado'}
                </span>
              </div>
            </div>
            <Switch
              checked={prefs.channel_email}
              onCheckedChange={() => handleToggle('channel_email')}
            />
          </div>

          {/* Canal WhatsApp (Suri) */}
          <div className="flex flex-col gap-2 p-3.5 rounded-2xl border border-emerald-100 bg-emerald-50/30 dark:border-zinc-800 dark:bg-zinc-900/60">
            <div className="flex items-center justify-between gap-2.5 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="h-8 w-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 dark:bg-emerald-950 dark:text-emerald-300">
                  <MessageCircle className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Label className="text-xs font-extrabold text-zinc-900 dark:text-white block cursor-pointer">
                      WhatsApp (Suri AI)
                    </Label>
                    <Badge
                      variant="outline"
                      className="text-[9px] px-1.5 py-0 border-emerald-300 text-emerald-800 dark:border-emerald-700 dark:text-emerald-300"
                    >
                      Webhook Customizado
                    </Badge>
                  </div>
                  <span className="text-[11px] text-zinc-500 block truncate">
                    Notificações de metas criadas, prazos e conclusão
                  </span>
                </div>
              </div>
              <Switch
                checked={prefs.channel_whatsapp}
                onCheckedChange={() => handleToggle('channel_whatsapp')}
              />
            </div>

            <div className="rounded-xl bg-white/80 dark:bg-zinc-900/80 p-2.5 border border-emerald-100 dark:border-zinc-800 text-[10px] text-zinc-600 dark:text-zinc-400 space-y-1">
              <p className="font-semibold text-emerald-900 dark:text-emerald-300 flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                Status da Integração Suri:
              </p>
              <p className="leading-snug">
                O pipeline interno enfileira os disparos em Português (PT-BR). O envio final para o
                seu WhatsApp depende do <strong>Webhook Customizado da Suri</strong> estar ativo no
                painel da Suri AI (Fluxos &gt; Webhooks).
              </p>
            </div>
          </div>

          {/* Canal Navegador (Web Notification API) */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl border border-amber-100 bg-amber-50/30 dark:border-zinc-800 dark:bg-zinc-900/60">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="h-8 w-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 dark:bg-amber-950 dark:text-amber-300">
                <Globe className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <Label className="text-xs font-extrabold text-zinc-900 dark:text-white block cursor-pointer">
                  Navegador (Aba Aberta)
                </Label>
                <span className="text-[11px] text-zinc-500 block truncate">
                  {browserPerm === 'granted'
                    ? 'Permissão ativa no navegador'
                    : 'Notificação nativa quando estiver no portal'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {browserPerm !== 'granted' ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleRequestBrowserPermission}
                  className="h-7 text-[11px] font-bold rounded-lg border-amber-300 text-amber-800 hover:bg-amber-100"
                >
                  Permitir
                </Button>
              ) : null}
              <Switch
                checked={prefs.channel_browser && browserPerm === 'granted'}
                onCheckedChange={() => {
                  if (browserPerm !== 'granted') {
                    void handleRequestBrowserPermission()
                  } else {
                    handleToggle('channel_browser')
                  }
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Grid de Eventos */}
      <div className="space-y-3 pt-2 border-t border-violet-100 dark:border-zinc-800">
        <h4 className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
          Tipos de Eventos de Metas
        </h4>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/40">
            <div className="space-y-0.5">
              <span className="text-xs font-bold text-zinc-900 dark:text-white block">
                Meta Criada (Confirmação)
              </span>
              <span className="text-[11px] text-zinc-500 block">
                Receber resumo com alvo e data limite ao registrar uma nova meta
              </span>
            </div>
            <Switch
              checked={prefs.notify_goal_created}
              onCheckedChange={() => handleToggle('notify_goal_created')}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/40">
            <div className="space-y-0.5">
              <span className="text-xs font-bold text-zinc-900 dark:text-white block">
                Meta Perto do Prazo (Lembrete)
              </span>
              <span className="text-[11px] text-zinc-500 block">
                Lembrete automático quando restarem 3 dias ou menos para a data limite
              </span>
            </div>
            <Switch
              checked={prefs.notify_goal_near_deadline}
              onCheckedChange={() => handleToggle('notify_goal_near_deadline')}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/40">
            <div className="space-y-0.5">
              <span className="text-xs font-bold text-zinc-900 dark:text-white block">
                Meta Concluída (Parabéns)
              </span>
              <span className="text-[11px] text-zinc-500 block">
                Mensagem de comemoração e conquista de XP quando o alvo for atingido
              </span>
            </div>
            <Switch
              checked={prefs.notify_goal_achieved}
              onCheckedChange={() => handleToggle('notify_goal_achieved')}
            />
          </div>
        </div>
      </div>

      {/* Nota explicativa de integrações */}
      <div className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200/80 text-[11px] text-zinc-600 dark:bg-zinc-800/50 dark:border-zinc-700 dark:text-zinc-400 space-y-1">
        <div className="flex items-center gap-1.5 font-bold text-zinc-800 dark:text-zinc-200">
          <ShieldAlert className="h-3.5 w-3.5 text-violet-600" />
          <span>Informações de Conectividade dos Canais</span>
        </div>
        <p>
          • <strong>Navegador</strong>: funciona via Web Notification API nativa enquanto a aba do
          portal estiver aberta (não requer service worker de terceiro).
        </p>
        <p>
          • <strong>WhatsApp</strong>: os disparos utilizam a rota de integração da Suri AI e
          dependem do Webhook Customizado configurado no painel da Suri.
        </p>
        <p>
          • <strong>E-mail</strong>: enviado de forma transacional para o endereço cadastrado em seu
          perfil.
        </p>
      </div>
    </section>
  )
}
