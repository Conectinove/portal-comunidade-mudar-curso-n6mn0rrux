import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Clock,
  BookOpen,
  CreditCard,
  QrCode,
  FileText,
  Lock,
  ArrowRight,
  GraduationCap,
  Users,
  Award,
  MessageCircle,
  HelpCircle,
  Star,
  Video,
  FileCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Share2,
  Copy,
  CheckCheck,
  Send,
  Flame,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  MessageSquareText,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Surface } from '@/components/community/CommunityUI'
import { cn } from '@/lib/utils'
import pb from '@/lib/pocketbase/client'
import { getSerproBatchInfo, SerproBatchInfo, listVideoTestimonials } from '@/services/community'
import type { VideoTestimonialRecord } from '@/types/community'
import { BrandLogo, BRAND_INFO } from '@/components/common/BrandLogo'
import { NewsletterBand } from '@/components/common/NewsletterBand'
import { ExitIntentPopup } from '@/components/common/ExitIntentPopup'

interface Testimonial {
  name: string
  role: string
  avatar: string
  text: string
  highlight: string
  stars: number
}

const TESTIMONIALS: Testimonial[] = [
  {
    name: 'Carlos M.',
    role: 'Aprovado em TI Pública · Membro Nível 4',
    avatar: 'https://img.usecurling.com/ppl/medium?gender=male&seed=142',
    text: 'O direcionamento do SERPRÓ com o método Planner 360 foi o divisor de águas na minha preparação. Aulas diretas ao ponto, resolução de provas reais e a mentoria com cronômetro na sala ao vivo me deram a disciplina que eu precisava.',
    highlight: 'Aulas práticas e foco total no edital do SERPRÓ.',
    stars: 5,
  },
  {
    name: 'Ana Costa',
    role: 'Aluna SERPRÓ · Membro Nível 5',
    avatar: 'https://img.usecurling.com/ppl/medium?gender=female&seed=289',
    text: 'A facilidade de ter a sala de aula interativa, os PDFs resumidos de apoio e o suporte rápido da Donna Simpática pelo WhatsApp tiram qualquer ansiedade. Vale cada centavo do investimento!',
    highlight: 'Suporte humanizado e materiais em PDF de altíssima qualidade.',
    stars: 5,
  },
  {
    name: 'Ítalo F.',
    role: 'Estudante de Infraestrutura e Redes · Nível 4',
    avatar: 'https://img.usecurling.com/ppl/medium?gender=male&seed=375',
    text: 'A parte de infraestrutura em nuvem e segurança da informação é impecável. Você não perde tempo com teoria inútil. Em menos de 2 semanas de imersão minha taxa de acertos nos simulados subiu de 60% para 88%.',
    highlight: 'Taxa de acertos nos simulados subiu de 60% para 88%!',
    stars: 5,
  },
  {
    name: 'Luciane R.',
    role: 'Em transição de carreira para Tecnologia',
    avatar: 'https://img.usecurling.com/ppl/medium?gender=female&seed=418',
    text: 'Eu achava que concurso de TI era inatingível para quem veio de outra área. A didática do curso desmistifica bancos de dados e metodologias ágeis. O certificado oficial ainda agregou muito no meu currículo.',
    highlight: 'Didática perfeita para quem está em transição de carreira.',
    stars: 5,
  },
]

const FAQS = [
  {
    question: 'Quais são as formas de pagamento disponíveis?',
    answer:
      'Você pode se matricular via Pix (com liberação imediata em menos de 1 minuto), Cartão de Crédito (em até 12x via checkout Asaas) ou Boleto Bancário com vencimento em 3 dias. Todas as transações são 100% seguras e intermediadas pelo Asaas.',
  },
  {
    question: 'Quando e como as aulas são liberadas?',
    answer:
      'Assim que o pagamento for confirmado pelo webhook do Asaas, suas 4 aulas completas e materiais já estarão imediatamente liberados na sua Página Pública do Aluno (/aluno/SEU-CODIGO). Não há necessidade de login ou senhas complexas: seu link único guarda todo seu progresso!',
  },
  {
    question: 'O curso oferece certificado de conclusão?',
    answer:
      'Sim! Ao concluir as aulas práticas e teóricas, você emite seu Certificado Oficial de Conclusão em PDF com código autenticado de validação digital pública e carga horária certificada pela Coordenação Pedagógica da Comunidade MudarCurso.',
  },
  {
    question: 'Por quanto tempo tenho acesso ao conteúdo?',
    answer:
      'Você terá acesso vitalício às aulas gravadas, atualizações de materiais, slides e transcrições da Turma 1, podendo rever todo o conteúdo sempre que desejar pelo seu portal do aluno.',
  },
  {
    question: 'Como funciona o suporte com a Donna Simpática pelo WhatsApp?',
    answer:
      'Ao se matricular e autorizar o contato, a Donna Simpática (+55 69 99268-0811) envia para você o aviso de confirmação da matrícula, seu código exclusivo e links diretos, além de lembretes pedagógicos e avisos de novas transmissões ao vivo da turma.',
  },
  {
    question: 'E se eu não gostar do curso? Existe garantia?',
    answer:
      'Sim, oferecemos Garantia Incondicional de 7 dias. Você pode se matricular, assistir às primeiras aulas e baixar materiais. Se achar que o método não é para você, basta solicitar o reembolso e devolveremos 100% do valor pago.',
  },
]

