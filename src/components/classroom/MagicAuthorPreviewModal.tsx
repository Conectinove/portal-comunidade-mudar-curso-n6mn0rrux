import React, { useState, useRef } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Eye,
  AlertTriangle,
  Monitor,
  Sparkles,
  X,
  ChevronUp,
  ChevronDown,
  Navigation,
} from 'lucide-react'
import { MagicAuthorPlayerBlock } from './MagicAuthorPlayerBlock'
import { CentralMonetizationBlockRenderer } from '@/components/central/CentralMonetizationBlockRenderer'
import {
  CentralProductCheckoutModal,
  ProductCheckoutItem,
} from '@/components/central/CentralProductCheckoutModal'

export interface MagicAuthorPreviewModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  blocks: any[]
  lessonTitle?: string
  courseTitle?: string
  postId?: string
  enabledBlocksConfig?: Record<string, boolean>
  isBlockTypeEnabled?: (type: string) => boolean
}

/**
 * Mapeamento dos tipos técnicos de blocos para nomes amigáveis em português.
 * Se o tipo for 'magicvideo', exibe 'MagicVideo'.
 */
export const MAGIC_AUTHOR_BLOCK_TYPE_NAMES: Record<string, string> = {
  paragraph: 'Parágrafo',
  heading: 'Título',
  quote: 'Citação',
  list: 'Lista',
  divider: 'Divisor',
  divider_title: 'Título com Divisor',
  'divider-title': 'Título com Divisor',
  spacer: 'Espaçador',
  image: 'Imagem',
  video: 'Vídeo',
  audio: 'Áudio',
  gallery: 'Galeria',
  embed: 'Embed Externo',
  carousel: 'Carrossel',
  magicvideo: 'MagicVideo',
  poll: 'Enquete',
  callout: 'Destaque / Callout',
  cta: 'Botão / CTA',
  quiz: 'Quiz Interativo',
  assignment: 'Tarefa / Entrega',
  ad_network: 'Rede de Anúncios (Patrocinado)',
  products: 'Produto Recomendado (Checkout Asaas)',
  money_tags: 'Tag de Preço (Checkout Asaas)',
}
export function getBlockTypeDisplayName(type: string): string {
  if (type === 'magicvideo') return 'MagicVideo'
  return MAGIC_AUTHOR_BLOCK_TYPE_NAMES[type] || type.charAt(0).toUpperCase() + type.slice(1)
}

