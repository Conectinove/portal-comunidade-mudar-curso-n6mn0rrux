import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  ExternalLink,
  FileText,
  Filter,
  GraduationCap,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  Maximize2,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { useSearchParams } from 'react-router-dom'
import { LoginAssistidoConectinove } from '@/components/classroom/LoginAssistidoConectinove'
import { ExportMateriaisModal } from '@/components/community/ExportMateriaisModal'
import {
  CONECTINOVE_LOGIN_URL,
  copyToClipboard,
  detectThirdPartyCookieBlocking,
  getSavedConectinoveCredentials,
  openConectinoveDedicatedWindow,
} from '@/lib/conectinoveLogin'
import {
  downloadHtmlFile,
  generateEmbedSnippet,
  generateMateriaisHtml,
} from '@/lib/materiaisExport'

import { MaterialsAdminSection } from '@/components/community/MaterialsAdminSection'
import { MaterialViewerBody } from '@/components/community/MaterialViewer'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { EmptyState, LoadingState, PageHeader, Surface } from '@/components/community/CommunityUI'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import { fileUrl, incrementMaterialDownload, listStudyMaterials } from '@/services/community'
import { getUserPermissions } from '@/lib/roles'
import pb from '@/lib/pocketbase/client'
import type { StudyMaterialRecord, StudyMaterialTrack, StudyMaterialType } from '@/types/community'

const TRACK_LIST: { id: string; label: string; emoji: string }[] = [
  { id: 'todas', label: 'Todas as Trilhas', emoji: '🌟' },
  { id: 'Português', label: 'Português', emoji: '📚' },
  { id: 'Matemática', label: 'Matemática', emoji: '📐' },
  { id: 'Redação', label: 'Redação', emoji: '✍️' },
  { id: 'Informática', label: 'Informática', emoji: '💻' },
  { id: 'Metodologia & Rotina', label: 'Metodologia & Rotina', emoji: '🎯' },
  { id: 'Geral', label: 'Geral', emoji: '🧭' },
]

const trackColors: Record<string, { bg: string; text: string; badge: string }> = {
  Português: {
    bg: 'from-violet-500/10 to-indigo-500/10',
    text: 'text-violet-700 dark:text-violet-300',
    badge: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
  },
  Matemática: {
    bg: 'from-pink-500/10 to-rose-500/10',
    text: 'text-pink-700 dark:text-pink-300',
    badge: 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300',
  },
  Redação: {
    bg: 'from-amber-500/10 to-orange-500/10',
    text: 'text-amber-700 dark:text-amber-300',
    badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  },
  Informática: {
    bg: 'from-violet-500/10 to-fuchsia-500/10',
    text: 'text-violet-700 dark:text-violet-300',
    badge: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
  },
  'Metodologia & Rotina': {
    bg: 'from-fuchsia-500/10 to-pink-500/10',
    text: 'text-pink-700 dark:text-pink-300',
    badge: 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300',
  },
  Geral: {
    bg: 'from-purple-500/10 to-pink-500/10',
    text: 'text-purple-700 dark:text-purple-300',
    badge: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
  },
}

