import { useEffect, useState } from 'react'
import {
  BellRing,
  Check,
  CheckCircle2,
  Clipboard,
  Cloud,
  Copy,
  ExternalLink,
  Laptop,
  LoaderCircle,
  MessageSquare,
  Palette,
  Phone,
  PlugZap,
  Share2,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { PageHeader, Surface } from '@/components/community/CommunityUI'
import { useAuth } from '@/contexts/AuthContext'
import {
  getPushPermission,
  isPushEnabledByUser,
  isPushSupported,
  requestPushPermission,
  setPushEnabledByUser,
  showPushNotification,
} from '@/lib/pushNotifications'
import { cn } from '@/lib/utils'
import { getSettings, saveSettings, updateUserPhone } from '@/services/community'
import type { UserSettingsRecord } from '@/types/community'

const accents: Array<{
  key: UserSettingsRecord['accent']
  label: string
  gradient: string
  from: string
  to: string
}> = [
  {
    key: 'violeta',
    label: 'Violeta',
    gradient: 'linear-gradient(135deg,#a855f7,#ec4899)',
    from: '#a855f7',
    to: '#ec4899',
  },
  {
    key: 'rosa',
    label: 'Rosa',
    gradient: 'linear-gradient(135deg,#ec4899,#fb7185)',
    from: '#ec4899',
    to: '#fb7185',
  },
  {
    key: 'oceano',
    label: 'Oceano',
    gradient: 'linear-gradient(135deg,#0ea5e9,#6366f1)',
    from: '#0ea5e9',
    to: '#6366f1',
  },
]
const integrations = [
  {
    name: 'Google Agenda',
    description: 'Organize eventos da comunidade no seu calendário.',
    icon: '📅',
  },
  { name: 'Notion', description: 'Leve suas metas e recomendações para seu espaço.', icon: '📝' },
  { name: 'Spotify', description: 'Encontre playlists para suas sessões de estudo.', icon: '🎧' },
]

export default function Configuracoes() {
  const { user } = useAuth()
  const [settings, setSettings] = useState({
    notify_feed: true,
    notify_events: true,
    notify_weekly_report: true,
    notify_event_broadcast: true,
    notify_event_reminder_24h: true,
    notify_whatsapp: false,
    accent: 'violeta' as UserSettingsRecord['accent'],
  })
  const [phoneInput, setPhoneInput] = useState('')
  const [savingPhone, setSavingPhone] = useState(false)
  const [pushEnabled, setPushEnabled] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setPushEnabled(isPushEnabledByUser())
  }, [])

  useEffect(() => {
    if (user?.phone) {
      setPhoneInput(formatBrazilianPhone(user.phone))
    }
  }, [user?.phone])

  useEffect(() => {
    getSettings()
      .then((value) => {
        if (value)
          setSettings({
            notify_feed: value.notify_feed ?? true,
            notify_events: value.notify_events ?? true,
            notify_weekly_report: value.notify_weekly_report ?? true,
            notify_event_broadcast: value.notify_event_broadcast ?? true,
            notify_event_reminder_24h: value.notify_event_reminder_24h ?? true,
            notify_whatsapp: value.notify_whatsapp ?? false,
            accent: value.accent || 'violeta',
          })
      })
      .catch(() => toast.error('Não foi possível carregar suas preferências.'))
      .finally(() => setLoading(false))
  }, [])

  function formatBrazilianPhone(val: string) {
    const digits = val.replace(/\D/g, '')
    if (!digits) return ''
    // Retira código 55 se estiver no início para exibição amigável
    const local = digits.startsWith('55') && digits.length > 10 ? digits.slice(2) : digits
    if (local.length <= 2) return `(${local}`
    if (local.length <= 7) return `(${local.slice(0, 2)}) ${local.slice(2)}`
    if (local.length <= 11)
      return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7, 11)}`
    return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7, 11)}`
  }

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatBrazilianPhone(e.target.value)
    setPhoneInput(formatted)
  }

  const handleSavePhone = async () => {
    const raw = phoneInput.replace(/\D/g, '')
    if (raw && (raw.length < 10 || raw.length > 13)) {
      toast.error('Informe um número de celular válido com DDD (ex: (11) 98765-4321).')
      return
    }
    setSavingPhone(true)
    try {
      await updateUserPhone(phoneInput)
      toast.success('Número de WhatsApp salvo com sucesso!')
    } catch {
      toast.error('Não foi possível atualizar o número de celular.')
    } finally {
      setSavingPhone(false)
    }
  }
  useEffect(() => {
    const selected = accents.find((item) => item.key === settings.accent)!
    document.documentElement.style.setProperty('--accent-from', selected.from)
    document.documentElement.style.setProperty('--accent-to', selected.to)
    localStorage.setItem('comunidade-accent', settings.accent)
  }, [settings.accent])
  useEffect(() => {
    if (!location.hash) return
    window.setTimeout(
      () =>
        document
          .querySelector(location.hash)
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      150,
    )
  }, [])

  const persist = async (next = settings) => {
    setSaving(true)
    try {
      await saveSettings(next)
      toast.success('Preferências salvas!')
    } catch {
      toast.error('Não foi possível salvar suas preferências.')
    } finally {
      setSaving(false)
    }
  }
  const update = (
    key:
      | 'notify_feed'
      | 'notify_events'
      | 'notify_weekly_report'
      | 'notify_event_broadcast'
      | 'notify_event_reminder_24h'
      | 'notify_whatsapp',
    value: boolean,
  ) => {
    if (key === 'notify_whatsapp' && value && !phoneInput.trim()) {
      toast.info('Para ativar notificações por WhatsApp, cadastre seu número de celular primeiro.')
    }
    const next = { ...settings, [key]: value }
    setSettings(next)
    void persist(next)
  }

  const handleTogglePush = async (checked: boolean) => {
    if (!isPushSupported()) {
      toast.error('Seu navegador não suporta a Notifications API.')
      return
    }

    if (checked) {
      if (Notification.permission === 'denied') {
        toast.error(
          'Permissão de notificação bloqueada no navegador. Habilite nas configurações do site no seu navegador.',
        )
        return
      }
      const granted = await requestPushPermission()
      if (granted) {
        setPushEnabled(true)
        showPushNotification('Notificações no navegador ativadas! 🚀', {
          body: 'Você receberá avisos sobre menções e novos eventos em tempo real.',
        })
        toast.success('Notificações push ativadas com sucesso!')
      } else {
        toast.info('Permissão para notificações não foi concedida.')
        setPushEnabled(false)
      }
    } else {
      setPushEnabledByUser(false)
      setPushEnabled(false)
      toast.info('Notificações push no navegador desativadas.')
    }
  }
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/comunidade/membros?perfil=${user?.id}`,
      )
      toast.success('Link copiado!')
    } catch {
      toast.error('Não foi possível copiar o link.')
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        eyebrow="DO SEU JEITO"
        title="Configurações"
        description="Ajuste notificações, cores e conexões para deixar a Comunidade MudarCurso com a sua cara."
      />
      {loading ? (
        <div className="grid min-h-52 place-items-center">
          <LoaderCircle className="animate-spin text-violet-500" />
        </div>
      ) : (
        <div className="settings-grid">
          <Surface id="preferencias" className="settings-card">
            <div className="settings-title">
              <SlidersHorizontal />
              <div>
                <h2>Preferências</h2>
                <p>Escolha quais novidades quer acompanhar.</p>
              </div>
            </div>
            <div className="settings-rows">
              <label>
                <span>
                  <BellRing />
                  <span>
                    <strong>Atividades do Feed</strong>
                    <small>Curtidas, comentários e novas publicações.</small>
                  </span>
                </span>
                <Switch
                  checked={settings.notify_feed}
                  onCheckedChange={(value) => update('notify_feed', value)}
                />
              </label>
              <label>
                <span>
                  <Cloud />
                  <span>
                    <strong>Lembretes e alertas de eventos</strong>
                    <small>Alertas no portal para lives e workshops agendados.</small>
                  </span>
                </span>
                <Switch
                  checked={settings.notify_events}
                  onCheckedChange={(value) => update('notify_events', value)}
                />
              </label>
              <label>
                <span>
                  <Sparkles className="text-amber-500" />
                  <span>
                    <strong>Lembrete de evento 24h antes por e-mail</strong>
                    <small>
                      Receba um lembrete automático oficial 24h antes de qualquer live ou workshop
                      em que você tenha confirmado presença.
                    </small>
                  </span>
                </span>
                <Switch
                  checked={settings.notify_event_reminder_24h}
                  onCheckedChange={(value) => update('notify_event_reminder_24h', value)}
                />
              </label>
              <label>
                <span>
                  <Sparkles className="text-violet-500" />
                  <span>
                    <strong>Divulgação de eventos por e-mail</strong>
                    <small>
                      Receba convites prioritários para novas lives e workshops caso já tenha
                      participado de eventos anteriores.
                    </small>
                  </span>
                </span>
                <Switch
                  checked={settings.notify_event_broadcast}
                  onCheckedChange={(value) => update('notify_event_broadcast', value)}
                />
              </label>
              <label>
                <span>
                  <Sparkles className="text-pink-500" />
                  <span>
                    <strong>Relatório semanal de progresso por e-mail</strong>
                    <small>
                      Resumo toda segunda-feira com suas aulas concluídas, XP, ofensiva e ranking.
                    </small>
                  </span>
                </span>
                <Switch
                  checked={settings.notify_weekly_report}
                  onCheckedChange={(value) => update('notify_weekly_report', value)}
                />
              </label>
              <label>
                <span>
                  <Laptop className="text-pink-500" />
                  <span>
                    <strong>Notificações no Navegador (Web Push)</strong>
                    <small>
                      Receba alertas em tempo real para convites de amizade, duelos de XP, convites
                      de grupos privados, menções e novos eventos.
                    </small>
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  {!pushEnabled && isPushSupported() && getPushPermission() !== 'granted' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleTogglePush(true)}
                      className="rounded-full text-[11px] font-bold h-7 px-3"
                    >
                      Ativar notificações
                    </Button>
                  )}
                  <Switch
                    checked={pushEnabled}
                    onCheckedChange={(value) => void handleTogglePush(value)}
                  />
                </div>
              </label>{' '}
            </div>
          </Surface>

          {/* NOVA SEÇÃO: NOTIFICAÇÕES WHATSAPP */}
          <Surface id="whatsapp" className="settings-card settings-wide">
            <div className="settings-title">
              <MessageSquare className="text-emerald-500" />
              <div>
                <h2>Notificações por WhatsApp</h2>
                <p>Receba avisos instantâneos e lembretes direto no seu celular via WATI.</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/40 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      Opt-in Seguro e Resiliente
                    </span>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Lembretes 24h antes de eventos ao vivo, convites de grupos de estudo, conexões
                      de amigos e confirmação de matrícula no curso SERPRÓ.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <label
                      htmlFor="toggle-whatsapp"
                      className="text-xs font-black text-foreground cursor-pointer"
                    >
                      {settings.notify_whatsapp ? 'Ativado' : 'Desativado'}
                    </label>
                    <Switch
                      id="toggle-whatsapp"
                      checked={settings.notify_whatsapp}
                      onCheckedChange={(value) => update('notify_whatsapp', value)}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-black text-foreground flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-emerald-600" />
                    Número do seu WhatsApp (com DDD)
                  </label>
                  <Input
                    type="tel"
                    value={phoneInput}
                    onChange={handlePhoneChange}
                    placeholder="(69) 99268-6170"
                    className="rounded-xl text-xs font-bold"
                  />
                  <span className="text-[11px] text-muted-foreground block">
                    Utilizamos formato padrão brasileiro com DDD. Apenas notificações essenciais de
                    estudo.
                  </span>
                </div>

                <div>
                  <Button
                    onClick={() => void handleSavePhone()}
                    disabled={savingPhone}
                    variant="outline"
                    className="w-full rounded-xl text-xs font-black border-emerald-300 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
                  >
                    {savingPhone ? (
                      <>
                        <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        Salvando…
                      </>
                    ) : (
                      'Salvar Celular'
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </Surface>

          <Surface id="personalizacao" className="settings-card">
            <div className="settings-title">
              <Palette />
              <div>
                <h2>Personalização</h2>
                <p>Defina a cor de destaque da sua experiência.</p>
              </div>
            </div>
            <div className="accent-options">
              {accents.map((accent) => (
                <button
                  key={accent.key}
                  onClick={() => {
                    const next = { ...settings, accent: accent.key }
                    setSettings(next)
                    void persist(next)
                  }}
                  className={cn(settings.accent === accent.key && 'active')}
                >
                  <i style={{ background: accent.gradient }}>
                    {settings.accent === accent.key && <Check />}
                  </i>
                  <strong>{accent.label}</strong>
                </button>
              ))}
            </div>
          </Surface>
          <Surface id="integracoes" className="settings-card settings-wide">
            <div className="settings-title">
              <PlugZap />
              <div>
                <h2>Integrações</h2>
                <p>Conecte ferramentas que já fazem parte da sua rotina.</p>
              </div>
            </div>
            <div className="integration-grid">
              {integrations.map((integration) => (
                <div key={integration.name}>
                  <span>{integration.icon}</span>
                  <div>
                    <strong>{integration.name}</strong>
                    <small>{integration.description}</small>
                  </div>
                  <Button
                    variant="outline"
                    className="rounded-full text-xs font-extrabold"
                    onClick={() =>
                      toast.info(
                        `${integration.name}: integração em preparação. Nenhuma conta foi conectada.`,
                      )
                    }
                  >
                    Conectar <ExternalLink className="ml-1 h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          </Surface>
          <Surface id="compartilhar" className="settings-card">
            <div className="settings-title">
              <Share2 />
              <div>
                <h2>Compartilhar</h2>
                <p>Convide pessoas para acompanhar sua jornada.</p>
              </div>
            </div>
            <div className="profile-link">
              <Clipboard />
              <span>
                <small>Seu link de perfil</small>
                <strong>
                  {window.location.origin.replace(/^https?:\/\//, '')}/comunidade/membros
                </strong>
              </span>
            </div>
            <Button onClick={() => void copyLink()} className="gradient-button mt-4 w-full">
              <Copy className="mr-2 h-4 w-4" />
              Copiar link do perfil
            </Button>
          </Surface>
          <Surface id="recomendacoes" className="settings-card">
            <div className="settings-title">
              <Sparkles />
              <div>
                <h2>Recomendações</h2>
                <p>Sugestões pensadas para seu momento.</p>
              </div>
            </div>
            <div className="recommendation-list">
              <span>
                🎯<strong>Defina três prioridades para esta semana</strong>
              </span>
              <span>
                👥<strong>Conheça o grupo Foco no Enem</strong>
              </span>
              <span>
                😊<strong>Faça seu check-in de humor hoje</strong>
              </span>
            </div>
          </Surface>
        </div>
      )}
      <div className="flex justify-end">
        <Button disabled={saving} onClick={() => void persist()} className="gradient-button px-6">
          {saving && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}Salvar alterações
        </Button>
      </div>
    </div>
  )
}
