import { useState, useEffect } from 'react'
import {
  Code2,
  Layers,
  Linkedin,
  Calendar as CalendarIcon,
  Github,
  Download,
  FileSpreadsheet,
  Presentation,
  ExternalLink,
  Trash2,
  Edit3,
  Copy,
  Check,
  LoaderCircle,
  Sparkles,
  Info,
  AlertCircle,
  FileText,
  FileDown,
  BookOpen,
  Award,
  RefreshCw,
  FolderArchive,
  Image as ImageIcon,
} from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useAuth } from '@/contexts/AuthContext'
import { useIsMobile } from '@/hooks/use-mobile'
import { downloadIcsFile, generateIcsContent } from '@/lib/calendarExport'
import { downloadCertificatePdf } from '@/lib/certificatePdf'
import pb from '@/lib/pocketbase/client'
import {
  createUserEmbed,
  deleteUserEmbed,
  listUserEmbeds,
  parseAndSanitizeUserEmbed,
  updateUserEmbed,
  type UserEmbedRecord,
  type UserEmbedType,
} from '@/services/community'
import type { CalendarUnifiedItem } from '@/types/community'

type ToolKey =
  | 'incorporar'
  | 'anki'
  | 'linkedin'
  | 'agenda'
  | 'github'
  | 'drive'
  | 'planilhas'
  | 'slides'

interface ToolCardDef {
  key: ToolKey
  title: string
  subtitle: string
  actionLabel: string
  badge: string
  badgeVariant?: 'default' | 'outline' | 'secondary'
  icon: React.ComponentType<{ className?: string }>
  gradient: string
  borderTone: string
}

const TOOLS_CONFIG: ToolCardDef[] = [
  {
    key: 'incorporar',
    title: 'Incorporar Mídias',
    subtitle: 'Salve vídeos, podcasts e widgets com preview 16:9 responsivo.',
    actionLabel: 'Gerenciar Embeds',
    badge: 'iFrame & Widgets',
    icon: Code2,
    gradient: 'from-purple-900/40 via-violet-900/30 to-indigo-950/40',
    borderTone: 'border-violet-500/40 hover:border-violet-400',
  },
  {
    key: 'anki',
    title: 'Exportar para Anki',
    subtitle: 'Gere baralho .txt / .csv para importação direta no Anki.',
    actionLabel: 'Exportar Flashcards',
    badge: 'Flashcards Reais',
    icon: Layers,
    gradient: 'from-pink-900/40 via-rose-900/30 to-purple-950/40',
    borderTone: 'border-pink-500/40 hover:border-pink-400',
  },
  {
    key: 'linkedin',
    title: 'Exportar para LinkedIn',
    subtitle: 'Copie texto pronto com conquistas e baixe o certificado em PDF.',
    actionLabel: 'Exportar Conquistas',
    badge: 'Post & Certificado',
    icon: Linkedin,
    gradient: 'from-sky-900/40 via-blue-900/30 to-indigo-950/40',
    borderTone: 'border-sky-500/40 hover:border-sky-400',
  },
  {
    key: 'agenda',
    title: 'Exportar para Agenda',
    subtitle: 'Baixe arquivo .ics com lives, workshops e datas de aulas.',
    actionLabel: 'Baixar .ICS',
    badge: 'Google / Apple Calendar',
    icon: CalendarIcon,
    gradient: 'from-amber-900/40 via-orange-900/30 to-yellow-950/40',
    borderTone: 'border-amber-500/40 hover:border-amber-400',
  },
  {
    key: 'github',
    title: 'Exportar para GitHub',
    subtitle: 'Baixe anotações e histórico de estudos como repositório .md.',
    actionLabel: 'Baixar Notas .MD',
    badge: 'Markdown de Estudos',
    icon: Github,
    gradient: 'from-slate-900/50 via-zinc-900/40 to-neutral-950/50',
    borderTone: 'border-zinc-500/40 hover:border-zinc-300',
  },
  {
    key: 'drive',
    title: 'Exportar para Drive',
    subtitle: 'Baixe backup JSON completo do seu perfil, XP, missões e posts.',
    actionLabel: 'Baixar Backup JSON',
    badge: 'Backup Completo',
    icon: Download,
    gradient: 'from-emerald-900/40 via-teal-900/30 to-green-950/40',
    borderTone: 'border-emerald-500/40 hover:border-emerald-400',
  },
  {
    key: 'planilhas',
    title: 'Exportar para Planilhas',
    subtitle: 'Planilha CSV do seu progresso, XP e aulas para Excel e Sheets.',
    actionLabel: 'Baixar CSV de Estudos',
    badge: 'Excel & Google Sheets',
    icon: FileSpreadsheet,
    gradient: 'from-green-900/40 via-emerald-900/30 to-teal-950/40',
    borderTone: 'border-green-500/40 hover:border-green-400',
  },
  {
    key: 'slides',
    title: 'Exportar para Slides',
    subtitle: 'Gere roteiro estruturado em Markdown (.md) para apresentações.',
    actionLabel: 'Baixar Roteiro .MD',
    badge: 'Roteiro de Aulas',
    icon: Presentation,
    gradient: 'from-fuchsia-900/40 via-purple-900/30 to-pink-950/40',
    borderTone: 'border-fuchsia-500/40 hover:border-fuchsia-400',
  },
]

