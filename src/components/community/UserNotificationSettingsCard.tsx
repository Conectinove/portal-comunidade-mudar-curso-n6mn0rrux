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
} from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { Surface } from '@/components/community/CommunityUI'
import { toast } from 'sonner'
import {
  getUserNotificationPrefs,
  saveUserNotificationPrefs,
  type UserNotificationPrefs,
} from '@/services/userNotificationPrefsService'

export function UserNotificationSettingsCard() {
  const [loading, setLoading] = useState(true)
  const [savingKey, setSavingKey] = useState<string | null>(null)
  const [prefs, setPrefs] = useState<UserNotificationPrefs | null>(null)

  useEffect(() => {
    let isMounted = true
    getUserNotificationPrefs()
      .then((data) => {
        if (isMounted) setPrefs(data)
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
            const isChecked = prefs[item.key] ?? true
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
