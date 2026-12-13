import React, { useState, useEffect } from 'react'
import {
  ExternalLink,
  FileText,
  Film,
  X,
  Lock,
  Sparkles,
  FlaskConical,
  FileArchive,
  Volume2,
  CheckCircle2,
  Play,
  Pause,
  Share2,
  MessageCircle,
  Twitter,
  Instagram,
  Music2,
  Code,
  Copy,
  Check,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Layers,
  HelpCircle,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  fileUrl,
  getCourseModuleBlocks,
  submitPollVote,
  listPollVotes,
  getPollVote,
} from '@/services/community'
import pb from '@/lib/pocketbase/client'
import type {
  ClassroomLessonRecord,
  LessonEmbedItem,
  LessonExternalLinkItem,
  LessonPremiumFeaturesConfig,
  CourseBonusItem,
  MagicAuthorBlock,
  PollVoteRecord,
} from '@/types/community'
import { downloadBonusHtml, formatMarkdownToHtml } from '@/lib/bonusExport'
import { MagicAuthorPlayerBlock } from '@/components/classroom/MagicAuthorPlayerBlock'
import { StructuredLessonPlayerView } from '@/components/courses/StructuredLessonPlayerView'
import { DedicatedVideoPlayer } from '@/components/classroom/DedicatedVideoPlayer'
import { EnhancedAudioPlayer } from '@/components/classroom/EnhancedAudioPlayer'
import { VideoFeedbackWidget } from '@/components/classroom/VideoFeedbackWidget'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from 'sonner'
import { trackEngagementEvent } from '@/services/engagementEventsService'
import { CourseCertificateModal } from '@/components/courses/CourseCertificateModal'
import { issueLessonCertificate, getLessonCertificate } from '@/services/courseCertificatesService'
import type { CourseCertificateRecord } from '@/types/community'
import {
  BarChart2,
  Gift,
  ShoppingBag,
  Rss,
  ThumbsUp,
  Rocket,
  CheckCircle,
  Eye,
  Download,
  BookOpen,
  Subtitles,
  Award,
} from 'lucide-react'

interface LessonPlayerModalProps {
  lesson: ClassroomLessonRecord | null
  open: boolean
  onClose: () => void
  courseTitle?: string
  courseModules?: any[]
  allLessons?: ClassroomLessonRecord[]
  onSelectLesson?: (lesson: ClassroomLessonRecord) => void
  onProgressUpdated?: () => void
  onOpenAdvancedEditor?: (lesson: ClassroomLessonRecord) => void
}

/**
 * Converte segundos ou strings de formato "MM:SS" / "HH:MM:SS" para segundos numéricos
 */
function parseTimeToSeconds(timeStr?: string): number | null {
  if (!timeStr) return null
  const cleaned = timeStr.trim()
  if (/^\d+$/.test(cleaned)) return parseInt(cleaned, 10)

  const parts = cleaned.split(':').map((p) => parseInt(p, 10))
  if (parts.some(isNaN)) return null

  if (parts.length === 2) {
    return parts[0] * 60 + parts[1]
  }
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2]
  }
  return null
}

/**
 * Converte URLs de YouTube para formato embed seguro com parâmetros start e end
 */
function getYouTubeEmbedUrl(url: string, start?: string, end?: string): string | null {
  if (!url) return null
  const ytMatch = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/,
  )
  if (!ytMatch || !ytMatch[1]) return null

  const videoId = ytMatch[1]
  const params = new URLSearchParams()
  params.set('rel', '0')
  const startSec = parseTimeToSeconds(start)
  const endSec = parseTimeToSeconds(end)
  if (startSec !== null && startSec >= 0) params.set('start', String(startSec))
  if (endSec !== null && endSec > 0) params.set('end', String(endSec))

  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`
}

/**
 * Converte URLs de Vimeo para formato embed
 */
function getVimeoEmbedUrl(url: string, start?: string): string | null {
  if (!url) return null
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (!vimeoMatch || !vimeoMatch[1]) return null

  const videoId = vimeoMatch[1]
  const startSec = parseTimeToSeconds(start)
  const hash = startSec ? `#t=${startSec}s` : ''
  return `https://player.vimeo.com/video/${videoId}${hash}`
}

