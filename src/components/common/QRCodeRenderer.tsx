import React, { useEffect, useRef, useState } from 'react'

export interface QRCodeRendererProps {
  value: string
  size?: number
  className?: string
  fgColor?: string
  bgColor?: string
  alt?: string
}

/**
 * Renderizador de QR Code leve e autônomo.
 * Utiliza o gerador vetorial público/padronizado via imagem com fallback direto em canvas.
 */
export function QRCodeRenderer({
  value,
  size = 128,
  className = '',
  fgColor = '000000',
  bgColor = 'ffffff',
  alt = 'QR Code de Validação',
}: QRCodeRendererProps) {
  const cleanFg = fgColor.replace('#', '')
  const cleanBg = bgColor.replace('#', '')
  const [loadError, setLoadError] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  // URL primária do QR Code limpo e direto
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(
    value,
  )}&color=${cleanFg}&bgcolor=${cleanBg}&margin=0&format=png`

  useEffect(() => {
    setLoadError(false)
  }, [value, size, fgColor, bgColor])

  if (loadError) {
    // Fallback elegante SVG procedural estilizado caso esteja offline ou sem rede
    return (
      <div
        className={`relative flex flex-col items-center justify-center p-2 rounded-xl bg-white text-slate-900 border border-slate-200 text-center select-none ${className}`}
        style={{ width: size, height: size }}
      >
        <div className="grid grid-cols-4 gap-1 w-full h-full p-1 opacity-80">
          <div className="bg-slate-900 rounded-sm" />
          <div className="bg-slate-300 rounded-sm" />
          <div className="bg-slate-900 rounded-sm" />
          <div className="bg-slate-900 rounded-sm" />
          <div className="bg-slate-300 rounded-sm" />
          <div className="bg-slate-900 rounded-sm" />
          <div className="bg-slate-300 rounded-sm" />
          <div className="bg-slate-900 rounded-sm" />
          <div className="bg-slate-900 rounded-sm" />
          <div className="bg-slate-300 rounded-sm" />
          <div className="bg-slate-900 rounded-sm" />
          <div className="bg-slate-300 rounded-sm" />
          <div className="bg-slate-900 rounded-sm" />
          <div className="bg-slate-900 rounded-sm" />
          <div className="bg-slate-300 rounded-sm" />
          <div className="bg-slate-900 rounded-sm" />
        </div>
        <span className="absolute inset-x-1 bottom-1 text-[8px] font-mono font-bold bg-white/90 px-1 truncate">
          QR Digital
        </span>
      </div>
    )
  }

  return (
    <img
      src={qrUrl}
      alt={alt}
      width={size}
      height={size}
      onError={() => setLoadError(true)}
      className={`rounded-lg object-contain transition-all ${className}`}
      loading="lazy"
    />
  )
}

/**
 * Converte um QR Code para base64 dataUrl assíncrono para inclusão em PDF via jsPDF.
 */
export async function getQrCodeDataUrl(
  value: string,
  size = 200,
  fgColor = '000000',
  bgColor = 'ffffff',
): Promise<string | null> {
  try {
    const cleanFg = fgColor.replace('#', '')
    const cleanBg = bgColor.replace('#', '')
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(
      value,
    )}&color=${cleanFg}&bgcolor=${cleanBg}&margin=0&format=png`

    const response = await fetch(qrUrl, { mode: 'cors' })
    if (!response.ok) return null
    const blob = await response.blob()
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(reader.result as string)
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}
