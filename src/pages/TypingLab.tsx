import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Keyboard,
  Timer,
  Trophy,
  Award,
  Zap,
  Flame,
  RotateCcw,
  Volume2,
  VolumeX,
  Sliders,
  ChevronDown,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Clock,
  Layers,
  ArrowRight,
  LogIn,
  BookOpen,
  Gauge,
  Lock,
  Target,
  FolderOpen,
  Activity,
  Maximize2,
  Minimize2,
  ExternalLink,
  GraduationCap,
  SlidersHorizontal,
  PenTool,
  Save,
  Eye,
  FileDown,
  Play,
  Pause,
  Users,
  Copy,
  Download,
  Palette,
  X,
  Columns2,
  Focus,
  FileUp,
  PenLine,
  Square,
  ChevronUp,
  Share2,
  ArrowLeft,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import {
  getLabConfig,
  listLabPracticeMaterials,
  listLabPrograms,
  LabConfigRecord,
  LabPracticeMaterialRecord,
  LabProgramRecord,
} from '@/services/labConfig'
import { LabSkeleton } from '@/components/classroom/LabSkeleton'
import {
  saveTypingSession,
  calculateDailyGoals,
  getClassRanking,
  listUserTypingSessions,
  TypingSessionRecord,
  DailyGoalProgress,
  ClassRankingItem,
  SpeedDataPoint,
} from '@/services/labTypingSessions'
import { consumeTypingPracticePayload } from '@/services/typingLabBridge'
import { ImportContentModal } from '@/components/typing/ImportContentModal'
import { CustomTextModal } from '@/components/typing/CustomTextModal'
import type { ImportedDocument } from '@/services/documentImportService'
import {
  LabAdvancedEditorV2Modal,
  TEMPLATES_GALLERY,
  EditorTemplate,
} from '@/components/classroom/LabAdvancedEditorV2Modal'
import { LabSessionPreviewModal } from '@/components/classroom/LabSessionPreviewModal'
import {
  LabSessionResultScreen,
  SessionResultData,
} from '@/components/classroom/LabSessionResultScreen'
import { LabPracticalConfigModal } from '@/components/classroom/LabPracticalConfigModal'
import { LabContentManagerModal } from '@/components/classroom/LabContentManagerModal'
import { EdicaoAvancadaTypingLabModal } from '@/components/classroom/EdicaoAvancadaTypingLabModal'
import { TypingLabAiStudioModal } from '@/components/typing/TypingLabAiStudioModal'
import { TypingProgressReportModal } from '@/components/typing/TypingProgressReportModal'
import {
  getTypingLabCustomization,
  DEFAULT_TYPING_LAB_CUSTOMIZATION,
  type TypingLabCustomizationConfig,
} from '@/services/typingLabCustomizationService'
import { TypingGoalModal } from '@/components/student/TypingGoalModal'
import { ImportPerformanceModal } from '@/components/student/ImportPerformanceModal'
import { getUserTypingGoal, type TypingGoalData } from '@/services/typingGoalsService'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { evaluateAndAwardBadges } from '@/services/badgeService'
import { evaluateTypingChallenges } from '@/services/challengesService'
import { LabMechanicsHud } from '@/components/typing/LabMechanicsHud'
import { LabSidebar } from '@/components/typing/LabSidebar'
import { useLabMechanics } from '@/hooks/useLabMechanics'
import { LabQuickStartBlock } from '@/components/typing/LabQuickStartBlock'
import { useLabQuickStart } from '@/hooks/useLabQuickStart'
import { TypingWeeklyGoalCard } from '@/components/typing/TypingWeeklyGoalCard'
import { TypingSpeedRankingCard } from '@/components/typing/TypingSpeedRankingCard'
import { TypingAccuracyRankingCard } from '@/components/typing/TypingAccuracyRankingCard'
import { TypingClassRankingCard } from '@/components/typing/TypingClassRankingCard'
import { TypingWeeklyChallengeCard } from '@/components/typing/TypingWeeklyChallengeCard'
import { TypingWpmEvolutionCard } from '@/components/typing/TypingWpmEvolutionCard'
import { TypingBadgesCard } from '@/components/typing/TypingBadgesCard'
import { evaluateAndPersistTypingBadges } from '@/services/typingBadgesService'
import { upsertGroupChallengeProgressAfterSession } from '@/services/typingGroupChallengesService'
import { TypingWpmGoalCard } from '@/components/typing/TypingWpmGoalCard'
import { TypingAccuracyGoalCard } from '@/components/typing/TypingAccuracyGoalCard'
import { TypingBadgesHistoryCard } from '@/components/typing/TypingBadgesHistoryCard'
import { TypingGroupChallengeCard } from '@/components/typing/TypingGroupChallengeCard'
import TypingDailyGoalCard from '@/components/typing/TypingDailyGoalCard'
import TypingCommunityComparisonCard from '@/components/typing/TypingCommunityComparisonCard'
import TypingTrainingPlanCard from '@/components/typing/TypingTrainingPlanCard'
import TypingProgressDashboard from '@/components/typing/TypingProgressDashboard'
import TypingTrainingPlansPanel from '@/components/typing/TypingTrainingPlansPanel'
import TypingTrainingPlanStatsSection from '@/components/typing/TypingTrainingPlanStatsSection'
import { getUserTypingTurmas } from '@/services/typingSpeedRankingService'
import { TypingLevelingTracksView } from '@/components/typing/TypingLevelingTracksView'
import { SessionAiFeedbackPanel } from '@/components/typing/SessionAiFeedbackPanel'
import { listTypingTexts, type TypingTextRecord } from '@/services/typingTextsService'
import { TypingTextsAdminSection } from '@/components/typing/TypingTextsAdminSection'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { SharedTemplatesDrawer } from '@/components/ctlabs/SharedTemplatesDrawer'
import { usePortalTemplateApply } from '@/hooks/usePortalTemplates'
import { LayoutTemplate } from 'lucide-react'

// Teclado virtual ABNT2 com destaque das teclas
interface KeyDef {
  key: string
  display?: string
  width?: string
  finger?: string
}

const ABNT2_ROWS: KeyDef[][] = [
  [
    { key: "'", display: '\' "', finger: 'esq-minimo' },
    { key: '1', display: '1 !', finger: 'esq-minimo' },
    { key: '2', display: '2 @', finger: 'esq-anelar' },
    { key: '3', display: '3 #', finger: 'esq-medio' },
    { key: '4', display: '4 $', finger: 'esq-indicador' },
    { key: '5', display: '5 %', finger: 'esq-indicador' },
    { key: '6', display: '6 ¨', finger: 'dir-indicador' },
    { key: '7', display: '7 &', finger: 'dir-indicador' },
    { key: '8', display: '8 *', finger: 'dir-medio' },
    { key: '9', display: '9 (', finger: 'dir-anelar' },
    { key: '0', display: '0 )', finger: 'dir-minimo' },
    { key: '-', display: '- _', finger: 'dir-minimo' },
    { key: '=', display: '= +', finger: 'dir-minimo' },
    { key: 'Backspace', display: 'Backspace', width: 'w-16', finger: 'dir-minimo' },
  ],
  [
    { key: 'Tab', display: 'Tab', width: 'w-14', finger: 'esq-minimo' },
    { key: 'q', display: 'Q', finger: 'esq-minimo' },
    { key: 'w', display: 'W', finger: 'esq-anelar' },
    { key: 'e', display: 'E', finger: 'esq-medio' },
    { key: 'r', display: 'R', finger: 'esq-indicador' },
    { key: 't', display: 'T', finger: 'esq-indicador' },
    { key: 'y', display: 'Y', finger: 'dir-indicador' },
    { key: 'u', display: 'U', finger: 'dir-indicador' },
    { key: 'i', display: 'I', finger: 'dir-medio' },
    { key: 'o', display: 'O', finger: 'dir-anelar' },
    { key: 'p', display: 'P', finger: 'dir-minimo' },
    { key: '´', display: '´ `', finger: 'dir-minimo' },
    { key: '[', display: '[ {', finger: 'dir-minimo' },
  ],
  [
    { key: 'CapsLock', display: 'Caps', width: 'w-16', finger: 'esq-minimo' },
    { key: 'a', display: 'A', finger: 'esq-minimo' },
    { key: 's', display: 'S', finger: 'esq-anelar' },
    { key: 'd', display: 'D', finger: 'esq-medio' },
    { key: 'f', display: 'F', finger: 'esq-indicador' },
    { key: 'g', display: 'G', finger: 'esq-indicador' },
    { key: 'h', display: 'H', finger: 'dir-indicador' },
    { key: 'j', display: 'J', finger: 'dir-indicador' },
    { key: 'k', display: 'K', finger: 'dir-medio' },
    { key: 'l', display: 'L', finger: 'dir-anelar' },
    { key: 'ç', display: 'Ç', finger: 'dir-minimo' },
    { key: '~', display: '~ ^', finger: 'dir-minimo' },
    { key: ']', display: '] }', finger: 'dir-minimo' },
    { key: 'Enter', display: 'Enter', width: 'w-16', finger: 'dir-minimo' },
  ],
  [
    { key: 'Shift', display: 'Shift', width: 'w-16', finger: 'esq-minimo' },
    { key: '\\', display: '\\ |', finger: 'esq-minimo' },
    { key: 'z', display: 'Z', finger: 'esq-minimo' },
    { key: 'x', display: 'X', finger: 'esq-anelar' },
    { key: 'c', display: 'C', finger: 'esq-medio' },
    { key: 'v', display: 'V', finger: 'esq-indicador' },
    { key: 'b', display: 'B', finger: 'esq-indicador' },
    { key: 'n', display: 'N', finger: 'dir-indicador' },
    { key: 'm', display: 'M', finger: 'dir-indicador' },
    { key: ',', display: ', <', finger: 'dir-medio' },
    { key: '.', display: '. >', finger: 'dir-anelar' },
    { key: ';', display: '; :', finger: 'dir-minimo' },
    { key: '/', display: '/ ?', finger: 'dir-minimo' },
    { key: 'ShiftRight', display: 'Shift', width: 'w-16', finger: 'dir-minimo' },
  ],
  [
    { key: 'Control', display: 'Ctrl', width: 'w-12', finger: 'esq-minimo' },
    { key: 'Alt', display: 'Alt', width: 'w-12', finger: 'polegar' },
    { key: ' ', display: 'Espaço', width: 'flex-1 max-w-sm', finger: 'polegar' },
    { key: 'AltGraph', display: 'AltGr', width: 'w-12', finger: 'polegar' },
    { key: 'ControlRight', display: 'Ctrl', width: 'w-12', finger: 'dir-minimo' },
  ],
]

// Teclado virtual padrão US (ANSI internacional sem Ç dedicado)
const US_ROWS: KeyDef[][] = [
  [
    { key: '`', display: '` ~', finger: 'esq-minimo' },
    { key: '1', display: '1 !', finger: 'esq-minimo' },
    { key: '2', display: '2 @', finger: 'esq-anelar' },
    { key: '3', display: '3 #', finger: 'esq-medio' },
    { key: '4', display: '4 $', finger: 'esq-indicador' },
    { key: '5', display: '5 %', finger: 'esq-indicador' },
    { key: '6', display: '6 ^', finger: 'dir-indicador' },
    { key: '7', display: '7 &', finger: 'dir-indicador' },
    { key: '8', display: '8 *', finger: 'dir-medio' },
    { key: '9', display: '9 (', finger: 'dir-anelar' },
    { key: '0', display: '0 )', finger: 'dir-minimo' },
    { key: '-', display: '- _', finger: 'dir-minimo' },
    { key: '=', display: '= +', finger: 'dir-minimo' },
    { key: 'Backspace', display: 'Backspace', width: 'w-16', finger: 'dir-minimo' },
  ],
  [
    { key: 'Tab', display: 'Tab', width: 'w-14', finger: 'esq-minimo' },
    { key: 'q', display: 'Q', finger: 'esq-minimo' },
    { key: 'w', display: 'W', finger: 'esq-anelar' },
    { key: 'e', display: 'E', finger: 'esq-medio' },
    { key: 'r', display: 'R', finger: 'esq-indicador' },
    { key: 't', display: 'T', finger: 'esq-indicador' },
    { key: 'y', display: 'Y', finger: 'dir-indicador' },
    { key: 'u', display: 'U', finger: 'dir-indicador' },
    { key: 'i', display: 'I', finger: 'dir-medio' },
    { key: 'o', display: 'O', finger: 'dir-anelar' },
    { key: 'p', display: 'P', finger: 'dir-minimo' },
    { key: '[', display: '[ {', finger: 'dir-minimo' },
    { key: ']', display: '] }', finger: 'dir-minimo' },
    { key: '\\', display: '\\ |', width: 'w-12', finger: 'dir-minimo' },
  ],
  [
    { key: 'CapsLock', display: 'Caps', width: 'w-16', finger: 'esq-minimo' },
    { key: 'a', display: 'A', finger: 'esq-minimo' },
    { key: 's', display: 'S', finger: 'esq-anelar' },
    { key: 'd', display: 'D', finger: 'esq-medio' },
    { key: 'f', display: 'F', finger: 'esq-indicador' },
    { key: 'g', display: 'G', finger: 'esq-indicador' },
    { key: 'h', display: 'H', finger: 'dir-indicador' },
    { key: 'j', display: 'J', finger: 'dir-indicador' },
    { key: 'k', display: 'K', finger: 'dir-medio' },
    { key: 'l', display: 'L', finger: 'dir-anelar' },
    { key: ';', display: '; :', finger: 'dir-minimo' },
    { key: "'", display: '\' "', finger: 'dir-minimo' },
    { key: 'Enter', display: 'Enter', width: 'w-20', finger: 'dir-minimo' },
  ],
  [
    { key: 'Shift', display: 'Shift', width: 'w-20', finger: 'esq-minimo' },
    { key: 'z', display: 'Z', finger: 'esq-minimo' },
    { key: 'x', display: 'X', finger: 'esq-anelar' },
    { key: 'c', display: 'C', finger: 'esq-medio' },
    { key: 'v', display: 'V', finger: 'esq-indicador' },
    { key: 'b', display: 'B', finger: 'esq-indicador' },
    { key: 'n', display: 'N', finger: 'dir-indicador' },
    { key: 'm', display: 'M', finger: 'dir-indicador' },
    { key: ',', display: ', <', finger: 'dir-medio' },
    { key: '.', display: '. >', finger: 'dir-anelar' },
    { key: '/', display: '/ ?', finger: 'dir-minimo' },
    { key: 'ShiftRight', display: 'Shift', width: 'w-20', finger: 'dir-minimo' },
  ],
  [
    { key: 'Control', display: 'Ctrl', width: 'w-14', finger: 'esq-minimo' },
    { key: 'Alt', display: 'Alt', width: 'w-14', finger: 'polegar' },
    { key: ' ', display: 'Space', width: 'flex-1 max-w-sm', finger: 'polegar' },
    { key: 'AltRight', display: 'Alt', width: 'w-14', finger: 'polegar' },
    { key: 'ControlRight', display: 'Ctrl', width: 'w-14', finger: 'dir-minimo' },
  ],
]

// Mapeamento de caracteres acentuados para sua tecla base no teclado ABNT2
function normalizeCharToKey(c: string): string {
  if (!c) return ''
  const lower = c.toLowerCase()
  if (['á', 'à', 'ã', 'â'].includes(lower)) return 'a'
  if (['é', 'ê'].includes(lower)) return 'e'
  if (['í'].includes(lower)) return 'i'
  if (['ó', 'õ', 'ô'].includes(lower)) return 'o'
  if (['ú', 'ü'].includes(lower)) return 'u'
  if (lower === 'ç') return 'ç'
  return lower
}

// Sons sintetizados via Web Audio API (sem dependência externa)
class SoundPlayer {
  private ctx: AudioContext | null = null

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
      if (AudioCtx) {
        this.ctx = new AudioCtx()
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  playKeypress(volume = 0.5) {
    try {
      const ctx = this.getContext()
      if (!ctx) return
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(440, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.04)
      gain.gain.setValueAtTime(0.08 * (volume / 100), ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.05)
    } catch {
      /* intentionally ignored */
    }
  }

  playError(volume = 0.5) {
    try {
      const ctx = this.getContext()
      if (!ctx) return
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(160, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(90, ctx.currentTime + 0.15)
      gain.gain.setValueAtTime(0.15 * (volume / 100), ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.16)
    } catch {
      /* intentionally ignored */
    }
  }

  playSuccess(volume = 0.5) {
    try {
      const ctx = this.getContext()
      if (!ctx) return
      const now = ctx.currentTime
      const notes = [523.25, 659.25, 783.99, 1046.5]
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(freq, now + idx * 0.08)
        gain.gain.setValueAtTime(0.12 * (volume / 100), now + idx * 0.08)
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.25)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now + idx * 0.08)
        osc.stop(now + idx * 0.08 + 0.26)
      })
    } catch {
      /* intentionally ignored */
    }
  }

  playCountdownTick() {
    try {
      const ctx = this.getContext()
      if (!ctx) return
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(800, ctx.currentTime)
      gain.gain.setValueAtTime(0.06, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.09)
    } catch {
      /* intentionally ignored */
    }
  }

  playCountdownGo() {
    try {
      const ctx = this.getContext()
      if (!ctx) return
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(1200, ctx.currentTime)
      gain.gain.setValueAtTime(0.1, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.22)
    } catch {
      /* intentionally ignored */
    }
  }
}

const sounds = new SoundPlayer()

