import { useEffect, useId, useState } from 'react'
import {
  Award,
  BookOpen,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Github,
  GraduationCap,
  Layers,
  Linkedin,
  LoaderCircle,
  Play,
  Presentation,
  RefreshCw,
  Share2,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuth } from '@/contexts/AuthContext'
import { downloadIcsFile, generateIcsContent } from '@/lib/calendarExport'
import pb from '@/lib/pocketbase/client'
import {
  deleteUserFlashcard,
  deleteUserIntegrationData,
  FlashcardItem,
  generateTurboFlashcards,
  generateTurboSlides,
  listUserFlashcards,
  listUserIntegrationData,
  saveUserFlashcard,
  saveUserIntegrationData,
  UserFlashcardRecord,
  UserIntegrationDataRecord,
} from '@/services/community'
import type { CalendarUnifiedItem } from '@/types/community'

interface ModuleOption {
  id: string
  title: string
  courseName: string
  description?: string
}

interface EmbedItem {
  id: string
  title: string
  codeOrUrl: string
  created: string
}

interface GithubRepo {
  id: number
  name: string
  full_name: string
  html_url: string
  description: string | null
  stargazers_count: number
  language: string | null
  forks_count: number
  updated_at: string
}

export function AdvancedIntegrationsSection() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<string>('incorporar')
  const [modules, setModules] = useState<ModuleOption[]>([])
  const [loadingModules, setLoadingModules] = useState(false)

  // 1. Incorporar State
  const [embedTitle, setEmbedTitle] = useState('')
  const [embedCode, setEmbedCode] = useState('')
  const [embedList, setEmbedList] = useState<UserIntegrationDataRecord<EmbedItem>[]>([])
  const [savingEmbed, setSavingEmbed] = useState(false)

  // 2. Anki State
  const [selectedModuleId, setSelectedModuleId] = useState('')
  const [generatingFlashcards, setGeneratingFlashcards] = useState(false)
  const [flashcardDecks, setFlashcardDecks] = useState<UserFlashcardRecord[]>([])
  const [activeDeckPreview, setActiveDeckPreview] = useState<UserFlashcardRecord | null>(null)
  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({})

  // 3. LinkedIn State
  const [linkedInCert, setLinkedInCert] = useState<{
    code: string
    track: string
    hours: number
    date: string
  } | null>(null)
  const [referralCount, setReferralCount] = useState(0)
  const [copiedLinkedIn, setCopiedLinkedIn] = useState(false)

  // 4. Agenda State
  const [userEvents, setUserEvents] = useState<CalendarUnifiedItem[]>([])
  const [loadingEvents, setLoadingEvents] = useState(false)
  const [downloadingIcs, setDownloadingIcs] = useState(false)

  // 5. GitHub State
  const [githubUser, setGithubUser] = useState('')
  const [searchingGithub, setSearchingGithub] = useState(false)
  const [githubRepos, setGithubRepos] = useState<GithubRepo[]>([])
  const [pinnedRepos, setPinnedRepos] = useState<GithubRepo[]>([])
  const [savedGithubRecordId, setSavedGithubRecordId] = useState<string | null>(null)

  // 6. Drive State
  const [generatingDrivePack, setGeneratingDrivePack] = useState(false)

  // 7. Planilhas State
  const [exportingSheet, setExportingSheet] = useState(false)

  // 8. Slides State
  const [selectedSlideModuleId, setSelectedSlideModuleId] = useState('')
  const [generatingSlides, setGeneratingSlides] = useState(false)
  const [lastGeneratedSlides, setLastGeneratedSlides] = useState<{
    title: string
    subtitle: string
    slides: Array<{ title: string; bullets: string[] }>
  } | null>(null)
  const [slidePreviewIndex, setSlidePreviewIndex] = useState(0)

  // Carregar Módulos dos Cursos Reais
  useEffect(() => {
    async function loadData() {
      setLoadingModules(true)
      try {
        const modRecords = await pb.collection('course_modules').getFullList({
          sort: 'order',
        })
        const mapped: ModuleOption[] = modRecords.map((m: any) => ({
          id: m.id,
          title: m.title,
          courseName: m.badge_label || 'Informática Essencial',
          description: m.description,
        }))
        // Adicionar também o curso de Excel se não estiver nos módulos
        mapped.push({
          id: 'excel-mod-geral',
          title: 'Excel Essencial para o Trabalho (12 Aulas)',
          courseName: 'Excel Essencial',
          description: 'Fórmulas, PROCV, Tabelas Dinâmicas e Controle Financeiro.',
        })
        setModules(mapped)
        if (mapped.length > 0) {
          setSelectedModuleId(mapped[0].id)
          setSelectedSlideModuleId(mapped[0].id)
        }
      } catch (err) {
        console.warn('Erro ao carregar módulos reais:', err)
      } finally {
        setLoadingModules(false)
      }
    }
    void loadData()
  }, [])

  // Carregar dados de integração e flashcards salvos
  useEffect(() => {
    async function initUserIntegrations() {
      try {
        // Embeds
        const savedEmbeds = await listUserIntegrationData<EmbedItem>('embed')
        setEmbedList(savedEmbeds)

        // Decks de Flashcards
        const decks = await listUserFlashcards()
        setFlashcardDecks(decks)
        if (decks.length > 0) {
          setActiveDeckPreview(decks[0])
        }

        // GitHub fixado
        const ghData = await listUserIntegrationData<{ username: string; repos: GithubRepo[] }>(
          'github',
        )
        if (ghData.length > 0 && ghData[0].data) {
          setGithubUser(ghData[0].data.username || '')
          setPinnedRepos(ghData[0].data.repos || [])
          setSavedGithubRecordId(ghData[0].id)
        }

        // Último Slide salvo
        const slidesData = await listUserIntegrationData<{
          title: string
          subtitle: string
          slides: Array<{ title: string; bullets: string[] }>
        }>('slides')
        if (slidesData.length > 0 && slidesData[0].data) {
          setLastGeneratedSlides(slidesData[0].data)
        }
      } catch (err) {
        console.warn('Falha ao restaurar dados de integrações:', err)
      }
    }
    void initUserIntegrations()
  }, [])

  // Carregar conquistas do usuário para o LinkedIn
  useEffect(() => {
    async function loadAchievements() {
      if (!user?.id) return
      try {
        // Certificado mais recente
        const certs = await pb.collection('certificates').getFullList({
          filter: `user = "${user.id}"`,
          sort: '-created',
        })
        if (certs.length > 0) {
          const c: any = certs[0]
          setLinkedInCert({
            code: c.code || 'MC-CERT',
            track: c.track || 'Informática',
            hours: c.duration_hours || 24,
            date: new Date(c.created).toLocaleDateString('pt-BR'),
          })
        }
        // Indicações confirmadas
        const refs = await pb.collection('referrals').getFullList({
          filter: `referrer = "${user.id}" && status = "concluido"`,
        })
        setReferralCount(refs.length)
      } catch (err) {
        console.warn('Erro ao carregar certificados do usuário:', err)
      }
    }
    void loadAchievements()
  }, [user?.id])

  // Carregar eventos para a aba Agenda
  useEffect(() => {
    async function loadCalendarEvents() {
      setLoadingEvents(true)
      try {
        const events = await pb.collection('events').getFullList({
          sort: 'date',
        })
        const mapped: CalendarUnifiedItem[] = events.map((ev: any) => ({
          id: ev.id,
          title: ev.title,
          description: ev.description,
          date: ev.date,
          type: 'event',
          targetUrl: '/comunidade/eventos',
          actionLabel: 'Ver evento',
          badgeText: ev.type || 'Live',
          badgeColor: '#a855f7',
        }))
        setUserEvents(mapped)
      } catch (err) {
        console.warn('Erro ao carregar eventos:', err)
      } finally {
        setLoadingEvents(false)
      }
    }
    void loadCalendarEvents()
  }, [])

  // ==========================================================================
  // 1. INCORPORAR (EMBED)
  // ==========================================================================
  const handleSaveEmbed = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!embedTitle.trim() || !embedCode.trim()) {
      toast.error('Preencha o título e o código ou URL do embed.')
      return
    }
    setSavingEmbed(true)
    try {
      const newEmbedPayload: EmbedItem = {
        id: 'emb_' + Date.now().toString(36),
        title: embedTitle.trim(),
        codeOrUrl: embedCode.trim(),
        created: new Date().toISOString(),
      }
      const saved = await saveUserIntegrationData<EmbedItem>('embed', newEmbedPayload)
      setEmbedList((prev) => [saved, ...prev])
      setEmbedTitle('')
      setEmbedCode('')
      toast.success('Embed incorporado e salvo com sucesso!')
    } catch (err: any) {
      toast.error(err.message || 'Erro ao salvar embed.')
    } finally {
      setSavingEmbed(false)
    }
  }

  const handleDeleteEmbed = async (id: string) => {
    try {
      await deleteUserIntegrationData(id)
      setEmbedList((prev) => prev.filter((item) => item.id !== id))
      toast.success('Embed removido com sucesso.')
    } catch (err) {
      toast.error('Não foi possível remover o embed.')
    }
  }

  // Sanitizador simples para renderização segura de iframe
  function renderEmbedIframe(codeOrUrl: string, title: string) {
    const trimmed = codeOrUrl.trim()
    if (trimmed.startsWith('<iframe') && trimmed.endsWith('</iframe>')) {
      // Extrair src do iframe
      const srcMatch = trimmed.match(/src=["']([^"']+)["']/i)
      if (srcMatch && srcMatch[1]) {
        return (
          <iframe
            src={srcMatch[1]}
            title={title}
            className="w-full h-72 rounded-xl border border-neutral-200"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        )
      }
    }
    // Caso contrário, trata como URL direta
    let src = trimmed
    if (src.includes('youtube.com/watch?v=')) {
      src = src.replace('watch?v=', 'embed/')
    } else if (src.includes('youtu.be/')) {
      src = src.replace('youtu.be/', 'www.youtube.com/embed/')
    }
    return (
      <iframe
        src={src}
        title={title}
        className="w-full h-72 rounded-xl border border-neutral-200"
        allowFullScreen
      />
    )
  }

  // ==========================================================================
  // 2. ANKI (FLASHCARDS)
  // ==========================================================================
  const handleGenerateFlashcards = async () => {
    const selectedMod = modules.find((m) => m.id === selectedModuleId)
    setGeneratingFlashcards(true)
    try {
      const res = await generateTurboFlashcards({
        module_id: selectedModuleId.startsWith('excel-') ? undefined : selectedModuleId,
        module_title: selectedMod?.title || 'Módulo de Estudo',
      })

      if (!res.cards || res.cards.length === 0) {
        throw new Error('Nenhum flashcard retornado pelo gerador de IA.')
      }

      // Salva na coleção real user_flashcards
      const savedDeck = await saveUserFlashcard({
        title: res.title || `Flashcards: ${selectedMod?.title || 'Módulo'}`,
        module_id: selectedModuleId,
        cards: res.cards,
      })

      setFlashcardDecks((prev) => [savedDeck, ...prev])
      setActiveDeckPreview(savedDeck)
      toast.success(`Deck de Flashcards com ${res.cards.length} cards gerado com sucesso!`)
    } catch (err: any) {
      toast.error(err.message || 'Falha ao gerar flashcards com a IA Turbo.')
    } finally {
      setGeneratingFlashcards(false)
    }
  }

  const handleDeleteDeck = async (id: string) => {
    try {
      await deleteUserFlashcard(id)
      setFlashcardDecks((prev) => prev.filter((d) => d.id !== id))
      if (activeDeckPreview?.id === id) {
        setActiveDeckPreview(flashcardDecks.find((d) => d.id !== id) || null)
      }
      toast.success('Baralho de flashcards excluído.')
    } catch (err) {
      toast.error('Erro ao excluir baralho.')
    }
  }

  const exportDeckCsv = (deck: UserFlashcardRecord) => {
    try {
      const rows = deck.cards.map((c) => {
        const safeFront = `"${c.front.replace(/"/g, '""')}"`
        const safeBack = `"${c.back.replace(/"/g, '""')}"`
        return `${safeFront},${safeBack}`
      })
      const csvContent = '\uFEFF' + rows.join('\r\n')
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `anki-${deck.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast.success('Arquivo CSV baixado! Pronto para importar no Anki.')
    } catch (err) {
      toast.error('Erro ao exportar CSV.')
    }
  }

  const exportDeckTxt = (deck: UserFlashcardRecord) => {
    try {
      const rows = deck.cards.map((c) => {
        const cleanFront = c.front.replace(/\t/g, ' ').replace(/\n/g, ' ')
        const cleanBack = c.back.replace(/\t/g, ' ').replace(/\n/g, ' ')
        return `${cleanFront}\t${cleanBack}`
      })
      const txtContent = '#separator:tab\r\n#html:false\r\n' + rows.join('\r\n')
      const blob = new Blob([txtContent], { type: 'text/plain;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `anki-${deck.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast.success('Arquivo TXT (tabulado) baixado!')
    } catch (err) {
      toast.error('Erro ao exportar TXT.')
    }
  }

  // ==========================================================================
  // 3. LINKEDIN
  // ==========================================================================
  const buildLinkedInShareText = () => {
    const nome = user?.name || 'Aluno(a)'
    const xp = user?.xp_total || 250
    const nivel = user?.level || 1
    const certText = linkedInCert
      ? `Acabei de concluir a formação em ${linkedInCert.track} (${linkedInCert.hours}h) com o certificado oficial ${linkedInCert.code}!`
      : `Estou evoluindo minhas habilidades profissionais e acumulando conquistas práticas.`
    const indText =
      referralCount > 0
        ? ` Já indiquei ${referralCount} colegas e alcancei o programa de Embaixadores!`
        : ''

    return `🚀 Orgulho em compartilhar minha evolução na Comunidade MudarCurso!

${certText}
Atualmente estou no Nível ${nivel} com mais de ${xp} XP acumulados em projetos práticos, laboratórios e desafios reais.${indText}

Conheça a plataforma e venha se qualificar comigo no Método Conectinove:
https://www.mudarcurso.com.br

#MudarCurso #EducacaoPratica #Conectinove #Carreira #Tecnologia #AprendizadoContinuo`
  }

  const handleShareLinkedIn = () => {
    const shareUrl = encodeURIComponent('https://www.mudarcurso.com.br')
    window.open(
      `https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`,
      '_blank',
      'noopener,noreferrer',
    )
    toast.success('Página de compartilhamento do LinkedIn aberta em nova aba!')
  }

  const handleCopyLinkedInText = async () => {
    try {
      await navigator.clipboard.writeText(buildLinkedInShareText())
      setCopiedLinkedIn(true)
      setTimeout(() => setCopiedLinkedIn(false), 2500)
      toast.success('Texto pronto copiado para a área de transferência!')
    } catch {
      toast.error('Falha ao copiar texto.')
    }
  }

  // ==========================================================================
  // 4. AGENDA (.ICS GOOGLE CALENDAR)
  // ==========================================================================
  const handleDownloadAgendaIcs = () => {
    setDownloadingIcs(true)
    try {
      if (userEvents.length === 0) {
        toast.info('Nenhum evento futuro encontrado na sua agenda.')
        return
      }
      const icsData = generateIcsContent(
        userEvents,
        'Comunidade MudarCurso - Agenda de Workshops e Lives',
      )
      downloadIcsFile('mudarcurso-eventos-comunidade.ics', icsData)
      toast.success('Arquivo .ics baixado com sucesso! Importe no Google Calendar ou Outlook.')
    } catch (err) {
      toast.error('Erro ao gerar arquivo de calendário.')
    } finally {
      setDownloadingIcs(false)
    }
  }

  // ==========================================================================
  // 5. GITHUB
  // ==========================================================================
  const handleSearchGithub = async (e: React.FormEvent) => {
    e.preventDefault()
    const u = githubUser.trim()
    if (!u) {
      toast.error('Digite o nome de usuário do GitHub.')
      return
    }
    setSearchingGithub(true)
    try {
      const res = await fetch(
        `https://api.github.com/users/${encodeURIComponent(u)}/repos?sort=updated&per_page=15`,
      )
      if (res.status === 404) {
        throw new Error('Usuário do GitHub não encontrado. Verifique a digitação.')
      }
      if (!res.ok) {
        throw new Error(`Erro na API do GitHub (${res.status}). Tente novamente mais tarde.`)
      }
      const data: GithubRepo[] = await res.json()
      if (!Array.isArray(data)) {
        throw new Error('Resposta inesperada da API do GitHub.')
      }
      setGithubRepos(data)
      toast.success(`${data.length} repositórios públicos encontrados!`)
    } catch (err: any) {
      toast.error(err.message || 'Falha ao buscar repositórios no GitHub.')
    } finally {
      setSearchingGithub(false)
    }
  }

  const handleTogglePinRepo = async (repo: GithubRepo) => {
    const isPinned = pinnedRepos.some((r) => r.id === repo.id)
    let nextPinned: GithubRepo[] = []
    if (isPinned) {
      nextPinned = pinnedRepos.filter((r) => r.id !== repo.id)
    } else {
      if (pinnedRepos.length >= 3) {
        toast.error('Você já fixou o máximo de 3 repositórios no seu portfólio.')
        return
      }
      nextPinned = [...pinnedRepos, repo]
    }

    setPinnedRepos(nextPinned)
    try {
      if (savedGithubRecordId) {
        await pb.collection('user_integrations_data').update(savedGithubRecordId, {
          data: { username: githubUser, repos: nextPinned },
        })
      } else {
        const saved = await saveUserIntegrationData('github', {
          username: githubUser,
          repos: nextPinned,
        })
        setSavedGithubRecordId(saved.id)
      }
      toast.success(
        isPinned ? 'Repositório desmarcado.' : 'Repositório fixado no portfólio com sucesso!',
      )
    } catch (err) {
      toast.error('Falha ao salvar repositórios fixados no seu perfil.')
    }
  }

  // ==========================================================================
  // 6. DRIVE (PACOTE DE ESTUDOS .HTML)
  // ==========================================================================
  const handleDownloadDrivePackage = async () => {
    setGeneratingDrivePack(true)
    try {
      // Coletar aulas concluídas e progresso
      const progressList = await pb.collection('lesson_progress').getFullList({
        filter: user?.id ? `user = "${user.id}"` : undefined,
      })
      const completedCount = progressList.filter((p: any) => p.status === 'concluida').length

      const certs = await pb.collection('certificates').getFullList({
        filter: user?.id ? `user = "${user.id}"` : undefined,
      })

      const htmlContent = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Pacote de Estudos MudarCurso - ${user?.name || 'Aluno'}</title>
  <style>
    body { font-family: 'Nunito', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0f172a; color: #f8fafc; margin: 0; padding: 40px 20px; line-height: 1.6; }
    .container { max-width: 800px; margin: 0 auto; background: #1e293b; border-radius: 24px; padding: 36px; border: 1px solid #334155; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5); }
    .header { text-align: center; border-bottom: 2px solid #334155; padding-bottom: 24px; margin-bottom: 28px; }
    .header h1 { margin: 0; font-size: 28px; background: linear-gradient(135deg, #a855f7, #ec4899); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .badge { display: inline-block; padding: 4px 12px; border-radius: 9999px; background: #a855f7; color: white; font-weight: bold; font-size: 12px; margin-top: 8px; }
    .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 16px; margin: 24px 0; }
    .stat-card { background: #0f172a; border: 1px solid #334155; border-radius: 16px; padding: 18px; text-align: center; }
    .stat-val { font-size: 28px; font-weight: 900; color: #ec4899; }
    .stat-lbl { font-size: 12px; color: #94a3b8; text-transform: uppercase; font-weight: 700; margin-top: 4px; }
    .section-title { font-size: 18px; font-weight: 800; color: #e2e8f0; margin-top: 32px; border-left: 4px solid #a855f7; padding-left: 12px; }
    ul { list-style: none; padding: 0; }
    li { background: #0f172a; margin-bottom: 10px; padding: 14px 18px; border-radius: 12px; border: 1px solid #334155; display: flex; justify-content: space-between; align-items: center; }
    .footer { text-align: center; margin-top: 40px; font-size: 12px; color: #64748b; border-top: 1px solid #334155; padding-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Comunidade MudarCurso · Pacote de Estudos Oficial</h1>
      <p style="margin: 6px 0 0; color: #94a3b8;">Relatório Executivo Consolidado de Progresso e Qualificação</p>
      <span class="badge">Aluno(a): ${user?.name || 'Membro da Comunidade'}</span>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-val">${user?.xp_total || 0}</div>
        <div class="stat-lbl">XP Acumulado</div>
      </div>
      <div class="stat-card">
        <div class="stat-val">Nível ${user?.level || 1}</div>
        <div class="stat-lbl">Nível de Carreira</div>
      </div>
      <div class="stat-card">
        <div class="stat-val">${completedCount}</div>
        <div class="stat-lbl">Aulas Concluídas</div>
      </div>
      <div class="stat-card">
        <div class="stat-val">${certs.length}</div>
        <div class="stat-lbl">Certificados Emitidos</div>
      </div>
    </div>

    <div class="section-title">Certificações e Conquistas Oficiais</div>
    ${
      certs.length > 0
        ? `<ul>${certs
            .map(
              (c: any) =>
                `<li><span><strong>${c.track}</strong> (${c.duration_hours}h)</span><span style="font-family: monospace; color: #a855f7;">${c.code}</span></li>`,
            )
            .join('')}</ul>`
        : '<p style="color: #94a3b8; font-size: 14px;">Nenhum certificado emitido até o momento.</p>'
    }

    <div class="section-title">Trilhas e Competências em Desenvolvimento</div>
    <ul>
      <li><span>Informática Essencial (Fundamentos, Arquivos, Internet, Word, Excel, Carreira)</span><strong style="color: #10b981;">Ativa</strong></li>
      <li><span>Excel Essencial para o Trabalho (12 Aulas Práticas, Fórmulas e Automações)</span><strong style="color: #10b981;">Ativa</strong></li>
      <li><span>Preparação SERPRÓ & Concursos Públicos</span><strong style="color: #6366f1;">Disponível</strong></li>
    </ul>

    <div class="footer">
      Gerado automaticamente pelo Portal Comunidade MudarCurso em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}.<br>
      Acesse seu ambiente de estudos em: <a href="https://www.mudarcurso.com.br" style="color: #ec4899; text-decoration: none;">www.mudarcurso.com.br</a>
    </div>
  </div>
</body>
</html>`

      const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `pacote-de-estudos-${(user?.name || 'aluno').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast.success('Pacote de estudos .html gerado e baixado! Salve no seu Google Drive.')
    } catch (err) {
      toast.error('Erro ao gerar pacote de estudos.')
    } finally {
      setGeneratingDrivePack(false)
    }
  }

  // ==========================================================================
  // 7. PLANILHAS (EXPORT CSV DO PROGRESSO DO USUÁRIO)
  // ==========================================================================
  const handleExportSpreadsheetCsv = async () => {
    setExportingSheet(true)
    try {
      // Buscar todas as aulas do sistema
      const lessons = await pb.collection('classroom_lessons').getFullList({
        sort: 'order',
      })
      // Buscar o progresso do usuário
      const progress = await pb.collection('lesson_progress').getFullList({
        filter: user?.id ? `user = "${user.id}"` : undefined,
      })

      const progressMap = new Map<string, any>()
      for (const p of progress) {
        progressMap.set((p as any).lesson, p)
      }

      const rows: string[] = [
        [
          'Curso / Trilha',
          'Ordem',
          'Título da Aula',
          'Duração (min)',
          'Status',
          'Data de Conclusão',
        ]
          .map((c) => `"${c}"`)
          .join(';'),
      ]

      for (const l of lessons) {
        const prog = progressMap.get(l.id)
        const isDone = prog?.status === 'concluida'
        const doneDate = prog?.completed_at
          ? new Date(prog.completed_at).toLocaleDateString('pt-BR')
          : prog?.created
            ? new Date(prog.created).toLocaleDateString('pt-BR')
            : '-'

        const row = [
          (l as any).track || 'Geral',
          String((l as any).order || 1),
          (l as any).title || '',
          String((l as any).duration_minutes || 15),
          isDone ? 'Concluída' : prog?.status === 'em_andamento' ? 'Em Andamento' : 'Não Iniciada',
          doneDate,
        ]
        rows.push(row.map((item) => `"${item.replace(/"/g, '""')}"`).join(';'))
      }

      const csvContent = '\uFEFF' + rows.join('\r\n')
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `progresso-aluno-${(user?.name || 'membro').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast.success(
        'Planilha CSV gerada com sucesso! Abrindo diretamente no Excel ou Google Sheets.',
      )
    } catch (err) {
      toast.error('Erro ao exportar planilha.')
    } finally {
      setExportingSheet(false)
    }
  }

  // ==========================================================================
  // 8. SLIDES (GERAR APRESENTAÇÃO IA NAVEGÁVEL EM .HTML)
  // ==========================================================================
  const handleGenerateSlides = async () => {
    const selectedMod = modules.find((m) => m.id === selectedSlideModuleId)
    setGeneratingSlides(true)
    try {
      const res = await generateTurboSlides({
        module_id: selectedSlideModuleId.startsWith('excel-') ? undefined : selectedSlideModuleId,
        module_title: selectedMod?.title || 'Módulo de Estudo',
      })

      if (!res.slides || res.slides.length === 0) {
        throw new Error('A IA não retornou slides para este módulo.')
      }

      setLastGeneratedSlides(res)
      setSlidePreviewIndex(0)

      // Salva no banco de integrações
      await saveUserIntegrationData('slides', res)
      toast.success(`Apresentação com ${res.slides.length} slides gerada com sucesso!`)
    } catch (err: any) {
      toast.error(err.message || 'Erro ao gerar slides com IA.')
    } finally {
      setGeneratingSlides(false)
    }
  }

  const handleDownloadSlidesHtml = () => {
    if (!lastGeneratedSlides || !lastGeneratedSlides.slides.length) {
      toast.error('Gere uma apresentação antes de baixar.')
      return
    }

    const { title, subtitle, slides } = lastGeneratedSlides

    const htmlContent = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>${title} · Apresentação Comunidade MudarCurso</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: 'Nunito', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0f172a; color: #f8fafc; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; padding: 20px; overflow-x: hidden; }
    .deck-container { width: 100%; max-width: 900px; aspect-ratio: 16/9; background: linear-gradient(145deg, #1e1b4b, #2e1065); border: 2px solid #8b5cf6; border-radius: 28px; box-shadow: 0 25px 60px -15px rgba(139, 92, 246, 0.4); padding: 48px; display: flex; flex-direction: column; justify-content: space-between; position: relative; }
    .slide-header { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.15); padding-bottom: 16px; }
    .deck-title { font-size: 14px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px; color: #c084fc; }
    .slide-counter { font-size: 14px; font-weight: 900; background: rgba(255,255,255,0.1); padding: 4px 12px; border-radius: 9999px; }
    .slide-body { flex: 1; display: flex; flex-direction: column; justify-content: center; padding: 24px 0; }
    .slide-title { font-size: 32px; font-weight: 900; margin: 0 0 24px 0; background: linear-gradient(135deg, #f472b6, #c084fc, #38bdf8); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .slide-bullets { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 14px; }
    .slide-bullets li { font-size: 18px; color: #e2e8f0; display: flex; align-items: flex-start; gap: 12px; line-height: 1.5; }
    .slide-bullets li::before { content: "✦"; color: #ec4899; font-size: 20px; line-height: 1; }
    .slide-footer { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid rgba(255,255,255,0.15); padding-top: 16px; font-size: 12px; color: #94a3b8; }
    .controls { display: flex; gap: 16px; margin-top: 24px; }
    .btn { background: #8b5cf6; color: white; border: none; padding: 12px 28px; border-radius: 9999px; font-size: 16px; font-weight: 800; cursor: pointer; transition: all 0.2s; display: flex; align-items: center; gap: 8px; }
    .btn:hover { background: #7c3aed; transform: scale(1.05); }
    .btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }
    .hint { font-size: 12px; color: #64748b; margin-top: 12px; }
  </style>
</head>
<body>
  <div class="deck-container" id="slideContainer">
    <div class="slide-header">
      <span class="deck-title">${title} · ${subtitle}</span>
      <span class="slide-counter" id="counter">1 / ${slides.length}</span>
    </div>
    <div class="slide-body">
      <h2 class="slide-title" id="title">${slides[0].title}</h2>
      <ul class="slide-bullets" id="bullets">
        ${slides[0].bullets.map((b) => `<li>${b}</li>`).join('')}
      </ul>
    </div>
    <div class="slide-footer">
      <span>Comunidade MudarCurso · Planner 360</span>
      <span>Use as setas ← → do teclado para navegar</span>
    </div>
  </div>

  <div class="controls">
    <button class="btn" id="prevBtn" onclick="prevSlide()">← Anterior</button>
    <button class="btn" id="nextBtn" onclick="nextSlide()">Próximo →</button>
  </div>
  <div class="hint">Apresentação gerada com IA Turbo · MudarCurso</div>

  <script>
    const slidesData = ${JSON.stringify(slides)};
    let currentIndex = 0;

    function render() {
      const s = slidesData[currentIndex];
      document.getElementById('title').textContent = s.title;
      document.getElementById('bullets').innerHTML = s.bullets.map(b => '<li>' + b + '</li>').join('');
      document.getElementById('counter').textContent = (currentIndex + 1) + ' / ' + slidesData.length;
      document.getElementById('prevBtn').disabled = currentIndex === 0;
      document.getElementById('nextBtn').disabled = currentIndex === slidesData.length - 1;
    }

    function prevSlide() {
      if (currentIndex > 0) { currentIndex--; render(); }
    }
    function nextSlide() {
      if (currentIndex < slidesData.length - 1) { currentIndex++; render(); }
    }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'Space') nextSlide();
      if (e.key === 'ArrowLeft') prevSlide();
    });
    render();
  </script>
</body>
</html>`

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `apresentacao-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast.success('Apresentação navegável .html baixada com sucesso!')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border/60">
        <div>
          <h3 className="text-lg font-black text-foreground flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-500" />
            Integrações Avançadas & Recursos de Exportação
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Conecte ferramentas externas, exporte dados reais de estudo e turbine sua produtividade.
          </p>
        </div>
        <Badge
          variant="outline"
          className="border-purple-300 text-purple-700 dark:text-purple-300 font-bold self-start sm:self-auto"
        >
          8 Ferramentas Prontas
        </Badge>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-4 sm:grid-cols-8 h-auto p-1.5 bg-muted/60 rounded-2xl gap-1">
          <TabsTrigger
            value="incorporar"
            className="text-xs font-bold rounded-xl py-2 flex items-center gap-1.5 data-[state=active]:bg-background data-[state=active]:shadow-xs"
          >
            <Code2 className="h-3.5 w-3.5 text-purple-600" />
            <span className="truncate">Incorporar</span>
          </TabsTrigger>
          <TabsTrigger
            value="anki"
            className="text-xs font-bold rounded-xl py-2 flex items-center gap-1.5 data-[state=active]:bg-background data-[state=active]:shadow-xs"
          >
            <Layers className="h-3.5 w-3.5 text-pink-600" />
            <span className="truncate">Anki</span>
          </TabsTrigger>
          <TabsTrigger
            value="linkedin"
            className="text-xs font-bold rounded-xl py-2 flex items-center gap-1.5 data-[state=active]:bg-background data-[state=active]:shadow-xs"
          >
            <Linkedin className="h-3.5 w-3.5 text-sky-600" />
            <span className="truncate">LinkedIn</span>
          </TabsTrigger>
          <TabsTrigger
            value="agenda"
            className="text-xs font-bold rounded-xl py-2 flex items-center gap-1.5 data-[state=active]:bg-background data-[state=active]:shadow-xs"
          >
            <CalendarIcon className="h-3.5 w-3.5 text-amber-600" />
            <span className="truncate">Agenda</span>
          </TabsTrigger>
          <TabsTrigger
            value="github"
            className="text-xs font-bold rounded-xl py-2 flex items-center gap-1.5 data-[state=active]:bg-background data-[state=active]:shadow-xs"
          >
            <Github className="h-3.5 w-3.5 text-neutral-800 dark:text-neutral-200" />
            <span className="truncate">GitHub</span>
          </TabsTrigger>
          <TabsTrigger
            value="drive"
            className="text-xs font-bold rounded-xl py-2 flex items-center gap-1.5 data-[state=active]:bg-background data-[state=active]:shadow-xs"
          >
            <Download className="h-3.5 w-3.5 text-emerald-600" />
            <span className="truncate">Drive</span>
          </TabsTrigger>
          <TabsTrigger
            value="planilhas"
            className="text-xs font-bold rounded-xl py-2 flex items-center gap-1.5 data-[state=active]:bg-background data-[state=active]:shadow-xs"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-green-600" />
            <span className="truncate">Planilhas</span>
          </TabsTrigger>
          <TabsTrigger
            value="slides"
            className="text-xs font-bold rounded-xl py-2 flex items-center gap-1.5 data-[state=active]:bg-background data-[state=active]:shadow-xs"
          >
            <Presentation className="h-3.5 w-3.5 text-fuchsia-600" />
            <span className="truncate">Slides</span>
          </TabsTrigger>
        </TabsList>

        {/* ====================================================================
            1. ABA INCORPORAR (EMBED)
            ==================================================================== */}
        <TabsContent value="incorporar" className="space-y-5 mt-4">
          <Card className="rounded-2xl border-border/70 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Code2 className="h-4 w-4 text-purple-600" />
                Incorporar Recursos Externos (iFrames, Vídeos & Widgets)
              </CardTitle>
              <CardDescription className="text-xs">
                Salve e visualize mídias complementares, podcasts ou visualizadores diretamente no
                seu painel.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveEmbed} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <Label htmlFor="embed-title" className="text-xs font-bold">
                      Título do Recurso
                    </Label>
                    <Input
                      id="embed-title"
                      value={embedTitle}
                      onChange={(e) => setEmbedTitle(e.target.value)}
                      placeholder="Ex: Playlist de Foco no Spotify"
                      className="rounded-xl text-xs mt-1"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="embed-code" className="text-xs font-bold">
                      URL ou Código do Embed (&lt;iframe...&gt;)
                    </Label>
                    <Input
                      id="embed-code"
                      value={embedCode}
                      onChange={(e) => setEmbedCode(e.target.value)}
                      placeholder='https://www.youtube.com/watch?v=... ou <iframe src="..."></iframe>'
                      className="rounded-xl text-xs mt-1 font-mono"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    disabled={savingEmbed}
                    className="gradient-button text-xs font-bold h-9 px-4 rounded-xl"
                  >
                    {savingEmbed ? (
                      <>
                        <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        Salvando…
                      </>
                    ) : (
                      'Salvar e Incorporar'
                    )}
                  </Button>
                </div>
              </form>

              {/* Lista de Embeds Salvos */}
              {embedList.length > 0 && (
                <div className="mt-6 space-y-4 pt-4 border-t border-border/60">
                  <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                    Seus Embeds Ativos ({embedList.length})
                  </h4>
                  <div className="grid grid-cols-1 gap-4">
                    {embedList.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-border/70 p-4 bg-card/60 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <strong className="text-xs font-black text-foreground">
                            {item.data.title}
                          </strong>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteEmbed(item.id)}
                            className="h-7 w-7 p-0 text-muted-foreground hover:text-red-500 rounded-lg"
                            title="Remover embed"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                        {renderEmbedIframe(item.data.codeOrUrl, item.data.title)}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ====================================================================
            2. ABA ANKI (FLASHCARDS COM IA TURBO)
            ==================================================================== */}
        <TabsContent value="anki" className="space-y-5 mt-4">
          <Card className="rounded-2xl border-border/70 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Layers className="h-4 w-4 text-pink-600" />
                Flashcards Didáticos & Integração Anki
              </CardTitle>
              <CardDescription className="text-xs">
                Selecione um módulo real de estudo, gere um baralho com IA e exporte em formatos
                prontos para importação no Anki.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end gap-3 bg-muted/30 p-4 rounded-2xl border border-border/60">
                <div className="flex-1 space-y-1">
                  <Label className="text-xs font-bold">Módulo de Referência</Label>
                  <Select value={selectedModuleId} onValueChange={setSelectedModuleId}>
                    <SelectTrigger className="rounded-xl text-xs font-bold">
                      <SelectValue placeholder="Selecione um módulo..." />
                    </SelectTrigger>
                    <SelectContent className="max-h-60 rounded-xl">
                      {modules.map((m) => (
                        <SelectItem key={m.id} value={m.id} className="text-xs">
                          {m.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  onClick={handleGenerateFlashcards}
                  disabled={generatingFlashcards || loadingModules}
                  className="gradient-button text-xs font-black h-10 px-5 rounded-xl shrink-0"
                >
                  {generatingFlashcards ? (
                    <>
                      <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Gerando Baralho com IA…
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-1.5 h-3.5 w-3.5 text-amber-300" />✨ Gerar Flashcards
                      com IA
                    </>
                  )}
                </Button>
              </div>

              {/* Decks Salvos */}
              {flashcardDecks.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                      Baralhos Gerados ({flashcardDecks.length})
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {flashcardDecks.map((deck) => {
                      const isSelected = activeDeckPreview?.id === deck.id
                      return (
                        <div
                          key={deck.id}
                          className={`p-4 rounded-2xl border transition text-left cursor-pointer space-y-3 ${
                            isSelected
                              ? 'border-purple-400 bg-purple-50/40 dark:bg-purple-950/20 shadow-xs'
                              : 'border-border/70 bg-card hover:border-purple-200'
                          }`}
                          onClick={() => setActiveDeckPreview(deck)}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <strong className="text-xs font-black text-foreground block">
                                {deck.title}
                              </strong>
                              <span className="text-[11px] text-muted-foreground">
                                {deck.cards?.length || 0} cartas · Criado em{' '}
                                {new Date(deck.created).toLocaleDateString('pt-BR')}
                              </span>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(ev) => {
                                ev.stopPropagation()
                                void handleDeleteDeck(deck.id)
                              }}
                              className="h-6 w-6 p-0 text-muted-foreground hover:text-red-500 rounded-lg"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>

                          <div className="flex items-center gap-2 pt-1 border-t border-border/40">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={(ev) => {
                                ev.stopPropagation()
                                exportDeckCsv(deck)
                              }}
                              className="rounded-xl text-[11px] font-bold h-7 px-3 border-purple-200 text-purple-700 hover:bg-purple-50"
                            >
                              <Download className="mr-1 h-3 w-3" />
                              Exportar CSV
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={(ev) => {
                                ev.stopPropagation()
                                exportDeckTxt(deck)
                              }}
                              className="rounded-xl text-[11px] font-bold h-7 px-3"
                            >
                              <Download className="mr-1 h-3 w-3" />
                              Exportar TXT
                            </Button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Prévia do Deck Selecionado */}
              {activeDeckPreview && (
                <div className="rounded-2xl border border-purple-200/80 bg-purple-50/30 dark:bg-purple-950/10 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h5 className="text-xs font-black text-foreground flex items-center gap-1.5">
                        <Play className="h-3.5 w-3.5 text-purple-600" />
                        Prévia Interativa: {activeDeckPreview.title}
                      </h5>
                      <span className="text-[11px] text-muted-foreground">
                        Clique em cada carta para virar e ver a resposta do Anki.
                      </span>
                    </div>
                    <Badge
                      variant="outline"
                      className="text-purple-700 border-purple-300 font-bold text-[10px]"
                    >
                      {activeDeckPreview.cards?.length || 0} cards
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {activeDeckPreview.cards?.map((card, idx) => {
                      const isFlipped = Boolean(flippedCards[card.id || String(idx)])
                      return (
                        <div
                          key={card.id || idx}
                          onClick={() =>
                            setFlippedCards((prev) => ({
                              ...prev,
                              [card.id || String(idx)]: !isFlipped,
                            }))
                          }
                          className="min-h-24 p-3.5 rounded-xl border border-border bg-card hover:border-purple-300 transition cursor-pointer flex flex-col justify-between"
                        >
                          <div className="space-y-1">
                            <span className="text-[10px] font-black uppercase tracking-wider text-purple-600 block">
                              {isFlipped ? 'Resposta (Verso):' : `Pergunta #${idx + 1} (Frente):`}
                            </span>
                            <p className="text-xs font-semibold text-foreground leading-relaxed">
                              {isFlipped ? card.back : card.front}
                            </p>
                          </div>
                          <span className="text-[10px] text-muted-foreground self-end mt-2">
                            {isFlipped ? '↺ Clique para ver a pergunta' : '↻ Clique para virar'}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ====================================================================
            3. ABA LINKEDIN (COMPARTILHAMENTO DE CONQUISTAS)
            ==================================================================== */}
        <TabsContent value="linkedin" className="space-y-5 mt-4">
          <Card className="rounded-2xl border-border/70 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Linkedin className="h-4 w-4 text-sky-600" />
                Compartilhe suas Conquistas Reais no LinkedIn
              </CardTitle>
              <CardDescription className="text-xs">
                Divulgue seus certificados oficiais, nível de carreira e selos para recrutadores e
                conexões profissionais.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-sky-50/50 dark:bg-sky-950/20 border border-sky-200/70 text-center space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-sky-700">
                    Certificado Mais Recente
                  </span>
                  <div className="text-xs font-black text-foreground">
                    {linkedInCert
                      ? `${linkedInCert.track} (${linkedInCert.hours}h)`
                      : 'Em Andamento'}
                  </div>
                  <span className="text-[10px] text-muted-foreground font-mono block">
                    {linkedInCert?.code || 'Conclua seu curso'}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200/70 text-center space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-purple-700">
                    Engajamento & XP
                  </span>
                  <div className="text-xs font-black text-foreground">
                    Nível {user?.level || 1} · {user?.xp_total || 0} XP
                  </div>
                  <span className="text-[10px] text-muted-foreground block">
                    Ofensiva de {user?.streak || 0} dias ativos
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-pink-50/50 dark:bg-pink-950/20 border border-pink-200/70 text-center space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-pink-700">
                    Embaixador(a)
                  </span>
                  <div className="text-xs font-black text-foreground">
                    {referralCount} Indicação(ões)
                  </div>
                  <span className="text-[10px] text-muted-foreground block">
                    Código: {user?.referral_code || 'RONALDO-SGC9'}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">
                  Prévia do Texto Oficial de Compartilhamento
                </Label>
                <div className="p-4 rounded-2xl bg-muted/40 border border-border/80 text-xs font-sans whitespace-pre-line text-foreground/90 leading-relaxed">
                  {buildLinkedInShareText()}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={handleCopyLinkedInText}
                  className="rounded-xl text-xs font-bold h-9 px-4"
                >
                  {copiedLinkedIn ? (
                    <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="mr-1.5 h-3.5 w-3.5" />
                  )}
                  {copiedLinkedIn ? 'Copiado!' : 'Copiar Texto'}
                </Button>
                <Button
                  onClick={handleShareLinkedIn}
                  className="bg-[#0077b5] hover:bg-[#006097] text-white rounded-xl text-xs font-bold h-9 px-4"
                >
                  <Share2 className="mr-1.5 h-3.5 w-3.5" />
                  Abrir no LinkedIn
                  <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ====================================================================
            4. ABA AGENDA (.ICS GOOGLE CALENDAR)
            ==================================================================== */}
        <TabsContent value="agenda" className="space-y-5 mt-4">
          <Card className="rounded-2xl border-border/70 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <CalendarIcon className="h-4 w-4 text-amber-600" />
                Sincronização com Google Agenda & iCalendar (.ics)
              </CardTitle>
              <CardDescription className="text-xs">
                Exporte todos os workshops ao vivo, comemorações e aulas da comunidade em formato
                universal .ics.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <h4 className="text-xs font-black text-amber-900 dark:text-amber-200">
                    Exportação Padrão RFC 5545
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    Compatível com Google Calendar, Apple Calendar, Outlook e calendários móveis.
                  </p>
                </div>
                <Button
                  onClick={handleDownloadAgendaIcs}
                  disabled={downloadingIcs || loadingEvents}
                  className="gradient-button text-xs font-bold h-9 px-4 rounded-xl shrink-0"
                >
                  {downloadingIcs ? (
                    <>
                      <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Gerando .ics…
                    </>
                  ) : (
                    <>
                      <Download className="mr-1.5 h-3.5 w-3.5" />
                      Baixar .ics da Agenda
                    </>
                  )}
                </Button>
              </div>

              {/* Próximos Eventos do Usuário */}
              <div className="space-y-2.5">
                <h5 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                  Próximos Eventos Integrados ({userEvents.length})
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {userEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-3 rounded-xl border border-border/70 bg-card flex items-start gap-3"
                    >
                      <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200 flex items-center justify-center font-bold text-xs shrink-0">
                        📅
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <strong className="text-xs font-bold text-foreground truncate block">
                          {ev.title}
                        </strong>
                        <span className="text-[11px] text-muted-foreground block">
                          {new Date(ev.date).toLocaleDateString('pt-BR')} às{' '}
                          {new Date(ev.date).toLocaleTimeString('pt-BR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ====================================================================
            5. ABA GITHUB (PORTFÓLIO DE PROJETOS)
            ==================================================================== */}
        <TabsContent value="github" className="space-y-5 mt-4">
          <Card className="rounded-2xl border-border/70 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Github className="h-4 w-4 text-foreground" />
                Portfólio de Códigos & Repositórios GitHub
              </CardTitle>
              <CardDescription className="text-xs">
                Busque repositórios públicos de qualquer desenvolvedor e fixe até 3 projetos em
                destaque no seu perfil.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <form onSubmit={handleSearchGithub} className="flex gap-2">
                <Input
                  value={githubUser}
                  onChange={(e) => setGithubUser(e.target.value)}
                  placeholder="Nome de usuário no GitHub (ex: octocat)"
                  className="rounded-xl text-xs font-bold"
                />
                <Button
                  type="submit"
                  disabled={searchingGithub}
                  className="gradient-button text-xs font-bold h-10 px-5 rounded-xl shrink-0"
                >
                  {searchingGithub ? (
                    <>
                      <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Buscando…
                    </>
                  ) : (
                    'Buscar Repositórios'
                  )}
                </Button>
              </form>

              {/* Repositórios Fixados */}
              {pinnedRepos.length > 0 && (
                <div className="p-4 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200/70 space-y-3">
                  <div className="flex items-center justify-between">
                    <h5 className="text-xs font-black text-purple-900 dark:text-purple-200 flex items-center gap-1.5">
                      <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                      Repositórios Fixados no seu Perfil ({pinnedRepos.length}/3)
                    </h5>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {pinnedRepos.map((r) => (
                      <div
                        key={r.id}
                        className="p-3 rounded-xl bg-card border border-purple-300 dark:border-purple-800 space-y-2 flex flex-col justify-between"
                      >
                        <div>
                          <a
                            href={r.html_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-black text-purple-700 dark:text-purple-300 hover:underline flex items-center gap-1"
                          >
                            <span className="truncate">{r.name}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                          <p className="text-[11px] text-muted-foreground line-clamp-2 mt-1">
                            {r.description || 'Sem descrição.'}
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-border/40 text-[10px] text-muted-foreground">
                          <span>{r.language || 'Code'}</span>
                          <span>★ {r.stargazers_count}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Lista de Repositórios da Busca */}
              {githubRepos.length > 0 && (
                <div className="space-y-3">
                  <h5 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                    Repositórios Públicos Encontrados ({githubRepos.length})
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {githubRepos.map((repo) => {
                      const isPinned = pinnedRepos.some((p) => p.id === repo.id)
                      return (
                        <div
                          key={repo.id}
                          className="p-3.5 rounded-xl border border-border/70 bg-card hover:border-purple-300 transition flex items-start justify-between gap-3"
                        >
                          <div className="space-y-1 min-w-0">
                            <a
                              href={repo.html_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs font-bold text-foreground hover:text-purple-600 truncate block"
                            >
                              {repo.name}
                            </a>
                            <p className="text-[11px] text-muted-foreground line-clamp-2">
                              {repo.description || 'Sem descrição cadastrada.'}
                            </p>
                            <div className="flex items-center gap-3 text-[10px] text-muted-foreground font-mono">
                              {repo.language && <span>{repo.language}</span>}
                              <span>★ {repo.stargazers_count}</span>
                              <span>Forks: {repo.forks_count}</span>
                            </div>
                          </div>

                          <Button
                            size="sm"
                            variant={isPinned ? 'default' : 'outline'}
                            onClick={() => void handleTogglePinRepo(repo)}
                            className={`rounded-xl text-[11px] font-bold h-7 px-2.5 shrink-0 ${
                              isPinned ? 'bg-purple-600 text-white' : ''
                            }`}
                          >
                            <Star className={`mr-1 h-3 w-3 ${isPinned ? 'fill-white' : ''}`} />
                            {isPinned ? 'Fixado' : 'Fixar'}
                          </Button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ====================================================================
            6. ABA DRIVE (PACOTE DE ESTUDOS .HTML)
            ==================================================================== */}
        <TabsContent value="drive" className="space-y-5 mt-4">
          <Card className="rounded-2xl border-border/70 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Download className="h-4 w-4 text-emerald-600" />
                Pacote de Estudos & Backup para Google Drive
              </CardTitle>
              <CardDescription className="text-xs">
                Gere um arquivo executivo .html autônomo contendo seu progresso, certificados e
                trilhas para guardar no seu Google Drive.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h4 className="text-xs font-black text-emerald-900 dark:text-emerald-200">
                    Pacote Autônomo com Design Planner 360
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    Pode ser aberto em qualquer navegador, mesmo sem internet, ou arquivado na sua
                    pasta do Google Drive.
                  </p>
                </div>

                <Button
                  onClick={handleDownloadDrivePackage}
                  disabled={generatingDrivePack}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black h-10 px-5 shrink-0"
                >
                  {generatingDrivePack ? (
                    <>
                      <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Gerando Pacote…
                    </>
                  ) : (
                    <>
                      <Download className="mr-1.5 h-3.5 w-3.5" />
                      Baixar Pacote de Estudos (.html)
                    </>
                  )}
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-muted-foreground">
                <div className="p-3 rounded-xl border border-border/60 bg-card">
                  <strong className="block text-foreground font-bold mb-1">
                    ✓ Sem dependências
                  </strong>
                  Contém CSS embutido e layout responsivo.
                </div>
                <div className="p-3 rounded-xl border border-border/60 bg-card">
                  <strong className="block text-foreground font-bold mb-1">
                    ✓ Comprovação oficial
                  </strong>
                  Inclui códigos de autenticidade dos certificados emitidos.
                </div>
                <div className="p-3 rounded-xl border border-border/60 bg-card">
                  <strong className="block text-foreground font-bold mb-1">
                    ✓ Histórico de XP
                  </strong>
                  Totalizador de ofensiva, aulas e nível alcançado.
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ====================================================================
            7. ABA PLANILHAS (CSV PARA EXCEL / GOOGLE SHEETS)
            ==================================================================== */}
        <TabsContent value="planilhas" className="space-y-5 mt-4">
          <Card className="rounded-2xl border-border/70 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-green-600" />
                Exportação de Progresso para Planilhas (CSV / Excel)
              </CardTitle>
              <CardDescription className="text-xs">
                Exporte um relatório tabulado com todas as aulas da plataforma, status de conclusão
                e datas para controle no Excel.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 rounded-2xl bg-green-50/50 dark:bg-green-950/20 border border-green-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h4 className="text-xs font-black text-green-900 dark:text-green-200">
                    Formato CSV Padrão Brasileiro (UTF-8 com BOM)
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    Abre direto no Microsoft Excel, LibreOffice Calc ou Google Planilhas sem
                    desconfigurar acentuação.
                  </p>
                </div>

                <Button
                  onClick={handleExportSpreadsheetCsv}
                  disabled={exportingSheet}
                  className="bg-green-600 hover:bg-green-700 text-white rounded-xl text-xs font-black h-10 px-5 shrink-0"
                >
                  {exportingSheet ? (
                    <>
                      <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Exportando…
                    </>
                  ) : (
                    <>
                      <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5" />
                      Baixar CSV de Progresso
                    </>
                  )}
                </Button>
              </div>

              <div className="space-y-2 text-xs text-muted-foreground">
                <p>
                  <strong>Colunas incluídas:</strong> Curso/Trilha, Ordem, Título da Aula, Duração
                  estimada, Status (Concluída, Em Andamento, Não Iniciada) e Data de Conclusão.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ====================================================================
            8. ABA SLIDES (APRESENTAÇÃO IA COM NAVEGAÇÃO .HTML)
            ==================================================================== */}
        <TabsContent value="slides" className="space-y-5 mt-4">
          <Card className="rounded-2xl border-border/70 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Presentation className="h-4 w-4 text-fuchsia-600" />
                Gerador de Apresentações de Slides com IA Turbo
              </CardTitle>
              <CardDescription className="text-xs">
                Crie apresentações executivas do módulo escolhido e baixe um arquivo .html
                interativo e navegável pelas setas do teclado.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end gap-3 bg-muted/30 p-4 rounded-2xl border border-border/60">
                <div className="flex-1 space-y-1">
                  <Label className="text-xs font-bold">Módulo da Apresentação</Label>
                  <Select value={selectedSlideModuleId} onValueChange={setSelectedSlideModuleId}>
                    <SelectTrigger className="rounded-xl text-xs font-bold">
                      <SelectValue placeholder="Selecione um módulo..." />
                    </SelectTrigger>
                    <SelectContent className="max-h-60 rounded-xl">
                      {modules.map((m) => (
                        <SelectItem key={m.id} value={m.id} className="text-xs">
                          {m.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  onClick={handleGenerateSlides}
                  disabled={generatingSlides || loadingModules}
                  className="gradient-button text-xs font-black h-10 px-5 rounded-xl shrink-0"
                >
                  {generatingSlides ? (
                    <>
                      <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Gerando Slides com IA…
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-1.5 h-3.5 w-3.5 text-amber-300" />✨ Gerar
                      Apresentação com IA
                    </>
                  )}
                </Button>
              </div>

              {/* Prévia da Apresentação e Botão de Download */}
              {lastGeneratedSlides && lastGeneratedSlides.slides.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-black text-foreground">
                        {lastGeneratedSlides.title} — {lastGeneratedSlides.subtitle}
                      </h4>
                      <span className="text-[11px] text-muted-foreground">
                        {lastGeneratedSlides.slides.length} slides prontos para apresentação
                      </span>
                    </div>

                    <Button
                      onClick={handleDownloadSlidesHtml}
                      className="gradient-button text-xs font-bold h-9 px-4 rounded-xl"
                    >
                      <Download className="mr-1.5 h-3.5 w-3.5" />
                      Baixar Apresentação (.html)
                    </Button>
                  </div>

                  {/* Player de Slides Embutido */}
                  <div className="aspect-[16/9] w-full rounded-2xl bg-gradient-to-br from-purple-950 via-slate-900 to-indigo-950 border border-purple-400 p-6 sm:p-8 flex flex-col justify-between text-white shadow-xl">
                    <div className="flex justify-between items-center border-b border-white/20 pb-3">
                      <span className="text-xs font-black uppercase tracking-wider text-purple-300">
                        {lastGeneratedSlides.title}
                      </span>
                      <Badge className="bg-white/20 text-white text-[11px] font-bold">
                        {slidePreviewIndex + 1} / {lastGeneratedSlides.slides.length}
                      </Badge>
                    </div>

                    <div className="space-y-4 py-4 my-auto">
                      <h3 className="text-lg sm:text-2xl font-black bg-gradient-to-r from-pink-400 to-purple-300 bg-clip-text text-transparent">
                        {lastGeneratedSlides.slides[slidePreviewIndex]?.title}
                      </h3>
                      <ul className="space-y-2 text-xs sm:text-sm text-neutral-200">
                        {lastGeneratedSlides.slides[slidePreviewIndex]?.bullets.map(
                          (bullet, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="text-pink-400 font-bold">✦</span>
                              <span>{bullet}</span>
                            </li>
                          ),
                        )}
                      </ul>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-white/20 text-xs">
                      <span className="text-[11px] text-neutral-400">Comunidade MudarCurso</span>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={slidePreviewIndex === 0}
                          onClick={() => setSlidePreviewIndex((prev) => Math.max(0, prev - 1))}
                          className="h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs"
                        >
                          <ChevronLeft className="h-4 w-4 mr-0.5" /> Anterior
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={slidePreviewIndex === lastGeneratedSlides.slides.length - 1}
                          onClick={() =>
                            setSlidePreviewIndex((prev) =>
                              Math.min(lastGeneratedSlides.slides.length - 1, prev + 1),
                            )
                          }
                          className="h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs"
                        >
                          Próximo <ChevronRight className="h-4 w-4 ml-0.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