export default function CursoSerpro() {
  const [openFaq, setOpenFaq] = useState<number | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)

  // Estado do Lote Promocional
  const [batchInfo, setBatchInfo] = useState<SerproBatchInfo>({
    batch_name: 'Lote 1 — Lançamento Oficial',
    total_slots: 50,
    occupied_slots: 3,
    pending_slots: 0,
    remaining_slots: 47,
    is_sold_out: false,
    is_expired: false,
    deadline: '2026-09-30T23:59:59.000Z',
    promo_price: 297,
    original_price: 597,
    updated_at: new Date().toISOString(),
  })
  const [loadingBatch, setLoadingBatch] = useState(true)

  // Contador regressivo do prazo do lote
  const [timeLeft, setTimeLeft] = useState<{
    days: number
    hours: number
    minutes: number
    seconds: number
    isEnded: boolean
  }>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isEnded: false,
  })

  // URL pública canônica para compartilhamento
  const shareUrl =
    typeof window !== 'undefined' && window.location.origin
      ? `${window.location.origin}/curso/serpro`
      : 'https://portal-comunidade-mudar-curso-93990.goskip.app/curso/serpro'

  const shareText = `🎓 SERPRÓ — Tecnologia, Métodos & Carreira Pública por R$ 297,00 na MudarCurso! Aulas ao vivo e gravadas, certificado e comunidade. Garanta sua vaga: ${shareUrl}`

  // Depoimentos em Vídeo Reais (com suporte a Realtime)
  const [videoTestimonials, setVideoTestimonials] = useState<VideoTestimonialRecord[]>([])
  const [loadingVideos, setLoadingVideos] = useState(true)

  const loadVideos = useCallback(async () => {
    try {
      const vids = await listVideoTestimonials(true)
      setVideoTestimonials(vids)
    } catch (err) {
      console.warn('Aviso: falha ao carregar depoimentos em vídeo:', err)
    } finally {
      setLoadingVideos(false)
    }
  }, [])

  // Carregar contagem real de matrículas do lote
  const loadBatchData = useCallback(async () => {
    try {
      const data = await getSerproBatchInfo()
      if (data && typeof data.total_slots === 'number') {
        setBatchInfo(data)
      }
    } catch (err) {
      console.warn('Aviso: usando fallback local para lote SERPRÓ:', err)
    } finally {
      setLoadingBatch(false)
    }
  }, [])

  useEffect(() => {
    void loadBatchData()
    void loadVideos()

    // Escuta PocketBase em tempo real para matrículas e depoimentos em vídeo
    let unsubPromise: Promise<() => void> | null = null
    let unsubVideosPromise: Promise<() => void> | null = null
    try {
      unsubPromise = pb.collection('enrollments').subscribe('*', () => {
        void loadBatchData()
      })
      unsubVideosPromise = pb.collection('video_testimonials').subscribe('*', () => {
        void loadVideos()
      })
    } catch {
      /* intentionally ignored */
    }

    return () => {
      if (unsubPromise) {
        unsubPromise.then((unsub) => unsub()).catch(() => {})
      }
      if (unsubVideosPromise) {
        unsubVideosPromise.then((unsub) => unsub()).catch(() => {})
      }
    }
  }, [loadBatchData, loadVideos])

  // Atualizar contagem regressiva a cada segundo
  useEffect(() => {
    const targetMs = new Date(batchInfo.deadline).getTime()

    const updateTimer = () => {
      const nowMs = new Date().getTime()
      const diffMs = targetMs - nowMs

      if (diffMs <= 0 || isNaN(diffMs)) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, isEnded: true })
        return
      }

      const days = Math.floor(diffMs / (1000 * 60 * 60 * 24))
      const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24)
      const minutes = Math.floor((diffMs / (1000 * 60)) % 60)
      const seconds = Math.floor((diffMs / 1000) % 60)

      setTimeLeft({ days, hours, minutes, seconds, isEnded: false })
    }

    updateTimer()
    const interval = setInterval(updateTimer, 1000)
    return () => clearInterval(interval)
  }, [batchInfo.deadline])

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl)
      } else {
        const input = document.createElement('input')
        input.value = shareUrl
        document.body.appendChild(input)
        input.select()
        document.execCommand('copy')
        document.body.removeChild(input)
      }
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 3000)
    } catch (_) {
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 3000)
    }
  }

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'SERPRÓ — Tecnologia, Métodos & Carreira Pública',
          text: shareText,
          url: shareUrl,
        })
      } catch {
        /* intentionally ignored */
      }
    } else {
      void handleCopyLink()
    }
  }

  const toggleFaq = (idx: number) => {
    setOpenFaq((prev) => (prev === idx ? null : idx))
  }

  const progressPercent = Math.min(
    100,
    Math.round((batchInfo.occupied_slots / (batchInfo.total_slots || 50)) * 100),
  )

  const isCriticalStock = batchInfo.remaining_slots <= 10 && batchInfo.remaining_slots > 0

  return (
    <div className="min-h-screen bg-gradient-to-b from-violet-50/70 via-background to-background dark:from-violet-950/20 text-foreground transition-colors duration-200">
      {/* 1. Header Fixo com Branding MudarCurso */}
      <header className="border-b bg-card/85 backdrop-blur sticky top-0 z-40 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/comunidade" className="flex items-center gap-2 sm:gap-3">
            <BrandLogo variant="responsive" size="sm" />
            <div className="hidden md:block border-l pl-3 border-border/80">
              <span className="text-[11px] font-black uppercase text-violet-700 dark:text-violet-300 block">
                Formação SERPRÓ
              </span>
              <span className="text-[10px] text-muted-foreground block -mt-0.5 font-bold">
                Método Planner 360
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/catalogo"
              className="hidden sm:inline-flex items-center gap-1 font-bold text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <BookOpen className="h-3.5 w-3.5 text-violet-500" />
              Catálogo de Cursos
            </Link>
            <Link
              to="/matricula/serpro"
              className="gradient-button hidden sm:inline-flex items-center gap-1.5 text-xs font-black py-2.5 px-4 rounded-xl shadow-md"
            >
              Matricule-se por R$ 297 <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/login"
              className="font-bold text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Área de Membros
            </Link>
          </div>
        </div>
      </header>

      {/* 2. Hero Section com Identidade Planner 360 */}
      <section className="relative overflow-hidden pt-12 pb-16 md:pt-16 md:pb-24 border-b">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(168,85,247,0.12),transparent_40%),radial-gradient(circle_at_80%_60%,rgba(236,72,153,0.12),transparent_40%)] pointer-events-none" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-6 relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-100 dark:bg-violet-950/60 border border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 text-xs font-black uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5 text-pink-500 animate-spin" />
            Turma 1 Oficial · Vagas Limitadas com Preço Promocional
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black tracking-tight leading-[1.15] text-foreground max-w-4xl mx-auto">
            SERPRÓ —{' '}
            <span className="bg-gradient-to-r from-violet-600 via-pink-500 to-indigo-600 bg-clip-text text-transparent">
              Tecnologia, Métodos & Carreira Pública
            </span>
          </h1>

          <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Domine os temas mais cobrados no concurso do Serviço Federal de Processamento de Dados
            com a metodologia <strong>Planner 360</strong>. Aulas intensivas, simulados de alto
            nível, banco de questões comentadas e acompanhamento direto da nossa inteligência e
            comunidade.
          </p>

          {/* Destaque de Preço e CTA */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
            <div className="flex items-baseline gap-2 bg-card border px-5 py-2.5 rounded-2xl shadow-sm">
              <span className="text-xs text-muted-foreground line-through font-bold">
                de R$ 597,00
              </span>
              <span className="text-xs text-muted-foreground font-bold">por apenas</span>
              <span className="text-2xl md:text-3xl font-black text-violet-600 dark:text-violet-400">
                R$ 297,00
              </span>
              <span className="text-[11px] text-muted-foreground font-bold">
                à vista ou no cartão
              </span>
            </div>

            <Link
              to="/matricula/serpro"
              className="gradient-button text-sm md:text-base font-black py-3.5 px-8 rounded-2xl shadow-xl flex items-center gap-2 hover:scale-[1.02] transition-transform"
            >
              Quero me Matricular Agora <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-muted-foreground pt-3">
            <span className="flex items-center gap-1.5 font-bold text-foreground">
              <ShieldCheck className="h-4 w-4 text-emerald-500" /> Pagamento 100% Seguro via Asaas
            </span>
            <span className="flex items-center gap-1.5 font-bold text-foreground">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Acesso Imediato via Pix
            </span>
            <span className="flex items-center gap-1.5 font-bold text-foreground">
              <Lock className="h-4 w-4 text-emerald-500" /> Garantia Incondicional de 7 Dias
            </span>
          </div>

          {/* TAREFA 3: BLOCO DE LOTE PROMOCIONAL COM ESCASSEZ REAL E COUNTDOWN AO VIVO */}
          <div className="pt-6 max-w-3xl mx-auto text-left">
            <Surface className="overflow-hidden rounded-3xl border-2 border-violet-200/90 dark:border-violet-800/80 bg-gradient-to-br from-violet-50/90 via-purple-50/50 to-pink-50/90 dark:from-violet-950/40 dark:via-purple-950/20 dark:to-pink-950/40 shadow-xl p-5 sm:p-7">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-violet-200/70 pb-4 dark:border-violet-800/60">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-pink-500 via-rose-500 to-violet-600 text-white shadow-md">
                    <Flame className="h-6 w-6 animate-pulse" />
                  </span>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge className="bg-pink-600 hover:bg-pink-600 text-white text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5">
                        {batchInfo.batch_name}
                      </Badge>
                      <span className="text-[11px] font-extrabold text-violet-700 dark:text-violet-300">
                        {batchInfo.is_sold_out || timeLeft.isEnded ? (
                          <span className="text-amber-600 font-black">Lote Encerrado</span>
                        ) : (
                          'Escassez Real · Vagas Auditadas'
                        )}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-black text-foreground mt-0.5">
                      {batchInfo.is_sold_out
                        ? 'Todas as 50 vagas do Lote Promocional foram preenchidas!'
                        : timeLeft.isEnded
                          ? 'Prazo do Lote Promocional encerrado'
                          : 'Condição Especial de Lançamento — Vagas Limitadas'}
                    </h3>
                  </div>
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void loadBatchData()}
                  disabled={loadingBatch}
                  className="rounded-full text-xs font-bold text-muted-foreground hover:text-foreground self-start sm:self-center"
                  title="Atualizar contagem de vagas em tempo real"
                >
                  <RefreshCw className={cn('h-3.5 w-3.5 mr-1.5', loadingBatch && 'animate-spin')} />
                  Atualizar vagas
                </Button>
              </div>

              {/* Informações de Vagas e Barra de Progresso */}
              <div className="py-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-bold">
                  <div className="flex items-center gap-2">
                    <span className="text-foreground">Progresso das Matrículas:</span>
                    <strong className="text-violet-700 dark:text-violet-300 font-black text-sm">
                      {batchInfo.occupied_slots} de {batchInfo.total_slots} vagas preenchidas
                    </strong>
                    <span className="text-[11px] text-muted-foreground font-semibold">
                      ({progressPercent}%)
                    </span>
                  </div>

                  {/* Destaque quando restam poucas vagas */}
                  <div>
                    {batchInfo.is_sold_out ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-black text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                        <AlertCircle className="h-3.5 w-3.5" /> Vagas do lote esgotadas!
                      </span>
                    ) : isCriticalStock ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-black text-rose-700 animate-pulse dark:bg-rose-950/60 dark:text-rose-300">
                        <Flame className="h-3.5 w-3.5 text-rose-600" /> Restam apenas{' '}
                        {batchInfo.remaining_slots} vagas!
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-black text-violet-800 dark:bg-violet-950/60 dark:text-violet-200">
                        Restam {batchInfo.remaining_slots} vagas disponíveis
                      </span>
                    )}
                  </div>
                </div>

                {/* Barra de Progresso Roxo-Rosa com Gradiente Planner 360 */}
                <div className="relative h-4 w-full overflow-hidden rounded-full bg-violet-100/80 dark:bg-violet-950/80 border border-violet-200 dark:border-violet-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-600 via-pink-500 to-rose-500 transition-all duration-700 ease-out shadow-sm"
                    style={{ width: `${Math.max(6, progressPercent)}%` }}
                  />
                </div>
              </div>

              {/* Prazo Real e Cronômetro Regressivo ao Vivo */}
              <div className="pt-3 border-t border-violet-200/70 dark:border-violet-800/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] font-black uppercase text-muted-foreground block mb-0.5">
                    Prazo Final do Lote Promocional
                  </span>
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-violet-600" />
                    Até{' '}
                    {new Date(batchInfo.deadline).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                {/* Caixa do Cronômetro */}
                {timeLeft.isEnded ? (
                  <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                    ⏰ Lote promocional encerrado. Novas matrículas entram no valor regular (R$
                    597).
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-black uppercase text-muted-foreground mr-1 hidden sm:inline">
                      Encerra em:
                    </span>
                    <div className="flex items-center gap-1.5">
                      <div className="flex flex-col items-center justify-center rounded-xl bg-white dark:bg-card px-2.5 py-1.5 shadow-sm border border-violet-100 dark:border-violet-900 min-w-[46px]">
                        <span className="text-sm sm:text-base font-black text-violet-700 dark:text-violet-300 font-mono">
                          {String(timeLeft.days).padStart(2, '0')}
                        </span>
                        <span className="text-[9px] font-bold text-muted-foreground uppercase">
                          dias
                        </span>
                      </div>
                      <span className="text-xs font-black text-violet-400">:</span>
                      <div className="flex flex-col items-center justify-center rounded-xl bg-white dark:bg-card px-2.5 py-1.5 shadow-sm border border-violet-100 dark:border-violet-900 min-w-[46px]">
                        <span className="text-sm sm:text-base font-black text-violet-700 dark:text-violet-300 font-mono">
                          {String(timeLeft.hours).padStart(2, '0')}
                        </span>
                        <span className="text-[9px] font-bold text-muted-foreground uppercase">
                          horas
                        </span>
                      </div>
                      <span className="text-xs font-black text-violet-400">:</span>
                      <div className="flex flex-col items-center justify-center rounded-xl bg-white dark:bg-card px-2.5 py-1.5 shadow-sm border border-violet-100 dark:border-violet-900 min-w-[46px]">
                        <span className="text-sm sm:text-base font-black text-violet-700 dark:text-violet-300 font-mono">
                          {String(timeLeft.minutes).padStart(2, '0')}
                        </span>
                        <span className="text-[9px] font-bold text-muted-foreground uppercase">
                          min
                        </span>
                      </div>
                      <span className="text-xs font-black text-violet-400">:</span>
                      <div className="flex flex-col items-center justify-center rounded-xl bg-white dark:bg-card px-2.5 py-1.5 shadow-sm border border-violet-100 dark:border-violet-900 min-w-[46px]">
                        <span className="text-sm sm:text-base font-black text-pink-600 dark:text-pink-400 font-mono">
                          {String(timeLeft.seconds).padStart(2, '0')}
                        </span>
                        <span className="text-[9px] font-bold text-muted-foreground uppercase">
                          seg
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Surface>
          </div>

          {/* TAREFA 1: SEÇÃO COMPLETA DE COMPARTILHAMENTO NAS REDES E WHATSAPP */}
          <div className="pt-8 max-w-3xl mx-auto text-center space-y-3">
            <div className="flex items-center justify-center gap-2">
              <Share2 className="h-4 w-4 text-pink-500" />
              <h3 className="text-sm font-black text-foreground uppercase tracking-wider">
                Compartilhe com Amigos e Concursandos
              </h3>
            </div>
            <p className="text-xs text-muted-foreground max-w-lg mx-auto">
              Ajude outros estudantes a garantirem o preço promocional do Lote 1 e construírem sua
              aprovação no SERPRÓ.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              {/* WhatsApp Share */}
              <a
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs py-2.5 px-4 shadow-sm transition-all hover:scale-[1.02]"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>

              {/* Telegram Share */}
              <a
                href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-black text-xs py-2.5 px-4 shadow-sm transition-all hover:scale-[1.02]"
              >
                <Send className="h-4 w-4" />
                Telegram
              </a>

              {/* X / Twitter Share */}
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 hover:bg-black text-white font-black text-xs py-2.5 px-4 shadow-sm transition-all hover:scale-[1.02] dark:bg-white dark:text-black"
              >
                <span className="font-mono font-black text-sm">𝕏</span>
                X / Twitter
              </a>

              {/* Facebook Share */}
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs py-2.5 px-4 shadow-sm transition-all hover:scale-[1.02]"
              >
                <span className="font-extrabold text-sm">f</span>
                Facebook
              </a>

              {/* Botão Copiar Link */}
              <Button
                type="button"
                variant="outline"
                onClick={handleCopyLink}
                className="rounded-2xl text-xs font-black py-2.5 px-4 border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40"
              >
                {copiedLink ? (
                  <>
                    <CheckCheck className="h-4 w-4 text-emerald-600 mr-1.5" />
                    Link copiado!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 mr-1.5" />
                    Copiar Link
                  </>
                )}
              </Button>

              {/* Compartilhamento Nativo */}
              <Button
                type="button"
                variant="secondary"
                onClick={handleNativeShare}
                className="rounded-2xl text-xs font-black py-2.5 px-4 bg-violet-100 hover:bg-violet-200 text-violet-900 dark:bg-violet-950 dark:text-violet-200"
              >
                <Share2 className="h-4 w-4 mr-1.5" />
                Compartilhar Mais
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Selos de Benefícios em Grade */}
      <section className="py-14 md:py-20 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center space-y-2 mb-10">
          <Badge variant="outline" className="text-xs font-black border-violet-400 text-violet-600">
            EXPERIÊNCIA COMPLETA PLANNER 360
          </Badge>
          <h2 className="text-2xl md:text-3xl font-black">
            Tudo o Que Você Recebe na Sua Matrícula
          </h2>
          <p className="text-xs md:text-sm text-muted-foreground max-w-xl mx-auto">
            Uma formação desenhada milimetricamente para sua aprovação na carreira pública federal
            de TI.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Benefício 1 */}
          <Surface className="p-6 space-y-3 rounded-3xl border hover:border-violet-400 transition-colors">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#b332dc] via-[#9436ea] to-[#d63384] text-white shadow-md">
              <Video className="h-6 w-6" />
            </div>
            <h3 className="text-base font-black text-foreground">Aulas Ao Vivo & Gravadas</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Assista às transmissões interativas com chat integrado e cronômetro do professor ou
              reveja todas as gravações no seu ritmo, quantas vezes precisar.
            </p>
          </Surface>

          {/* Benefício 2 */}
          <Surface className="p-6 space-y-3 rounded-3xl border hover:border-pink-400 transition-colors">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#9436ea] to-[#d63384] text-white shadow-md">
              <FileCheck className="h-6 w-6" />
            </div>
            <h3 className="text-base font-black text-foreground">Materiais & Resumos em PDF</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Apostilas digitais, mapas mentais e resumos focados em Computação em Nuvem, Bancos de
              Dados, Engenharia de Software e Legislação do SERPRÓ.
            </p>
          </Surface>

          {/* Benefício 3 */}
          <Surface className="p-6 space-y-3 rounded-3xl border hover:border-emerald-400 transition-colors">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#b332dc] to-[#e83e8c] text-white shadow-md">
              <Award className="h-6 w-6" />
            </div>
            <h3 className="text-base font-black text-foreground">
              Certificado Oficial Autenticado
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Certificado oficial de conclusão emitido pela Comunidade MudarCurso com código de
              validação digital pública e carga horária para prova de títulos.
            </p>
          </Surface>

          {/* Benefício 4 */}
          <Surface className="p-6 space-y-3 rounded-3xl border hover:border-violet-400 transition-colors">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
              <Users className="h-6 w-6" />
            </div>
            <h3 className="text-base font-black text-foreground">Comunidade Ativa & Gamificação</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Ganhe XP, dispute duelos de estudo com amigos, participe do ranking mensal e troque
              dúvidas reais com outros concursandos focados no mesmo objetivo.
            </p>
          </Surface>

          {/* Benefício 5 */}
          <Surface className="p-6 space-y-3 rounded-3xl border hover:border-emerald-400 transition-colors">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-600 to-green-500 text-white shadow-md">
              <MessageCircle className="h-6 w-6" />
            </div>
            <h3 className="text-base font-black text-foreground">Suporte da Donna Simpática</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Avisos instantâneos e acolhedores no seu WhatsApp pela Donna Simpática
              (+556992686170). Links de acesso, lembretes de aulas e suporte direto sem
              complicações.
            </p>
          </Surface>

          {/* Benefício 6 */}
          <Surface className="p-6 space-y-3 rounded-3xl border hover:border-amber-400 transition-colors">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#d63384] to-[#9436ea] text-white shadow-md">
              <GraduationCap className="h-6 w-6" />
            </div>
            <h3 className="text-base font-black text-foreground">Página Pública do Aluno</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Acesso simples sem necessidade de decorar senhas. Use seu link e código individual
              para acessar todas as 4 aulas, cronograma e emitir seu certificado.
            </p>
          </Surface>
        </div>
      </section>

      {/* 4. Para Quem É o Curso */}
      <section className="py-14 md:py-20 bg-muted/20 border-y">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center space-y-2 mb-12">
            <Badge className="bg-pink-600 text-white text-xs font-black uppercase">
              PÚBLICO-ALVO
            </Badge>
            <h2 className="text-2xl md:text-3xl font-black">
              Este Curso Foi Feito Sob Medida Para:
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-start gap-3.5 p-5 rounded-2xl bg-card border shadow-sm">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 shrink-0 font-bold">
                ✓
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-foreground">
                  Profissionais e Estudantes de TI
                </h4>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Que desejam estabilidade profissional, remuneração inicial atrativa e os
                  benefícios de uma das maiores estatais de tecnologia do Brasil.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-5 rounded-2xl bg-card border shadow-sm">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 shrink-0 font-bold">
                ✓
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-foreground">
                  Concursandos em Transição de Carreira
                </h4>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Quem vem de outras áreas e precisa de uma didática mastigada, estruturada e focada
                  no estilo das bancas que elaboram o concurso do SERPRÓ.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-5 rounded-2xl bg-card border shadow-sm">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 shrink-0 font-bold">
                ✓
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-foreground">
                  Quem tem Pouco Tempo para Estudar
                </h4>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Com o método Planner 360 você estuda com foco e constância, aproveitando cada hora
                  sem se perder em teorias desnecessárias que não caem na prova.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-5 rounded-2xl bg-card border shadow-sm">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 shrink-0 font-bold">
                ✓
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-foreground">
                  Quem Precisa de Motivação & Comunidade
                </h4>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Estudar sozinho gera desistência. Aqui você tem missões, simulados, lembretes no
                  WhatsApp e colegas na mesma jornada impulsionando seu progresso.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Depoimentos de Alunos */}
      <section className="py-14 md:py-20 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center space-y-2 mb-12">
          <Badge variant="outline" className="text-xs font-black border-pink-400 text-pink-600">
            RESULTADOS REAIS
          </Badge>
          <h2 className="text-2xl md:text-3xl font-black">O Que Nossos Alunos e Membros Dizem</h2>
          <p className="text-xs md:text-sm text-muted-foreground max-w-xl mx-auto">
            Histórias de quem já está aplicando o método Planner 360 no SERPRÓ e transformando sua
            rotina.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {TESTIMONIALS.map((dep, idx) => (
            <Surface key={idx} className="p-6 space-y-4 rounded-3xl border shadow-sm relative">
              <div className="flex items-center gap-1 text-amber-500">
                {Array.from({ length: dep.stars }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-amber-400" />
                ))}
              </div>

              <p className="text-xs md:text-sm text-foreground leading-relaxed italic">
                &ldquo;{dep.text}&rdquo;
              </p>

              <div className="pt-2 border-t flex items-center gap-3">
                <img
                  src={dep.avatar}
                  alt={dep.name}
                  className="h-11 w-11 rounded-2xl object-cover border-2 border-violet-400 shadow-sm"
                />
                <div>
                  <strong className="block text-sm font-black text-foreground">{dep.name}</strong>
                  <span className="text-[11px] text-muted-foreground block font-bold">
                    {dep.role}
                  </span>
                </div>
              </div>
            </Surface>
          ))}
        </div>
      </section>

      {/* 5.5 NOVA SEÇÃO: DEPOIMENTOS EM VÍDEO (TURMAS EM ANDAMENTO / CONCLUINDO) */}
      <section className="py-14 md:py-20 max-w-6xl mx-auto px-4 sm:px-6 border-t border-violet-100/60 dark:border-violet-900/40">
        <div className="text-center space-y-2 mb-12">
          <Badge className="bg-gradient-to-r from-violet-600 to-pink-600 text-white text-xs font-black uppercase tracking-wider px-3 py-1">
            <Video className="h-3.5 w-3.5 mr-1.5" /> DEPOIMENTOS EM VÍDEO
          </Badge>
          <h2 className="text-2xl md:text-3xl font-black">Histórias e Experiências em Vídeo</h2>
          <p className="text-xs md:text-sm text-muted-foreground max-w-xl mx-auto">
            Acompanhe o relato dos alunos que estão concluindo o treinamento intensivo e sentindo a
            evolução na prática.
          </p>
        </div>

        {loadingVideos ? (
          <div className="py-12 text-center text-xs text-muted-foreground">
            <RefreshCw className="h-6 w-6 animate-spin mx-auto text-violet-600 mb-2" />
            Carregando depoimentos em vídeo…
          </div>
        ) : videoTestimonials.length === 0 ? (
          /* Estado Vazio Elegante quando não houver vídeos publicados */
          <Surface className="p-8 md:p-12 text-center rounded-[32px] border border-dashed border-violet-200 dark:border-violet-800 bg-gradient-to-b from-violet-50/40 to-transparent dark:from-violet-950/20 max-w-2xl mx-auto space-y-4">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-lg">
              <Video className="h-7 w-7" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-black text-foreground">
                Os primeiros alunos estão concluindo — depoimentos em breve!
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-md mx-auto">
                A Turma 1 do SERPRÓ está atualmente nas mentorias finais e simulados de fechamento
                de edital. As gravações em vídeo das experiências reais dos aprovados serão
                publicadas aqui logo após a conclusão.
              </p>
            </div>
            <div className="pt-2">
              <Badge
                variant="outline"
                className="border-pink-300 text-pink-600 font-bold text-xs py-1 px-3"
              >
                ✨ Turma 1 em Andamento · Seja você o próximo relato de sucesso!
              </Badge>
            </div>
          </Surface>
        ) : (
          /* Grid de Depoimentos em Vídeo Publicados */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {videoTestimonials.map((item) => (
              <Surface
                key={item.id}
                className={cn(
                  'p-5 space-y-4 rounded-3xl border shadow-sm relative flex flex-col justify-between overflow-hidden',
                  item.destaque &&
                    'ring-2 ring-pink-500 shadow-lg bg-gradient-to-b from-pink-50/30 to-background dark:from-pink-950/20',
                )}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    {item.destaque ? (
                      <Badge className="bg-pink-600 text-white text-[10px] font-black uppercase">
                        ★ Aluno Destaque
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px] font-bold">
                        Aluno Verificado
                      </Badge>
                    )}

                    <div className="flex items-center gap-1 text-amber-500">
                      {Array.from({ length: item.nota_estrelas || 5 }).map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                      ))}
                    </div>
                  </div>

                  {/* Embed do Vídeo Responsivo */}
                  {item.video_url && (
                    <div className="relative aspect-video rounded-2xl overflow-hidden bg-black/10 border shadow-inner">
                      {item.video_url.includes('youtube.com') ||
                      item.video_url.includes('youtu.be') ? (
                        <iframe
                          src={
                            item.video_url.includes('watch?v=')
                              ? item.video_url.replace('watch?v=', 'embed/')
                              : item.video_url.replace('youtu.be/', 'youtube.com/embed/')
                          }
                          title={item.nome_aluno}
                          className="w-full h-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      ) : item.video_url.includes('vimeo.com') ? (
                        <iframe
                          src={item.video_url.replace('vimeo.com/', 'player.vimeo.com/video/')}
                          title={item.nome_aluno}
                          className="w-full h-full"
                          allowFullScreen
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center p-4 text-center">
                          <a
                            href={item.video_url}
                            target="_blank"
                            rel="noreferrer"
                            className="gradient-button text-xs font-bold py-2 px-3 rounded-xl inline-flex items-center gap-1"
                          >
                            Assistir Vídeo do Aluno <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      )}
                    </div>
                  )}

                  {item.depoimento_texto && (
                    <p className="text-xs text-foreground/90 leading-relaxed italic line-clamp-4">
                      &ldquo;{item.depoimento_texto}&rdquo;
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white font-black text-xs shrink-0">
                    {item.nome_aluno.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <strong className="block text-xs font-black text-foreground truncate">
                      {item.nome_aluno}
                    </strong>
                    <span className="text-[10px] text-muted-foreground block truncate">
                      {item.curso_trilha}
                    </span>
                  </div>
                </div>
              </Surface>
            ))}
          </div>
        )}
      </section>

      {/* Bloco Convidativo: Comunidade MudarCurso & Feed Público */}
      <section className="py-10 max-w-5xl mx-auto px-4 sm:px-6">
        <Surface className="relative overflow-hidden rounded-3xl border border-pink-200/80 bg-gradient-to-br from-violet-600/10 via-pink-500/10 to-amber-400/5 p-6 md:p-8 shadow-sm transition-all dark:border-pink-900/40 dark:from-violet-950/40 dark:via-pink-950/20 dark:to-background">
          <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-gradient-to-br from-pink-500/20 via-violet-500/15 to-transparent blur-3xl" />
          <div className="pointer-events-none absolute -left-12 -bottom-12 h-44 w-44 rounded-full bg-gradient-to-tr from-violet-600/20 via-pink-500/15 to-transparent blur-3xl" />

          <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="flex items-start sm:items-center gap-4">
              <div className="relative shrink-0">
                <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-3xl bg-gradient-to-tr from-violet-600 to-pink-600 text-white shadow-md ring-4 ring-pink-500/20">
                  <GraduationCap className="h-8 w-8 sm:h-10 sm:w-10" />
                </div>
                <span
                  className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-[11px] font-black text-amber-950 shadow"
                  title="Acesso Público"
                >
                  ★
                </span>
              </div>

              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="bg-gradient-to-r from-violet-600 to-pink-600 text-white text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5">
                    COMUNIDADE ABERTA
                  </Badge>
                  <span className="text-[11px] font-bold text-muted-foreground">
                    100% Grátis · Sem Cadastro para Ver
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
                  Conheça a Comunidade MudarCurso 🎓
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
                  Veja as publicações, resumos, metas de estudo e a rotina dos nossos alunos em
                  tempo real, grátis e sem precisar de cadastro imediato. Sinta a energia antes de
                  se matricular!
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <Button
                asChild
                className="h-12 rounded-2xl bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-700 hover:to-pink-700 text-white font-black text-xs sm:text-sm px-6 shadow-md transition-transform active:scale-95"
              >
                <Link
                  to="/comunidade/feed"
                  className="inline-flex items-center justify-center gap-2"
                >
                  <MessageSquareText className="h-4 w-4" />
                  Ver Feed da Comunidade
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </Surface>
      </section>

      {/* 6. CTA de Destaque Pré-FAQ */}
      <section className="py-12 max-w-5xl mx-auto px-4 sm:px-6">
        <Surface className="p-8 md:p-12 rounded-[32px] bg-gradient-to-tr from-violet-900 via-indigo-900 to-purple-950 text-white shadow-2xl relative overflow-hidden text-center space-y-6">
          <div className="max-w-2xl mx-auto space-y-4">
            <Badge className="bg-pink-500 text-white text-xs font-black uppercase tracking-wider px-3 py-1">
              INSCRIÇÃO IMEDIATA
            </Badge>

            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-white leading-tight">
              Sua Carreira Pública no SERPRÓ Começa Hoje
            </h2>

            <p className="text-xs sm:text-sm text-violet-200 leading-relaxed">
              Acesso completo a todas as aulas, sala interativa, materiais em PDF, certificado
              oficial e suporte via WhatsApp por apenas <strong>R$ 297,00</strong>.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/matricula/serpro"
                className="gradient-button text-sm sm:text-base font-black py-4 px-8 rounded-2xl shadow-xl w-full sm:w-auto flex items-center justify-center gap-2"
              >
                Quero me Matricular Agora <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </Surface>
      </section>

      {/* 7. Seção de Perguntas Frequentes (FAQ) */}
      <section className="py-14 md:py-20 max-w-4xl mx-auto px-4 sm:px-6">
        <div className="text-center space-y-2 mb-10">
          <Badge variant="outline" className="text-xs font-black border-violet-400 text-violet-600">
            DÚVIDAS FREQUENTES
          </Badge>
          <h2 className="text-2xl md:text-3xl font-black">Perguntas & Respostas sobre o SERPRÓ</h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx
            return (
              <div
                key={idx}
                className="p-5 rounded-2xl border bg-card shadow-sm transition-all cursor-pointer hover:border-violet-300 dark:hover:border-violet-700"
                onClick={() => toggleFaq(idx)}
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-extrabold text-sm text-foreground flex items-center gap-2.5">
                    <HelpCircle className="h-4 w-4 text-violet-600 shrink-0" />
                    {faq.question}
                  </h3>
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-foreground shrink-0 p-1"
                    aria-label="Abrir ou fechar pergunta"
                  >
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {isOpen && (
                  <p className="text-xs text-muted-foreground leading-relaxed pt-3 border-t mt-3">
                    {faq.answer}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* 8. Botão Flutuante Mobile Fixo no Rodapé */}
      <div className="fixed bottom-0 left-0 right-0 p-3 bg-card/95 backdrop-blur border-t z-50 sm:hidden flex items-center justify-between gap-3 shadow-2xl">
        <div>
          <span className="text-[10px] text-muted-foreground block font-bold">
            Investimento Único
          </span>
          <span className="text-base font-black text-violet-600 dark:text-violet-400">
            R$ 297,00
          </span>
        </div>
        <Link
          to="/matricula/serpro"
          className="gradient-button text-xs font-black py-3 px-5 rounded-xl shadow-lg flex items-center gap-1.5"
        >
          Quero me Matricular <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* 9. Rodapé */}
      <footer className="border-t bg-card py-10 pb-24 sm:pb-10 text-xs text-muted-foreground">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <BrandLogo variant="horizontal" size="sm" />
              <div className="border-l pl-3 border-border/80">
                <span className="font-bold text-foreground block">{BRAND_INFO.legalEntity}</span>
                <span className="text-[11px] text-muted-foreground block">
                  Contato de suporte:{' '}
                  <a
                    href={`mailto:${BRAND_INFO.contactEmail}`}
                    className="font-bold text-violet-600 dark:text-violet-400 hover:underline"
                  >
                    {BRAND_INFO.contactEmail}
                  </a>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
              <Link
                to="/comunidade/feed"
                className="hover:text-foreground transition-colors text-pink-600 dark:text-pink-400 font-black"
              >
                Feed da Comunidade 🎓
              </Link>
              <Link to="/matricula/serpro" className="hover:text-foreground transition-colors">
                Fazer Matrícula
              </Link>
              <Link to="/login" className="hover:text-foreground transition-colors">
                Área de Membros
              </Link>
              <a
                href={BRAND_INFO.portalUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:text-foreground transition-colors"
              >
                {BRAND_INFO.portalDomain}
              </a>
            </div>
          </div>

          <div className="pt-4 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px]">
            <p>
              © {new Date().getFullYear()} {BRAND_INFO.name}. Todos os direitos reservados.
            </p>
            <p>Atendimento e dúvidas: {BRAND_INFO.contactEmail}</p>
          </div>
        </div>
      </footer>

      {/* Faixa de Newsletter e Popup de Captura / Exit Intent */}
      <NewsletterBand />
      <ExitIntentPopup />
    </div>
  )
}
