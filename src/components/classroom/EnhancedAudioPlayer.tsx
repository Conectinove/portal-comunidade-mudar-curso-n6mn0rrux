import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
  RotateCw,
  Gauge,
  Download,
  History,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  getLessonMediaProgress,
  saveLessonMediaProgress,
} from '@/services/lessonMediaProgressService'

interface EnhancedAudioPlayerProps {
  src: string
  title?: string
  subtitle?: string
  className?: string
  compact?: boolean
  allowDownload?: boolean
  downloadFileName?: string
  lessonId?: string
  userId?: string
  mediaId?: string
  initialPosition?: number
  onPositionChange?: (currentTime: number, duration: number) => void
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2] as const

function formatAudioTime(seconds: number): string {
  if (!seconds || isNaN(seconds) || seconds < 0) return '00:00'
  const totalSecs = Math.floor(seconds)
  const mins = Math.floor(totalSecs / 60)
  const secs = totalSecs % 60
  const formattedMins = String(mins).padStart(2, '0')
  const formattedSecs = String(secs).padStart(2, '0')
  return `${formattedMins}:${formattedSecs}`
}

/**
 * Player de Áudio dedicado e refinado para o fluxo da aula:
 * - Play / Pause real com tratamento de erro
 * - Barra de progresso clicável e arrastável (seek)
 * - Tempo atual e tempo total formatados (mm:ss)
 * - Saltos rápidos (-10s / +10s)
 * - Controle de velocidade de reprodução (0.75x, 1x, 1.25x, 1.5x, 2x)
 * - Identidade visual alinhada com o portal
 */
