import { useEffect, useMemo, useState } from 'react'
import {
  Bell,
  CheckCircle2,
  GraduationCap,
  LoaderCircle,
  MessageSquare,
  SlidersHorizontal,
  Trophy,
  Briefcase,
  CreditCard,
  UserCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader, Surface } from '@/components/community/CommunityUI'
import NotificationCenter from '@/components/community/NotificationCenter'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { useAuth } from '@/contexts/AuthContext'
import {
  NOTIFICATION_CATEGORIES,
  buildDefaultPreferences,
  getUserNotificationPreferences,
  saveUserNotificationPreferences,
  type NotificationCategoryDef,
} from '@/services/notificationPreferences'

// Preferências de notificação por usuário (coleção notification_preferences)
export default function Notificacoes() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<'central' | 'preferencias'>('central')

  // Preferências
  const [preferences, setPreferences] = useState<Record<string, boolean>>(() =>
    buildDefaultPreferences(),
  )
  const [loadingPrefs, setLoadingPrefs] = useState(true)
  const [savingPrefs, setSavingPrefs] = useState(false)

  // Carregar preferências persistidas no PocketBase
  useEffect(() => {
    getUserNotificationPreferences()
      .then((loaded) => {
        setPreferences(loaded)
      })
      .catch((err) => {
        console.error('Erro ao carregar preferências:', err)
        toast.error('Não foi possível carregar suas preferências de notificações.')
      })
      .finally(() => setLoadingPrefs(false))
  }, [])

  // Atualização otimista com persistência imediata
  const updatePreference = (itemId: string, value: boolean) => {
    const next = { ...preferences, [itemId]: value }
    setPreferences(next)
    void persistChanges(next)
  }

  // Ativar / Desativar todas de uma categoria
  const toggleAllCategory = (category: NotificationCategoryDef) => {
    const activeCount = category.items.filter((item) => preferences[item.id]).length
    const shouldActivateAll = activeCount === 0

    const next = { ...preferences }
    for (const item of category.items) {
      next[item.id] = shouldActivateAll
    }
    setPreferences(next)
    void persistChanges(next)

    if (shouldActivateAll) {
      toast.success(`Todas as notificações de "${category.title}" foram ativadas!`)
    } else {
      toast.info(`Todas as notificações de "${category.title}" foram desativadas.`)
    }
  }

  const persistChanges = async (nextState = preferences) => {
    setSavingPrefs(true)
    try {
      await saveUserNotificationPreferences(nextState)
    } catch (err) {
      console.error('Erro ao salvar notification_preferences:', err)
      toast.error('Erro ao salvar preferências no servidor.')
    } finally {
      setSavingPrefs(false)
    }
  }

  // Ícones por categoria de preferências
  const getCategoryIcon = (id: string) => {
    switch (id) {
      case 'aprendizado':
        return <GraduationCap className="h-5 w-5 text-violet-600 dark:text-violet-400" />
      case 'comunidade_forum':
        return <MessageSquare className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
      case 'conquistas_gamificacao':
        return <Trophy className="h-5 w-5 text-amber-500" />
      case 'carreira_mentoria':
        return <Briefcase className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
      case 'conta_assinatura':
        return <CreditCard className="h-5 w-5 text-pink-600 dark:text-pink-400" />
      case 'para_instrutores':
        return <UserCheck className="h-5 w-5 text-blue-600 dark:text-blue-400" />
      default:
        return <Bell className="h-5 w-5 text-violet-500" />
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-20">
      <PageHeader
        eyebrow="COMUNIDADE MUDARCURSO"
        title="📬 Central de Notificações"
        description="Acompanhe novidades em tempo real e personalize exatamente o que deseja receber"
      />

      {/* Tabs principais: Central de Notificações vs Preferências de Envio */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as 'central' | 'preferencias')}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
          <TabsList className="bg-muted/60 p-1 rounded-2xl h-11">
            <TabsTrigger
              value="central"
              className="rounded-xl px-4 py-2 font-black text-xs data-[state=active]:bg-card data-[state=active]:shadow-xs flex items-center gap-2"
            >
              <Bell className="h-3.5 w-3.5" />
              <span>Notificações Recebidas</span>
            </TabsTrigger>
            <TabsTrigger
              value="preferencias"
              className="rounded-xl px-4 py-2 font-black text-xs data-[state=active]:bg-card data-[state=active]:shadow-xs flex items-center gap-2"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Preferências de Notificação</span>
            </TabsTrigger>
          </TabsList>
        </div>

        {/* CONTEÚDO 1: CENTRAL DE NOTIFICAÇÕES (tempo real + ações) */}
        <TabsContent value="central" className="mt-5">
          <NotificationCenter />
        </TabsContent>

        {/* CONTEÚDO 2: PREFERÊNCIAS DE NOTIFICAÇÃO (PERSISTIDAS POR USUÁRIO) */}
        <TabsContent value="preferencias" className="mt-5 space-y-6">
          {/* Banner explicativo com status de sincronização */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl border border-violet-100 bg-gradient-to-r from-violet-50/70 via-purple-50/40 to-pink-50/60 dark:border-violet-900/40 dark:bg-card/60">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-violet-600 text-white grid place-items-center shadow-xs shrink-0">
                <Bell className="h-4 w-4" />
              </div>
              <div>
                <strong className="block text-xs font-black text-foreground">
                  Preferências Sincronizadas na Nuvem
                </strong>
                <span className="text-[11px] text-muted-foreground">
                  Suas preferências ficam salvas na coleção oficial notification_preferences e
                  persistem ao recarregar a página.
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {savingPrefs ? (
                <span className="flex items-center gap-1.5 text-xs font-bold text-violet-600 dark:text-violet-400">
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                  Sincronizando…
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100/70 dark:bg-emerald-950/60 px-2.5 py-1 rounded-full">
                  <CheckCircle2 className="h-3 w-3" /> Atualizado
                </span>
              )}
            </div>
          </div>

          {loadingPrefs ? (
            <div className="grid min-h-60 place-items-center">
              <LoaderCircle className="h-7 w-7 animate-spin text-violet-500" />
            </div>
          ) : (
            <div className="space-y-6">
              {NOTIFICATION_CATEGORIES.map((category) => {
                const total = category.items.length
                const activeCount = category.items.filter((item) => preferences[item.id]).length
                const noneActive = activeCount === 0

                return (
                  <Surface
                    key={category.id}
                    className="overflow-hidden rounded-[24px] border border-violet-100/90 bg-white/90 p-5 sm:p-6 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-4"
                  >
                    {/* Cabeçalho da Categoria com contador N/M e botão Ativar/Desativar */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-violet-100 dark:border-violet-900/40">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-violet-100 dark:bg-violet-950/60 grid place-items-center shrink-0">
                          {getCategoryIcon(category.id)}
                        </div>
                        <div>
                          <h2 className="text-base font-black text-foreground">{category.title}</h2>
                          <span className="text-xs font-black text-violet-600 dark:text-violet-400">
                            {activeCount}/{total} ativas
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-auto">
                        <Switch
                          id={`cat-${category.id}`}
                          checked={!noneActive}
                          onCheckedChange={() => toggleAllCategory(category)}
                          aria-label={`Alternar todas de ${category.title}`}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => toggleAllCategory(category)}
                          className={cn(
                            'rounded-xl text-xs font-bold transition h-8 px-3.5',
                            noneActive
                              ? 'border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300'
                              : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground',
                          )}
                        >
                          {noneActive ? 'Ativar todas' : 'Desativar todas'}
                        </Button>
                      </div>
                    </div>

                    {/* Lista de Itens da Categoria */}
                    <div className="divide-y divide-violet-100/70 dark:divide-violet-900/30">
                      {category.items.map((item) => {
                        const isChecked = Boolean(preferences[item.id])
                        return (
                          <div
                            key={item.id}
                            className="py-3.5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl px-2 transition hover:bg-violet-50/40 dark:hover:bg-violet-950/20"
                          >
                            <div className="space-y-1 pr-2">
                              <strong className="text-xs sm:text-sm font-black text-foreground">
                                {item.name}
                              </strong>
                              <p className="text-xs text-muted-foreground leading-relaxed">
                                {item.description}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                              <span className="text-[11px] font-bold text-muted-foreground hidden sm:inline">
                                {isChecked ? 'Ativa' : 'Inativa'}
                              </span>
                              <Switch
                                id={item.id}
                                checked={isChecked}
                                onCheckedChange={(val) => updatePreference(item.id, val)}
                                aria-label={`Notificação de ${item.name}`}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </Surface>
                )
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
