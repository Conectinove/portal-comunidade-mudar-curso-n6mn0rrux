import React, { useState } from 'react'
import {
  FolderPlus,
  MessageSquare,
  Palette,
  Eye,
  EyeOff,
  Anchor,
  RotateCcw,
  Copy,
  ClipboardCopy,
  Trash2,
  ChevronRight,
  Check,
  Sparkles,
  ArrowUp,
  ArrowDown,
} from 'lucide-react'
import {
  CentralBlock,
  CentralParagraphStyles,
  DEFAULT_PARAGRAPH_STYLES,
} from '@/services/centralNewsletterService'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface CentralBlockContextMenuProps {
  block: CentralBlock
  onGroupSection: (blockId: string) => void
  onAddComment: (blockId: string, comment: string) => void
  onApplyStylePreset: (blockId: string, stylePatch: Partial<CentralParagraphStyles>) => void
  onSetVisibility: (blockId: string, visibility: CentralBlock['visibility']) => void
  onSetAnchor: (blockId: string, anchor: string) => void
  onResetFormatting: (blockId: string) => void
  onDuplicate: (blockId: string) => void
  onCopyToClipboard: (blockId: string) => void
  onDelete: (blockId: string) => void
  onMoveUp?: (blockId: string) => void
  onMoveDown?: (blockId: string) => void
  onToggleEnabled?: (blockId: string) => void
  onClose: () => void
}

