import { useState, useEffect, useCallback } from 'react'
import {
  Mail,
  RefreshCw,
  Users,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Send,
  Loader2,
  ListFilter,
  History,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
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
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { ConnectorButton } from '@/components/skip/ConnectorButton'
import { listConnectors, execute, type ConnectorStatus } from '@/lib/skipConnectors'

export interface MailchimpAudience {
  id: string
  name: string
  memberCount: number
}

export interface LastSyncResult {
  date: string
  audienceId: string
  audienceName: string
  totalUsersFound: number
  totalSynced: number
  totalFailed: number
  status: 'success' | 'partial' | 'error'
  message: string
}

const STORAGE_KEY = 'mudarcurso_mailchimp_last_sync'

export function AdminMailchimpSyncCard() {
  const [status, setStatus] = useState<ConnectorStatus>('not_connected')
  const [loadingStatus, setLoadingStatus] = useState(true)
  const [audiences, setAudiences] = useState<MailchimpAudience[]>([])
  const [loadingAudiences, setLoadingAudiences] = useState(false)
  const [selectedAudienceId, setSelectedAudienceId] = useState<string>('')
  const [confirmModalOpen, setConfirmModalOpen] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [syncProgress, setSyncProgress] = useState(0)
  const [lastSync, setLastSync] = useState<LastSyncResult | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  // Verificar status da conexão com Mailchimp
  const checkStatus = useCallback(async () => {
    try {
      setLoadingStatus(true)
      const list = await listConnectors()
      const mc = list.find((c) => c.toolkit === 'mailchimp')
      setStatus(mc?.status ?? 'not_connected')
    } catch (err) {
      console.warn('Erro ao consultar status do Mailchimp:', err)
      setStatus('not_connected')
    } finally {
      setLoadingStatus(false)
    }
  }, [])

  useEffect(() => {
    void checkStatus()
    const handleFocus = () => void checkStatus()
    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
  }, [checkStatus])

  // Listar audiências da conta do Mailchimp
  const fetchAudiences = useCallback(async () => {
    if (status !== 'connected') return
    setLoadingAudiences(true)
    try {
      const toolNames = ['MAILCHIMP_GET_LISTS_INFO', 'MAILCHIMP_LISTS', 'MAILCHIMP_LIST_AUDIENCES']
      let listsData: any = null

      for (const toolName of toolNames) {
        try {
          const res = await execute(toolName, {})
          if (res.successful && res.data) {
            listsData = res.data
            break
          }
        } catch {
          // tentar próximo nome de tool
        }
      }

      const rawLists: any[] = Array.isArray(listsData?.lists)
        ? listsData.lists
        : Array.isArray(listsData?.data?.lists)
          ? listsData.data.lists
          : Array.isArray(listsData?.response?.data?.lists)
            ? listsData.response.data.lists
            : Array.isArray(listsData)
              ? listsData
              : []

      const parsed: MailchimpAudience[] = rawLists
        .map((l) => ({
          id: String(l.id || l.list_id || ''),
          name: String(l.name || l.list_name || 'Audiência Sem Nome'),
          memberCount: Number(l.stats?.member_count ?? l.member_count ?? 0),
        }))
        .filter((a) => Boolean(a.id))

      if (parsed.length > 0) {
        setAudiences(parsed)
        if (!selectedAudienceId) {
          setSelectedAudienceId(parsed[0].id)
        }
        toast.success(`${parsed.length} audiência(s) encontrada(s) no Mailchimp`)
      } else {
        setAudiences([])
        toast.info('Nenhuma lista de contatos encontrada no Mailchimp ou permissões pendentes.')
      }
    } catch (err) {
      console.error('Erro ao buscar audiências do Mailchimp:', err)
      toast.error('Não foi possível listar as audiências do Mailchimp. Verifique a conexão.')
    } finally {
      setLoadingAudiences(false)
    }
  }, [status, selectedAudienceId])

  useEffect(() => {
    if (status === 'connected') {
      void fetchAudiences()
    } else {
      setAudiences([])
      setSelectedAudienceId('')
    }
  }, [status, fetchAudiences])

  // Executar sincronização de usuários cadastrados (Nome + E-mail)
  const handleExecuteSync = async () => {
    if (!selectedAudienceId) {
      toast.error('Selecione uma audiência de destino no Mailchimp.')
      return
    }

    const currentAudience = audiences.find((a) => a.id === selectedAudienceId)
    const audienceName = currentAudience?.name || selectedAudienceId

    setIsSyncing(true)
    setSyncProgress(10)
    setConfirmModalOpen(false)

    try {
      // 1. Obter todos os usuários reais da comunidade PocketBase
      const usersList = await pb.collection('users').getFullList({
        fields: 'id,name,email',
        filter: 'email != ""',
        requestKey: null,
      })

      const validUsers = usersList.filter((u) => u.email && u.email.includes('@'))
      setSyncProgress(30)

      if (validUsers.length === 0) {
        toast.error('Nenhum usuário com e-mail válido foi encontrado no banco.')
        setIsSyncing(false)
        return
      }

      // 2. Preparar lotes de até 50 membros
      const batchSize = 50
      let totalSuccess = 0
      let totalFailed = 0

      for (let i = 0; i < validUsers.length; i += batchSize) {
        const chunk = validUsers.slice(i, i + batchSize)
        const membersPayload = chunk.map((u) => {
          const parts = (u.name || '').trim().split(/\s+/)
          const fname = parts[0] || 'Membro'
          const lname = parts.slice(1).join(' ') || ''
          return {
            email_address: u.email.trim().toLowerCase(),
            status: 'subscribed',
            merge_fields: {
              FNAME: fname,
              LNAME: lname,
            },
          }
        })

        try {
          const batchRes = await execute('MAILCHIMP_BATCH_SUBSCRIBE_OR_UNSUBSCRIBE', {
            list_id: selectedAudienceId,
            members: membersPayload,
            update_existing: true,
          })

          if (batchRes.successful) {
            totalSuccess += chunk.length
          } else {
            totalFailed += chunk.length
          }
        } catch {
          totalFailed += chunk.length
        }

        const calculated = Math.min(
          95,
          Math.round(30 + ((i + chunk.length) / validUsers.length) * 65),
        )
        setSyncProgress(calculated)
      }

      setSyncProgress(100)

      const syncResult: LastSyncResult = {
        date: new Date().toISOString(),
        audienceId: selectedAudienceId,
        audienceName,
        totalUsersFound: validUsers.length,
        totalSynced: totalSuccess,
        totalFailed,
        status: totalFailed === 0 ? 'success' : totalSuccess > 0 ? 'partial' : 'error',
        message:
          totalFailed === 0
            ? `Sincronização concluída com sucesso! ${totalSuccess} contatos atualizados na audiência "${audienceName}".`
            : totalSuccess > 0
              ? `Sincronização parcial: ${totalSuccess} enviados e ${totalFailed} com erro.`
              : 'Falha ao sincronizar usuários com o Mailchimp.',
      }

      setLastSync(syncResult)
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(syncResult))
      } catch {
        // localStorage ignorado caso quota excedida
      }

      if (syncResult.status === 'success') {
        toast.success(syncResult.message)
      } else if (syncResult.status === 'partial') {
        toast.warning(syncResult.message)
      } else {
        toast.error(syncResult.message)
      }

      // Atualizar contagem das audiências
      void fetchAudiences()
    } catch (err) {
      console.error('Erro na sincronização com Mailchimp:', err)
      toast.error('Ocorreu um erro durante a sincronização. Verifique sua conexão.')
    } finally {
      setIsSyncing(false)
      setTimeout(() => setSyncProgress(0), 1500)
    }
  }

  const selectedAudience = audiences.find((a) => a.id === selectedAudienceId)

  return (
    <Card className="rounded-3xl border border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-white via-white to-violet-50/30 dark:from-card dark:to-card/80 shadow-xs">
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-md">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-base font-black text-foreground">
                  Integração Mailchimp Oficial
                </CardTitle>
                {status === 'connected' ? (
                  <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] font-black uppercase">
                    Conectado
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-muted-foreground text-[10px] font-bold">
                    Desconectado
                  </Badge>
                )}
              </div>
              <CardDescription className="text-xs">
                Conecte sua própria conta Mailchimp, sincronize alunos (nome e e-mail) e gerencie
                suas audiências
              </CardDescription>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ConnectorButton toolkit="mailchimp" name="Mailchimp" className="inline-block" />
            {status === 'connected' && (
              <Button
                variant="outline"
                size="sm"
                onClick={fetchAudiences}
                disabled={loadingAudiences || isSyncing}
                className="rounded-xl h-9 text-xs font-bold gap-1.5"
                title="Recarregar audiências"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingAudiences ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Atualizar</span>
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-0">
        {loadingStatus ? (
          <div className="flex items-center justify-center p-6 text-xs text-muted-foreground gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-violet-600" />
            Verificando status do conector Mailchimp...
          </div>
        ) : status !== 'connected' ? (
          <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <p className="font-bold">Conta Mailchimp não conectada</p>
                <p className="text-[11px] opacity-90 mt-0.5">
                  Clique no botão &quot;Conectar Mailchimp&quot; acima para autorizar com segurança
                  a sua conta. Cada usuário do portal conecta sua própria conta individual.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Seleção de audiência e botão de sincronização */}
            <div className="p-4 rounded-2xl bg-violet-50/40 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1 space-y-1">
                  <label className="text-[11px] font-black uppercase tracking-wider text-violet-900 dark:text-violet-300 flex items-center gap-1.5">
                    <ListFilter className="h-3.5 w-3.5 text-violet-600" />
                    Audiência / Lista de Destino no Mailchimp
                  </label>
                  {audiences.length > 0 ? (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                      <Select
                        value={selectedAudienceId}
                        onValueChange={setSelectedAudienceId}
                        disabled={isSyncing}
                      >
                        <SelectTrigger className="w-full sm:w-80 h-10 rounded-xl bg-background text-xs font-bold border-violet-200 dark:border-violet-800">
                          <SelectValue placeholder="Selecione uma audiência" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                          {audiences.map((aud) => (
                            <SelectItem key={aud.id} value={aud.id} className="text-xs">
                              {aud.name} ({aud.memberCount} membros)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <Button
                        onClick={() => setConfirmModalOpen(true)}
                        disabled={!selectedAudienceId || isSyncing}
                        className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-black text-xs gap-2 h-10 px-4 shrink-0 shadow-xs"
                      >
                        {isSyncing ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Sincronizando...
                          </>
                        ) : (
                          <>
                            <Send className="h-3.5 w-3.5" />
                            Sincronizar Usuários da Comunidade
                          </>
                        )}
                      </Button>
                    </div>
                  ) : (
                    <div className="text-xs text-muted-foreground pt-1">
                      {loadingAudiences ? (
                        <span className="flex items-center gap-1.5">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Carregando listas...
                        </span>
                      ) : (
                        'Nenhuma audiência localizada. Crie uma lista no painel do Mailchimp e clique em "Atualizar".'
                      )}
                    </div>
                  )}
                </div>
              </div>

              {selectedAudience && (
                <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1 font-medium">
                    <Users className="h-3.5 w-3.5 text-violet-500" />
                    Membros atuais na lista:{' '}
                    <strong className="text-foreground">{selectedAudience.memberCount}</strong>
                  </span>
                  <span className="flex items-center gap-1 font-medium">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                    Campos sincronizados:{' '}
                    <strong className="text-foreground">E-mail, Nome (FNAME, LNAME)</strong>
                  </span>
                </div>
              )}

              {/* Barra de Progresso durante a sincronização */}
              {isSyncing && (
                <div className="pt-2 space-y-1.5">
                  <div className="flex justify-between text-[11px] font-bold text-violet-700 dark:text-violet-300">
                    <span>Enviando contatos em lotes para o Mailchimp...</span>
                    <span>{syncProgress}%</span>
                  </div>
                  <Progress value={syncProgress} className="h-2 rounded-full" />
                </div>
              )}
            </div>

            {/* Painel do Último Resultado de Sincronização */}
            {lastSync && (
              <div className="p-3.5 rounded-2xl border border-muted/80 bg-muted/20 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <History className="h-4 w-4 text-violet-500 shrink-0 mt-0.5" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground">Última Sincronização</span>
                      <Badge
                        variant="outline"
                        className={
                          lastSync.status === 'success'
                            ? 'text-emerald-600 border-emerald-500/30'
                            : lastSync.status === 'partial'
                              ? 'text-amber-600 border-amber-500/30'
                              : 'text-rose-600 border-rose-500/30'
                        }
                      >
                        {lastSync.status === 'success'
                          ? '100% Sucesso'
                          : lastSync.status === 'partial'
                            ? 'Parcial'
                            : 'Falha'}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(lastSync.date).toLocaleString('pt-BR')}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {lastSync.message} Audiência: <strong>{lastSync.audienceName}</strong> (
                      {lastSync.totalSynced} de {lastSync.totalUsersFound} alunos enviados).
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>

      {/* Modal de Confirmação da Sincronização */}
      <Dialog open={confirmModalOpen} onOpenChange={setConfirmModalOpen}>
        <DialogContent className="max-w-md rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2">
              <Send className="h-5 w-5 text-violet-600" />
              Confirmar Sincronização Mailchimp
            </DialogTitle>
            <DialogDescription className="text-xs">
              Você está prestes a sincronizar os membros da comunidade MudarCurso diretamente para a
              lista do Mailchimp.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="p-3 rounded-xl bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-900/40 space-y-1.5">
              <p>
                <strong>Audiência de Destino:</strong> {selectedAudience?.name}
              </p>
              <p>
                <strong>ID da Lista:</strong> {selectedAudienceId}
              </p>
              <p>
                <strong>Dados enviados:</strong> Nome completo (separado em Primeiro Nome e
                Sobrenome) e endereço de e-mail verificado.
              </p>
              <p className="text-[11px] text-muted-foreground">
                Contatos já existentes serão atualizados sem duplicação no Mailchimp.
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setConfirmModalOpen(false)}
              className="rounded-xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleExecuteSync}
              className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-black text-xs gap-1.5"
            >
              <CheckCircle2 className="h-4 w-4" />
              Confirmar e Sincronizar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
export default AdminMailchimpSyncCard