export function AdvancedIntegrationsSection() {
  const { user } = useAuth()
  const isMobile = useIsMobile()

  // Modal / Sheet ativo
  const [activeTool, setActiveTool] = useState<ToolKey | null>(null)

  // 1. INCORPORAR (EMBEDS)
  const [embeds, setEmbeds] = useState<UserEmbedRecord[]>([])
  const [loadingEmbeds, setLoadingEmbeds] = useState(false)
  const [embedTitle, setEmbedTitle] = useState('')
  const [embedInput, setEmbedInput] = useState('')
  const [savingEmbed, setSavingEmbed] = useState(false)
  const [editingEmbedId, setEditingEmbedId] = useState<string | null>(null)
  const [embedToDelete, setEmbedToDelete] = useState<UserEmbedRecord | null>(null)
  const [deletingEmbed, setDeletingEmbed] = useState(false)

  // 2. ANKI
  const [exportingAnki, setExportingAnki] = useState(false)
  const [ankiStats, setAnkiStats] = useState<{ total: number; source: string }>({
    total: 0,
    source: '',
  })

  // 3. LINKEDIN
  const [copiedLinkedIn, setCopiedLinkedIn] = useState(false)
  const [downloadingCert, setDownloadingCert] = useState(false)
  const [latestCert, setLatestCert] = useState<any | null>(null)

  // 4. AGENDA
  const [downloadingAgenda, setDownloadingAgenda] = useState(false)
  const [agendaCount, setAgendaCount] = useState(0)

  // 5. GITHUB
  const [exportingGithub, setExportingGithub] = useState(false)

  // 6. DRIVE
  const [exportingDrive, setExportingDrive] = useState(false)

  // 7. PLANILHAS
  const [exportingSheets, setExportingSheets] = useState(false)

  // 8. SLIDES
  const [exportingSlides, setExportingSlides] = useState(false)

  // Carregar lista de embeds salvos no banco
  useEffect(() => {
    async function loadEmbeds() {
      if (!user?.id) return
      setLoadingEmbeds(true)
      try {
        const list = await listUserEmbeds()
        setEmbeds(list)
      } catch (err) {
        console.warn('Falha ao carregar embeds:', err)
      } finally {
        setLoadingEmbeds(false)
      }
    }
    void loadEmbeds()
  }, [user?.id])

  // Pré-carregar dados úteis para indicadores nos modais
  useEffect(() => {
    async function preloadStats() {
      if (!user?.id) return
      try {
        // Certificado mais recente
        const certList = await pb.collection('certificates').getFullList({
          filter: `user = "${user.id}"`,
          sort: '-created',
        })
        if (certList.length > 0) {
          setLatestCert(certList[0])
        }

        // Eventos
        const evList = await pb.collection('events').getFullList({
          sort: 'date',
        })
        setAgendaCount(evList.length)
      } catch (err) {
        console.warn('Erro ao pré-carregar dados:', err)
      }
    }
    void preloadStats()
  }, [user?.id])

  // =========================================================================
  // 1. INCORPORAR HANDLERS
  // =========================================================================
  const handleSaveEmbed = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!embedTitle.trim() || !embedInput.trim()) {
      toast.error('Informe o título e o link ou código do embed.')
      return
    }

    const parsed = parseAndSanitizeUserEmbed(embedInput)
    if (!parsed.valid || !parsed.url) {
      toast.error(parsed.error || 'Código ou URL de embed inválida.')
      return
    }

    setSavingEmbed(true)
    try {
      if (editingEmbedId) {
        const updated = await updateUserEmbed(editingEmbedId, {
          title: embedTitle.trim(),
          source_url: parsed.url,
          embed_type: parsed.embedType,
        })
        setEmbeds((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
        toast.success('Recurso incorporado atualizado com sucesso!')
        setEditingEmbedId(null)
      } else {
        const created = await createUserEmbed({
          title: embedTitle.trim(),
          source_url: parsed.url,
          embed_type: parsed.embedType,
        })
        setEmbeds((prev) => [created, ...prev])
        toast.success('Recurso incorporado e salvo no banco com sucesso!')
      }
      setEmbedTitle('')
      setEmbedInput('')
    } catch (err: any) {
      toast.error(err.message || 'Falha ao salvar embed no banco.')
    } finally {
      setSavingEmbed(false)
    }
  }

  const handleStartEditEmbed = (item: UserEmbedRecord) => {
    setEditingEmbedId(item.id)
    setEmbedTitle(item.title)
    setEmbedInput(item.source_url)
  }

  const handleCancelEditEmbed = () => {
    setEditingEmbedId(null)
    setEmbedTitle('')
    setEmbedInput('')
  }

  const handleConfirmDeleteEmbed = async () => {
    if (!embedToDelete) return
    setDeletingEmbed(true)
    try {
      await deleteUserEmbed(embedToDelete.id)
      setEmbeds((prev) => prev.filter((item) => item.id !== embedToDelete.id))
      toast.success('Recurso incorporado removido.')
      if (editingEmbedId === embedToDelete.id) {
        handleCancelEditEmbed()
      }
      setEmbedToDelete(null)
    } catch {
      toast.error('Não foi possível excluir o recurso.')
    } finally {
      setDeletingEmbed(false)
    }
  }

  // =========================================================================
  // 2. EXPORTAÇÃO ANKI
  // =========================================================================
  const handleExportAnki = async (format: 'txt' | 'csv') => {
    setExportingAnki(true)
    try {
      // 1. Tenta carregar da coleção user_flashcards
      const userDecks = await pb.collection('user_flashcards').getFullList({
        sort: '-created',
      })
      let flashcards: Array<{ front: string; back: string }> = []

      for (const d of userDecks as any[]) {
        if (Array.isArray(d.cards)) {
          for (const c of d.cards) {
            if (c.front && c.back) {
              flashcards.push({ front: String(c.front), back: String(c.back) })
            }
          }
        }
      }

      // 2. Se não tiver deck salvo em user_flashcards, deriva dos quiz_questions reais
      if (flashcards.length === 0) {
        const questions = await pb.collection('quiz_questions').getFullList({
          sort: 'order',
        })
        for (const q of questions as any[]) {
          const front = q.statement || ''
          const correctLetter = q.correct_option
          let correctText = ''
          if (Array.isArray(q.options)) {
            const opt = q.options.find((o: any) => o.id === correctLetter)
            if (opt) correctText = opt.text || ''
          }
          const back =
            [correctText ? `Resposta correta: ${correctText}` : '', q.explanation || '']
              .filter(Boolean)
              .join(' — ') || 'Sem explicação.'

          if (front) {
            flashcards.push({ front, back })
          }
        }
      }

      // 3. Se ainda estiver vazio, deriva das aulas concluídas do usuário
      if (flashcards.length === 0) {
        const progressList = await pb.collection('lesson_progress').getFullList({
          filter: user?.id ? `user = "${user.id}"` : undefined,
          expand: 'lesson',
        })
        for (const p of progressList as any[]) {
          const l = p.expand?.lesson
          if (l?.title) {
            flashcards.push({
              front: `Conceito estudado na aula: ${l.title} (${l.track || 'Geral'})`,
              back:
                l.description ||
                `Aula concluída com sucesso no Portal MudarCurso com duração de ${l.duration_minutes || 15} minutos.`,
            })
          }
        }
      }

      if (flashcards.length === 0) {
        toast.info(
          'Você ainda não possui flashcards ou histórico de estudos concluídos para exportar.',
        )
        return
      }

      setAnkiStats({ total: flashcards.length, source: 'Dados Reais' })

      if (format === 'csv') {
        const rows = flashcards.map((c) => {
          const safeFront = `"${c.front.replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`
          const safeBack = `"${c.back.replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`
          return `${safeFront};${safeBack}`
        })
        const csvContent = '\uFEFF' + rows.join('\r\n')
        downloadBlob(csvContent, 'text/csv;charset=utf-8;', 'mudarcurso-anki-estudos.csv')
      } else {
        const rows = flashcards.map((c) => {
          const safeFront = c.front.replace(/\t/g, ' ').replace(/\r?\n/g, ' ')
          const safeBack = c.back.replace(/\t/g, ' ').replace(/\r?\n/g, ' ')
          return `${safeFront}\t${safeBack}`
        })
        const txtContent = '#separator:tab\r\n#html:false\r\n' + rows.join('\r\n')
        downloadBlob(txtContent, 'text/plain;charset=utf-8;', 'mudarcurso-anki-estudos.txt')
      }

      toast.success(
        `Arquivo ${format.toUpperCase()} gerado com ${flashcards.length} cards reais! Pronto para importar no Anki.`,
      )
    } catch (err: any) {
      toast.error(err.message || 'Falha ao exportar flashcards para o Anki.')
    } finally {
      setExportingAnki(false)
    }
  }

  // =========================================================================
  // 3. EXPORTAÇÃO LINKEDIN
  // =========================================================================
  const buildLinkedInShareText = () => {
    const nome = user?.name || 'Aluno(a)'
    const xp = user?.xp_total || 0
    const nivel = user?.level || 1
    const ofensiva = user?.streak || 0
    const cert = latestCert

    const certText = cert
      ? `Acabei de conquistar o certificado oficial em ${cert.track} (${cert.duration_hours || 24}h) - Autenticidade: ${cert.code}.`
      : 'Estou avançando na minha formação profissional prática na plataforma.'

    return `🚀 Orgulho em compartilhar minha evolução profissional na Comunidade MudarCurso!

${certText}
Atualmente estou no Nível ${nivel} com mais de ${xp} XP acumulados e ${ofensiva} dias de ofensiva contínua em projetos e exercícios práticos.

A formação pelo Método Conectinove conecta fundamentos essenciais a ferramentas de alta demanda no mercado.

Conheça a plataforma: https://www.mudarcurso.com.br

#MudarCurso #EducacaoPratica #Conectinove #Carreira #Tecnologia #AprendizadoContinuo`
  }

  const handleCopyLinkedInText = async () => {
    try {
      await navigator.clipboard.writeText(buildLinkedInShareText())
      setCopiedLinkedIn(true)
      setTimeout(() => setCopiedLinkedIn(false), 2500)
      toast.success('Texto pronto copiado! Cole na sua publicação do LinkedIn.')
    } catch {
      toast.error('Falha ao copiar texto.')
    }
  }

  const handleDownloadCertificateImage = async () => {
    if (!latestCert) {
      toast.info('Você ainda não possui certificados emitidos para baixar.')
      return
    }
    setDownloadingCert(true)
    try {
      await downloadCertificatePdf({
        userName: latestCert.user_name || user?.name || 'Aluno MudarCurso',
        track: latestCert.track || 'Informática',
        hours: latestCert.duration_hours || 24,
        lessonsCount: latestCert.lessons_count || 10,
        issueDate: new Date(latestCert.issued_at || latestCert.created).toLocaleDateString('pt-BR'),
        verificationCode: latestCert.code || 'MC-CERT',
      })
      toast.success('Certificado oficial baixado com sucesso!')
    } catch (err: any) {
      toast.error('Não foi possível gerar o certificado.')
    } finally {
      setDownloadingCert(false)
    }
  }

  // =========================================================================
  // 4. EXPORTAÇÃO AGENDA (.ICS)
  // =========================================================================
  const handleDownloadAgenda = async () => {
    setDownloadingAgenda(true)
    try {
      const events = await pb.collection('events').getFullList({
        sort: 'date',
      })

      // Também buscar aulas com data agendada
      const scheduledLessons = await pb.collection('class_lessons').getFullList({
        sort: 'scheduled_date',
      })

      const calendarItems: CalendarUnifiedItem[] = []

      for (const ev of events as any[]) {
        calendarItems.push({
          id: ev.id,
          title: ev.title,
          description: ev.description || 'Evento oficial da Comunidade MudarCurso',
          date: ev.date,
          type: 'event',
          targetUrl: '/comunidade/eventos',
          actionLabel: 'Ver evento',
          badgeText: ev.type || 'Live',
          badgeColor: '#a855f7',
        })
      }

      for (const l of scheduledLessons as any[]) {
        if (l.scheduled_date) {
          calendarItems.push({
            id: String(l.id),
            title: `Aula: ${l.title}`,
            description: l.summary || 'Aula programada no portal.',
            date: l.scheduled_date,
            type: 'event',
            targetUrl: '/comunidade/sala-de-aula',
            actionLabel: 'Assistir aula',
            badgeText: 'Aula',
            badgeColor: '#ec4899',
          })
        }
      }

      if (calendarItems.length === 0) {
        toast.info('Não há eventos ou aulas agendadas para exportar.')
        return
      }

      const ics = generateIcsContent(
        calendarItems,
        'Comunidade MudarCurso - Agenda Oficial de Eventos e Aulas',
      )
      downloadIcsFile('mudarcurso-agenda-oficial.ics', ics)
      toast.success('Arquivo .ics baixado! Importe no Google Agenda ou Apple Calendar.')
    } catch (err: any) {
      toast.error('Erro ao gerar arquivo da agenda.')
    } finally {
      setDownloadingAgenda(false)
    }
  }

  // =========================================================================
  // 5. EXPORTAÇÃO GITHUB (.MD REPOSITÓRIO)
  // =========================================================================
  const handleExportGithubMarkdown = async () => {
    setExportingGithub(true)
    try {
      const progress = await pb.collection('lesson_progress').getFullList({
        filter: user?.id ? `user = "${user.id}"` : undefined,
        expand: 'lesson',
        sort: '-updated',
      })

      const chats = await pb.collection('chat_messages').getFullList({
        filter: user?.id ? `user = "${user.id}"` : undefined,
        sort: '-created',
        limit: 50,
      })

      const goals = await pb.collection('monthly_goals').getFullList({
        filter: user?.id ? `user = "${user.id}"` : undefined,
      })

      if (progress.length === 0 && chats.length === 0 && goals.length === 0) {
        toast.info('Você ainda não tem anotações ou histórico de estudos para exportar.')
        return
      }

      const mdLines: string[] = [
        `# Repositório de Estudos — Comunidade MudarCurso`,
        ``,
        `> Registro de anotações, competências e aulas concluídas por **${user?.name || 'Estudante'}** (${user?.email || 'membro'}).`,
        `> Gerado em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}.`,
        ``,
        `## 📊 Sumário de Desempenho`,
        `- **Nível:** ${user?.level || 1}`,
        `- **XP Total:** ${user?.xp_total || 0}`,
        `- **Ofensiva:** ${user?.streak || 0} dias consecutivos`,
        `- **Aulas Concluídas:** ${progress.filter((p: any) => p.status === 'concluida').length}`,
        ``,
        `## 🎯 Metas & Objetivos`,
      ]

      if (goals.length > 0) {
        for (const g of goals as any[]) {
          mdLines.push(
            `- [${g.completed ? 'x' : ' '}] **${g.title}** (${g.current}/${g.target} ${g.unit || ''}) — *${g.description || ''}*`,
          )
        }
      } else {
        mdLines.push(`_Nenhuma meta registrada._`)
      }

      mdLines.push(``, `## 📚 Histórico de Aulas & Laboratórios`)
      if (progress.length > 0) {
        for (const p of progress as any[]) {
          const l = p.expand?.lesson
          const status =
            p.status === 'concluida'
              ? 'Concluída ✅'
              : p.status === 'em_andamento'
                ? 'Em Andamento ⏳'
                : 'Pendente'
          const dateStr = p.completed_at
            ? new Date(p.completed_at).toLocaleDateString('pt-BR')
            : new Date(p.created).toLocaleDateString('pt-BR')
          mdLines.push(
            `### ${l?.title || 'Aula'} (${l?.track || 'Trilha Geral'})`,
            `- **Status:** ${status}`,
            `- **Data:** ${dateStr}`,
            `- **Duração estimada:** ${l?.duration_minutes || 15} minutos`,
            `- **Descrição / Tópicos:** ${l?.description || 'Conteúdo prático abordado na Sala de Aula.'}`,
            ``,
          )
        }
      } else {
        mdLines.push(`_Nenhuma aula iniciada até o momento._`)
      }

      if (chats.length > 0) {
        mdLines.push(
          `## 💬 Perguntas & Anotações com Assistente IA`,
          `As seguintes dúvidas foram consultadas durante o aprendizado:`,
          ``,
        )
        for (const c of chats as any[]) {
          mdLines.push(
            `**${c.role === 'user' ? '❓ Pergunta do Aluno' : '💡 Resposta'}** (${new Date(c.created).toLocaleDateString('pt-BR')}):`,
            `${c.content}`,
            ``,
          )
        }
      }

      const mdContent = mdLines.join('\n')
      downloadBlob(
        mdContent,
        'text/markdown;charset=utf-8;',
        `estudos-mudarcurso-${(user?.name || 'aluno').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`,
      )

      toast.success(
        'Arquivo .md de estudos baixado com sucesso! Pronto para subir no seu GitHub como README ou wiki.',
      )
    } catch (err: any) {
      toast.error('Falha ao exportar notas para GitHub.')
    } finally {
      setExportingGithub(false)
    }
  }

  // =========================================================================
  // 6. EXPORTAÇÃO DRIVE (BACKUP JSON COMPLETO)
  // =========================================================================
  const handleExportDriveJson = async () => {
    setExportingDrive(true)
    try {
      if (!user?.id) {
        toast.error('Usuário não identificado.')
        return
      }

      const [progress, missions, posts, myEmbeds, achievements, certs] = await Promise.all([
        pb.collection('lesson_progress').getFullList({
          filter: `user = "${user.id}"`,
          expand: 'lesson',
        }),
        pb.collection('missions').getFullList({
          filter: `user = "${user.id}"`,
        }),
        pb.collection('posts').getFullList({
          filter: `author = "${user.id}"`,
        }),
        pb.collection('user_embeds').getFullList({
          filter: `user = "${user.id}"`,
        }),
        pb.collection('achievements').getFullList({
          filter: `user = "${user.id}"`,
        }),
        pb.collection('certificates').getFullList({
          filter: `user = "${user.id}"`,
        }),
      ])

      const backupData = {
        exportDate: new Date().toISOString(),
        portal: 'Portal Comunidade MudarCurso',
        version: '1.0.0',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          level: user.level,
          streak: user.streak,
          xp_total: user.xp_total,
          xp_month: user.xp_month,
          referral_code: user.referral_code,
          created: user.created,
        },
        certificates: certs.map((c: any) => ({
          code: c.code,
          track: c.track,
          hours: c.duration_hours,
          lessons_count: c.lessons_count,
          issued_at: c.issued_at || c.created,
        })),
        achievements: achievements.map((a: any) => ({
          key: a.key,
          label: a.label,
          xp_reward: a.xp_reward,
          unlocked_at: a.unlocked_at,
        })),
        missions: missions.map((m: any) => ({
          title: m.title,
          progress: m.progress,
          target: m.target,
          xp_reward: m.xp_reward,
          done: m.done,
        })),
        posts: posts.map((p: any) => ({
          title: p.title,
          content: p.content,
          created: p.created,
          likes_count: p.likes_count,
        })),
        embeds: myEmbeds.map((e: any) => ({
          title: e.title,
          source_url: e.source_url,
          embed_type: e.embed_type,
          created: e.created,
        })),
        lessonProgress: progress.map((pr: any) => ({
          lessonTitle: pr.expand?.lesson?.title,
          track: pr.expand?.lesson?.track,
          status: pr.status,
          completed_at: pr.completed_at,
        })),
      }

      const jsonStr = JSON.stringify(backupData, null, 2)
      downloadBlob(
        jsonStr,
        'application/json;charset=utf-8;',
        `backup-mudarcurso-${(user.name || 'usuario').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${new Date().toISOString().slice(0, 10)}.json`,
      )

      toast.success('Backup JSON gerado com sucesso! Salve o arquivo na sua pasta do Google Drive.')
    } catch (err: any) {
      toast.error('Falha ao gerar backup JSON do usuário.')
    } finally {
      setExportingDrive(false)
    }
  }

  // =========================================================================
  // 7. EXPORTAÇÃO PLANILHAS (CSV PARA EXCEL / GOOGLE SHEETS)
  // =========================================================================
  const handleExportSpreadsheetCsv = async () => {
    setExportingSheets(true)
    try {
      const lessons = await pb.collection('classroom_lessons').getFullList({
        sort: 'order',
      })
      const progress = await pb.collection('lesson_progress').getFullList({
        filter: user?.id ? `user = "${user.id}"` : undefined,
      })

      if (progress.length === 0 && lessons.length === 0) {
        toast.info('Nenhuma aula cadastrada para exportação.')
        return
      }

      const progressMap = new Map<string, any>()
      for (const p of progress as any[]) {
        progressMap.set(p.lesson, p)
      }

      const rows: string[] = [
        [
          'Aluno',
          'Curso / Trilha',
          'Ordem',
          'Título da Aula',
          'Duração Estimada (min)',
          'Status',
          'Data de Conclusão',
          'XP Geral do Aluno',
          'Ofensiva (Dias)',
        ]
          .map((c) => `"${c}"`)
          .join(';'),
      ]

      for (const l of lessons as any[]) {
        const prog = progressMap.get(l.id)
        const isDone = prog?.status === 'concluida'
        const doneDate = prog?.completed_at
          ? new Date(prog.completed_at).toLocaleDateString('pt-BR')
          : prog?.created
            ? new Date(prog.created).toLocaleDateString('pt-BR')
            : '-'

        const row = [
          user?.name || 'Aluno',
          l.track || 'Geral',
          String(l.order || 1),
          l.title || '',
          String(l.duration_minutes || 15),
          isDone ? 'Concluída' : prog?.status === 'em_andamento' ? 'Em Andamento' : 'Não Iniciada',
          doneDate,
          String(user?.xp_total || 0),
          String(user?.streak || 0),
        ]
        rows.push(row.map((item) => `"${item.replace(/"/g, '""')}"`).join(';'))
      }

      const csvContent = '\uFEFF' + rows.join('\r\n')
      downloadBlob(
        csvContent,
        'text/csv;charset=utf-8;',
        `progresso-mudarcurso-${(user?.name || 'aluno').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`,
      )

      toast.success(
        'Planilha CSV baixada! Você pode abrir diretamente no Excel ou subir no Google Sheets.',
      )
    } catch (err: any) {
      toast.error('Erro ao gerar planilha de progresso.')
    } finally {
      setExportingSheets(false)
    }
  }

  // =========================================================================
  // 8. EXPORTAÇÃO SLIDES (.MD ROTEIRO)
  // =========================================================================
  const handleExportSlidesMarkdown = async () => {
    setExportingSlides(true)
    try {
      // Buscar aulas reais do banco
      const lessons = await pb.collection('classroom_lessons').getFullList({
        sort: 'order',
      })
      const progress = await pb.collection('lesson_progress').getFullList({
        filter: user?.id ? `user = "${user.id}"` : undefined,
      })

      const completedIds = new Set(
        progress.filter((p: any) => p.status === 'concluida').map((p: any) => p.lesson),
      )
      const targetLessons = lessons.filter((l) => completedIds.has(l.id))

      const lessonList = targetLessons.length > 0 ? targetLessons : lessons.slice(0, 10)

      if (lessonList.length === 0) {
        toast.info('Nenhuma aula disponível para montar roteiro de slides.')
        return
      }

      const lines: string[] = [
        `---`,
        `marp: true`,
        `theme: default`,
        `paginate: true`,
        `header: "Comunidade MudarCurso · Roteiro de Estudos"`,
        `footer: "Apresentação elaborada por ${user?.name || 'Estudante'}"`,
        `---`,
        ``,
        `# Roteiro Executivo de Apresentação`,
        `## Síntese de Aulas & Competências Adquiridas`,
        `**Apresentador:** ${user?.name || 'Membro da Comunidade'}  `,
        `**Data:** ${new Date().toLocaleDateString('pt-BR')}  `,
        `**Plataforma:** Portal MudarCurso — Método Conectinove  `,
        ``,
        `---`,
        ``,
        `# Sumário Executivo`,
        `- Panorama das aulas concluídas na formação`,
        `- Principais competências e ferramentas práticas`,
        `- Próximos passos e metas de qualificação profissional`,
        ``,
      ]

      lessonList.forEach((l: any, idx) => {
        lines.push(
          `---`,
          ``,
          `# Slide ${idx + 1}: ${l.title}`,
          `### Trilha: ${l.track || 'Informática Prática'} · Duração: ${l.duration_minutes || 15} min`,
          ``,
          `#### Objetivos e Aplicação:`,
          `- ${l.description || 'Conceitos fundamentais aplicados com foco no mercado de trabalho.'}`,
          `- Fixação com exercícios práticos e simulados na Sala de Aula.`,
          `- Status de aproveitamento: ${completedIds.has(l.id) ? 'Concluído pelo aluno ✅' : 'Tópico de referência 📘'}`,
          ``,
        )
      })

      lines.push(
        `---`,
        ``,
        `# Conclusão & Próximos Desafios`,
        `- Total de aulas no ciclo: ${lessonList.length}`,
        `- Nível do aluno: Nível ${user?.level || 1} (${user?.xp_total || 0} XP)`,
        `- Continue praticando em: https://www.mudarcurso.com.br`,
        ``,
      )

      const mdContent = lines.join('\n')
      downloadBlob(
        mdContent,
        'text/markdown;charset=utf-8;',
        `roteiro-slides-${(user?.name || 'aluno').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`,
      )

      toast.success(
        'Roteiro de slides em Markdown (.md) baixado com sucesso! Compatível com Marp, Notion e Google Slides.',
      )
    } catch (err: any) {
      toast.error('Erro ao gerar roteiro de slides.')
    } finally {
      setExportingSlides(false)
    }
  }

  // Utilitário de download de Blob no cliente
  function downloadBlob(content: string, mime: string, filename: string) {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  // Render do modal ou sheet dependendo do dispositivo
  const renderToolModal = () => {
    if (!activeTool) return null

    const currentToolDef = TOOLS_CONFIG.find((t) => t.key === activeTool)
    if (!currentToolDef) return null

    const modalBody = (
      <div className="space-y-5 py-2">
        {/* Aviso de Não Conexão Externa / Exportação Segura */}
        <div className="rounded-2xl border border-violet-500/30 bg-violet-950/30 p-3.5 flex items-start gap-3">
          <Info className="h-4 w-4 text-violet-400 shrink-0 mt-0.5" />
          <p className="text-xs text-violet-200/90 leading-relaxed">
            <strong>Exportação Direta:</strong> Operação realizada no seu navegador a partir dos
            seus dados reais no banco de dados. Sem necessidade de logins externos ou permissões de
            terceiros.
          </p>
        </div>

        {/* 1. INCORPORAR */}
        {activeTool === 'incorporar' && (
          <div className="space-y-5">
            <form
              onSubmit={handleSaveEmbed}
              className="space-y-4 rounded-2xl border border-border/80 bg-card/60 p-4"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase tracking-wider text-foreground">
                  {editingEmbedId ? 'Editar Recurso Incorporado' : 'Novo Recurso para Incorporar'}
                </h4>
                {editingEmbedId && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleCancelEditEmbed}
                    className="h-7 text-xs text-muted-foreground hover:text-foreground"
                  >
                    Cancelar Edição
                  </Button>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="embed-title" className="text-xs font-bold text-foreground">
                  Título do Recurso
                </Label>
                <Input
                  id="embed-title"
                  value={embedTitle}
                  onChange={(e) => setEmbedTitle(e.target.value)}
                  placeholder="Ex: Aula de Reforço no YouTube ou Playlist Spotify"
                  className="rounded-xl text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="embed-url" className="text-xs font-bold text-foreground">
                  URL ou Código do Embed (&lt;iframe...&gt;)
                </Label>
                <Textarea
                  id="embed-url"
                  rows={3}
                  value={embedInput}
                  onChange={(e) => setEmbedInput(e.target.value)}
                  placeholder='https://www.youtube.com/watch?v=... ou <iframe src="https://..."></iframe>'
                  className="rounded-xl text-xs font-mono resize-y"
                />
                <span className="text-[11px] text-muted-foreground block">
                  Formatos aceitos: links públicos do YouTube, Vimeo, Spotify, Google Drive ou tag
                  &lt;iframe src=&quot;https://...&quot;&gt;.
                </span>
              </div>

              <div className="flex justify-end pt-1">
                <Button
                  type="submit"
                  disabled={savingEmbed}
                  className="gradient-button text-xs font-black h-9 px-5 rounded-xl"
                >
                  {savingEmbed ? (
                    <>
                      <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Salvando…
                    </>
                  ) : editingEmbedId ? (
                    'Atualizar Embed'
                  ) : (
                    'Salvar e Incorporar'
                  )}
                </Button>
              </div>
            </form>

            {/* Painel "Meus Recursos Incorporados" */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                  Meus Recursos Incorporados ({embeds.length})
                </h4>
                {loadingEmbeds && (
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin text-purple-400" />
                )}
              </div>

              {embeds.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border/80 p-8 text-center space-y-2">
                  <Code2 className="mx-auto h-8 w-8 text-muted-foreground/60" />
                  <p className="text-xs font-bold text-foreground">Nenhum recurso incorporado</p>
                  <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
                    Use o formulário acima para adicionar vídeos do YouTube, podcasts ou documentos
                    públicos ao seu painel.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {embeds.map((emb) => (
                    <div
                      key={emb.id}
                      className="rounded-2xl border border-border/80 bg-card/60 p-4 space-y-3 shadow-xs"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-border/40">
                        <div className="min-w-0">
                          <strong className="text-xs font-black text-foreground block truncate">
                            {emb.title}
                          </strong>
                          <span className="text-[10px] text-muted-foreground">
                            Tipo:{' '}
                            <Badge
                              variant="outline"
                              className="text-[9px] px-1.5 py-0 capitalize font-mono"
                            >
                              {emb.embed_type}
                            </Badge>{' '}
                            · Adicionado em {new Date(emb.created).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 self-end sm:self-auto">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleStartEditEmbed(emb)}
                            className="h-7 px-2.5 rounded-lg text-xs font-bold gap-1"
                          >
                            <Edit3 className="h-3 w-3" />
                            Editar
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEmbedToDelete(emb)}
                            className="h-7 px-2.5 rounded-lg text-xs font-bold text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 gap-1"
                          >
                            <Trash2 className="h-3 w-3" />
                            Excluir
                          </Button>
                        </div>
                      </div>

                      {/* Preview em Iframe Responsivo 16:9 */}
                      <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-black/40 border border-border/60">
                        <iframe
                          src={emb.source_url}
                          title={emb.title}
                          className="w-full h-full border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          loading="lazy"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. ANKI */}
        {activeTool === 'anki' && (
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Exporta seus cartões de estudo e questões de simulados resolvidos para arquivos{' '}
              <strong>.txt</strong> (tabulado) e <strong>.csv</strong> configurados no formato
              padrão do Anki (frente e verso).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <Button
                onClick={() => handleExportAnki('txt')}
                disabled={exportingAnki}
                className="gradient-button rounded-xl text-xs font-black h-11"
              >
                {exportingAnki ? (
                  <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileText className="mr-1.5 h-4 w-4" />
                )}
                Baixar Anki .TXT (Tabulado)
              </Button>
              <Button
                variant="outline"
                onClick={() => handleExportAnki('csv')}
                disabled={exportingAnki}
                className="rounded-xl text-xs font-black h-11 border-purple-400/50 hover:bg-purple-950/30"
              >
                {exportingAnki ? (
                  <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileSpreadsheet className="mr-1.5 h-4 w-4" />
                )}
                Baixar Anki .CSV
              </Button>
            </div>
            <div className="rounded-xl bg-card/60 p-3 text-[11px] text-muted-foreground space-y-1 border border-border/60">
              <strong>Como importar no Anki:</strong>
              <p>
                1. Abra o Anki no seu computador ou celular.
                <br />
                2. Clique em <em>Arquivo → Importar</em> e selecione o arquivo baixado.
                <br />
                3. Deixe o separador como <strong>Tabulação</strong> (para .txt) ou{' '}
                <strong>Ponto e vírgula</strong> (para .csv).
              </p>
            </div>
          </div>
        )}

        {/* 3. LINKEDIN */}
        {activeTool === 'linkedin' && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-foreground">
                  Texto pronto para publicação no LinkedIn
                </Label>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCopyLinkedInText}
                  className="h-7 text-xs font-bold rounded-lg gap-1"
                >
                  {copiedLinkedIn ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  {copiedLinkedIn ? 'Copiado!' : 'Copiar Texto'}
                </Button>
              </div>
              <Textarea
                readOnly
                rows={7}
                value={buildLinkedInShareText()}
                className="rounded-xl text-xs font-sans bg-card/60 leading-relaxed resize-none"
              />
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
              <Button
                onClick={handleDownloadCertificateImage}
                disabled={downloadingCert}
                variant="outline"
                className="flex-1 rounded-xl text-xs font-black h-10 border-sky-400/50 hover:bg-sky-950/30"
              >
                {downloadingCert ? (
                  <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Award className="mr-1.5 h-4 w-4 text-sky-400" />
                )}
                {latestCert ? 'Baixar Certificado Oficial' : 'Baixar Conquistas'}
              </Button>

              <Button
                asChild
                className="flex-1 bg-[#0077b5] hover:bg-[#006097] text-white rounded-xl text-xs font-black h-10"
              >
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent('https://www.mudarcurso.com.br')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="mr-1.5 h-4 w-4" />
                  Abrir LinkedIn para Postar
                </a>
              </Button>
            </div>
          </div>
        )}

        {/* 4. AGENDA */}
        {activeTool === 'agenda' && (
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Exporte todos os eventos da comunidade ({agendaCount} itens registrados), datas de
              workshops e aulas ao vivo em arquivo universal <strong>.ics</strong> (RFC 5545).
            </p>
            <div className="rounded-xl bg-card/60 p-4 border border-border/60 space-y-2">
              <span className="text-xs font-black text-amber-400 block">
                Sincronização Fácil com um Clique
              </span>
              <p className="text-[11px] text-muted-foreground">
                Ao abrir o arquivo .ics, o Google Calendar, Apple Calendar ou Outlook adicionam
                automaticamente os lembretes com link da sala de aula e horários oficiais.
              </p>
            </div>
            <Button
              onClick={handleDownloadAgenda}
              disabled={downloadingAgenda}
              className="gradient-button w-full rounded-xl text-xs font-black h-11"
            >
              {downloadingAgenda ? (
                <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="mr-1.5 h-4 w-4" />
              )}
              Baixar Arquivo .ICS da Agenda
            </Button>
          </div>
        )}

        {/* 5. GITHUB */}
        {activeTool === 'github' && (
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Baixe um arquivo <strong>.md (Markdown)</strong> estruturado com seu diário de bordo,
              metas, aulas concluídas e anotações. Perfeito para servir como <code>README.md</code>{' '}
              ou documentação no seu repositório de estudos no GitHub.
            </p>
            <div className="rounded-xl bg-card/60 p-3.5 border border-border/60 text-xs font-mono text-muted-foreground space-y-1">
              <span className="text-[10px] uppercase font-black tracking-wider text-purple-400 block">
                Estrutura Gerada:
              </span>
              <p>
                # Repositório de Estudos — MudarCurso
                <br />
                ## 📊 Sumário de Desempenho (XP, Nível, Ofensiva)
                <br />
                ## 🎯 Metas & Objetivos Concluídos
                <br />
                ## 📚 Histórico de Aulas & Laboratórios Realizados
                <br />
                ## 💬 Dúvidas e Consultas Pedagógicas
              </p>
            </div>
            <Button
              onClick={handleExportGithubMarkdown}
              disabled={exportingGithub}
              className="gradient-button w-full rounded-xl text-xs font-black h-11"
            >
              {exportingGithub ? (
                <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileDown className="mr-1.5 h-4 w-4" />
              )}
              Baixar Repositório de Estudos (.md)
            </Button>
          </div>
        )}

        {/* 6. DRIVE */}
        {activeTool === 'drive' && (
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Faça o download de um <strong>backup JSON completo</strong> de todos os seus dados no
              portal: perfil, XP, ofensiva, certificados autenticados, missões cumpridas, posts e
              recursos incorporados.
            </p>
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3.5 space-y-1 text-xs text-emerald-200">
              <strong className="block font-black">Segurança e Portabilidade:</strong>
              <p className="text-[11px] text-emerald-300/80">
                O arquivo gerado é um backup puro sem dependências. Você pode subir diretamente no
                seu Google Drive para guardar o histórico da sua jornada.
              </p>
            </div>
            <Button
              onClick={handleExportDriveJson}
              disabled={exportingDrive}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black h-11"
            >
              {exportingDrive ? (
                <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="mr-1.5 h-4 w-4" />
              )}
              Baixar Backup JSON Completo
            </Button>
          </div>
        )}

        {/* 7. PLANILHAS */}
        {activeTool === 'planilhas' && (
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Gere um arquivo tabulado <strong>.csv</strong> codificado em UTF-8 com BOM, pronto
              para abrir direto no Microsoft Excel, LibreOffice Calc ou subir no Google Planilhas.
            </p>
            <div className="rounded-xl bg-card/60 p-3.5 border border-border/60 text-xs text-muted-foreground space-y-1">
              <strong className="text-foreground block">Colunas Incluídas:</strong>
              <p className="text-[11px]">
                Aluno · Trilha/Curso · Ordem · Título da Aula · Duração em Minutos · Status
                (Concluída/Em Andamento) · Data de Conclusão · XP Total · Dias de Ofensiva.
              </p>
            </div>
            <Button
              onClick={handleExportSpreadsheetCsv}
              disabled={exportingSheets}
              className="w-full bg-green-600 hover:bg-green-500 text-white rounded-xl text-xs font-black h-11"
            >
              {exportingSheets ? (
                <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileSpreadsheet className="mr-1.5 h-4 w-4" />
              )}
              Baixar Planilha CSV de Progresso
            </Button>
          </div>
        )}

        {/* 8. SLIDES */}
        {activeTool === 'slides' && (
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Gere um arquivo <strong>.md (Markdown estruturado para Slides)</strong> contendo o
              roteiro executivo completo das aulas concluídas, tópicos principais e sumário pronto
              para apresentação.
            </p>
            <div className="rounded-xl bg-card/60 p-3.5 border border-border/60 text-xs text-muted-foreground space-y-1">
              <strong className="text-foreground block">Compatibilidade Nativa:</strong>
              <p className="text-[11px]">
                Inclui cabeçalhos <code>marp: true</code> prontos para converter direto em slides no
                VSCode, Marp for Slides ou importar no Google Apresentações.
              </p>
            </div>
            <Button
              onClick={handleExportSlidesMarkdown}
              disabled={exportingSlides}
              className="gradient-button w-full rounded-xl text-xs font-black h-11"
            >
              {exportingSlides ? (
                <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Presentation className="mr-1.5 h-4 w-4" />
              )}
              Baixar Roteiro de Slides (.md)
            </Button>
          </div>
        )}
      </div>
    )

    // Se for mobile, exibe em Sheet de tela cheia (padrão 0.0.142)
    if (isMobile) {
      return (
        <Sheet open={Boolean(activeTool)} onOpenChange={(open) => !open && setActiveTool(null)}>
          <SheetContent
            side="bottom"
            className="h-[95vh] rounded-t-3xl border-t border-violet-500/40 bg-[#0F0B1F] p-5 overflow-y-auto text-card-foreground"
          >
            <SheetHeader className="text-left pb-3 border-b border-border/40">
              <div className="flex items-center gap-2">
                <currentToolDef.icon className="h-5 w-5 text-purple-400" />
                <SheetTitle className="text-base font-black text-white">
                  {currentToolDef.title}
                </SheetTitle>
              </div>
              <SheetDescription className="text-xs text-muted-foreground">
                {currentToolDef.subtitle}
              </SheetDescription>
            </SheetHeader>
            {modalBody}
            <SheetFooter className="pt-3 border-t border-border/40">
              <Button
                variant="outline"
                onClick={() => setActiveTool(null)}
                className="w-full rounded-xl text-xs font-bold"
              >
                Fechar
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      )
    }

    // No desktop, exibe em Dialog modal centralizado
    return (
      <Dialog open={Boolean(activeTool)} onOpenChange={(open) => !open && setActiveTool(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-violet-500/40 bg-[#0F0B1F] text-card-foreground p-6 shadow-2xl">
          <DialogHeader className="pb-3 border-b border-border/40">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-purple-950/60 border border-purple-800/40">
                <currentToolDef.icon className="h-5 w-5 text-purple-400" />
              </div>
              <div>
                <DialogTitle className="text-base font-black text-white">
                  {currentToolDef.title}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  {currentToolDef.subtitle}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          {modalBody}
          <DialogFooter className="pt-3 border-t border-border/40">
            <Button
              variant="outline"
              onClick={() => setActiveTool(null)}
              className="rounded-xl text-xs font-bold"
            >
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho da Seção */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/60">
        <div>
          <h3 className="text-lg font-black text-foreground flex items-center gap-2 font-['Archivo_Black',sans-serif]">
            <Sparkles className="h-5 w-5 text-pink-500" />
            Integrações Avançadas & Recursos de Exportação
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Exporte arquivos gerados no navegador a partir dos seus dados reais ou incorpore mídias
            e widgets externos.
          </p>
        </div>
        <Badge
          variant="outline"
          className="border-violet-500/50 bg-violet-950/40 text-violet-300 font-bold self-start sm:self-auto text-xs px-3 py-1"
        >
          8 Ferramentas Funcionais
        </Badge>
      </div>

      {/* Grid com os 8 Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {TOOLS_CONFIG.map((tool) => {
          const IconComp = tool.icon
          return (
            <Card
              key={tool.key}
              className={`rounded-2xl border transition-all duration-200 bg-gradient-to-br ${tool.gradient} ${tool.borderTone} shadow-sm hover:shadow-md flex flex-col justify-between`}
            >
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="p-2 rounded-xl bg-background/60 border border-white/10 shadow-xs">
                    <IconComp className="h-5 w-5 text-white" />
                  </div>
                  <Badge
                    variant="outline"
                    className="text-[10px] font-bold border-white/20 text-white/90 bg-black/20"
                  >
                    {tool.badge}
                  </Badge>
                </div>
                <CardTitle className="text-sm font-black text-white leading-tight">
                  {tool.title}
                </CardTitle>
                <CardDescription className="text-[11px] text-white/70 line-clamp-2 mt-1">
                  {tool.subtitle}
                </CardDescription>
              </CardHeader>

              <CardContent className="p-4 pt-2">
                <Button
                  onClick={() => setActiveTool(tool.key)}
                  className="w-full rounded-xl text-xs font-bold h-9 bg-white/15 hover:bg-white/25 text-white border border-white/20 shadow-xs transition"
                >
                  {tool.actionLabel}
                </Button>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Alerta de Confirmação para Excluir Embed */}
      <AlertDialog
        open={Boolean(embedToDelete)}
        onOpenChange={(open) => !open && setEmbedToDelete(null)}
      >
        <AlertDialogContent className="rounded-3xl border border-rose-500/40 bg-[#0F0B1F] text-card-foreground">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-black text-white flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-rose-500" />
              Confirmar Exclusão
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground leading-relaxed">
              Tem certeza que deseja remover o recurso incorporado{' '}
              <strong className="text-white">"{embedToDelete?.title}"</strong>? Esta ação não pode
              ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingEmbed} className="rounded-xl text-xs font-bold">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                void handleConfirmDeleteEmbed()
              }}
              disabled={deletingEmbed}
              className="rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-500 text-white"
            >
              {deletingEmbed ? 'Excluindo…' : 'Sim, Excluir'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Renderização do Modal ou Sheet */}
      {renderToolModal()}
    </div>
  )
}