export const MagicAuthorPreviewModal: React.FC<MagicAuthorPreviewModalProps> = ({
  open,
  onOpenChange,
  blocks,
  lessonTitle = 'Prévia da Aula',
  courseTitle,
  postId,
  enabledBlocksConfig,
  isBlockTypeEnabled,
}) => {
  const [activeBlockIndex, setActiveBlockIndex] = useState(0)
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<ProductCheckoutItem | null>(null)
  const blockRefs = useRef<(HTMLDivElement | null)[]>([])

  const checkEnabled = (type: string): boolean => {
    if (typeof isBlockTypeEnabled === 'function') {
      return isBlockTypeEnabled(type)
    }
    if (enabledBlocksConfig && type in enabledBlocksConfig) {
      return enabledBlocksConfig[type] !== false
    }
    return true
  }

  const visibleBlocks = blocks.filter((b) => !b.disabled)

  const scrollToBlock = (idx: number) => {
    if (idx < 0 || idx >= visibleBlocks.length) return
    setActiveBlockIndex(idx)
    const el = blockRefs.current[idx]
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }

  const handlePrevBlock = () => {
    if (activeBlockIndex > 0) {
      scrollToBlock(activeBlockIndex - 1)
    }
  }

  const handleNextBlock = () => {
    if (activeBlockIndex < visibleBlocks.length - 1) {
      scrollToBlock(activeBlockIndex + 1)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl w-[95vw] max-h-[92vh] flex flex-col p-0 gap-0 overflow-hidden bg-background border-border shadow-2xl">
        {/* Header da Prévia */}
        <DialogHeader className="p-4 sm:p-5 border-b border-border bg-muted/30 flex-shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-violet-600 to-pink-500 text-white flex items-center justify-center shrink-0 shadow-md">
                <Eye className="h-5 w-5" />
              </div>
              <div className="truncate">
                <div className="flex items-center gap-2">
                  <DialogTitle className="text-base sm:text-lg font-bold truncate">
                    Prévia do Aluno: {lessonTitle}
                  </DialogTitle>
                  <Badge
                    variant="secondary"
                    className="text-xs bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30 shrink-0 font-bold"
                  >
                    👁️ Ver como Aluno
                  </Badge>
                </div>
                <DialogDescription className="text-xs text-muted-foreground truncate">
                  {courseTitle ? `${courseTitle} • ` : ''}Visualização idêntica à experiência real
                  do estudante na sala de aula.
                </DialogDescription>
              </div>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-8 w-8 p-0 rounded-full shrink-0"
              aria-label="Fechar prévia"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        {/* Faixa informativa */}
        <div className="bg-violet-500/5 dark:bg-violet-950/20 border-b border-violet-500/10 px-4 py-2 flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <Monitor className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
            <span>Rolagem contínua com renderizador nativo do player do aluno.</span>
          </div>
          <span className="font-semibold text-foreground">
            {visibleBlocks.length}{' '}
            {visibleBlocks.length === 1 ? 'bloco visível' : 'blocos visíveis'}
            {blocks.length > visibleBlocks.length && (
              <span className="ml-1 text-amber-600 dark:text-amber-400">
                ({blocks.length - visibleBlocks.length} desativado)
              </span>
            )}
          </span>
        </div>

        {/* Corpo com rolagem livre simulando o player */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6 bg-background/50 relative">
          {visibleBlocks.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
                <Sparkles className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-medium text-foreground">Nenhum bloco para visualizar</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {blocks.length > 0
                  ? 'Todos os blocos deste módulo estão atualmente desativados no editor.'
                  : 'Adicione blocos de conteúdo no MagicAuthor para visualizá-los aqui como o aluno verá.'}
              </p>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-6 pb-20">
              {visibleBlocks.map((block, index) => {
                const blockType = block.type || 'paragraph'
                const isEnabled = checkEnabled(blockType)
                const typeName = getBlockTypeDisplayName(blockType)

                return (
                  <div
                    key={block.id || `preview-block-${index}`}
                    ref={(el) => {
                      blockRefs.current[index] = el
                    }}
                    id={`preview-block-${index}`}
                    className={`relative rounded-2xl transition-all p-3 sm:p-4 bg-card/60 border ${
                      !isEnabled
                        ? 'opacity-50 border-2 border-dashed border-amber-500/60 bg-amber-500/5'
                        : index === activeBlockIndex
                          ? 'border-violet-500/60 shadow-lg shadow-violet-500/5 ring-1 ring-violet-500/30'
                          : 'border-border/60 hover:border-violet-500/30'
                    }`}
                  >
                    {/* Etiqueta de identificação exata: "Bloco #5 · MagicVideo" */}
                    <div className="flex items-center justify-between gap-2 mb-3 select-none">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/20">
                        <span>
                          Bloco #{index + 1} · {typeName}
                        </span>
                      </span>

                      {!isEnabled && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30">
                          <AlertTriangle className="h-3 w-3" />
                          ⚠️ Tipo desabilitado neste curso
                        </span>
                      )}
                    </div>

                    {/* Renderização real do bloco usando o componente do Player ou de Monetização */}
                    <div className="pointer-events-auto">
                      {blockType === 'ad_network' ||
                      blockType === 'products' ||
                      blockType === 'money_tags' ? (
                        <CentralMonetizationBlockRenderer
                          block={block}
                          isEditing={false}
                          postId={postId}
                          onCheckoutProduct={(item) => {
                            setSelectedProduct(item)
                            setCheckoutModalOpen(true)
                          }}
                        />
                      ) : (
                        <MagicAuthorPlayerBlock block={block} />
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Barra flutuante de navegação entre blocos */}
          {visibleBlocks.length > 1 && (
            <div className="sticky bottom-4 left-1/2 -translate-x-1/2 flex items-center justify-center pointer-events-none z-30">
              <div className="pointer-events-auto flex items-center gap-1.5 px-3 py-2 rounded-full bg-slate-950/90 dark:bg-slate-900/95 text-white border border-violet-500/40 shadow-2xl backdrop-blur-md text-xs font-semibold">
                <Navigation className="h-3.5 w-3.5 text-violet-400" />
                <span className="text-[11px] text-slate-300 pr-1">
                  Bloco <strong className="text-white font-bold">{activeBlockIndex + 1}</strong> de{' '}
                  {visibleBlocks.length}
                </span>

                <div className="h-3.5 w-px bg-slate-700 mx-1" />

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={activeBlockIndex <= 0}
                  onClick={handlePrevBlock}
                  title="Bloco anterior"
                  className="h-7 w-7 p-0 rounded-full text-slate-200 hover:text-white hover:bg-violet-900/40 disabled:opacity-30"
                >
                  <ChevronUp className="h-3.5 w-3.5" />
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={activeBlockIndex >= visibleBlocks.length - 1}
                  onClick={handleNextBlock}
                  title="Próximo bloco"
                  className="h-7 w-7 p-0 rounded-full text-slate-200 hover:text-white hover:bg-violet-900/40 disabled:opacity-30"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Rodapé da prévia */}
        <div className="p-3 sm:p-4 border-t border-border bg-muted/20 flex items-center justify-between text-xs text-muted-foreground flex-shrink-0">
          <span className="hidden sm:inline">
            Prévia fiel renderizada com o mesmo componente do Player do Aluno e Monetização Central.
          </span>
          <span className="sm:hidden">Prévia do Player do Aluno</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-xs font-bold rounded-xl"
          >
            Voltar à Edição
          </Button>
        </div>
      </DialogContent>

      {/* Modal de Checkout Asaas para produtos clicados na Prévia */}
      <CentralProductCheckoutModal
        open={checkoutModalOpen}
        onOpenChange={setCheckoutModalOpen}
        product={selectedProduct}
        postId={postId}
      />
    </Dialog>
  )
}

export default MagicAuthorPreviewModal
