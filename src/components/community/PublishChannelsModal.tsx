import { useState, useEffect } from 'react'
import {
  AlertCircle,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Mail,
  MessageCircle,
  Radio,
  Send,
  Sparkles,
  Wifi,
  Zap,
} from 'lucide-react'
import { toast } from 'sonner'
import { getSuriSettings, type SuriSettingsData } from '@/services/community'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { broadcastPostToChannels, type PostBroadcastResponse } from '@/services/community'
import type { PostRecord } from '@/types/community'

export interface PublishChannelsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  post: PostRecord
  onPostUpdated?: (updated: PostRecord) => void
}

export function PublishChannelsModal({
  open,
  onOpenChange,
  post,
  onPostUpdated,
}: PublishChannelsModalProps) {
  const [emailEnabled, setEmailEnabled] = useState(true)
  const [emailFilter, setEmailFilter] = useState<'confirmed' | 'all'>('all')
  const [whatsappEnabled, setWhatsappEnabled] = useState(true)
  const [pushEnabled, setPushEnabled] = useState(true)
  const [autoBroadcast, setAutoBroadcast] = useState(Boolean(post.auto_broadcast_on_publish))
  const [loadingTest, setLoadingTest] = useState(false)
  const [loadingPublish, setLoadingPublish] = useState(false)
  const [lastBroadcast, setLastBroadcast] = useState<PostBroadcastResponse | null>(null)
  const [copiedWa, setCopiedWa] = useState(false)
  const [suriConfig, setSuriConfig] = useState<SuriSettingsData | null>(null)
  const [loadingSuriStatus, setLoadingSuriStatus] = useState(true)

  useEffect(() => {
    let active = true
    getSuriSettings()
      .then((res) => {
        if (active && res.success && res.data) {
          setSuriConfig(res.data)
        }
      })
      .catch(() => {
        // Falha silenciosa se usuário não for admin
      })
      .finally(() => {
        if (active) setLoadingSuriStatus(false)
      })
    return () => {
      active = false
    }
  }, [])

  const isSuriReady = Boolean(suriConfig?.has_token && suriConfig?.is_active)

  const postTitle = post.title || (post.content || '').slice(0, 60) || 'Publicação sem título'
  const postSlug = post.slug || post.id
  const publicUrl = `https://www.mudarcurso.com.br/p/${postSlug}`

  const handleSendTest = async () => {
    setLoadingTest(true)
    try {
      const res = await broadcastPostToChannels({
        post_id: post.id,
        is_test: true,
        enable_email: emailEnabled,
        email_filter: emailFilter,
        enable_whatsapp: whatsappEnabled,
        enable_push: pushEnabled,
        auto_broadcast: autoBroadcast,
      })
      setLastBroadcast(res)
      toast.success('Disparo de teste realizado com sucesso!', {
        description:
          emailEnabled && res.email.recipient
            ? `E-mail enviado para ${res.email.recipient}. Notificação de teste registrada.`
            : 'Notificações de teste geradas com sucesso.',
      })
    } catch (err) {
      toast.error(
        'Erro ao enviar teste nos canais: ' + (err instanceof Error ? err.message : String(err)),
      )
    } finally {
      setLoadingTest(false)
    }
  }

  const handlePublishNow = async () => {
    setLoadingPublish(true)
    try {
      const res = await broadcastPostToChannels({
        post_id: post.id,
        is_test: false,
        enable_email: emailEnabled,
        email_filter: emailFilter,
        enable_whatsapp: whatsappEnabled,
        enable_push: pushEnabled,
        auto_broadcast: autoBroadcast,
      })
      setLastBroadcast(res)

      const updatedRecord: PostRecord = {
        ...post,
        status: 'publicado',
        auto_broadcast_on_publish: autoBroadcast,
        broadcast_status: {
          email_sent: res.email.sent > 0,
          email_count: res.email.sent,
          push_sent: res.push.sent > 0,
          push_count: res.push.sent,
          whatsapp_ready: res.whatsapp.ready,
          dispatched_at: new Date().toISOString(),
        },
      }
      if (onPostUpdated) onPostUpdated(updatedRecord)

      toast.success('Publicação distribuída nos canais ativos!', {
        description: `E-mails: ${res.email.sent} enviados | Push: ${res.push.sent} entregues.`,
      })
    } catch (err) {
      toast.error(
        'Erro ao publicar em todos os canais: ' +
          (err instanceof Error ? err.message : String(err)),
      )
    } finally {
      setLoadingPublish(false)
    }
  }

  const handleCopyWhatsapp = () => {
    if (!lastBroadcast?.whatsapp?.message_text) {
      const fallbackText = `*${postTitle}*\n\nConfira o novo artigo no Portal MudarCurso:\n${publicUrl}`
      navigator.clipboard.writeText(fallbackText)
    } else {
      navigator.clipboard.writeText(lastBroadcast.whatsapp.message_text)
    }
    setCopiedWa(true)
    toast.success('Texto pronto do WhatsApp copiado para a área de transferência!')
    setTimeout(() => setCopiedWa(false), 2500)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden rounded-3xl border-violet-100 dark:border-violet-900 bg-background shadow-2xl">
        {/* Top Header */}
        <div className="bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 p-6 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-white">
              <Send className="h-6 w-6" />
              Publicar em todos os canais
            </DialogTitle>
            <DialogDescription className="text-violet-100/90 text-sm mt-1.5 leading-relaxed">
              Distribua "{postTitle}" no Portal, por E-mail, WhatsApp e notificação push. Um único
              disparo, com preview e teste antes.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Canal Portal / Web */}
          <div className="flex items-start justify-between gap-4 p-4 rounded-2xl border border-violet-100 bg-violet-50/40 dark:border-white/5 dark:bg-white/[.02]">
            <div className="flex items-start gap-3">
              <span className="p-2.5 rounded-xl bg-violet-100 dark:bg-violet-950 text-violet-600 dark:text-violet-400 mt-0.5">
                <Globe className="h-5 w-5" />
              </span>
              <div>
                <h4 className="text-sm font-black text-foreground">Portal & Feed Público</h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Publica ou atualiza o artigo na listagem pública em{' '}
                  <span className="font-mono text-[11px] text-violet-600 dark:text-violet-400">
                    {publicUrl}
                  </span>
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-900">
              Sempre ativo
            </span>
          </div>

          {/* Canal E-mail */}
          <div className="p-4 rounded-2xl border border-violet-100 bg-card dark:border-white/5 shadow-xs space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="p-2.5 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 mt-0.5">
                  <Mail className="h-5 w-5" />
                </span>
                <div>
                  <h4 className="text-sm font-black text-foreground">E-mail (newsletter)</h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Template{' '}
                    <code className="text-violet-600 dark:text-violet-400 font-mono text-[11px] bg-violet-50 dark:bg-violet-950/60 px-1 py-0.5 rounded">
                      blog-post-broadcast
                    </code>
                    . Retenta 429/5xx com backoff exponencial.
                  </p>
                </div>
              </div>
              <Switch checked={emailEnabled} onCheckedChange={setEmailEnabled} />
            </div>

            {emailEnabled && (
              <div className="ml-11 flex items-center gap-2 pt-1 border-t border-dashed border-violet-100 dark:border-white/5">
                <button
                  type="button"
                  onClick={() => setEmailFilter('confirmed')}
                  className={`text-xs px-3 py-1 rounded-full font-bold transition flex items-center gap-1.5 ${
                    emailFilter === 'confirmed'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${emailFilter === 'confirmed' ? 'bg-white' : 'bg-transparent'}`}
                  />
                  Somente confirmados
                </button>
                <button
                  type="button"
                  onClick={() => setEmailFilter('all')}
                  className={`text-xs px-3 py-1 rounded-full font-bold transition flex items-center gap-1.5 ${
                    emailFilter === 'all'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${emailFilter === 'all' ? 'bg-white' : 'bg-transparent'}`}
                  />
                  Todos inscritos
                </button>
              </div>
            )}
          </div>

          {/* Canal WhatsApp */}
          <div className="p-4 rounded-2xl border border-violet-100 bg-card dark:border-white/5 shadow-xs space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 mt-0.5">
                  <MessageCircle className="h-5 w-5" />
                </span>
                <div>
                  <h4 className="text-sm font-black text-foreground">WhatsApp / Zap</h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Envia por lotes; retenta 429/5xx. Respeita visibilidade e gated content.
                  </p>
                </div>
              </div>
              <Switch checked={whatsappEnabled} onCheckedChange={setWhatsappEnabled} />
            </div>

            {whatsappEnabled && (
              <div className="ml-11 space-y-2">
                {isSuriReady ? (
                  <div className="p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 text-[11px] text-emerald-900 dark:text-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>
                        <strong>Suri AI Conectada:</strong> Disparo automático ativo para o canal
                        WhatsApp conectado ({suriConfig?.phone || '556992680811'}).
                      </span>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleCopyWhatsapp}
                      className="h-7 text-xs font-bold gap-1 rounded-lg shrink-0 border-emerald-300 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:text-emerald-300"
                    >
                      {copiedWa ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {copiedWa ? 'Copiado!' : 'Copiar texto'}
                    </Button>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/40 text-[11px] text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                        <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                        Suri não configurada — configure em Gestão → Integrações
                      </div>
                      <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80">
                        Modo manual ativado: você pode copiar o texto pronto com link e colar no
                        WhatsApp.
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleCopyWhatsapp}
                      className="h-7 text-xs font-bold gap-1 rounded-lg shrink-0 border-amber-300 dark:border-amber-800"
                    >
                      {copiedWa ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {copiedWa ? 'Copiado!' : 'Copiar texto'}
                    </Button>
                  </div>
                )}

                {/* Status específico do envio de WhatsApp quando já foi disparado */}
                {lastBroadcast?.whatsapp?.status_note && (
                  <div className="p-2.5 rounded-xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-200/70 dark:border-violet-900/40 text-[11px] font-medium text-foreground flex items-center gap-2">
                    <span className="font-bold text-violet-700 dark:text-violet-300">
                      Status WhatsApp:
                    </span>
                    <span>{lastBroadcast.whatsapp.status_note}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Canal Push Notifications */}
          <div className="p-4 rounded-2xl border border-violet-100 bg-card dark:border-white/5 shadow-xs space-y-2">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="p-2.5 rounded-xl bg-pink-100 dark:bg-pink-950 text-pink-600 dark:text-pink-400 mt-0.5">
                  <Bell className="h-5 w-5" />
                </span>
                <div>
                  <h4 className="text-sm font-black text-foreground">Notificação push (portais)</h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Avisa no navegador/celular quem ativou as notificações do portal. No teste,
                    envia só para você.
                  </p>
                </div>
              </div>
              <Switch checked={pushEnabled} onCheckedChange={setPushEnabled} />
            </div>
          </div>

          {/* Card Envio automático ao publicar */}
          <div className="p-4 rounded-2xl border border-purple-200/80 bg-gradient-to-r from-purple-50/70 to-pink-50/40 dark:border-purple-900/50 dark:from-purple-950/20 dark:to-pink-950/10 shadow-xs">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="p-2 rounded-xl bg-purple-600 text-white mt-0.5">
                  <Zap className="h-4 w-4" />
                </span>
                <div>
                  <h4 className="text-sm font-black text-foreground flex items-center gap-1.5">
                    Envio automático ao publicar
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                    Vale para todos os posts: ao marcar um post como publicado, dispara sozinho nos
                    canais abaixo (uma única vez por post).
                  </p>
                </div>
              </div>
              <Switch checked={autoBroadcast} onCheckedChange={setAutoBroadcast} />
            </div>
          </div>

          {/* Feedback do último disparo */}
          {lastBroadcast && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-950 dark:text-emerald-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>
                  {lastBroadcast.is_test ? 'Teste enviado com sucesso:' : 'Publicação realizada:'}{' '}
                  E-mail: <strong>{lastBroadcast.email.sent}</strong> | Push:{' '}
                  <strong>{lastBroadcast.push.sent}</strong>
                </span>
              </div>
              <a
                href={lastBroadcast.post_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-300 hover:underline"
              >
                Abrir link <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
        </div>

        {/* Footer com botões */}
        <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 p-5 bg-muted/40 border-t border-violet-100 dark:border-white/5">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-full px-6 text-xs font-bold w-full sm:w-auto"
          >
            Fechar
          </Button>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <Button
              type="button"
              variant="outline"
              disabled={loadingTest || loadingPublish}
              onClick={handleSendTest}
              className="rounded-full px-5 text-xs font-bold gap-2 border-purple-300 text-purple-700 hover:bg-purple-50 dark:border-purple-800 dark:text-purple-300 w-full sm:w-auto"
            >
              {loadingTest ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              Enviar teste
            </Button>
            <Button
              type="button"
              disabled={loadingTest || loadingPublish}
              onClick={handlePublishNow}
              className="rounded-full px-6 text-xs font-black gap-2 bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 text-white shadow-md hover:opacity-95 w-full sm:w-auto"
            >
              {loadingPublish ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Publicar agora
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