export default function Materiais() {
  const { user } = useAuth()
  const permissions = useMemo(() => getUserPermissions(user), [user])
  const canCreateContent = permissions.canCreateContent
  // "isAdmin" aqui passa a ser o gate canCreateContent (admin_master/professor),
  // mesmo critério dos outros portais — o papel 'admin' não existe no projeto.
  const isAdmin = canCreateContent

  const [materials, setMaterials] = useState<StudyMaterialRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedTrack, setSelectedTrack] = useState<string>('todas')
  const [selectedType, setSelectedType] = useState<string>('todos')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [authors, setAuthors] = useState<{ id: string; name: string }[]>([])
  const [selectedAuthor, setSelectedAuthor] = useState<string>('todos')
  const [selectedPeriod, setSelectedPeriod] = useState<string>('todos')
  const [previewMaterial, setPreviewMaterial] = useState<StudyMaterialRecord | null>(null)
  const [conectinovePortalOpen, setConectinovePortalOpen] = useState(false)
  const [conectinoveIframeLoading, setConectinoveIframeLoading] = useState(true)
  const [conectinoveIframeKey, setConectinoveIframeKey] = useState(0)
  const [isCookieBlocked, setIsCookieBlocked] = useState(false)
  const [cookieBlockReason, setCookieBlockReason] = useState('')
  const [showInReaderAssistant, setShowInReaderAssistant] = useState(true)
  const [showBannerAssistant, setShowBannerAssistant] = useState(false)
  const [exportModalOpen, setExportModalOpen] = useState(false)

  const [searchParams] = useSearchParams()
  const isEmbed = searchParams.get('embed') === '1' || searchParams.get('embed') === 'true'

  // Atalhos diretos de exportação
  const handleDirectDownloadHtml = () => {
    try {
      const html = generateMateriaisHtml({
        materials,
        origin: window.location.origin,
      })
      const filename = `materiais-mudarcurso-${new Date().toISOString().slice(0, 10)}.html`
      downloadHtmlFile(html, filename)
      toast.success('Arquivo HTML baixado com sucesso!')
    } catch {
      toast.error('Erro ao gerar HTML para download.')
    }
  }

  const handleDirectCopyEmbed = async () => {
    try {
      const snippet = generateEmbedSnippet({
        origin: window.location.origin,
        path: '/comunidade/materiais?embed=1',
      })
      await navigator.clipboard.writeText(snippet)
      toast.success('Código Embed <iframe> copiado para a área de transferência!')
    } catch {
      toast.error('Não foi possível copiar o snippet embed.')
    }
  }

  // Detecção automática de bloqueio de cookies de terceiros ao carregar a tela
  useEffect(() => {
    void (async () => {
      const result = await detectThirdPartyCookieBlocking()
      setIsCookieBlocked(result.isBlocked)
      setCookieBlockReason(result.description)
    })()
  }, [])

  const handleOpenConectinovePortal = () => {
    setConectinoveIframeLoading(true)
    setConectinovePortalOpen(true)
  }

  const handleReloadConectinoveIframe = () => {
    setConectinoveIframeLoading(true)
    setConectinoveIframeKey((k) => k + 1)
  }

  // Abertura em nova aba / janela com credenciais copiadas
  const handleOpenDirectExternal = async (e?: React.MouseEvent) => {
    if (e) e.preventDefault()
    const creds = getSavedConectinoveCredentials()
    await copyToClipboard(creds.senha)
    const win = window.open(CONECTINOVE_LOGIN_URL, '_blank')
    if (!win) {
      toast.info('Popup bloqueado. Abrindo portal direto.')
      window.location.href = CONECTINOVE_LOGIN_URL
    } else {
      toast.success(
        `Abrindo portal! Senha (${creds.senha}) copiada. Cole no campo de senha (Ctrl/Cmd+V).`,
      )
    }
  }

  // Abertura em janela popup dedicada (~90% da tela) com credenciais copiadas
  const handleOpenDedicatedPopup = async () => {
    const creds = getSavedConectinoveCredentials()
    await copyToClipboard(creds.senha)
    const win = openConectinoveDedicatedWindow(CONECTINOVE_LOGIN_URL)
    if (!win) {
      window.open(CONECTINOVE_LOGIN_URL, '_blank')
      toast.info('Abrindo em nova aba (popup bloqueado pelo navegador).')
    } else {
      toast.success(
        `Janela do Portal aberta! Senha (${creds.senha}) já copiada. Cole no campo senha e clique em Entrar.`,
      )
    }
  }

  // Carrega o acervo completo UMA vez: a contagem das pílulas de disciplina
  // precisa ficar estável (contada sobre o acervo todo, não sobre a lista já
  // filtrada), então disciplina/formato/busca são aplicados no cliente.
  const loadMaterials = async () => {
    try {
      const data = await listStudyMaterials()
      // Alunos/visitantes só veem publicados; admin vê tudo (com badge "Oculto").
      const visible = canCreateContent ? data : data.filter((m) => m.published !== false)
      setMaterials(visible)
    } catch {
      toast.error('Não foi possível carregar os materiais de apoio.')
    } finally {
      setLoading(false)
    }
  }

  // Gate premium: só premium, professor e admin_master abrem o conteúdo de um
  // material marcado como exclusivo. Membro comum vê o cartão com cadeado.
  const canOpenMaterial = (m: StudyMaterialRecord) =>
    !m.is_premium || permissions.canAccessPremiumLessons

  // Admin: merge local (sem refetch global) — mesmo padrão dos comentários/portais.
  const handleAdminChanged = (rec: StudyMaterialRecord, mode: 'create' | 'update' | 'delete') => {
    if (mode === 'delete') {
      setMaterials((prev) => prev.filter((m) => m.id !== rec.id))
      return
    }
    setMaterials((prev) => {
      const exists = prev.some((m) => m.id === rec.id)
      if (!exists) return [rec, ...prev]
      return prev.map((m) => (m.id === rec.id ? rec : m))
    })
  }

  useEffect(() => {
    void loadMaterials()
    // canCreateContent define se o acervo inclui os itens ocultos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canCreateContent])

  // Filtro por professor (F1): a rota /backend/v1/material-authors devolve os
  // autores distintos do acervo completo (uploaded_by → users, que não é
  // legível no cliente). Carrega uma vez; falha é silenciosa (filtro fica vazio).
  useEffect(() => {
    void (async () => {
      try {
        const res = await pb.send<{ authors?: { id: string; name: string }[] }>(
          '/backend/v1/material-authors',
          { method: 'GET' },
        )
        setAuthors(Array.isArray(res?.authors) ? res.authors : [])
      } catch {
        setAuthors([])
      }
    })()
  }, [])

  const handleDownload = async (item: StudyMaterialRecord) => {
    if (!canOpenMaterial(item)) {
      toast.warning(
        'Este material é exclusivo Premium. Conheça o Plano Premium em /curso/serpro para desbloqueá-lo.',
      )
      return
    }
    void incrementMaterialDownload(item.id)
    setMaterials((prev) =>
      prev.map((m) =>
        m.id === item.id ? { ...m, downloads_count: (m.downloads_count || 0) + 1 } : m,
      ),
    )

    if (item.file) {
      const url = fileUrl(item, item.file)
      window.open(url, '_blank')
    } else if (item.external_url) {
      window.open(item.external_url, '_blank')
    } else {
      toast.info('Material disponível para leitura na Sala de Aula.')
    }
  }

  const handleOpenPreview = (item: StudyMaterialRecord) => {
    if (!canOpenMaterial(item)) {
      toast.warning(
        'Este material é exclusivo Premium. Conheça o Plano Premium em /curso/serpro para desbloqueá-lo.',
      )
      return
    }
    // A pré-visualização abre o modal para leitura do PDF sem baixar e sem incrementar contador
    setPreviewMaterial(item)
  }

  // Contagem por disciplina sobre o ACERVO COMPLETO (não sobre a lista filtrada),
  // para as pílulas não zerarem quando uma disciplina está selecionada.
  const trackStats = useMemo(() => {
    const stats: Record<string, number> = {}
    for (const m of materials) {
      stats[m.track] = (stats[m.track] || 0) + 1
    }
    return stats
  }, [materials])

  // Filtro combinado (disciplina + professor + período + formato + busca) aplicado no cliente sobre o acervo.
  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    // Janela de upload (campo created): o limite superior é "agora" no momento
    // do cálculo, dentro do useMemo (recalculado a cada troca de filtro).
    const now = Date.now()
    const DAY_MS = 24 * 60 * 60 * 1000
    let minTs: number | null = null
    let maxTs: number | null = null
    if (selectedPeriod === '7d') minTs = now - 7 * DAY_MS
    else if (selectedPeriod === '30d') minTs = now - 30 * DAY_MS
    else if (selectedPeriod === '90d') minTs = now - 90 * DAY_MS
    else if (selectedPeriod === 'ano') {
      minTs = new Date(now, 0, 1).getTime() // 1º de janeiro do ano corrente
      maxTs = now
    }

    return materials.filter((m) => {
      if (selectedTrack !== 'todas' && m.track !== selectedTrack) return false
      if (selectedType !== 'todos' && m.type !== selectedType) return false
      if (selectedAuthor !== 'todos' && (m.uploaded_by || '') !== selectedAuthor) return false
      if (minTs !== null || maxTs !== null) {
        const ts = m.created ? new Date(m.created).getTime() : NaN
        if (Number.isNaN(ts)) return false
        if (minTs !== null && ts < minTs) return false
        if (maxTs !== null && ts > maxTs) return false
      }
      if (q) {
        const haystack = `${m.title} ${m.description || ''}`.toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
  }, [materials, selectedTrack, selectedType, selectedAuthor, selectedPeriod, searchQuery])

  // Contagem por professor sobre o ACERVO COMPLETO (mesmo padrão das pílulas
  // de trilha), para o número não mudar quando outro filtro está ativo.
  const authorStats = useMemo(() => {
    const stats: Record<string, number> = {}
    for (const m of materials) {
      const uid = m.uploaded_by || ''
      if (!uid) continue
      stats[uid] = (stats[uid] || 0) + 1
    }
    return stats
  }, [materials])

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        eyebrow="PLANNER 360 · MATERIAIS DE APOIO"
        title="Materiais para Download & Resumos"
        description="Acesse PDFs imprimíveis, mapas conceituais, compêndios de fórmulas e resumos estratégicos organizados por cada trilha da Sala de Aula."
        action={
          <div className="flex flex-wrap items-center gap-2">
            {/* Bloco de Exportação HTML e Embed */}
            {!isEmbed && (
              <div className="flex items-center gap-1.5 rounded-full bg-violet-50/90 dark:bg-white/5 p-1 border border-violet-200 dark:border-white/10">
                <Button
                  onClick={handleDirectDownloadHtml}
                  variant="ghost"
                  size="sm"
                  className="rounded-full text-xs font-extrabold text-violet-700 dark:text-violet-300 hover:bg-white dark:hover:bg-white/10 h-7 px-2.5 transition"
                  title="Baixar arquivo .html autocontido com todos os materiais"
                >
                  <Download className="mr-1 h-3.5 w-3.5" />
                  Exportar HTML
                </Button>
                <Button
                  onClick={handleDirectCopyEmbed}
                  variant="ghost"
                  size="sm"
                  className="rounded-full text-xs font-extrabold text-pink-600 dark:text-pink-400 hover:bg-white dark:hover:bg-white/10 h-7 px-2.5 transition"
                  title="Copiar código <iframe src='...'> para incorporar em sites externos"
                >
                  <Sparkles className="mr-1 h-3.5 w-3.5" />
                  Copiar Embed
                </Button>
                <Button
                  onClick={() => setExportModalOpen(true)}
                  variant="ghost"
                  size="sm"
                  className="rounded-full text-xs font-extrabold text-muted-foreground hover:text-foreground hover:bg-white dark:hover:bg-white/10 h-7 px-2"
                  title="Mais opções e detalhes de exportação"
                >
                  Opções…
                </Button>
              </div>
            )}

            <Button
              onClick={handleOpenConectinovePortal}
              className="gradient-button rounded-full text-xs font-black shadow-md border border-white/20 hover:scale-[1.02] transition-transform"
            >
              <GraduationCap className="mr-1.5 h-4 w-4" />
              Portal Método Conectinove
            </Button>
            {canCreateContent && !isEmbed && (
              <Button
                asChild
                variant="outline"
                className="rounded-full text-xs font-bold border-violet-200 hover:bg-violet-50 text-violet-700 dark:border-white/10 dark:text-violet-300"
              >
                <Link to="/comunidade/admin">
                  <Plus className="mr-1.5 h-4 w-4" />
                  Gerenciar (Admin)
                </Link>
              </Button>
            )}
            <span className="soft-badge hidden sm:inline-flex">
              <Sparkles className="mr-1 h-3.5 w-3.5 text-violet-600" />
              {materials.length} materiais disponíveis
            </span>
          </div>
        }
      />

      {/* Destaque / Card de acesso ao Portal do Método Conectinove */}
      <Surface className="overflow-hidden border border-violet-200 dark:border-violet-900/40 bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 text-white p-5 sm:p-6 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/20 px-3 py-0.5 text-[11px] font-black uppercase tracking-wider text-white">
                MÉTODO CONECTINOVE
              </span>
              <span className="rounded-full bg-pink-500/80 px-2.5 py-0.5 text-[10px] font-black text-white flex items-center gap-1">
                <Lock className="h-3 w-3" />
                Área de Alunos & EAD
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white leading-tight">
              Acesso Integrado ao Método Conectinove
            </h2>
            <p className="text-xs sm:text-sm text-white/90 leading-relaxed font-medium">
              Abra o ambiente de estudos da Conectinove diretamente nesta tela cheia, faça login e
              navegue pelos seus conteúdos sem sair da Comunidade MudarCurso.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              onClick={handleOpenConectinovePortal}
              size="lg"
              className="rounded-full bg-white text-violet-800 hover:bg-white/90 font-black text-xs sm:text-sm shadow-lg px-6 h-11 hover:scale-[1.02] transition-transform"
            >
              <Eye className="mr-2 h-4 w-4 text-violet-600" />
              Acessar no Portal
            </Button>
            <Button
              type="button"
              onClick={() => setShowBannerAssistant((prev) => !prev)}
              variant="outline"
              size="lg"
              className="rounded-full border-white/40 bg-white/10 text-white hover:bg-white/20 text-xs sm:text-sm font-bold h-11 backdrop-blur-xs"
            >
              <KeyRound className="mr-1.5 h-4 w-4 text-yellow-300" />
              Login Assistido (21064)
              {showBannerAssistant ? (
                <ChevronUp className="ml-1.5 h-4 w-4" />
              ) : (
                <ChevronDown className="ml-1.5 h-4 w-4" />
              )}
            </Button>
            <Button
              type="button"
              onClick={handleOpenDirectExternal}
              variant="outline"
              size="lg"
              className="rounded-full border-white/40 text-white hover:bg-white/10 text-xs sm:text-sm font-bold h-11"
              title="Abre direto em nova aba com senha copiada para a área de transferência"
            >
              <ExternalLink className="mr-1.5 h-4 w-4" />
              Abrir em Nova Aba
            </Button>
          </div>
        </div>

        {/* Painel expansível de Login Assistido diretamente no banner principal */}
        {showBannerAssistant && (
          <div className="mt-5 pt-5 border-t border-white/20">
            <LoginAssistidoConectinove />
          </div>
        )}
      </Surface>

      {/* Barra de Filtros e Busca */}
      <Surface className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar material por título, tema ou palavra-chave…"
              className="rounded-2xl pl-10 text-xs h-10 bg-background font-semibold"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Filter className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            <span className="text-xs font-black text-muted-foreground uppercase">Formato:</span>
            <div className="flex items-center rounded-2xl bg-violet-50 p-1 dark:bg-white/5">
              <button
                onClick={() => setSelectedType('todos')}
                className={cn(
                  'rounded-xl px-3 py-1.5 text-xs font-extrabold transition',
                  selectedType === 'todos'
                    ? 'bg-white text-violet-700 shadow-sm dark:bg-card dark:text-violet-300'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                Todos
              </button>
              <button
                onClick={() => setSelectedType('PDF')}
                className={cn(
                  'rounded-xl px-3 py-1.5 text-xs font-extrabold transition',
                  selectedType === 'PDF'
                    ? 'bg-white text-violet-700 shadow-sm dark:bg-card dark:text-violet-300'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                📄 PDFs
              </button>
              <button
                onClick={() => setSelectedType('Resumo')}
                className={cn(
                  'rounded-xl px-3 py-1.5 text-xs font-extrabold transition',
                  selectedType === 'Resumo'
                    ? 'bg-white text-violet-700 shadow-sm dark:bg-card dark:text-violet-300'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                💡 Resumos
              </button>
              <button
                onClick={() => setSelectedType('Embed')}
                className={cn(
                  'rounded-xl px-3 py-1.5 text-xs font-extrabold transition',
                  selectedType === 'Embed'
                    ? 'bg-white text-violet-700 shadow-sm dark:bg-card dark:text-violet-300'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                🎬 Embeds
              </button>
              <button
                onClick={() => setSelectedType('HTML')}
                className={cn(
                  'rounded-xl px-3 py-1.5 text-xs font-extrabold transition',
                  selectedType === 'HTML'
                    ? 'bg-white text-violet-700 shadow-sm dark:bg-card dark:text-violet-300'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                🧩 HTML
              </button>
            </div>
          </div>
        </div>

        {/* Filtros por Professor e Período de upload */}
        <div className="flex flex-wrap items-center gap-2">
          {authors.length > 0 && (
            <>
              <label
                htmlFor="filtro-professor"
                className="text-xs font-black text-muted-foreground uppercase"
              >
                Professor:
              </label>
              <select
                id="filtro-professor"
                value={selectedAuthor}
                onChange={(e) => setSelectedAuthor(e.target.value)}
                className="rounded-2xl border border-violet-200 bg-white px-3 py-2 text-xs font-extrabold text-foreground shadow-2xs outline-none transition focus-visible:ring-2 focus-visible:ring-violet-400 dark:border-white/10 dark:bg-card"
              >
                <option value="todos">Todos os professores</option>
                {authors.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({authorStats[a.id] || 0})
                  </option>
                ))}
              </select>
              {selectedAuthor !== 'todos' && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedAuthor('todos')}
                  className="h-7 rounded-full px-2 text-xs font-extrabold text-muted-foreground hover:text-foreground"
                >
                  <X className="mr-1 h-3 w-3" />
                  Limpar professor
                </Button>
              )}
            </>
          )}

          <label
            htmlFor="filtro-periodo"
            className="text-xs font-black text-muted-foreground uppercase"
          >
            Período:
          </label>
          <select
            id="filtro-periodo"
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="rounded-2xl border border-violet-200 bg-white px-3 py-2 text-xs font-extrabold text-foreground shadow-2xs outline-none transition focus-visible:ring-2 focus-visible:ring-violet-400 dark:border-white/10 dark:bg-card"
          >
            <option value="todos">Todos os períodos</option>
            <option value="7d">Últimos 7 dias</option>
            <option value="30d">Últimos 30 dias</option>
            <option value="90d">Últimos 90 dias</option>
            <option value="ano">Este ano</option>
          </select>
          {selectedPeriod !== 'todos' && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedPeriod('todos')}
              className="h-7 rounded-full px-2 text-xs font-extrabold text-muted-foreground hover:text-foreground"
            >
              <X className="mr-1 h-3 w-3" />
              Limpar período
            </Button>
          )}
        </div>

        {/* Pílulas de Trilha */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 no-scrollbar">
          {TRACK_LIST.map((t) => {
            const isSelected = selectedTrack === t.id
            const count = t.id === 'todas' ? materials.length : trackStats[t.id] || 0
            return (
              <button
                key={t.id}
                onClick={() => setSelectedTrack(t.id)}
                className={cn(
                  'flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-extrabold transition whitespace-nowrap shrink-0 border',
                  isSelected
                    ? 'border-violet-300 bg-gradient-to-r from-violet-600 to-pink-500 text-white shadow-sm dark:border-violet-600'
                    : 'border-violet-100 bg-white text-foreground hover:bg-violet-50 dark:border-white/10 dark:bg-card dark:hover:bg-white/5',
                )}
              >
                <span>{t.emoji}</span>
                <span>{t.label}</span>
                {t.id !== 'todas' && (
                  <span
                    className={cn(
                      'ml-1 rounded-full px-1.5 py-0.2 text-[10px]',
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-violet-100 text-violet-700 dark:bg-white/10 dark:text-violet-300',
                    )}
                  >
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </Surface>

      {/* Grid de Materiais */}
      {loading ? (
        <LoadingState label="Carregando biblioteca de materiais…" />
      ) : filteredMaterials.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title={
            selectedTrack !== 'todas'
              ? `Nenhum material encontrado para ${selectedTrack}`
              : 'Nenhum material encontrado'
          }
          description="Nenhum arquivo ou resumo corresponde aos filtros selecionados. Explore as videoaulas completas na Sala de Aula ou alterne o filtro de trilha."
          action={
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedTrack('todas')
                  setSelectedType('todos')
                  setSelectedAuthor('todos')
                  setSelectedPeriod('todos')
                  setSearchQuery('')
                }}
                className="rounded-full text-xs font-bold"
              >
                Limpar filtros
              </Button>
              <Button asChild size="sm" className="gradient-button rounded-full text-xs font-black">
                <Link to="/comunidade/sala-de-aula">
                  <GraduationCap className="mr-1.5 h-4 w-4" />
                  Ir para Sala de Aula
                </Link>
              </Button>
            </div>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredMaterials.map((item) => {
            const colors = trackColors[item.track] || {
              bg: 'from-violet-500/10 to-pink-500/10',
              text: 'text-violet-700 dark:text-violet-300',
              badge: 'bg-violet-100 text-violet-700',
            }
            const locked = item.is_premium && !permissions.canAccessPremiumLessons

            return (
              <Surface
                key={item.id}
                className={cn(
                  'group flex flex-col justify-between overflow-hidden p-5 transition hover:shadow-md border border-violet-100 dark:border-white/10',
                  `bg-gradient-to-br ${colors.bg}`,
                )}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[11px] font-black',
                        colors.badge,
                      )}
                    >
                      {item.track}
                    </span>
                    <span className="flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-bold text-muted-foreground shadow-2xs dark:bg-white/10">
                      {item.type === 'PDF'
                        ? '📄 PDF'
                        : item.type === 'Resumo'
                          ? '💡 Resumo'
                          : item.type === 'Embed'
                            ? '🎬 Embed'
                            : '🧩 HTML'}
                    </span>
                    {item.is_premium && (
                      <span className="flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 px-2 py-0.5 text-[10px] font-black text-amber-950 shadow-2xs">
                        <Lock className="h-3 w-3" />
                        Premium
                      </span>
                    )}
                    {canCreateContent && item.published === false && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                        Oculto
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 text-base font-black leading-snug text-foreground group-hover:text-violet-600 transition">
                    {item.title}
                  </h3>

                  {locked ? (
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground line-clamp-2">
                      {item.premium_teaser ||
                        'Conteúdo exclusivo para membros Premium. Torne-se Premium para desbloquear este material.'}
                    </p>
                  ) : (
                    item.description && (
                      <p className="mt-2 text-xs leading-relaxed text-muted-foreground line-clamp-3">
                        {item.description}
                      </p>
                    )
                  )}
                </div>

                <div className="mt-5 pt-3 border-t border-violet-100/70 dark:border-white/10 flex items-center justify-between">
                  <div className="text-[11px] font-bold text-muted-foreground">
                    <span>{item.file_size_formatted || '1.8 MB'}</span>
                    <span className="mx-1.5">·</span>
                    <span>{item.downloads_count || 0} downloads</span>
                  </div>

                  {locked ? (
                    <Button
                      size="sm"
                      asChild
                      className="rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-xs font-black text-amber-950 shadow-xs h-8 px-3 hover:from-amber-500 hover:to-yellow-600"
                    >
                      <Link to="/curso/serpro">
                        <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                        Virar Premium
                      </Link>
                    </Button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      {/* Visualizar: PDF inline, Embed em iframe, HTML sandboxed */}
                      {(item.type === 'PDF' || item.type === 'Embed' || item.type === 'HTML') && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleOpenPreview(item)}
                          className="rounded-full text-xs font-bold border-violet-200 bg-white/80 hover:bg-violet-50 text-violet-700 dark:border-white/10 dark:bg-white/5 dark:text-violet-300 dark:hover:bg-white/10 h-8 px-2.5 transition"
                          title="Ler PDF dentro do portal sem baixar"
                        >
                          <Eye className="mr-1 h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                          Visualizar
                        </Button>
                      )}

                      <Button
                        size="sm"
                        onClick={() => handleDownload(item)}
                        className="gradient-button rounded-full text-xs font-black shadow-xs h-8 px-3"
                      >
                        <Download className="mr-1.5 h-3.5 w-3.5" />
                        Baixar
                      </Button>
                    </div>
                  )}
                </div>
              </Surface>
            )
          })}
        </div>
      )}

      {/* Modal / Leitor de Pré-Visualização de PDF dentro do Portal */}
      {previewMaterial && (
        <Dialog
          open={Boolean(previewMaterial)}
          onOpenChange={(open) => !open && setPreviewMaterial(null)}
        >
          <DialogContent className="max-w-5xl w-[95vw] sm:w-[92vw] h-[90vh] max-h-[92vh] flex flex-col p-0 overflow-hidden rounded-3xl border-violet-200 shadow-2xl dark:border-violet-900">
            {/* Cabeçalho estilizado com gradiente roxo-rosa */}
            <div className="bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 text-white p-5 sm:p-6 shrink-0 relative">
              <div className="flex items-start justify-between gap-4 pr-8">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-white/20 px-3 py-0.5 text-[11px] font-black uppercase tracking-wider text-white">
                      {previewMaterial.track}
                    </span>
                    <span className="rounded-full bg-pink-500/80 px-2.5 py-0.5 text-[10px] font-black text-white">
                      📄 Leitor de PDF Planner 360
                    </span>
                  </div>
                  <DialogTitle className="text-lg sm:text-xl font-black text-white leading-tight">
                    {previewMaterial.title}
                  </DialogTitle>
                  <DialogDescription className="text-xs text-white/85 line-clamp-2 leading-relaxed">
                    {previewMaterial.description ||
                      'Visualização direta do documento oficial para estudo contínuo sem ocupar armazenamento local.'}
                  </DialogDescription>
                </div>
              </div>
            </div>

            {/* Corpo do Leitor de PDF (quase tela cheia com embed/iframe e fallback) */}
            <div className="flex-1 bg-slate-900/95 dark:bg-black/95 relative overflow-hidden flex flex-col items-center justify-center">
              {previewMaterial.file ? (
                <div className="w-full h-full flex flex-col">
                  {/* Object com iframe / embed nativo do navegador */}
                  <object
                    data={`${fileUrl(previewMaterial, previewMaterial.file)}#toolbar=1&navpanes=0`}
                    type="application/pdf"
                    className="w-full h-full border-0"
                  >
                    {/* Fallback caso o navegador não renderize o PDF nativo dentro do object */}
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-white space-y-4">
                      <div className="grid h-16 w-16 place-items-center rounded-3xl bg-white/10 text-pink-400">
                        <FileText className="h-8 w-8" />
                      </div>
                      <div className="max-w-md space-y-1">
                        <h4 className="text-base font-black">Visualização de PDF</h4>
                        <p className="text-xs text-slate-300">
                          Seu navegador não conseguiu incorporar a pré-visualização inline
                          diretamente. Você pode abrir o arquivo em tela cheia em uma nova guia ou
                          fazer o download.
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Button
                          asChild
                          variant="outline"
                          className="rounded-full border-white/30 text-white hover:bg-white/10 text-xs font-bold"
                        >
                          <a
                            href={fileUrl(previewMaterial, previewMaterial.file)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                            Abrir em Nova Aba
                          </a>
                        </Button>
                      </div>
                    </div>
                  </object>
                </div>
              ) : previewMaterial.type === 'Embed' || previewMaterial.type === 'HTML' ? (
                <div className="w-full h-full">
                  <MaterialViewerBody material={previewMaterial} />
                </div>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-white space-y-4">
                  <div className="grid h-16 w-16 place-items-center rounded-3xl bg-white/10 text-violet-400">
                    <FileText className="h-8 w-8" />
                  </div>
                  <div className="max-w-md space-y-1">
                    <h4 className="text-base font-black">Material em Processamento</h4>
                    <p className="text-xs text-slate-300">
                      O arquivo binário em PDF deste material está em fase de diagramação pelo corpo
                      docente. Consulte os tópicos equivalentes na Sala de Aula.
                    </p>
                  </div>
                  <Button
                    asChild
                    size="sm"
                    className="gradient-button rounded-full text-xs font-black"
                  >
                    <Link to="/comunidade/sala-de-aula">Ir para Sala de Aula</Link>
                  </Button>
                </div>
              )}
            </div>

            {/* Rodapé do Modal no estilo do portal com botão de download */}
            <div className="p-4 sm:p-5 border-t border-violet-100 bg-background/95 backdrop-blur-xs flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 dark:border-white/10">
              <div className="text-xs text-muted-foreground flex items-center gap-2">
                <span className="font-bold">
                  {previewMaterial.file_size_formatted || 'PDF Imprimível'}
                </span>
                <span>·</span>
                <span>{previewMaterial.downloads_count || 0} downloads realizados</span>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                {previewMaterial.file && (
                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="rounded-full text-xs font-bold border-violet-200 hover:bg-violet-50 text-violet-700 dark:border-white/10 dark:text-violet-300"
                  >
                    <a
                      href={fileUrl(previewMaterial, previewMaterial.file)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Maximize2 className="mr-1.5 h-3.5 w-3.5" />
                      Tela Cheia (Nova Aba)
                    </a>
                  </Button>
                )}

                <Button
                  size="sm"
                  onClick={() => handleDownload(previewMaterial)}
                  className="gradient-button rounded-full text-xs font-black shadow-sm px-4"
                >
                  <Download className="mr-1.5 h-3.5 w-3.5" />
                  Baixar Material
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPreviewMaterial(null)}
                  className="rounded-full text-xs font-bold"
                >
                  Fechar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* =====================================================
          PAINEL DO ADMIN (só para canCreateContent — admin_master/professor)
          ===================================================== */}
      {canCreateContent && !isEmbed && (
        <MaterialsAdminSection materials={materials} onChanged={handleAdminChanged} />
      )}

      {/* Banner Informativo Planner 360 */}
      <Surface className="p-6 bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 text-white shadow-md">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-0.5 text-xs font-black uppercase tracking-wider">
              <Layers className="h-3.5 w-3.5" />
              Método Planner 360 Integrado
            </span>
            <h3 className="text-lg font-black">Precisa de suporte enquanto estuda o resumo?</h3>
            <p className="text-xs text-white/90 max-w-xl">
              Nossa Sala de Aula traz as videoaulas correspondentes a estes materiais, e o
              Assistente IA pedagógico tira dúvidas a qualquer momento.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              asChild
              className="rounded-full bg-white text-xs font-black text-violet-700 hover:bg-white/90 shadow-sm"
            >
              <Link to="/comunidade/sala-de-aula">Assistir Aulas</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="rounded-full border-white/40 text-xs font-black text-white hover:bg-white/10"
            >
              <Link to="/comunidade/assistente">Tirar Dúvida com IA</Link>
            </Button>
          </div>
        </div>
      </Surface>

      {/* ========================================================
          MODAL EM TELA CHEIA: PORTAL DO MÉTODO CONECTINOVE
          Identidade idêntica ao Leitor de PDF Planner 360 da imagem
          ======================================================== */}
      {conectinovePortalOpen && (
        <Dialog
          open={conectinovePortalOpen}
          onOpenChange={(open) => {
            if (!open) {
              setConectinovePortalOpen(false)
            }
          }}
        >
          <DialogContent className="max-w-6xl w-[96vw] sm:w-[94vw] h-[92vh] max-h-[94vh] flex flex-col p-0 overflow-hidden rounded-3xl border-violet-200 shadow-2xl dark:border-violet-900 bg-background">
            {/* Cabeçalho estilizado com gradiente roxo-rosa idêntico à imagem de referência */}
            <div className="bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 text-white p-5 sm:p-6 shrink-0 relative">
              <div className="flex items-start justify-between gap-4 pr-8">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-white/20 px-3 py-0.5 text-[11px] font-black uppercase tracking-wider text-white">
                      MÉTODO EAD
                    </span>
                    <span className="rounded-full bg-pink-500/80 px-2.5 py-0.5 text-[10px] font-black text-white">
                      🎓 Portal Conectinove Planner 360
                    </span>
                    <span className="rounded-full bg-emerald-500/80 px-2.5 py-0.5 text-[10px] font-black text-white flex items-center gap-1">
                      <ShieldCheck className="h-3 w-3" />
                      Login Habilitado
                    </span>
                  </div>
                  <DialogTitle className="text-lg sm:text-xl font-black text-white leading-tight">
                    Portal do Aluno · Método Conectinove
                  </DialogTitle>
                  <DialogDescription className="text-xs text-white/85 line-clamp-2 leading-relaxed">
                    Faça login na plataforma oficial com seu usuário e senha. O ambiente permanece
                    aberto dentro da Comunidade para facilitar seu estudo contínuo.
                  </DialogDescription>
                </div>
              </div>
            </div>

            {/* FAIXA AMARELA DE ALERTA: Detecção de bloqueio de cookies de terceiros */}
            {isCookieBlocked ? (
              <div className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800/60 px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                <div className="flex items-start sm:items-center gap-2">
                  <div className="grid h-6 w-6 place-items-center rounded-full bg-amber-200/80 dark:bg-amber-900 text-amber-800 dark:text-amber-200 shrink-0 mt-0.5 sm:mt-0">
                    <AlertTriangle className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <span className="font-black">
                      Seu navegador bloqueia o login dentro da janela embutida.{' '}
                    </span>
                    <span className="text-amber-800/90 dark:text-amber-300">
                      Use o <strong>Login Assistido abaixo</strong> — abre em janela própria, onde a
                      sessão funciona 100%.
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setShowInReaderAssistant((v) => !v)}
                    className="rounded-full bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-black h-7 px-3 shadow-xs"
                  >
                    <KeyRound className="mr-1 h-3 w-3" />
                    {showInReaderAssistant ? 'Ocultar Assistente' : 'Ver Login Assistido'}
                  </Button>
                  <button
                    type="button"
                    onClick={handleOpenDirectExternal}
                    className="inline-flex items-center gap-1 text-[11px] font-black text-amber-900 dark:text-amber-200 hover:underline"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Abrir direto
                  </button>
                </div>
              </div>
            ) : (
              /* Faixa informativa normal para navegadores sem bloqueio estrito */
              <div className="bg-violet-50/90 dark:bg-violet-950/40 border-b border-violet-100 dark:border-violet-900/50 px-4 py-2 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 text-muted-foreground text-[11px] sm:text-xs">
                  <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Ambiente seguro: formulários e navegação liberados para login direto.</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowInReaderAssistant((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-violet-700 dark:text-violet-300 hover:underline cursor-pointer"
                  >
                    <KeyRound className="h-3 w-3 text-pink-500" />
                    {showInReaderAssistant ? 'Ocultar Login Assistido' : 'Login Assistido (21064)'}
                  </button>
                  <span className="text-muted-foreground">·</span>
                  <button
                    type="button"
                    onClick={handleReloadConectinoveIframe}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-violet-700 dark:text-violet-300 hover:underline cursor-pointer"
                    title="Recarregar tela de login"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Recarregar
                  </button>
                  <span className="text-muted-foreground">·</span>
                  <button
                    type="button"
                    onClick={handleOpenDirectExternal}
                    className="inline-flex items-center gap-1 text-[11px] font-black text-pink-600 dark:text-pink-400 hover:underline cursor-pointer"
                    title="Caso o site exija abertura externa"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Abrir direto em nova aba
                  </button>
                </div>
              </div>
            )}

            {/* Painel do Login Assistido EMBUTIDO NO LEITOR (sempre disponível ou aberto por padrão) */}
            {showInReaderAssistant && (
              <div className="border-b border-violet-100 dark:border-white/10 p-3 sm:p-4 bg-muted/30">
                <LoginAssistidoConectinove
                  className="max-w-4xl mx-auto shadow-sm"
                  onSuccessOpen={() => {
                    // Mantém o painel visível para orientar os 3 passos
                  }}
                />
              </div>
            )}

            {/* Corpo com iframe em tela útil restante (flex, min-height 600px) */}
            <div className="flex-1 bg-white relative overflow-hidden flex flex-col min-h-[500px]">
              {conectinoveIframeLoading && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-50/90 dark:bg-slate-900/90 backdrop-blur-2xs transition-opacity">
                  <Loader2 className="h-8 w-8 text-violet-600 animate-spin" />
                  <p className="mt-3 text-xs font-bold text-muted-foreground">
                    Carregando Portal Conectinove…
                  </p>
                </div>
              )}

              {/* Iframe configurado para NÃO travar no login:
                  - allow="clipboard-write; fullscreen; camera; microphone"
                  - sem sandbox restritivo para permitir submissão de formulário de login e armazenamento de cookies/sessão
              */}
              <iframe
                key={conectinoveIframeKey}
                src={CONECTINOVE_LOGIN_URL}
                title="Portal do Método Conectinove"
                className="w-full h-full flex-1 border-0"
                style={{ minHeight: '520px' }}
                allow="clipboard-write; fullscreen; camera; microphone; encrypted-media"
                onLoad={() => setConectinoveIframeLoading(false)}
              />
            </div>

            {/* Rodapé no mesmo padrão do Leitor de PDF Planner 360 */}
            <div className="p-4 sm:p-5 border-t border-violet-100 bg-background/95 backdrop-blur-xs flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 dark:border-white/10">
              <div className="text-xs text-muted-foreground flex items-center gap-2">
                <span className="font-bold">https://www.conectinove.com.br/metodo/login.php</span>
                <span>·</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                  Sessão ativa & login liberado
                </span>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowInReaderAssistant((v) => !v)}
                  className="rounded-full text-xs font-bold border-violet-200 hover:bg-violet-50 text-violet-700 dark:border-white/10 dark:text-violet-300"
                >
                  <KeyRound className="mr-1.5 h-3.5 w-3.5 text-pink-500" />
                  {showInReaderAssistant ? 'Recolher Assistente' : 'Login Assistido'}
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleOpenDirectExternal}
                  className="rounded-full text-xs font-bold border-violet-200 hover:bg-violet-50 text-violet-700 dark:border-white/10 dark:text-violet-300"
                  title="Abrir em Nova Aba com a senha já copiada"
                >
                  <Maximize2 className="mr-1.5 h-3.5 w-3.5" />
                  Abrir em Nova Aba
                </Button>

                <Button
                  size="sm"
                  onClick={handleReloadConectinoveIframe}
                  variant="outline"
                  className="rounded-full text-xs font-bold border-violet-200 hover:bg-violet-50 text-violet-700 dark:border-white/10 dark:text-violet-300"
                >
                  <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                  Atualizar Portal
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConectinovePortalOpen(false)}
                  className="rounded-full text-xs font-bold"
                >
                  Fechar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Modal detalhado de exportação HTML e Embed */}
      <ExportMateriaisModal
        open={exportModalOpen}
        onOpenChange={setExportModalOpen}
        materials={materials}
      />
    </div>
  )
}