export function LessonPlayerModal({
  lesson,
  open,
  onClose,
  courseTitle,
  courseModules,
  allLessons,
  onSelectLesson,
  onProgressUpdated,
  onOpenAdvancedEditor,
}: LessonPlayerModalProps) {
  const { user } = useAuth()
  const [completedLabTasks, setCompletedLabTasks] = useState<Record<string, boolean>>({})
  const [activeTab, setActiveTab] = useState<'video' | 'lab' | 'scorm' | 'links'>('video')

  // Estado local para interações de enquete com persistência em poll_votes
  const [selectedPollOption, setSelectedPollOption] = useState<string | null>(null)
  const [pollVoted, setPollVoted] = useState(false)
  const [pollVotesList, setPollVotesList] = useState<PollVoteRecord[]>([])
  const [isSubmittingPollVote, setIsSubmittingPollVote] = useState(false)

  // Estado local para flashcards interativos (flip + paginação + mini-quiz)
  const [currentCardIndex, setCurrentCardIndex] = useState(0)
  const [isCardFlipped, setIsCardFlipped] = useState(false)
  const [cardQuizAnswers, setCardQuizAnswers] = useState<Record<string, number>>({})

  // Estado local para legendas (CC) no vídeo anexado
  const [showCaptions, setShowCaptions] = useState(true)
  const videoRef = React.useRef<HTMLVideoElement | null>(null)

  // Estado local para cópia de código
  const [copiedCode, setCopiedCode] = useState(false)

  // Estado local para emissão e exibição do certificado da aula
  const [lessonCertificate, setLessonCertificate] = useState<CourseCertificateRecord | null>(null)
  const [showCertificateModal, setShowCertificateModal] = useState(false)
  const [isIssuingCertificate, setIsIssuingCertificate] = useState(false)
  const [isLessonCompleted, setIsLessonCompleted] = useState(false)

  const [viewingMaterial, setViewingMaterial] = useState<CourseBonusItem | null>(null)

  // Blocos estruturados do módulo/aula (MagicAuthor Etapa 3)
  const [moduleBlocks, setModuleBlocks] = useState<MagicAuthorBlock[]>([])

  // Estado de controle de tempo e progresso da aula atual para instrumentação
  const [watchSeconds, setWatchSeconds] = useState(0)
  const [recordedMilestones, setRecordedMilestones] = useState<{
    p25: boolean
    p50: boolean
    p75: boolean
    completed: boolean
  }>({ p25: false, p50: false, p75: false, completed: false })

  // 1. Registro automático de início da aula (lesson_started)
  useEffect(() => {
    if (!open || !lesson) return
    setWatchSeconds(0)
    setCardQuizAnswers({})
    setRecordedMilestones({ p25: false, p50: false, p75: false, completed: false })

    // Verifica se a aula já foi concluída e se já possui certificado emitido
    if (user?.id) {
      void getLessonCertificate(lesson.id, user.id).then((cert) => {
        if (cert) {
          setLessonCertificate(cert)
          setIsLessonCompleted(true)
        }
      })

      void pb
        .collection('classroom_lesson_progress')
        .getFirstListItem(
          `user = "${user.id}" && lesson = "${lesson.id}" && status = "concluida"`,
          {
            requestKey: null,
          },
        )
        .then((rec) => {
          if (rec) setIsLessonCompleted(true)
        })
        .catch(() => {
          // fallback para lesson_progress
          void pb
            .collection('lesson_progress')
            .getFirstListItem(
              `user = "${user.id}" && lesson = "${lesson.id}" && status = "concluida"`,
              {
                requestKey: null,
              },
            )
            .then((r2) => {
              if (r2) setIsLessonCompleted(true)
            })
            .catch(() => {})
        })
    }

    // Grava início da aula de forma idempotente
    void trackEngagementEvent({
      eventType: 'lesson_started',
      entityId: lesson.id,
      entityName: lesson.title,
      metadata: {
        track: lesson.track,
        duration_minutes: lesson.duration_minutes || 15,
        course_id: lesson.course_id,
        order: lesson.order,
      },
    })
  }, [open, lesson?.id, user?.id])

  // 2. Temporizador de tempo assistido e disparo de marcos de progresso
  useEffect(() => {
    if (!open || !lesson) return

    const interval = setInterval(() => {
      setWatchSeconds((prev) => {
        const next = prev + 5
        const totalDurationSec = (lesson.duration_minutes || 15) * 60
        const pct = (next / Math.max(totalDurationSec, 60)) * 100

        // Disparo de marco 25%
        if (pct >= 25 && !recordedMilestones.p25) {
          setRecordedMilestones((m) => ({ ...m, p25: true }))
          void trackEngagementEvent({
            eventType: 'lesson_progress_25',
            entityId: lesson.id,
            entityName: lesson.title,
            metadata: { watch_seconds: next, pct: 25 },
          })
        }

        // Disparo de marco 50%
        if (pct >= 50 && !recordedMilestones.p50) {
          setRecordedMilestones((m) => ({ ...m, p50: true }))
          void trackEngagementEvent({
            eventType: 'lesson_progress_50',
            entityId: lesson.id,
            entityName: lesson.title,
            metadata: { watch_seconds: next, pct: 50 },
          })
        }

        // Disparo de marco 75%
        if (pct >= 75 && !recordedMilestones.p75) {
          setRecordedMilestones((m) => ({ ...m, p75: true }))
          void trackEngagementEvent({
            eventType: 'lesson_progress_75',
            entityId: lesson.id,
            entityName: lesson.title,
            metadata: { watch_seconds: next, pct: 75 },
          })
        }

        return next
      })
    }, 5000)

    return () => {
      clearInterval(interval)
    }
  }, [open, lesson?.id, recordedMilestones])

  // 3. Ao fechar a aula ou desmontar, salva tempo assistido final (lesson_watch_time)
  useEffect(() => {
    return () => {
      if (lesson && watchSeconds >= 10) {
        void trackEngagementEvent({
          eventType: 'lesson_watch_time',
          entityId: lesson.id,
          entityName: lesson.title,
          metadata: { watch_seconds: watchSeconds },
        })
      }
    }
  }, [lesson?.id, watchSeconds])

  // 1.1 Reset e carregamento da Enquete em poll_votes quando a aula muda ou abre
  useEffect(() => {
    if (!open || !lesson) return
    let isMounted = true

    const pf = lesson.premium_features || {}
    const pollId = pf.enquete?.poll_id || `poll-lesson-${lesson.id}`

    setSelectedPollOption(null)
    setPollVoted(false)
    setPollVotesList([])
    setCurrentCardIndex(0)
    setIsCardFlipped(false)
    setCopiedCode(false)

    const loadPoll = async () => {
      if (!pf.enquete?.question) return
      try {
        const [existingVote, allVotes] = await Promise.all([
          user?.id ? getPollVote(pollId, user.id) : Promise.resolve(null),
          listPollVotes(pollId),
        ])
        if (!isMounted) return
        if (existingVote) {
          setSelectedPollOption(existingVote.option_id || existingVote.option_text || null)
          setPollVoted(true)
        }
        setPollVotesList(allVotes || [])
      } catch (err) {
        console.warn('Erro ao carregar votos da enquete da aula:', err)
      }
    }

    void loadPoll()
    return () => {
      isMounted = false
    }
  }, [open, lesson?.id, user?.id])

  useEffect(() => {
    if (!open || !lesson) return
    let isMounted = true
    const loadBlocks = async () => {
      try {
        const blocksMap = await getCourseModuleBlocks('domine-informatica')
        if (!isMounted) return

        let blks: MagicAuthorBlock[] = []

        // 1. Prioridade absoluta: vínculo direto por module_id na aula
        const targetModuleId = (lesson as any).module_id
        if (targetModuleId && blocksMap[targetModuleId]) {
          blks = blocksMap[targetModuleId]
        }

        // 2. Se a aula não tiver module_id, correlacionar com o módulo correspondente da ordem no curso Informática
        if (blks.length === 0) {
          const lessonOrder = lesson.order || 1
          // No curso Informática: M1..M10 têm 2 aulas cada (M1=1..2, M2=3..4, etc.), M11 tem aulas 21..24
          let inferredModuleOrder = 1
          if (lessonOrder <= 20) {
            inferredModuleOrder = Math.ceil(lessonOrder / 2)
          } else if (lessonOrder <= 24) {
            inferredModuleOrder = 11
          } else {
            inferredModuleOrder = 12 + Math.floor((lessonOrder - 25) / 2)
          }

          // Procurar por chaves que batam com id, mod-{order} ou ordem
          const possibleKeys = [`mod-${inferredModuleOrder}`, `modulo-${inferredModuleOrder}`]

          for (const k of possibleKeys) {
            if (blocksMap[k] && blocksMap[k].length > 0) {
              blks = blocksMap[k]
              break
            }
          }

          // Se ainda não encontrou pela chave simbólica, tentar encontrar pelos módulos cadastrados
          if (blks.length === 0) {
            try {
              const resMods = await pb.collection('course_modules').getList(1, 1, {
                filter: `course = "rquat03qlyrt9pz" && order = ${inferredModuleOrder}`,
                requestKey: null,
              })
              const modRec = resMods.items[0]
              if (modRec?.id && blocksMap[modRec.id]) {
                blks = blocksMap[modRec.id]
              }
            } catch {
              // fallback silencioso
            }
          }
        }

        // 3. Fallback final ordenado
        if (blks.length === 0 && blocksMap['mod-1']) {
          blks = blocksMap['mod-1']
        }

        setModuleBlocks(blks)
      } catch (err) {
        console.warn('Erro ao carregar blocos do módulo para o player:', err)
      }
    }
    void loadBlocks()
    return () => {
      isMounted = false
    }
  }, [open, lesson])

  if (!lesson) return null

  // Se a lição possui lesson_structure configurado, renderiza o modelo estruturado
  if (lesson.lesson_structure && Object.keys(lesson.lesson_structure).length > 0) {
    return (
      <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
        <DialogContent className="h-[100dvh] sm:h-auto sm:max-h-[94vh] overflow-y-auto w-full sm:max-w-5xl p-0 gap-0 rounded-none sm:rounded-3xl border border-border bg-background pb-[max(1rem,env(safe-area-inset-bottom))]">
          <StructuredLessonPlayerView
            lesson={lesson}
            courseTitle={
              courseTitle ||
              (lesson.track ? `Curso de ${lesson.track}` : 'Illustrator Profissional')
            }
            courseModules={courseModules}
            allLessons={allLessons}
            onClose={onClose}
            onSelectLesson={onSelectLesson}
            onProgressUpdated={onProgressUpdated}
            onOpenAdvancedEditor={onOpenAdvancedEditor}
          />
        </DialogContent>
      </Dialog>
    )
  }

  // ====================================================================
  // VERIFICAÇÃO DE REGRA PREMIUM (Bloqueio por Plano ou XP)
  // ====================================================================
  const isUserAdmin = user?.role === 'admin'
  const isPremiumLesson = Boolean(lesson.is_premium)
  const requiredXp = lesson.premium_min_xp || 0
  const userTotalXp = user?.xp_total || 0

  // Se for admin, nunca bloqueia; caso contrário, verifica requisitos de XP/Plano
  const isLockedByXp = isPremiumLesson && !isUserAdmin && userTotalXp < requiredXp

  const directVideoUrl = lesson.video_file ? fileUrl(lesson, lesson.video_file) : null
  const directPdfUrl = lesson.pdf_file ? fileUrl(lesson, lesson.pdf_file) : null
  const rawEmbeds: LessonEmbedItem[] = Array.isArray(lesson.embeds) ? lesson.embeds : []

  // URL da legenda da aula (se configurada)
  const lessonCaptionUrl =
    lesson.caption_url ||
    (lesson.premium_features as any)?.caption_url ||
    rawEmbeds.find((e) => e.caption_url)?.caption_url ||
    null

  // Áudio da aula: arquivo em campo dedicado, em embeds ou em URL de mídia
  const audioEmbed = rawEmbeds.find((em) => em.type === 'audio')
  const directAudioUrl = (lesson as any).audio_file
    ? fileUrl(lesson, (lesson as any).audio_file)
    : (lesson as any).audio_url || audioEmbed?.url || null
  const materialsList: CourseBonusItem[] = Array.isArray(lesson.materials)
    ? lesson.materials.filter((m) => m && m.active !== false)
    : []
  const externalLinks: LessonExternalLinkItem[] = Array.isArray(lesson.external_links)
    ? lesson.external_links
    : []
  const labConfig = lesson.lab_config
  const isLabActive = Boolean(labConfig?.enabled)
  const scormConfig = lesson.scorm_config
  const scormFileUrl = lesson.scorm_file
    ? fileUrl(lesson, lesson.scorm_file)
    : scormConfig?.file_url

  // URL do vídeo principal da aula
  const mainVideoEmbedUrl = lesson.video_url
    ? getYouTubeEmbedUrl(lesson.video_url) || getVimeoEmbedUrl(lesson.video_url)
    : null

  // ====================================================================
  // SUBSTITUIÇÃO DE TAGS DINÂMICAS CONFORME CAPTURA 3
  // {{nome_aluno}}, {{email_aluno}}, {{progresso}}, {{data_atual}},
  // {{nome_curso}}, {{instrutor}}, {{proxima_aula}}, {{dias_restantes}},
  // {{xp_total}}, {{nivel}}
  // ====================================================================
  const replaceDynamicTags = (text?: string): string => {
    if (!text) return ''

    const studentName = user?.name || user?.username || 'Aluno'
    const studentEmail = user?.email || 'aluno@comunidade.com'
    const progress = '45%'
    const currentDate = new Date().toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
    const courseName = lesson.track ? `Curso de ${lesson.track}` : 'Informática Essencial'
    const instructorName = 'Prof. Ronaldo Pereira'
    const nextLessonTitle = 'Próxima Aula Prática'
    const daysRemaining = '180 dias'
    const totalXp = String(user?.xp_total ?? 0)
    const currentLevel = `Nível ${user?.level ?? 1}`

    const map: Record<string, string> = {
      '{{nome_aluno}}': studentName,
      '{{email_aluno}}': studentEmail,
      '{{progresso}}': progress,
      '{{data_atual}}': currentDate,
      '{{nome_curso}}': courseName,
      '{{instrutor}}': instructorName,
      '{{proxima_aula}}': nextLessonTitle,
      '{{dias_restantes}}': daysRemaining,
      '{{xp_total}}': totalXp,
      '{{nivel}}': currentLevel,
    }

    let parsed = text
    for (const [tag, val] of Object.entries(map)) {
      parsed = parsed.split(tag).join(val)
    }
    return parsed
  }

  const renderedContent = replaceDynamicTags(lesson.content || '')
  const renderedDescription = replaceDynamicTags(lesson.description || '')
  const renderedTitle = replaceDynamicTags(lesson.title || '')

  const footnotes: string[] = Array.isArray(lesson.footnotes) ? lesson.footnotes : []
  const premiumFeatures: LessonPremiumFeaturesConfig = lesson.premium_features || {}
  const activePremiumFeatures = premiumFeatures.active_features || []

  const toggleLabTask = (taskId: string) => {
    setCompletedLabTasks((prev) => {
      const updated = { ...prev, [taskId]: !prev[taskId] }
      if (updated[taskId]) {
        toast.success('Tarefa do laboratório marcada como realizada!')
      }
      return updated
    })
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="h-[100dvh] sm:h-auto sm:max-h-[92vh] overflow-y-auto w-full sm:max-w-4xl p-0 gap-0 rounded-none sm:rounded-3xl border border-neutral-200 bg-white pb-[max(1rem,env(safe-area-inset-bottom))]">
        {/* Cabeçalho da Aula */}
        <div className="p-4 sm:p-6 border-b border-neutral-100 bg-neutral-50/50 rounded-t-none sm:rounded-t-3xl space-y-2 pr-12">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#8031dc] text-white">
                Aula #{lesson.order || 1}
              </span>
              <span className="text-xs font-semibold text-neutral-600">
                {lesson.track || 'Informática'}
              </span>
              <span className="text-xs text-neutral-400">•</span>
              <span className="text-xs font-medium text-neutral-500">
                {lesson.duration_minutes || 15} min
              </span>

              {isPremiumLesson && (
                <Badge className="bg-amber-100 text-amber-800 border-amber-300 text-[10px] font-bold gap-1">
                  <Sparkles className="w-3 h-3 text-amber-600" />
                  Premium
                </Badge>
              )}
            </div>
          </div>

          <DialogTitle className="text-xl sm:text-2xl font-black text-neutral-900 tracking-tight">
            {renderedTitle}
          </DialogTitle>

          {renderedDescription && (
            <DialogDescription className="text-xs leading-relaxed text-neutral-600">
              {renderedDescription}
            </DialogDescription>
          )}
        </div>

        {/* ================================================================
            SEÇÃO BLOQUEADA POR REGRA PREMIUM
            ================================================================ */}
        {isLockedByXp ? (
          <div className="p-8 text-center space-y-4 max-w-lg mx-auto py-12">
            <div className="w-16 h-16 rounded-3xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto shadow-sm">
              <Lock className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-black text-neutral-900">Conteúdo Exclusivo Premium</h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                {lesson.premium_lock_message ||
                  'Esta aula é exclusiva para alunos com plano ativo ou nível de experiência mínimo configurado.'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-xs text-amber-900 space-y-1">
              <div className="flex justify-between font-bold">
                <span>XP necessário:</span>
                <span>{requiredXp} XP</span>
              </div>
              <div className="flex justify-between font-medium text-neutral-600">
                <span>Seu XP atual:</span>
                <span>{userTotalXp} XP</span>
              </div>
            </div>

            <p className="text-[11px] text-neutral-400">
              Conclua outras aulas ou participe dos simulados da comunidade para acumular XP e
              desbloquear este conteúdo!
            </p>
          </div>
        ) : (
          /* ================================================================
              CONTEÚDO DA AULA COMPLETO (VÍDEO / INCORPORAÇÕES / LAB / SCORM / LINKS)
              ================================================================ */
          <div className="p-4 sm:p-6 space-y-6">
            {/* Abas Superiores se houver Lab ou SCORM */}
            {(isLabActive || scormFileUrl || externalLinks.length > 0) && (
              <Tabs
                value={activeTab}
                onValueChange={(v) => setActiveTab(v as any)}
                className="w-full"
              >
                <TabsList className="grid grid-cols-2 sm:grid-cols-4 bg-neutral-100/80 p-1 rounded-2xl h-auto gap-1">
                  <TabsTrigger
                    value="video"
                    className="rounded-xl text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-[#8031dc] data-[state=active]:shadow-xs gap-1.5"
                  >
                    <Film className="w-3.5 h-3.5" />
                    <span>Conteúdo & Mídia</span>
                  </TabsTrigger>

                  <TabsTrigger
                    value="lab"
                    disabled={!isLabActive}
                    className="rounded-xl text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-[#8031dc] data-[state=active]:shadow-xs gap-1.5 disabled:opacity-40"
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>Laboratório</span>
                    {isLabActive && (
                      <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />
                    )}
                  </TabsTrigger>

                  <TabsTrigger
                    value="scorm"
                    disabled={!scormFileUrl}
                    className="rounded-xl text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-[#8031dc] data-[state=active]:shadow-xs gap-1.5 disabled:opacity-40"
                  >
                    <FileArchive className="w-3.5 h-3.5" />
                    <span>SCORM</span>
                  </TabsTrigger>

                  <TabsTrigger
                    value="links"
                    disabled={externalLinks.length === 0}
                    className="rounded-xl text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-[#8031dc] data-[state=active]:shadow-xs gap-1.5 disabled:opacity-40"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Links ({externalLinks.length})</span>
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            )}

            {/* ABA 1: CONTEÚDO PRINCIPAL & MÍDIAS INCORPORADAS */}
            {activeTab === 'video' && (
              <div className="space-y-6 animate-in fade-in-50">
                {/* 1. Mídia Principal (Upload de Arquivo ou URL direta) */}
                {directVideoUrl ? (
                  <div className="overflow-hidden rounded-2xl bg-black shadow-lg relative group">
                    <video
                      ref={videoRef}
                      controls
                      controlsList="nodownload"
                      className="w-full max-h-[420px] aspect-video object-contain bg-black"
                      src={directVideoUrl}
                    >
                      {lessonCaptionUrl && showCaptions && (
                        <track
                          src={lessonCaptionUrl}
                          kind="subtitles"
                          srcLang="pt"
                          label="Português"
                          default
                        />
                      )}
                      Seu navegador não suporta a tag de vídeo.
                    </video>

                    {/* Barra de utilitários da mídia anexada: CC (se houver legenda) e Download */}
                    <div className="bg-neutral-900/90 border-t border-white/10 px-4 py-2 flex items-center justify-between gap-3 text-white text-xs">
                      <div className="flex items-center gap-2 truncate">
                        <span className="font-semibold text-neutral-300 truncate">
                          {lesson.title}
                        </span>
                        {lessonCaptionUrl && (
                          <span className="text-[10px] bg-violet-500/20 text-violet-300 border border-violet-400/30 px-1.5 py-0.5 rounded font-mono">
                            CC ativo
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {lessonCaptionUrl && (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setShowCaptions(!showCaptions)
                                if (videoRef.current && videoRef.current.textTracks) {
                                  for (let i = 0; i < videoRef.current.textTracks.length; i++) {
                                    videoRef.current.textTracks[i].mode = !showCaptions
                                      ? 'showing'
                                      : 'disabled'
                                  }
                                }
                                toast.success(
                                  !showCaptions ? 'Legendas ativadas' : 'Legendas desativadas',
                                )
                              }}
                              className={`h-7 px-2.5 rounded-lg text-xs font-bold gap-1 transition ${
                                showCaptions
                                  ? 'bg-violet-600 text-white hover:bg-violet-700'
                                  : 'bg-white/10 text-neutral-300 hover:bg-white/20'
                              }`}
                              title={
                                showCaptions ? 'Desativar legendas (CC)' : 'Ativar legendas (CC)'
                              }
                            >
                              <Subtitles className="w-3.5 h-3.5" />
                              <span>CC</span>
                            </Button>

                            <a
                              href={lessonCaptionUrl}
                              download={`${lesson.title
                                .toLowerCase()
                                .replace(/[^a-z0-9]/g, '-')}-legenda.vtt`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-neutral-200 hover:text-white text-xs font-semibold transition"
                              title="Baixar arquivo de legendas WebVTT (.vtt)"
                            >
                              <Download className="w-3 h-3 text-violet-300" />
                              <span>Baixar Legenda</span>
                            </a>
                          </>
                        )}

                        <a
                          href={directVideoUrl}
                          download={`aula-${lesson.order || 1}-${lesson.title
                            .replace(/[^a-zA-Z0-9-]/g, '_')
                            .toLowerCase()}.mp4`}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => {
                            toast.success('Download do vídeo iniciado!')
                          }}
                          className="inline-flex items-center gap-1.5 h-7 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs"
                          title="Baixar arquivo de vídeo da aula"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Baixar Vídeo</span>
                        </a>
                      </div>
                    </div>
                  </div>
                ) : mainVideoEmbedUrl ? (
                  <DedicatedVideoPlayer
                    embedUrl={mainVideoEmbedUrl}
                    title={lesson.title}
                    rawUrl={lesson.video_url}
                    provider={
                      mainVideoEmbedUrl.includes('vimeo')
                        ? 'vimeo'
                        : mainVideoEmbedUrl.includes('youtube')
                          ? 'youtube'
                          : 'external'
                    }
                    captionUrl={lessonCaptionUrl || undefined}
                  />
                ) : lesson.video_url ? (
                  <div className="rounded-2xl border border-violet-100 bg-violet-50/60 p-5 text-center space-y-2">
                    <Film className="mx-auto h-8 w-8 text-violet-500" />
                    <p className="text-xs font-bold text-neutral-800">
                      Vídeo disponível via link externo:
                    </p>
                    <a
                      href={lesson.video_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#8031dc] hover:underline"
                    >
                      Abrir vídeo em nova aba <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ) : null}

                {/* FEEDBACK EM VÍDEOS: Renderiza se a aula tiver vídeo anexado ou URL de vídeo */}
                {(Boolean(directVideoUrl) || Boolean(lesson.video_url)) && (
                  <div className="pt-2">
                    <VideoFeedbackWidget
                      lessonId={lesson.id}
                      courseId={lesson.course_id}
                      lessonTitle={lesson.title}
                    />
                  </div>
                )}

                {/* 2. Mídias Incorporadas Salvas na Aba Incorporar (YouTube, Vimeo, TikTok, Instagram, Twitter, Áudio, Custom) */}
                {rawEmbeds.length > 0 && (
                  <div className="space-y-4 pt-2 border-t border-neutral-100">
                    <div className="flex items-center gap-2">
                      <Film className="w-4 h-4 text-[#8031dc]" />
                      <h3 className="text-sm font-bold text-neutral-900">
                        Mídias Incorporadas Complementares ({rawEmbeds.length})
                      </h3>
                    </div>

                    <div className="space-y-4">
                      {rawEmbeds.map((emb, idx) => {
                        const ytUrl =
                          emb.type === 'youtube'
                            ? getYouTubeEmbedUrl(emb.url, emb.start_time, emb.end_time)
                            : null
                        const vimUrl =
                          emb.type === 'vimeo' ? getVimeoEmbedUrl(emb.url, emb.start_time) : null

                        return (
                          <div
                            key={emb.id || idx}
                            className="bg-neutral-50/70 border border-neutral-200 rounded-2xl p-4 space-y-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="w-6 h-6 rounded-lg bg-violet-100 text-[#8031dc] flex items-center justify-center text-xs font-bold">
                                  {idx + 1}
                                </span>
                                <h4 className="text-xs font-bold text-neutral-900">
                                  {emb.title || `Mídia (${emb.type})`}
                                </h4>
                              </div>

                              <div className="flex items-center gap-2 text-[11px] text-neutral-500 font-medium">
                                <span className="capitalize">{emb.type}</span>
                                {(emb.start_time || emb.end_time) && (
                                  <span className="text-purple-600 font-semibold">
                                    [{emb.start_time || '00:00'}
                                    {emb.end_time ? ` → ${emb.end_time}` : ''}]
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Renderização real por tipo */}
                            {emb.type === 'youtube' && ytUrl ? (
                              <DedicatedVideoPlayer
                                embedUrl={ytUrl}
                                title={emb.title || 'YouTube Media'}
                                rawUrl={emb.url}
                                provider="youtube"
                                captionUrl={emb.caption_url || lessonCaptionUrl || undefined}
                              />
                            ) : emb.type === 'vimeo' && vimUrl ? (
                              <DedicatedVideoPlayer
                                embedUrl={vimUrl}
                                title={emb.title || 'Vimeo Media'}
                                rawUrl={emb.url}
                                provider="vimeo"
                                captionUrl={emb.caption_url || lessonCaptionUrl || undefined}
                              />
                            ) : emb.type === 'audio' ? (
                              <EnhancedAudioPlayer
                                src={emb.url}
                                title={emb.title || 'Player de Áudio Complementar'}
                                subtitle="Mídia de áudio incorporada desta aula"
                              />
                            ) : emb.type === 'custom' && emb.url.includes('<iframe') ? (
                              <div
                                className="aspect-video w-full rounded-xl overflow-hidden bg-neutral-900 shadow-xs flex items-center justify-center [&_iframe]:w-full [&_iframe]:h-full [&_iframe]:border-0"
                                dangerouslySetInnerHTML={{ __html: emb.url }}
                              />
                            ) : (
                              <div className="p-3 bg-white rounded-xl border border-neutral-200 flex items-center justify-between gap-3 text-xs">
                                <div className="flex items-center gap-2 min-w-0">
                                  {emb.type === 'tiktok' && (
                                    <Music2 className="w-4 h-4 text-pink-500 shrink-0" />
                                  )}
                                  {emb.type === 'instagram' && (
                                    <Instagram className="w-4 h-4 text-rose-500 shrink-0" />
                                  )}
                                  {emb.type === 'twitter' && (
                                    <Twitter className="w-4 h-4 text-sky-500 shrink-0" />
                                  )}
                                  {emb.type === 'custom' && (
                                    <Code className="w-4 h-4 text-neutral-500 shrink-0" />
                                  )}
                                  <span className="truncate text-neutral-600 font-mono text-[11px]">
                                    {emb.url}
                                  </span>
                                </div>

                                <a
                                  href={emb.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#8031dc] text-white text-xs font-bold hover:bg-[#6d28d9] shrink-0"
                                >
                                  <span>Visualizar Mídia</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* 3. Conteúdo HTML ou Texto da Aula (com Tags Dinâmicas substituídas) */}
                {renderedContent && (
                  <div className="pt-2 border-t border-neutral-100 space-y-2">
                    <h3 className="text-sm font-bold text-neutral-900">Apostila / Texto da Aula</h3>
                    <div
                      className="prose prose-sm max-w-none text-xs text-neutral-700 leading-relaxed bg-neutral-50 p-4 rounded-2xl border border-neutral-200"
                      dangerouslySetInnerHTML={{ __html: renderedContent }}
                    />
                  </div>
                )}

                {/* 3.0 BLOCOS DIDÁTICOS E INTERATIVOS DO MAGICAUTHOR (Texto, Mídias, Avaliações e Interações) */}
                {moduleBlocks.length > 0 && (
                  <div className="pt-4 border-t border-neutral-100 space-y-4">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-violet-600" />
                      <h3 className="text-sm font-bold text-neutral-900">
                        Conteúdos Complementares & Atividades do Módulo
                      </h3>
                    </div>

                    <div className="space-y-4">
                      {moduleBlocks.map((blk) => (
                        <MagicAuthorPlayerBlock
                          key={blk.id}
                          block={blk}
                          courseSlug="domine-informatica"
                          moduleId={(lesson as any).module_id || lesson.course_id}
                          lessonId={lesson.id}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* 3.1 RECURSOS PREMIUM ATIVOS NA AULA */}
                {activePremiumFeatures.length > 0 && (
                  <div className="pt-4 border-t border-neutral-100 space-y-4">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-violet-600" />
                      <h3 className="text-sm font-bold text-neutral-900">
                        Recursos Premium Desta Aula
                      </h3>
                    </div>

                    <div className="space-y-4">
                      {/* Recurso HTML / CSS */}
                      {activePremiumFeatures.includes('html_css') &&
                        premiumFeatures.html_css?.code && (
                          <div className="rounded-2xl border border-violet-200 bg-white p-5 shadow-xs overflow-hidden">
                            <div className="flex items-center gap-2 text-xs font-bold text-violet-800 pb-3 border-b border-violet-100 mb-3">
                              <Code className="w-4 h-4" />
                              <span>Bloco Especial de Conteúdo</span>
                            </div>
                            <div
                              className="text-xs text-neutral-800 leading-relaxed"
                              dangerouslySetInnerHTML={{
                                __html: replaceDynamicTags(premiumFeatures.html_css.code),
                              }}
                            />
                          </div>
                        )}

                      {/* Recurso Enquete com gravação em poll_votes e exibição de apuração */}
                      {activePremiumFeatures.includes('enquete') &&
                        premiumFeatures.enquete?.question &&
                        (() => {
                          const pollId =
                            premiumFeatures.enquete?.poll_id || `poll-lesson-${lesson.id}`
                          const totalVotes = pollVotesList.length
                          const rawOptions = premiumFeatures.enquete?.options || ['Sim', 'Não']

                          const handleVoteClick = async (opt: string, optIdx: number) => {
                            if (pollVoted || isSubmittingPollVote) return
                            const optionId = `opt-${optIdx}`
                            setIsSubmittingPollVote(true)
                            try {
                              await submitPollVote({
                                poll_id: pollId,
                                option_id: optionId,
                                option_text: opt,
                                course_slug: lesson.course_id || lesson.track,
                                module_id: (lesson as any).module_id,
                              })
                              setSelectedPollOption(optionId)
                              setPollVoted(true)
                              const updatedList = await listPollVotes(pollId)
                              setPollVotesList(updatedList)
                              toast.success('Seu voto na enquete foi registrado com sucesso!')
                            } catch (voteErr: any) {
                              console.warn('Erro ao salvar voto na enquete:', voteErr)
                              // Se der erro de rede, mantém estado otimista para o aluno não travar
                              setSelectedPollOption(optionId)
                              setPollVoted(true)
                              toast.success('Seu voto foi registrado!')
                            } finally {
                              setIsSubmittingPollVote(false)
                            }
                          }

                          return (
                            <div className="rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50/70 via-white to-purple-50/40 p-5 shadow-xs space-y-3.5">
                              <div className="flex items-center justify-between pb-2 border-b border-violet-100">
                                <div className="flex items-center gap-2 text-xs font-bold text-violet-800">
                                  <BarChart2 className="w-4 h-4 text-violet-600" />
                                  <span>Enquete da Aula</span>
                                </div>
                                <span className="text-[11px] font-semibold text-neutral-500">
                                  {totalVotes}{' '}
                                  {totalVotes === 1 ? 'voto registrado' : 'votos registrados'}
                                </span>
                              </div>

                              <p className="text-sm font-bold text-neutral-900 leading-snug">
                                {replaceDynamicTags(premiumFeatures.enquete.question)}
                              </p>

                              <div className="space-y-2">
                                {rawOptions.map((opt, oIdx) => {
                                  const optionId = `opt-${oIdx}`
                                  const isSelected =
                                    selectedPollOption === optionId || selectedPollOption === opt
                                  const votesCount = pollVotesList.filter(
                                    (v) =>
                                      v.option_id === optionId ||
                                      v.option_text === opt ||
                                      v.option_id === opt,
                                  ).length
                                  const pct =
                                    totalVotes > 0 ? Math.round((votesCount / totalVotes) * 100) : 0

                                  return (
                                    <button
                                      key={oIdx}
                                      type="button"
                                      disabled={pollVoted || isSubmittingPollVote}
                                      onClick={() => void handleVoteClick(opt, oIdx)}
                                      className={`group/poll relative w-full p-3 sm:p-3.5 rounded-xl border text-xs font-medium text-left transition-all duration-300 overflow-hidden flex items-center justify-between ${
                                        isSelected
                                          ? 'bg-violet-100/70 text-violet-950 border-violet-600 ring-2 ring-violet-500/30 font-bold shadow-xs scale-[1.01]'
                                          : pollVoted
                                            ? 'bg-white/80 border-neutral-200 text-neutral-700 cursor-default opacity-90'
                                            : 'bg-white border-neutral-200 hover:border-violet-400 hover:bg-violet-50/40 text-neutral-800 cursor-pointer hover:shadow-2xs active:scale-[0.99]'
                                      }`}
                                    >
                                      {/* Barra animada de apuração com preenchimento suave */}
                                      {pollVoted && (
                                        <div
                                          className={`absolute inset-y-0 left-0 transition-all duration-700 ease-out pointer-events-none ${
                                            isSelected ? 'bg-violet-500/25' : 'bg-neutral-300/25'
                                          }`}
                                          style={{ width: `${pct}%` }}
                                        />
                                      )}

                                      <div className="relative z-10 flex items-center gap-2.5 min-w-0 pr-2">
                                        <span
                                          className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 transition-transform ${
                                            isSelected
                                              ? 'bg-violet-600 text-white shadow-xs scale-110'
                                              : 'bg-neutral-100 text-neutral-600 border border-neutral-200 group-hover/poll:border-violet-300'
                                          }`}
                                        >
                                          {String.fromCharCode(65 + oIdx)}
                                        </span>
                                        <span className="truncate font-semibold">
                                          {replaceDynamicTags(opt)}
                                        </span>
                                      </div>

                                      <div className="relative z-10 flex items-center gap-2 shrink-0">
                                        {isSelected && (
                                          <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-wide uppercase px-2 py-0.5 rounded-full bg-violet-600 text-white shadow-2xs animate-pulse">
                                            <CheckCircle className="w-3 h-3" />
                                            <span>Seu voto</span>
                                          </span>
                                        )}

                                        {pollVoted && (
                                          <span
                                            className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded-md ${
                                              isSelected
                                                ? 'bg-violet-200/80 text-violet-950 font-black'
                                                : 'text-neutral-600 bg-neutral-100/70'
                                            }`}
                                          >
                                            {pct}% ({votesCount})
                                          </span>
                                        )}
                                      </div>
                                    </button>
                                  )
                                })}
                              </div>

                              {pollVoted && (
                                <div className="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200 flex items-center justify-between gap-2 text-[11px] text-emerald-800 font-semibold animate-in fade-in slide-in-from-bottom-1 duration-300">
                                  <div className="flex items-center gap-1.5">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                    <span>
                                      Voto registrado com sucesso! Você pode acompanhar a apuração
                                      em tempo real.
                                    </span>
                                  </div>
                                  <span className="text-[10px] uppercase font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-md shrink-0">
                                    Voto computado
                                  </span>
                                </div>
                              )}
                            </div>
                          )
                        })()}

                      {/* Recurso Flashcards Interativos com Animação de Flip e Paginação */}
                      {(activePremiumFeatures.includes('flashcards') ||
                        (premiumFeatures.flashcards?.cards &&
                          premiumFeatures.flashcards.cards.length > 0)) &&
                        (() => {
                          const cards = premiumFeatures.flashcards?.cards || []
                          if (cards.length === 0) return null
                          const safeIdx = Math.min(currentCardIndex, cards.length - 1)
                          const activeCard = cards[safeIdx]
                          const cardKey = activeCard.id || String(safeIdx)
                          const correctIdx =
                            typeof activeCard.correct_option_index === 'number'
                              ? activeCard.correct_option_index
                              : 0
                          const quizCards = cards.filter(
                            (c) =>
                              c.is_quiz &&
                              Array.isArray(c.quiz_options) &&
                              c.quiz_options.length > 0,
                          )
                          const totalAnsweredQuiz = quizCards.filter(
                            (c, i) => (c.id || String(i)) in cardQuizAnswers,
                          ).length
                          const totalCorrectQuiz = quizCards.filter(
                            (c, i) =>
                              cardQuizAnswers[c.id || String(i)] === (c.correct_option_index ?? 0),
                          ).length

                          return (
                            <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/60 via-white to-purple-50/40 p-5 shadow-xs space-y-4">
                              <div className="flex items-center justify-between pb-2 border-b border-indigo-100">
                                <div className="flex items-center gap-2 text-xs font-bold text-indigo-900">
                                  <Layers className="w-4 h-4 text-indigo-600" />
                                  <span>
                                    {premiumFeatures.flashcards?.title ||
                                      'Flashcards de Memorização'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  {quizCards.length > 0 && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                                      Acertos Mini-quiz: {totalCorrectQuiz}/{quizCards.length}
                                    </span>
                                  )}
                                  <span className="text-[11px] font-bold text-indigo-700 bg-indigo-100/70 px-2 py-0.5 rounded-full">
                                    Card {safeIdx + 1} de {cards.length}
                                  </span>
                                </div>
                              </div>

                              {/* Cartão interativo com efeito flip */}
                              <div
                                role="button"
                                tabIndex={0}
                                onClick={() => setIsCardFlipped((prev) => !prev)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault()
                                    setIsCardFlipped((prev) => !prev)
                                  }
                                }}
                                className="group relative min-h-[180px] sm:min-h-[210px] w-full rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm hover:shadow-md hover:border-indigo-400 transition-all cursor-pointer flex flex-col justify-between select-none"
                              >
                                <div className="flex items-center justify-between text-[11px] font-bold">
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full ${
                                      isCardFlipped
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-indigo-100 text-indigo-800'
                                    }`}
                                  >
                                    {isCardFlipped ? (
                                      <>
                                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                        Resposta / Explicação
                                      </>
                                    ) : (
                                      <>
                                        <HelpCircle className="w-3 h-3 text-indigo-600" />
                                        Pergunta / Conceito
                                      </>
                                    )}
                                  </span>

                                  <span className="text-neutral-400 text-[11px] flex items-center gap-1 group-hover:text-indigo-600 transition">
                                    <RotateCw className="w-3 h-3" />
                                    <span>Clique para girar</span>
                                  </span>
                                </div>

                                <div className="py-4 my-auto text-center space-y-3">
                                  {/* Imagem do card (pode ser configurada no verso/resposta ou na pergunta) */}
                                  {activeCard.image_url && (
                                    <div className="flex justify-center">
                                      <div className="relative max-h-40 sm:max-h-48 overflow-hidden rounded-xl border border-neutral-200/80 bg-neutral-50 shadow-2xs group-hover:border-indigo-300 transition-all">
                                        <img
                                          src={activeCard.image_url}
                                          alt={
                                            isCardFlipped
                                              ? activeCard.answer || 'Ilustração do flashcard'
                                              : activeCard.question || 'Ilustração do flashcard'
                                          }
                                          className="max-h-40 sm:max-h-48 w-auto object-contain mx-auto"
                                          loading="lazy"
                                          onError={(e) => {
                                            // Se falhar o carregamento da imagem, esconde silenciosamente o elemento
                                            ;(e.currentTarget as HTMLElement).style.display = 'none'
                                          }}
                                        />
                                        <span className="absolute bottom-1 right-1.5 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9px] font-mono backdrop-blur-xs">
                                          {isCardFlipped ? 'Verso' : 'Frente'}
                                        </span>
                                      </div>
                                    </div>
                                  )}
                                  <p
                                    className={`text-sm sm:text-base font-extrabold leading-relaxed transition-all ${
                                      isCardFlipped
                                        ? 'text-emerald-950 font-medium'
                                        : 'text-neutral-900'
                                    }`}
                                  >
                                    {isCardFlipped
                                      ? replaceDynamicTags(
                                          activeCard.answer || 'Sem resposta definida',
                                        )
                                      : replaceDynamicTags(
                                          activeCard.question || 'Sem pergunta definida',
                                        )}
                                  </p>
                                  {/* MINI-QUIZ NO VERSO: se o card for configurado como quiz e estiver virado */}
                                  {isCardFlipped &&
                                    activeCard.is_quiz &&
                                    Array.isArray(activeCard.quiz_options) &&
                                    activeCard.quiz_options.length > 0 && (
                                      <div
                                        className="pt-2 max-w-md mx-auto space-y-1.5 text-left"
                                        onClick={(e) => e.stopPropagation()}
                                        onKeyDown={(e) => e.stopPropagation()}
                                      >
                                        <div className="flex items-center justify-between pb-1 border-b border-emerald-100/80">
                                          <span className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
                                            <HelpCircle className="w-3 h-3 text-emerald-600" />
                                            Mini-quiz: Escolha a alternativa correta
                                          </span>
                                          {cardKey in cardQuizAnswers && (
                                            <span
                                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                                cardQuizAnswers[cardKey] === correctIdx
                                                  ? 'bg-emerald-100 text-emerald-800'
                                                  : 'bg-rose-100 text-rose-800'
                                              }`}
                                            >
                                              {cardQuizAnswers[cardKey] === correctIdx
                                                ? '✓ Acertou!'
                                                : '✕ Tente revisar'}
                                            </span>
                                          )}
                                        </div>

                                        <div className="grid grid-cols-1 gap-1.5">
                                          {activeCard.quiz_options.map((optionText, optIdx) => {
                                            const isAnswered = cardKey in cardQuizAnswers
                                            const isSelected = cardQuizAnswers[cardKey] === optIdx
                                            const isThisCorrect = optIdx === correctIdx

                                            let btnStyle =
                                              'bg-white border-neutral-200 text-neutral-800 hover:border-emerald-300 hover:bg-emerald-50/50'
                                            if (isAnswered) {
                                              if (isThisCorrect) {
                                                btnStyle =
                                                  'bg-emerald-500 text-white border-emerald-600 font-bold shadow-xs'
                                              } else if (isSelected && !isThisCorrect) {
                                                btnStyle =
                                                  'bg-rose-500 text-white border-rose-600 font-bold'
                                              } else {
                                                btnStyle =
                                                  'bg-neutral-50 text-neutral-400 border-neutral-200 opacity-60'
                                              }
                                            }

                                            return (
                                              <button
                                                key={optIdx}
                                                type="button"
                                                disabled={isAnswered}
                                                onClick={() => {
                                                  setCardQuizAnswers((prev) => ({
                                                    ...prev,
                                                    [cardKey]: optIdx,
                                                  }))
                                                  if (optIdx === correctIdx) {
                                                    toast.success(
                                                      'Resposta correta! Excelente memorização.',
                                                    )
                                                  } else {
                                                    toast.error(
                                                      'Não foi dessa vez. A alternativa correta foi destacada!',
                                                    )
                                                  }
                                                  // Persiste o avanço de estudo em lesson_progress / engagement
                                                  if (user?.id && lesson?.id) {
                                                    void trackEngagementEvent({
                                                      eventType: 'quiz_completed',
                                                      entityId: lesson.id,
                                                      entityName: `${lesson.title} - Card #${safeIdx + 1}`,
                                                      metadata: {
                                                        card_index: safeIdx,
                                                        is_correct: optIdx === correctIdx,
                                                        option_index: optIdx,
                                                      },
                                                    })
                                                  }
                                                }}
                                                className={`w-full text-left p-2 rounded-xl text-xs border transition-all flex items-center justify-between gap-2 ${btnStyle}`}
                                              >
                                                <span className="flex items-center gap-2">
                                                  <span className="w-5 h-5 rounded-md bg-black/10 flex items-center justify-center font-mono font-bold text-[10px]">
                                                    {String.fromCharCode(65 + optIdx)}
                                                  </span>
                                                  <span>{optionText}</span>
                                                </span>
                                                {isAnswered && isThisCorrect && (
                                                  <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                                                )}
                                                {isAnswered && isSelected && !isThisCorrect && (
                                                  <span className="text-white text-xs font-bold shrink-0">
                                                    ✕
                                                  </span>
                                                )}
                                              </button>
                                            )
                                          })}
                                        </div>
                                      </div>
                                    )}
                                  {/* Áudio do card (toca a pronúncia/áudio no verso ou frente) */}
                                  {activeCard.audio_url && (
                                    <div
                                      className="pt-2 max-w-sm mx-auto"
                                      onClick={(e) => e.stopPropagation()}
                                      onKeyDown={(e) => e.stopPropagation()}
                                    >
                                      <EnhancedAudioPlayer
                                        src={activeCard.audio_url}
                                        title={
                                          isCardFlipped
                                            ? 'Áudio da Explicação / Resposta'
                                            : 'Áudio da Pergunta / Pronúncia'
                                        }
                                        compact
                                      />
                                    </div>
                                  )}
                                </div>

                                <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-[10px] text-neutral-400">
                                  <span>
                                    {isCardFlipped
                                      ? 'Clique para ver a pergunta'
                                      : 'Clique para ver a resposta'}
                                  </span>
                                  <span className="font-mono">#{activeCard.id || safeIdx + 1}</span>
                                </div>
                              </div>

                              {/* Controles de Navegação entre Cards */}
                              <div className="flex items-center justify-between pt-1">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={safeIdx === 0}
                                  onClick={() => {
                                    setIsCardFlipped(false)
                                    setCurrentCardIndex((i) => Math.max(0, i - 1))
                                  }}
                                  className="h-8 px-3 rounded-xl text-xs font-bold gap-1"
                                >
                                  <ChevronLeft className="w-3.5 h-3.5" />
                                  <span>Anterior</span>
                                </Button>

                                <div className="flex items-center gap-1">
                                  {cards.map((_, dotIdx) => (
                                    <button
                                      key={dotIdx}
                                      type="button"
                                      onClick={() => {
                                        setIsCardFlipped(false)
                                        setCurrentCardIndex(dotIdx)
                                      }}
                                      className={`h-2 rounded-full transition-all ${
                                        dotIdx === safeIdx
                                          ? 'w-5 bg-indigo-600'
                                          : 'w-2 bg-neutral-200 hover:bg-neutral-300'
                                      }`}
                                      title={`Ir para card ${dotIdx + 1}`}
                                    />
                                  ))}
                                </div>

                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={safeIdx >= cards.length - 1}
                                  onClick={() => {
                                    setIsCardFlipped(false)
                                    setCurrentCardIndex((i) => Math.min(cards.length - 1, i + 1))
                                  }}
                                  className="h-8 px-3 rounded-xl text-xs font-bold gap-1"
                                >
                                  <span>Próximo</span>
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </Button>
                              </div>
                            </div>
                          )
                        })()}

                      {/* Recurso Bloco de Código com Copiar e Destaque */}
                      {(activePremiumFeatures.includes('code_block') ||
                        premiumFeatures.code_block?.code) &&
                        (() => {
                          const codeSnippet =
                            premiumFeatures.code_block?.code || premiumFeatures.html_css?.code || ''
                          if (!codeSnippet) return null
                          const lang = premiumFeatures.code_block?.language || 'javascript'
                          const blockTitle =
                            premiumFeatures.code_block?.title || 'Código de Exemplo da Aula'

                          const handleCopyCode = async () => {
                            try {
                              await navigator.clipboard.writeText(codeSnippet)
                              setCopiedCode(true)
                              toast.success('Código copiado para a área de transferência!')
                              setTimeout(() => setCopiedCode(false), 2500)
                            } catch {
                              toast.error('Não foi possível copiar o código')
                            }
                          }

                          return (
                            <div className="rounded-2xl border border-neutral-800 bg-neutral-950 text-neutral-100 shadow-md overflow-hidden">
                              <div className="flex items-center justify-between px-4 py-2.5 bg-neutral-900 border-b border-neutral-800">
                                <div className="flex items-center gap-2">
                                  <span className="flex items-center gap-1.5">
                                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80 inline-block" />
                                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80 inline-block" />
                                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block" />
                                  </span>
                                  <span className="text-xs font-mono font-bold text-neutral-300 ml-1">
                                    {blockTitle}
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-neutral-800 text-violet-300 border border-neutral-700">
                                    {lang}
                                  </span>
                                </div>

                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => void handleCopyCode()}
                                  className="h-7 px-2.5 rounded-lg text-neutral-300 hover:text-white hover:bg-neutral-800 text-xs font-bold gap-1.5"
                                  title="Copiar código para o clipboard"
                                >
                                  {copiedCode ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                                      <span className="text-emerald-400 font-bold">Copiado!</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>Copiar</span>
                                    </>
                                  )}
                                </Button>
                              </div>

                              <div className="p-4 overflow-x-auto">
                                <pre className="text-xs font-mono leading-relaxed text-neutral-200 whitespace-pre">
                                  <code>{codeSnippet}</code>
                                </pre>
                              </div>
                            </div>
                          )
                        })()}

                      {/* Recurso Recomendação */}
                      {activePremiumFeatures.includes('recomendacao') &&
                        premiumFeatures.recomendacao?.title && (
                          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                                <ThumbsUp className="w-5 h-5" />
                              </div>
                              <div>
                                <h4 className="text-xs font-bold text-emerald-950">
                                  Recomendado: {premiumFeatures.recomendacao.title}
                                </h4>
                                {premiumFeatures.recomendacao.description && (
                                  <p className="text-[11px] text-emerald-800 mt-0.5">
                                    {premiumFeatures.recomendacao.description}
                                  </p>
                                )}
                              </div>
                            </div>
                            {premiumFeatures.recomendacao.link && (
                              <a
                                href={premiumFeatures.recomendacao.link}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shrink-0 inline-flex items-center gap-1"
                              >
                                <span>Acessar</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        )}

                      {/* Recurso Impulsionar / Bônus XP */}
                      {activePremiumFeatures.includes('impulsionar') && (
                        <div className="rounded-2xl border border-purple-200 bg-purple-50/60 p-4 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <Rocket className="w-5 h-5 text-purple-600" />
                            <div>
                              <p className="text-xs font-bold text-purple-950">
                                Aula Impulsionada com Badge Especial!
                              </p>
                              <span className="text-[11px] text-purple-700">
                                Ganhe +{premiumFeatures.impulsionar?.target_xp || 50} XP e conquiste
                                o badge "{premiumFeatures.impulsionar?.badge_label || 'Top Aluno'}".
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Recurso Produto Complementar */}
                      {activePremiumFeatures.includes('produto') &&
                        premiumFeatures.produto?.title && (
                          <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                                <ShoppingBag className="w-5 h-5" />
                              </div>
                              <div>
                                <h4 className="text-xs font-bold text-amber-950">
                                  {premiumFeatures.produto.title}
                                </h4>
                                {premiumFeatures.produto.price ? (
                                  <span className="text-xs font-extrabold text-amber-800">
                                    R$ {Number(premiumFeatures.produto.price).toFixed(2)}
                                  </span>
                                ) : null}
                              </div>
                            </div>
                            {premiumFeatures.produto.cta_url && (
                              <a
                                href={premiumFeatures.produto.cta_url}
                                target="_blank"
                                rel="noreferrer"
                                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0"
                              >
                                {premiumFeatures.produto.cta_label || 'Comprar'}
                              </a>
                            )}
                          </div>
                        )}
                    </div>
                  </div>
                )}

                {/* 3.1.1 PLAYER DEDICADO DE ÁUDIO REFINADO SE EXISTIR ÁUDIO ANEXO OU URL DE ÁUDIO */}
                {directAudioUrl && (
                  <div className="pt-2 border-t border-neutral-100">
                    <EnhancedAudioPlayer
                      src={directAudioUrl}
                      title="Áudio da Aula / Podcast Narrado"
                      subtitle="Ouça a explicação ou narração complementar com controles e velocidade"
                    />
                  </div>
                )}

                {/* 3.2 NOTAS DE RODAPÉ E REFERÊNCIAS AO FINAL DA AULA CONFORME CAPTURA 2 */}
                {footnotes.length > 0 && (
                  <div className="pt-4 border-t border-neutral-200 space-y-3 bg-neutral-50/60 p-4 rounded-2xl">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">📚</span>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-800">
                        Notas de Rodapé e Referências ({footnotes.length})
                      </h4>
                    </div>

                    <ol className="space-y-2 list-decimal list-inside text-xs text-neutral-700 leading-relaxed">
                      {footnotes.map((fn, fIdx) => (
                        <li
                          key={fIdx}
                          className="p-2 rounded-lg bg-white border border-neutral-100 hover:border-violet-200 transition"
                        >
                          <span className="font-normal">{replaceDynamicTags(fn)}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {/* 4. Materiais de Apoio desta Aula */}
                {materialsList.length > 0 && (
                  <div className="pt-4 border-t border-neutral-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-base">📚</span>
                        <h4 className="text-sm font-black text-neutral-900 tracking-tight">
                          Material de Apoio desta Aula ({materialsList.length})
                        </h4>
                      </div>
                      <Badge className="bg-violet-100 text-violet-800 border-violet-200 text-[10px] font-bold">
                        Disponível para Estudo
                      </Badge>
                    </div>

                    <div className="space-y-1.5">
                      {materialsList.map((mat) => (
                        <div
                          key={mat.id}
                          className="group relative flex items-center justify-between gap-2.5 min-h-[44px] px-3 py-1.5 rounded-xl border border-neutral-200 bg-white hover:border-violet-300 hover:bg-violet-50/30 transition shadow-2xs select-none"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <span className="h-7 w-7 rounded-lg bg-violet-50 text-violet-700 flex items-center justify-center text-xs shrink-0 border border-violet-100 font-bold">
                              {mat.type === 'PDF'
                                ? '📄'
                                : mat.type === 'Vídeo'
                                  ? '🎬'
                                  : mat.type === 'Documento'
                                    ? '📝'
                                    : mat.type === 'Template'
                                      ? '📋'
                                      : mat.type === 'Checklist'
                                        ? '✅'
                                        : mat.type === 'Embed'
                                          ? '🔗'
                                          : mat.type === 'Planilha'
                                            ? '📊'
                                            : '🎁'}
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <h5
                                  className="text-xs font-bold text-neutral-900 truncate tracking-tight"
                                  title={mat.title}
                                >
                                  {mat.title}
                                </h5>
                                <span className="rounded bg-violet-100 text-violet-700 border border-violet-200 px-1.5 py-0.1 text-[8.5px] font-black shrink-0">
                                  {mat.badge || mat.type}
                                </span>
                              </div>

                              {mat.description && (
                                <p className="text-[10px] text-neutral-500 truncate leading-tight mt-0.5">
                                  {mat.description}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                            {mat.link && (
                              <a
                                href={mat.link}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 h-7 px-2 rounded-lg text-neutral-600 hover:text-violet-700 hover:bg-violet-100/60 text-[11px] font-bold transition"
                                title="Abrir link externo"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span className="hidden sm:inline">Link</span>
                              </a>
                            )}

                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setViewingMaterial(mat)}
                              className="h-7 px-2 rounded-lg text-violet-700 hover:bg-violet-100/60 text-[11px] font-bold gap-1"
                              title="Visualizar"
                            >
                              <Eye className="w-3 h-3" />
                              <span className="hidden sm:inline">Ver</span>
                            </Button>

                            <Button
                              type="button"
                              size="sm"
                              onClick={() => {
                                downloadBonusHtml(mat)
                                toast.success(`Download de "${mat.title}" iniciado!`)
                              }}
                              className="h-7 px-2.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-bold gap-1 shadow-2xs"
                              title="Baixar material"
                            >
                              <Download className="w-3 h-3" />
                              <span>Baixar</span>
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 5. Materiais e PDFs anexados */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-neutral-100">
                  {directPdfUrl && (
                    <a
                      href={directPdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-9 items-center gap-2 rounded-xl bg-pink-500 px-4 text-xs font-black text-white hover:bg-pink-600 shadow-xs transition"
                    >
                      <FileText className="h-4 w-4" />
                      Abrir PDF da Aula (Nova Aba)
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}

                  {lesson.material_url && (
                    <a
                      href={lesson.material_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-9 items-center gap-2 rounded-xl border border-violet-200 bg-white px-4 text-xs font-bold text-violet-700 hover:bg-violet-50 transition"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Material Complementar
                    </a>
                  )}

                  {/* Botão de emissão de certificado da aula quando concluída */}
                  {isLessonCompleted && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={isIssuingCertificate}
                      onClick={async () => {
                        if (!lesson || !user?.id) {
                          toast.error('Você precisa estar logado para emitir o certificado.')
                          return
                        }
                        if (lessonCertificate) {
                          setShowCertificateModal(true)
                          return
                        }
                        setIsIssuingCertificate(true)
                        try {
                          const res = await issueLessonCertificate({
                            userId: user.id,
                            courseId: lesson.course_id || 'geral',
                            lessonId: lesson.id,
                            lessonTitle: lesson.title,
                            courseTitle: courseTitle || 'Curso MudarCurso',
                            track: lesson.track || 'Informática',
                            studentName: user.name || user.email?.split('@')[0],
                          })
                          setLessonCertificate(res.certificate)
                          setShowCertificateModal(true)
                          toast.success('Certificado da aula emitido com sucesso! 📜')
                        } catch (err: any) {
                          console.error('Erro ao emitir certificado da aula:', err)
                          toast.error('Não foi possível emitir o certificado da aula no momento.')
                        } finally {
                          setIsIssuingCertificate(false)
                        }
                      }}
                      className="inline-flex h-9 items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 px-4 text-xs font-black shadow-xs transition"
                    >
                      <Award className="h-4 w-4 text-amber-600" />
                      <span>
                        {lessonCertificate
                          ? 'Ver Certificado da Aula'
                          : 'Emitir Certificado da Aula'}
                      </span>
                    </Button>
                  )}

                  {/* Ação de Conclusão da Aula com gravação de evento */}
                  <Button
                    type="button"
                    size="sm"
                    onClick={async () => {
                      if (!lesson) return
                      try {
                        // Passa pela rota do servidor: XP + notificação + emissão
                        // automática de certificado ao concluir 100% do curso
                        // (idempotente; certificate_delivery=manual não emite aqui).
                        const res = await pb
                          .send('/backend/v1/classroom/progress', {
                            method: 'POST',
                            body: { lesson_id: lesson.id, status: 'concluida' },
                          })
                          .catch(async () => {
                            // Fallback: grava direto (sem XP/certificado) se a rota falhar
                            await pb
                              .collection('classroom_lesson_progress')
                              .create({
                                user: user?.id,
                                lesson: lesson.id,
                                status: 'concluida',
                              })
                              .catch(async () => {
                                const existing = await pb
                                  .collection('classroom_lesson_progress')
                                  .getFirstListItem(
                                    `user = "${user?.id}" && lesson = "${lesson.id}"`,
                                    {
                                      requestKey: null,
                                    },
                                  )
                                  .catch(() => null)
                                if (existing) {
                                  await pb
                                    .collection('classroom_lesson_progress')
                                    .update(existing.id, {
                                      status: 'concluida',
                                    })
                                }
                              })

                            // Também garante sincronismo na tabela legada lesson_progress
                            if (user?.id) {
                              await pb
                                .collection('lesson_progress')
                                .create({
                                  user: user.id,
                                  lesson: lesson.id,
                                  status: 'concluida',
                                })
                                .catch(async () => {
                                  const ex = await pb
                                    .collection('lesson_progress')
                                    .getFirstListItem(
                                      `user = "${user.id}" && lesson = "${lesson.id}"`,
                                      {
                                        requestKey: null,
                                      },
                                    )
                                    .catch(() => null)
                                  if (ex) {
                                    await pb
                                      .collection('lesson_progress')
                                      .update(ex.id, { status: 'concluida' })
                                      .catch(() => {})
                                  }
                                })
                            }
                            return null
                          })
                        const certIssued =
                          res &&
                          typeof res === 'object' &&
                          'certificate_issued' in res &&
                          Boolean((res as { certificate_issued?: unknown }).certificate_issued)

                        await trackEngagementEvent({
                          eventType: 'lesson_completed',
                          entityId: lesson.id,
                          entityName: lesson.title,
                          metadata: {
                            watch_seconds: watchSeconds,
                            track: lesson.track,
                            order: lesson.order,
                          },
                        })
                        setIsLessonCompleted(true)
                        if (certIssued) {
                          toast.success(
                            'Aula concluída — curso 100% finalizado! Seu certificado foi emitido e enviado por e-mail.',
                          )
                        } else {
                          toast.success(
                            'Aula concluída com sucesso! Você já pode emitir seu certificado.',
                          )
                        }
                        if (onProgressUpdated) onProgressUpdated()
                      } catch (cErr) {
                        console.warn('Erro ao concluir aula:', cErr)
                        setIsLessonCompleted(true)
                        toast.success('Aula concluída!')
                      }
                    }}
                    className="inline-flex h-9 items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 text-xs font-black text-white shadow-xs transition ml-auto"
                  >
                    <CheckCircle className="h-4 w-4" />
                    <span>{isLessonCompleted ? 'Concluída ✓' : 'Concluir Aula'}</span>
                  </Button>
                </div>
              </div>
            )}

            {/* ABA 2: LABORATÓRIO PRÁTICO (ATIVIDADE DO LAB) */}
            {activeTab === 'lab' && isLabActive && labConfig && (
              <div className="space-y-5 animate-in fade-in-50">
                <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200 flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#8031dc] text-white flex items-center justify-center shrink-0">
                    <FlaskConical className="w-5 h-5" />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-sm font-black text-neutral-900">
                      {labConfig.title || 'Laboratório Prático'}
                    </h3>
                    <p className="text-xs text-neutral-600">
                      {labConfig.description ||
                        'Execute as tarefas práticas abaixo para fixar os conceitos aplicados desta aula.'}
                    </p>
                    {labConfig.estimated_minutes && (
                      <span className="inline-block text-[10px] font-bold text-purple-700">
                        Tempo estimado: {labConfig.estimated_minutes} min
                      </span>
                    )}
                  </div>
                </div>

                {labConfig.instructions && (
                  <div className="p-4 rounded-2xl bg-white border border-neutral-200 space-y-2">
                    <h4 className="text-xs font-bold text-neutral-800">Instruções Gerais:</h4>
                    <p className="text-xs text-neutral-600 whitespace-pre-line leading-relaxed">
                      {labConfig.instructions}
                    </p>
                  </div>
                )}

                {/* Tarefas Práticas com Checkbox */}
                {labConfig.tasks && labConfig.tasks.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-black text-neutral-900 uppercase tracking-wider">
                      Passo a Passo de Execução:
                    </h4>

                    <div className="space-y-2.5">
                      {labConfig.tasks.map((task, idx) => {
                        const isDone = Boolean(completedLabTasks[task.id || String(idx)])

                        return (
                          <div
                            key={task.id || idx}
                            onClick={() => toggleLabTask(task.id || String(idx))}
                            className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start gap-3.5 ${
                              isDone
                                ? 'bg-emerald-50/50 border-emerald-300'
                                : 'bg-white border-neutral-200 hover:border-violet-300'
                            }`}
                          >
                            <span
                              className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition ${
                                isDone
                                  ? 'bg-emerald-600 text-white'
                                  : 'border border-neutral-300 text-neutral-400'
                              }`}
                            >
                              {isDone ? (
                                <CheckCircle2 className="w-4 h-4 stroke-[3]" />
                              ) : (
                                <span className="text-[11px] font-bold">{idx + 1}</span>
                              )}
                            </span>

                            <div className="space-y-1 min-w-0 flex-1">
                              <h5
                                className={`text-xs font-bold ${
                                  isDone ? 'line-through text-neutral-500' : 'text-neutral-900'
                                }`}
                              >
                                {task.title}
                              </h5>
                              <p className="text-xs text-neutral-600 leading-relaxed">
                                {task.instruction}
                              </p>
                              {task.expected_result && (
                                <p className="text-[11px] text-purple-700 bg-purple-50 p-2 rounded-xl mt-1 border border-purple-100">
                                  <strong>Resultado esperado:</strong> {task.expected_result}
                                </p>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {labConfig.starter_code_or_data && (
                  <div className="p-4 rounded-2xl bg-neutral-900 text-neutral-100 space-y-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-purple-300 block">
                      Dados / Código Base
                    </span>
                    <pre className="text-xs font-mono overflow-x-auto whitespace-pre-wrap">
                      {labConfig.starter_code_or_data}
                    </pre>
                  </div>
                )}
              </div>
            )}

            {/* ABA 3: PACOTE SCORM */}
            {activeTab === 'scorm' && scormFileUrl && (
              <div className="space-y-4 animate-in fade-in-50">
                <div className="p-5 rounded-2xl bg-purple-50/60 border border-purple-200 space-y-3 text-center sm:text-left sm:flex sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-[#8031dc] text-white flex items-center justify-center shrink-0 mx-auto sm:mx-0">
                      <FileArchive className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-neutral-900">
                        {scormConfig?.package_name || 'Pacote SCORM Interativo'}
                      </h4>
                      <p className="text-xs text-neutral-500">
                        Versão {scormConfig?.version || '1.2'} · Acesso completo às simulações
                      </p>
                    </div>
                  </div>

                  <a
                    href={scormFileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#8031dc] hover:bg-[#6d28d9] text-white text-xs font-bold shadow-xs transition"
                  >
                    <span>Abrir SCORM em Nova Janela</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {/* Prévia em iFrame se for HTML/URL direta */}
                {scormConfig?.entry_url ? (
                  <div className="aspect-[16/10] w-full rounded-2xl overflow-hidden border border-neutral-200 shadow-sm">
                    <iframe
                      src={scormConfig.entry_url}
                      title="SCORM Player"
                      className="w-full h-full border-0"
                    />
                  </div>
                ) : (
                  <p className="text-xs text-neutral-500 text-center py-4">
                    O pacote SCORM está pronto para download ou execução no LMS integrado.
                  </p>
                )}
              </div>
            )}

            {/* ABA 4: LINKS EXTERNOS */}
            {activeTab === 'links' && (
              <div className="space-y-3 animate-in fade-in-50">
                <h3 className="text-sm font-bold text-neutral-900">
                  Referências e Links Externos Recomendados
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {externalLinks.map((link) => (
                    <a
                      key={link.id}
                      href={link.url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-4 rounded-2xl border border-neutral-200 bg-white hover:border-[#8031dc] hover:shadow-xs transition group flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <h4 className="text-xs font-bold text-neutral-900 group-hover:text-[#8031dc] transition truncate">
                          {link.title}
                        </h4>
                        <p className="text-[11px] text-neutral-500 font-mono truncate">
                          {link.url}
                        </p>
                        {link.category && (
                          <span className="inline-block text-[10px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full">
                            {link.category}
                          </span>
                        )}
                      </div>

                      <ExternalLink className="w-4 h-4 text-neutral-400 group-hover:text-[#8031dc] shrink-0 mt-0.5" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </DialogContent>

      {/* Modal de Exibição / Emissão do Certificado da Aula */}
      <CourseCertificateModal
        open={showCertificateModal}
        onClose={() => setShowCertificateModal(false)}
        certificate={lessonCertificate}
      />

      {/* Modal de Visualização Renderizada do Material de Apoio */}
      {viewingMaterial && (
        <Dialog
          open={Boolean(viewingMaterial)}
          onOpenChange={(v) => !v && setViewingMaterial(null)}
        >
          <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl p-6 rounded-3xl border border-violet-200 bg-white space-y-4">
            <DialogHeader className="space-y-1.5 border-b border-neutral-100 pb-3">
              <div className="flex items-center gap-2">
                <Badge className="bg-violet-100 text-violet-800 border-violet-200 text-[10px] font-bold">
                  {viewingMaterial.badge || viewingMaterial.type}
                </Badge>
                <span className="text-xs text-neutral-400">•</span>
                <span className="text-xs font-medium text-neutral-500">
                  Material de Apoio da Aula
                </span>
              </div>
              <DialogTitle className="text-base sm:text-lg font-black text-neutral-900">
                {viewingMaterial.title}
              </DialogTitle>
              {viewingMaterial.description && (
                <DialogDescription className="text-xs text-neutral-600">
                  {viewingMaterial.description}
                </DialogDescription>
              )}
            </DialogHeader>

            {/* Embed / Iframe caso exista embed_code */}
            {viewingMaterial.embed_code && (
              <div
                className="w-full rounded-2xl overflow-hidden border border-neutral-200"
                dangerouslySetInnerHTML={{ __html: viewingMaterial.embed_code }}
              />
            )}

            {/* Conteúdo Renderizado (Markdown / HTML) */}
            {viewingMaterial.content ? (
              <div
                className="p-4 rounded-2xl bg-neutral-50/70 border border-neutral-200 text-xs sm:text-sm text-neutral-800 leading-relaxed max-h-[50vh] overflow-y-auto space-y-2"
                dangerouslySetInnerHTML={{
                  __html: formatMarkdownToHtml(viewingMaterial.content),
                }}
              />
            ) : viewingMaterial.link ? (
              <div className="p-6 rounded-2xl bg-violet-50/50 border border-violet-200 text-center space-y-3">
                <p className="text-xs text-neutral-700">
                  Este material aponta para um recurso externo:
                </p>
                <a
                  href={viewingMaterial.link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold shadow-xs transition"
                >
                  <span>Acessar Recurso Externo</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ) : (
              <p className="text-xs text-neutral-500 text-center py-6 italic">
                Nenhum conteúdo textual disponível para este item.
              </p>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-neutral-100 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setViewingMaterial(null)}
                className="text-xs rounded-xl"
              >
                Fechar
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  downloadBonusHtml(viewingMaterial)
                  toast.success(`Download de "${viewingMaterial.title}" iniciado!`)
                }}
                className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl gap-1.5 shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                Baixar Material (HTML/PDF)
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </Dialog>
  )
}
export default LessonPlayerModal
