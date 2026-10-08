import React, { useState } from 'react'
import { Code2, X, AlertCircle, Check, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'

export interface MagicEmbedModalProps {
  open: boolean
  onClose: () => void
  onInsertEmbed: (data: {
    title?: string
    embedCode: string
    embedUrl: string
    embedHeight: string
  }) => void
}

/**
 * Sanitiza e extrai a URL real de iframe ou converte links comuns (YouTube, Spotify, Vimeo, SlideShare)
 */
export function parseAndSanitizeEmbed(rawInput: string): {
  valid: boolean
  url: string | null
  error?: string
} {
  if (!rawInput || !rawInput.trim()) {
    return { valid: false, url: null, error: 'O código de embed ou link não pode estar vazio.' }
  }

  const trimmed = rawInput.trim()

  // 1. Extração de src de <iframe ... src="..." ...> ou [iframe src='...']
  const iframeSrcMatch = trimmed.match(/src\s*=\s*["']([^"']+)["']/i)
  if (iframeSrcMatch && iframeSrcMatch[1]) {
    const src = iframeSrcMatch[1].trim()
    if (!/^https?:\/\//i.test(src)) {
      return {
        valid: false,
        url: null,
        error: 'A URL do iframe precisa usar protocolo seguro HTTP ou HTTPS.',
      }
    }
    return { valid: true, url: src }
  }

  // 2. Se for link direto do YouTube
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([^"&?/\s]{11})/i,
  )
  if (ytMatch && ytMatch[1]) {
    return { valid: true, url: `https://www.youtube.com/embed/${ytMatch[1]}` }
  }

  // 3. Se for link direto do Spotify
  const spotifyTrackMatch = trimmed.match(
    /open\.spotify\.com\/(track|album|playlist|episode)\/([a-zA-Z0-9]+)/i,
  )
  if (spotifyTrackMatch && spotifyTrackMatch[1] && spotifyTrackMatch[2]) {
    return {
      valid: true,
      url: `https://open.spotify.com/embed/${spotifyTrackMatch[1]}/${spotifyTrackMatch[2]}?utm_source=generator`,
    }
  }

  // 4. Se for link direto do Vimeo
  const vimeoMatch = trimmed.match(/vimeo\.com\/(\d+)/i)
  if (vimeoMatch && vimeoMatch[1]) {
    return { valid: true, url: `https://player.vimeo.com/video/${vimeoMatch[1]}` }
  }

  // 5. Se for URL direta HTTP/HTTPS (SlideShare, H5P, etc.)
  if (/^https?:\/\/[^\s]+$/i.test(trimmed)) {
    return { valid: true, url: trimmed }
  }

  return {
    valid: false,
    url: null,
    error:
      'Código embed ou URL não reconhecida. Certifique-se de colar a tag <iframe> fornecida pela plataforma ou o link direto.',
  }
}

export function MagicEmbedModal({ open, onClose, onInsertEmbed }: MagicEmbedModalProps) {
  const [title, setTitle] = useState('')
  const [embedCode, setEmbedCode] = useState('')
  const [height, setHeight] = useState('400px')
  const [validationError, setValidationError] = useState<string | null>(null)
  const [previewActive, setPreviewActive] = useState(false)

  if (!open) return null

  const handleValidation = () => {
    const parsed = parseAndSanitizeEmbed(embedCode)
    if (!parsed.valid || !parsed.url) {
      setValidationError(parsed.error || 'Código de embed inválido.')
      return null
    }
    setValidationError(null)
    return parsed.url
  }

  const handleConfirm = () => {
    const validUrl = handleValidation()
    if (!validUrl) return

    // Normalizar altura
    let cleanHeight = height.trim()
    if (!cleanHeight.endsWith('px') && !cleanHeight.endsWith('%') && !cleanHeight.endsWith('vh')) {
      cleanHeight = `${cleanHeight}px`
    }

    onInsertEmbed({
      title: title.trim() || undefined,
      embedCode: embedCode.trim(),
      embedUrl: validUrl,
      embedHeight: cleanHeight || '400px',
    })

    toast.success('Conteúdo Embed inserido no módulo!')
    onClose()
  }

  const parsedUrl = embedCode.trim() ? parseAndSanitizeEmbed(embedCode).url : null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl rounded-3xl bg-slate-900 border border-violet-800/60 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* CABEÇALHO CONFORME CAPTURA 2 */}
        <div className="p-5 sm:p-6 flex items-start justify-between border-b border-violet-900/30">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-violet-400 font-bold">&lt;/&gt;</span>
              <h2 className="text-base sm:text-lg font-black text-white">Inserir Conteúdo Embed</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Cole o código de embed de plataformas como SlideShare, Spotify, H5P, YouTube, etc.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition"
            title="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* CORPO DO FORMULÁRIO CONFORME CAPTURA 2 */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 text-slate-200">
          {/* Card de Aviso Conforme Captura 2 */}
          <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 flex items-center gap-2.5 text-xs text-slate-300">
            <AlertCircle className="h-4 w-4 text-slate-400 shrink-0" />
            <span>Certifique-se de usar apenas códigos embed de fontes confiáveis.</span>
          </div>

          {/* Campo: Título (Opcional) */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-300 block">Título (Opcional)</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Apresentação do Curso"
              className="bg-slate-950/60 border-violet-600/60 focus:border-violet-500 text-white text-xs h-10 rounded-xl"
            />
            <p className="text-[10px] text-slate-400">Um título ajuda a identificar o conteúdo</p>
          </div>

          {/* Campo: Código de Embed * */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-300 block">Código de Embed *</label>
              {parsedUrl && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setPreviewActive(!previewActive)}
                  className="h-6 px-2 text-[10px] text-violet-300 hover:text-white font-bold"
                >
                  <Eye className="h-3 w-3 mr-1" />
                  {previewActive ? 'Ocultar Prévia' : 'Ver Prévia'}
                </Button>
              )}
            </div>

            <Textarea
              value={embedCode}
              onChange={(e) => {
                setEmbedCode(e.target.value)
                if (validationError) setValidationError(null)
              }}
              rows={4}
              placeholder="[iframe src='...' width='100%' height='400'][/iframe]"
              className="bg-slate-950/60 border-slate-800 focus:border-violet-500 font-mono text-xs text-slate-200 rounded-xl resize-y"
            />
            <p className="text-[10px] text-slate-400">
              Cole aqui o código de embed fornecido pela plataforma
            </p>

            {validationError && (
              <p className="text-xs font-medium text-rose-400 flex items-center gap-1.5 pt-1">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {validationError}
              </p>
            )}
          </div>

          {/* Campo: Altura do Container */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-300 block">Altura do Container</label>
            <Input
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              placeholder="400px"
              className="bg-slate-950/60 border-slate-800 text-white text-xs h-10 rounded-xl"
            />
          </div>

          {/* Prévia em tempo real quando solicitada ou detectada */}
          {previewActive && parsedUrl && (
            <div className="space-y-2 pt-2 border-t border-violet-900/30">
              <span className="text-xs font-bold text-violet-300 flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5" />
                Prévia ao Vivo do Embed:
              </span>
              <div
                className="w-full rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-inner"
                style={{ height: height || '400px', maxHeight: '350px' }}
              >
                <iframe
                  src={parsedUrl}
                  title={title || 'Prévia do embed'}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          )}
        </div>

        {/* RODAPÉ COM AÇÕES */}
        <div className="p-4 sm:p-5 border-t border-violet-900/30 bg-slate-950/60 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-9 px-4 text-xs font-bold text-slate-400 hover:text-white rounded-xl"
          >
            Cancelar
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={handleConfirm}
            className="h-9 px-5 rounded-xl bg-gradient-to-r from-violet-600 to-pink-500 hover:opacity-95 text-white font-bold text-xs gap-1.5 shadow-md shadow-pink-500/20"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Inserir Embed</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