export const EnhancedAudioPlayer: React.FC<EnhancedAudioPlayerProps> = ({
  src,
  title = 'Áudio da Aula / Podcast Narrado',
  subtitle = 'Ouça a explicação ou narração complementar',
  className = '',
  compact = false,
  allowDownload = true,
  downloadFileName,
  lessonId,
  userId,
  mediaId,
  initialPosition,
  onPositionChange,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const progressBarRef = useRef<HTMLDivElement | null>(null)

  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [speed, setSpeed] = useState<number>(1)
  const [volume, setVolume] = useState<number>(1)
  const [isMuted, setIsMuted] = useState(false)
  const [isSeeking, setIsSeeking] = useState(false)
  const [savedResumeTime, setSavedResumeTime] = useState<number | null>(null)
  const lastSaveTimeRef = useRef<number>(0)
  const hasInitializedResumeRef = useRef(false)

  // Carrega histórico de reprodução persistido (se lessonId informado)
  useEffect(() => {
    hasInitializedResumeRef.current = false
    setSavedResumeTime(null)

    if (!lessonId && !initialPosition) return

    let isMounted = true

    const loadHistory = async () => {
      try {
        let resumeSec = initialPosition || 0
        let loadedSpeed = 1
        let loadedVolume = 1

        if (lessonId) {
          const progress = await getLessonMediaProgress(
            userId || '',
            lessonId,
            mediaId || 'audio-primary',
          )
          if (progress && isMounted) {
            if (
              progress.current_time &&
              progress.current_time > 3 &&
              (!progress.duration || progress.current_time < progress.duration - 2)
            ) {
              resumeSec = progress.current_time
              setSavedResumeTime(progress.current_time)
            }
            if (progress.playback_rate && SPEED_OPTIONS.includes(progress.playback_rate as any)) {
              loadedSpeed = progress.playback_rate
              setSpeed(loadedSpeed)
              if (audioRef.current) audioRef.current.playbackRate = loadedSpeed
            }
            if (typeof progress.volume === 'number') {
              loadedVolume = Math.min(1, Math.max(0, progress.volume))
              setVolume(loadedVolume)
              if (audioRef.current) audioRef.current.volume = loadedVolume
            }
          }
        }

        if (resumeSec > 0 && isMounted) {
          setSavedResumeTime(resumeSec)
        }
      } catch (err) {
        console.warn('Erro ao carregar histórico de áudio:', err)
      }
    }

    void loadHistory()

    return () => {
      isMounted = false
    }
  }, [lessonId, userId, initialPosition, src])

  // Salva periodicamente a posição
  const persistProgress = useCallback(
    (curTime: number, dur: number, force = false) => {
      if (!lessonId) return
      const now = Date.now()
      // Salva a cada ~4 segundos ou quando forçado (pause/seek/ended)
      if (!force && now - lastSaveTimeRef.current < 4000) return
      lastSaveTimeRef.current = now

      void saveLessonMediaProgress({
        userId: userId || '',
        lessonId,
        mediaId: mediaId || 'audio-primary',
        mediaType: 'audio',
        currentTime: curTime,
        duration: dur,
        playbackRate: speed,
        volume: isMuted ? 0 : volume,
        completed: dur > 0 && curTime >= dur - 2,
      })
    },
    [lessonId, userId, speed, volume, isMuted],
  )

  // Atualização do tempo atual
  const handleTimeUpdate = () => {
    if (!audioRef.current || isSeeking) return
    const cur = audioRef.current.currentTime
    const dur = audioRef.current.duration || duration
    setCurrentTime(cur)
    onPositionChange?.(cur, dur)
    persistProgress(cur, dur)
  }

  // Carregamento de metadados (duração) e restauração de ponto de parada
  const handleLoadedMetadata = () => {
    if (!audioRef.current) return
    const dur = audioRef.current.duration
    if (dur && !isNaN(dur) && isFinite(dur)) {
      setDuration(dur)
    }
    // Aplica volume e velocidade
    audioRef.current.playbackRate = speed
    audioRef.current.volume = isMuted ? 0 : volume

    // Se houver tempo de retomada e ainda não inicializou
    if (savedResumeTime && savedResumeTime > 0 && !hasInitializedResumeRef.current) {
      hasInitializedResumeRef.current = true
      audioRef.current.currentTime = savedResumeTime
      setCurrentTime(savedResumeTime)
    }
  }

  // Ação manual: Retomar de X:XX
  const handleResumeClick = () => {
    if (!audioRef.current || !savedResumeTime) return
    audioRef.current.currentTime = savedResumeTime
    setCurrentTime(savedResumeTime)
    void togglePlay()
  }

  // Toggle Play / Pause
  const togglePlay = async () => {
    if (!audioRef.current) return
    if (isPlaying) {
      audioRef.current.pause()
      setIsPlaying(false)
      persistProgress(audioRef.current.currentTime, audioRef.current.duration || duration, true)
    } else {
      try {
        await audioRef.current.play()
        setIsPlaying(true)
      } catch (err) {
        console.warn('Erro ao reproduzir áudio:', err)
      }
    }
  }

  // Mudança de velocidade
  const cycleSpeed = () => {
    const currentIdx = SPEED_OPTIONS.indexOf(speed as any)
    const nextIdx = currentIdx === -1 || currentIdx >= SPEED_OPTIONS.length - 1 ? 0 : currentIdx + 1
    const nextSpeed = SPEED_OPTIONS[nextIdx]
    setSpeed(nextSpeed)
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed
      persistProgress(audioRef.current.currentTime, audioRef.current.duration || duration, true)
    }
  }

  // Toggle Mute / Volume
  const toggleMute = () => {
    if (!audioRef.current) return
    const nextMuted = !isMuted
    setIsMuted(nextMuted)
    audioRef.current.volume = nextMuted ? 0 : volume
  }

  // Pular -10s ou +10s
  const skipTime = (delta: number) => {
    if (!audioRef.current) return
    const newTime = Math.max(0, Math.min(duration || 0, audioRef.current.currentTime + delta))
    audioRef.current.currentTime = newTime
    setCurrentTime(newTime)
    persistProgress(newTime, duration, true)
  }

  // Cálculo de posição no seek
  const calculateSeekTime = useCallback(
    (clientX: number) => {
      if (!progressBarRef.current || !duration) return 0
      const rect = progressBarRef.current.getBoundingClientRect()
      const clickX = Math.max(0, Math.min(clientX - rect.left, rect.width))
      const pct = clickX / rect.width
      return pct * duration
    },
    [duration],
  )

  const handleSeekStart = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!duration) return
    setIsSeeking(true)
    const targetTime = calculateSeekTime(e.clientX)
    setCurrentTime(targetTime)
    if (audioRef.current) {
      audioRef.current.currentTime = targetTime
    }

    const onMouseMove = (moveEvt: MouseEvent) => {
      const movedTime = calculateSeekTime(moveEvt.clientX)
      setCurrentTime(movedTime)
      if (audioRef.current) {
        audioRef.current.currentTime = movedTime
      }
    }

    const onMouseUp = () => {
      setIsSeeking(false)
      if (audioRef.current) {
        persistProgress(audioRef.current.currentTime, audioRef.current.duration || duration, true)
      }
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }

    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
  }

  // Touch seek para mobile
  const handleTouchSeek = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!duration || !e.touches[0]) return
    const targetTime = calculateSeekTime(e.touches[0].clientX)
    setCurrentTime(targetTime)
    if (audioRef.current) {
      audioRef.current.currentTime = targetTime
    }
  }

  // Aplica velocidade inicial ou quando src mudar
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed
    }
  }, [speed, src])

  // Desmontagem: salva progresso final
  useEffect(() => {
    return () => {
      if (audioRef.current && lessonId) {
        const cur = audioRef.current.currentTime
        const dur = audioRef.current.duration || 0
        if (cur > 0) {
          void saveLessonMediaProgress({
            userId: userId || '',
            lessonId,
            mediaId: mediaId || 'audio-primary',
            mediaType: 'audio',
            currentTime: cur,
            duration: dur,
            playbackRate: speed,
            volume: isMuted ? 0 : volume,
            completed: dur > 0 && cur >= dur - 2,
          })
        }
      }
    }
  }, [lessonId, userId, speed, volume, isMuted])

  const progressPct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0

  // Modo Compacto (ideal para Flashcards e itens inline pequenos)
  if (compact) {
    return (
      <div
        className={`rounded-xl border border-violet-200/90 bg-white/95 p-2 shadow-xs flex items-center gap-2 ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        <audio
          ref={audioRef}
          src={src}
          preload="metadata"
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => {
            setIsPlaying(false)
            setCurrentTime(0)
            persistProgress(0, duration, true)
          }}
          className="hidden"
        />

        <Button
          type="button"
          size="sm"
          onClick={() => void togglePlay()}
          className="h-7 w-7 p-0 rounded-lg bg-[#8031dc] hover:bg-[#6c24be] text-white shrink-0 shadow-2xs"
          title={isPlaying ? 'Pausar áudio' : 'Ouvir pronúncia / áudio'}
        >
          {isPlaying ? (
            <Pause className="w-3.5 h-3.5 fill-current" />
          ) : (
            <Play className="w-3.5 h-3.5 fill-current" />
          )}
        </Button>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
            <span className="truncate text-violet-950 font-medium">
              {title || 'Áudio do Flashcard'}
            </span>
            <span className="font-mono text-neutral-500 shrink-0">
              {formatAudioTime(currentTime)} / {duration > 0 ? formatAudioTime(duration) : '--:--'}
            </span>
          </div>

          <div
            ref={progressBarRef}
            role="slider"
            aria-valuemin={0}
            aria-valuemax={duration || 100}
            aria-valuenow={currentTime}
            tabIndex={0}
            onMouseDown={handleSeekStart}
            onTouchStart={handleTouchSeek}
            onTouchMove={handleTouchSeek}
            className="group relative h-1.5 w-full bg-violet-100 rounded-full cursor-pointer select-none"
          >
            <div
              className="absolute inset-y-0 left-0 bg-[#8031dc] rounded-full"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {allowDownload && src && (
          <a
            href={src}
            download={downloadFileName || 'audio-flashcard.mp3'}
            target="_blank"
            rel="noreferrer"
            className="h-7 w-7 rounded-lg text-neutral-500 hover:text-violet-700 hover:bg-violet-100/60 inline-flex items-center justify-center shrink-0 transition"
            title="Baixar áudio"
            onClick={(e) => e.stopPropagation()}
          >
            <Download className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    )
  }

  return (
    <div
      className={`rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50/90 via-white to-purple-50/70 p-4 sm:p-5 shadow-sm space-y-3.5 ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          setIsPlaying(false)
          setCurrentTime(0)
        }}
        className="hidden"
      />

      {/* Cabeçalho do player com metadados e botão de play/pause principal */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[#8031dc] text-white flex items-center justify-center shrink-0 shadow-md shadow-violet-200">
            <Volume2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-extrabold text-neutral-900 truncate tracking-tight">
              {title}
            </h4>
            <p className="text-[11px] text-neutral-500 truncate">{subtitle}</p>
          </div>
        </div>

        {/* Controles de reprodução: Play/Pause, Saltos, Velocidade e Download */}
        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => skipTime(-10)}
            title="Voltar 10 segundos"
            className="h-8 w-8 p-0 rounded-xl text-neutral-600 hover:text-violet-700 hover:bg-violet-100/60"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => void togglePlay()}
            className="h-9 px-3.5 rounded-xl bg-[#8031dc] hover:bg-[#6c24be] text-white text-xs font-black gap-1.5 shadow-xs transition"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5 fill-current" />
                <span>Pausar</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Tocar</span>
              </>
            )}
          </Button>

          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => skipTime(10)}
            title="Avançar 10 segundos"
            className="h-8 w-8 p-0 rounded-xl text-neutral-600 hover:text-violet-700 hover:bg-violet-100/60"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={cycleSpeed}
            title="Alterar velocidade de reprodução"
            className="h-8 px-2 rounded-xl border-violet-200 bg-white hover:bg-violet-50 text-violet-800 text-[11px] font-black font-mono shadow-2xs gap-1"
          >
            <Gauge className="w-3 h-3 text-violet-600" />
            <span>{speed}x</span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={toggleMute}
            title={isMuted ? 'Ativar som' : 'Silenciar'}
            className="h-8 w-8 p-0 rounded-xl text-neutral-600 hover:text-violet-700 hover:bg-violet-100/60"
          >
            {isMuted ? (
              <VolumeX className="w-3.5 h-3.5 text-rose-500" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
          </Button>

          {allowDownload && src && (
            <a
              href={src}
              download={downloadFileName || 'audio-aula.mp3'}
              target="_blank"
              rel="noreferrer"
              className="h-8 px-2.5 rounded-xl border border-violet-200 bg-white hover:bg-violet-50 text-violet-800 text-[11px] font-bold shadow-2xs inline-flex items-center gap-1 transition"
              title="Baixar arquivo de áudio"
            >
              <Download className="w-3.5 h-3.5 text-violet-600" />
              <span className="hidden sm:inline">Baixar</span>
            </a>
          )}
        </div>
      </div>

      {/* Banner / Indicação de Retomada se o aluno já tinha escutado parte do áudio */}
      {savedResumeTime &&
        savedResumeTime > 5 &&
        Math.abs(currentTime - savedResumeTime) > 2 &&
        !isPlaying && (
          <div className="flex items-center justify-between p-2 sm:px-3 rounded-xl bg-violet-100/70 border border-violet-200 text-xs">
            <div className="flex items-center gap-2 text-violet-950 font-medium">
              <History className="w-3.5 h-3.5 text-[#8031dc] shrink-0" />
              <span>
                Você parou em{' '}
                <strong className="font-mono text-[#8031dc]">
                  {formatAudioTime(savedResumeTime)}
                </strong>
              </span>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={handleResumeClick}
              className="h-7 px-2.5 text-[11px] font-bold rounded-lg bg-[#8031dc] hover:bg-[#6c24be] text-white shadow-2xs"
            >
              Retomar de {formatAudioTime(savedResumeTime)}
            </Button>
          </div>
        )}

      {/* Barra de Progresso Interativa com Seek e Timer */}
      <div className="space-y-1.5 pt-1">
        <div
          ref={progressBarRef}
          role="slider"
          aria-valuemin={0}
          aria-valuemax={duration || 100}
          aria-valuenow={currentTime}
          tabIndex={0}
          onMouseDown={handleSeekStart}
          onTouchStart={handleTouchSeek}
          onTouchMove={handleTouchSeek}
          className="group relative h-2.5 w-full bg-violet-200/60 rounded-full cursor-pointer overflow-visible select-none transition-all hover:h-3"
        >
          {/* Preenchimento do progresso */}
          <div
            className="absolute inset-y-0 left-0 bg-[#8031dc] rounded-full transition-all duration-75 relative"
            style={{ width: `${progressPct}%` }}
          >
            {/* Indicador visual de ponteiro no topo da barra */}
            <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-3.5 h-3.5 bg-white border-2 border-[#8031dc] rounded-full shadow-md scale-0 group-hover:scale-100 transition-transform" />
          </div>
        </div>

        {/* Marcadores de tempo: decorrido e restante/total */}
        <div className="flex items-center justify-between text-[11px] font-mono font-bold text-neutral-500">
          <span className="text-violet-900">{formatAudioTime(currentTime)}</span>
          <span className="text-neutral-400">
            {duration > 0 ? formatAudioTime(duration) : 'Carregando...'}
          </span>
        </div>
      </div>
    </div>
  )
}