export function CentralBlockContextMenu({
  block,
  onGroupSection,
  onAddComment,
  onApplyStylePreset,
  onSetVisibility,
  onSetAnchor,
  onResetFormatting,
  onDuplicate,
  onCopyToClipboard,
  onDelete,
  onMoveUp,
  onMoveDown,
  onToggleEnabled,
  onClose,
}: CentralBlockContextMenuProps) {
  // Submenus abertos
  const [activeSubmenu, setActiveSubmenu] = useState<
    'none' | 'comentario' | 'estilos' | 'visibilidade' | 'ancora'
  >('none')

  // Form states locais
  const [commentText, setCommentText] = useState(block.comment || '')
  const [anchorText, setAnchorText] = useState(block.anchor || '')

  return (
    <div
      className="w-64 rounded-2xl border border-border/90 bg-white dark:bg-card shadow-2xl p-1.5 z-50 text-foreground text-xs font-semibold animate-in fade-in zoom-in-95 duration-150 relative"
      role="menu"
    >
      {/* 1. Agrupar por seção */}
      <button
        type="button"
        onClick={() => {
          onGroupSection(block.id)
          onClose()
        }}
        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left hover:bg-violet-50 dark:hover:bg-violet-950/40 transition group"
      >
        <FolderPlus className="h-4 w-4 text-muted-foreground group-hover:text-violet-600 shrink-0" />
        <span className="truncate">Agrupar por seção</span>
      </button>

      {/* 2. Adicione um comentário */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setActiveSubmenu(activeSubmenu === 'comentario' ? 'none' : 'comentario')}
          className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left hover:bg-violet-50 dark:hover:bg-violet-950/40 transition group"
        >
          <div className="flex items-center gap-2.5 truncate">
            <MessageSquare className="h-4 w-4 text-muted-foreground group-hover:text-violet-600 shrink-0" />
            <span className="truncate">Adicione um comentário</span>
          </div>
          {block.comment && <span className="h-2 w-2 rounded-full bg-violet-600 shrink-0" />}
        </button>

        {activeSubmenu === 'comentario' && (
          <div className="mt-1 p-2 rounded-xl bg-muted/50 border border-border space-y-2">
            <Input
              type="text"
              placeholder="Digite sua anotação ou comentário..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              className="h-8 text-xs bg-white dark:bg-card"
              autoFocus
            />
            <div className="flex items-center justify-end gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setActiveSubmenu('none')}
                className="h-6 text-[11px] px-2"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  onAddComment(block.id, commentText)
                  setActiveSubmenu('none')
                  toast.success('Comentário salvo no bloco!')
                }}
                className="h-6 text-[11px] px-2.5 bg-violet-600 text-white font-black"
              >
                Salvar
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* 3. Estilos personalizados (submenu) */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setActiveSubmenu(activeSubmenu === 'estilos' ? 'none' : 'estilos')}
          className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left hover:bg-violet-50 dark:hover:bg-violet-950/40 transition group"
        >
          <div className="flex items-center gap-2.5 truncate">
            <Palette className="h-4 w-4 text-muted-foreground group-hover:text-violet-600 shrink-0" />
            <span className="truncate">Estilos personalizados</span>
          </div>
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
        </button>

        {activeSubmenu === 'estilos' && (
          <div className="mt-1 p-1.5 rounded-xl bg-white dark:bg-card border border-border shadow-md space-y-1">
            <button
              type="button"
              onClick={() => {
                onApplyStylePreset(block.id, {
                  fontFamily: 'Raleway',
                  fontSizePx: 22,
                  fontWeight: 'Bold',
                  color: '#532299',
                  lineHeightEm: 1.4,
                })
                onClose()
              }}
              className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-violet-50 text-[11px] font-bold"
            >
              Destaque Roxo (#532299)
            </button>
            <button
              type="button"
              onClick={() => {
                onApplyStylePreset(block.id, {
                  fontFamily: 'Inter',
                  fontSizePx: 16,
                  fontWeight: 'Regular',
                  color: '#e11d48',
                  lineHeightEm: 1.5,
                })
                onClose()
              }}
              className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-violet-50 text-[11px] font-bold text-rose-600"
            >
              Alerta Rosa / Vermelho
            </button>
            <button
              type="button"
              onClick={() => {
                onApplyStylePreset(block.id, {
                  fontFamily: 'Poppins',
                  fontSizePx: 18,
                  fontWeight: 'SemiBold',
                  color: '#059669',
                  lineHeightEm: 1.5,
                })
                onClose()
              }}
              className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-violet-50 text-[11px] font-bold text-emerald-600"
            >
              Positivo Verde Esmeralda
            </button>
          </div>
        )}
      </div>

      {/* 4. Visibilidade (submenu) */}
      <div className="relative">
        <button
          type="button"
          onClick={() =>
            setActiveSubmenu(activeSubmenu === 'visibilidade' ? 'none' : 'visibilidade')
          }
          className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left hover:bg-violet-50 dark:hover:bg-violet-950/40 transition group"
        >
          <div className="flex items-center gap-2.5 truncate">
            <Eye className="h-4 w-4 text-muted-foreground group-hover:text-violet-600 shrink-0" />
            <span className="truncate">Visibilidade</span>
          </div>
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
        </button>

        {activeSubmenu === 'visibilidade' && (
          <div className="mt-1 p-1 rounded-xl bg-white dark:bg-card border border-border shadow-md space-y-0.5">
            {[
              { id: 'all', label: 'Todos os leitores (Público)' },
              { id: 'subscribers', label: 'Apenas assinantes da newsletter' },
              { id: 'paid_only', label: 'Exclusivo assinantes pagos / premium' },
              { id: 'members', label: 'Membros da comunidade' },
            ].map((v) => {
              const current = block.visibility || 'all'
              const selected = current === v.id
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    onSetVisibility(block.id, v.id as CentralBlock['visibility'])
                    onClose()
                    toast.success(`Visibilidade ajustada: ${v.label}`)
                  }}
                  className={cn(
                    'w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-left text-[11px] font-medium transition',
                    selected
                      ? 'bg-violet-50 text-violet-700 font-bold dark:bg-violet-950/40 dark:text-violet-300'
                      : 'hover:bg-muted text-muted-foreground',
                  )}
                >
                  <span className="truncate">{v.label}</span>
                  {selected && <Check className="h-3 w-3 shrink-0 ml-1" />}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* 5. Âncora (submenu) */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setActiveSubmenu(activeSubmenu === 'ancora' ? 'none' : 'ancora')}
          className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left hover:bg-violet-50 dark:hover:bg-violet-950/40 transition group"
        >
          <div className="flex items-center gap-2.5 truncate">
            <Anchor className="h-4 w-4 text-muted-foreground group-hover:text-violet-600 shrink-0" />
            <span className="truncate">Âncora</span>
          </div>
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
        </button>

        {activeSubmenu === 'ancora' && (
          <div className="mt-1 p-2 rounded-xl bg-muted/50 border border-border space-y-2">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-muted-foreground block">
                ID da âncora (#nome)
              </span>
              <Input
                type="text"
                placeholder="ex: introducao-secao"
                value={anchorText}
                onChange={(e) =>
                  setAnchorText(
                    e.target.value
                      .toLowerCase()
                      .replace(/\s+/g, '-')
                      .replace(/[^a-z0-9-]/g, ''),
                  )
                }
                className="h-8 text-xs bg-white dark:bg-card font-mono"
              />
            </div>
            <div className="flex items-center justify-end gap-1.5">
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  onSetAnchor(block.id, anchorText)
                  setActiveSubmenu('none')
                  toast.success(`Âncora #${anchorText || 'limpa'} configurada!`)
                }}
                className="h-6 text-[11px] px-2.5 bg-violet-600 text-white font-black"
              >
                Aplicar
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="h-px bg-border/80 my-1" />

      {/* 6. Redefinir formatação de tex... */}
      <button
        type="button"
        onClick={() => {
          onResetFormatting(block.id)
          onClose()
        }}
        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left hover:bg-violet-50 dark:hover:bg-violet-950/40 transition group"
      >
        <RotateCcw className="h-4 w-4 text-muted-foreground group-hover:text-violet-600 shrink-0" />
        <span className="truncate">Redefinir formatação de tex...</span>
      </button>

      {/* 7. Duplicado */}
      <button
        type="button"
        onClick={() => {
          onDuplicate(block.id)
          onClose()
        }}
        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left hover:bg-violet-50 dark:hover:bg-violet-950/40 transition group"
      >
        <Copy className="h-4 w-4 text-muted-foreground group-hover:text-violet-600 shrink-0" />
        <span className="truncate">Duplicado</span>
      </button>

      {/* 8. Copiar para a área de trans... */}
      <button
        type="button"
        onClick={() => {
          onCopyToClipboard(block.id)
          onClose()
        }}
        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left hover:bg-violet-50 dark:hover:bg-violet-950/40 transition group"
      >
        <ClipboardCopy className="h-4 w-4 text-muted-foreground group-hover:text-violet-600 shrink-0" />
        <span className="truncate">Copiar para a área de trans...</span>
      </button>

      {/* Mover para cima / Mover para baixo */}
      {onMoveUp && (
        <button
          type="button"
          onClick={() => {
            onMoveUp(block.id)
            onClose()
          }}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left hover:bg-violet-50 dark:hover:bg-violet-950/40 transition group"
        >
          <ArrowUp className="h-4 w-4 text-muted-foreground group-hover:text-violet-600 shrink-0" />
          <span className="truncate">Mover para cima</span>
        </button>
      )}

      {onMoveDown && (
        <button
          type="button"
          onClick={() => {
            onMoveDown(block.id)
            onClose()
          }}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left hover:bg-violet-50 dark:hover:bg-violet-950/40 transition group"
        >
          <ArrowDown className="h-4 w-4 text-muted-foreground group-hover:text-violet-600 shrink-0" />
          <span className="truncate">Mover para baixo</span>
        </button>
      )}

      {/* Desabilitar / Ativar bloco */}
      {onToggleEnabled && (
        <button
          type="button"
          onClick={() => {
            onToggleEnabled(block.id)
            onClose()
          }}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left hover:bg-violet-50 dark:hover:bg-violet-950/40 transition group"
        >
          {block.enabled === false ? (
            <>
              <Eye className="h-4 w-4 text-emerald-600 shrink-0" />
              <span className="truncate text-emerald-600 font-bold">Reativar bloco</span>
            </>
          ) : (
            <>
              <EyeOff className="h-4 w-4 text-amber-600 shrink-0" />
              <span className="truncate text-amber-700 dark:text-amber-400">
                Desabilitar / Ocultar
              </span>
            </>
          )}
        </button>
      )}

      <div className="h-px bg-border/80 my-1" />

      {/* 9. Excluir (em vermelho) */}
      <button
        type="button"
        onClick={() => {
          onDelete(block.id)
          onClose()
        }}
        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition font-bold"
      >
        <Trash2 className="h-4 w-4 text-rose-600 shrink-0" />
        <span className="truncate">Excluir</span>
      </button>
    </div>
  )
}
