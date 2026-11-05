// src/components/typing/editor/PrintPreviewModal.tsx
// Modal de prévia de impressão fiel em folha A4 com cabeçalho "Portal MudarCurso",
// rodapé "Página X de Y", margens de 20mm e botão de disparo direto do window.print().

import { useEffect, useRef, useState } from 'react'
import { Printer, X, ZoomIn, ZoomOut, FileText, CheckCircle2 } from 'lucide-react'

interface PrintPreviewModalProps {
  open: boolean
  onClose: () => void
  documentTitle: string
  htmlContent: string
  fontFamily?: string
}

export function PrintPreviewModal({
  open,
  onClose,
  documentTitle,
  htmlContent,
  fontFamily = 'Arial, sans-serif',
}: PrintPreviewModalProps) {
  const [zoom, setZoom] = useState<number>(100)
  const [totalPages, setTotalPages] = useState<number>(1)
  const a4SheetRef = useRef<HTMLDivElement>(null)

  // Mede altura e estima o número de páginas A4 (297mm ≈ 1123px a 96dpi)
  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => {
      const el = a4SheetRef.current
      if (el) {
        const height = el.scrollHeight
        // Cada página A4 padrão tem ~1123px de altura a 96dpi
        const pages = Math.max(1, Math.ceil(height / 1123))
        setTotalPages(pages)
      }
    }, 120)
    return () => window.clearTimeout(timer)
  }, [open, htmlContent])

  if (!open) return null

  const handlePrint = () => {
    window.print()
  }

  const currentDate = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-neutral-900/80 backdrop-blur-sm print:hidden">
      {/* Barra superior de controle */}
      <header className="flex items-center justify-between px-6 py-3 bg-neutral-900 text-white border-b border-neutral-800 shadow-md">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-violet-600/20 text-violet-400">
            <Printer className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold flex items-center gap-2">
              Prévia de Impressão A4
              <span className="text-xs font-normal text-neutral-400">
                ({totalPages} {totalPages === 1 ? 'página' : 'páginas'})
              </span>
            </h2>
            <p className="text-xs text-neutral-400 truncate max-w-md">
              {documentTitle || 'Currículo Profissional'} · Portal MudarCurso
            </p>
          </div>
        </div>

        {/* Controles centrais de zoom */}
        <div className="flex items-center gap-2 bg-neutral-800/80 px-3 py-1.5 rounded-lg border border-neutral-700">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(60, z - 10))}
            className="p-1 hover:text-violet-400 transition"
            title="Diminuir zoom"
            aria-label="Diminuir zoom"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono font-semibold min-w-12 text-center text-neutral-200">
            {zoom}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(140, z + 10))}
            className="p-1 hover:text-violet-400 transition"
            title="Aumentar zoom"
            aria-label="Aumentar zoom"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(100)}
            className="text-[11px] text-neutral-400 hover:text-white px-1.5 py-0.5 rounded"
          >
            100%
          </button>
        </div>

        {/* Ações: Imprimir e Fechar */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold shadow-md transition"
          >
            <Printer className="w-4 h-4" />
            Imprimir agora (Ctrl+P)
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition"
            title="Fechar prévia"
            aria-label="Fechar prévia"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Área rolável com a folha A4 centralizada */}
      <div className="flex-1 overflow-auto p-8 flex justify-center items-start bg-neutral-950/60">
        <div
          style={{
            transform: `scale(${zoom / 100})`,
            transformOrigin: 'top center',
            transition: 'transform 0.15s ease-out',
          }}
          className="my-4"
        >
          {/* Folha A4 (210mm x 297mm proporcional) */}
          <article
            ref={a4SheetRef}
            style={{
              width: '210mm',
              minHeight: '297mm',
              fontFamily,
            }}
            className="relative bg-white text-neutral-900 shadow-2xl rounded-sm p-[20mm] flex flex-col justify-between border border-neutral-300"
          >
            {/* Cabeçalho "Portal MudarCurso" */}
            <header className="pb-3 mb-6 border-b border-neutral-300 flex items-center justify-between text-xs text-neutral-500">
              <div className="flex items-center gap-2 font-semibold text-neutral-700">
                <FileText className="w-4 h-4 text-violet-600" />
                <span className="font-bold text-violet-700 tracking-wide">PORTAL MUDARCURSO</span>
                <span className="text-neutral-400">•</span>
                <span>Laboratório de Prática</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[11px] text-neutral-400">{currentDate}</span>
                <span className="px-1.5 py-0.5 rounded bg-violet-100 text-violet-700 text-[10px] font-bold">
                  A4
                </span>
              </div>
            </header>

            {/* Conteúdo HTML do documento */}
            <main
              className="flex-1 text-[13.5px] leading-relaxed text-neutral-900 editor-rendered-content"
              dangerouslySetInnerHTML={{ __html: htmlContent }}
            />

            {/* Rodapé "Página X de Y" */}
            <footer className="pt-4 mt-8 border-t border-neutral-300 flex items-center justify-between text-[11px] text-neutral-500">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Documento oficial elaborado no Editor Avançado v2.0</span>
              </div>
              <div className="font-mono font-semibold text-neutral-700">
                Página 1 de {totalPages}
              </div>
            </footer>
          </article>
        </div>
      </div>
    </div>
  )
}
