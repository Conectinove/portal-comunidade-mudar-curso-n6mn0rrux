import React, { useState, useEffect, useRef } from 'react'
import { X, Radio, Headphones, Save, RotateCcw, Pause, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  generateMagicCastScript,
  saveMagicCastScript,
  getMagicCastScript,
  generateMagicCastAudio,
  MagicCastScript,
} from '@/services/community'
import { useToast } from '@/hooks/use-toast'

interface MagicCastModalProps {
  isOpen: boolean
  onClose: () => void
  courseSlug: string
  courseTitle: string
  moduleTitle?: string
}

export function MagicCastModal({
  isOpen,
  onClose,
  courseSlug,
  courseTitle,
  moduleTitle,
}: MagicCastModalProps) {
  const { toast } = useToast()

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [generatingAudio, setGeneratingAudio] = useState(false)
  const [scriptData, setScriptData] = useState<MagicCastScript | null>(null)

  // Controle de Áudio Real (Player + Web Speech API)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentLineIndex, setCurrentLineIndex] = useState<number | null>(null)
  const [audioProgress, setAudioProgress] = useState(0)
  const speechUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null)
  const dialogScrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
      setIsPlaying(false)
      setCurrentLineIndex(null)
      return
    }

    let isMounted = true

    async function loadScript() {
      setLoading(true)
      try {
        const cached = await getMagicCastScript(courseSlug)
        if (cached?.found && cached.magiccast && isMounted) {
          setScriptData({
            title: cached.magiccast.title || `MagicCast — ${courseTitle}`,
            hosts: cached.magiccast.hosts || [
              { id: 'ana', name: 'Ana', avatar: 'A' },
              { id: 'pedro', name: 'Pedro', avatar: 'P' },
            ],
            dialogue: cached.magiccast.dialogue || [],
            audio_url: cached.magiccast.audio_url,
          })
          setLoading(false)
          return
        }

        const res = await generateMagicCastScript({
          course_slug: courseSlug,
          course_title: courseTitle,
          module_title: moduleTitle,
        })
        if (isMounted && res.success && res.script) {
          setScriptData(res.script)
        }
      } catch (err: any) {
        console.error('Erro ao carregar MagicCast:', err)
        toast({
          title: 'Erro ao carregar roteiro',
          description: err.message || 'Falha ao conectar com o gerador do MagicCast.',
          variant: 'destructive',
        })
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadScript()

    return () => {
      isMounted = false
    }
  }, [isOpen, courseSlug, courseTitle, moduleTitle, toast])

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  if (!isOpen) return null

  const handleSaveScript = async () => {
    if (!scriptData) return
    setSaving(true)
    try {
      await saveMagicCastScript({
        course_slug: courseSlug,
        course_title: courseTitle,
        title: scriptData.title,
        hosts: scriptData.hosts,
        dialogue: scriptData.dialogue,
        audio_url: scriptData.audio_url,
        audio_status: 'pronto',
      })
      toast({
        title: 'Script Salvo!',
        description: 'Roteiro do podcast educativo salvo com sucesso no banco de dados.',
      })
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar',
        description: err.message || 'Falha ao salvar roteiro.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleNewMagicCast = async () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setIsPlaying(false)
    setCurrentLineIndex(null)
    setLoading(true)

    try {
      const res = await generateMagicCastScript({
        course_slug: courseSlug,
        course_title: courseTitle,
        module_title: moduleTitle,
      })
      if (res.success && res.script) {
        setScriptData(res.script)
        toast({
          title: 'Novo MagicCast Criado!',
          description: 'Novo diálogo educativo gerado pelos apresentadores.',
        })
      }
    } catch (err: any) {
      toast({
        title: 'Erro ao gerar',
        description: err.message || 'Não foi possível gerar novo MagicCast.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const playDialogueLineSequentially = (
    index: number,
    voiceAna: SpeechSynthesisVoice | null,
    voicePedro: SpeechSynthesisVoice | null,
  ) => {
    if (!scriptData || index >= scriptData.dialogue.length) {
      setIsPlaying(false)
      setCurrentLineIndex(null)
      setAudioProgress(100)
      return
    }

    const line = scriptData.dialogue[index]
    setCurrentLineIndex(index)
    setAudioProgress(Math.round(((index + 1) / scriptData.dialogue.length) * 100))

    const utterance = new SpeechSynthesisUtterance(line.text)
    utterance.lang = 'pt-BR'
    utterance.rate = 1.05

    const isAna = line.speaker.toLowerCase().includes('ana') || line.avatar === 'A'
    if (isAna && voiceAna) {
      utterance.voice = voiceAna
      utterance.pitch = 1.15
    } else if (!isAna && voicePedro) {
      utterance.voice = voicePedro
      utterance.pitch = 0.95
    }

    utterance.onend = () => {
      playDialogueLineSequentially(index + 1, voiceAna, voicePedro)
    }

    utterance.onerror = () => {
      playDialogueLineSequentially(index + 1, voiceAna, voicePedro)
    }

    speechUtteranceRef.current = utterance
    window.speechSynthesis.speak(utterance)
  }

  const handleGenerateAndPlayAudio = async () => {
    if (!scriptData || scriptData.dialogue.length === 0) return

    if (isPlaying) {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
      setIsPlaying(false)
      return
    }

    setGeneratingAudio(true)

    try {
      await generateMagicCastAudio({
        dialogue: scriptData.dialogue,
        course_title: courseTitle,
      })

      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
        const voices = window.speechSynthesis.getVoices()
        const ptVoices = voices.filter((v) => v.lang.includes('pt') || v.lang.includes('PT'))
        const voiceAna =
          ptVoices.find(
            (v) =>
              v.name.toLowerCase().includes('female') ||
              v.name.toLowerCase().includes('maria') ||
              v.name.toLowerCase().includes('luciana') ||
              v.name.toLowerCase().includes('google'),
          ) ||
          ptVoices[0] ||
          null
        const voicePedro =
          ptVoices.find(
            (v) =>
              v.name.toLowerCase().includes('male') ||
              v.name.toLowerCase().includes('felipe') ||
              v.name.toLowerCase().includes('daniel'),
          ) ||
          ptVoices[1] ||
          ptVoices[0] ||
          null

        setIsPlaying(true)
        playDialogueLineSequentially(0, voiceAna, voicePedro)

        toast({
          title: 'Áudio Iniciado!',
          description: `Reproduzindo ${scriptData.dialogue.length} falas do MagicCast com narração em português.`,
        })
      } else {
        toast({
          title: 'Síntese de voz preparada',
          description:
            'Seu navegador não possui motor local de áudio ativo. O script está estruturado e salvo.',
        })
      }
    } catch (err: any) {
      toast({
        title: 'Erro ao gerar áudio',
        description: err.message || 'Falha ao processar áudio.',
        variant: 'destructive',
      })
    } finally {
      setGeneratingAudio(false)
    }
  }

  const handleUpdateLineText = (lineId: string, newText: string) => {
    if (!scriptData) return
    setScriptData({
      ...scriptData,
      dialogue: scriptData.dialogue.map((item) =>
        item.id === lineId ? { ...item, text: newText } : item,
      ),
    })
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-6 animate-in fade-in"
    >
      <div className="relative w-full max-w-2xl max-h-[92vh] bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Cabeçalho estilizado MagicCast */}
        <div className="pt-6 pb-4 px-6 text-center relative border-b border-slate-100 dark:border-slate-800/80">
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="absolute top-4 right-4 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </Button>

          <div className="inline-flex items-center gap-2.5 mb-1.5">
            <span className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 via-purple-500 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-purple-500/20">
              <Radio className="w-5 h-5" />
            </span>
            <h2 className="text-2xl font-bold bg-gradient-to-r from-purple-700 via-indigo-700 to-purple-800 dark:from-purple-300 dark:to-indigo-300 bg-clip-text text-transparent">
              MagicCast
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Revise e edite o script do MagicCast
          </p>

          {isPlaying && (
            <div className="mt-3 w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-purple-600 to-indigo-600 h-full transition-all duration-300"
                style={{ width: `${audioProgress}%` }}
              />
            </div>
          )}
        </div>

        {/* Lista de Diálogo com Altura Livre para não cortar o último balão */}
        <div
          ref={dialogScrollRef}
          className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4"
          style={{ minHeight: '340px' }}
        >
          {loading && (
            <div className="py-20 flex flex-col items-center justify-center text-center">
              <Loader2 className="w-8 h-8 animate-spin text-purple-600 mb-3" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Criando roteiro do podcast com inteligência artificial...
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Conectando Ana e Pedro ao conteúdo de {courseTitle}
              </p>
            </div>
          )}

          {!loading &&
            scriptData?.dialogue &&
            scriptData.dialogue.map((line, idx) => {
              const isAna = line.speaker.toLowerCase().includes('ana') || line.avatar === 'A'
              const isCurrentlySpeaking = currentLineIndex === idx

              return (
                <div
                  key={line.id || `line-${idx}`}
                  className={`flex items-start gap-3 transition-all duration-200 ${
                    isAna ? 'flex-row' : 'flex-row-reverse'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-sm shrink-0 ${
                      isAna ? 'bg-purple-600' : 'bg-purple-500'
                    } ${isCurrentlySpeaking ? 'ring-4 ring-purple-300 animate-pulse' : ''}`}
                  >
                    {line.avatar || (isAna ? 'A' : 'P')}
                  </div>

                  <div
                    className={`flex flex-col max-w-[82%] sm:max-w-[85%] ${
                      isAna ? 'items-start' : 'items-end'
                    }`}
                  >
                    <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 mb-1 px-1">
                      {line.speaker}
                    </span>

                    <div
                      className={`rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed transition-all duration-150 ${
                        isAna
                          ? 'bg-purple-50/90 dark:bg-purple-950/40 text-slate-800 dark:text-slate-200 rounded-tl-sm border border-purple-100/80 dark:border-purple-900/50'
                          : 'bg-purple-50/70 dark:bg-purple-900/30 text-slate-800 dark:text-slate-200 rounded-tr-sm border border-purple-100/60 dark:border-purple-800/40'
                      } ${
                        isCurrentlySpeaking
                          ? 'ring-2 ring-purple-500 shadow-md bg-purple-100 dark:bg-purple-900/60'
                          : ''
                      }`}
                    >
                      <textarea
                        value={line.text}
                        onChange={(e) => handleUpdateLineText(line.id, e.target.value)}
                        rows={Math.max(2, Math.ceil(line.text.length / 55))}
                        className="w-full bg-transparent resize-none focus:outline-none focus:ring-0 text-slate-800 dark:text-slate-100"
                      />
                    </div>
                  </div>
                </div>
              )
            })}

          <div className="h-4" />
        </div>

        {/* Rodapé com 4 Botões Principais conforme captura do usuário */}
        <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Button
              onClick={handleSaveScript}
              disabled={saving || loading || !scriptData}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white rounded-xl py-2.5 font-medium text-xs sm:text-sm gap-2 shadow-sm"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Salvar script
            </Button>

            <Button
              onClick={handleGenerateAndPlayAudio}
              disabled={generatingAudio || loading || !scriptData}
              className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl py-2.5 font-medium text-xs sm:text-sm gap-2 shadow-md shadow-purple-500/20"
            >
              {generatingAudio ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4 fill-white" />
              ) : (
                <Headphones className="w-4 h-4" />
              )}
              {isPlaying ? 'Pausar áudio' : 'Gerar áudio'}
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Button
              variant="outline"
              onClick={onClose}
              className="w-full rounded-xl py-2.5 text-xs sm:text-sm border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Voltar
            </Button>

            <Button
              variant="outline"
              onClick={handleNewMagicCast}
              disabled={loading}
              className="w-full rounded-xl py-2.5 text-xs sm:text-sm border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 gap-2"
            >
              <RotateCcw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Novo MagicCast
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
