/**
 * Componente de Configuração de Notificações Pessoais do Aluno.
 * Exibido na seção "Experiência & Comunicação Pessoal" em /comunidade/configuracoes.
 * Persiste individualmente por usuário na coleção user_notification_prefs.
 */
import { useState, useEffect } from 'react'
import {
  MessageSquare,
  Reply,
  Heart,
  MessageCircle,
  Calendar,
  Compass,
  Loader2,
  Check,
  BellRing,
  BadgeDollarSign,
  Mail,
  VolumeX,
  Clock,
  Trash2,
  AlertCircle,
} from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Surface } from '@/components/community/CommunityUI'
import { toast } from 'sonner'
import {
  getUserNotificationPrefs,
  saveUserNotificationPrefs,
  setCommentsPauseDuration,
  type UserNotificationPrefs,
} from '@/services/userNotificationPrefsService'
import pb from '@/lib/pocketbase/client'

export function UserNotificationSettingsCard() {
  const [loading, setLoading] = useState(true)
  const [savingKey, setSavingKey] = useState<string | null>(null)
  const [prefs, setPrefs] = useState<UserNotificationPrefs | null>(null)
  const [mutedPostsDetails, setMutedPostsDetails] = useState<Array<{ id: string; title: string }>>(
    [],
  )
  const [loadingMutedDetails, setLoadingMutedDetails] = useState(false)

  useEffect(() => {
    let isMounted = true
    getUserNotificationPrefs()
      .then(async (data) => {
        if (!isMounted) return
        setPrefs(data)

        // Buscar títulos dos posts silenciados caso existam
        if (data.muted_posts && data.muted_posts.length > 0) {
          setLoadingMutedDetails(true)
          try {
            const fetchedList: Array<{ id: string; title: string }> = []
            for (const pid of data.muted_posts) {
              try {
                const p = await pb.collection('posts').getOne(pid, { requestKey: null })
                fetchedList.push({ id: p.id, title: p.title || 'Publicação da Comunidade' })
              } catch {
                fetchedList.push({ id: pid, title: `Post #${pid.slice(0, 8)}` })
              }
            }
            if (isMounted) setMutedPostsDetails(fetchedList)
          } catch {
            /* ignore */
          } finally {
            if (isMounted) setLoadingMutedDetails(false)
          }
        }
      })
      .catch((err) => {
        console.error('Erro ao carregar preferências de notificações:', err)
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  // Desmutar post específico
  const handleUnmutePost = async (postId: string) => {
    if (!prefs) return
    const currentMuted = prefs.muted_posts || []
    const nextMuted = currentMuted.filter((id) => id !== postId)
    setPrefs({ ...prefs, muted_posts: nextMuted })
    setMutedPostsDetails((prev) => prev.filter((p) => p.id !== postId))
    try {
      await saveUserNotificationPrefs({ muted_posts: nextMuted })
      toast.success('Post removido da lista de silenciados!')
    } catch {
      toast.error('Não foi possível atualizar posts silenciados.')
    }
  }

  // Alternar pausa temporária de notificações
  const handleTogglePause = async (hours: number | null) => {
    if (!prefs) return
    setSavingKey('pause')
    try {
      const targetUntil = await setCommentsPauseDuration(hours)
      setPrefs({ ...prefs, comments_paused_until: targetUntil })
      if (hours && hours > 0) {
        toast.success(`Notificações de comentários pausadas por ${hours} horas! 🔕`)
      } else {
        toast.success('Notificações de comentários retomadas com sucesso! 🔔')
      }
    } catch {
      toast.error('Erro ao atualizar pausa temporária.')
    } finally {
      setSavingKey(null)
    }
  }

  const isPaused =
    Boolean(prefs?.comments_paused_until) &&
    new Date(prefs?.comments_paused_until || 0).getTime() > Date.now()

  const pauseRemainingText =
    isPaused && prefs?.comments_paused_until
      ? (() => {
          const diffMs = new Date(prefs.comments_paused_until).getTime() - Date.now()
          const diffHours = Math.ceil(diffMs / (1000 * 60 * 60))
          return `Pausado por mais ~${diffHours}h (até ${new Date(prefs.comments_paused_until).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })})`
        })()
      : null

  const handleToggle = async (
    key: keyof Omit<UserNotificationPrefs, 'id' | 'user' | 'created' | 'updated'>,
    nextValue: boolean,
  ) => {
    if (!prefs) return
    const prev = prefs[key]
    setPrefs({ ...prefs, [key]: nextValue })
    setSavingKey(key)

    try {
      const updated = await saveUserNotificationPrefs({ [key]: nextValue })
      setPrefs(updated)
      toast.success('Preferência de notificação salva com sucesso!')
    } catch (err: any) {
      console.error('Erro ao salvar preferência:', err)
      setPrefs({ ...prefs, [key]: prev })
      toast.error('Não foi possível atualizar a preferência.')
    } finally {
      setSavingKey(null)
    }
  }

  const items: Array<{
    key: keyof Omit<UserNotificationPrefs, 'id' | 'user' | 'created' | 'updated'>
    title: string
    description: string
    icon: React.ReactNode
  }> = [
    {
      key: 'comments_on_my_posts',
      title: 'Comentários nos meus posts',
      description: 'Avise-me quando alguém interagir ou comentar em publicações que criei.',
      icon: <MessageSquare className="h-4 w-4 text-violet-600 dark:text-violet-400" />,
    },
    {
      key: 'replies_to_my_comments',
      title: 'Respostas aos meus comentários',
      description: 'Receba alertas no sininho quando alguém responder a um comentário seu.',
      icon: <Reply className="h-4 w-4 text-pink-600 dark:text-pink-400" />,
    },
    {
      key: 'likes_on_my_posts',
      title: 'Curtidas nos meus posts',
      description: 'Notificação imediata e crédito de XP quando membros curtirem seu conteúdo.',
      icon: <Heart className="h-4 w-4 text-rose-500" />,
    },
    {
      key: 'comments_on_commented_posts',
      title: 'Comentários em posts que eu comento',
      description:
        'Acompanhe as conversas e novos pontos de vista em discussões que você participou.',
      icon: <MessageCircle className="h-4 w-4 text-indigo-500" />,
    },
    {
      key: 'events_webinars',
      title: 'Notificações de eventos e webinars',
      description: 'Avisos de novas lives, oficinas práticas e masterclasses agendadas no portal.',
      icon: <Calendar className="h-4 w-4 text-emerald-500" />,
    },
    {
      key: 'forum_activities',
      title: 'Notificações do fórum',
      description:
        'Alertas de novas respostas e soluções em dúvidas de aulas e tópicos que você segue.',
      icon: <Compass className="h-4 w-4 text-amber-500" />,
    },
    {
      key: 'sales',
      title: 'Notificações de vendas e comissões',
      description:
        'Alertas em tempo real no sininho quando seus produtos, infoprodutos ou cursos forem comprados.',
      icon: <BadgeDollarSign className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />,
    },
  ]

  return (
    <Surface
      id="config-notificacoes-usuario"
      className="settings-card settings-wide border-violet-200/80 dark:border-violet-800/60 shadow-md"
    >
      <div className="settings-title">
        <BellRing className="text-[#6B03ED] dark:text-violet-400" />
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h2 className="text-base sm:text-lg font-black text-foreground">
              Configurações de Alertas do Sininho
            </h2>
            <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
              Pessoal
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Personalize exatamente o que deve acionar o sininho de notificações da sua conta.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="py-8 flex flex-col items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin text-violet-600" />
          <span className="text-xs font-bold">Carregando suas preferências...</span>
        </div>
      ) : prefs ? (
        <div className="divide-y divide-border/60 pt-2">
          {items.map((item) => {
            const isChecked = Boolean(prefs[item.key] ?? true)
            const isSaving = savingKey === item.key

            return (
              <div
                key={item.key}
                className="py-3.5 flex items-start sm:items-center justify-between gap-4 transition-colors hover:bg-violet-50/30 dark:hover:bg-violet-950/10 px-2 rounded-xl"
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className="p-2 rounded-xl bg-violet-100/60 dark:bg-violet-950/60 shrink-0 mt-0.5 sm:mt-0">
                    {item.icon}
                  </div>
                  <div className="space-y-0.5">
                    <strong className="block text-xs sm:text-sm font-black text-foreground">
                      {item.title}
                    </strong>
                    <p className="text-[11px] text-muted-foreground leading-relaxed font-medium">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-600" />}
                  <Switch
                    checked={isChecked}
                    disabled={isSaving}
                    onCheckedChange={(val) => void handleToggle(item.key, val)}
                  />
                </div>
              </div>
            )
          })}
        </div>
      ) : null}

      {/* SEÇÃO AVANÇADA: REFINO DE COMENTÁRIOS (FRENTE 3) */}
      {prefs && (
        <div className="mt-6 pt-5 border-t border-border/80 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                <span>Controles Avançados de Comentários</span>
                <Badge
                  variant="outline"
                  className="text-[10px] font-bold bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300"
                >
                  Foco & Produtividade
                </Badge>
              </h3>
              <p className="text-xs text-muted-foreground">
                Resumo por e-mail, pausa temporária do sininho e posts silenciados
              </p>
            </div>
          </div>

          {/* (a) Modo Resumo Diário por E-mail */}
          <div className="p-3.5 rounded-2xl border border-violet-200/80 dark:border-violet-800/60 bg-gradient-to-br from-violet-500/[0.04] to-pink-500/[0.03] flex items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className="p-2 rounded-xl bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300 shrink-0">
                <Mail className="h-4 w-4" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <strong className="block text-xs sm:text-sm font-black text-foreground">
                    Modo Resumo Diário por E-mail
                  </strong>
                  <span className="text-[10px] font-bold px-2 py-0.2 rounded-full bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                    1x ao dia
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground font-medium">
                  Agrupa todos os comentários recebidos no dia e envia um único resumo consolidado
                  por e-mail às 16h, reduzindo interrupções imediatas.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {savingKey === 'daily_digest_enabled' && (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-600" />
              )}
              <Switch
                checked={Boolean(prefs.daily_digest_enabled)}
                disabled={savingKey === 'daily_digest_enabled'}
                onCheckedChange={(val) => {
                  setSavingKey('daily_digest_enabled')
                  setPrefs({ ...prefs, daily_digest_enabled: val })
                  saveUserNotificationPrefs({ daily_digest_enabled: val })
                    .then((up) => {
                      setPrefs(up)
                      toast.success(
                        val
                          ? 'Modo Resumo Diário ativado! Você receberá 1 resumo por e-mail ao final do dia.'
                          : 'Modo Resumo Diário desativado.',
                      )
                    })
                    .catch(() => toast.error('Erro ao salvar preferência.'))
                    .finally(() => setSavingKey(null))
                }}
              />
            </div>
          </div>

          {/* (c) Pausa Temporária de Todas as Notificações de Comentários */}
          <div className="p-3.5 rounded-2xl border border-amber-200/80 dark:border-amber-800/60 bg-amber-50/30 dark:bg-amber-950/20 space-y-3">
            <div className="flex items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 shrink-0">
                  <Clock className="h-4 w-4" />
                </div>
                <div className="space-y-0.5">
                  <strong className="block text-xs sm:text-sm font-black text-foreground">
                    Pausa Temporária das Notificações de Comentários (Modo Não Perturbe)
                  </strong>
                  <p className="text-[11px] text-muted-foreground font-medium">
                    Silencie temporariamente alertas de comentários no sininho enquanto estuda ou
                    realiza provas. O sininho volta automaticamente ao término do prazo.
                  </p>
                </div>
              </div>

              {isPaused && (
                <Badge className="bg-amber-500 text-white text-[10px] font-black shrink-0">
                  Pausado
                </Badge>
              )}
            </div>

            {pauseRemainingText && (
              <div className="flex items-center gap-2 p-2 rounded-xl bg-amber-100/70 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 text-xs font-semibold">
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>{pauseRemainingText}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] font-bold text-muted-foreground mr-1">
                Definir pausa:
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={savingKey === 'pause'}
                onClick={() => handleTogglePause(2)}
                className="h-7 text-[11px] font-bold rounded-lg border-amber-300 hover:bg-amber-100/50"
              >
                2 horas
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={savingKey === 'pause'}
                onClick={() => handleTogglePause(8)}
                className="h-7 text-[11px] font-bold rounded-lg border-amber-300 hover:bg-amber-100/50"
              >
                8 horas
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={savingKey === 'pause'}
                onClick={() => handleTogglePause(24)}
                className="h-7 text-[11px] font-bold rounded-lg border-amber-300 hover:bg-amber-100/50"
              >
                24 horas
              </Button>
              {isPaused && (
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  disabled={savingKey === 'pause'}
                  onClick={() => handleTogglePause(null)}
                  className="h-7 text-[11px] font-black rounded-lg gap-1 ml-auto"
                >
                  <BellRing className="h-3 w-3" />
                  Retomar Agora
                </Button>
              )}
            </div>
          </div>

          {/* (b) Posts Silenciados Especificamente */}
          <div className="p-3.5 rounded-2xl border border-border/80 bg-card space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-muted text-muted-foreground">
                  <VolumeX className="h-3.5 w-3.5" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-foreground">
                    Publicações Silenciadas Individualmente
                  </h4>
                  <p className="text-[10px] text-muted-foreground">
                    Posts dos quais você escolheu não receber nenhum alerta de novo comentário
                  </p>
                </div>
              </div>
              <Badge variant="outline" className="text-[10px] font-bold">
                {prefs.muted_posts?.length || 0} silenciados
              </Badge>
            </div>

            {loadingMutedDetails ? (
              <div className="py-2 flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-600" />
                <span>Carregando posts silenciados...</span>
              </div>
            ) : mutedPostsDetails.length === 0 ? (
              <p className="text-[11px] text-muted-foreground italic py-1">
                Nenhum post silenciado no momento. Você pode silenciar qualquer discussão
                diretamente no feed ou na central quando quiser parar de receber alertas.
              </p>
            ) : (
              <div className="space-y-2 pt-1">
                {mutedPostsDetails.map((mp) => (
                  <div
                    key={mp.id}
                    className="flex items-center justify-between p-2 rounded-xl bg-muted/40 border border-border/60 text-xs gap-3"
                  >
                    <span className="font-bold text-foreground truncate max-w-md">{mp.title}</span>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => handleUnmutePost(mp.id)}
                      className="h-7 px-2 text-[10px] font-black text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg gap-1 shrink-0"
                      title="Reativar notificações deste post"
                    >
                      <Trash2 className="h-3 w-3" />
                      Reativar Alertas
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="pt-3 border-t border-border/60 mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Check className="h-3.5 w-3.5 text-emerald-600" />
          Salvo automaticamente no seu perfil
        </span>
        <span className="font-semibold text-violet-700 dark:text-violet-300">
          Padrão: tudo ativado
        </span>
      </div>
    </Surface>
  )
}
export default UserNotificationSettingsCard
