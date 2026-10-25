import React, { useState, useEffect } from 'react'
import {
  Video,
  Calendar,
  Clock,
  User,
  ExternalLink,
  Plus,
  Trash2,
  Edit2,
  Users,
  CheckCircle2,
  AlertCircle,
  Radio,
  Search,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import {
  fetchWebinars,
  createWebinar,
  updateWebinar,
  deleteWebinar,
  toggleWebinarRegistration,
  type WebinarItem,
} from '@/services/webinarsService'
import { awardUserXpAction } from '@/services/xpService'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'

export const WebinarsPage: React.FC = () => {
  const { user } = useAuth()
  const { toast } = useToast()

  const [webinars, setWebinars] = useState<WebinarItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState<string>('all')

  // Modal de criação/edição
  const [editModal, setEditModal] = useState<Partial<WebinarItem> | null>(null)
  const [saving, setSaving] = useState(false)

  const isStaff = user?.role === 'admin_master' || user?.role === 'professor'

  const loadData = async () => {
    setLoading(true)
    try {
      const data = await fetchWebinars()
      setWebinars(data)
    } catch (err: any) {
      toast({
        title: 'Erro ao carregar webinars',
        description: err?.message,
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleToggleRegistration = async (webinar: WebinarItem) => {
    if (!user?.id) {
      toast({
        title: 'Login necessário',
        description: 'Faça login para se inscrever no webinar.',
        variant: 'destructive',
      })
      return
    }

    try {
      const res = await toggleWebinarRegistration(webinar.id, user.id)
      setWebinars((prev) =>
        prev.map((w) =>
          w.id === webinar.id
            ? {
                ...w,
                registration_ids: res.registered
                  ? [...(w.registration_ids || []), user.id]
                  : (w.registration_ids || []).filter((id) => id !== user.id),
              }
            : w,
        ),
      )

      if (res.registered) {
        toast({
          title: 'Inscrição Confirmada! 🎟️',
          description: `Você está inscrito em "${webinar.title}". Enviaremos lembretes antes do início.`,
        })
      } else {
        toast({
          title: 'Inscrição cancelada',
          description: 'Sua vaga foi liberada.',
        })
      }
    } catch (err: any) {
      toast({
        title: 'Erro ao atualizar inscrição',
        description: err?.message,
        variant: 'destructive',
      })
    }
  }

  const handleJoinLive = async (webinar: WebinarItem) => {
    if (!webinar.live_url) {
      toast({
        title: 'Link não disponível',
        description: 'O link da transmissão ainda não foi divulgado.',
        variant: 'destructive',
      })
      return
    }

    // Ganhar XP de presença se estiver logado
    if (user?.id) {
      try {
        await awardUserXpAction(user.id, 'event_attendance', {
          referenceId: webinar.id,
          description: `Presença ao vivo no webinar: ${webinar.title}`,
        })
        toast({
          title: '🏆 +30 XP de Presença!',
          description: 'Pontos creditados pela sua participação no webinar ao vivo.',
        })
      } catch {
        /* intentionally ignored */
      }
    }

    window.open(webinar.live_url, '_blank', 'noopener,noreferrer')
  }

  const handleSaveWebinar = async () => {
    if (!editModal || !editModal.title || !editModal.event_date) {
      toast({
        title: 'Preencha os campos obrigatórios',
        description: 'Título e data/hora são necessários.',
        variant: 'destructive',
      })
      return
    }

    setSaving(true)
    try {
      if (editModal.id) {
        await updateWebinar(editModal.id, editModal)
        toast({ title: 'Webinar atualizado com sucesso!' })
      } else {
        await createWebinar({
          ...editModal,
          created_by: user?.id,
          status: editModal.status || 'scheduled',
          platform: editModal.platform || 'youtube',
        })
        toast({ title: 'Novo webinar criado com sucesso!' })
      }
      setEditModal(null)
      loadData()
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar webinar',
        description: err?.message,
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteWebinar = async (id: string) => {
    if (!confirm('Deseja realmente excluir este webinar?')) return
    try {
      await deleteWebinar(id)
      toast({ title: 'Webinar removido com sucesso!' })
      loadData()
    } catch (err: any) {
      toast({
        title: 'Erro ao excluir webinar',
        description: err?.message,
        variant: 'destructive',
      })
    }
  }

  const filteredWebinars = webinars.filter((w) => {
    const matchesSearch =
      w.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (w.speaker || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (w.description || '').toLowerCase().includes(searchTerm.toLowerCase())

    if (!matchesSearch) return false
    if (filterStatus === 'all') return true
    return w.status === filterStatus
  })

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-8 animate-in fade-in-50 duration-300">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-purple-950 via-indigo-900 to-slate-900 text-white p-6 md:p-8 shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-xs text-xs font-semibold text-purple-200">
              <Radio className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
              Transmissões & Masterclasses Ao Vivo
            </div>
            <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight">
              Webinars da Comunidade
            </h1>
            <p className="text-sm md:text-base text-purple-200/80 max-w-xl">
              Assista a palestras exclusivas, tire dúvidas em tempo real com instrutores e garanta
              pontos de XP na sua formação profissional.
            </p>
          </div>

          {isStaff && (
            <Button
              onClick={() =>
                setEditModal({
                  title: '',
                  description: '',
                  event_date: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
                  duration_minutes: 60,
                  speaker: user?.name || 'Prof. Ronaldo Conectinove',
                  platform: 'youtube',
                  status: 'scheduled',
                  live_url: '',
                  max_participants: 200,
                  cover_url: '',
                })
              }
              className="bg-purple-600 hover:bg-purple-500 text-white font-semibold shadow-lg text-xs gap-1.5 h-10 px-4"
            >
              <Plus className="w-4 h-4" /> Novo Webinar
            </Button>
          )}
        </div>
      </div>

      {/* Barra de Filtros e Busca */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por tema, palestrante..."
            className="pl-9 text-xs"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'all', label: 'Todos' },
            { id: 'live', label: '🔴 Ao Vivo' },
            { id: 'scheduled', label: 'Inscrições Abertas' },
            { id: 'finished', label: 'Encerrados' },
          ].map((f) => (
            <Button
              key={f.id}
              size="sm"
              variant={filterStatus === f.id ? 'default' : 'outline'}
              onClick={() => setFilterStatus(f.id)}
              className="text-xs shrink-0 h-8"
            >
              {f.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Lista de Cards de Webinars */}
      {loading ? (
        <div className="text-center py-16 text-muted-foreground text-xs">
          Carregando webinars da comunidade...
        </div>
      ) : filteredWebinars.length === 0 ? (
        <div className="text-center py-16 rounded-2xl border border-dashed p-8 bg-muted/10 space-y-3">
          <Video className="w-10 h-10 text-muted-foreground/40 mx-auto" />
          <h3 className="text-sm font-bold text-foreground">Nenhum webinar encontrado</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {searchTerm
              ? 'Tente ajustar sua busca ou filtro de status.'
              : 'Fique atento ao calendário! Novos encontros e aulas magnas serão adicionados em breve.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredWebinars.map((w) => {
            const isRegistered = user?.id && (w.registration_ids || []).includes(user.id)
            const regCount = (w.registration_ids || []).length
            const isLive = w.status === 'live'
            const isFinished = w.status === 'finished'

            return (
              <Card
                key={w.id}
                className="overflow-hidden flex flex-col justify-between border hover:shadow-md transition-shadow group"
              >
                <div>
                  {/* Capa ou Banner Gradiente */}
                  <div className="h-40 relative bg-gradient-to-br from-purple-800 to-indigo-900 overflow-hidden">
                    {w.cover_url ? (
                      <img
                        src={w.cover_url}
                        alt={w.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center text-white/20">
                        <Video className="w-16 h-16" />
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      {isLive ? (
                        <Badge className="bg-rose-600 hover:bg-rose-600 text-white font-bold text-[10px] animate-pulse">
                          🔴 AO VIVO AGORA
                        </Badge>
                      ) : isFinished ? (
                        <Badge variant="secondary" className="text-[10px]">
                          Encerrado
                        </Badge>
                      ) : (
                        <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white text-[10px]">
                          Inscrições Abertas
                        </Badge>
                      )}
                      <Badge
                        variant="outline"
                        className="bg-black/50 text-white border-0 text-[10px] capitalize"
                      >
                        {w.platform}
                      </Badge>
                    </div>

                    {isStaff && (
                      <div className="absolute top-3 right-3 flex items-center gap-1">
                        <Button
                          size="icon"
                          variant="secondary"
                          className="h-7 w-7 bg-background/80 backdrop-blur-xs hover:bg-background"
                          onClick={() => setEditModal(w)}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="secondary"
                          className="h-7 w-7 bg-background/80 backdrop-blur-xs text-destructive hover:bg-destructive hover:text-white"
                          onClick={() => handleDeleteWebinar(w.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>

                  <CardContent className="p-5 space-y-3">
                    <h3 className="font-bold text-base line-clamp-2 leading-snug group-hover:text-purple-600 transition-colors">
                      {w.title}
                    </h3>

                    {w.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {w.description}
                      </p>
                    )}

                    <div className="space-y-1.5 text-xs text-muted-foreground pt-1 border-t">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                        <span>
                          {new Date(w.event_date).toLocaleString('pt-BR', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })}
                        </span>
                        {w.duration_minutes && (
                          <span className="text-[11px] text-muted-foreground/80">
                            ({w.duration_minutes} min)
                          </span>
                        )}
                      </div>

                      {w.speaker && (
                        <div className="flex items-center gap-2">
                          <User className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                          <span className="font-medium text-foreground">{w.speaker}</span>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                        <span>
                          <strong className="text-foreground">{regCount}</strong>{' '}
                          {regCount === 1 ? 'inscrito' : 'inscritos'}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </div>

                <CardFooter className="p-5 pt-0 flex items-center gap-2">
                  {isLive ? (
                    <Button
                      onClick={() => handleJoinLive(w)}
                      className="w-full bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs gap-1.5 animate-bounce shadow-md"
                    >
                      <Radio className="w-3.5 h-3.5" /> Entrar na Sala Ao Vivo
                    </Button>
                  ) : isFinished ? (
                    <Button
                      variant="outline"
                      disabled
                      className="w-full text-xs text-muted-foreground cursor-not-allowed"
                    >
                      Evento Concluído
                    </Button>
                  ) : (
                    <Button
                      onClick={() => handleToggleRegistration(w)}
                      variant={isRegistered ? 'outline' : 'default'}
                      className={`w-full text-xs font-semibold ${
                        isRegistered
                          ? 'border-emerald-600 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20'
                          : 'bg-purple-600 hover:bg-purple-500 text-white'
                      }`}
                    >
                      {isRegistered ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Inscrito (Cancelar)
                        </>
                      ) : (
                        'Garantir Minha Vaga (1-Clique)'
                      )}
                    </Button>
                  )}
                </CardFooter>
              </Card>
            )
          })}
        </div>
      )}

      {/* Modal Criar/Editar Webinar */}
      {editModal && (
        <Dialog open={true} onOpenChange={() => setEditModal(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-base font-bold">
                {editModal.id ? 'Editar Webinar' : 'Agendar Novo Webinar'}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-3 py-2 text-xs">
              <div className="space-y-1">
                <Label className="text-xs">Título da Transmissão / Masterclass *</Label>
                <Input
                  value={editModal.title || ''}
                  onChange={(e) => setEditModal({ ...editModal, title: e.target.value })}
                  placeholder="Ex: Como Criar Renda Rápida com Planilhas Automatizadas"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Descrição / Ementa do Encontro</Label>
                <Textarea
                  value={editModal.description || ''}
                  onChange={(e) => setEditModal({ ...editModal, description: e.target.value })}
                  rows={2}
                  placeholder="Resumo do conteúdo prático que será ensinado aos alunos..."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Data e Horário *</Label>
                  <Input
                    type="datetime-local"
                    value={
                      editModal.event_date
                        ? new Date(editModal.event_date).toISOString().slice(0, 16)
                        : ''
                    }
                    onChange={(e) =>
                      setEditModal({
                        ...editModal,
                        event_date: new Date(e.target.value).toISOString(),
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Duração Estimada (minutos)</Label>
                  <Input
                    type="number"
                    value={editModal.duration_minutes || 60}
                    onChange={(e) =>
                      setEditModal({
                        ...editModal,
                        duration_minutes: Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Palestrante / Instrutor</Label>
                  <Input
                    value={editModal.speaker || ''}
                    onChange={(e) => setEditModal({ ...editModal, speaker: e.target.value })}
                    placeholder="Prof. Ronaldo Conectinove"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Plataforma</Label>
                  <select
                    value={editModal.platform || 'youtube'}
                    onChange={(e) =>
                      setEditModal({ ...editModal, platform: e.target.value as any })
                    }
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                  >
                    <option value="youtube">YouTube Live</option>
                    <option value="zoom">Zoom Meeting</option>
                    <option value="google_meet">Google Meet</option>
                    <option value="outro">Outro / Streaming</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Link da Live / Sala Virtual (URL)</Label>
                <Input
                  value={editModal.live_url || ''}
                  onChange={(e) => setEditModal({ ...editModal, live_url: e.target.value })}
                  placeholder="https://youtube.com/live/... ou https://meet.google.com/..."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Status do Encontro</Label>
                  <select
                    value={editModal.status || 'scheduled'}
                    onChange={(e) => setEditModal({ ...editModal, status: e.target.value as any })}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                  >
                    <option value="scheduled">Inscrições Abertas (scheduled)</option>
                    <option value="live">🔴 AO VIVO (live)</option>
                    <option value="finished">Encerrado (finished)</option>
                    <option value="cancelled">Cancelado (cancelled)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">URL da Imagem de Capa (opcional)</Label>
                  <Input
                    value={editModal.cover_url || ''}
                    onChange={(e) => setEditModal({ ...editModal, cover_url: e.target.value })}
                    placeholder="https://img.usecurling.com/p/800/400?q=webinar"
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" size="sm" onClick={() => setEditModal(null)}>
                Cancelar
              </Button>
              <Button size="sm" onClick={handleSaveWebinar} disabled={saving}>
                {saving ? 'Gravando...' : 'Salvar Webinar'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
export default WebinarsPage