export default function TypingLabPage() {
  const { user } = useAuth()
  const { isAdminMaster, isProfessor, canCreateContent } = getUserPermissions(user)
  const canManageTypingTexts = isAdminMaster || canCreateContent
  const navigate = useNavigate()

  // Estados de Configuração e Materiais
  const [labConfig, setLabConfig] = useState<LabConfigRecord | null>(null)
  const [programs, setPrograms] = useState<LabProgramRecord[]>([])
  const [materials, setMaterials] = useState<LabPracticeMaterialRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Seleção de Texto e Nível
  const [selectedCategory, setSelectedCategory] = useState<string>('Textos Inspirados')
  const [selectedModule, setSelectedModule] = useState<string>('Manifesto & Movimento')
  const [selectedLevel, setSelectedLevel] = useState<string>('iniciante')
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>('')

  // Estado da Digitação
  const [targetText, setTargetText] = useState<string>('')
  const [typedText, setTypedText] = useState<string>('')
  const [isTypingActive, setIsTypingActive] = useState<boolean>(false)
  const [isPaused, setIsPaused] = useState<boolean>(false)
  const [startTime, setStartTime] = useState<number | null>(null)
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0)
  const [errorsCount, setErrorsCount] = useState<number>(0)
  const [isFinished, setIsFinished] = useState<boolean>(false)

  // Contagem regressiva (3, 2, 1, 0 = liberado)
  const [countdown, setCountdown] = useState<number | null>(null)

  // Tecla física recentemente pressionada (para feedback no teclado virtual)
  const [lastPhysicalKey, setLastPhysicalKey] = useState<string>('')
  const [lastPhysicalIsError, setLastPhysicalIsError] = useState<boolean>(false)

  // Contador de backspaces da sessão e penalidade
  const [backspacesCount, setBackspacesCount] = useState<number>(0)

  // Timeline de velocidade (SpeedDataPoint[])
  const [speedTimeline, setSpeedTimeline] = useState<SpeedDataPoint[]>([])
  const [peakWpm, setPeakWpm] = useState<number>(0)

  // Configurações ativas da interface (vindas da config do laboratório pelo Admin Master)
  const [showKeyboard, setShowKeyboard] = useState<boolean>(true)
  const [keyboardLayout, setKeyboardLayout] = useState<'ABNT2' | 'US'>('ABNT2')
  const [sessionDurationSeconds, setSessionDurationSeconds] = useState<number>(60)
  // Modo por tempo: duração escolhida na aba Corrida e texto que se repete para digitação contínua
  const [isTimedMode, setIsTimedMode] = useState<boolean>(false)
  const [corridaDuration, setCorridaDuration] = useState<number>(60)
  const timedBaseRef = useRef<string>('')
  const [highlightKey, setHighlightKey] = useState<boolean>(true)
  const [liveWpmEnabled, setLiveWpmEnabled] = useState<boolean>(true)
  const [backspacePenaltyEnabled, setBackspacePenaltyEnabled] = useState<boolean>(true)
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true)
  const [soundVolume, setSoundVolume] = useState<number>(70)

  // Drawer de Modelos avançados (galeria compartilhada — mesma coleção do CtLabs)
  const [showSharedTemplates, setShowSharedTemplates] = useState<boolean>(false)

  // Estado de sincronização e gravação da sessão final (honesto)
  const [syncStatus, setSyncStatus] = useState<'idle' | 'saving' | 'saved' | 'unsynced'>('idle')
  const [syncError, setSyncError] = useState<string | null>(null)
  const [lastSavedRecord, setLastSavedRecord] = useState<TypingSessionRecord | null>(null)
  const [isRetryingSync, setIsRetryingSync] = useState<boolean>(false)
  const [activeTab, setActiveTab] = useState<
    | 'praticar'
    | 'curso'
    | 'boas_praticas'
    | 'corrida'
    | 'progresso'
    | 'teclado'
    | 'inicio_rapido'
    | 'nivelamento'
    | 'gestao_textos'
  >('praticar')
  const quickStart = useLabQuickStart()

  // Ajuste fino slim/mobile: alvos de toque >= 44px no mobile, compactos no desktop
  const touchTarget =
    'min-h-[44px] sm:min-h-[36px] min-w-[44px] sm:min-w-0 h-9 sm:h-8 px-3 sm:px-2.5 rounded-xl text-xs font-bold gap-1.5'
  const selectClass = `h-9 sm:h-8 min-h-[44px] sm:min-h-[32px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-bold text-neutral-800 dark:text-neutral-200`

  // Gamificação Local e Persistida
  const [userXp, setUserXp] = useState<number>(() => {
    try {
      const cached = Number(localStorage.getItem('typing_user_xp'))
      return cached > 0 ? cached : 0
    } catch {
      return 0
    }
  })
  const [bestWpm, setBestWpm] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('typing_best_wpm') || 0)
    } catch {
      return 0
    }
  })
  const [completedSessions, setCompletedSessions] = useState<number>(0)
  const [isFullscreen, setIsFullscreen] = useState(false)

  // Modo de Duas Janelas ("split screen")
  const [splitScreenMode, setSplitScreenMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('typing_split_screen') === 'true'
    } catch {
      return false
    }
  })
  const [referencePanelCollapsed, setReferencePanelCollapsed] = useState<boolean>(false)

  // Referência do painel de material para auto-scroll
  const referenceContainerRef = useRef<HTMLDivElement | null>(null)
  const currentRefCharSpanRef = useRef<HTMLSpanElement | null>(null)

  const toggleSplitScreenMode = useCallback(() => {
    setSplitScreenMode((prev) => {
      const next = !prev
      try {
        localStorage.setItem('typing_split_screen', String(next))
      } catch (err) {
        console.warn('Erro ao salvar preferência de duas janelas:', err)
      }
      toast.info(
        next
          ? 'Modo Duas Janelas ativado: material de referência lado a lado.'
          : 'Modo Clássico ativado.',
      )
      return next
    })
  }, [])

  // Cores do Lab (--lab-accent)
  const LAB_PALETTES = useMemo(
    () => [
      { id: 'violeta', label: 'Violeta Elétrico', hex: '#8b5cf6', ring: 'ring-violet-400' },
      { id: 'azul', label: 'Azul Conexão', hex: '#3b82f6', ring: 'ring-blue-400' },
      { id: 'verde', label: 'Verde Esmeralda', hex: '#10b981', ring: 'ring-emerald-400' },
      { id: 'ambar', label: 'Âmbar Dourado', hex: '#f59e0b', ring: 'ring-amber-400' },
      { id: 'rosa', label: 'Rosa Pink', hex: '#ec4899', ring: 'ring-pink-400' },
      { id: 'ciano', label: 'Ciano Vibrante', hex: '#06b6d4', ring: 'ring-cyan-400' },
    ],
    [],
  )

  const [activeColor, setActiveColor] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('typing_lab_accent')
      return saved || '#8b5cf6'
    } catch {
      return '#8b5cf6'
    }
  })

  // Aplicar --lab-accent no elemento raiz e persistir
  const applyLabColor = useCallback((hex: string) => {
    setActiveColor(hex)
    try {
      document.documentElement.style.setProperty('--lab-accent', hex)
      localStorage.setItem('typing_lab_accent', hex)
    } catch (err) {
      console.warn('Erro ao persistir paleta do lab:', err)
    }
  }, [])

  // Sincronizar cor no mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('typing_lab_accent') || '#8b5cf6'
      document.documentElement.style.setProperty('--lab-accent', saved)
    } catch {
      /* ignore */
    }
  }, [])

  // Modelos avançados: aplica o config do template (accent/hero) no tema do portal
  const typingLabApply = usePortalTemplateApply('typing-lab')
  const handleApplySharedTemplate = useCallback(
    (config: Record<string, unknown>) => {
      try {
        if (typeof config.accent === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(config.accent)) {
          applyLabColor(config.accent)
        }
        const hero = config as {
          hero_title?: string
          hero_description?: string
          hero_badge?: string
          accent_color?: string
        }
        if (hero.accent_color && /^#[0-9a-fA-F]{3,8}$/.test(hero.accent_color)) {
          applyLabColor(hero.accent_color)
        }
        if (hero.hero_title) {
          setCustomizationConfig((prev) => ({ ...prev, hero_title: hero.hero_title }))
          localStorage.setItem('portal_hero_title', hero.hero_title)
        }
        if (hero.hero_description) {
          setCustomizationConfig((prev) => ({ ...prev, hero_description: hero.hero_description }))
          localStorage.setItem('portal_hero_description', hero.hero_description)
        }
        if (hero.hero_badge) {
          setCustomizationConfig((prev) => ({ ...prev, hero_badge: hero.hero_badge }))
          localStorage.setItem('portal_hero_badge', hero.hero_badge)
        }
      } catch (err) {
        console.warn('Erro ao aplicar modelo compartilhado:', err)
      }
    },
    [applyLabColor],
  )

  // Fullscreen API nativa sincronizada com o state
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }
    document.addEventListener('fullscreenchange', handleFsChange)
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange)
    }
  }, [])

  const toggleNativeFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen()
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen()
        }
      }
    } catch (err) {
      console.warn('Erro ao alternar tela cheia nativa:', err)
      // fallback gracioso caso rejeitado pelo browser
      setIsFullscreen((prev) => !prev)
    }
  }, [])

  // Metas Diárias, Ranking e Histórico de Sessões
  const [dailyGoals, setDailyGoals] = useState<DailyGoalProgress | null>(null)
  const [classRanking, setClassRanking] = useState<{
    ranking: ClassRankingItem[]
    userPosition: number | null
  }>({
    ranking: [],
    userPosition: null,
  })
  const [pastSessions, setPastSessions] = useState<TypingSessionRecord[]>([])
  // Recarrega o Ranking de Velocidade após salvar/refazer uma sessão
  const [speedRankingRefresh, setSpeedRankingRefresh] = useState<number>(0)

  // Modais
  const [showConfigModal, setShowConfigModal] = useState<boolean>(false)
  const [showContentManagerModal, setShowContentManagerModal] = useState<boolean>(false)
  const [showAdvancedEditorModal, setShowAdvancedEditorModal] = useState<boolean>(false)

  // MODO FOCO e DUAS TELAS (documento importado ao lado do campo de digitação)
  const [focusMode, setFocusMode] = useState<boolean>(false)
  const [splitMode, setSplitMode] = useState<boolean>(false)
  const [importModalOpen, setImportModalOpen] = useState<boolean>(false)
  const [importedDoc, setImportedDoc] = useState<{ title: string; text: string } | null>(null)
  const [materialKind, setMaterialKind] = useState<'texto' | 'planilha' | 'canvas'>('texto')
  const [sheetCells, setSheetCells] = useState<string[][]>([Array.from({ length: 4 }, () => '')])
  const [activeCell, setActiveCell] = useState<{ r: number; c: number }>({ r: 0, c: 0 })
  const [canvasText, setCanvasText] = useState<string>('')
  const [showMasterEditModal, setShowMasterEditModal] = useState<boolean>(false)
  const [showAiStudioModal, setShowAiStudioModal] = useState<boolean>(false)
  const [showGoalModal, setShowGoalModal] = useState<boolean>(false)
  const [showImportModal, setShowImportModal] = useState<boolean>(false)
  // Texto personalizado: texto próprio do aluno (colado/escrito) de uso imediato
  const [showCustomTextModal, setShowCustomTextModal] = useState<boolean>(false)
  const [customTextInfo, setCustomTextInfo] = useState<{ title: string } | null>(null)
  const [userGoal, setUserGoal] = useState<TypingGoalData | null>(null)
  // ?lesson=<id> — sessão contextualizada vinda da Sala de Aula (FRENTE 1)
  const [searchParams] = useSearchParams()
  const contextLessonId = searchParams.get('lesson') || ''
  const [userTurmas, setUserTurmas] = useState<string[]>([])
  const challengeTurma = userTurmas[0] || ''
  const [customizationConfig, setCustomizationConfig] = useState<TypingLabCustomizationConfig>(
    DEFAULT_TYPING_LAB_CUSTOMIZATION,
  )
  const [showPreviewModal, setShowPreviewModal] = useState<boolean>(false)
  const [showGalleryModal, setShowGalleryModal] = useState<boolean>(false)
  const [showProgressReportModal, setShowProgressReportModal] = useState<boolean>(false)
  const [editorPreloadContent, setEditorPreloadContent] = useState<string>('')
  const [editorPreloadTitle, setEditorPreloadTitle] = useState<string>('')

  // Hook dos mecânicos avançados de treino (streak, multiplicador XP, corações, metrônomo, pressão e calcanhares)
  const mechanics = useLabMechanics({
    customizationConfig,
    userId: user?.id,
    onGameOver: () => {
      toast.error('💔 GAME OVER! Suas vidas acabaram ou a pressão atingiu o limite.', {
        description: 'Sua sessão foi processada com o progresso atual.',
      })
      handleFinishSession(typedText, 'tempo_esgotado')
    },
  })

  // Sessão final salva para alimentar o preview e a tela final
  const [lastSavedSession, setLastSavedSession] = useState<{
    id?: string
    dateStr: string
    aluno: string
    turma: string
    programa: string
    modulo: string
    licao: string
    wpm: number
    wpmPeak: number
    accuracy: number
    errors: number
    correctChars: number
    totalChars: number
    durationSeconds: number
    typedText: string
    isPersonalBest?: boolean
    past10Sessions?: TypingSessionRecord[]
    xpEarned?: number
    backspacesCount?: number
    speedTimeline?: SpeedDataPoint[]
    reason?: 'concluido' | 'tempo_esgotado' | 'interrompido'
  } | null>(null)

  // Referência do textarea invisível para foco contínuo
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const focusInputRef = useRef<HTMLTextAreaElement | null>(null)
  const timerIntervalRef = useRef<any>(null)
  const countdownIntervalRef = useRef<any>(null)

  // Carregar Metas Diárias e Ranking
  const refreshStats = useCallback(async () => {
    setSpeedRankingRefresh((v) => v + 1)
    try {
      const [goals, rankData, sessions, savedGoal] = await Promise.all([
        calculateDailyGoals(user?.id),
        getClassRanking('CtOnline', user?.id),
        listUserTypingSessions(user?.id, 10),
        user?.id ? getUserTypingGoal(user.id) : Promise.resolve(null),
      ])
      setDailyGoals(goals)
      setClassRanking(rankData)
      setPastSessions(sessions)
      if (savedGoal) {
        setUserGoal(savedGoal)
      }

      if (goals) {
        setCompletedSessions(goals.sessionsCompletedToday)
        if (goals.xpToday > 0) {
          setUserXp(goals.xpToday)
        }
      }

      // Se houver sessões prévias, sincronizar o recorde de WPM
      if (sessions.length > 0) {
        const topSavedWpm = Math.max(...sessions.map((s) => s.wpm || 0))
        if (topSavedWpm > 0) {
          setBestWpm((prev) => Math.max(prev, topSavedWpm))
        }
      }
    } catch (err) {
      console.warn('Erro ao atualizar estatísticas do lab:', err)
    }
  }, [user?.id])

  // Turma do usuário para os desafios de grupo (typing_sessions.turma com fallback matrículas)
  useEffect(() => {
    if (!user?.id) return
    let cancelled = false
    getUserTypingTurmas(user.id)
      .then((turmas) => {
        if (!cancelled) setUserTurmas(turmas)
      })
      .catch(() => {
        if (!cancelled) setUserTurmas([])
      })
    return () => {
      cancelled = true
    }
  }, [user?.id])

  // Carregar customização avançada (Admin Master) ao montar
  useEffect(() => {
    getTypingLabCustomization()
      .then((cfg) => setCustomizationConfig(cfg))
      .catch((err) => console.warn('Erro ao carregar customização do lab:', err))
  }, [])

  // Escutar eventos de customização salva no modal Admin Master
  useEffect(() => {
    const handleCustomizationUpdated = (event: Event) => {
      const customEvt = event as CustomEvent<TypingLabCustomizationConfig>
      if (customEvt?.detail) {
        setCustomizationConfig({ ...DEFAULT_TYPING_LAB_CUSTOMIZATION, ...customEvt.detail })
      }
    }
    window.addEventListener('typing-lab:customization-updated', handleCustomizationUpdated)
    return () => {
      window.removeEventListener('typing-lab:customization-updated', handleCustomizationUpdated)
    }
  }, [])

  // Tecla Esc sai do Modo Foco (e fecha a vista de duas telas)
  useEffect(() => {
    if (!focusMode && !splitMode) return
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        if (focusMode) {
          setFocusMode(false)
          setTimeout(() => inputRef.current?.focus(), 50)
        } else {
          setSplitMode(false)
        }
      }
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [focusMode, splitMode])

  // Função auxiliar para aplicar as preferências vindas do Admin Master
  const applyMasterLabConfig = useCallback((cfg: LabConfigRecord | null) => {
    if (!cfg?.config) {
      // Padrões se não houver config: ABNT2, 60s, volume 70, teclado visível, destaque on, WPM on, penalidade on
      setKeyboardLayout('ABNT2')
      setSessionDurationSeconds(60)
      setSoundVolume(70)
      setSoundEnabled(true)
      setShowKeyboard(true)
      setHighlightKey(true)
      setLiveWpmEnabled(true)
      setBackspacePenaltyEnabled(true)
      return
    }

    const d: any = cfg.config
    // 1. Layout ABNT2 vs US
    const rawLayout =
      d.recursos?.teclado_virtual?.layout || d.geral?.keyboard_layout || d.layout || 'ABNT2'
    setKeyboardLayout(String(rawLayout).toUpperCase().includes('US') ? 'US' : 'ABNT2')

    // 2. Tempo da sessão (segundos, padrão 60) — o painel Admin Master salva geral.timer_seconds
    const rawDuration =
      Number(d.geral?.timer_seconds) ||
      Number(d.geral?.session_duration_seconds) ||
      Number(d.regras_pedagogicas?.tempo_limite_sessao_segundos) ||
      Number(d.tempo_sessao_segundos) ||
      60
    setSessionDurationSeconds(rawDuration > 0 ? rawDuration : 60)

    // 3. Volume dos sons (%) e som ativo (painel salva geral.sound_volume / geral.sound_effects)
    const rawVolume = d.geral?.sound_volume ?? d.recursos?.sons_audio?.volume ?? 70
    setSoundVolume(typeof rawVolume === 'number' ? Math.max(0, Math.min(100, rawVolume)) : 70)
    setSoundEnabled(d.geral?.sound_effects !== false && d.recursos?.sons_audio?.enabled !== false)

    // 4. Exibir/ocultar teclado virtual (painel salva geral.virtual_keyboard_visible)
    const kbVisible =
      d.geral?.virtual_keyboard_visible !== false && d.recursos?.teclado_virtual?.enabled !== false
    setShowKeyboard(kbVisible)

    // 5. Destacar próxima tecla (painel salva geral.highlight_key)
    const highlight =
      d.geral?.highlight_key !== false &&
      d.recursos?.teclado_virtual?.highlight_next_key !== false &&
      d.recursos?.destacar_proxima_tecla !== false
    setHighlightKey(highlight)

    // 6. WPM em tempo real on/off (painel salva geral.live_wpm)
    const liveWpm =
      d.geral?.live_wpm !== false &&
      d.recursos?.medicao_tempo_real?.enabled !== false &&
      d.recursos?.wpm_tempo_real !== false
    setLiveWpmEnabled(liveWpm)

    // 7. Penalidade de backspace on/off (painel salva geral.backspace_penalty)
    const backspacePen =
      d.geral?.backspace_penalty !== false &&
      d.regras_pedagogicas?.penalidade_backspace !== false &&
      d.recursos?.penalidade_backspace !== false
    setBackspacePenaltyEnabled(backspacePen)
  }, [])

  // Carregar Configuração e Materiais ao montar
  const loadData = useCallback(async () => {
    setIsLoading(true)
    try {
      const [configRec, mats, progsList] = await Promise.all([
        getLabConfig('digitacao'),
        listLabPracticeMaterials('digitacao', true),
        listLabPrograms('digitacao'),
      ])

      setLabConfig(configRec)
      setPrograms(progsList)

      // Fonte preferencial: coleção dedicada typing_texts (fallback: lab_practice_materials)
      let effectiveMats: LabPracticeMaterialRecord[] = mats
      try {
        const typingTexts = await listTypingTexts(true)
        const dbTexts = typingTexts.filter((t) => !t.id.startsWith('fallback-'))
        if (dbTexts.length > 0) {
          effectiveMats = dbTexts.map(
            (t: TypingTextRecord): LabPracticeMaterialRecord => ({
              id: t.id,
              lab_slug: 'digitacao',
              title: t.title,
              category: t.topic || 'Textos Inspirados',
              program_name: t.topic || 'Manifesto & Movimento',
              level: t.difficulty || 'iniciante',
              content: t.content,
              active: t.active !== false,
              order: Number(t.order) || 1,
              created: t.created,
              updated: t.updated,
            }),
          )
        }
      } catch (txtErr) {
        console.warn(
          '[typing-lab] Erro ao carregar typing_texts, usando lab_practice_materials:',
          txtErr,
        )
      }
      setMaterials(effectiveMats)
      const finalMats = effectiveMats

      // Aplicar preferências do Admin Master
      applyMasterLabConfig(configRec)

      // Definir texto inicial (priorizando "Manifesto — Por que existimos" se houver)
      if (finalMats && finalMats.length > 0) {
        const manifesto = finalMats.find((m) => m.title.toLowerCase().includes('manifesto'))
        const targetMat = manifesto || finalMats[0]
        setSelectedMaterialId(targetMat.id)
        setSelectedCategory(targetMat.category || 'Textos Inspirados')
        setSelectedModule(targetMat.program_name || 'Manifesto & Movimento')
        setSelectedLevel(targetMat.level || 'iniciante')
        setTargetText(targetMat.content)
      }

      // Ponte (typingLabBridge): conteúdo vindo da galeria de modelos, da
      // importação de arquivos ou do Editor Avançado tem prioridade sobre o
      // material padrão do lab. O payload é consumido uma única vez.
      const bridgePayload = consumeTypingPracticePayload()
      if (bridgePayload?.text) {
        setTargetText(bridgePayload.text)
        setSelectedCategory('Ponte de Conteúdo')
        setSelectedModule(bridgePayload.source || 'Editor Avançado')
        setSelectedLevel('iniciante')
        setSelectedMaterialId('')
        toast.success(`"${bridgePayload.title}" carregado para treinar no lab!`)
      }
    } catch (err) {
      console.warn('Erro ao carregar dados do laboratório de digitação:', err)
      applyMasterLabConfig(null)
      const fallbackText =
        'Transformar paixão em negócio vivo. Menos promessa, mais prática. Valor que aparece no mundo e volta como renda.'
      setTargetText(fallbackText)
    } finally {
      setIsLoading(false)
      refreshStats()
    }
  }, [applyMasterLabConfig, refreshStats])

  useEffect(() => {
    loadData()
  }, [loadData])

  // Escutar eventos de atualização do Admin Master sem reload
  useEffect(() => {
    const handleConfigEvent = async (event: Event) => {
      const customEvt = event as CustomEvent<any>
      const detail = customEvt.detail
      // Se for para o laboratório de digitação ou broadcast geral
      if (!detail || detail.slug === 'digitacao' || !detail.slug) {
        try {
          const fresh = await getLabConfig('digitacao')
          if (fresh) {
            setLabConfig(fresh)
            applyMasterLabConfig(fresh)
            toast.info('Configurações do Laboratório atualizadas pelo Admin Master!')
          }
        } catch (err) {
          console.warn('Erro ao atualizar config após evento:', err)
        }
      }
    }

    window.addEventListener('typing-lab:config-updated', handleConfigEvent)
    window.addEventListener('lab-config-updated', handleConfigEvent)
    return () => {
      window.removeEventListener('typing-lab:config-updated', handleConfigEvent)
      window.removeEventListener('lab-config-updated', handleConfigEvent)
    }
  }, [applyMasterLabConfig])

  // Categorias disponíveis
  const categories = useMemo(() => {
    const set = new Set<string>()
    set.add('Textos Inspirados')
    set.add('Material do Curso')
    set.add('Normas & Contratos')
    set.add('Fundamentos ABNT2')
    materials.forEach((m) => {
      if (m.category) set.add(m.category)
    })
    return Array.from(set)
  }, [materials])

  // Módulos disponíveis com base na categoria
  const modules = useMemo(() => {
    const set = new Set<string>()
    set.add('Manifesto & Movimento')
    set.add('Linha Guia')
    set.add('Linha Superior e Inferior')
    set.add('Números e Símbolos ABNT2')
    materials.forEach((m) => {
      if (m.program_name) set.add(m.program_name)
    })
    return Array.from(set)
  }, [materials])

  // Materiais filtrados por categoria e respeitando overrides do Admin Master
  const filteredMaterials = useMemo(() => {
    // 1. Mapeia com overrides de título/visibilidade da Edição Avançada
    const overrideMap = new Map<string, { title?: string; visible?: boolean; order?: number }>()
    if (customizationConfig?.lessons_override) {
      customizationConfig.lessons_override.forEach((ov) => {
        overrideMap.set(ov.id, ov)
      })
    }

    const applied: (LabPracticeMaterialRecord & { sort_order: number })[] = materials
      .map((m) => {
        const ov = overrideMap.get(m.id)
        return {
          ...m,
          title: ov?.title || m.title,
          active: ov ? ov.visible !== false : m.active,
          sort_order: (ov ? ov.order : undefined) ?? m.order ?? 0,
        }
      })
      .filter((m) => {
        // Se for aluno (não admin master), oculta lições marcadas como não visíveis
        if (!isAdminMaster && m.active === false) {
          return false
        }
        if (selectedCategory && m.category && m.category !== selectedCategory) {
          return false
        }
        return true
      })

    // Ordenação
    return applied.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
  }, [materials, selectedCategory, customizationConfig, isAdminMaster])

  // Material atual
  const currentMaterial = useMemo(() => {
    return materials.find((m) => m.id === selectedMaterialId) || filteredMaterials[0] || null
  }, [materials, filteredMaterials, selectedMaterialId])

  // Atualizar texto alvo quando o material selecionado mudar
  const handleSelectMaterial = (matId: string) => {
    setIsTimedMode(false)
    setCustomTextInfo(null)
    setSelectedMaterialId(matId)
    const mat = materials.find((m) => m.id === matId)
    if (mat) {
      setTargetText(mat.content)
      setSelectedLevel(mat.level)
      if (mat.category) setSelectedCategory(mat.category)
      if (mat.program_name) setSelectedModule(mat.program_name)
    }
    resetPractice()
  }

  // Iniciar contagem regressiva 3-2-1
  const startCountdown = () => {
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current)
    setCountdown(3)
    sounds.playCountdownTick()

    let step = 3
    countdownIntervalRef.current = setInterval(() => {
      step--
      if (step > 0) {
        setCountdown(step)
        sounds.playCountdownTick()
      } else if (step === 0) {
        setCountdown(0) // "VAI!"
        sounds.playCountdownGo()
      } else {
        clearInterval(countdownIntervalRef.current)
        setCountdown(null)
        setIsTypingActive(true)
        setIsPaused(false)
        setStartTime(Date.now())
        setTimeout(() => {
          inputRef.current?.focus()
        }, 50)
      }
    }, 700)
  }

  // Auto-scroll suave no painel de material de referência conforme o usuário digita
  useEffect(() => {
    if (!splitScreenMode) return
    if (!currentRefCharSpanRef.current || !referenceContainerRef.current) return

    const span = currentRefCharSpanRef.current
    const container = referenceContainerRef.current

    const spanTop = span.offsetTop
    const containerHeight = container.clientHeight
    const currentScroll = container.scrollTop

    // Manter o cursor de leitura visível no terço superior/médio do container
    if (spanTop < currentScroll + 40 || spanTop > currentScroll + containerHeight - 60) {
      container.scrollTo({
        top: Math.max(0, spanTop - containerHeight / 3),
        behavior: 'smooth',
      })
    }
  }, [typedText.length, splitScreenMode])

  // Resetar sessão de prática
  const resetPractice = () => {
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current)
    setCountdown(null)
    setTypedText('')
    setIsTypingActive(false)
    setIsPaused(false)
    setStartTime(null)
    setElapsedSeconds(0)
    setErrorsCount(0)
    setBackspacesCount(0)
    setIsFinished(false)
    setSyncStatus('idle')
    setSyncError(null)
    setLastSavedRecord(null)
    setSpeedTimeline([])
    setPeakWpm(0)
    setLastPhysicalKey('')
    setLastPhysicalIsError(false)
    mechanics.resetMechanics()
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current)
    setTimeout(() => {
      inputRef.current?.focus()
    }, 100)
  }

  // Ações da Galeria de Modelos
  const handleUseTemplate = (tpl: EditorTemplate) => {
    setIsTimedMode(false)
    setCustomTextInfo(null)
    setTargetText(tpl.content)
    setSelectedCategory(tpl.category || 'Textos Inspirados')
    setSelectedModule(tpl.context || 'Manifesto & Movimento')
    setShowGalleryModal(false)
    resetPractice()
    toast.success(`Modelo "${tpl.title}" carregado na sessão de digitação! 🚀`, {
      description: 'Pronto para praticar. Clique em Iniciar ou comece a digitar.',
    })
  }

  const handleCreateFromTemplate = (tpl: EditorTemplate) => {
    setEditorPreloadTitle(tpl.title)
    setEditorPreloadContent(tpl.content)
    setShowGalleryModal(false)
    setShowAdvancedEditorModal(true)
    toast.info(`Abrindo editor a partir do modelo "${tpl.title}"...`)
  }

  // Ações de Copiar / Baixar documento da lição (destravadas com suporte ao texto digitado)
  const handleCopyDocument = async () => {
    try {
      // Se já digitou algo, prioriza o texto digitado até o momento; caso contrário copia o texto integral da lição
      const docText = typedText.length > 0 ? typedText : targetText || ''
      if (!docText) {
        toast.warning('Nenhum texto disponível para copiar.')
        return
      }
      await navigator.clipboard.writeText(docText)
      toast.success('Documento copiado com sucesso para a área de transferência! 📋', {
        description: `${docText.length} caracteres copiados (${currentMetrics.progressPct}% do exercício).`,
      })
    } catch (err) {
      console.warn('Erro ao copiar documento:', err)
      toast.error('Não foi possível copiar automaticamente para a área de transferência.')
    }
  }

  const handleDownloadDocument = (format: 'txt' | 'html' = 'txt') => {
    const docText = typedText.length > 0 ? typedText : targetText || ''
    if (!docText) {
      toast.warning('Nenhum texto disponível para baixar.')
      return
    }

    const safeTitle = (customTextInfo?.title || currentMaterial?.title || 'documento_licao')
      .toLowerCase()
      .replace(/[^a-z0-9]/gi, '_')
      .replace(/_+/g, '_')

    let blob: Blob
    let filename: string

    if (format === 'html') {
      const htmlContent = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>${customTextInfo?.title || currentMaterial?.title || 'Exercício CtLabs'}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.6; max-width: 800px; margin: 40px auto; padding: 0 20px; color: #1e293b; }
    h1 { color: #6d28d9; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; }
    .meta { font-size: 13px; color: #64748b; margin-bottom: 24px; }
    .content { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; white-space: pre-wrap; font-size: 15px; }
  </style>
</head>
<body>
  <h1>${customTextInfo?.title || currentMaterial?.title || 'Exercício de Digitação CtLabs'}</h1>
  <div class="meta">
    <p>Trilha/Categoria: ${selectedCategory} &bull; Módulo: ${selectedModule}</p>
    <p>Progresso: ${currentMetrics.progressPct}% (${docText.length} caracteres digitados) &bull; WPM: ${currentMetrics.wpm}</p>
    <p>Data: ${new Date().toLocaleDateString('pt-BR')} ${new Date().toLocaleTimeString('pt-BR')}</p>
  </div>
  <div class="content">${docText.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>
</body>
</html>`
      blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' })
      filename = `${safeTitle}_ctlabs.html`
    } else {
      blob = new Blob([docText], { type: 'text/plain;charset=utf-8' })
      filename = `${safeTitle}_ctlabs.txt`
    }

    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    toast.success(`Download do documento concluído (${format.toUpperCase()})! 📄`, {
      description: `Arquivo salvo: ${filename}`,
    })
  }

  // Ação de Exportar Documento / Relatório de Progresso
  const handleExportDocument = () => {
    // Monta a sessão atual com o estado em tempo real
    setLastSavedSession({
      id: lastSavedRecord?.id,
      dateStr: new Date().toLocaleDateString('pt-BR'),
      aluno: user?.email || 'aluno@conectinove.com',
      turma: 'CtOnline',
      programa: selectedCategory,
      modulo: selectedModule,
      licao: customTextInfo?.title || currentMaterial?.title || 'Manifesto — Por que existimos',
      wpm: currentMetrics.wpm,
      wpmPeak: Math.max(peakWpm, currentMetrics.wpm),
      accuracy: currentMetrics.accuracy,
      errors: currentMetrics.errors,
      correctChars: currentMetrics.correctChars,
      totalChars: targetText.length,
      durationSeconds: elapsedSeconds,
      typedText,
      isPersonalBest: false,
      past10Sessions: pastSessions,
    })
    setShowPreviewModal(true)
    toast.info('Abrindo painel de exportação e impressão do documento 📑')
  }

  // Ação de Salvar Progresso
  const handleSaveProgress = async () => {
    const studentEmail = user?.email || 'aluno@conectinove.com'
    const studentName = user?.name || user?.username || studentEmail.split('@')[0]
    const lessonTitle = customTextInfo?.title || currentMaterial?.title || 'Exercício CtLabs'

    try {
      const res = await saveTypingSession({
        userId: user?.id,
        userEmail: studentEmail,
        userName: studentName,
        turma: 'CtOnline',
        programa: selectedCategory,
        modulo: selectedModule,
        licao: lessonTitle,
        materialId: selectedMaterialId,
        wpm: currentMetrics.wpm,
        wpmPeak: Math.max(peakWpm, currentMetrics.wpm),
        accuracy: currentMetrics.accuracy,
        errors: currentMetrics.errors,
        correctChars: currentMetrics.correctChars,
        totalChars: targetText.length,
        durationSeconds: Math.max(1, elapsedSeconds),
        completed: currentMetrics.progressPct >= 100,
        speedTimeline,
        typedText,
        xpEarned: Math.max(10, Math.round(currentMetrics.progressPct * 0.3)),
        isPersonalBest: currentMetrics.wpm > bestWpm,
        backspacesCount,
        lessonId: contextLessonId || undefined,
      })

      if (res.savedToBackend) {
        setSyncStatus('saved')
        setLastSavedRecord(res.record)
        toast.success(`Progresso salvo com sucesso no banco de dados! 💾`, {
          description: `Progresso: ${currentMetrics.progressPct}% · ${currentMetrics.wpm} WPM`,
        })
      } else {
        toast.success(`Progresso salvo localmente (${currentMetrics.progressPct}%)! 💾`)
      }
    } catch (err: any) {
      console.warn('Erro ao salvar progresso:', err)
      toast.success(`Progresso salvo localmente (${currentMetrics.progressPct}%)!`)
    }
  }

  // Pausar / Retomar sessão
  const togglePause = () => {
    if (!isTypingActive && !isPaused) return
    if (isPaused) {
      setIsPaused(false)
      setIsTypingActive(true)
      toast.info('Sessão retomada!')
      setTimeout(() => inputRef.current?.focus(), 50)
    } else {
      setIsPaused(true)
      setIsTypingActive(false)
      toast.info('Sessão pausada. Clique em Retomar quando estiver pronto.')
    }
  }

  // Cálculo de Métricas em Tempo Real (com suporte à penalidade de backspace e exibição liveWpm)
  const currentMetrics = useMemo(() => {
    const timeInMinutes = Math.max(elapsedSeconds / 60, 1 / 60)
    const totalChars = typedText.length

    let errors = 0
    for (let i = 0; i < typedText.length; i++) {
      if (i < targetText.length && typedText[i] !== targetText[i]) {
        errors++
      }
    }

    // Se penalidade de backspace estiver ativa, desconta backspaces no cálculo de caracteres úteis líquidos
    const effectiveCorrectChars = Math.max(
      0,
      totalChars - errors - (backspacePenaltyEnabled ? Math.round(backspacesCount * 0.5) : 0),
    )
    const rawWpm = Math.round(effectiveCorrectChars / 5 / timeInMinutes)
    const calculatedWpm = isNaN(rawWpm) || rawWpm < 0 ? 0 : rawWpm

    // Se liveWpmEnabled for falso, durante a digitação ativa mostra traço ou 0 para não distrair o aluno
    const displayWpm = liveWpmEnabled ? calculatedWpm : 0

    // Precisão calculada levando em conta caracteres digitados e erros
    const accuracy =
      totalChars > 0
        ? Math.max(0, Math.min(100, Math.round(((totalChars - errors) / totalChars) * 100)))
        : 100

    const progressPct =
      targetText.length > 0 ? Math.min(100, Math.round((totalChars / targetText.length) * 100)) : 0

    return {
      wpm: displayWpm,
      actualWpm: calculatedWpm,
      accuracy,
      errors,
      progressPct,
      correctChars: Math.max(0, totalChars - errors),
    }
  }, [
    typedText,
    targetText,
    elapsedSeconds,
    backspacesCount,
    backspacePenaltyEnabled,
    liveWpmEnabled,
  ])

  // Nível do aluno no laboratório: cada 100 XP acumulados = 1 nível
  const userLevel = Math.floor(userXp / 100) + 1
  const xpIntoLevel = userXp % 100

  // Timer Tick e registro de Speed Timeline a cada segundo
  useEffect(() => {
    if (isTypingActive && !isFinished && !isPaused) {
      timerIntervalRef.current = setInterval(() => {
        setElapsedSeconds((prev) => {
          const nextSec = prev + 1

          // Verifica se o tempo da sessão atingiu o limite configurado pelo Admin Master (padrão 60s)
          if (sessionDurationSeconds > 0 && nextSec >= sessionDurationSeconds) {
            // Tempo esgotado! Finaliza a sessão imediatamente com os caracteres atuais
            setTimeout(() => {
              handleFinishSession(typedText, 'tempo_esgotado')
            }, 0)
          }

          // Atualiza pico de WPM
          if (currentMetrics.actualWpm > peakWpm) {
            setPeakWpm(currentMetrics.actualWpm)
          }
          // Registra ponto na timeline de velocidade para o gráfico
          setSpeedTimeline((tl) => [
            ...tl.slice(-30), // mantém últimos 30 segundos
            {
              second: nextSec,
              wpm: currentMetrics.actualWpm,
              accuracy: currentMetrics.accuracy,
              errors: currentMetrics.errors,
            },
          ])
          return nextSec
        })
      }, 1000)
    } else {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current)
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current)
    }
  }, [
    isTypingActive,
    isFinished,
    isPaused,
    sessionDurationSeconds,
    typedText,
    currentMetrics.actualWpm,
    currentMetrics.accuracy,
    currentMetrics.errors,
    peakWpm,
  ])

  // Próximo caractere esperado
  const nextChar = targetText[typedText.length] || ''
  const nextCharNormalized = normalizeCharToKey(nextChar)

  // Finalizar e Persistir Sessão ao Concluir (ou por tempo esgotado / interrupção voluntária)
  const handleFinishSession = async (
    finalTyped: string,
    reason: 'concluido' | 'tempo_esgotado' | 'interrompido' = 'concluido',
  ) => {
    setIsFinished(true)
    setIsTypingActive(false)
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current)

    if (soundEnabled) {
      sounds.playSuccess(soundVolume)
    }

    // Calcula métricas finais honestas e coerentes com a duração efetiva
    const effectiveSecs = Math.max(1, elapsedSeconds)
    const effectiveMins = Math.max(effectiveSecs / 60, 1 / 60)
    let totalErrors = 0
    for (let i = 0; i < finalTyped.length; i++) {
      if (i < targetText.length && finalTyped[i] !== targetText[i]) {
        totalErrors++
      }
    }
    const usefulChars = Math.max(
      0,
      finalTyped.length -
        totalErrors -
        (backspacePenaltyEnabled ? Math.round(backspacesCount * 0.5) : 0),
    )
    const finalWpm = Math.max(0, Math.round(usefulChars / 5 / effectiveMins))
    const finalPeak = Math.max(peakWpm, finalWpm)
    const finalAccuracy =
      finalTyped.length > 0
        ? Math.max(
            0,
            Math.min(
              100,
              Math.round(((finalTyped.length - totalErrors) / finalTyped.length) * 100),
            ),
          )
        : 100

    // Critério pedagógico: a atividade só conta como CONCLUÍDA com >= 75% de
    // precisão — abaixo disso, sem XP e sem badge. Os rankings e as medalhas por
    // sessão continuam usando duration_seconds >= 5 && correct_chars > 0 (intacto).
    const metAccuracyGate = finalAccuracy >= 75

    const isPb = finalWpm > bestWpm && finalWpm > 0

    if (isPb) {
      setBestWpm(finalWpm)
      try {
        localStorage.setItem('typing_best_wpm', String(finalWpm))
      } catch {
        /* ignore */
      }
    }

    // Registra estatísticas de erros nas teclas calcanhares de Aquiles
    const finalTopKeys = mechanics.finalizeSessionMistakes()

    const rawXp = metAccuracyGate ? (reason === 'concluido' ? 35 : 15) + (isPb ? 25 : 0) : 0
    const xpMultiplier = mechanics.comboEnabled ? mechanics.comboMultiplier.multiplier : 1.0
    const xpEarned = Math.round(rawXp * xpMultiplier)
    setUserXp((prev) => {
      const next = prev + xpEarned
      try {
        localStorage.setItem('typing_user_xp', String(next))
      } catch {
        /* ignore */
      }
      return next
    })
    if (metAccuracyGate) {
      setCompletedSessions((prev) => prev + 1)
    }

    // Nome da Lição / Módulo (texto personalizado do aluno tem prioridade)
    const lessonTitle =
      customTextInfo?.title || currentMaterial?.title || 'Manifesto — Por que existimos'
    const studentEmail = user?.email || 'aluno@conectinove.com'
    const studentName = user?.name || user?.username || studentEmail.split('@')[0]

    // Iniciar gravação honesta na coleção typing_sessions
    setSyncStatus('saving')
    setSyncError(null)

    try {
      const saveRes = await saveTypingSession({
        userId: user?.id,
        userEmail: studentEmail,
        userName: studentName,
        turma: 'CtOnline',
        programa: selectedCategory,
        modulo: selectedModule,
        licao: lessonTitle,
        materialId: selectedMaterialId,
        wpm: finalWpm,
        wpmPeak: finalPeak,
        accuracy: finalAccuracy,
        errors: totalErrors,
        correctChars: Math.max(0, finalTyped.length - totalErrors),
        totalChars: targetText.length,
        durationSeconds: effectiveSecs,
        completed: reason === 'concluido' && metAccuracyGate,
        speedTimeline,
        typedText: finalTyped,
        xpEarned,
        isPersonalBest: isPb,
        backspacesCount,
        lessonId: contextLessonId || undefined,
      })

      // FRENTE 4: atualiza o melhor resultado do aluno nos desafios de grupo ativos da turma
      // (o serviço só aceita sessões confiáveis: duration >= 5s && correct_chars > 0)
      if (user?.id && challengeTurma) {
        upsertGroupChallengeProgressAfterSession({
          turmaId: challengeTurma,
          userId: user.id,
          wpm: finalWpm,
          accuracy: finalAccuracy,
          durationSeconds: effectiveSecs,
          correctChars: Math.max(0, finalTyped.length - totalErrors),
        }).catch((gcErr) => console.warn('[TypingLab] Erro ao atualizar desafio de grupo:', gcErr))
      }

      setLastSavedRecord(saveRes.record)

      if (saveRes.savedToBackend) {
        setSyncStatus('saved')
        setSyncError(null)
      } else {
        setSyncStatus('unsynced')
        setSyncError(saveRes.error || 'Não sincronizado com a nuvem')
      }

      // Preparar payload para o modal de Preview e tela final
      setLastSavedSession({
        id: saveRes.record.id,
        dateStr: new Date().toLocaleDateString('pt-BR'),
        aluno: studentEmail,
        turma: 'CtOnline',
        programa: selectedCategory,
        modulo: selectedModule,
        licao: lessonTitle,
        wpm: finalWpm,
        wpmPeak: finalPeak,
        accuracy: finalAccuracy,
        errors: totalErrors,
        correctChars: Math.max(0, finalTyped.length - totalErrors),
        totalChars: targetText.length,
        durationSeconds: effectiveSecs,
        typedText: finalTyped,
        isPersonalBest: isPb,
        past10Sessions: pastSessions,
        xpEarned,
        backspacesCount,
        speedTimeline,
        reason,
      })

      if (reason !== 'tempo_esgotado' && !metAccuracyGate) {
        toast.warning(
          `Precisão abaixo de 75% (${finalAccuracy}%) — a atividade NÃO conta como concluída (sem XP). Revise o texto e tente de novo!`,
          { duration: 6000 },
        )
      } else if (reason === 'tempo_esgotado') {
        toast.info(`⏰ Tempo esgotado! (${sessionDurationSeconds}s). Resultado processado.`)
      } else if (isPb) {
        toast.success(`🎉 NOVO RECORDE PESSOAL: ${finalWpm} WPM! (+${xpEarned} XP)`)
      } else {
        toast.success(
          `Lição finalizada! WPM: ${finalWpm} · Precisão: ${finalAccuracy}% · +${xpEarned} XP`,
        )
      }

      // Comparação Meta vs Real: se o aluno atingiu a meta configurada em user_typing_goals, celebra com toast especial
      if (userGoal && userGoal.active) {
        const hitWpm = userGoal.targetWpm > 0 && finalWpm >= userGoal.targetWpm
        const hitAcc = userGoal.targetAccuracy > 0 && finalAccuracy >= userGoal.targetAccuracy
        if (hitWpm && hitAcc) {
          toast.success(
            `🎯 META CONQUISTADA! Você atingiu ${finalWpm} WPM com ${finalAccuracy}% de precisão! Parabéns! 🚀`,
            { duration: 5000 },
          )
        } else if (hitWpm) {
          toast.success(
            `🚀 META DE VELOCIDADE BATIDA! ${finalWpm} WPM atingidos (meta: ${userGoal.targetWpm} WPM)!`,
          )
        } else if (hitAcc && finalTyped.length >= 50) {
          toast.success(
            `🎯 META DE PRECISÃO BATIDA! ${finalAccuracy}% de acerto (meta: ${userGoal.targetAccuracy}%)!`,
          )
        }
      }

      // Avalia e concede badges de digitação imediatamente ("Digitador Veloz", "Mestre do Teclado", etc.)
      // Apenas quando o critério de 75% de precisão foi atingido.
      try {
        if (metAccuracyGate) {
          const newlyAwarded = await evaluateAndAwardBadges(
            {
              typing_sessions: (completedSessions || 0) + 1,
              xp_total: userXp + xpEarned,
            },
            user?.id,
          )
          if (newlyAwarded.length > 0) {
            newlyAwarded.forEach((badgeRec: any) => {
              const bName =
                badgeRec.expand?.badge?.nome || badgeRec.expand?.badge?.label || 'Nova Conquista'
              toast.success(`🏅 Badge Desbloqueado: ${bName}! Parabéns pela dedicação no Lab!`)
            })
          }
        }
      } catch (badgeErr) {
        console.warn('Erro ao avaliar badges pós-sessão:', badgeErr)
      }

      // FRENTE 2: Avaliação automática dos desafios semeados de digitação (Velocista, Maratona, Mira)
      if (user?.id) {
        try {
          const chResult = await evaluateTypingChallenges({
            userId: user.id,
            wpm: finalWpm,
            accuracy: finalAccuracy,
            durationSeconds: effectiveSecs,
          })

          if (chResult.completedCount > 0) {
            chResult.completedTitles.forEach((chTitle) => {
              toast.success(`🏆 DESAFIO CONCLUÍDO: ${chTitle}!`, {
                description: `Você cumpriu os requisitos e faturou XP no seu saldo! Parabéns! 🚀`,
              })
            })
            if (chResult.newXpEarned > 0) {
              setUserXp((prev) => prev + chResult.newXpEarned)
            }
          }
        } catch (chErr) {
          console.warn('[TypingLab] Erro ao avaliar desafios pós-sessão:', chErr)
        }
      }

      // FRENTE 4: Avalia e persiste as medalhas do lab em typing_badges (idempotente).
      // Critério de sessão confiável é recalculado pelo próprio serviço a partir das
      // sessões reais (>=5s e correct_chars > 0).
      if (user?.id) {
        try {
          const badgeResult = await evaluateAndPersistTypingBadges(user.id)
          badgeResult.newlyEarned.forEach((b) => {
            toast.success(`🥇 Medalha conquistada: ${b.title}! ${b.description}`)
          })
        } catch (tbErr) {
          console.warn('[TypingLab] Erro ao avaliar medalhas pós-sessão:', tbErr)
        }
      }

      // Atualiza metas e ranking
      refreshStats()
    } catch (saveErr: any) {
      console.error('Erro ao finalizar e salvar sessão de digitação:', saveErr)
      setSyncStatus('unsynced')
      setSyncError(saveErr?.message || 'Falha na gravação')
    }
  }

  // Ação de reenvio manual quando o status for "não sincronizado" (badge âmbar)
  const handleRetrySync = async () => {
    if (!lastSavedSession || isRetryingSync) return
    // Evita duplicar se já foi confirmado como salvo
    if (syncStatus === 'saved' && lastSavedRecord?.id) {
      toast.info('Esta sessão já está salva no banco de dados.')
      return
    }

    setIsRetryingSync(true)
    setSyncStatus('saving')

    try {
      const studentEmail = user?.email || 'aluno@conectinove.com'
      const studentName = user?.name || user?.username || studentEmail.split('@')[0]

      const res = await saveTypingSession({
        userId: user?.id,
        userEmail: studentEmail,
        userName: studentName,
        turma: lastSavedSession.turma,
        programa: lastSavedSession.programa,
        modulo: lastSavedSession.modulo,
        licao: lastSavedSession.licao,
        materialId: selectedMaterialId,
        wpm: lastSavedSession.wpm,
        wpmPeak: lastSavedSession.wpmPeak,
        accuracy: lastSavedSession.accuracy,
        errors: lastSavedSession.errors,
        correctChars: lastSavedSession.correctChars,
        totalChars: lastSavedSession.totalChars,
        durationSeconds: lastSavedSession.durationSeconds,
        completed: lastSavedSession.reason !== 'interrompido',
        speedTimeline: lastSavedSession.speedTimeline || speedTimeline,
        typedText: lastSavedSession.typedText,
        xpEarned: lastSavedSession.xpEarned || 35,
        isPersonalBest: lastSavedSession.isPersonalBest,
        backspacesCount: lastSavedSession.backspacesCount ?? backspacesCount,
      })

      setLastSavedRecord(res.record)
      if (res.savedToBackend) {
        setSyncStatus('saved')
        setSyncError(null)
        // Atualiza o id no lastSavedSession para consistência do preview
        setLastSavedSession((prev) => (prev ? { ...prev, id: res.record.id } : prev))
        toast.success('Sessão sincronizada com sucesso no banco de dados!')
        refreshStats()
      } else {
        setSyncStatus('unsynced')
        setSyncError(res.error || 'Falha ao sincronizar com o banco')
        toast.error('Ainda não foi possível gravar na nuvem. Verifique a conexão ou login.')
      }
    } catch (err: any) {
      setSyncStatus('unsynced')
      setSyncError(err?.message || 'Erro de rede')
      toast.error('Erro ao reenviar sessão.')
    } finally {
      setIsRetryingSync(false)
    }
  }

  // Tratar Digitação no textarea
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (isFinished || isPaused) return

    const val = e.target.value

    // Se a digitação começou sem contagem regressiva, ativa o cronômetro
    if (!isTypingActive && val.length > 0 && countdown === null) {
      setIsTypingActive(true)
      setStartTime(Date.now())
    }

    const lastIdx = val.length - 1
    if (lastIdx >= 0 && val.length > typedText.length) {
      const charTyped = val[lastIdx]
      const expectedChar = targetText[lastIdx]
      const isError = charTyped !== expectedChar

      setLastPhysicalKey(charTyped)
      setLastPhysicalIsError(isError)
      mechanics.registerKeystroke(charTyped, expectedChar, !isError)

      if (soundEnabled) {
        if (isError) {
          sounds.playError(soundVolume)
        } else {
          sounds.playKeypress(soundVolume)
        }
      }
    }

    setTypedText(val)

    if (isTimedMode) {
      // Modo por tempo: o texto nunca acaba — ao se aproximar do fim, anexa mais um bloco do mesmo texto.
      // A sessão só termina quando o cronômetro zera.
      const base = timedBaseRef.current
      if (base.length > 0 && targetText.length - val.length < 200) {
        const extra = (' ' + base).repeat(Math.max(1, Math.ceil(400 / (base.length + 1))))
        setTargetText((prev) => prev + extra)
      }
    } else if (val.length >= targetText.length && targetText.length > 0) {
      // Finalizar ao atingir a quantidade de caracteres
      handleFinishSession(val, 'concluido')
    }
  }

  // Tratar Backspace no textarea para contagem de penalidade e animação
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Backspace') {
      setBackspacesCount((prev) => prev + 1)
      setLastPhysicalKey('Backspace')
      setLastPhysicalIsError(false)
    }
  }

  // Exibição colorida caractere a caractere (treino normal, duas telas e Modo Foco)
  const renderCharDisplay = () => {
    return targetText.split('').map((char, index) => {
      let charClass = 'text-neutral-400 dark:text-neutral-600'
      const typedChar = typedText[index]

      if (index < typedText.length) {
        charClass =
          typedChar === char
            ? 'text-emerald-600 dark:text-emerald-400 font-medium'
            : 'text-red-500 bg-red-100 dark:bg-red-950/60 rounded px-0.5 font-bold'
      } else if (index === typedText.length) {
        charClass =
          'text-violet-700 dark:text-violet-300 font-bold underline decoration-violet-600 decoration-4 underline-offset-4 bg-violet-100/70 dark:bg-violet-950/70 rounded px-0.5 shadow-xs'
      }

      return (
        <span key={index} className={charClass}>
          {char}
        </span>
      )
    })
  }

  // DUAS TELAS: tipo de material conforme o documento importado
  const detectMaterialKind = (text: string): 'texto' | 'planilha' | 'canvas' => {
    const head = text.slice(0, 800)
    // Heurística: linhas com 2+ separadores ; ou tab indicam planilha
    if (/^[^\n]*[;\t][^\n]*[;\t]/m.test(head)) return 'planilha'
    return 'texto'
  }

  const buildSheetFromText = (text: string) => {
    const rows = text
      .replace(/\r/g, '')
      .split('\n')
      .filter((l) => l.trim().length > 0)
      .map((l) => l.split(/[;\t]/).map((c) => c.trim()))
    setSheetCells(rows.length > 0 ? rows : [Array.from({ length: 4 }, () => '')])
    setActiveCell({ r: 0, c: 0 })
  }

  // Texto personalizado: carrega o texto do aluno para TODOS os modos (inclusive
  // Corrida por tempo — timedBaseRef usa o texto dele) e limpa o modo por tempo
  // anterior, no mesmo comportamento de trocar de material / importar documento.
  const handleApplyCustomText = ({ title, text }: { title: string; text: string }) => {
    setIsTimedMode(false)
    setSessionDurationSeconds(60)
    timedBaseRef.current = text
    setCustomTextInfo({ title })
    setImportedDoc(null)
    setMaterialKind('texto')
    setTargetText(text)
    setSelectedMaterialId('')
    setSelectedCategory('Texto personalizado')
    setSelectedModule(title)
    setSelectedLevel('iniciante')
    setActiveTab('praticar')
    resetPractice()
    toast.success(`"${title}" carregado — treine no modo normal ou Corrida por tempo.`)
  }

  const handleImportedDoc = (doc: ImportedDocument) => {
    const kind = detectMaterialKind(doc.text)
    setIsTimedMode(false)
    setCustomTextInfo(null)
    setImportedDoc({ title: doc.title, text: doc.text })
    setMaterialKind(kind)
    setTargetText(doc.text)
    if (kind === 'planilha') buildSheetFromText(doc.text)
    setSplitMode(true)
    setFocusMode(false)
    resetPractice()
    toast.success(`"${doc.title}" aberto em duas telas — material: ${kind}.`)
  }

  // Grade de células (planilha): Tab avança de célula, Enter desce linha
  const handleCellChange = (r: number, c: number, val: string) => {
    setSheetCells((prev) =>
      prev.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? val : cell)) : row)),
    )
  }

  const handleCellKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, r: number, c: number) => {
    if (e.key !== 'Tab' && e.key !== 'Enter') return
    e.preventDefault()
    const cols = sheetCells[0]?.length || 1
    let nr = r
    let nc = c
    if (e.key === 'Enter') {
      nr = e.shiftKey ? r - 1 : r + 1
    } else {
      nc = e.shiftKey ? c - 1 : c + 1
      if (nc >= cols) {
        nc = 0
        nr = r + 1
      }
      if (nc < 0) {
        nc = cols - 1
        nr = r - 1
      }
    }
    if (nr < 0) nr = 0
    if (nr >= sheetCells.length) {
      setSheetCells((prev) => [...prev, Array.from({ length: cols }, () => '')])
    }
    setActiveCell({ r: nr, c: nc })
    setTimeout(() => {
      const el = document.getElementById(`sheet-cell-${nr}-${nc}`) as HTMLInputElement | null
      el?.focus()
    }, 0)
  }

  // Nos modos adaptativos (planilha/canvas) o textarea contínuo fica oculto
  const isAdaptiveField = splitMode && !!importedDoc && materialKind !== 'texto'

  // Formatação de Tempo (MM:SS)
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m}:${s < 10 ? '0' : ''}${s}`
  }

  // Carregamento com o skeleton padronizado do projeto
  if (isLoading) {
    return <LabSkeleton message="Carregando Lab de Digitação CtLabs..." />
  }

  // Visibilidade autenticada
  const requireAuth =
    labConfig?.config?.publicacao?.visibility === 'authenticated_only' ||
    labConfig?.config?.publicacao?.visibility === 'private' ||
    !user

  if (!isLoading && requireAuth && !user) {
    return (
      <div className="min-h-dvh bg-gradient-to-b from-neutral-950 via-neutral-900 to-neutral-950 text-white flex flex-col items-center justify-center p-6">
        <div className="max-w-xl w-full bg-neutral-900/90 border border-neutral-800 rounded-3xl p-8 md:p-10 space-y-8 shadow-2xl">
          <div className="space-y-3 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/30 text-violet-400 text-xs font-bold uppercase tracking-wider">
              <Keyboard className="w-3.5 h-3.5" />
              Laboratório Prático de Digitação
            </div>
            <h1 className="text-3xl md:text-4xl font-black tracking-tight text-white">
              {labConfig?.name || 'Lab de Digitação CtOnline'}
            </h1>
            <p className="text-sm md:text-base text-neutral-400 leading-relaxed">
              {labConfig?.description ||
                'Desenvolva fluência no teclado ABNT2 com prática orientada, medição de WPM em tempo real, teclado virtual com mapa de dedos e feedback instantâneo de precisão.'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-neutral-800/60 border border-neutral-700/60 rounded-2xl p-4">
              <div className="text-2xl font-black text-violet-400">ABNT2</div>
              <div className="text-[11px] text-neutral-400 mt-0.5">Teclado com Ç</div>
            </div>
            <div className="bg-neutral-800/60 border border-neutral-700/60 rounded-2xl p-4">
              <div className="text-2xl font-black text-emerald-400">WPM</div>
              <div className="text-[11px] text-neutral-400 mt-0.5">Medição em tempo real</div>
            </div>
            <div className="bg-neutral-800/60 border border-neutral-700/60 rounded-2xl p-4">
              <div className="text-2xl font-black text-pink-400">100%</div>
              <div className="text-[11px] text-neutral-400 mt-0.5">Foco em Precisão</div>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <Button
              asChild
              className="w-full bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl h-12 text-sm shadow-lg shadow-violet-600/30 gap-2"
            >
              <Link to={`/login?redirect=${encodeURIComponent('/typing-lab')}`}>
                <LogIn className="w-4 h-4" />
                Entrar para Praticar no Laboratório
              </Link>
            </Button>
            <p className="text-center text-xs text-neutral-500">
              Acesso exclusivo para alunos da plataforma.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className={`min-h-dvh bg-[#faf8ff] dark:bg-[#0f0e17] text-neutral-900 dark:text-neutral-100 flex flex-col ${isFullscreen ? 'p-0' : ''}`}
    >
      {/* Barra de Topo */}
      <header className="border-b border-neutral-200 dark:border-neutral-800 bg-white/90 dark:bg-neutral-900/90 backdrop-blur sticky top-0 z-30 px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/comunidade/sala-de-aula"
            className="flex items-center gap-2 text-xs font-bold text-neutral-600 hover:text-violet-600 transition"
          >
            <span className="w-6 h-6 rounded-lg bg-violet-100 text-violet-700 flex items-center justify-center font-black text-xs">
              M
            </span>
            <span>MudarCurso</span>
          </Link>
          <span className="text-neutral-300">/</span>
          <span className="text-xs font-semibold text-neutral-900 dark:text-white flex items-center gap-1.5">
            <Keyboard className="w-3.5 h-3.5 text-violet-600" />
            {labConfig?.name || 'Lab de Digitação CtOnline'}
          </span>
          <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px] font-bold">
            Online
          </Badge>
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-end">
          {/* Seletor rápido de tema/paleta do lab no Header */}
          <div className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-xl bg-neutral-100 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700">
            <Palette className="w-3 h-3 text-neutral-400 mr-1" />
            {LAB_PALETTES.map((pal) => (
              <button
                key={pal.id}
                type="button"
                onClick={() => applyLabColor(pal.hex)}
                className={`min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] p-1.5 flex items-center justify-center rounded-full transition-transform hover:scale-125 ${
                  activeColor === pal.hex
                    ? `ring-2 ring-offset-1 ${pal.ring} scale-110 shadow-xs`
                    : 'opacity-70 hover:opacity-100'
                }`}
                style={{ backgroundColor: pal.hex }}
                title={`Tema ${pal.label}`}
                aria-label={`Selecionar cor ${pal.label}`}
              />
            ))}
          </div>

          {/* Botão Galeria de Modelos */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowGalleryModal(true)}
            className="rounded-xl h-9 min-h-[44px] sm:min-h-[36px] text-xs font-bold gap-1.5 border-neutral-200"
          >
            <Layers className="w-3.5 h-3.5 text-neutral-500" />
            <span>Modelos</span>
          </Button>

          {/* Botão Salvar como Material */}
          <Button
            type="button"
            size="sm"
            onClick={() => setShowAdvancedEditorModal(true)}
            className="rounded-xl h-9 min-h-[44px] sm:min-h-[36px] text-xs font-bold gap-1.5 border border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100 dark:bg-violet-950/40 dark:text-violet-300"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Salvar como material</span>
          </Button>

          {/* Toggle Som */}
          <button
            type="button"
            onClick={() => {
              setSoundEnabled(!soundEnabled)
              toast.info(soundEnabled ? 'Sons desativados' : 'Sons ativados')
            }}
            className={`min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] p-2 rounded-xl text-xs font-bold border transition flex items-center justify-center ${
              soundEnabled
                ? 'bg-violet-50 text-violet-700 border-violet-200'
                : 'bg-neutral-100 text-neutral-400 border-neutral-200'
            }`}
            title="Efeitos sonoros"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Toggle Teclado */}
          <button
            type="button"
            onClick={() => setShowKeyboard(!showKeyboard)}
            className={`min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${
              showKeyboard
                ? 'bg-violet-50 text-violet-700 border-violet-200'
                : 'bg-neutral-100 text-neutral-400 border-neutral-200'
            }`}
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span>{showKeyboard ? 'Ocultar Teclado' : 'Mostrar Teclado'}</span>
          </button>

          {/* Tela cheia nativa */}
          <button
            type="button"
            onClick={toggleNativeFullscreen}
            className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-600 hover:text-neutral-900 text-xs transition hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center"
            title={isFullscreen ? 'Sair da tela cheia (Esc)' : 'Tela cheia'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4 text-violet-600" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>

          {/* Botão Certificados */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate('/comunidade/certificados')}
            className="rounded-xl h-9 min-h-[44px] sm:min-h-[36px] text-xs font-bold gap-1.5 border-neutral-200"
            title="Ver e emitir certificados"
          >
            <Award className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden md:inline">Certificados</span>
          </Button>

          {/* Botão Compartilhar */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              if (typeof navigator !== 'undefined' && navigator.clipboard) {
                navigator.clipboard.writeText(window.location.href)
                toast.success('Link do Lab de Digitação copiado!')
              }
            }}
            className="rounded-xl h-9 min-h-[44px] sm:min-h-[36px] text-xs font-bold gap-1.5 border-neutral-200"
            title="Compartilhar link do Lab"
          >
            <Share2 className="w-3.5 h-3.5 text-neutral-500" />
            <span className="hidden md:inline">Compartilhar</span>
          </Button>

          {/* Botão Plano IA */}
          <Button
            type="button"
            size="sm"
            onClick={() => setShowAdvancedEditorModal(true)}
            className="rounded-xl h-9 min-h-[44px] sm:min-h-[36px] text-xs font-extrabold gap-1.5 bg-gradient-to-r from-violet-600 to-pink-500 hover:from-violet-700 hover:to-pink-600 text-white shadow-xs"
            title="Gerar planos e materiais com IA no Editor Avançado"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Plano IA</span>
          </Button>

          {/* Link Portal */}
          <Link
            to="/comunidade/sala-de-aula"
            className="min-h-[44px] sm:min-h-[36px] flex items-center text-xs font-bold text-violet-600 hover:text-violet-700 px-3 py-1.5 rounded-xl border border-violet-200 hover:bg-violet-50 transition"
          >
            Portal
          </Link>
        </div>
      </header>
      {/* Layout Principal */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* 1. SIDEBAR ESQUERDA (3 Grupos padronizados: Praticar Digitação, Pedagógico e Admin Master) */}
        {!isFullscreen && (
          <LabSidebar
            isProfessor={isProfessor}
            isAdminMaster={isAdminMaster}
            activeTab={activeTab}
            onTabChange={(tab: string) => setActiveTab(tab as any)}
            onOpenAdvancedEdit={() => setShowMasterEditModal(true)}
            onOpenAiStudio={() => setShowAiStudioModal(true)}
            onOpenConfig={() => setShowConfigModal(true)}
            onOpenProgressReport={() => setShowProgressReportModal(true)}
          />
        )}

        {/* 2. ÁREA CENTRAL */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 flex flex-col space-y-6 overflow-y-auto">
          {/* Aba Início Rápido quando selecionada */}
          {activeTab === 'inicio_rapido' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveTab('praticar')}
                  className="text-xs font-bold gap-1.5 text-violet-600 hover:text-violet-700"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Voltar à Prática Livre</span>
                </Button>
                <Badge className="bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                  Início Rápido Ativo
                </Badge>
              </div>
              <LabQuickStartBlock
                completedLessons={quickStart.completedLessons}
                assessmentPassed={quickStart.assessmentPassed}
                loading={quickStart.loading}
                syncState={quickStart.syncState}
                onToggleLesson={quickStart.toggleLesson}
                onSubmitAssessment={quickStart.submitAssessment}
                onResetAssessment={quickStart.resetAssessment}
                attemptNumber={quickStart.attemptNumber}
                lastScore={quickStart.lastScore}
              />
            </div>
          )}

          {/* Aba Nivelamento quando selecionada */}
          {activeTab === 'nivelamento' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveTab('praticar')}
                  className="text-xs font-bold gap-1.5 text-violet-600 hover:text-violet-700"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Voltar à Prática Livre</span>
                </Button>
                <Badge className="bg-violet-100 dark:bg-violet-950/60 text-violet-800 dark:text-violet-300 text-[10px] font-bold">
                  3 Trilhas de Nivelamento
                </Badge>
              </div>
              <TypingLevelingTracksView
                userId={user?.id}
                onStartExercise={(exercise) => {
                  setTargetText(exercise.text)
                  setSelectedCategory(exercise.trackTitle || 'Nivelamento')
                  setSelectedModule(exercise.stageTitle || 'Etapa')
                  setActiveTab('praticar')
                  resetPractice()
                  toast.success(
                    `Exercício de nivelamento carregado: ${exercise.stageTitle || exercise.title}`,
                    {
                      description: `Meta mínima: ${exercise.minWpm || exercise.targetWpm} PPM e ${exercise.minAccuracy || exercise.targetAccuracy}% de precisão.`,
                    },
                  )
                }}
              />
            </div>
          )}

          {/* Aba Gestão de Textos (Admin Master / Professor) */}
          {activeTab === 'gestao_textos' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveTab('praticar')}
                  className={touchTarget + ' text-violet-600 hover:text-violet-700'}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Voltar à Prática Livre</span>
                </Button>
                <Badge className="bg-violet-100 dark:bg-violet-950/60 text-violet-800 dark:text-violet-300 text-[10px] font-bold">
                  Gestão de Conteúdo
                </Badge>
              </div>
              {canManageTypingTexts && (
                <TypingTextsAdminSection onTextsChanged={() => loadData()} />
              )}
            </div>
          )}

          {/* Aba Modo Corrida — mesma máquina de sessão da prática, com duração fixa de 60s */}
          {activeTab === 'corrida' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveTab('praticar')}
                  className={touchTarget + ' text-violet-600 hover:text-violet-700'}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Voltar à Prática Livre</span>
                </Button>
                <Badge className="bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                  Corrida
                </Badge>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-[20px] border border-amber-200 dark:border-amber-900/50 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/20 p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <Timer className="w-5 h-5 text-amber-600" />
                    <h3 className="text-base font-black text-neutral-900 dark:text-white">
                      Corrida cronometrada
                    </h3>
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    Escolha a duração. Um texto da biblioteca é carregado e o texto continua sendo
                    gerado enquanto você digita: você corre contra o relógio, com máxima distância e
                    precisão.
                  </p>
                  <div
                    className="flex flex-wrap gap-2"
                    role="group"
                    aria-label="Duração da corrida"
                  >
                    {[30, 60, 120].map((sec) => (
                      <Button
                        key={sec}
                        type="button"
                        size="sm"
                        variant={corridaDuration === sec ? 'default' : 'outline'}
                        aria-pressed={corridaDuration === sec}
                        onClick={() => setCorridaDuration(sec)}
                        className={touchTarget + ' font-black'}
                      >
                        {sec}s
                      </Button>
                    ))}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      const material =
                        materials.find((m) => m.id === selectedMaterialId) || materials[0]
                      if (!material && !customTextInfo) {
                        toast.error('Nenhum texto disponível. Crie um texto na Gestão de Textos.')
                        return
                      }
                      if (!material) {
                        toast.error('Nenhum texto da biblioteca selecionado.')
                        return
                      }
                      handleSelectMaterial(material.id)
                      setSessionDurationSeconds(corridaDuration)
                      timedBaseRef.current = material.content || ''
                      setIsTimedMode(true)
                      setActiveTab('praticar')
                      resetPractice()
                      toast.success(
                        `Corrida de ${corridaDuration}s preparada! Clique em Iniciar para largar.`,
                      )
                    }}
                    className="min-h-[44px] sm:min-h-[36px] rounded-xl text-xs font-black gap-1.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-xs"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Preparar corrida de {corridaDuration}s</span>
                  </Button>
                </div>
                <div className="rounded-[20px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <Gauge className="w-5 h-5 text-violet-600" />
                    <h3 className="text-base font-black text-neutral-900 dark:text-white">
                      Corrida Livre
                    </h3>
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    Usa a duração configurada do laboratório ({sessionDurationSeconds}s) e o texto
                    selecionado no seletor de materiais. Ideal para treinos com meta própria.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      if (!customTextInfo) {
                        toast.info('Abra "Texto personalizado" para carregar seu texto primeiro.')
                        return
                      }
                      setSessionDurationSeconds(corridaDuration)
                      timedBaseRef.current = targetText
                      setIsTimedMode(true)
                      setActiveTab('praticar')
                      resetPractice()
                      toast.success(
                        `Corrida de ${corridaDuration}s com seu texto preparada! Clique em Iniciar para largar.`,
                      )
                    }}
                    className="min-h-[44px] sm:min-h-[36px] rounded-xl text-xs font-black gap-1.5 bg-gradient-to-r from-violet-600 to-pink-500 hover:from-violet-700 hover:to-pink-600 text-white shadow-xs"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>
                      Correr {corridaDuration}s com
                      {customTextInfo ? ' ' + customTextInfo.title : ' seu texto'}
                    </span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const material =
                        materials.find((m) => m.id === selectedMaterialId) || materials[0]
                      if (!material && !customTextInfo) {
                        toast.error('Nenhum texto disponível. Crie um texto na Gestão de Textos.')
                        return
                      }
                      if (!material) {
                        toast.info(
                          customTextInfo
                            ? 'Sua corrida livre usa o texto personalizado já carregado.'
                            : 'Nenhum texto da biblioteca selecionado.',
                        )
                        return
                      }
                      handleSelectMaterial(material.id)
                      setActiveTab('praticar')
                      resetPractice()
                      toast.success(
                        `Corrida livre de ${sessionDurationSeconds}s preparada! Clique em Iniciar.`,
                      )
                    }}
                    className="min-h-[44px] sm:min-h-[36px] rounded-xl text-xs font-bold gap-1.5 border-violet-300 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Preparar corrida livre</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (!customTextInfo) {
                        setShowCustomTextModal(true)
                        toast.info('Cole ou escreva o seu texto para preparar a corrida livre.')
                        return
                      }
                      setSessionDurationSeconds(sessionDurationSeconds)
                      timedBaseRef.current = targetText
                      setIsTimedMode(true)
                      setActiveTab('praticar')
                      resetPractice()
                      toast.success(
                        `Corrida livre de ${sessionDurationSeconds}s com "${customTextInfo.title}" preparada! Clique em Iniciar.`,
                      )
                    }}
                    className="min-h-[44px] sm:min-h-[36px] rounded-xl text-xs font-bold gap-1.5 border-violet-300 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40"
                  >
                    <PenLine className="w-3.5 h-3.5" />
                    <span>Correr com texto personalizado</span>
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Aba Curso 30 Dias — plano diário gerado a partir dos materiais reais da biblioteca */}
          {activeTab === 'curso' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveTab('praticar')}
                  className={touchTarget + ' text-violet-600 hover:text-violet-700'}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Voltar à Prática Livre</span>
                </Button>
                <Badge className="bg-violet-100 dark:bg-violet-950/60 text-violet-800 dark:text-violet-300 text-[10px] font-bold">
                  Curso 30 Dias
                </Badge>
              </div>
              {materials.length === 0 ? (
                <EmptyState
                  title="Biblioteca sem textos ainda"
                  description="O plano de 30 dias é montado com os textos reais do laboratório. Assim que houver textos cadastrados, cada dia recebe um treino guiado."
                  action={
                    <Button
                      type="button"
                      size="sm"
                      onClick={() =>
                        setActiveTab(canManageTypingTexts ? 'gestao_textos' : 'nivelamento')
                      }
                      className="h-9 min-h-[44px] sm:min-h-[36px] rounded-xl text-xs font-bold gap-1.5"
                    >
                      {canManageTypingTexts ? 'Cadastrar textos' : 'Ver Nivelamento'}
                    </Button>
                  }
                />
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Plano de 30 dias montado com os {materials.length} texto(s) reais da biblioteca
                    — clique em um dia para carregar o treino.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                    {Array.from({ length: 30 }, (_, i) => {
                      const material = materials[i % materials.length]
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => {
                            handleSelectMaterial(material.id)
                            setActiveTab('praticar')
                            resetPractice()
                            toast.success(`Dia ${i + 1} carregado: ${material.title}`)
                          }}
                          className="text-left min-h-[44px] rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3 hover:border-violet-400 dark:hover:border-violet-600 transition focus-visible:ring-2 focus-visible:ring-violet-500"
                        >
                          <span className="text-[10px] font-black uppercase tracking-wide text-violet-600 dark:text-violet-400">
                            Dia {i + 1}
                          </span>
                          <p className="text-xs font-bold text-neutral-800 dark:text-neutral-200 truncate">
                            {material.title}
                          </p>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Aba Config. Teclado — ajustes ao vivo do motor de prática */}
          {activeTab === 'teclado' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveTab('praticar')}
                  className={touchTarget + ' text-violet-600 hover:text-violet-700'}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Voltar à Prática Livre</span>
                </Button>
                <Badge className="bg-violet-100 dark:bg-violet-950/60 text-violet-800 dark:text-violet-300 text-[10px] font-bold">
                  Config. Teclado
                </Badge>
              </div>
              <div className="rounded-[20px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 sm:p-6 space-y-5 max-w-2xl">
                <div className="flex items-center justify-between gap-4">
                  <Label htmlFor="lab-switch-keyboard" className="text-xs font-bold">
                    Teclado virtual visível
                  </Label>
                  <Switch
                    id="lab-switch-keyboard"
                    checked={showKeyboard}
                    onCheckedChange={setShowKeyboard}
                  />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <Label htmlFor="lab-switch-highlight" className="text-xs font-bold">
                    Destacar próxima tecla
                  </Label>
                  <Switch
                    id="lab-switch-highlight"
                    checked={highlightKey}
                    onCheckedChange={setHighlightKey}
                  />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <Label htmlFor="lab-switch-livewpm" className="text-xs font-bold">
                    WPM em tempo real
                  </Label>
                  <Switch
                    id="lab-switch-livewpm"
                    checked={liveWpmEnabled}
                    onCheckedChange={setLiveWpmEnabled}
                  />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <Label htmlFor="lab-switch-penalty" className="text-xs font-bold">
                    Penalidade de backspace
                  </Label>
                  <Switch
                    id="lab-switch-penalty"
                    checked={backspacePenaltyEnabled}
                    onCheckedChange={setBackspacePenaltyEnabled}
                  />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <Label htmlFor="lab-switch-sound" className="text-xs font-bold">
                    Som de digitação
                  </Label>
                  <Switch
                    id="lab-switch-sound"
                    checked={soundEnabled}
                    onCheckedChange={setSoundEnabled}
                  />
                </div>
                {soundEnabled && (
                  <div className="flex items-center gap-3">
                    <Label htmlFor="lab-volume" className="text-xs font-bold shrink-0">
                      Volume
                    </Label>
                    <input
                      id="lab-volume"
                      type="range"
                      min={0}
                      max={100}
                      value={soundVolume}
                      onChange={(e) => setSoundVolume(Number(e.target.value))}
                      className="flex-1 accent-violet-600"
                    />
                    <span className="text-xs font-bold text-neutral-500 w-8 text-right">
                      {soundVolume}%
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-2 pt-1 border-t border-neutral-100 dark:border-neutral-800">
                  <span className="text-xs font-bold shrink-0">Layout:</span>
                  {(['ABNT2', 'US'] as const).map((layout) => (
                    <Button
                      key={layout}
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-pressed={keyboardLayout === layout}
                      onClick={() => setKeyboardLayout(layout)}
                      className={
                        touchTarget +
                        (keyboardLayout === layout
                          ? ' border-violet-400 text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/40'
                          : '')
                      }
                    >
                      {layout}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* HERO / CABEÇALHO PADRÃO ADMIN MASTER */}
          <div className="rounded-[20px] border border-violet-100 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 sm:p-7 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-neutral-900 dark:text-white">
                    {customizationConfig?.hero_title || 'Lab de Digitação'}
                  </h1>
                  <Badge className="bg-gradient-to-r from-violet-600 to-pink-500 text-white font-extrabold text-[11px] px-2.5 py-0.5 rounded-full shadow-2xs border-0 tracking-wide uppercase">
                    {customizationConfig?.hero_badge || 'CtLabs'}
                  </Badge>
                  <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-900/60 px-2.5 py-0.5 rounded-full">
                    {keyboardLayout}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 max-w-2xl leading-relaxed">
                  {customizationConfig?.hero_description ||
                    'Transforme fluência no teclado em rendimento real. Prática orientada, medição precisa de WPM em tempo real e evolução contínua da sua digitação profissional.'}
                </p>
              </div>

              {isAdminMaster && (
                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setShowAiStudioModal(true)}
                    className="self-start sm:self-center min-h-[44px] h-10 px-4 rounded-xl text-xs font-black gap-2 bg-gradient-to-r from-violet-600 via-indigo-600 to-pink-500 hover:opacity-95 text-white shadow-md transition shrink-0"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
                    <span>Studio IA Master</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowMasterEditModal(true)}
                    className="self-start sm:self-center min-h-[44px] h-10 px-4 rounded-xl text-xs font-black gap-2 border-violet-200 dark:border-violet-900 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 shrink-0"
                  >
                    <Sliders className="w-4 h-4 text-violet-600" />
                    <span>Edição Avançada</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowConfigModal(true)}
                    className="self-start sm:self-center min-h-[44px] h-10 px-3.5 rounded-xl text-xs font-bold gap-2 border-neutral-300 dark:border-neutral-700 shrink-0"
                  >
                    <SlidersHorizontal className="w-4 h-4 text-neutral-500" />
                    <span>Configurações</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowSharedTemplates(true)}
                    className="self-start sm:self-center min-h-[44px] h-10 px-3.5 rounded-xl text-xs font-bold gap-2 border-violet-200 dark:border-violet-900 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 shrink-0"
                  >
                    <LayoutTemplate className="w-4 h-4 text-violet-600" />
                    <span>Modelos avançados</span>
                  </Button>
                </div>
              )}
            </div>

            {/* Grid de 4 Estatísticas do Aluno (Cards raio 20px, sombra suave, número grande, rótulo, ícone — 4 colunas desktop / 2x2 abaixo) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {/* Stat 1: Total XP */}
              <div className="rounded-[20px] border border-violet-100 dark:border-neutral-800 bg-violet-50/40 dark:bg-neutral-800/50 p-4 sm:p-5 shadow-xs flex flex-col justify-between transition hover:shadow-sm">
                <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400 mb-2">
                  <span className="text-xs font-bold tracking-tight">Total XP</span>
                  <div className="w-9 h-9 rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 flex items-center justify-center shadow-2xs">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                </div>
                <div className="space-y-0.5">
                  <div className="text-2xl sm:text-3xl font-black tracking-tight text-neutral-900 dark:text-white">
                    {userXp}
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {completedSessions} sessões concluídas ·{' '}
                    {dailyGoals?.sessionsCompletedToday ?? 0} hoje
                  </div>
                </div>
              </div>

              {/* Stat 2: Melhor Velocidade (PPM / WPM) */}
              <div className="rounded-[20px] border border-violet-100 dark:border-neutral-800 bg-violet-50/40 dark:bg-neutral-800/50 p-4 sm:p-5 shadow-xs flex flex-col justify-between transition hover:shadow-sm">
                <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400 mb-2">
                  <span className="text-xs font-bold tracking-tight">Melhor Velocidade</span>
                  <div className="w-9 h-9 rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 flex items-center justify-center shadow-2xs">
                    <Zap className="w-4 h-4" />
                  </div>
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl sm:text-3xl font-black tracking-tight text-neutral-900 dark:text-white">
                      {bestWpm}
                    </span>
                    <span className="text-xs font-bold text-neutral-500 uppercase">PPM / WPM</span>
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Pico da sessão: {peakWpm} WPM
                  </div>
                </div>
              </div>

              {/* Stat 3: Precisão */}
              <div className="rounded-[20px] border border-violet-100 dark:border-neutral-800 bg-violet-50/40 dark:bg-neutral-800/50 p-4 sm:p-5 shadow-xs flex flex-col justify-between transition hover:shadow-sm">
                <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400 mb-2">
                  <span className="text-xs font-bold tracking-tight">Precisão</span>
                  <div className="w-9 h-9 rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 flex items-center justify-center shadow-2xs">
                    <Target className="w-4 h-4" />
                  </div>
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl sm:text-3xl font-black tracking-tight text-emerald-600 dark:text-emerald-400">
                      {currentMetrics.accuracy}
                    </span>
                    <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                      %
                    </span>
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Mínimo recomendado: 90%
                  </div>
                </div>
              </div>

              {/* Stat 4: Ofensiva */}
              <div className="rounded-[20px] border border-violet-100 dark:border-neutral-800 bg-violet-50/40 dark:bg-neutral-800/50 p-4 sm:p-5 shadow-xs flex flex-col justify-between transition hover:shadow-sm">
                <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400 mb-2">
                  <span className="text-xs font-bold tracking-tight">Ofensiva</span>
                  <div className="w-9 h-9 rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300 flex items-center justify-center shadow-2xs">
                    <Flame className="w-4 h-4" />
                  </div>
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl sm:text-3xl font-black tracking-tight text-neutral-900 dark:text-white">
                      {dailyGoals?.currentStreakDays ?? 0}
                    </span>
                    <span className="text-xs font-bold text-neutral-500">dias seguidos</span>
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {userXp} XP acumulado no laboratório
                  </div>
                </div>
              </div>
            </div>

            {/* Progresso de nível: 0/100 XP por nível com XP real acumulado do banco */}
            <div className="rounded-2xl border border-violet-100 dark:border-neutral-800 bg-white dark:bg-neutral-800/50 p-4 flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-600 to-pink-500 text-white flex items-center justify-center font-black text-lg shrink-0 shadow-xs">
                {userLevel}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-black text-neutral-900 dark:text-white">
                    Progresso de nível — Nível {userLevel}
                  </span>
                  <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400 shrink-0">
                    {xpIntoLevel}/100 XP
                  </span>
                </div>
                <Progress value={xpIntoLevel} className="h-2.5" />
                <div className="text-[10px] text-neutral-400 mt-1">
                  Cada 100 XP sobe 1 nível. Total acumulado: {userXp} XP.
                </div>
              </div>
            </div>

            {/* Metas Semanais de Treino */}
            <div className="pt-2">
              <TypingWeeklyGoalCard
                userId={user?.id}
                onGoalMet={() => {
                  refreshStats()
                }}
              />
            </div>
          </div>

          {/* Linha 1 de Seleção: Programas, Módulos e Lições (Fiel à Captura 3) */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value)
                const firstOfCat = materials.find((m) => m.category === e.target.value)
                if (firstOfCat) handleSelectMaterial(firstOfCat.id)
              }}
              className="h-9 px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-bold text-neutral-800 dark:text-neutral-200"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={selectedModule}
              onChange={(e) => setSelectedModule(e.target.value)}
              className="h-9 px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-bold text-neutral-800 dark:text-neutral-200"
            >
              {modules.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            {/* TEXTO PERSONALIZADO: o aluno cola/escreve o próprio texto para treinar de imediato */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowCustomTextModal(true)}
              className={`h-9 rounded-xl text-xs font-bold gap-1.5 shadow-2xs ${
                customTextInfo
                  ? 'bg-violet-600 text-white border-violet-600 hover:bg-violet-700 dark:bg-violet-700 dark:text-white dark:hover:bg-violet-600'
                  : 'text-violet-700 border-violet-300 hover:bg-violet-50 dark:text-violet-300 dark:border-violet-700 dark:hover:bg-violet-950/40'
              }`}
              title="Praticar com um texto seu (colar ou escrever) — funciona em todos os modos"
            >
              <PenLine className="w-3.5 h-3.5" />
              <span>{customTextInfo ? customTextInfo.title : 'Texto personalizado'}</span>
            </Button>

            {filteredMaterials.length > 0 ? (
              <select
                value={selectedMaterialId}
                onChange={(e) => handleSelectMaterial(e.target.value)}
                className="h-9 px-3 max-w-xs truncate rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-bold text-neutral-800 dark:text-neutral-200"
              >
                {filteredMaterials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            ) : (
              <div
                className="h-9 px-3 flex items-center rounded-xl border border-dashed border-amber-300 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-300 font-medium"
                title="Crie um novo texto ou selecione outro módulo"
              >
                <span>Nenhum texto nesta categoria</span>
              </div>
            )}
          </div>

          {/* Linha 2 de Botões de Ação (Gerenciar Conteúdo, Editor Avançado, Salvar, Preview, Exportar, Copiar, Baixar) */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowContentManagerModal(true)}
                className="h-9 rounded-xl text-xs font-bold gap-1.5 text-violet-700 border-violet-300 bg-violet-50/70 hover:bg-violet-100 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-700 shadow-2xs"
                title="Gerenciar Trilhas, Módulos e Lições do Lab de Digitação"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-violet-600" />
                <span>+ Gerenciar Conteúdo</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowAdvancedEditorModal(true)}
                className="h-9 rounded-xl text-xs font-bold gap-1.5 bg-gradient-to-r from-violet-50 to-pink-50 text-violet-800 border-violet-300 hover:from-violet-100 hover:to-pink-100 shadow-2xs dark:from-violet-950/50 dark:to-pink-950/40 dark:text-violet-200 dark:border-violet-700"
                title="Abrir o Editor Avançado v2.0 com 11 Modelos Word e Ferramentas Completas"
              >
                <Sparkles className="w-3.5 h-3.5 text-violet-600 animate-pulse" />
                <span className="font-extrabold">Edição Avançada</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSaveProgress}
                className="h-9 rounded-xl text-xs font-bold gap-1.5 text-neutral-700 border-neutral-300 hover:bg-neutral-100 dark:text-neutral-200 dark:border-neutral-700 dark:hover:bg-neutral-800 shadow-2xs"
                title="Salvar progresso atual da digitação"
              >
                <Save className="w-3.5 h-3.5 text-violet-600" />
                <span>Salvar</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setLastSavedSession({
                    id: lastSavedRecord?.id,
                    dateStr: new Date().toLocaleDateString('pt-BR'),
                    aluno: user?.email || 'aluno@conectinove.com',
                    turma: 'CtOnline',
                    programa: selectedCategory,
                    modulo: selectedModule,
                    licao:
                      customTextInfo?.title ||
                      currentMaterial?.title ||
                      'Manifesto — Por que existimos',
                    wpm: currentMetrics.wpm,
                    wpmPeak: Math.max(peakWpm, currentMetrics.wpm),
                    accuracy: currentMetrics.accuracy,
                    errors: currentMetrics.errors,
                    correctChars: currentMetrics.correctChars,
                    totalChars: targetText.length,
                    durationSeconds: Math.max(1, elapsedSeconds),
                    typedText,
                    isPersonalBest: false,
                    past10Sessions: pastSessions,
                  })
                  setShowPreviewModal(true)
                }}
                className="h-9 rounded-xl text-xs font-bold gap-1.5 text-violet-700 border-violet-300 hover:bg-violet-50 dark:text-violet-300 dark:border-violet-700 dark:hover:bg-violet-950/40 shadow-2xs"
                title="Visualizar relatório e documento"
              >
                <Eye className="w-3.5 h-3.5 text-violet-600" />
                <span>Preview</span>
              </Button>

              {/* Botão Exportar — Destravado e 100% Funcional com indicador de progresso */}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExportDocument}
                className="h-9 rounded-xl text-xs font-bold gap-1.5 text-violet-700 border-violet-300 bg-white hover:bg-violet-50 dark:bg-neutral-800 dark:text-violet-300 dark:border-violet-700 dark:hover:bg-violet-950/40 shadow-2xs"
                title="Exportar documento e relatório de progresso"
              >
                <Eye className="w-3.5 h-3.5 text-violet-600" />
                <span>Exportar ({currentMetrics.progressPct}%)</span>
              </Button>

              {/* Cluster de Cópia e Download — Destravados e 100% Funcionais */}
              <div className="flex items-center gap-1 pl-1 border-l border-neutral-200 dark:border-neutral-700">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyDocument}
                  className="h-9 rounded-xl text-xs font-bold gap-1.5 text-violet-700 border-violet-300 bg-white hover:bg-violet-50 dark:bg-neutral-800 dark:text-violet-300 dark:border-violet-700 dark:hover:bg-violet-950/40 shadow-2xs"
                  title="Copiar texto do documento para a área de transferência"
                >
                  <Copy className="w-3.5 h-3.5 text-violet-600" />
                  <span>Copiar Documento</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleDownloadDocument('txt')}
                  className="h-9 rounded-xl text-xs font-bold gap-1.5 text-violet-700 border-violet-300 bg-white hover:bg-violet-50 dark:bg-neutral-800 dark:text-violet-300 dark:border-violet-700 dark:hover:bg-violet-950/40 shadow-2xs"
                  title="Baixar texto do documento (.txt)"
                >
                  <Download className="w-3.5 h-3.5 text-violet-600" />
                  <span>Baixar Documento</span>
                </Button>
              </div>
            </div>

            {/* Ações de Controle da Sessão (Contagem, Pausa, Reiniciar e Tela Cheia) */}
            <div className="flex items-center gap-1.5">
              {!isTypingActive && !isFinished && (
                <Button
                  type="button"
                  size="sm"
                  onClick={startCountdown}
                  className="h-9 rounded-xl text-xs font-bold gap-1.5 bg-violet-600 hover:bg-violet-700 text-white shadow-sm"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Iniciar (3-2-1)</span>
                </Button>
              )}

              {isTypingActive && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={togglePause}
                  className="h-9 rounded-xl text-xs font-bold gap-1.5 border-neutral-200"
                >
                  <Pause className="w-3.5 h-3.5 text-amber-500" />
                  <span>Pausar</span>
                </Button>
              )}

              {isPaused && (
                <Button
                  type="button"
                  size="sm"
                  onClick={togglePause}
                  className="h-9 rounded-xl text-xs font-bold gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Retomar</span>
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetPractice}
                className="h-9 rounded-xl text-xs font-bold gap-1.5 border-neutral-200"
                title="Reiniciar"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reiniciar</span>
              </Button>

              {/* Alternador de Modo Duas Janelas / Tela Dividida */}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={toggleSplitScreenMode}
                className={`min-h-[44px] sm:min-h-[36px] h-9 rounded-xl text-xs font-bold gap-1.5 transition ${
                  splitScreenMode
                    ? 'bg-gradient-to-r from-violet-600 to-pink-600 text-white border-transparent shadow-xs'
                    : 'border-neutral-200 text-neutral-700 dark:text-neutral-300 hover:border-violet-300'
                }`}
                title={
                  splitScreenMode
                    ? 'Voltar ao modo clássico de digitação'
                    : 'Ativar modo duas janelas: material para copiar ao lado da digitação'
                }
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span>{splitScreenMode ? 'Duas Janelas (Ativo)' : 'Duas Janelas'}</span>
              </Button>

              {/* Botão de Tela Cheia nativa no cluster de controle */}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={toggleNativeFullscreen}
                className={`min-h-[44px] sm:min-h-[36px] h-9 rounded-xl text-xs font-bold gap-1.5 border-neutral-200 ${
                  isFullscreen
                    ? 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40'
                    : ''
                }`}
                title={isFullscreen ? 'Sair da tela cheia (Esc)' : 'Tela cheia'}
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5 text-violet-600" />
                    <span className="hidden sm:inline">Minimizar</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Tela Cheia</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* CATÁLOGO DE PROGRAMAS E LIÇÕES */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h3 className="text-base sm:text-lg font-black tracking-tight text-neutral-900 dark:text-white flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-violet-600" />
                  <span>Programas e Lições de Prática</span>
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Escolha um programa ou selecione diretamente uma lição para praticar no
                  laboratório.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-neutral-500">
                <span className="inline-flex items-center gap-1 bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 px-2.5 py-1 rounded-full border border-violet-200 dark:border-violet-900/60">
                  <Sparkles className="w-3 h-3 text-violet-600" />
                  +35 XP por lição
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 px-2.5 py-1 rounded-full border border-amber-200 dark:border-amber-900/60">
                  <Trophy className="w-3 h-3 text-amber-600" />
                  +25 XP recorde WPM
                </span>
              </div>
            </div>

            {/* Grid de Programas (lab_programs) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {programs.length > 0
                ? programs.map((prog, idx) => {
                    const isSelected =
                      selectedModule === prog.name ||
                      selectedCategory === prog.name ||
                      (selectedModule === 'Manifesto & Movimento' && idx === 0)
                    const progMaterials = materials.filter(
                      (m) =>
                        m.program_name?.toLowerCase() === prog.name.toLowerCase() ||
                        m.category?.toLowerCase() === prog.name.toLowerCase(),
                    )
                    const totalMaterials = progMaterials.length || prog.lessons_count || 1
                    // Progresso real do aluno nas lições deste programa
                    const completedForProg = pastSessions.filter(
                      (s) =>
                        s.programa === prog.name ||
                        s.modulo === prog.name ||
                        progMaterials.some((pm) => pm.id === s.material_id || pm.title === s.licao),
                    ).length
                    const progPct = Math.min(
                      100,
                      Math.round((completedForProg / totalMaterials) * 100),
                    )
                    const isCompleted = progPct >= 100

                    return (
                      <div
                        key={prog.id}
                        onClick={() => {
                          setSelectedModule(prog.name)
                          const firstMat = progMaterials[0]
                          if (firstMat) {
                            handleSelectMaterial(firstMat.id)
                          }
                          toast.info(`Programa selecionado: ${prog.name}`)
                        }}
                        className={`group relative rounded-[20px] p-4 sm:p-5 flex flex-col justify-between cursor-pointer border transition-all duration-250 min-h-[160px] text-left select-none ${
                          isSelected
                            ? 'bg-gradient-to-br from-violet-500/10 via-white to-pink-500/10 dark:from-violet-950/40 dark:via-neutral-900 dark:to-pink-950/30 border-violet-400 dark:border-violet-600 shadow-[0_4px_20px_-2px_rgba(139,92,246,0.25)] -translate-y-1'
                            : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.05)] hover:shadow-[0_8px_24px_-4px_rgba(139,92,246,0.18)] hover:-translate-y-1 hover:border-violet-300 dark:hover:border-violet-700'
                        }`}
                        role="button"
                        tabIndex={0}
                        aria-label={`Selecionar programa ${prog.name}`}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            e.currentTarget.click()
                          }
                        }}
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <span className="w-7 h-7 rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 text-xs font-black flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <Badge
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                isCompleted
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200'
                                  : progPct > 0
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200'
                                    : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700'
                              }`}
                            >
                              {isCompleted
                                ? 'Concluído'
                                : progPct > 0
                                  ? 'Em andamento'
                                  : 'Disponível'}
                            </Badge>
                          </div>
                          <div>
                            <h4 className="text-sm font-black text-neutral-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors line-clamp-2">
                              {prog.name}
                            </h4>
                            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                              {prog.total_modules || 1} módulo(s) · {prog.lessons_count || 4}{' '}
                              exercícios
                            </p>
                          </div>
                        </div>

                        <div className="pt-3 space-y-1.5 mt-auto">
                          <div className="flex items-center justify-between text-[10px] font-bold">
                            <span className="text-neutral-500 dark:text-neutral-400">
                              Progresso
                            </span>
                            <span className="font-mono text-violet-600 dark:text-violet-400">
                              {progPct}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-violet-600 to-pink-500 rounded-full transition-all duration-500"
                              style={{ width: `${progPct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    )
                  })
                : [
                    { name: 'Linha Guia', mods: 4, lics: 16 },
                    { name: 'Linha Superior e Inferior', mods: 4, lics: 16 },
                    { name: 'Números e Símbolos ABNT2', mods: 3, lics: 12 },
                    { name: 'Aceleração & Resistência', mods: 5, lics: 20 },
                  ].map((p, idx) => {
                    const fallbackIsSelected = selectedModule === p.name
                    return (
                      <div
                        key={idx}
                        onClick={() => {
                          setSelectedModule(p.name)
                          toast.info(`Programa selecionado: ${p.name}`, {
                            description:
                              'Nenhuma lição cadastrada ainda — use "Gerenciar Conteúdo" para adicionar textos a este programa.',
                          })
                        }}
                        className={`group relative rounded-[20px] p-4 sm:p-5 flex flex-col justify-between cursor-pointer border transition-all duration-250 min-h-[160px] text-left select-none ${
                          fallbackIsSelected
                            ? 'bg-gradient-to-br from-violet-500/10 via-white to-pink-500/10 dark:from-violet-950/40 dark:via-neutral-900 dark:to-pink-950/30 border-violet-400 dark:border-violet-600 shadow-[0_4px_20px_-2px_rgba(139,92,246,0.25)] -translate-y-1'
                            : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.05)] hover:shadow-[0_8px_24px_-4px_rgba(139,92,246,0.18)] hover:-translate-y-1 hover:border-violet-300 dark:hover:border-violet-700'
                        }`}
                        role="button"
                        tabIndex={0}
                        aria-label={`Selecionar programa ${p.name}`}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            e.currentTarget.click()
                          }
                        }}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <span className="w-7 h-7 rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 text-xs font-black flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            {fallbackIsSelected && (
                              <Badge className="bg-violet-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 border-0">
                                Selecionado
                              </Badge>
                            )}
                          </div>
                          <h4
                            className={`text-sm font-black text-neutral-900 dark:text-white transition-colors line-clamp-2 ${
                              fallbackIsSelected
                                ? ''
                                : 'group-hover:text-violet-600 dark:group-hover:text-violet-400'
                            }`}
                          >
                            {p.name}
                          </h4>
                          <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                            {p.mods} módulos · {p.lics} exercícios
                          </p>
                        </div>
                        <div className="pt-3">
                          <div className="h-1.5 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-violet-600 to-pink-500 rounded-full transition-all duration-500"
                              style={{ width: `${(idx + 1) * 20}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    )
                  })}
            </div>

            {/* Grid de Lições Práticas (lab_practice_materials) */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  Lições Disponíveis ({filteredMaterials.length})
                </span>
                <span className="text-[11px] text-neutral-500">
                  Clique para carregar no teclado virtual
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredMaterials.map((mat) => {
                  const isCurrent = currentMaterial?.id === mat.id
                  const isUnlockedExport = currentMetrics.progressPct >= 70 && isCurrent
                  const matSessions = pastSessions.filter(
                    (s) => s.material_id === mat.id || s.licao === mat.title,
                  )
                  const hasDone = matSessions.length > 0
                  const bestMatWpm = hasDone ? Math.max(...matSessions.map((s) => s.wpm || 0)) : 0
                  const bestMatAcc = hasDone
                    ? Math.max(...matSessions.map((s) => s.accuracy || 0))
                    : 0

                  return (
                    <div
                      key={mat.id}
                      onClick={() => handleSelectMaterial(mat.id)}
                      className={`group relative rounded-[20px] p-4 flex flex-col justify-between cursor-pointer border transition-all duration-250 text-left select-none ${
                        isCurrent
                          ? 'bg-violet-50/70 dark:bg-violet-950/40 border-violet-400 dark:border-violet-600 shadow-[0_4px_20px_-2px_rgba(139,92,246,0.22)] -translate-y-0.5 ring-2 ring-violet-400/30 ring-offset-1'
                          : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.05)] hover:shadow-[0_8px_24px_-4px_rgba(139,92,246,0.18)] hover:-translate-y-0.5 hover:border-violet-300 dark:hover:border-violet-700'
                      }`}
                      role="button"
                      tabIndex={0}
                      aria-label={`Carregar lição ${mat.title}`}
                      onKeyDown={(e) => {
                        if (
                          (e.key === 'Enter' || e.key === ' ') &&
                          !(e.target as HTMLElement).closest('button')
                        ) {
                          e.preventDefault()
                          e.currentTarget.click()
                        }
                      }}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[10px] uppercase font-bold text-violet-600 dark:text-violet-400 tracking-wider">
                            {mat.program_name || mat.category || 'Lição'}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {hasDone ? (
                              <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full border-0">
                                Concluído
                              </Badge>
                            ) : isCurrent && currentMetrics.progressPct > 0 ? (
                              <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded-full border-0">
                                Em andamento
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="text-[10px] font-bold text-neutral-500 border-neutral-300 dark:border-neutral-700 px-2 py-0.5 rounded-full"
                              >
                                {mat.level || 'iniciante'}
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div>
                          <h5 className="text-sm font-black text-neutral-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors line-clamp-1">
                            {mat.title}
                          </h5>
                          <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2 mt-1 leading-relaxed font-mono">
                            {mat.content}
                          </p>
                        </div>
                      </div>

                      <div className="pt-3 mt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 text-[11px] text-neutral-500">
                          <span title="Meta de WPM">
                            Min:{' '}
                            <strong className="text-neutral-800 dark:text-neutral-200">
                              {mat.min_wpm || 20} WPM
                            </strong>
                          </span>
                          <span title="Precisão mínima recomendada">
                            Precisão:{' '}
                            <strong className="text-neutral-800 dark:text-neutral-200">
                              {mat.min_accuracy || 90}%
                            </strong>
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isCurrent ? (
                            <span className="text-[11px] font-extrabold text-violet-600 dark:text-violet-400 flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-violet-600 animate-ping inline-block" />
                              Ativa
                            </span>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectMaterial(mat.id)
                              }}
                              className="h-11 px-3 text-xs font-bold text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-950/60 rounded-xl"
                            >
                              <span>Praticar</span>
                              <ArrowRight className="w-3.5 h-3.5 ml-1" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* SE A SESSÃO FOI FINALIZADA: TELA FINAL PÓS-SESSÃO COM MÉTRICAS E BADGE HONESTO */}
          {isFinished && lastSavedSession ? (
            <div className="space-y-6">
              <LabSessionResultScreen
                session={{
                  id: lastSavedSession.id,
                  dateStr: lastSavedSession.dateStr,
                  aluno: lastSavedSession.aluno,
                  turma: lastSavedSession.turma,
                  programa: lastSavedSession.programa,
                  modulo: lastSavedSession.modulo,
                  licao: lastSavedSession.licao,
                  wpm: lastSavedSession.wpm,
                  wpmPeak: lastSavedSession.wpmPeak,
                  accuracy: lastSavedSession.accuracy,
                  errors: lastSavedSession.errors,
                  correctChars: lastSavedSession.correctChars,
                  totalChars: lastSavedSession.totalChars,
                  durationSeconds: lastSavedSession.durationSeconds,
                  typedText: lastSavedSession.typedText,
                  isPersonalBest: lastSavedSession.isPersonalBest,
                  xpEarned: lastSavedSession.xpEarned || 35,
                  backspacesCount: lastSavedSession.backspacesCount ?? backspacesCount,
                  speedTimeline: lastSavedSession.speedTimeline || speedTimeline,
                  reason: lastSavedSession.reason || 'concluido',
                }}
                syncStatus={syncStatus}
                syncError={syncError}
                isRetryingSync={isRetryingSync}
                lastSavedRecord={lastSavedRecord}
                userXp={userXp}
                bestWpm={bestWpm}
                streakDays={dailyGoals?.currentStreakDays ?? 0}
                achillesHeelEnabled={mechanics.achillesHeelEnabled}
                onRetrySync={handleRetrySync}
                onNewSession={resetPractice}
                onOpenPreview={() => setShowPreviewModal(true)}
                hasNextLesson={(() => {
                  const curIdx = materials.findIndex((m) => m.id === selectedMaterialId)
                  return curIdx >= 0 && curIdx < materials.length - 1
                })()}
                nextLessonTitle={(() => {
                  const curIdx = materials.findIndex((m) => m.id === selectedMaterialId)
                  if (curIdx >= 0 && curIdx < materials.length - 1) {
                    return materials[curIdx + 1]?.title
                  }
                  return undefined
                })()}
                onNextLesson={() => {
                  const curIdx = materials.findIndex((m) => m.id === selectedMaterialId)
                  if (curIdx >= 0 && curIdx < materials.length - 1) {
                    const nextMat = materials[curIdx + 1]
                    handleSelectMaterial(nextMat.id)
                    resetPractice()
                    toast.success(`Carregando lição: ${nextMat.title}`)
                  }
                }}
              />

              {/* PAINEL DE FEEDBACK AVANÇADO DA IA PARA QUALQUER ALUNO LOGADO */}
              <SessionAiFeedbackPanel
                sessionData={{
                  wpm: lastSavedSession.wpm,
                  accuracy: lastSavedSession.accuracy,
                  errors: lastSavedSession.errors,
                  durationSeconds: lastSavedSession.durationSeconds,
                  totalChars: lastSavedSession.totalChars,
                  correctChars: lastSavedSession.correctChars,
                  targetText: targetText,
                  typedText: lastSavedSession.typedText,
                  backspacesCount: lastSavedSession.backspacesCount ?? backspacesCount,
                  lessonTitle: lastSavedSession.licao || currentMaterial?.title || 'Exercício',
                  category: selectedCategory,
                }}
                isAdminMaster={isAdminMaster}
                onPracticeDrill={(drillText, drillTitle) => {
                  setTargetText(drillText)
                  setSelectedCategory('Reforço da IA')
                  setSelectedModule(drillTitle)
                  resetPractice()
                  toast.success(`Micro-exercício carregado: ${drillTitle}`, {
                    description: 'Pratique com foco na eliminação das teclas problemáticas!',
                  })
                }}
              />
            </div>
          ) : (
            <>
              {/* HUD DOS MECÂNICOS NA TELA DE TREINO (Combo, Vidas, Metrônomo, Pressão) */}
              <LabMechanicsHud
                streak={mechanics.streak}
                comboMultiplier={mechanics.comboMultiplier}
                comboMultiplierEnabled={mechanics.comboEnabled}
                heartsRemaining={mechanics.heartsRemaining}
                maxHearts={mechanics.maxHearts}
                heartsEnabled={mechanics.heartsEnabled}
                rhythmEnabled={mechanics.rhythmEnabled}
                targetBpm={mechanics.targetBpm}
                currentWpm={currentMetrics.wpm}
                zombiePressureEnabled={mechanics.zombiePressureEnabled}
                pressurePct={mechanics.pressurePct}
                recentMistakesCount={mechanics.recentMistakesCount}
                isGameOver={mechanics.isGameOver}
              />

              {/* Breadcrumb e Info do Exercício */}
              <div className="space-y-0.5 pt-2">
                <div className="text-xs font-bold text-violet-700 dark:text-violet-400 flex items-center gap-1.5">
                  <span>
                    {customTextInfo?.title ||
                      currentMaterial?.title ||
                      'Manifesto — Por que existimos'}
                  </span>
                  <span className="text-neutral-400 font-normal">
                    {selectedCategory} › {selectedModule}
                  </span>
                </div>
                <p className="text-[11px] text-neutral-500">
                  Texto do exercício — não copiável · foco na precisão
                </p>
              </div>

              {/* ÁREA DE PRÁTICA: MODO CLÁSSICO vs MODO DUAS JANELAS (SPLIT SCREEN) */}
              {splitScreenMode ? (
                /* MODO DUAS JANELAS: Painel esquerdo/topo com Material de Referência + Painel direito/baixo com Digitação */
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
                  {/* JANELA 1: MATERIAL DE REFERÊNCIA (Texto-fonte legível com auto-scroll suave e destaque do cursor) */}
                  <div
                    className={`rounded-3xl bg-white dark:bg-neutral-900 border-2 border-violet-200 dark:border-neutral-800 shadow-sm flex flex-col transition-all overflow-hidden ${
                      referencePanelCollapsed
                        ? 'max-h-14 sm:max-h-16'
                        : 'min-h-[280px] lg:min-h-[360px]'
                    }`}
                  >
                    {/* Header da Janela de Referência */}
                    <div className="px-5 py-3 border-b border-neutral-100 dark:border-neutral-800 bg-violet-50/50 dark:bg-violet-950/20 flex items-center justify-between shrink-0">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-xl bg-violet-600 text-white flex items-center justify-center text-xs font-black shadow-2xs">
                          1
                        </span>
                        <div>
                          <h4 className="text-xs font-extrabold text-neutral-900 dark:text-white flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5 text-violet-600" />
                            <span>Material de Referência (Copiar)</span>
                          </h4>
                          <p className="text-[10px] text-neutral-400">
                            {targetText.length} caracteres · Acompanha a leitura
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        {/* Botão de colapsar no mobile */}
                        <button
                          type="button"
                          onClick={() => setReferencePanelCollapsed((c) => !c)}
                          className="min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] p-1.5 text-neutral-400 hover:text-violet-600 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 transition flex items-center justify-center"
                          title={
                            referencePanelCollapsed ? 'Expandir material' : 'Recolher material'
                          }
                          aria-label="Expandir ou recolher material de referência"
                        >
                          {referencePanelCollapsed ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronUp className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Conteúdo do Material com Cursor de Leitura Ativo — Proteção contra Cópia Ativada */}
                    {!referencePanelCollapsed && (
                      <div
                        ref={referenceContainerRef}
                        onCopy={(e) => {
                          e.preventDefault()
                          toast.warning(
                            'Proteção ativa: a cópia do texto de prática está bloqueada.',
                            {
                              description:
                                'Pratique a digitação no teclado para desenvolver fluência.',
                            },
                          )
                        }}
                        onCut={(e) => e.preventDefault()}
                        onContextMenu={(e) => e.preventDefault()}
                        onDragStart={(e) => e.preventDefault()}
                        style={{
                          userSelect: 'none',
                          WebkitUserSelect: 'none',
                          MozUserSelect: 'none',
                          msUserSelect: 'none',
                        }}
                        className="p-6 overflow-y-auto flex-1 text-base md:text-lg leading-relaxed font-sans text-neutral-800 dark:text-neutral-200 select-none tracking-normal max-h-[380px] lg:max-h-[440px] space-y-1 relative"
                      >
                        {targetText.split('').map((char, index) => {
                          const isPast = index < typedText.length
                          const isCurrent = index === typedText.length

                          if (isCurrent) {
                            return (
                              <span
                                key={index}
                                ref={currentRefCharSpanRef}
                                className="bg-violet-600 text-white font-bold px-1 py-0.5 rounded shadow-sm ring-2 ring-violet-300 dark:ring-violet-700 animate-pulse inline-block"
                              >
                                {char === ' ' ? '␣' : char}
                              </span>
                            )
                          }

                          if (isPast) {
                            return (
                              <span
                                key={index}
                                className="text-neutral-400 dark:text-neutral-500 line-through opacity-80"
                              >
                                {char}
                              </span>
                            )
                          }

                          return (
                            <span key={index} className="text-neutral-900 dark:text-neutral-100">
                              {char}
                            </span>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  {/* JANELA 2: DIGITAÇÃO (Campo interativo com WPM, precisão e métricas no topo do pane) */}
                  <div
                    onClick={() => {
                      if (!isPaused && countdown === null) {
                        inputRef.current?.focus()
                      }
                    }}
                    className="relative p-6 sm:p-7 rounded-3xl bg-white dark:bg-neutral-900 border-2 border-violet-400 dark:border-violet-600 shadow-md min-h-[280px] lg:min-h-[360px] flex flex-col justify-between cursor-text transition overflow-hidden ring-1 ring-violet-300/40"
                  >
                    {/* Header da Janela de Digitação com Mini-Métricas */}
                    <div className="flex items-center justify-between pb-3 mb-2 border-b border-neutral-100 dark:border-neutral-800 shrink-0">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-violet-600 to-pink-600 text-white flex items-center justify-center text-xs font-black shadow-2xs">
                          2
                        </span>
                        <div>
                          <h4 className="text-xs font-extrabold text-neutral-900 dark:text-white flex items-center gap-1.5">
                            <PenTool className="w-3.5 h-3.5 text-violet-600" />
                            <span>Sua Digitação em Tempo Real</span>
                          </h4>
                          <p className="text-[10px] text-neutral-400">
                            {typedText.length}/{targetText.length} caracteres digitados
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="px-2.5 py-1 rounded-xl bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-900/60 flex items-center gap-1.5 text-xs font-black text-violet-700 dark:text-violet-300">
                          <Zap className="w-3.5 h-3.5 text-violet-600" />
                          <span>{currentMetrics.wpm} WPM</span>
                        </div>

                        <div className="px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/60 flex items-center gap-1.5 text-xs font-black text-emerald-700 dark:text-emerald-300">
                          <Target className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{currentMetrics.accuracy}%</span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            resetPractice()
                          }}
                          className="min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] text-neutral-400 hover:text-violet-600 p-1.5 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 transition flex items-center justify-center"
                          title="Recomeçar exercício"
                          aria-label="Recomeçar exercício"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Overlay da Contagem Regressiva 3-2-1 */}
                    {countdown !== null && (
                      <div className="absolute inset-0 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm z-20 flex flex-col items-center justify-center space-y-2 animate-in fade-in duration-150">
                        <span className="text-xs uppercase font-extrabold tracking-widest text-violet-600">
                          Prepare-se!
                        </span>
                        <span className="text-6xl md:text-7xl font-black text-violet-600 animate-pulse">
                          {countdown === 0 ? 'VAI!' : countdown}
                        </span>
                        <span className="text-xs text-neutral-500">
                          Posicione os dedos na Linha Guia (ASDF / JKLÇ)
                        </span>
                      </div>
                    )}

                    {/* Overlay de Pausa */}
                    {isPaused && (
                      <div className="absolute inset-0 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm z-20 flex flex-col items-center justify-center space-y-3">
                        <span className="text-2xl font-black text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                          <Pause className="w-6 h-6 text-amber-500" />
                          Sessão Pausada
                        </span>
                        <p className="text-xs text-neutral-500 max-w-xs text-center">
                          O cronômetro está congelado. Respire fundo e retome a prática.
                        </p>
                        <Button
                          type="button"
                          onClick={togglePause}
                          className="bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl h-10 px-5 text-xs gap-1.5 shadow-md"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>Retomar Digitação</span>
                        </Button>
                      </div>
                    )}

                    {/* Texto da Digitação com Caracteres Coloridos */}
                    <div className="text-lg md:text-xl font-mono leading-relaxed select-none tracking-wide text-neutral-700 dark:text-neutral-300 flex-1 overflow-y-auto max-h-[300px] py-2">
                      {targetText.split('').map((char, index) => {
                        let charClass = 'text-neutral-300 dark:text-neutral-650 opacity-60'
                        const typedChar = typedText[index]

                        if (index < typedText.length) {
                          if (typedChar === char) {
                            charClass = 'text-emerald-600 dark:text-emerald-400 font-medium'
                          } else {
                            charClass =
                              'text-red-500 bg-red-100 dark:bg-red-950/60 rounded px-0.5 font-bold'
                          }
                        } else if (index === typedText.length) {
                          charClass =
                            'text-violet-700 dark:text-violet-300 font-bold underline decoration-violet-600 decoration-4 underline-offset-4 bg-violet-100/70 dark:bg-violet-950/70 rounded px-0.5 shadow-xs'
                        }

                        return (
                          <span key={index} className={charClass}>
                            {char}
                          </span>
                        )
                      })}
                    </div>

                    {/* Barra de Progresso no rodapé da janela de digitação */}
                    <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 space-y-1 shrink-0">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="text-neutral-500">Progresso do Exercício</span>
                        <span className="text-violet-600 font-mono">
                          {currentMetrics.progressPct}%
                        </span>
                      </div>
                      <Progress
                        value={currentMetrics.progressPct}
                        className="h-1.5 bg-neutral-100 dark:bg-neutral-800"
                      />
                    </div>

                    {/* Textarea invisível para captura contínua */}
                    <textarea
                      ref={inputRef}
                      value={typedText}
                      onChange={handleInputChange}
                      onKeyDown={handleKeyDown}
                      rows={1}
                      autoFocus
                      disabled={isPaused || countdown !== null || isFinished}
                      className="opacity-0 absolute inset-0 cursor-text resize-none"
                      aria-label="Área de digitação do exercício"
                    />
                  </div>
                </div>
              ) : (
                /* MODO CLÁSSICO: Card Único com Contagem Regressiva e Sublinhado do Cursor */
                <div
                  onClick={() => {
                    if (!isPaused && countdown === null) {
                      inputRef.current?.focus()
                    }
                  }}
                  className="relative p-8 md:p-10 rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-800 shadow-sm min-h-[200px] flex flex-col justify-between cursor-text transition hover:border-violet-300 overflow-hidden"
                >
                  {/* Overlay da Contagem Regressiva 3-2-1 */}
                  {countdown !== null && (
                    <div className="absolute inset-0 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm z-20 flex flex-col items-center justify-center space-y-2 animate-in fade-in duration-150">
                      <span className="text-xs uppercase font-extrabold tracking-widest text-violet-600">
                        Prepare-se!
                      </span>
                      <span className="text-6xl md:text-7xl font-black text-violet-600 animate-pulse">
                        {countdown === 0 ? 'VAI!' : countdown}
                      </span>
                      <span className="text-xs text-neutral-500">
                        Posicione os dedos na Linha Guia (ASDF / JKLÇ)
                      </span>
                    </div>
                  )}

                  {/* Overlay de Pausa */}
                  {isPaused && (
                    <div className="absolute inset-0 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm z-20 flex flex-col items-center justify-center space-y-3">
                      <span className="text-2xl font-black text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                        <Pause className="w-6 h-6 text-amber-500" />
                        Sessão Pausada
                      </span>
                      <p className="text-xs text-neutral-500 max-w-xs text-center">
                        O cronômetro está congelado. Respire fundo e retome a prática.
                      </p>
                      <Button
                        type="button"
                        onClick={togglePause}
                        className="bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl h-10 px-5 text-xs gap-1.5 shadow-md"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Retomar Digitação</span>
                      </Button>
                    </div>
                  )}

                  {/* DUAS TELAS: documento à esquerda, campo adaptativo à direita */}
                  {splitMode && importedDoc ? (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 max-h-[440px] overflow-auto">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-3 border-b border-neutral-100 dark:border-neutral-800">
                          <span className="text-xs font-black text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                            <span className="truncate max-w-[180px]">{importedDoc.title}</span>
                          </span>
                          <div
                            className="flex items-center gap-1"
                            role="group"
                            aria-label="Tipo de material"
                          >
                            {(['texto', 'planilha', 'canvas'] as const).map((k) => (
                              <button
                                key={k}
                                type="button"
                                onClick={() => {
                                  setMaterialKind(k)
                                  if (k === 'planilha') buildSheetFromText(importedDoc.text)
                                }}
                                aria-pressed={materialKind === k}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase transition ${
                                  materialKind === k
                                    ? 'bg-violet-600 text-white'
                                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                                }`}
                              >
                                {k}
                              </button>
                            ))}
                          </div>
                        </div>
                        <pre className="whitespace-pre-wrap font-mono text-[13px] leading-relaxed text-neutral-700 dark:text-neutral-300 m-0">
                          {importedDoc.text}
                        </pre>
                      </div>

                      <div className="space-y-2 min-w-0">
                        {materialKind === 'planilha' ? (
                          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-auto max-h-[440px]">
                            <table className="w-full border-collapse text-xs">
                              <tbody>
                                {sheetCells.map((row, r) => (
                                  <tr key={r}>
                                    {row.map((cell, c) => (
                                      <td
                                        key={c}
                                        className={`border border-neutral-200 dark:border-neutral-800 p-0 ${
                                          activeCell.r === r && activeCell.c === c
                                            ? 'ring-2 ring-violet-500 ring-inset'
                                            : ''
                                        }`}
                                      >
                                        <input
                                          id={`sheet-cell-${r}-${c}`}
                                          value={cell}
                                          onChange={(e) => handleCellChange(r, c, e.target.value)}
                                          onKeyDown={(e) => handleCellKeyDown(e, r, c)}
                                          onFocus={() => setActiveCell({ r, c })}
                                          onClick={() => setActiveCell({ r, c })}
                                          aria-label={`Célula linha ${r + 1}, coluna ${c + 1}`}
                                          inputMode="text"
                                          autoComplete="off"
                                          className="w-full min-w-[96px] h-8 px-2 bg-transparent outline-none font-mono text-[12px]"
                                        />
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                            <p className="px-3 py-2 text-[10px] text-neutral-500">
                              Tab avança de célula · Enter desce linha · Shift inverte o sentido
                            </p>
                          </div>
                        ) : materialKind === 'canvas' ? (
                          <div className="space-y-1.5">
                            <label
                              htmlFor="canvas-free-area"
                              className="text-[11px] font-bold text-neutral-500 dark:text-neutral-400"
                            >
                              Área livre de desenho/escrita (sem correção automática)
                            </label>
                            <textarea
                              id="canvas-free-area"
                              value={canvasText}
                              onChange={(e) => setCanvasText(e.target.value)}
                              rows={12}
                              className="w-full rounded-2xl border border-dashed border-violet-300 dark:border-violet-700 bg-violet-50/40 dark:bg-violet-950/20 p-4 font-mono text-sm resize-y outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                              aria-label="Área livre do material canvas"
                            />
                          </div>
                        ) : (
                          <div className="text-lg md:text-xl font-mono leading-relaxed tracking-wide whitespace-pre-wrap text-neutral-700 dark:text-neutral-300">
                            {renderCharDisplay()}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div
                      onCopy={(e) => {
                        e.preventDefault()
                        toast.warning('Proteção ativa: a cópia do texto de prática está bloqueada.')
                      }}
                      onCut={(e) => e.preventDefault()}
                      onContextMenu={(e) => e.preventDefault()}
                      onDragStart={(e) => e.preventDefault()}
                      style={{
                        userSelect: 'none',
                        WebkitUserSelect: 'none',
                        MozUserSelect: 'none',
                        msUserSelect: 'none',
                      }}
                      className="text-xl md:text-2xl font-mono leading-relaxed select-none tracking-wide text-neutral-700 dark:text-neutral-300"
                    >
                      {renderCharDisplay()}
                    </div>
                  )}

                  {/* Textarea invisível para captura contínua (oculto nos modos adaptativos planilha/canvas) */}
                  {!isAdaptiveField && (
                    <textarea
                      ref={inputRef}
                      value={typedText}
                      onChange={handleInputChange}
                      onKeyDown={handleKeyDown}
                      rows={1}
                      autoFocus
                      disabled={isPaused || countdown !== null || isFinished}
                      className="opacity-0 absolute inset-0 cursor-text resize-none"
                      aria-label="Área de digitação do exercício"
                    />
                  )}

                  {/* Ações: Modo Foco e Importar documento (duas telas) */}
                  <div className="absolute top-4 right-16 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setFocusMode(true)
                        setTimeout(() => inputRef.current?.focus(), 80)
                      }}
                      className="min-h-[36px] px-2.5 text-neutral-400 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-950/40 p-2 rounded-xl transition flex items-center gap-1.5"
                      title="Modo Foco (Esc sai)"
                      aria-label="Ativar Modo Foco"
                    >
                      <Focus className="w-5 h-5" />
                      <span className="hidden md:inline text-[11px] font-bold">Modo Foco</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setImportModalOpen(true)
                      }}
                      className="min-h-[36px] px-2.5 text-neutral-400 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-950/40 p-2 rounded-xl transition flex items-center gap-1.5"
                      title="Importar documento para treinar em duas telas"
                      aria-label="Importar documento para treinar em duas telas"
                    >
                      <FileUp className="w-5 h-5" />
                      <span className="hidden md:inline text-[11px] font-bold">
                        {importedDoc ? 'Duas telas' : 'Importar documento'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setShowCustomTextModal(true)
                      }}
                      className="min-h-[36px] px-2.5 text-neutral-400 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-950/40 p-2 rounded-xl transition flex items-center gap-1.5"
                      title="Praticar com um texto personalizado seu"
                      aria-label="Praticar com um texto personalizado seu"
                    >
                      <PenLine className="w-5 h-5" />
                      <span className="hidden md:inline text-[11px] font-bold">Meu texto</span>
                    </button>
                  </div>

                  {/* Botão de reset no canto superior direito */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      resetPractice()
                    }}
                    className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] absolute top-4 right-4 text-neutral-400 hover:text-violet-600 p-2 rounded-xl transition flex items-center justify-center"
                    title="Recomeçar exercício"
                    aria-label="Recomeçar exercício"
                  >
                    <RotateCcw className="w-5 h-5" />
                  </button>
                </div>
              )}

              {/* MODO FOCO: overlay de digitação limpa (Esc sai) */}
              {focusMode && (
                <div
                  className="fixed inset-0 z-[100] bg-white dark:bg-neutral-950 flex flex-col items-center justify-center p-6 md:p-10 overflow-auto"
                  role="dialog"
                  aria-modal="true"
                  aria-label="Modo Foco de digitação"
                >
                  <button
                    type="button"
                    onClick={() => setFocusMode(false)}
                    className="absolute top-4 right-4 min-h-[44px] min-w-[44px] p-2 rounded-xl text-neutral-400 hover:text-violet-600 transition flex items-center justify-center"
                    title="Sair do Modo Foco (Esc)"
                    aria-label="Sair do Modo Foco (Esc)"
                  >
                    <X className="w-6 h-6" />
                  </button>
                  <div className="max-w-4xl w-full space-y-10 py-6">
                    <div className="text-center text-[11px] font-black uppercase tracking-[0.25em] text-violet-600 dark:text-violet-400">
                      Modo Foco · Digite o texto abaixo
                    </div>
                    <div
                      onCopy={(e) => e.preventDefault()}
                      className="text-2xl md:text-4xl font-mono leading-relaxed tracking-wide text-neutral-800 dark:text-neutral-200 text-center"
                    >
                      {renderCharDisplay()}
                    </div>
                    <textarea
                      ref={focusInputRef}
                      value={typedText}
                      onChange={handleInputChange}
                      onKeyDown={handleKeyDown}
                      rows={1}
                      autoFocus
                      disabled={isPaused || countdown !== null || isFinished}
                      className="opacity-0 fixed inset-0 cursor-text resize-none"
                      aria-label="Área de digitação do Modo Foco"
                    />
                    <p className="text-center text-xs text-neutral-400">
                      Pressione Esc para sair do Modo Foco
                    </p>
                  </div>
                </div>
              )}

              {/* IMPORTAÇÃO DE DOCUMENTO (duas telas) */}
              <ImportContentModal
                open={importModalOpen}
                onOpenChange={setImportModalOpen}
                onTextExtracted={handleImportedDoc}
              />

              {/* TEXTO PERSONALIZADO (colar/escrever texto próprio) */}
              <CustomTextModal
                open={showCustomTextModal}
                onOpenChange={setShowCustomTextModal}
                onApplyText={handleApplyCustomText}
              />

              {/* TECLADO VIRTUAL INTERATIVO (ABNT2 ou US configurado pelo Admin Master) */}
              {showKeyboard && (
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-4 md:p-5 shadow-sm space-y-2 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between text-xs text-neutral-500 pb-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold flex items-center gap-1.5 text-neutral-700 dark:text-neutral-300">
                        <Keyboard className="w-4 h-4 text-violet-600" />
                        Teclado Virtual ({keyboardLayout})
                      </span>
                      <Badge
                        variant="outline"
                        className="text-[10px] font-mono uppercase py-0 px-1.5"
                      >
                        {keyboardLayout === 'US' ? 'ANSI (US)' : 'ABNT2 Brasil'}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] font-mono">
                      {highlightKey && (
                        <span>
                          Próxima tecla:{' '}
                          <strong className="text-violet-600 uppercase font-black">
                            {nextChar === ' ' ? 'Espaço' : nextChar || 'Fim'}
                          </strong>
                        </span>
                      )}
                      {lastPhysicalKey && (
                        <span
                          className={`font-bold px-1.5 py-0.5 rounded ${
                            lastPhysicalIsError
                              ? 'bg-red-100 text-red-600 dark:bg-red-950/60'
                              : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60'
                          }`}
                        >
                          Pressionada: {lastPhysicalKey === ' ' ? 'Espaço' : lastPhysicalKey}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5 overflow-x-auto py-1">
                    {(keyboardLayout === 'US' ? US_ROWS : ABNT2_ROWS).map((row, rowIdx) => (
                      <div key={rowIdx} className="flex justify-center gap-1 min-w-[680px]">
                        {row.map((k, kIdx) => {
                          const kKeyLower = k.key.toLowerCase()
                          const isNextKey =
                            highlightKey &&
                            (nextCharNormalized === kKeyLower ||
                              (k.key === ' ' && nextChar === ' '))

                          const isPhysicalMatch =
                            lastPhysicalKey.toLowerCase() === kKeyLower ||
                            (k.key === ' ' && lastPhysicalKey === ' ')

                          let keyStyle =
                            'bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100'

                          if (isPhysicalMatch && lastPhysicalIsError) {
                            keyStyle =
                              'bg-red-500 text-white border-red-600 shadow-md scale-105 z-20 animate-shake'
                          } else if (isNextKey) {
                            keyStyle =
                              'bg-violet-600 text-white border-violet-700 shadow-lg scale-105 z-10 font-black ring-2 ring-violet-400 ring-offset-1'
                          } else if (isPhysicalMatch) {
                            keyStyle = 'bg-emerald-500 text-white border-emerald-600 shadow-sm'
                          }

                          return (
                            <div
                              key={kIdx}
                              className={`h-10 px-2 rounded-lg border text-xs font-mono font-bold flex items-center justify-center transition select-none ${
                                k.width || 'w-10'
                              } ${keyStyle}`}
                            >
                              {k.display || k.key}
                            </div>
                          )
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* RODAPÉ DO LAB DE DIGITAÇÃO: Callout "Precisa de ajuda?" + Botão "Voltar ao portal" */}
          <footer className="mt-8 pt-6 border-t border-neutral-200 dark:border-neutral-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5 sm:p-6 rounded-[20px] border-l-4 border-l-[#ec4899] bg-gradient-to-r from-pink-50/70 via-white to-purple-50/40 dark:from-pink-950/20 dark:via-neutral-900 dark:to-purple-950/20 border border-pink-100 dark:border-neutral-800 shadow-[0_4px_20px_-2px_rgba(236,72,153,0.12)]">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-pink-100 dark:bg-pink-950/60 text-pink-600 dark:text-pink-400 flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-black text-pink-950 dark:text-pink-200">
                      Precisa de ajuda?
                    </h4>
                    <span className="text-[10px] font-bold text-pink-600 dark:text-pink-400 bg-pink-100/70 dark:bg-pink-950/70 px-2 py-0.5 rounded-full border border-pink-200 dark:border-pink-900/50">
                      ★ Planner 360
                    </span>
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-300 font-medium leading-relaxed max-w-xl">
                    Posicione os dedos na Linha Guia (ASDF / JKLÇ), mantenha postura ereta e
                    pratique 15 minutos ao dia. Se tiver dúvidas sobre os exercícios ou quiser apoio
                    pedagógico, explore os canais da comunidade.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-center">
                <Button
                  asChild
                  variant="outline"
                  className="min-h-[44px] px-4 rounded-xl text-xs font-bold gap-2 text-neutral-700 dark:text-neutral-200 border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                >
                  <Link to="/comunidade/sala-de-aula">
                    <BookOpen className="w-4 h-4 text-neutral-500" />
                    <span>Ver Aulas</span>
                  </Link>
                </Button>

                <Button
                  asChild
                  className="min-h-[44px] px-5 rounded-xl text-xs font-black gap-2 bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-700 hover:to-pink-700 text-white shadow-md shadow-violet-500/20 transition"
                >
                  <Link to="/comunidade">
                    <span>Voltar ao portal</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between text-[11px] text-neutral-400 dark:text-neutral-500 gap-2 pb-2 px-1">
              <span>MudarCurso CtLabs · Laboratório Prático de Digitação ABNT2</span>
              <span>Constância desenvolve maestria · +35 XP por sessão concluída</span>
            </div>
          </footer>
        </main>

        {/* 3. SIDEBAR AO VIVO (Gamificação, Métricas, WPM médio e pico, Metas Diárias e Ranking da Turma - Colapsada em fullscreen) */}
        <aside
          className={`${
            isFullscreen ? 'hidden' : 'w-full lg:w-80'
          } border-t lg:border-t-0 lg:border-l border-neutral-200 dark:border-neutral-800 bg-white/70 dark:bg-neutral-900/50 p-5 space-y-4 shrink-0 overflow-y-auto transition-all`}
        >
          {/* Métricas Topo */}
          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="p-2.5 rounded-2xl bg-violet-50 dark:bg-violet-950/40 border border-violet-100 dark:border-violet-900/50">
              <div className="text-xl font-black text-violet-700 dark:text-violet-300">
                {currentMetrics.wpm}
              </div>
              <div className="text-[10px] uppercase font-bold text-neutral-500">WPM</div>
            </div>

            <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/50">
              <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                {currentMetrics.accuracy}%
              </div>
              <div className="text-[10px] uppercase font-bold text-neutral-500">Precisão</div>
            </div>

            <div className="p-2.5 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-100 dark:border-red-900/50">
              <div className="text-xl font-black text-red-600 dark:text-red-400">
                {currentMetrics.errors}
              </div>
              <div className="text-[10px] uppercase font-bold text-neutral-500">Erros</div>
            </div>

            <div className="p-2.5 rounded-2xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
              <div className="text-xl font-black text-neutral-800 dark:text-neutral-200">
                {formatTime(
                  isTimedMode
                    ? Math.max(0, sessionDurationSeconds - elapsedSeconds)
                    : elapsedSeconds,
                )}
              </div>
              <div className="text-[10px] uppercase font-bold text-neutral-500">
                {isTimedMode ? 'Restante' : 'Tempo'}
              </div>
            </div>
          </div>

          {/* Barra de Progresso */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-neutral-600 dark:text-neutral-400">Progresso</span>
              <span className="font-mono font-bold text-violet-600">
                {currentMetrics.progressPct}%
              </span>
            </div>
            <Progress value={currentMetrics.progressPct} className="h-2 bg-neutral-200" />
            <div className="flex items-center justify-between text-[11px] text-neutral-400 font-mono">
              <span>
                {typedText.length}/{targetText.length} chars
              </span>
              <span className="text-violet-600 font-bold">+35 XP</span>
            </div>
          </div>

          {/* Card de Nível do Usuário com Ofensiva Real */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-violet-500/10 to-pink-500/10 border border-violet-200 dark:border-violet-900/50 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-black text-sm text-neutral-900 dark:text-white">
                    {userXp >= 1500 ? 'Especialista' : userXp >= 500 ? 'Aprendiz' : 'Iniciante'}
                  </h4>
                  <p className="text-xs text-neutral-500">{userXp} XP total</p>
                </div>
              </div>
              <div className="flex items-center gap-1 text-xs font-bold text-amber-500">
                <Flame className="w-4 h-4" />
                <span>{dailyGoals?.currentStreakDays ?? 0} dias</span>
              </div>
            </div>

            <Progress value={Math.min(100, (userXp / 500) * 100)} className="h-1.5" />
            <div className="flex items-center justify-between text-[10px] text-neutral-400">
              <span>Iniciante</span>
              <span>{Math.max(0, 500 - userXp)} XP para Aprendiz</span>
            </div>
          </div>

          {/* Grid de WPM Atual, Precisão, Melhor WPM e Sessões (Fiel à Captura 3) */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-1">
              <span className="text-[11px] text-neutral-500 flex items-center gap-1 font-semibold">
                <Zap className="w-3.5 h-3.5 text-violet-500" /> WPM Atual
              </span>
              <div className="text-2xl font-black text-violet-700 dark:text-violet-300">
                {currentMetrics.wpm}
              </div>
            </div>

            <div className="p-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-1">
              <span className="text-[11px] text-neutral-500 flex items-center gap-1 font-semibold">
                <Target className="w-3.5 h-3.5 text-emerald-500" /> Precisão
              </span>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {currentMetrics.accuracy}%
              </div>
            </div>

            <div className="p-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-1">
              <span className="text-[11px] text-neutral-500 flex items-center gap-1 font-semibold">
                <Trophy className="w-3.5 h-3.5 text-amber-500" /> Melhor WPM
              </span>
              <div className="text-2xl font-black text-neutral-900 dark:text-white">{bestWpm}</div>
            </div>

            <div className="p-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-1">
              <span className="text-[11px] text-neutral-500 flex items-center gap-1 font-semibold">
                <Layers className="w-3.5 h-3.5 text-neutral-500" /> Sessões
              </span>
              <div className="text-2xl font-black text-neutral-900 dark:text-white">
                {completedSessions}
              </div>
            </div>
          </div>

          {/* Gráfico Simples de Velocidade da Sessão (Speed Timeline) */}
          {speedTimeline.length > 1 && (
            <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold flex items-center gap-1 text-neutral-700 dark:text-neutral-300">
                  <Activity className="w-3.5 h-3.5 text-violet-600" /> Ritmo da Sessão
                </span>
                <span className="text-[10px] text-neutral-400 font-mono">
                  Pico:{' '}
                  <strong className="text-violet-600">
                    {Math.max(peakWpm, currentMetrics.wpm)}
                  </strong>{' '}
                  WPM
                </span>
              </div>
              <div className="h-14 flex items-end gap-1 pt-2 border-b border-neutral-100 dark:border-neutral-800">
                {speedTimeline.map((pt, idx) => {
                  const maxChart = Math.max(60, ...speedTimeline.map((p) => p.wpm))
                  const hPct = Math.max(10, Math.min(100, Math.round((pt.wpm / maxChart) * 100)))
                  return (
                    <div
                      key={idx}
                      className="flex-1 bg-violet-500 hover:bg-violet-600 rounded-t transition-all"
                      style={{ height: `${hPct}%` }}
                      title={`${pt.second}s: ${pt.wpm} WPM · ${pt.accuracy}%`}
                    />
                  )
                })}
              </div>
              <div className="flex justify-between text-[10px] text-neutral-400 font-mono">
                <span>Início</span>
                <span>{elapsedSeconds}s</span>
              </div>
            </div>
          )}

          {/* Metas Diárias com cálculo de calculateDailyGoals */}
          <div className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-3">
            <h4 className="text-xs font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
              <Target className="w-4 h-4 text-violet-600" />
              Metas Diárias
            </h4>

            <div className="space-y-2 text-xs">
              <div>
                <div className="flex justify-between text-[11px] text-neutral-500 mb-1">
                  <span>
                    Sessões: {dailyGoals?.sessionsCompletedToday ?? completedSessions}/
                    {dailyGoals?.targetSessions ?? 3}
                  </span>
                  <span>
                    {dailyGoals?.sessionsPct ?? Math.round((completedSessions / 3) * 100)}%
                  </span>
                </div>
                <Progress
                  value={dailyGoals?.sessionsPct ?? (completedSessions / 3) * 100}
                  className="h-1.5"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-neutral-500 mb-1">
                  <span>
                    Minutos: {dailyGoals?.minutesToday ?? Math.floor(elapsedSeconds / 60)}/
                    {dailyGoals?.targetMinutes ?? 15}
                  </span>
                  <span>
                    {dailyGoals?.minutesPct ??
                      Math.round((Math.floor(elapsedSeconds / 60) / 15) * 100)}
                    %
                  </span>
                </div>
                <Progress
                  value={dailyGoals?.minutesPct ?? (Math.floor(elapsedSeconds / 60) / 15) * 100}
                  className="h-1.5"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-neutral-500 mb-1">
                  <span>
                    XP Diário: {dailyGoals?.xpToday ?? userXp}/{dailyGoals?.targetXp ?? 200}
                  </span>
                  <span>{dailyGoals?.xpPct ?? Math.round((userXp / 200) * 100)}%</span>
                </div>
                <Progress value={dailyGoals?.xpPct ?? (userXp / 200) * 100} className="h-1.5" />
              </div>
            </div>
          </div>

          {/* Ranking da Turma (Ex: "3º na turma CtOnline") */}
          <div className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-violet-600" />
                Turma CtOnline
              </h4>
              <Badge className="bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300 text-[10px] font-bold">
                {classRanking.userPosition
                  ? `${classRanking.userPosition}º na turma`
                  : '3º na turma'}
              </Badge>
            </div>

            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {classRanking.ranking.slice(0, 5).map((item) => (
                <div
                  key={item.user_id}
                  className={`flex items-center justify-between text-xs px-2.5 py-1.5 rounded-xl transition ${
                    item.is_current_user
                      ? 'bg-violet-100/70 dark:bg-violet-950/60 font-bold border border-violet-200 dark:border-violet-800'
                      : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/50 text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                        item.rank === 1
                          ? 'bg-amber-100 text-amber-700'
                          : item.rank === 2
                            ? 'bg-neutral-200 text-neutral-700'
                            : item.rank === 3
                              ? 'bg-orange-100 text-orange-700'
                              : 'bg-neutral-100 text-neutral-500'
                      }`}
                    >
                      {item.rank}
                    </span>
                    <span className="truncate">{item.user_name}</span>
                  </div>
                  <span className="font-mono text-violet-600 shrink-0">{item.best_wpm} WPM</span>
                </div>
              ))}
            </div>
          </div>

          {/* Ranking de Velocidade (melhor WPM real de cada aluno em typing_sessions) */}
          <TypingSpeedRankingCard currentUserId={user?.id} refreshKey={speedRankingRefresh} />

          {/* Ranking de Precisão (média de precisão real de cada aluno nas mesmas typing_sessions) */}
          <TypingAccuracyRankingCard currentUserId={user?.id} refreshKey={speedRankingRefresh} />

          {/* Ranking da Turma do aluno (colegas da mesma turma — FRENTE 1) */}
          <TypingClassRankingCard
            currentUserId={user?.id}
            currentUserName={user?.name}
            refreshKey={speedRankingRefresh}
          />

          {/* Desafio Semanal de Precisão (alvo determinístico + placar da semana — FRENTE 2) */}
          <TypingWeeklyChallengeCard currentUserId={user?.id} refreshKey={speedRankingRefresh} />

          {/* Evolução de WPM (gráfico SVG leve — FRENTE 3) */}
          <TypingWpmEvolutionCard currentUserId={user?.id} refreshKey={speedRankingRefresh} />

          {/* Meta de WPM do aluno (config, progresso e comemoração — user_typing_goals) */}
          <TypingWpmGoalCard
            userId={user?.id}
            refreshKey={speedRankingRefresh}
            lastSessionWpm={lastSavedSession?.wpm}
          />

          {/* Meta de precisão personalizada do aluno (período/data-alvo — mesma user_typing_goals) */}
          <TypingAccuracyGoalCard
            userId={user?.id}
            refreshKey={speedRankingRefresh}
            lastSessionAccuracy={lastSavedSession?.accuracy}
          />

          {/* Dashboard de progresso consolidado (sessões confiáveis, ofensiva, meta e plano) */}
          <TypingProgressDashboard userId={user?.id} refreshKey={speedRankingRefresh} />

          {/* Meta diária (typing_daily_goals — progresso derivado das sessões reais) */}
          <TypingDailyGoalCard userId={user?.id} refreshKey={speedRankingRefresh} />

          {/* Comparação de WPM com a comunidade (mesmas sessões confiáveis dos rankings) */}
          <TypingCommunityComparisonCard userId={user?.id} refreshKey={speedRankingRefresh} />

          {/* Plano de treino pessoal (typing_training_plans — um plano ativo por vez) */}
          <TypingTrainingPlanCard userId={user?.id} refreshKey={speedRankingRefresh} />

          {/* Estatísticas por plano de treino (treinos confiáveis, melhor WPM e precisão de cada plano) */}
          <TypingTrainingPlanStatsSection userId={user?.id} refreshKey={speedRankingRefresh} />

          {/* Planos de treino: meus + compartilhados com a turma (shared_with_class) */}
          <TypingTrainingPlansPanel userId={user?.id} refreshKey={speedRankingRefresh} />

          {/* Histórico de medalhas (typing_badges — avalia e persiste após cada teste) */}
          <TypingBadgesHistoryCard userId={user?.id} refreshKey={speedRankingRefresh} />

          {/* Desafios de grupo da turma (typing_group_challenges + placar dos participantes) */}
          <TypingGroupChallengeCard
            userId={user?.id}
            turmaId={challengeTurma}
            canCreate={isAdminMaster || isProfessor}
            refreshKey={speedRankingRefresh}
          />

          {/* Conquistas e Medalhas (grid, persistidas em typing_badges — FRENTE 4) */}
          <TypingBadgesCard currentUserId={user?.id} refreshKey={speedRankingRefresh} />
        </aside>
      </div>
      {/* Modal 1: Gerenciador de Conteúdo do Lab (Trilhas, Módulos e Lições) */}
      {showContentManagerModal && (
        <LabContentManagerModal
          open={showContentManagerModal}
          onClose={() => setShowContentManagerModal(false)}
          labSlug="digitacao"
          onContentChanged={() => {
            loadData()
            refreshStats()
          }}
        />
      )}
      {/* Modal 1.1: Configuração Avançada do Laboratório */}
      {showConfigModal && (
        <LabPracticalConfigModal
          open={showConfigModal}
          onClose={() => setShowConfigModal(false)}
          onSaved={() => {
            loadData()
            refreshStats()
          }}
        />
      )}
      {/* Modal 2: Editor Avançado v2.0 (Com Modelos Word e Retorno ao Lab) */}
      {showAdvancedEditorModal && (
        <LabAdvancedEditorV2Modal
          open={showAdvancedEditorModal}
          onClose={() => setShowAdvancedEditorModal(false)}
          initialContent={targetText}
          initialTitle={currentMaterial?.title || 'Novo Exercício CtLabs'}
          onApplyToCurrentPractice={(newContent, newTitle) => {
            setTargetText(newContent)
            if (newTitle) {
              setSelectedCategory('Edição Avançada')
              setSelectedModule('Personalizado')
            }
            resetPractice()
          }}
          onMaterialSaved={(newMat) => {
            loadData()
            if (newMat?.id) {
              setSelectedMaterialId(newMat.id)
              setTargetText(newMat.content)
            }
          }}
        />
      )}
      {/* Modal 3: Preview da Sessão com branding MudarCurso (Fiel à Captura 2) */}
      {showPreviewModal && lastSavedSession && (
        <LabSessionPreviewModal
          open={showPreviewModal}
          onClose={() => setShowPreviewModal(false)}
          session={lastSavedSession}
        />
      )}
      {/* Modal 4: Studio de IA Avançada do Typing Lab (Apenas admin_master) */}
      {isAdminMaster && showAiStudioModal && (
        <TypingLabAiStudioModal
          open={showAiStudioModal}
          onClose={() => setShowAiStudioModal(false)}
          onApplyExerciseToPractice={(ex) => {
            setTargetText(ex.content)
            setSelectedCategory(ex.category || 'Exercício com IA')
            setSelectedModule('Treino IA')
            resetPractice()
          }}
          lastSessionData={
            lastSavedSession
              ? {
                  wpm: lastSavedSession.wpm,
                  accuracy: lastSavedSession.accuracy,
                  errors: lastSavedSession.errors,
                  durationSeconds: lastSavedSession.durationSeconds,
                  lessonTitle: lastSavedSession.licao || currentMaterial?.title,
                }
              : currentMetrics.wpm > 0 || typedText.length > 0
                ? {
                    wpm: currentMetrics.wpm,
                    accuracy: currentMetrics.accuracy,
                    errors: currentMetrics.errors,
                    durationSeconds: Math.max(1, elapsedSeconds),
                    lessonTitle: currentMaterial?.title || 'Prática Livre',
                  }
                : null
          }
        />
      )}
      {/* Modal 5: Edição Avançada Master do Typing Lab */}
      {isAdminMaster && showMasterEditModal && (
        <EdicaoAvancadaTypingLabModal
          open={showMasterEditModal}
          onOpenChange={setShowMasterEditModal}
          config={customizationConfig}
          materials={materials}
          onConfigSaved={(updated) => {
            setCustomizationConfig(updated)
            loadData()
            refreshStats()
          }}
        />
      )}
      {/* Modal 6: Relatório de Progresso Completo de Digitação */}
      {showProgressReportModal && (
        <TypingProgressReportModal
          open={showProgressReportModal}
          onOpenChange={setShowProgressReportModal}
          onClose={() => setShowProgressReportModal(false)}
          currentWpm={currentMetrics.wpm || lastSavedSession?.wpm || bestWpm}
          currentAccuracy={currentMetrics.accuracy || lastSavedSession?.accuracy || 0}
        />
      )}
      {/* Modal 7: Galeria de Modelos (destrava o botão "Modelos" do header) */}
      <Dialog open={showGalleryModal} onOpenChange={setShowGalleryModal}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-black">
              <Layers className="w-4 h-4 text-violet-600" />
              Galeria de Modelos de Exercício
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2 pb-1">
            {TEMPLATES_GALLERY.map((tpl, idx) => (
              <div
                key={`${tpl.title}-${idx}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-neutral-900 dark:text-white truncate">
                    {tpl.title}
                  </p>
                  <p className="text-xs text-neutral-500 truncate">
                    {tpl.category || 'Modelo'} {tpl.context ? `· ${tpl.context}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs font-bold"
                    onClick={() => handleCreateFromTemplate(tpl)}
                  >
                    Abrir no Editor
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white"
                    onClick={() => handleUseTemplate(tpl)}
                  >
                    Usar na prática
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
      {/* Modal 8: Metas de Digitação do Aluno */}
      {user && (
        <TypingGoalModal
          open={showGoalModal}
          onOpenChange={setShowGoalModal}
          userId={user.id}
          currentGoal={userGoal}
          onSaved={(savedGoal) => {
            setUserGoal(savedGoal)
            refreshStats()
          }}
        />
      )}
      {/* Modal 9: Importação de Desempenho Externo */}
      <ImportPerformanceModal
        open={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImportComplete={refreshStats}
      />
      {/* Drawer 10: Modelos avançados (galeria compartilhada — escopo typing-lab) */}
      <SharedTemplatesDrawer
        open={showSharedTemplates}
        onOpenChange={setShowSharedTemplates}
        scope="typing-lab"
        onApplyConfig={handleApplySharedTemplate}
        canDuplicate={canCreateContent}
      />
    </div>
  )
}
