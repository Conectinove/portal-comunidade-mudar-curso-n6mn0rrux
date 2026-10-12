import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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
  Eye,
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
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import {
  getLabConfig,
  listLabPracticeMaterials,
  LabConfigRecord,
  LabPracticeMaterialRecord,
} from '@/services/labConfig'

// Teclado virtual ABNT2 com destaque das teclas
interface KeyDef {
  key: string
  display?: string
  width?: string // class
  finger?: string // dedilhado sugerido: 'esq-minimo' | 'esq-anelar' | 'esq-medio' | 'esq-indicador' | 'polegar' | 'dir-indicador' | 'dir-medio' | 'dir-anelar' | 'dir-minimo'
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
      const notes = [523.25, 659.25, 783.99, 1046.5] // C5, E5, G5, C6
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
}

const sounds = new SoundPlayer()

export default function TypingLabPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  // Estados de Configuração e Materiais
  const [labConfig, setLabConfig] = useState<LabConfigRecord | null>(null)
  const [materials, setMaterials] = useState<LabPracticeMaterialRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Seleção de Texto e Nível
  const [selectedCategory, setSelectedCategory] = useState<string>('Material do Curso')
  const [selectedLevel, setSelectedLevel] = useState<string>('iniciante')
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>('')

  // Estado da Digitação
  const [targetText, setTargetText] = useState<string>('')
  const [typedText, setTypedText] = useState<string>('')
  const [isTypingActive, setIsTypingActive] = useState<boolean>(false)
  const [startTime, setStartTime] = useState<number | null>(null)
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0)
  const [errorsCount, setErrorsCount] = useState<number>(0)
  const [isFinished, setIsFinished] = useState<boolean>(false)

  // Configurações ativas da interface (vindas da config do laboratório)
  const [showKeyboard, setShowKeyboard] = useState<boolean>(true)
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true)
  const [soundVolume, setSoundVolume] = useState<number>(60)
  const [timerDuration, setTimerDuration] = useState<number>(60) // 60s padrão
  const [activeTab, setActiveTab] = useState<
    'praticar' | 'curso' | 'boas_praticas' | 'corrida' | 'progresso' | 'teclado'
  >('praticar')

  // Gamificação Local e Métricas
  const [userXp, setUserXp] = useState<number>(32)
  const [bestWpm, setBestWpm] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('typing_best_wpm') || 0)
    } catch {
      return 0
    }
  })
  const [completedSessions, setCompletedSessions] = useState<number>(0)
  const [isFullscreen, setIsFullscreen] = useState(false)

  // Referência do input invisível ou container para focar a digitação
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const timerIntervalRef = useRef<any>(null)

  // Carregar Configuração e Materiais ao montar
  const loadData = useCallback(async () => {
    setIsLoading(true)
    try {
      const [configRec, mats] = await Promise.all([
        getLabConfig('digitacao'),
        listLabPracticeMaterials('digitacao', true),
      ])

      setLabConfig(configRec)
      setMaterials(mats)

      // Aplicar toggles da config salva
      if (configRec?.config) {
        const d = configRec.config
        setShowKeyboard(d.recursos?.teclado_virtual?.enabled !== false)
        setSoundEnabled(d.recursos?.sons_audio?.enabled !== false)
        setSoundVolume(d.geral?.sound_volume ?? 60)
        setTimerDuration(d.geral?.timer_seconds || 60)
      }

      // Definir texto inicial
      if (mats && mats.length > 0) {
        const first = mats[0]
        setSelectedMaterialId(first.id)
        setSelectedCategory(first.category || 'Material do Curso')
        setSelectedLevel(first.level || 'iniciante')
        setTargetText(first.content)
      } else {
        const fallbackText =
          'Transformar paixão em negócio vivo. Menos promessa, mais prática. Valor que aparece no mundo e volta como renda.'
        setTargetText(fallbackText)
      }
    } catch (err) {
      console.warn('Erro ao carregar dados do laboratório de digitação:', err)
      const fallbackText =
        'Transformar paixão em negócio vivo. Menos promessa, mais prática. Valor que aparece no mundo e volta como renda.'
      setTargetText(fallbackText)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  // Filtrar categorias disponíveis
  const categories = useMemo(() => {
    const set = new Set<string>()
    set.add('Material do Curso')
    set.add('Textos Inspirados')
    set.add('Normas & Contratos')
    set.add('Fundamentos ABNT2')
    materials.forEach((m) => {
      if (m.category) set.add(m.category)
    })
    return Array.from(set)
  }, [materials])

  // Materiais filtrados por categoria ou nível
  const filteredMaterials = useMemo(() => {
    return materials.filter((m) => {
      if (selectedCategory && m.category && m.category !== selectedCategory) {
        return false
      }
      return true
    })
  }, [materials, selectedCategory])

  // Atualizar texto alvo quando o material selecionado mudar
  const handleSelectMaterial = (matId: string) => {
    setSelectedMaterialId(matId)
    const mat = materials.find((m) => m.id === matId)
    if (mat) {
      setTargetText(mat.content)
      setSelectedLevel(mat.level)
      if (mat.category) setSelectedCategory(mat.category)
    }
    resetPractice()
  }

  // Resetar sessão de prática
  const resetPractice = () => {
    setTypedText('')
    setIsTypingActive(false)
    setStartTime(null)
    setElapsedSeconds(0)
    setErrorsCount(0)
    setIsFinished(false)
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current)
    setTimeout(() => {
      inputRef.current?.focus()
    }, 100)
  }

  // Timer Tick
  useEffect(() => {
    if (isTypingActive && !isFinished) {
      timerIntervalRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1)
      }, 1000)
    } else {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current)
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current)
    }
  }, [isTypingActive, isFinished])

  // Cálculo de Métricas
  const currentMetrics = useMemo(() => {
    const timeInMinutes = Math.max(elapsedSeconds / 60, 1 / 60)
    const totalChars = typedText.length

    // Contar erros caractere a caractere
    let errors = 0
    for (let i = 0; i < typedText.length; i++) {
      if (i < targetText.length && typedText[i] !== targetText[i]) {
        errors++
      }
    }

    const correctChars = Math.max(0, totalChars - errors)
    // Fórmula padrão: (corretos / 5) / minutos
    const rawWpm = Math.round(correctChars / 5 / timeInMinutes)
    const wpm = isNaN(rawWpm) || rawWpm < 0 ? 0 : rawWpm

    const accuracy = totalChars > 0 ? Math.round(((totalChars - errors) / totalChars) * 100) : 100

    const progressPct =
      targetText.length > 0 ? Math.min(100, Math.round((totalChars / targetText.length) * 100)) : 0

    return {
      wpm,
      accuracy: Math.max(0, Math.min(100, accuracy)),
      errors,
      progressPct,
      correctChars,
    }
  }, [typedText, targetText, elapsedSeconds])

  // Próximo caractere a ser digitado
  const nextChar = targetText[typedText.length] || ''

  // Tratar Digitação
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (isFinished) return

    const val = e.target.value

    // Iniciar cronômetro no primeiro caractere
    if (!isTypingActive && val.length > 0) {
      setIsTypingActive(true)
      setStartTime(Date.now())
    }

    // Tocar som de tecla ou erro
    const lastCharIdx = val.length - 1
    if (lastCharIdx >= 0 && val.length > typedText.length) {
      const charTyped = val[lastCharIdx]
      const expectedChar = targetText[lastCharIdx]
      const isError = charTyped !== expectedChar

      if (soundEnabled) {
        if (isError) {
          sounds.playError(soundVolume)
        } else {
          sounds.playKeypress(soundVolume)
        }
      }
    }

    setTypedText(val)

    // Finalizar se atingiu o fim do texto
    if (val.length >= targetText.length && targetText.length > 0) {
      setIsFinished(true)
      setIsTypingActive(false)
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current)

      if (soundEnabled) {
        sounds.playSuccess(soundVolume)
      }

      // Ganho de XP e recorde
      const finalWpm = currentMetrics.wpm
      setUserXp((prev) => prev + 35)
      setCompletedSessions((prev) => prev + 1)

      if (finalWpm > bestWpm) {
        setBestWpm(finalWpm)
        try {
          localStorage.setItem('typing_best_wpm', String(finalWpm))
        } catch {
          /* intentionally ignored */
        }
        toast.success(`🎉 Novo Recorde de Velocidade: ${finalWpm} WPM!`)
      } else {
        toast.success(`Exercício concluído! Precisão: ${currentMetrics.accuracy}% · +35 XP`)
      }
    }
  }

  // Formatação de Tempo (MM:SS)
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m}:${s < 10 ? '0' : ''}${s}`
  }

  // 1. Caso a Config NÃO esteja publicada → Exibir página "Laboratório em Preparo"
  if (!isLoading && labConfig && !labConfig.is_published) {
    return (
      <div className="min-h-screen bg-neutral-900 text-white flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-neutral-800/80 border border-neutral-700 rounded-3xl p-8 space-y-6 shadow-2xl backdrop-blur">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center mx-auto">
            <Clock className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <Badge
              variant="outline"
              className="text-amber-400 border-amber-500/40 uppercase tracking-widest text-[10px]"
            >
              Em Preparação
            </Badge>
            <h1 className="text-2xl font-black tracking-tight">
              {labConfig.name || 'Laboratório Prático de Digitação'}
            </h1>
            <p className="text-sm text-neutral-400 leading-relaxed">
              Este laboratório está sendo configurado pela equipe pedagógica e estará disponível
              para os alunos em breve.
            </p>
          </div>
          <div className="pt-2 flex flex-col gap-2.5">
            <Button
              asChild
              className="w-full bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl h-11"
            >
              <Link to="/comunidade/sala-de-aula">Ver Cursos e Trilhas</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="w-full border-neutral-700 text-neutral-300 hover:text-white rounded-xl h-11"
            >
              <Link to="/comunidade">Voltar à Comunidade</Link>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // 2. Visibilidade da Config: se a config define "Somente alunos autenticados" e o usuário não está autenticado
  const requireAuth =
    labConfig?.config?.publicacao?.visibility === 'authenticated_only' ||
    labConfig?.config?.publicacao?.visibility === 'private' ||
    !user

  if (!isLoading && requireAuth && !user) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-neutral-950 via-neutral-900 to-neutral-950 text-white flex flex-col items-center justify-center p-6">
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

  // 3. TELA DE PRÁTICA COMPLETA (Fiel à interface do print do usuário)
  return (
    <div
      className={`min-h-screen bg-[#faf8ff] dark:bg-[#0f0e17] text-neutral-900 dark:text-neutral-100 flex flex-col ${isFullscreen ? 'p-0' : ''}`}
    >
      {/* Barra de Topo / Breadcrumb / Ações */}
      <header className="border-b border-neutral-200 dark:border-neutral-800 bg-white/80 dark:bg-neutral-900/80 backdrop-blur sticky top-0 z-30 px-4 py-2.5 flex items-center justify-between">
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
            {labConfig?.name || 'Lab de Digitação'}
          </span>
          <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px] font-bold">
            Online
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          {/* Toggle Som */}
          <button
            type="button"
            onClick={() => {
              setSoundEnabled(!soundEnabled)
              toast.info(soundEnabled ? 'Sons desativados' : 'Sons ativados')
            }}
            className={`p-2 rounded-xl text-xs font-bold border transition ${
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
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${
              showKeyboard
                ? 'bg-violet-50 text-violet-700 border-violet-200'
                : 'bg-neutral-100 text-neutral-400 border-neutral-200'
            }`}
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span>{showKeyboard ? 'Ocultar Teclado' : 'Mostrar Teclado'}</span>
          </button>

          {/* Tela cheia */}
          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-600 hover:text-neutral-900 text-xs"
            title="Alternar tela cheia"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {/* Atalho para Configuração (se admin) */}
          <Link
            to="/comunidade/sala-de-aula"
            className="text-xs font-bold text-violet-600 hover:text-violet-700 px-3 py-1.5 rounded-xl border border-violet-200 hover:bg-violet-50 transition"
          >
            Portal
          </Link>
        </div>
      </header>

      {/* Layout Principal: Sidebar Esquerda + Área de Prática + Coluna Direita (Métricas / Gamificação) */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* 1. SIDEBAR ESQUERDA (Menu do Lab) */}
        <aside className="w-full lg:w-60 border-r border-neutral-200 dark:border-neutral-800 bg-white/60 dark:bg-neutral-900/40 p-4 space-y-6 shrink-0">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setActiveTab('praticar')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === 'praticar'
                  ? 'bg-violet-100 text-violet-900 dark:bg-violet-900/50 dark:text-violet-200'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              <Keyboard className="w-4 h-4 text-violet-600" />
              <span>Praticar</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('curso')
                toast.info('Trilha Curso 30 Dias: Módulos sequenciais da Linha Guia aos Símbolos.')
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === 'curso'
                  ? 'bg-violet-100 text-violet-900 dark:bg-violet-900/50 dark:text-violet-200'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              <GraduationCap className="w-4 h-4 text-neutral-500" />
              <span>Curso 30 Dias</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('boas_praticas')
                toast.info('Dica: Mantenha as costas eretas e os pulsos nivelados na mesa.')
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === 'boas_praticas'
                  ? 'bg-violet-100 text-violet-900 dark:bg-violet-900/50 dark:text-violet-200'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              <BookOpen className="w-4 h-4 text-neutral-500" />
              <span>Boas Práticas</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('corrida')
                toast.info('Modo Corrida WPM: Desafio de 60 segundos com aceleração!')
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === 'corrida'
                  ? 'bg-violet-100 text-violet-900 dark:bg-violet-900/50 dark:text-violet-200'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              <Trophy className="w-4 h-4 text-neutral-500" />
              <span>Modo Corrida</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('progresso')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === 'progresso'
                  ? 'bg-violet-100 text-violet-900 dark:bg-violet-900/50 dark:text-violet-200'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              <Activity className="w-4 h-4 text-neutral-500" />
              <span>Meu Progresso</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('teclado')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === 'teclado'
                  ? 'bg-violet-100 text-violet-900 dark:bg-violet-900/50 dark:text-violet-200'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              <Sliders className="w-4 h-4 text-neutral-500" />
              <span>Config. Teclado</span>
            </button>
          </div>

          <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
            <h4 className="text-[10px] font-black uppercase tracking-wider text-neutral-400">
              Pedagógico
            </h4>
            <div className="space-y-1 text-xs text-neutral-600 dark:text-neutral-400">
              <Link
                to="/comunidade/sala-de-aula"
                className="block py-1 hover:text-violet-600 transition"
              >
                📋 Avaliações
              </Link>
              <Link to="/comunidade/feed" className="block py-1 hover:text-violet-600 transition">
                👥 Centro Social
              </Link>
              <Link to="/comunidade/gestao" className="block py-1 hover:text-violet-600 transition">
                📊 Dashboard Professor
              </Link>
            </div>
          </div>
        </aside>

        {/* 2. ÁREA CENTRAL (Exercício, Texto, Campo de Digitação e Teclado Virtual) */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 flex flex-col space-y-6 overflow-y-auto">
          {/* Seletor Superior: Categoria / Programa / Texto Selecionado */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-neutral-900 p-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              {/* Categoria */}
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

              {/* Exercício / Texto */}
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
                {filteredMaterials.length === 0 && (
                  <option value="">Nenhum texto nessa categoria</option>
                )}
              </select>

              {/* Nível */}
              <Badge
                className={`text-[11px] font-bold uppercase ${
                  selectedLevel === 'iniciante'
                    ? 'bg-emerald-100 text-emerald-800'
                    : selectedLevel === 'intermediario'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-purple-100 text-purple-800'
                }`}
              >
                {selectedLevel}
              </Badge>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetPractice}
                className="h-9 rounded-xl text-xs font-bold gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reiniciar
              </Button>
            </div>
          </div>

          {/* Breadcrumb e Info do Exercício */}
          <div className="space-y-1">
            <div className="text-xs font-bold text-violet-700 dark:text-violet-400">
              {filteredMaterials.find((m) => m.id === selectedMaterialId)?.title ||
                'Exercício Prático'}{' '}
              ·{' '}
              <span className="text-neutral-500 font-normal">
                {selectedCategory} › {selectedLevel}
              </span>
            </div>
            <p className="text-[11px] text-neutral-500">
              Texto do exercício — foco na precisão muscular e cadência de digitação.
            </p>
          </div>

          {/* CARD PRINCIPAL DE DIGITAÇÃO (Visual com destaque idêntico ao print) */}
          <div
            onClick={() => inputRef.current?.focus()}
            className="relative p-8 md:p-10 rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-800 shadow-md min-h-[220px] flex flex-col justify-between cursor-text transition hover:border-violet-300"
          >
            {/* Texto com caracteres coloridos (verde = correto, vermelho = erro, roxo = próximo) */}
            <div className="text-xl md:text-2xl font-mono leading-relaxed select-none tracking-wide">
              {targetText.split('').map((char, index) => {
                let charClass = 'text-neutral-300 dark:text-neutral-700'
                const typedChar = typedText[index]

                if (index < typedText.length) {
                  if (typedChar === char) {
                    charClass = 'text-emerald-600 dark:text-emerald-400'
                  } else {
                    charClass = 'text-red-500 bg-red-100 dark:bg-red-950/60 rounded px-0.5'
                  }
                } else if (index === typedText.length) {
                  // Cursor atual
                  charClass =
                    'text-violet-600 dark:text-violet-400 font-bold border-b-2 border-violet-600 animate-pulse bg-violet-50 dark:bg-violet-950/40 rounded px-0.5'
                }

                return (
                  <span key={index} className={charClass}>
                    {char}
                  </span>
                )
              })}
            </div>

            {/* Input invisível para captura nativa (suporta acentos e Ç no celular e PC) */}
            <textarea
              ref={inputRef}
              value={typedText}
              onChange={handleInputChange}
              rows={1}
              autoFocus
              className="opacity-0 absolute inset-0 cursor-text resize-none"
              aria-label="Área de digitação do exercício"
            />

            {/* Botão de reset flutuante no canto */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                resetPractice()
              }}
              className="absolute top-4 right-4 text-neutral-400 hover:text-violet-600 p-2 rounded-xl transition"
              title="Recomeçar exercício"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>

          {/* TECLADO VIRTUAL ABNT2 (Opcional via Toggle) */}
          {showKeyboard && (
            <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-4 md:p-6 shadow-sm space-y-2 animate-in fade-in duration-200">
              <div className="flex items-center justify-between text-xs text-neutral-500 pb-2">
                <span className="font-bold flex items-center gap-1.5 text-neutral-700 dark:text-neutral-300">
                  <Keyboard className="w-4 h-4 text-violet-600" />
                  Teclado Virtual ABNT2 (Destaque da tecla e mapa de dedos)
                </span>
                <span className="text-[11px] font-mono">
                  Próxima tecla:{' '}
                  <strong className="text-violet-600 uppercase">
                    {nextChar === ' ' ? 'Espaço' : nextChar || 'Fim'}
                  </strong>
                </span>
              </div>

              <div className="space-y-1.5 overflow-x-auto py-1">
                {ABNT2_ROWS.map((row, rowIdx) => (
                  <div key={rowIdx} className="flex justify-center gap-1 min-w-[680px]">
                    {row.map((k, kIdx) => {
                      const isNextKey =
                        nextChar.toLowerCase() === k.key.toLowerCase() ||
                        (k.key === ' ' && nextChar === ' ')

                      return (
                        <div
                          key={kIdx}
                          className={`h-10 px-2 rounded-lg border text-xs font-mono font-bold flex items-center justify-center transition select-none ${
                            k.width || 'w-10'
                          } ${
                            isNextKey
                              ? 'bg-violet-600 text-white border-violet-700 shadow-lg scale-105 z-10'
                              : 'bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100'
                          }`}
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
        </main>

        {/* 3. COLUNA DIREITA (Gamificação, WPM, Metas Diárias, Badges — igual ao print) */}
        <aside className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-neutral-200 dark:border-neutral-800 bg-white/70 dark:bg-neutral-900/50 p-5 space-y-5 shrink-0 overflow-y-auto">
          {/* Métricas do Exercício em Andamento */}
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
                {formatTime(elapsedSeconds)}
              </div>
              <div className="text-[10px] uppercase font-bold text-neutral-500">Tempo</div>
            </div>
          </div>

          {/* Progresso no Texto */}
          <div className="space-y-1.5">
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

          {/* Card de Nível do Usuário */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-violet-500/10 to-pink-500/10 border border-violet-200 dark:border-violet-900/50 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-black text-sm text-neutral-900 dark:text-white">Iniciante</h4>
                  <p className="text-xs text-neutral-500">{userXp} XP total</p>
                </div>
              </div>
              <div className="flex items-center gap-1 text-xs font-bold text-amber-500">
                <Flame className="w-4 h-4" />
                <span>0 dias</span>
              </div>
            </div>

            <Progress value={Math.min(100, (userXp / 500) * 100)} className="h-1.5" />
            <div className="flex items-center justify-between text-[10px] text-neutral-400">
              <span>Iniciante</span>
              <span>468 XP para Aprendiz</span>
            </div>
          </div>

          {/* Recorde e Sessões */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-1">
              <span className="text-[11px] text-neutral-500 flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-amber-500" /> Melhor WPM
              </span>
              <div className="text-2xl font-black text-neutral-900 dark:text-white">{bestWpm}</div>
            </div>

            <div className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-1">
              <span className="text-[11px] text-neutral-500 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-violet-500" /> Sessões
              </span>
              <div className="text-2xl font-black text-neutral-900 dark:text-white">
                {completedSessions}
              </div>
            </div>
          </div>

          {/* Metas Diárias */}
          <div className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-3">
            <h4 className="text-xs font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
              <Target className="w-4 h-4 text-violet-600" />
              Metas Diárias
            </h4>

            <div className="space-y-2 text-xs">
              <div>
                <div className="flex justify-between text-[11px] text-neutral-500 mb-1">
                  <span>Sessões: {completedSessions}/3</span>
                  <span>{Math.round((completedSessions / 3) * 100)}%</span>
                </div>
                <Progress value={(completedSessions / 3) * 100} className="h-1.5" />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-neutral-500 mb-1">
                  <span>Minutos: {Math.floor(elapsedSeconds / 60)}/15</span>
                  <span>{Math.round((Math.floor(elapsedSeconds / 60) / 15) * 100)}%</span>
                </div>
                <Progress value={(Math.floor(elapsedSeconds / 60) / 15) * 100} className="h-1.5" />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-neutral-500 mb-1">
                  <span>XP: {userXp}/200</span>
                  <span>{Math.round((userXp / 200) * 100)}%</span>
                </div>
                <Progress value={(userXp / 200) * 100} className="h-1.5" />
              </div>
            </div>
          </div>

          {/* Badges de Conquista */}
          <div className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-2">
            <h4 className="text-xs font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
              <Award className="w-4 h-4 text-violet-600" />
              Badges (0/12)
            </h4>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <Badge variant="outline" className="text-[10px] text-neutral-400 border-neutral-200">
                🔒 Primeira Sessão
              </Badge>
              <Badge variant="outline" className="text-[10px] text-neutral-400 border-neutral-200">
                🔒 Mestre da Precisão
              </Badge>
              <Badge variant="outline" className="text-[10px] text-neutral-400 border-neutral-200">
                🔒 Velocista
              </Badge>
              <Badge variant="outline" className="text-[10px] text-neutral-400 border-neutral-200">
                🔒 Profissional
              </Badge>
            </div>
            <p className="text-[10px] text-neutral-400 pt-1 text-center">
              +8 badges para desbloquear
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
