import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  AtSign,
  CalendarDays,
  CalendarPlus,
  Check,
  Clock,
  Edit2,
  Globe,
  Link2,
  LoaderCircle,
  Lock,
  MapPin,
  Megaphone,
  MessageSquare,
  Plus,
  Search,
  Send,
  Sparkles,
  Trophy,
  UserCheck,
  UserPlus,
  UsersRound,
  X,
  Pin,
  PinOff,
  MoreVertical,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { MemberAvatar, PageHeader, Surface } from '@/components/community/CommunityUI'
import { SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import { getCommunityPermissions } from '@/services/communityPermissionsService'
import pb from '@/lib/pocketbase/client'
import { extractFieldErrors } from '@/lib/pocketbase/errors'
import { showPushNotification } from '@/lib/pushNotifications'
import { cn } from '@/lib/utils'
import {
  updateGroup,
  deleteGroup,
  deleteGroupMessage,
  listGroupInvites,
  listGroupMessages,
  listGroups,
  listUsers,
  respondGroupInvite,
  sendGroupInvite,
  sendGroupMessage,
  toggleGroupMembership,
  togglePinGroupMessage,
  updateGroupAnnouncement,
} from '@/services/community'
import type {
  GroupInviteRecord,
  GroupMessageRecord,
  GroupRecord,
  UserRecord,
} from '@/types/community'

// Frente 1 — Registro da coleção study_group_meetings (mig 1775000310)
type StudyGroupMeetingRecord = {
  id: string
  group: string
  title: string
  scheduled_at: string
  description?: string
  location?: string
  created_by?: string
  created?: string
  updated?: string
}

export default function Grupos() {
  const { user } = useAuth()
  const perms = getUserPermissions(user)
  const canCreateGroup = perms.isAdminMaster || perms.isProfessor

  const [hasSectionAccess, setHasSectionAccess] = useState(true)
  const [groups, setGroups] = useState<GroupRecord[]>([])
  const [users, setUsers] = useState<UserRecord[]>([])
  const [invites, setInvites] = useState<GroupInviteRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [inviteModalGroup, setInviteModalGroup] = useState<GroupRecord | null>(null)
  const [inviteeSearch, setInviteeSearch] = useState('')
  const [selectedInviteeId, setSelectedInviteeId] = useState<string | null>(null)
  const [sendingInvite, setSendingInvite] = useState(false)
  const [respondingInviteId, setRespondingInviteId] = useState<string | null>(null)

  // Poderes do Admin Master: Edição e Exclusão com confirmação digitada
  const [editingGroup, setEditingGroup] = useState<GroupRecord | null>(null)
  const [editGroupName, setEditGroupName] = useState('')
  const [editGroupDescription, setEditGroupDescription] = useState('')
  const [editGroupIsPrivate, setEditGroupIsPrivate] = useState(false)
  const [editGroupTopic, setEditGroupTopic] = useState('')
  const [editGroupMaxMembers, setEditGroupMaxMembers] = useState('')
  const [editingStudyGroup, setEditingStudyGroup] = useState(false)
  const [savingGroupEdit, setSavingGroupEdit] = useState(false)

  const [deletingGroup, setDeletingGroup] = useState<GroupRecord | null>(null)
  const [deleteConfirmationInput, setDeleteConfirmationInput] = useState('')
  const [deletingGroupInProgress, setDeletingGroupInProgress] = useState(false)

  // Anúncio permanente: modal de edição
  const [editingAnnouncementGroup, setEditingAnnouncementGroup] = useState<GroupRecord | null>(null)
  const [announcementText, setAnnouncementText] = useState('')
  const [savingAnnouncement, setSavingAnnouncement] = useState(false)

  // Chat interno do grupo selecionado
  const [activeChatGroup, setActiveChatGroup] = useState<GroupRecord | null>(null)
  const [chatMessages, setChatMessages] = useState<GroupMessageRecord[]>([])
  const [chatLoading, setChatLoading] = useState(false)
  const [chatInput, setChatInput] = useState('')
  const [sendingMessage, setSendingMessage] = useState(false)
  const [togglingPinId, setTogglingPinId] = useState<string | null>(null)
  const [mentionQuery, setMentionQuery] = useState<string | null>(null)
  const [mentionSuggestions, setMentionSuggestions] = useState<UserRecord[]>([])
  const chatScrollRef = useRef<HTMLDivElement>(null)
  const [showRanking, setShowRanking] = useState(false)

  // Frente 3 — Alternador Total/Semana no ranking do grupo
  const [rankingMode, setRankingMode] = useState<'total' | 'semana'>('total')
  const [weeklyXp, setWeeklyXp] = useState<Record<string, number>>({})
  const [weeklyXpLoading, setWeeklyXpLoading] = useState(false)

  // Frente 1 — Encontros do grupo (coleção study_group_meetings, mig 1775000310)
  const [meetings, setMeetings] = useState<StudyGroupMeetingRecord[]>([])
  const [meetingModalOpen, setMeetingModalOpen] = useState(false)
  const [meetingTitle, setMeetingTitle] = useState('')
  const [meetingScheduledAt, setMeetingScheduledAt] = useState('')
  const [meetingLocation, setMeetingLocation] = useState('')
  const [meetingDescription, setMeetingDescription] = useState('')
  const [savingMeeting, setSavingMeeting] = useState(false)

  // Frente 2 — Link de convite copiável (?convite=<id>)
  const [inviteLinkCopied, setInviteLinkCopied] = useState(false)

  // Frente 2 (esta rodada) — Notificar ranking do grupo no Telegram
  const [notifySending, setNotifySending] = useState(false)
  const [notifySent, setNotifySent] = useState(false)

  // Frente 4 — busca em tempo real por nome/disciplina/tema
  const [search, setSearch] = useState('')

  // Campos do formulário de criação
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [topic, setTopic] = useState('')
  const [maxMembers, setMaxMembers] = useState('')
  const [isPrivate, setIsPrivate] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)

  const loadData = async () => {
    try {
      // Verificar permissão da seção Grupos de Estudo
      const permConfig = await getCommunityPermissions()
      const userRole = perms.isAdminMaster
        ? 'admin_master'
        : perms.isProfessor
          ? 'professor'
          : 'estudante'
      const allowed = permConfig.sections.grupos[userRole] ?? true
      setHasSectionAccess(allowed)

      if (!allowed) {
        setLoading(false)
        return
      }

      const [groupRows, userRows, inviteRows] = await Promise.all([
        listGroups(),
        listUsers('-xp_total'),
        listGroupInvites(),
      ])

      // Fallback/mesclagem: sincronizar também com a coleção study_groups caso existam registros lá
      try {
        const sgList = await pb.collection('study_groups').getFullList({
          sort: '-created',
          expand: 'created_by',
          requestKey: null,
        })
        const mappedSg: GroupRecord[] = sgList.map((sg: any) => ({
          id: sg.id,
          collectionId: sg.collectionId || 'study_groups',
          collectionName: sg.collectionName || 'study_groups',
          name: sg.name,
          description: sg.description || '',
          owner: sg.created_by,
          members: Array.isArray(sg.member_ids) ? sg.member_ids : [],
          is_private: !sg.is_public,
          pinned_announcement: sg.topic ? `Tópico: ${sg.topic}` : '',
          topic: sg.topic || '',
          max_members: sg.max_members || 0,
          created: sg.created,
          updated: sg.updated,
        }))

        // Adicionar apenas os que não constam em groups
        const existingIds = new Set(groupRows.map((g) => g.id))
        for (const sg of mappedSg) {
          if (!existingIds.has(sg.id)) {
            groupRows.push(sg)
          }
        }
      } catch {
        /* silêncio */
      }

      setGroups(groupRows)
      setUsers(userRows)
      setInvites(inviteRows)

      // Deep-links: ?grupo=<id> abre o chat; ?convite=<id> abre o grupo e oferece entrada
      const params = new URLSearchParams(window.location.search)
      const inviteParam = params.get('convite')
      const targetGroupId = params.get('grupo') || inviteParam
      if (targetGroupId) {
        const found = groupRows.find((g) => g.id === targetGroupId)
        if (found) {
          setActiveChatGroup(found)

          if (inviteParam) {
            const isMember = found.members?.includes(user?.id || '') || user?.role === 'admin'
            if (!isMember && !found.is_private) {
              // Grupo público via convite: acionar o fluxo de entrada já existente
              void toggle(found)
            }
            // Grupos privados seguem no fluxo existente de "Apenas Convite" no chat.
            // Limpar o parâmetro para o toggle não ser reprocessado ao recarregar.
            const url = new URL(window.location.href)
            url.searchParams.delete('convite')
            window.history.replaceState({}, '', url.toString())
          }
        }
      }
    } catch {
      toast.error('Não foi possível carregar os dados dos grupos.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  // Frente 1 — Carregar encontros do grupo aberto (coleção study_group_meetings)
  useEffect(() => {
    if (!activeChatGroup) {
      setMeetings([])
      return
    }
    let cancelled = false
    pb.collection('study_group_meetings')
      .getFullList({
        filter: `group = "${activeChatGroup.id}"`,
        sort: 'scheduled_at',
        requestKey: null,
      })
      .then((rows) => {
        if (!cancelled) setMeetings(rows as unknown as StudyGroupMeetingRecord[])
      })
      .catch(() => {
        if (!cancelled) setMeetings([])
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChatGroup?.id])

  // Frente 2 (esta rodada) — Envia o Top 5 do ranking (período atual) para o Telegram
  const handleNotifyRankingTelegram = async () => {
    if (!activeChatGroup) return
    const memberIds = activeChatGroup.members || []
    const ranked = memberIds
      .map((id) => users.find((u) => u.id === id))
      .filter((u): u is UserRecord => Boolean(u))
      .sort((a, b) => {
        if (rankingMode === 'semana') {
          return (weeklyXp[b.id] || 0) - (weeklyXp[a.id] || 0)
        }
        return (b.xp_total || 0) - (a.xp_total || 0)
      })
    const top = ranked.slice(0, 5).map((m, idx) => ({
      name: m.name || 'Membro',
      xp: rankingMode === 'semana' ? weeklyXp[m.id] || 0 : m.xp_total || 0,
      position: idx + 1,
    }))
    setNotifySending(true)
    try {
      await pb.send('/backend/v1/group-ranking-notify', {
        method: 'POST',
        body: {
          group_id: activeChatGroup.id,
          period: rankingMode === 'semana' ? 'week' : 'total',
          top,
        },
      })
      setNotifySent(true)
      toast.success('Ranking enviado para o Telegram! 🏆')
      setTimeout(() => setNotifySent(false), 3000)
    } catch (err: any) {
      const msg =
        err?.response?.message ||
        err?.message ||
        'Não foi possível enviar. Configure o token do Telegram em /gestao.'
      toast.error(msg)
    } finally {
      setNotifySending(false)
    }
  }

  // Frente 3 — XP semanal: soma dos registros de xp_history dos últimos 7 dias dos membros
  useEffect(() => {
    if (!activeChatGroup || rankingMode !== 'semana') return
    const memberIds = activeChatGroup.members || []
    if (memberIds.length === 0) {
      setWeeklyXp({})
      return
    }
    let cancelled = false
    setWeeklyXpLoading(true)
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().replace('T', ' ')
    pb.collection('xp_history')
      .getFullList({
        filter: `created >= "${since}"`,
        sort: '-created',
        requestKey: null,
      })
      .then((rows: any[]) => {
        if (cancelled) return
        const memberSet = new Set(memberIds)
        const sums: Record<string, number> = {}
        for (const row of rows) {
          const uid = row.user || row.expand?.user?.id
          if (!uid || !memberSet.has(uid)) continue
          const gained = Number(row.amount ?? row.xp ?? row.xp_gained ?? 0)
          sums[uid] = (sums[uid] || 0) + gained
        }
        setWeeklyXp(sums)
      })
      .catch(() => {
        if (!cancelled) setWeeklyXp({})
      })
      .finally(() => {
        if (!cancelled) setWeeklyXpLoading(false)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChatGroup?.id, rankingMode])

  // Subscrição em tempo real da coleção 'groups' para atualizar anúncios e membros instantaneamente
  useEffect(() => {
    const unsubPromise = pb
      .collection('groups')
      .subscribe('*', (e) => {
        const updatedRecord = e.record as GroupRecord
        if (e.action === 'update' || e.action === 'create') {
          setGroups((prev) => {
            const exists = prev.some((g) => g.id === updatedRecord.id)
            if (exists) {
              return prev.map((g) => (g.id === updatedRecord.id ? { ...g, ...updatedRecord } : g))
            }
            return [updatedRecord, ...prev]
          })
          setActiveChatGroup((prev) =>
            prev && prev.id === updatedRecord.id ? { ...prev, ...updatedRecord } : prev,
          )
        } else if (e.action === 'delete') {
          setGroups((prev) => prev.filter((g) => g.id !== updatedRecord.id))
          setActiveChatGroup((prev) => (prev && prev.id === updatedRecord.id ? null : prev))
        }
      })
      .catch((err) => {
        console.warn('Realtime de grupos indisponível:', err)
      })

    return () => {
      void unsubPromise.then(() => {
        pb.collection('groups')
          .unsubscribe('*')
          .catch(() => {})
      })
    }
  }, [])

  // Frente 2 — Copiar link de convite do grupo (?convite=<id>)
  const handleCopyInviteLink = async () => {
    if (!activeChatGroup) return
    const link = `${window.location.origin}/comunidade/grupos?convite=${activeChatGroup.id}`
    const feedback = () => {
      setInviteLinkCopied(true)
      toast.success('Link copiado!')
      window.setTimeout(() => setInviteLinkCopied(false), 2500)
    }
    try {
      await navigator.clipboard.writeText(link)
      feedback()
    } catch {
      // Fallback para navegadores sem clipboard API
      const helper = document.createElement('textarea')
      helper.value = link
      document.body.appendChild(helper)
      helper.select()
      document.execCommand('copy')
      document.body.removeChild(helper)
      feedback()
    }
  }

  // Frente 1 — Salvar novo encontro em study_group_meetings
  const handleSaveMeeting = async () => {
    if (!activeChatGroup) return
    if (!meetingTitle.trim() || !meetingScheduledAt) {
      toast.error('Informe o título e a data/hora do encontro.')
      return
    }
    setSavingMeeting(true)
    try {
      const created = await pb.collection('study_group_meetings').create({
        group: activeChatGroup.id,
        title: meetingTitle.trim(),
        scheduled_at: new Date(meetingScheduledAt).toISOString(),
        location: meetingLocation.trim(),
        description: meetingDescription.trim(),
        created_by: user?.id,
      })
      setMeetings((prev) =>
        [...prev, created as unknown as StudyGroupMeetingRecord].sort(
          (a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime(),
        ),
      )
      toast.success('Encontro agendado! 📅')
      setMeetingModalOpen(false)
      setMeetingTitle('')
      setMeetingScheduledAt('')
      setMeetingLocation('')
      setMeetingDescription('')
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Não foi possível agendar o encontro.'
      toast.error(errorMsg)
    } finally {
      setSavingMeeting(false)
    }
  }

  // Funções de manipulação do anúncio permanente do grupo
  const handleOpenAnnouncementEditor = (group: GroupRecord) => {
    setEditingAnnouncementGroup(group)
    setAnnouncementText(group.pinned_announcement || '')
  }

  const handleSaveAnnouncement = async () => {
    if (!editingAnnouncementGroup) return
    setSavingAnnouncement(true)
    const textToSave = announcementText.trim()
    try {
      const res = await updateGroupAnnouncement(editingAnnouncementGroup.id, textToSave)
      setGroups((prev) =>
        prev.map((g) =>
          g.id === editingAnnouncementGroup.id
            ? {
                ...g,
                pinned_announcement: res.pinned_announcement,
                pinned_announcement_author: res.pinned_announcement_author || undefined,
                pinned_announcement_at: res.pinned_announcement_at || undefined,
              }
            : g,
        ),
      )
      if (activeChatGroup?.id === editingAnnouncementGroup.id) {
        setActiveChatGroup((prev) =>
          prev
            ? {
                ...prev,
                pinned_announcement: res.pinned_announcement,
                pinned_announcement_author: res.pinned_announcement_author || undefined,
                pinned_announcement_at: res.pinned_announcement_at || undefined,
              }
            : null,
        )
      }
      toast.success(
        textToSave
          ? 'Anúncio permanente do grupo atualizado! 📢'
          : 'Anúncio permanente removido do grupo.',
      )
      setEditingAnnouncementGroup(null)
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : 'Não foi possível salvar o anúncio do grupo.'
      toast.error(errorMsg)
    } finally {
      setSavingAnnouncement(false)
    }
  }

  const handleRemoveAnnouncement = async (group: GroupRecord) => {
    try {
      await updateGroupAnnouncement(group.id, '')
      setGroups((prev) =>
        prev.map((g) =>
          g.id === group.id
            ? {
                ...g,
                pinned_announcement: '',
                pinned_announcement_author: undefined,
                pinned_announcement_at: undefined,
              }
            : g,
        ),
      )
      if (activeChatGroup?.id === group.id) {
        setActiveChatGroup((prev) =>
          prev
            ? {
                ...prev,
                pinned_announcement: '',
                pinned_announcement_author: undefined,
                pinned_announcement_at: undefined,
              }
            : null,
        )
      }
      toast.info('Anúncio permanente removido do grupo.')
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Não foi possível remover o anúncio.'
      toast.error(errorMsg)
    }
  }

  // Funções de Edição e Exclusão pelo Admin Master
  const handleOpenEditGroup = (group: GroupRecord) => {
    setEditingGroup(group)
    setEditGroupName(group.name)
    setEditGroupDescription(group.description || '')
    setEditGroupIsPrivate(Boolean(group.is_private))
    setEditingStudyGroup(group.collectionName === 'study_groups')
    setEditGroupTopic(group.topic || '')
    setEditGroupMaxMembers(group.max_members ? String(group.max_members) : '')
  }

  const handleSaveGroupEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingGroup) return
    const trimmed = editGroupName.trim()
    if (!trimmed) {
      toast.error('O nome do grupo é obrigatório.')
      return
    }

    // Frente 1 — não permitir reduzir o limite abaixo dos membros atuais
    const currentMemberCount = editingGroup.members?.length || 0
    const maxParsed = Number.parseInt(editGroupMaxMembers, 10)
    const maxMembersValue = Number.isFinite(maxParsed) && maxParsed >= 2 ? maxParsed : 0
    if (maxMembersValue > 0 && maxMembersValue < currentMemberCount) {
      toast.error(
        `Este grupo já tem ${currentMemberCount} membro${currentMemberCount === 1 ? '' : 's'}. O limite de membros não pode ser menor que o número atual.`,
      )
      return
    }

    setSavingGroupEdit(true)
    try {
      if (editingStudyGroup) {
        // Coleção canônica study_groups: grava também disciplina/tema, limite e visibilidade.
        const updated = await pb.collection('study_groups').update(editingGroup.id, {
          name: trimmed,
          description: editGroupDescription.trim(),
          topic: editGroupTopic.trim() || (editGroupIsPrivate ? 'Privado' : 'Estudo em Grupo'),
          is_public: !editGroupIsPrivate,
          max_members: maxMembersValue,
        })
        const mapped: GroupRecord = {
          ...editingGroup,
          name: updated.name,
          description: updated.description || '',
          topic: updated.topic || '',
          max_members: updated.max_members || 0,
          is_private: !updated.is_public,
          members: Array.isArray(updated.member_ids) ? updated.member_ids : editingGroup.members,
          pinned_announcement: updated.topic ? `Tópico: ${updated.topic}` : '',
          updated: updated.updated,
        }
        setGroups((prev) => prev.map((g) => (g.id === mapped.id ? mapped : g)))
        if (activeChatGroup?.id === mapped.id) {
          setActiveChatGroup(mapped)
        }
        toast.success('Grupo atualizado com sucesso! ✏️')
      } else {
        const updated = await updateGroup(editingGroup.id, {
          name: trimmed,
          description: editGroupDescription.trim(),
          is_private: editGroupIsPrivate,
        })
        setGroups((prev) => prev.map((g) => (g.id === updated.id ? { ...g, ...updated } : g)))
        if (activeChatGroup?.id === updated.id) {
          setActiveChatGroup((prev) => (prev ? { ...prev, ...updated } : null))
        }
        toast.success('Grupo atualizado com sucesso! ✏️')
      }
      setEditingGroup(null)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao editar grupo.'
      toast.error(msg)
    } finally {
      setSavingGroupEdit(false)
    }
  }

  const handleOpenDeleteGroup = (group: GroupRecord) => {
    setDeletingGroup(group)
    setDeleteConfirmationInput('')
  }

  const handleConfirmDeleteGroup = async () => {
    if (!deletingGroup) return
    if (deleteConfirmationInput.trim() !== deletingGroup.name.trim()) {
      toast.error('Digite exatamente o nome do grupo para autorizar a exclusão.')
      return
    }

    setDeletingGroupInProgress(true)
    try {
      await deleteGroup(deletingGroup.id)
      setGroups((prev) => prev.filter((g) => g.id !== deletingGroup.id))
      if (activeChatGroup?.id === deletingGroup.id) {
        setActiveChatGroup(null)
      }
      toast.success(`Grupo "${deletingGroup.name}" excluído com sucesso.`)
      setDeletingGroup(null)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao excluir grupo.'
      toast.error(msg)
    } finally {
      setDeletingGroupInProgress(false)
    }
  }

  // Carregar mensagens e assinar realtime quando um grupo é aberto para chat
  useEffect(() => {
    if (!activeChatGroup) {
      setChatMessages([])
      return
    }

    let isSubscribed = true
    setChatLoading(true)

    // Buscar histórico inicial
    listGroupMessages(activeChatGroup.id, 100)
      .then((msgs) => {
        if (isSubscribed) {
          setChatMessages(msgs)
          setChatLoading(false)
          // Rolar para o fim após render
          setTimeout(() => {
            if (chatScrollRef.current) {
              chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight
            }
          }, 80)
        }
      })
      .catch((err) => {
        console.error('Falha ao carregar mensagens do grupo:', err)
        if (isSubscribed) {
          setChatLoading(false)
          toast.error('Não foi possível carregar as mensagens do chat.')
        }
      })

    // Subscrição Realtime PocketBase para a coleção 'group_messages'
    const unsubPromise = pb
      .collection('group_messages')
      .subscribe('*', (e) => {
        if (!isSubscribed) return
        const newRecord = e.record as GroupMessageRecord

        if (newRecord.group === activeChatGroup.id) {
          const authorData =
            newRecord.expand?.author || users.find((u) => u.id === newRecord.author)
          const recordWithAuthor: GroupMessageRecord = {
            ...newRecord,
            expand: { ...newRecord.expand, author: authorData },
          }

          if (e.action === 'create') {
            setChatMessages((prev) => {
              if (prev.some((m) => m.id === recordWithAuthor.id)) return prev
              return [...prev, recordWithAuthor]
            })

            // Se for menção ao usuário atual, emitir notificação push no navegador
            if (user && recordWithAuthor.author !== user.id) {
              const myName = (user.name || '').toLowerCase()
              const myFirst = myName.split(' ')[0]
              const contentLower = (recordWithAuthor.content || '').toLowerCase()
              if (
                contentLower.includes(`@${myFirst}`) ||
                contentLower.includes(`@${myName.replace(/\s+/g, '')}`)
              ) {
                showPushNotification(
                  `${recordWithAuthor.expand?.author?.name || 'Colega'} mencionou você`,
                  {
                    body: `[${activeChatGroup.name}] "${recordWithAuthor.content}"`,
                    tag: `mention-group-${activeChatGroup.id}`,
                  },
                )
              }
            }

            setTimeout(() => {
              if (chatScrollRef.current) {
                chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight
              }
            }, 60)
          } else if (e.action === 'update') {
            setChatMessages((prev) =>
              prev.map((m) => (m.id === recordWithAuthor.id ? recordWithAuthor : m)),
            )
          } else if (e.action === 'delete') {
            setChatMessages((prev) => prev.filter((m) => m.id !== newRecord.id))
          }
        }
      })
      .catch((subErr) => {
        console.warn('Realtime em group_messages indisponível:', subErr)
      })

    return () => {
      isSubscribed = false
      void unsubPromise.then(() => {
        pb.collection('group_messages')
          .unsubscribe('*')
          .catch(() => {})
      })
    }
  }, [activeChatGroup?.id, users, user])

  // Lógica de menções ao digitar no chat
  const handleChatInputChange = (value: string) => {
    setChatInput(value)

    const cursorPosition =
      (document.activeElement as HTMLInputElement)?.selectionStart || value.length
    const textBeforeCursor = value.slice(0, cursorPosition)
    const atMatch = textBeforeCursor.match(/@([a-zA-Z0-9À-ÿ_.-]*)$/)

    if (atMatch && activeChatGroup) {
      const query = atMatch[1].toLowerCase()
      setMentionQuery(query)

      // Sugerir membros do grupo ativo
      const groupMemberIds = activeChatGroup.members || []
      const candidates = users
        .filter((u) => groupMemberIds.includes(u.id) && u.id !== user?.id)
        .filter((u) => {
          if (!query) return true
          const normName = u.name.toLowerCase()
          return normName.includes(query)
        })
        .slice(0, 5)

      setMentionSuggestions(candidates)
    } else {
      setMentionQuery(null)
      setMentionSuggestions([])
    }
  }

  const applyMention = (targetUser: UserRecord) => {
    const firstName = targetUser.name.split(' ')[0]
    const updated = chatInput.replace(/@([a-zA-Z0-9À-ÿ_.-]*)$/, `@${firstName} `)
    setChatInput(updated)
    setMentionQuery(null)
    setMentionSuggestions([])
  }

  // Ações de Fixar / Desafixar / Apagar mensagem
  const handleTogglePin = async (message: GroupMessageRecord) => {
    if (!activeChatGroup || togglingPinId) return
    const targetState = !message.is_pinned
    setTogglingPinId(message.id)

    // Otimista
    setChatMessages((prev) =>
      prev.map((m) =>
        m.id === message.id
          ? {
              ...m,
              is_pinned: targetState,
              pinned_by: targetState ? user?.id : undefined,
              pinned_at: targetState ? new Date().toISOString() : undefined,
            }
          : m,
      ),
    )

    try {
      const res = await togglePinGroupMessage(message.id, targetState)
      setChatMessages((prev) =>
        prev.map((m) =>
          m.id === message.id
            ? {
                ...m,
                is_pinned: res.is_pinned,
                pinned_by: res.pinned_by,
                pinned_at: res.pinned_at,
              }
            : m,
        ),
      )
      toast.success(
        res.is_pinned ? 'Mensagem fixada no topo do grupo! 📌' : 'Mensagem desafixada do topo.',
      )
    } catch (pinErr: unknown) {
      // Reverter estado otimista
      setChatMessages((prev) => prev.map((m) => (m.id === message.id ? message : m)))
      const errText =
        pinErr instanceof Error
          ? pinErr.message
          : 'Não foi possível fixar/desafixar a mensagem. Apenas dono do grupo ou admin têm permissão.'
      toast.error(errText)
    } finally {
      setTogglingPinId(null)
    }
  }

  const handleDeleteMessage = async (messageId: string) => {
    try {
      await deleteGroupMessage(messageId)
      setChatMessages((prev) => prev.filter((m) => m.id !== messageId))
      toast.info('Mensagem removida.')
    } catch {
      toast.error('Não foi possível remover a mensagem.')
    }
  }

  const handleSendMessage = async (e?: FormEvent) => {
    if (e) e.preventDefault()
    if (!activeChatGroup || !chatInput.trim() || sendingMessage) return

    const messageText = chatInput.trim()
    setSendingMessage(true)
    try {
      const created = await sendGroupMessage(activeChatGroup.id, messageText)
      // Enriquecer imediatamente caso o autor local não venha preenchido no expand
      const enriched: GroupMessageRecord = {
        ...created,
        expand: { ...created.expand, author: user || undefined },
      }
      setChatMessages((prev) => {
        if (prev.some((m) => m.id === enriched.id)) return prev
        return [...prev, enriched]
      })
      setChatInput('')
      setMentionQuery(null)
      setMentionSuggestions([])
      setTimeout(() => {
        if (chatScrollRef.current) {
          chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight
        }
      }, 50)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Não foi possível enviar a mensagem.'
      toast.error(msg)
    } finally {
      setSendingMessage(false)
    }
  }

  const toggle = async (group: GroupRecord) => {
    setBusy(group.id)
    const joined = group.members?.includes(user!.id)
    const previous = group.members || []
    const next = joined ? previous.filter((id) => id !== user!.id) : [...previous, user!.id]
    setGroups((items) =>
      items.map((item) => (item.id === group.id ? { ...item, members: next } : item)),
    )
    try {
      const result = await toggleGroupMembership(group.id)
      setGroups((items) =>
        items.map((item) => (item.id === group.id ? { ...item, members: result.members } : item)),
      )
      toast.success(result.joined ? 'Você entrou no grupo! 👋' : 'Você saiu do grupo.')

      // Se saiu do grupo que estava aberto no chat, fechar modal
      if (!result.joined && activeChatGroup?.id === group.id) {
        setActiveChatGroup(null)
      }
    } catch (err: unknown) {
      setGroups((items) =>
        items.map((item) => (item.id === group.id ? { ...item, members: previous } : item)),
      )
      const errorMsg = err instanceof Error ? err.message : 'Não foi possível atualizar o grupo.'
      toast.error(errorMsg)
    } finally {
      setBusy(null)
    }
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!name.trim()) nextErrors.name = 'Informe o nome do grupo.'
    if (!description.trim()) nextErrors.description = 'Conte qual é o objetivo do grupo.'
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      return
    }
    setCreating(true)
    setErrors({})
    try {
      const topicTrimmed = topic.trim()
      const maxMembersParsed = Number.parseInt(maxMembers, 10)
      const maxMembersValue =
        Number.isFinite(maxMembersParsed) && maxMembersParsed >= 2 ? maxMembersParsed : 0

      // Coleção canônica study_groups: quem cria é o owner (created_by) e o
      // primeiro membro automaticamente.
      const created = await pb.collection('study_groups').create(
        {
          name: name.trim(),
          description: description.trim(),
          topic: topicTrimmed || (isPrivate ? 'Privado' : 'Estudo em Grupo'),
          created_by: user?.id,
          member_ids: user?.id ? [user.id] : [],
          is_public: !isPrivate,
          max_members: maxMembersValue,
          status: 'active',
        },
        { requestKey: null },
      )

      // Mapear para o formato de exibição (mesmo padrão do fallback do loadData).
      const saved: GroupRecord = {
        id: created.id,
        collectionId: created.collectionId || 'study_groups',
        collectionName: created.collectionName || 'study_groups',
        name: created.name,
        description: created.description || '',
        owner: created.created_by,
        members: Array.isArray(created.member_ids) ? created.member_ids : [],
        is_private: !created.is_public,
        pinned_announcement: created.topic ? `Tópico: ${created.topic}` : '',
        created: created.created,
        updated: created.updated,
      }

      setGroups((items) => [saved, ...items])
      setName('')
      setDescription('')
      setTopic('')
      setMaxMembers('')
      setIsPrivate(false)
      setDialogOpen(false)
      toast.success(
        isPrivate
          ? 'Grupo privado criado! Agora convide os membros desejados. 🔒'
          : 'Grupo de estudos criado! Convide a comunidade. ✨',
      )
      void loadData()
    } catch (error) {
      const fields = extractFieldErrors(error)
      setErrors(fields)
      if (!Object.keys(fields).length) toast.error('Não foi possível criar o grupo.')
    } finally {
      setCreating(false)
    }
  }

  const handleSendInvite = async () => {
    if (!inviteModalGroup || !selectedInviteeId) return
    setSendingInvite(true)
    try {
      const newInvite = await sendGroupInvite(inviteModalGroup.id, selectedInviteeId)
      setInvites((prev) => [newInvite, ...prev])
      const inviteeUser = users.find((u) => u.id === selectedInviteeId)
      toast.success(`Convite enviado com sucesso para ${inviteeUser?.name || 'o membro'}! ✉️`)
      setSelectedInviteeId(null)
      setInviteeSearch('')
      setInviteModalGroup(null)
      void loadData()
    } catch {
      toast.error('Não foi possível enviar o convite. Verifique se o membro já foi convidado.')
    } finally {
      setSendingInvite(false)
    }
  }

  const handleRespondInvite = async (
    inviteId: string,
    action: 'accepted' | 'rejected',
    groupName?: string,
  ) => {
    setRespondingInviteId(inviteId)
    try {
      await respondGroupInvite(inviteId, action)
      if (action === 'accepted') {
        toast.success(`Convite aceito! Você agora faz parte do grupo "${groupName}". 🎉`)
      } else {
        toast.info('Convite recusado.')
      }
      void loadData()
    } catch {
      toast.error('Erro ao responder ao convite de grupo.')
    } finally {
      setRespondingInviteId(null)
    }
  }

  // Convites pendentes recebidos pelo usuário logado
  const pendingIncomingInvites = invites.filter(
    (inv) => inv.invitee === user?.id && inv.status === 'pending',
  )

  // Meus grupos: dono ou membro (dono primeiro), sobre a lista mesclada.
  const searchNormalized = search.trim().toLowerCase()
  const matchesSearch = (g: GroupRecord) =>
    !searchNormalized ||
    [g.name, g.description, g.topic, g.pinned_announcement]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(searchNormalized))

  const myGroups = useMemo(() => {
    if (!user) return []
    return groups
      .filter((g) => g.owner === user.id || (g.members || []).includes(user.id))
      .filter(matchesSearch)
      .sort((a, b) => Number(b.owner === user.id) - Number(a.owner === user.id))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groups, user, searchNormalized])

  const visibleGroups = useMemo(() => groups.filter(matchesSearch), [groups, searchNormalized])
  // eslint-disable-line react-hooks/exhaustive-deps

  const isPrivateGroup = (g: GroupRecord) => Boolean(g.is_private)

  if (!hasSectionAccess) {
    return (
      <div className="space-y-5">
        <Surface className="p-12 text-center max-w-lg mx-auto">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400 mb-3">
            <Lock className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-black text-foreground">Acesso Restrito</h2>
          <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
            A seção de Grupos de Estudo foi desativada para o seu perfil pela administração da
            comunidade.
          </p>
        </Surface>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Frente 4 — busca em tempo real por nome/disciplina/tema */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar grupo por nome, disciplina ou tema…"
          aria-label="Buscar grupos de estudo"
          className="h-11 rounded-2xl pl-10 pr-10"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            aria-label="Limpar busca"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition hover:bg-violet-100 hover:text-violet-700 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <PageHeader
        eyebrow="APRENDA EM CONJUNTO"
        title="Grupos de Estudo"
        description="Encontre companhia, participe de grupos com chat interno em tempo real, tire dúvidas e crie grupos privados exclusivos."
        action={
          user ? (
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button className="gradient-button">
                  <Plus className="mr-2 h-4 w-4" />
                  Criar grupo
                </Button>
              </DialogTrigger>{' '}
              <DialogContent className="rounded-[24px] border-violet-100 dark:border-violet-900 max-w-lg">
                <DialogHeader>
                  <DialogTitle className="text-xl font-black">Criar grupo de estudos</DialogTitle>
                  <DialogDescription>
                    Crie um espaço acolhedor e decida se ele será aberto a todos ou privado apenas
                    para convidados.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="mt-3 space-y-4">
                  <label className="field-label">
                    <span>Nome do grupo</span>
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex.: Biologia sem complicação"
                      className="h-11 rounded-2xl"
                    />
                    {errors.name && <small className="field-error">{errors.name}</small>}
                  </label>

                  <label className="field-label">
                    <span>Descrição</span>
                    <Textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Qual é o foco, as metas e como o grupo vai funcionar?"
                      className="min-h-24 rounded-2xl"
                    />
                    {errors.description && (
                      <small className="field-error">{errors.description}</small>
                    )}
                  </label>

                  <label className="field-label">
                    <span>Disciplina / tema</span>
                    <Input
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      placeholder="Ex.: Redação ENEM, Matemática, Concurseiros…"
                      className="h-11 rounded-2xl"
                    />
                  </label>

                  <label className="field-label">
                    <span>Limite de membros (opcional)</span>
                    <Input
                      value={maxMembers}
                      onChange={(e) => setMaxMembers(e.target.value.replace(/\D/g, ''))}
                      inputMode="numeric"
                      placeholder="Ex.: 20 — deixe vazio para sem limite"
                      className="h-11 rounded-2xl"
                    />
                  </label>

                  {/* Opção Público (entrada livre) vs Privado (por aprovação/convite) */}
                  <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-4 dark:border-violet-900/60 dark:bg-white/[0.03] space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            'flex h-9 w-9 items-center justify-center rounded-xl transition',
                            isPrivate
                              ? 'bg-gradient-to-tr from-pink-600 to-rose-500 text-white'
                              : 'bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300',
                          )}
                        >
                          {isPrivate ? <Lock className="h-4 w-4" /> : <Globe className="h-4 w-4" />}
                        </span>
                        <div>
                          <strong className="block text-xs font-black">
                            {isPrivate
                              ? 'Por aprovação (Apenas por Convite)'
                              : 'Público (Entrada Livre)'}
                          </strong>
                          <small className="text-[11px] text-muted-foreground">
                            {isPrivate
                              ? 'Apenas membros convidados/aprovados pelo dono podem entrar e ver o conteúdo.'
                              : 'Qualquer membro da comunidade pode entrar livremente.'}
                          </small>
                        </div>
                      </div>
                      <Switch checked={isPrivate} onCheckedChange={setIsPrivate} />
                    </div>
                  </div>

                  <Button disabled={creating} className="gradient-button w-full mt-2">
                    {creating && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
                    {isPrivate ? 'Criar grupo privado 🔒' : 'Criar grupo público ✨'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          ) : undefined
        }
      />

      {/* Banner de Convites Pendentes Recebidos */}
      {pendingIncomingInvites.length > 0 && (
        <div className="rounded-3xl border border-pink-200 bg-gradient-to-br from-pink-500/10 via-violet-600/10 to-amber-500/10 p-5 dark:border-pink-900/50">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-pink-500 text-white shadow-xs">
                <Lock className="h-4 w-4" />
              </span>
              <h3 className="text-sm font-black text-foreground">
                Convites Pendentes para Grupos Privados ({pendingIncomingInvites.length})
              </h3>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {pendingIncomingInvites.map((inv) => {
              const group = groups.find((g) => g.id === inv.group) || inv.expand?.group
              const inviter = users.find((u) => u.id === inv.inviter) || inv.expand?.inviter

              return (
                <Surface
                  key={inv.id}
                  className="p-4 flex flex-col justify-between gap-3 border-pink-200/80 dark:border-pink-900/50"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[9px] font-black uppercase text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                        🔒 Privado
                      </span>
                      <small className="text-[10px] text-muted-foreground font-bold">
                        Convite de {inviter?.name || 'Colega'}
                      </small>
                    </div>
                    <h4 className="mt-1 text-sm font-black text-foreground">
                      {group?.name || 'Grupo Exclusivo'}
                    </h4>
                    <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                      {group?.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-violet-100 dark:border-violet-900/30">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={respondingInviteId === inv.id}
                      onClick={() => handleRespondInvite(inv.id, 'rejected', group?.name)}
                      className="rounded-full text-xs font-extrabold h-8 px-3 text-muted-foreground hover:text-rose-600"
                    >
                      <X className="mr-1 h-3.5 w-3.5" />
                      Recusar
                    </Button>
                    <Button
                      size="sm"
                      disabled={respondingInviteId === inv.id}
                      onClick={() => handleRespondInvite(inv.id, 'accepted', group?.name)}
                      className="gradient-button rounded-full text-xs font-black h-8 px-4"
                    >
                      {respondingInviteId === inv.id ? (
                        <LoaderCircle className="mr-1 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="mr-1 h-3.5 w-3.5" />
                      )}
                      Aceitar e Entrar
                    </Button>
                  </div>
                </Surface>
              )
            })}
          </div>
        </div>
      )}

      {/* Frente 4 — busca em tempo real por nome/disciplina/tema */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar grupo por nome, disciplina ou tema…"
          aria-label="Buscar grupos de estudo"
          className="h-11 rounded-2xl pl-10 pr-10"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            aria-label="Limpar busca"
            title="Limpar busca"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition hover:bg-violet-100 hover:text-violet-700 dark:hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Meus grupos: destaque dos grupos em que o usuário é dono ou membro */}
      {!loading && user && myGroups.length > 0 && (
        <div className="rounded-3xl border border-violet-200 bg-gradient-to-br from-violet-500/10 via-pink-500/10 to-amber-500/10 p-5 dark:border-violet-900/50">
          <div className="flex items-center gap-2 mb-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-xs">
              <UsersRound className="h-4 w-4" />
            </span>
            <h3 className="text-sm font-black text-foreground">Meus grupos ({myGroups.length})</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {myGroups.map((group) => {
              const isOwnerOfGroup = group.owner === user.id
              return (
                <div key={group.id} className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveChatGroup(group)}
                    className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/80 px-3 py-1.5 text-xs font-extrabold text-foreground shadow-2xs transition hover:bg-violet-50 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
                    title={`Abrir chat do grupo ${group.name}`}
                  >
                    {isPrivateGroup(group) ? (
                      <Lock className="h-3 w-3 text-pink-500" />
                    ) : (
                      <Globe className="h-3 w-3 text-violet-500" />
                    )}
                    <span className="truncate max-w-45">{group.name}</span>
                    {isOwnerOfGroup && (
                      <span className="rounded-full bg-amber-100 px-1.5 py-0.2 text-[9px] font-black uppercase text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                        Dono
                      </span>
                    )}
                    <span className="text-[10px] font-bold text-muted-foreground">
                      {group.members?.length || 0} membros
                    </span>
                  </button>
                  {isOwnerOfGroup && (
                    <button
                      type="button"
                      onClick={() => handleOpenEditGroup(group)}
                      aria-label={`Editar grupo ${group.name}`}
                      title="Editar este grupo"
                      className="rounded-full p-1.5 text-muted-foreground transition hover:bg-violet-100 hover:text-violet-700 dark:hover:bg-white/10 dark:hover:text-violet-300"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {loading ? (
        <SkeletonCardRows rows={3} />
      ) : visibleGroups.length === 0 && searchNormalized ? (
        <Surface className="p-12 text-center max-w-lg mx-auto">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-400 mb-3">
            <Search className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-black text-foreground">Nenhum grupo encontrado</h2>
          <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
            Não achamos grupos para "{search}". Tente outro nome, disciplina ou tema.
          </p>
        </Surface>
      ) : (
        <div className="cards-grid lg:grid-cols-3">
          {visibleGroups.map((group) => {
            const isOwner = group.owner === user?.id
            const isAdmin = user?.role === 'admin'
            const isPrivateGroup = Boolean(group.is_private)
            const joined = group.members?.includes(user!.id)
            const isMemberOrAdmin = joined || isAdmin
            const memberUsers = (group.members || [])
              .map((id) => users.find((item) => item.id === id))
              .filter(Boolean) as UserRecord[]

            // Verificar se o usuário possui convite pendente para este grupo privado
            const userPendingInvite = invites.find(
              (inv) =>
                inv.group === group.id && inv.invitee === user?.id && inv.status === 'pending',
            )

            const canManageInvites = isOwner || isAdmin

            return (
              <Surface
                key={group.id}
                className="group-card card-lift relative flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={cn(
                        'group-icon',
                        isPrivateGroup && 'bg-gradient-to-tr from-pink-500 to-rose-500 text-white',
                      )}
                    >
                      {isPrivateGroup ? (
                        <Lock className="h-5 w-5" />
                      ) : (
                        <UsersRound className="h-5 w-5" />
                      )}
                    </span>

                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      {isPrivateGroup ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-pink-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                          <Lock className="h-3 w-3" />
                          Privado
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                          <Globe className="h-3 w-3" />
                          Público
                        </span>
                      )}

                      {isOwner && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-black uppercase text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                          Seu Grupo
                        </span>
                      )}

                      {/* Menu de Gestão para Admin Master / Dono */}
                      {(perms.isAdminMaster || isOwner) && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground"
                              title="Opções do grupo"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44 text-xs font-medium">
                            <DropdownMenuItem
                              onClick={() => handleOpenEditGroup(group)}
                              className="gap-2 cursor-pointer"
                            >
                              <Edit2 className="h-3.5 w-3.5 text-violet-600" />
                              <span>Editar Grupo</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleOpenDeleteGroup(group)}
                              className="gap-2 text-rose-600 focus:text-rose-700 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Excluir Grupo</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </div>

                  <h3 className="mt-3 font-black text-base">{group.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-3">
                    {group.description}
                  </p>

                  {/* Banner de Anúncio Permanente do Grupo (se houver) */}
                  {group.pinned_announcement ? (
                    <div className="mt-3.5 relative overflow-hidden rounded-2xl border border-pink-200/80 bg-gradient-to-r from-pink-500/10 via-purple-500/10 to-violet-500/10 p-3 shadow-xs dark:border-pink-900/50 dark:from-pink-950/30 dark:via-purple-950/20">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-tr from-pink-500 to-rose-500 text-white shadow-xs text-xs mt-0.5">
                            📢
                          </span>
                          <div className="min-w-0 flex-1">
                            <span className="block text-[10px] font-black uppercase tracking-wider text-pink-700 dark:text-pink-300">
                              Anúncio do Grupo
                            </span>
                            <p className="text-xs font-semibold text-foreground leading-relaxed whitespace-pre-wrap break-words line-clamp-4">
                              {group.pinned_announcement}
                            </p>
                            {group.pinned_announcement_at && (
                              <span className="block text-[9px] text-muted-foreground font-medium mt-1">
                                Atualizado em{' '}
                                {new Date(group.pinned_announcement_at).toLocaleDateString([], {
                                  day: '2-digit',
                                  month: '2-digit',
                                })}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Ações apenas para dono ou admin */}
                        {(isOwner || isAdmin) && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleOpenAnnouncementEditor(group)}
                              className="rounded-full p-1 text-muted-foreground hover:bg-pink-100/60 hover:text-pink-700 dark:hover:bg-pink-950 transition"
                              title="Editar anúncio permanente"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleRemoveAnnouncement(group)}
                              className="rounded-full p-1 text-muted-foreground hover:bg-rose-100/60 hover:text-rose-700 dark:hover:bg-rose-950 transition"
                              title="Remover anúncio permanente"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    // Botão para o dono ou admin adicionar um anúncio permanente se ainda não existir
                    (isOwner || isAdmin) && (
                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={() => handleOpenAnnouncementEditor(group)}
                          className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-violet-200/90 py-1.5 px-2 text-[10px] font-bold text-violet-600 hover:border-pink-300 hover:bg-pink-50/40 dark:border-violet-800 dark:text-violet-400 dark:hover:bg-white/5 transition"
                        >
                          <Megaphone className="h-3 w-3 text-pink-500" />
                          Fixar anúncio permanente do grupo
                        </button>
                      </div>
                    )
                  )}
                </div>

                <div className="mt-5 space-y-3 pt-3 border-t border-violet-100 dark:border-violet-900/40">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="avatar-stack">
                        {memberUsers.slice(0, 4).map((member) => (
                          <MemberAvatar key={member.id} user={member} size="sm" />
                        ))}
                      </div>
                      <small className="mt-1.5 block text-[9px] font-extrabold text-muted-foreground">
                        {group.members?.length || 0} membro{group.members?.length === 1 ? '' : 's'}
                      </small>
                    </div>

                    {/* Botões de Ação para o Usuário */}
                    <div className="flex items-center gap-2">
                      {/* Se o usuário é o dono/admin e o grupo é privado, botão de Convidar Membro */}
                      {canManageInvites && isPrivateGroup && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setInviteModalGroup(group)}
                          className="rounded-full text-xs font-black h-8 px-3 border-pink-200 text-pink-700 hover:bg-pink-50 dark:border-pink-800 dark:text-pink-300"
                          title="Convidar membro para este grupo privado"
                        >
                          <UserPlus className="mr-1 h-3.5 w-3.5" />
                          Convidar
                        </Button>
                      )}

                      {/* Botão de abrir Chat do Grupo (para membros ou admin) */}
                      {isMemberOrAdmin ? (
                        <Button
                          size="sm"
                          onClick={() => setActiveChatGroup(group)}
                          className="gradient-button rounded-full text-xs font-black h-8 px-3"
                          title="Abrir chat interno do grupo"
                        >
                          <MessageSquare className="mr-1.5 h-3.5 w-3.5" />
                          Chat
                        </Button>
                      ) : null}

                      {joined ? (
                        <Button
                          disabled={busy === group.id}
                          variant="secondary"
                          className="rounded-full text-xs font-extrabold h-8 px-3"
                          onClick={() => void toggle(group)}
                        >
                          {busy === group.id && (
                            <LoaderCircle className="mr-1 h-3 w-3 animate-spin" />
                          )}
                          Sair
                        </Button>
                      ) : isPrivateGroup ? (
                        userPendingInvite ? (
                          <Button
                            size="sm"
                            disabled={respondingInviteId === userPendingInvite.id}
                            onClick={() =>
                              handleRespondInvite(userPendingInvite.id, 'accepted', group.name)
                            }
                            className="gradient-button rounded-full text-xs font-black h-8 px-3"
                          >
                            <Check className="mr-1 h-3 w-3" />
                            Aceitar Convite
                          </Button>
                        ) : (
                          <Button
                            disabled
                            variant="ghost"
                            className="rounded-full text-xs font-black h-8 px-3 text-muted-foreground bg-violet-50/50 dark:bg-white/5 cursor-not-allowed"
                            title="Entrada permitida somente com convite do dono"
                          >
                            <Lock className="mr-1 h-3 w-3" />
                            Apenas Convite
                          </Button>
                        )
                      ) : (
                        <Button
                          disabled={busy === group.id}
                          className="gradient-button rounded-full text-xs font-extrabold h-8 px-4"
                          onClick={() => void toggle(group)}
                        >
                          {busy === group.id && (
                            <LoaderCircle className="mr-1 h-3 w-3 animate-spin" />
                          )}
                          Entrar
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </Surface>
            )
          })}
        </div>
      )}

      {/* Modal de Chat Interno do Grupo */}
      <Dialog
        open={Boolean(activeChatGroup)}
        onOpenChange={(open) => {
          if (!open) {
            setActiveChatGroup(null)
            setChatMessages([])
            setChatInput('')
            setMentionQuery(null)
            setMeetingModalOpen(false)
            setInviteLinkCopied(false)
          }
        }}
      >
        <DialogContent className="rounded-[28px] border-violet-100 dark:border-violet-900 max-w-2xl p-0 overflow-hidden flex flex-col h-[600px] max-h-[88vh]">
          {activeChatGroup && (
            <>
              {/* Header do Chat */}
              <div className="bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 p-4 text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md shadow-xs">
                    {activeChatGroup.is_private ? (
                      <Lock className="h-5 w-5" />
                    ) : (
                      <UsersRound className="h-5 w-5" />
                    )}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-black text-base leading-tight">{activeChatGroup.name}</h3>
                      <span className="rounded-full bg-white/25 px-2 py-0.5 text-[9px] font-black uppercase">
                        {activeChatGroup.is_private ? '🔒 Privado' : '🌐 Público'}
                      </span>
                    </div>
                    <p className="text-[11px] text-white/80 line-clamp-1 mt-0.5">
                      {activeChatGroup.members?.length || 0} membros · Chat em tempo real
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-white/90">
                  {/* Frente 2 — Convidar: copia link ?convite=<id> (dono/admin) */}
                  {(activeChatGroup.owner === user?.id || user?.role === 'admin') && (
                    <button
                      type="button"
                      onClick={() => void handleCopyInviteLink()}
                      aria-label="Copiar link de convite para o grupo"
                      className={cn(
                        'flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black transition',
                        inviteLinkCopied
                          ? 'bg-emerald-400 text-emerald-950'
                          : 'bg-white/20 hover:bg-white/30',
                      )}
                      title="Copiar link de convite"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">
                        {inviteLinkCopied ? 'Link copiado!' : 'Convidar'}
                      </span>
                    </button>
                  )}
                  {/* Frente 1 — Agendar encontro (dono/admin) */}
                  {(activeChatGroup.owner === user?.id || user?.role === 'admin') && (
                    <button
                      type="button"
                      onClick={() => setMeetingModalOpen(true)}
                      aria-label="Agendar encontro do grupo"
                      className="flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-black transition hover:bg-white/30"
                      title="Agendar encontro"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Agendar encontro</span>
                    </button>
                  )}
                  {/* Frente 3 — Ranking de XP dos membros */}
                  <button
                    type="button"
                    onClick={() => setShowRanking((prev) => !prev)}
                    aria-label="Alternar ranking de XP do grupo"
                    aria-pressed={showRanking}
                    className={cn(
                      'flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black transition',
                      showRanking
                        ? 'bg-white text-violet-700 shadow-sm'
                        : 'bg-white/20 hover:bg-white/30',
                    )}
                    title="Ranking de XP do grupo"
                  >
                    <Trophy className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Ranking</span>
                  </button>
                  {/* Frente 2 (esta rodada) — Notificar ranking no Telegram (dono/admin) */}
                  {(activeChatGroup.owner === user?.id || user?.role === 'admin') && (
                    <button
                      type="button"
                      onClick={() => void handleNotifyRankingTelegram()}
                      disabled={notifySending}
                      aria-label="Notificar ranking no Telegram"
                      className={cn(
                        'flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black transition',
                        notifySent
                          ? 'bg-emerald-400 text-emerald-950'
                          : 'bg-white/20 hover:bg-white/30',
                      )}
                      title="Notificar ranking no Telegram"
                    >
                      {notifySending ? (
                        <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      <span className="hidden sm:inline">
                        {notifySent ? 'Enviado!' : 'Notificar no Telegram'}
                      </span>
                    </button>
                  )}
                  <Sparkles className="h-4 w-4 animate-pulse text-pink-200" />
                  <span className="font-bold text-[11px] hidden sm:inline">Online</span>
                </div>
              </div>

              {/* Frente 3 — Painel de Ranking de XP dos membros do grupo */}
              {activeChatGroup && showRanking && (
                <div className="border-b border-violet-100 dark:border-violet-900/60 bg-gradient-to-b from-amber-50/80 to-white dark:from-amber-950/20 dark:to-background px-4 py-3">
                  <div className="flex items-center gap-1.5 mb-2">
                    <Trophy className="h-3.5 w-3.5 text-amber-500" />
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400">
                      Ranking do grupo · XP
                    </span>
                    {rankingMode === 'semana' && weeklyXpLoading && (
                      <LoaderCircle className="h-3 w-3 animate-spin text-amber-500" />
                    )}
                    {/* Frente 3 — Alternador Total / Semana */}
                    <div className="ml-auto flex items-center rounded-full border border-amber-200/80 bg-white/70 p-0.5 dark:border-amber-900/50 dark:bg-white/10">
                      <button
                        type="button"
                        onClick={() => setRankingMode('total')}
                        aria-pressed={rankingMode === 'total'}
                        className={cn(
                          'rounded-full px-2.5 py-0.5 text-[10px] font-black transition',
                          rankingMode === 'total'
                            ? 'bg-amber-500 text-white shadow-sm'
                            : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        Total
                      </button>
                      <button
                        type="button"
                        onClick={() => setRankingMode('semana')}
                        aria-pressed={rankingMode === 'semana'}
                        className={cn(
                          'rounded-full px-2.5 py-0.5 text-[10px] font-black transition',
                          rankingMode === 'semana'
                            ? 'bg-amber-500 text-white shadow-sm'
                            : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        Semana
                      </button>
                    </div>
                  </div>
                  {(() => {
                    const memberIds = activeChatGroup.members || []
                    const ranked = memberIds
                      .map((id) => users.find((u) => u.id === id))
                      .filter((u): u is UserRecord => Boolean(u))
                      .sort((a, b) => {
                        if (rankingMode === 'semana') {
                          return (weeklyXp[b.id] || 0) - (weeklyXp[a.id] || 0)
                        }
                        return (b.xp_total || 0) - (a.xp_total || 0)
                      })
                    if (ranked.length === 0) {
                      return (
                        <p className="text-[11px] text-muted-foreground">
                          Nenhum membro com XP registrado ainda.
                        </p>
                      )
                    }
                    const topXp =
                      rankingMode === 'semana'
                        ? weeklyXp[ranked[0].id] || 0
                        : ranked[0].xp_total || 0
                    const medals = ['🥇', '🥈', '🥉']
                    return (
                      <ol className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                        {ranked.map((member, idx) => {
                          const isMe = member.id === user?.id
                          const xp =
                            rankingMode === 'semana'
                              ? weeklyXp[member.id] || 0
                              : member.xp_total || 0
                          const pct = topXp > 0 ? Math.round((xp / topXp) * 100) : 0
                          return (
                            <li
                              key={member.id}
                              className={cn(
                                'flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 transition',
                                isMe
                                  ? 'bg-violet-100 ring-1 ring-violet-400 dark:bg-violet-950/60 dark:ring-violet-700'
                                  : 'bg-white/70 dark:bg-white/5',
                              )}
                            >
                              <span className="w-6 text-center text-xs font-black shrink-0">
                                {medals[idx] || `${idx + 1}º`}
                              </span>
                              <MemberAvatar user={member} size="sm" />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={cn(
                                      'text-xs truncate',
                                      isMe
                                        ? 'font-black text-violet-800 dark:text-violet-200'
                                        : 'font-bold text-foreground',
                                    )}
                                  >
                                    {isMe ? 'Você' : member.name || 'Membro'}
                                  </span>
                                  {activeChatGroup.owner === member.id && (
                                    <span className="rounded-full bg-amber-100 px-1.5 py-0.2 text-[8px] font-black uppercase text-amber-800 dark:bg-amber-950 dark:text-amber-300 shrink-0">
                                      Dono
                                    </span>
                                  )}
                                  {isMe && (
                                    <span className="rounded-full bg-violet-600 px-1.5 py-0.2 text-[8px] font-black uppercase text-white shrink-0">
                                      Você
                                    </span>
                                  )}
                                </div>
                                <div className="mt-1 h-1.5 w-full rounded-full bg-violet-100 dark:bg-violet-900/50 overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-pink-500"
                                    style={{ width: `${Math.max(pct, 4)}%` }}
                                  />
                                </div>
                              </div>
                              <span className="shrink-0 text-[11px] font-black text-violet-700 dark:text-violet-300">
                                {xp.toLocaleString('pt-BR')} XP
                              </span>
                            </li>
                          )
                        })}
                      </ol>
                    )
                  })()}
                </div>
              )}

              {/* Frente 1 — Agenda de encontros do grupo (entre ranking e mensagens) */}
              {activeChatGroup && meetings.length > 0 && (
                <div className="border-b border-violet-100 bg-gradient-to-b from-violet-50/60 to-white px-4 py-3 dark:border-violet-900/60 dark:from-violet-950/20 dark:to-background">
                  <div className="flex items-center gap-1.5 mb-2">
                    <CalendarDays className="h-3.5 w-3.5 text-violet-500" />
                    <span className="text-[10px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
                      Encontros do grupo
                    </span>
                  </div>
                  <ul className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
                    {meetings.map((meeting) => {
                      const when = new Date(meeting.scheduled_at)
                      const now = new Date()
                      const isToday = when.toDateString() === now.toDateString()
                      const isPast = when.getTime() < now.getTime() && !isToday
                      return (
                        <li
                          key={meeting.id}
                          className="flex items-start gap-2.5 rounded-xl bg-white/70 px-2.5 py-1.5 dark:bg-white/5"
                        >
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-xs">
                            <CalendarDays className="h-3.5 w-3.5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="max-w-45 truncate text-xs font-black text-foreground">
                                {meeting.title}
                              </span>
                              {isToday && (
                                <span className="rounded-full bg-emerald-100 px-1.5 py-0.2 text-[8px] font-black uppercase text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                  Hoje
                                </span>
                              )}
                              {isPast && (
                                <span className="rounded-full bg-muted px-1.5 py-0.2 text-[8px] font-black uppercase text-muted-foreground">
                                  Passado
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex items-center gap-2 text-[10px] font-semibold text-muted-foreground">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-2.5 w-2.5" />
                                {when.toLocaleString('pt-BR', {
                                  day: '2-digit',
                                  month: '2-digit',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                              {meeting.location && (
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="h-2.5 w-2.5" />
                                  {meeting.location}
                                </span>
                              )}
                            </div>
                            {meeting.description && (
                              <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                                {meeting.description}
                              </p>
                            )}
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}

              {/* Corpo de Mensagens ou Bloqueio se não for membro */}
              {(() => {
                const isMember =
                  activeChatGroup.members?.includes(user?.id || '') || user?.role === 'admin'
                const isOwnerOrAdmin = activeChatGroup.owner === user?.id || user?.role === 'admin'

                // Mensagens fixadas ordenadas pelas mais recentes
                const pinnedMessages = chatMessages
                  .filter((m) => m.is_pinned)
                  .sort(
                    (a, b) =>
                      new Date(b.pinned_at || b.created).getTime() -
                      new Date(a.pinned_at || a.created).getTime(),
                  )
                const latestPinned = pinnedMessages[0]

                if (!isMember) {
                  return (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-violet-50/40 dark:bg-white/[0.02]">
                      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-pink-100 dark:bg-pink-950 text-pink-600 mb-4 shadow-sm">
                        <Lock className="h-8 w-8" />
                      </div>
                      <h4 className="text-lg font-black text-foreground mb-1">
                        Chat Restrito aos Membros
                      </h4>
                      <p className="text-xs text-muted-foreground max-w-sm mb-5">
                        {activeChatGroup.is_private
                          ? 'Este grupo é privado e seu chat interno é exclusivo para membros convidados.'
                          : 'Entre no grupo de estudos para ter acesso às mensagens, tirar dúvidas e trocar ideias com os colegas.'}
                      </p>
                      {activeChatGroup.is_private ? (
                        <Button
                          disabled
                          variant="ghost"
                          className="rounded-full text-xs font-black px-4 bg-muted text-muted-foreground cursor-not-allowed"
                        >
                          <Lock className="mr-1.5 h-3.5 w-3.5" />
                          Apenas Convite
                        </Button>
                      ) : (
                        <Button
                          onClick={() => {
                            void toggle(activeChatGroup)
                          }}
                          className="gradient-button rounded-full text-xs font-black px-5"
                        >
                          <UserCheck className="mr-1.5 h-3.5 w-3.5" />
                          Entrar no Grupo
                        </Button>
                      )}
                    </div>
                  )
                }

                return (
                  <div className="flex-1 flex flex-col min-h-0 bg-violet-50/20 dark:bg-background">
                    {/* Banner de Anúncio Permanente do Grupo (visível para todos os membros no topo do chat) */}
                    {activeChatGroup.pinned_announcement && (
                      <div className="border-b border-pink-200/90 bg-gradient-to-r from-pink-500/15 via-purple-500/10 to-violet-500/10 px-4 py-2.5 backdrop-blur-xs flex items-center justify-between gap-3 dark:border-pink-900/60 dark:from-pink-950/40">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-tr from-pink-500 to-rose-500 text-white shadow-xs shrink-0 text-sm">
                            📢
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-black uppercase tracking-wider text-pink-700 dark:text-pink-300">
                                Anúncio Permanente do Grupo
                              </span>
                              {activeChatGroup.pinned_announcement_at && (
                                <span className="text-[10px] text-muted-foreground font-semibold">
                                  ·{' '}
                                  {new Date(
                                    activeChatGroup.pinned_announcement_at,
                                  ).toLocaleDateString([], {
                                    day: '2-digit',
                                    month: '2-digit',
                                  })}
                                </span>
                              )}
                            </div>
                            <p className="text-xs font-semibold text-foreground leading-relaxed whitespace-pre-wrap break-words max-w-xl">
                              {activeChatGroup.pinned_announcement}
                            </p>
                          </div>
                        </div>

                        {isOwnerOrAdmin && (
                          <div className="flex items-center gap-1 shrink-0">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleOpenAnnouncementEditor(activeChatGroup)}
                              className="h-7 px-2 text-[10px] font-black text-muted-foreground hover:text-pink-700 hover:bg-pink-100/50 dark:hover:text-pink-300 rounded-full"
                              title="Editar anúncio"
                            >
                              <Edit2 className="h-3.5 w-3.5 mr-1" />
                              Editar
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => void handleRemoveAnnouncement(activeChatGroup)}
                              className="h-7 w-7 p-0 text-muted-foreground hover:text-rose-600 hover:bg-rose-100/50 dark:hover:text-rose-400 rounded-full"
                              title="Remover anúncio"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Barra de Destaque de Mensagem Fixada no Topo */}
                    {latestPinned && (
                      <div className="border-b border-amber-200/80 bg-gradient-to-r from-amber-500/10 via-pink-500/10 to-violet-500/10 px-4 py-2.5 backdrop-blur-xs flex items-center justify-between gap-3 dark:border-amber-900/50">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 to-pink-500 text-white shadow-xs shrink-0">
                            <Pin className="h-3.5 w-3.5" />
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400">
                                Mensagem Fixada
                              </span>
                              {pinnedMessages.length > 1 && (
                                <span className="rounded-full bg-amber-200/80 px-1.5 py-0.2 text-[9px] font-extrabold text-amber-900 dark:bg-amber-900/60 dark:text-amber-200">
                                  +{pinnedMessages.length - 1} outra
                                  {pinnedMessages.length > 2 ? 's' : ''}
                                </span>
                              )}
                              <span className="text-[10px] text-muted-foreground font-semibold">
                                · {latestPinned.expand?.author?.name || 'Membro'}
                              </span>
                            </div>
                            <p className="text-xs font-bold text-foreground truncate max-w-md">
                              "{latestPinned.content}"
                            </p>
                          </div>
                        </div>

                        {isOwnerOrAdmin && (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={togglingPinId === latestPinned.id}
                            onClick={() => void handleTogglePin(latestPinned)}
                            className="h-7 px-2 text-[10px] font-black text-muted-foreground hover:text-amber-700 hover:bg-amber-100/50 dark:hover:text-amber-300 rounded-full shrink-0"
                            title="Desafixar do topo"
                          >
                            <PinOff className="h-3.5 w-3.5 mr-1" />
                            Desafixar
                          </Button>
                        )}
                      </div>
                    )}

                    {/* Lista de mensagens */}
                    <div
                      ref={chatScrollRef}
                      className="flex-1 overflow-y-auto p-4 space-y-3 scroll-smooth"
                    >
                      {chatLoading ? (
                        <div className="h-full flex items-center justify-center">
                          <LoaderCircle className="h-6 w-6 animate-spin text-violet-500" />
                        </div>
                      ) : chatMessages.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center p-6 text-muted-foreground">
                          <MessageSquare className="h-10 w-10 text-violet-300 mb-2 opacity-60" />
                          <p className="text-xs font-bold text-foreground">
                            Nenhuma mensagem ainda
                          </p>
                          <small className="text-[11px]">
                            Seja o primeiro a puxar conversa no chat deste grupo!
                          </small>
                        </div>
                      ) : (
                        chatMessages.map((msg) => {
                          const isOwn = msg.author === user?.id
                          const author =
                            msg.expand?.author || users.find((u) => u.id === msg.author)
                          const authorName = author?.name || (isOwn ? 'Você' : 'Membro')
                          const timeStr = new Date(msg.created).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })

                          // Realçar menções @nome
                          const renderHighlightedContent = (text: string) => {
                            const parts = text.split(/(@[a-zA-Z0-9À-ÿ_.-]+)/g)
                            return parts.map((part, i) => {
                              if (part.startsWith('@')) {
                                return (
                                  <span
                                    key={i}
                                    className={cn(
                                      'font-black px-1 py-0.5 rounded-md inline-block text-[11px]',
                                      isOwn
                                        ? 'bg-white/25 text-white'
                                        : 'bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200',
                                    )}
                                  >
                                    {part}
                                  </span>
                                )
                              }
                              return part
                            })
                          }

                          return (
                            <div
                              key={msg.id}
                              className={cn(
                                'flex items-end gap-2.5 max-w-[85%]',
                                isOwn ? 'ml-auto flex-row-reverse' : 'mr-auto',
                              )}
                            >
                              <div className="shrink-0 mb-1">
                                {author ? (
                                  <MemberAvatar user={author} size="sm" />
                                ) : (
                                  <div className="h-7 w-7 rounded-full bg-violet-200 flex items-center justify-center text-[10px] font-bold">
                                    ?
                                  </div>
                                )}
                              </div>

                              <div
                                className={cn(
                                  'rounded-2xl px-3.5 py-2.5 shadow-xs text-xs space-y-1',
                                  isOwn
                                    ? 'bg-gradient-to-r from-violet-600 to-pink-600 text-white rounded-br-xs'
                                    : 'bg-white dark:bg-card border border-violet-100 dark:border-violet-900/50 text-foreground rounded-bl-xs',
                                  msg.is_pinned &&
                                    'ring-2 ring-amber-400/80 shadow-md shadow-amber-500/10',
                                )}
                              >
                                <div className="flex items-center justify-between gap-2 text-[10px]">
                                  <div className="flex items-center gap-1.5 opacity-80">
                                    <span className="font-extrabold">{authorName}</span>
                                    <span>{timeStr}</span>
                                  </div>

                                  <div className="flex items-center gap-1">
                                    {msg.is_pinned && (
                                      <span
                                        className={cn(
                                          'flex items-center gap-0.5 rounded-full px-1.5 py-0.2 text-[9px] font-black uppercase',
                                          isOwn
                                            ? 'bg-amber-400 text-amber-950'
                                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
                                        )}
                                        title="Mensagem fixada no topo do grupo"
                                      >
                                        <Pin className="h-2.5 w-2.5" /> Fixada
                                      </span>
                                    )}

                                    {/* Menu de ações da mensagem (Fixar/Desafixar e Apagar) */}
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <button
                                          type="button"
                                          className={cn(
                                            'p-0.5 rounded-full transition opacity-60 hover:opacity-100',
                                            isOwn
                                              ? 'hover:bg-white/20 text-white'
                                              : 'hover:bg-violet-100 text-muted-foreground',
                                          )}
                                          title="Opções da mensagem"
                                        >
                                          <MoreVertical className="h-3 w-3" />
                                        </button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent
                                        align={isOwn ? 'end' : 'start'}
                                        className="rounded-xl border-violet-100 dark:border-violet-900 min-w-[150px]"
                                      >
                                        {isOwnerOrAdmin && (
                                          <DropdownMenuItem
                                            onClick={() => void handleTogglePin(msg)}
                                            className="text-xs font-bold gap-2 cursor-pointer"
                                          >
                                            {msg.is_pinned ? (
                                              <>
                                                <PinOff className="h-3.5 w-3.5 text-amber-600" />
                                                <span>Desafixar mensagem</span>
                                              </>
                                            ) : (
                                              <>
                                                <Pin className="h-3.5 w-3.5 text-amber-600" />
                                                <span>Fixar no topo 📌</span>
                                              </>
                                            )}
                                          </DropdownMenuItem>
                                        )}

                                        {(isOwn || isOwnerOrAdmin) && (
                                          <DropdownMenuItem
                                            onClick={() => void handleDeleteMessage(msg.id)}
                                            className="text-xs font-bold gap-2 text-rose-600 cursor-pointer focus:text-rose-600"
                                          >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            <span>Excluir mensagem</span>
                                          </DropdownMenuItem>
                                        )}
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  </div>
                                </div>
                                <p className="leading-relaxed whitespace-pre-wrap break-words">
                                  {renderHighlightedContent(msg.content)}
                                </p>
                              </div>
                            </div>
                          )
                        })
                      )}
                    </div>

                    {/* Popover de Sugestões de Menção @ */}
                    {mentionSuggestions.length > 0 && (
                      <div className="border-t border-violet-100 bg-white/95 dark:bg-card/95 backdrop-blur-md p-2 shadow-lg dark:border-violet-900">
                        <div className="flex items-center gap-1.5 px-2 py-1 text-[10px] font-black uppercase text-violet-600 dark:text-violet-400">
                          <AtSign className="h-3 w-3" />
                          Mencionar membro do grupo
                        </div>
                        <div className="space-y-1 mt-1">
                          {mentionSuggestions.map((member) => (
                            <button
                              key={member.id}
                              type="button"
                              onClick={() => applyMention(member)}
                              className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-violet-50 dark:hover:bg-violet-950/40 text-left transition"
                            >
                              <MemberAvatar user={member} size="sm" />
                              <div className="flex-1 min-w-0">
                                <span className="block text-xs font-black truncate">
                                  {member.name}
                                </span>
                                <span className="text-[10px] text-muted-foreground">
                                  Nv {member.level || 1}
                                </span>
                              </div>
                              <span className="text-[10px] font-bold text-violet-600">
                                @{member.name.split(' ')[0]}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Formulário de Envio */}
                    <form
                      onSubmit={handleSendMessage}
                      className="p-3 border-t border-violet-100 dark:border-violet-900/40 bg-white dark:bg-card flex items-center gap-2"
                    >
                      <div className="relative flex-1">
                        <Input
                          value={chatInput}
                          maxLength={1000}
                          onChange={(e) => handleChatInputChange(e.target.value)}
                          placeholder="Mensagem para o grupo (digite @ para mencionar)…"
                          className="pr-12 rounded-full h-11 bg-violet-50/50 dark:bg-background border-violet-200/70 text-xs"
                          disabled={sendingMessage}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setChatInput((prev) => (prev.endsWith(' ') ? `${prev}@` : `${prev} @`))
                            setMentionQuery('')
                            const grpMembers = activeChatGroup.members || []
                            setMentionSuggestions(
                              users
                                .filter((u) => grpMembers.includes(u.id) && u.id !== user?.id)
                                .slice(0, 5),
                            )
                          }}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-violet-600 p-1 rounded-full transition"
                          title="Mencionar alguém (@)"
                        >
                          <AtSign className="h-4 w-4" />
                        </button>
                      </div>

                      <Button
                        type="submit"
                        disabled={!chatInput.trim() || sendingMessage}
                        className="gradient-button rounded-full h-11 w-11 p-0 shrink-0 shadow-md"
                        title="Enviar mensagem"
                      >
                        {sendingMessage ? (
                          <LoaderCircle className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                      </Button>
                    </form>
                  </div>
                )
              })()}
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal de Convidar Membro para Grupo Privado */}
      <Dialog
        open={Boolean(inviteModalGroup)}
        onOpenChange={(open) => {
          if (!open) {
            setInviteModalGroup(null)
            setSelectedInviteeId(null)
            setInviteeSearch('')
          }
        }}
      >
        <DialogContent className="rounded-[24px] border-violet-100 dark:border-violet-900 max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-black">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                <Lock className="h-4 w-4" />
              </span>
              Convidar Membro
            </DialogTitle>
            <DialogDescription>
              Selecione um membro da comunidade para convidá-lo ao grupo privado{' '}
              <strong>"{inviteModalGroup?.name}"</strong>. Ele receberá uma notificação in-app,
              notificação push e aviso por e-mail.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            <div>
              <label className="text-xs font-extrabold text-foreground mb-1 block">
                Buscar colega
              </label>
              <Input
                value={inviteeSearch}
                onChange={(e) => setInviteeSearch(e.target.value)}
                placeholder="Digite o nome do membro…"
                className="h-10 rounded-xl"
              />
            </div>

            <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
              {users
                .filter((u) => u.id !== user?.id)
                .filter((u) => !inviteModalGroup?.members?.includes(u.id))
                .filter((u) =>
                  inviteeSearch.trim()
                    ? u.name.toLowerCase().includes(inviteeSearch.toLowerCase())
                    : true,
                )
                .slice(0, 15)
                .map((member) => {
                  const isSelected = selectedInviteeId === member.id
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => setSelectedInviteeId(member.id)}
                      className={cn(
                        'w-full flex items-center justify-between p-2.5 rounded-xl text-left transition border',
                        isSelected
                          ? 'border-violet-500 bg-violet-50/80 dark:bg-violet-950/40 text-foreground'
                          : 'border-transparent hover:bg-violet-50/40 dark:hover:bg-white/5',
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <MemberAvatar user={member} size="sm" />
                        <div>
                          <strong className="block text-xs font-bold">{member.name}</strong>
                          <span className="text-[10px] text-muted-foreground">
                            Nv {member.level || 1} · {member.xp_total || 0} XP
                          </span>
                        </div>
                      </div>
                      {isSelected ? (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-600 text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      ) : (
                        <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400">
                          Selecionar
                        </span>
                      )}
                    </button>
                  )
                })}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-violet-100 dark:border-violet-900/40">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setInviteModalGroup(null)}
                className="rounded-full text-xs font-extrabold"
              >
                Cancelar
              </Button>
              <Button
                size="sm"
                disabled={!selectedInviteeId || sendingInvite}
                onClick={handleSendInvite}
                className="gradient-button rounded-full text-xs font-black px-4"
              >
                {sendingInvite && <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                Enviar Convite ✉️
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Edição do Grupo pelo Admin Master / Dono */}
      <Dialog
        open={Boolean(editingGroup)}
        onOpenChange={(open) => {
          if (!open) {
            setEditingGroup(null)
          }
        }}
      >
        <DialogContent className="rounded-[28px] border-violet-100 dark:border-violet-900 max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-600 text-white shadow-xs text-sm">
                <Edit2 className="h-4 w-4" />
              </span>
              <div>
                <span className="soft-badge text-[10px] font-black uppercase text-violet-700 dark:text-violet-300">
                  {editingStudyGroup && editingGroup?.owner === user?.id
                    ? 'Gestão Avançada · Dono do Grupo'
                    : 'Gestão Avançada · Admin Master'}
                </span>
                <DialogTitle className="text-lg font-black text-foreground">
                  Editar Dados do Grupo
                </DialogTitle>
              </div>
            </div>
            <DialogDescription className="text-xs text-muted-foreground pt-1">
              Altere nome, descrição, disciplina, limite de membros e visibilidade do grupo.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveGroupEdit} className="space-y-4 mt-2">
            <div>
              <label className="text-xs font-black text-foreground mb-1 block">Nome do Grupo</label>
              <Input
                value={editGroupName}
                onChange={(e) => setEditGroupName(e.target.value)}
                placeholder="Ex: Grupo de Estudos Redação"
                className="h-10 rounded-2xl text-xs"
                required
              />
            </div>

            <div>
              <label
                htmlFor="edit-group-description"
                className="text-xs font-black text-foreground mb-1 block"
              >
                Descrição do Grupo
              </label>
              <Textarea
                id="edit-group-description"
                value={editGroupDescription}
                onChange={(e) => setEditGroupDescription(e.target.value)}
                rows={3}
                placeholder="Objetivos e informações do grupo..."
                className="rounded-2xl text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="edit-group-topic"
                  className="text-xs font-black text-foreground mb-1 block"
                >
                  Disciplina / tema
                </label>
                <Input
                  id="edit-group-topic"
                  value={editGroupTopic}
                  onChange={(e) => setEditGroupTopic(e.target.value)}
                  placeholder="Ex: Redação, Matemática…"
                  className="h-10 rounded-2xl text-xs"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-group-max-members"
                  className="text-xs font-black text-foreground mb-1 block"
                >
                  Limite de membros
                </label>
                <Input
                  id="edit-group-max-members"
                  type="number"
                  inputMode="numeric"
                  min={2}
                  value={editGroupMaxMembers}
                  onChange={(e) => setEditGroupMaxMembers(e.target.value)}
                  placeholder="Sem limite"
                  className="h-10 rounded-2xl text-xs"
                />
                <p className="text-[10px] text-muted-foreground mt-1">
                  {editingGroup?.members?.length
                    ? `O grupo já tem ${editingGroup.members.length} membro${editingGroup.members.length === 1 ? '' : 's'}. O limite de membros não pode ser menor que o número atual.`
                    : 'Opcional — deixe vazio para sem limite (mínimo 2).'}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-4 dark:border-violet-900/60 dark:bg-white/[0.03] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-xl transition',
                      editGroupIsPrivate
                        ? 'bg-gradient-to-tr from-pink-600 to-rose-500 text-white'
                        : 'bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300',
                    )}
                  >
                    {editGroupIsPrivate ? (
                      <Lock className="h-4 w-4" />
                    ) : (
                      <Globe className="h-4 w-4" />
                    )}
                  </span>
                  <div>
                    <strong className="block text-xs font-black">
                      {editGroupIsPrivate ? 'Grupo Privado (Convite)' : 'Grupo Aberto (Público)'}
                    </strong>
                    <small className="text-[11px] text-muted-foreground">
                      {editGroupIsPrivate
                        ? 'Apenas membros autorizados ou convidados podem acessar o chat.'
                        : 'Livre acesso para qualquer usuário da comunidade.'}
                    </small>
                  </div>
                </div>
                <Switch checked={editGroupIsPrivate} onCheckedChange={setEditGroupIsPrivate} />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditingGroup(null)}
                className="rounded-full text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={savingGroupEdit}
                className="gradient-button rounded-full text-xs font-black px-5 shadow-sm"
              >
                {savingGroupEdit && <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                Salvar Alterações
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal de Exclusão do Grupo com Confirmação Digitada */}
      <Dialog
        open={Boolean(deletingGroup)}
        onOpenChange={(open) => {
          if (!open) {
            setDeletingGroup(null)
            setDeleteConfirmationInput('')
          }
        }}
      >
        <DialogContent className="rounded-[28px] border-rose-200 dark:border-rose-900/60 max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-600 text-white shadow-xs text-sm">
                <Trash2 className="h-4 w-4" />
              </span>
              <div>
                <span className="soft-badge text-[10px] font-black uppercase text-rose-700 dark:text-rose-300">
                  Zona de Perigo · Admin Master
                </span>
                <DialogTitle className="text-lg font-black text-foreground">
                  Excluir Grupo Permanentemente
                </DialogTitle>
              </div>
            </div>
            <DialogDescription className="text-xs text-muted-foreground pt-1">
              Esta ação removerá o grupo &quot;<strong>{deletingGroup?.name}</strong>&quot; e
              desvinculará suas mensagens.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            <div className="p-3 bg-rose-50 dark:bg-rose-950/30 rounded-2xl border border-rose-200 dark:border-rose-900/50 text-xs text-rose-800 dark:text-rose-300 space-y-1.5">
              <p className="font-bold">Confirmação obrigatória:</p>
              <p>Para confirmar a exclusão, digite exatamente o nome do grupo abaixo:</p>
              <p className="font-mono font-bold text-rose-900 dark:text-rose-200 bg-white/70 dark:bg-black/30 p-1.5 rounded-lg border">
                {deletingGroup?.name}
              </p>
            </div>

            <div>
              <Input
                value={deleteConfirmationInput}
                onChange={(e) => setDeleteConfirmationInput(e.target.value)}
                placeholder="Digite o nome do grupo aqui..."
                className="h-10 rounded-2xl text-xs font-semibold"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDeletingGroup(null)}
                className="rounded-full text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                disabled={
                  deletingGroupInProgress ||
                  deleteConfirmationInput.trim() !== deletingGroup?.name.trim()
                }
                onClick={handleConfirmDeleteGroup}
                className="rounded-full text-xs font-black px-5 bg-rose-600 hover:bg-rose-700 shadow-sm"
              >
                {deletingGroupInProgress && (
                  <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                )}
                Excluir Grupo
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Editar/Criar Anúncio Permanente do Grupo */}
      <Dialog
        open={Boolean(editingAnnouncementGroup)}
        onOpenChange={(open) => {
          if (!open) {
            setEditingAnnouncementGroup(null)
            setAnnouncementText('')
          }
        }}
      >
        <DialogContent className="rounded-[28px] border-violet-100 dark:border-violet-900 max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-pink-500 to-rose-500 text-white shadow-xs text-sm">
                📢
              </span>
              <div>
                <span className="soft-badge text-[10px] font-black uppercase">
                  Gestão do Grupo · Dono / Admin
                </span>
                <DialogTitle className="text-lg font-black text-foreground">
                  Anúncio Permanente do Grupo
                </DialogTitle>
              </div>
            </div>
            <DialogDescription className="text-xs text-muted-foreground pt-1">
              O anúncio permanente fica fixado em destaque no card do grupo e no topo do chat,
              visível para todos os membros mesmo fora da conversa.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-black text-foreground">
                  Texto do Anúncio (destaque roxo-rosa)
                </label>
                <span className="text-[10px] text-muted-foreground">
                  {announcementText.length}/500 caracteres
                </span>
              </div>
              <Textarea
                value={announcementText}
                onChange={(e) => setAnnouncementText(e.target.value)}
                maxLength={500}
                rows={4}
                placeholder="Ex.: 📢 Sejam bem-vindos! Encontros ao vivo todo sábado às 10h. Dúvidas sobre o cronograma postem aqui no chat!"
                className="rounded-2xl border-violet-200/80 bg-violet-50/30 text-xs leading-relaxed focus-visible:ring-violet-500 dark:border-violet-900 dark:bg-background"
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                Deixe em branco e clique em salvar caso deseje apenas remover o anúncio atual.
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-violet-100 dark:border-violet-900/40">
              {editingAnnouncementGroup?.pinned_announcement ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={savingAnnouncement}
                  onClick={() => {
                    setAnnouncementText('')
                  }}
                  className="rounded-full text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" />
                  Limpar Texto
                </Button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingAnnouncementGroup(null)}
                  className="rounded-full text-xs font-extrabold"
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={savingAnnouncement}
                  onClick={() => void handleSaveAnnouncement()}
                  className="gradient-button rounded-full text-xs font-black px-5 shadow-sm"
                >
                  {savingAnnouncement && (
                    <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  )}
                  {announcementText.trim() ? 'Salvar Anúncio 📢' : 'Remover Anúncio'}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Frente 1 — Modal de Agendar Encontro do Grupo */}
      <Dialog
        open={meetingModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            setMeetingModalOpen(false)
          }
        }}
      >
        <DialogContent className="rounded-[24px] border-violet-100 dark:border-violet-900 max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-black">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                <CalendarPlus className="h-4 w-4" />
              </span>
              Agendar Encontro
            </DialogTitle>
            <DialogDescription>
              Programe um encontro de estudo do grupo <strong>"{activeChatGroup?.name}"</strong>. A
              agenda aparece para todos os membros no chat do grupo.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault()
              void handleSaveMeeting()
            }}
            className="space-y-4 mt-2"
          >
            <div>
              <label
                htmlFor="meeting-title"
                className="mb-1 block text-xs font-black text-foreground"
              >
                Título
              </label>
              <Input
                id="meeting-title"
                value={meetingTitle}
                onChange={(e) => setMeetingTitle(e.target.value)}
                placeholder="Ex: Revisão de Redação — Nota 1000"
                className="h-10 rounded-2xl text-xs"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="meeting-scheduled-at"
                  className="mb-1 block text-xs font-black text-foreground"
                >
                  Data / Hora
                </label>
                <Input
                  id="meeting-scheduled-at"
                  type="datetime-local"
                  value={meetingScheduledAt}
                  onChange={(e) => setMeetingScheduledAt(e.target.value)}
                  className="h-10 rounded-2xl text-xs"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="meeting-location"
                  className="mb-1 block text-xs font-black text-foreground"
                >
                  Local
                </label>
                <Input
                  id="meeting-location"
                  value={meetingLocation}
                  onChange={(e) => setMeetingLocation(e.target.value)}
                  placeholder="Ex: Meet do grupo ou Presencial"
                  className="h-10 rounded-2xl text-xs"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="meeting-description"
                className="mb-1 block text-xs font-black text-foreground"
              >
                Descrição
              </label>
              <Textarea
                id="meeting-description"
                value={meetingDescription}
                onChange={(e) => setMeetingDescription(e.target.value)}
                rows={3}
                placeholder="O que será estudado, materiais, combinados…"
                className="rounded-2xl text-xs"
              />
            </div>

            <div className="flex items-center justify-end gap-2 border-t pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setMeetingModalOpen(false)}
                className="rounded-full text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={savingMeeting}
                className="gradient-button rounded-full px-5 text-xs font-black"
              >
                {savingMeeting && <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                Agendar Encontro
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
