import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Type,
  Heading1,
  Image as ImageIcon,
  Link2,
  ArrowDownToLine,
  Minus,
  Frame,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  GripVertical,
  FileQuestion,
} from 'lucide-react'
import {
  type PortalCustomBlock,
  type PortalCustomBlockType,
  normalizeBlocks,
} from '@/services/portalCustomPagesService'
import { cn } from '@/lib/utils'

const BLOCK_TYPES: { type: PortalCustomBlockType; label: string; icon: React.ReactNode }[] = [
  { type: 'text', label: 'Texto', icon: <Type className="h-3.5 w-3.5" /> },
  { type: 'heading', label: 'Título', icon: <Heading1 className="h-3.5 w-3.5" /> },
  { type: 'image', label: 'Imagem', icon: <ImageIcon className="h-3.5 w-3.5" /> },
  { type: 'button', label: 'Botão/Link', icon: <Link2 className="h-3.5 w-3.5" /> },
  { type: 'spacer', label: 'Espaçador', icon: <ArrowDownToLine className="h-3.5 w-3.5" /> },
  { type: 'divider', label: 'Divisor', icon: <Minus className="h-3.5 w-3.5" /> },
  { type: 'embed', label: 'Embed/Iframe', icon: <Frame className="h-3.5 w-3.5" /> },
]

const LABELS: Record<PortalCustomBlockType, string> = {
  text: 'Texto',
  heading: 'Título',
  image: 'Imagem',
  button: 'Botão/Link',
  spacer: 'Espaçador',
  divider: 'Divisor',
  embed: 'Embed/Iframe',
}

const newBlockId = () => `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export function createDefaultBlock(type: PortalCustomBlockType): PortalCustomBlock {
  const base: PortalCustomBlock = { id: newBlockId(), type, align: 'left' }
  switch (type) {
    case 'heading':
      return { ...base, text: 'Novo título', level: 2 }
    case 'image':
      return { ...base, url: '', label: '', align: 'center' }
    case 'button':
      return { ...base, url: 'https://', label: 'Clique aqui', openInNewTab: true, align: 'center' }
    case 'spacer':
      return { ...base, height: 32 }
    case 'divider':
      return { ...base }
    case 'embed':
      return { ...base, url: '', align: 'left' }
    case 'text':
    default:
      return { ...base, text: '' }
  }
}

interface BlockEditorProps {
  blocks: PortalCustomBlock[]
  onChange: (blocks: PortalCustomBlock[]) => void
}

/**
 * Editor de blocos das páginas personalizadas: lista ordenável (subir/descer)
 * com adicionar/remover e edição inline de cada tipo de bloco.
 */
export const PortalCustomBlocksEditor: React.FC<BlockEditorProps> = ({ blocks, onChange }) => {
  const [newType, setNewType] = useState<PortalCustomBlockType>('text')

  const update = (idx: number, patch: Partial<PortalCustomBlock>) => {
    const next = blocks.map((b, i) => (i === idx ? { ...b, ...patch } : b))
    onChange(next)
  }

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= blocks.length) return
    const next = [...blocks]
    const [item] = next.splice(idx, 1)
    next.splice(target, 0, item)
    onChange(next)
  }

  const remove = (idx: number) => {
    onChange(blocks.filter((_, i) => i !== idx))
  }

  const add = () => {
    onChange([...blocks, createDefaultBlock(newType)])
  }

  const previewBlock = (block: PortalCustomBlock) => {
    switch (block.type) {
      case 'heading':
        return block.text || 'Título'
      case 'image':
        return block.url ? block.url : 'Imagem (sem URL)'
      case 'button':
        return `${block.label || 'Botão'} → ${block.url || 'sem link'}`
      case 'spacer':
        return `Espaço de ${block.height ?? 32}px`
      case 'divider':
        return 'Linha divisória'
      case 'embed':
        return block.url || 'Embed (sem URL)'
      case 'text':
      default:
        return (block.text || 'Texto vazio').substring(0, 80)
    }
  }

  if (blocks.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 p-4 space-y-3">
        <div className="flex items-center gap-2 text-zinc-500">
          <FileQuestion className="h-4 w-4" />
          <p className="text-xs font-bold">Nenhum bloco ainda — adicione o primeiro abaixo.</p>
        </div>
        <AddBlockRow newType={newType} setNewType={setNewType} onAdd={add} />
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <ul className="space-y-2" aria-label="Lista de blocos da página">
        {blocks.map((block, idx) => (
          <li
            key={block.id}
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-3 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <GripVertical
                  className="h-3.5 w-3.5 text-zinc-300 dark:text-zinc-600 shrink-0"
                  aria-hidden="true"
                />
                <span className="text-[10px] font-black uppercase tracking-wider text-violet-600 dark:text-violet-400">
                  {LABELS[block.type]}
                </span>
                <span className="text-[10px] text-zinc-400 truncate hidden sm:inline">
                  · {previewBlock(block)}
                </span>
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={() => move(idx, -1)}
                  disabled={idx === 0}
                  aria-label={`Mover bloco ${idx + 1} para cima`}
                >
                  <ArrowUp className="h-3 w-3" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={() => move(idx, 1)}
                  disabled={idx === blocks.length - 1}
                  aria-label={`Mover bloco ${idx + 1} para baixo`}
                >
                  <ArrowDown className="h-3 w-3" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  onClick={() => remove(idx)}
                  aria-label={`Remover bloco ${idx + 1}`}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>

            {block.type === 'text' && (
              <div className="space-y-1">
                <Label
                  htmlFor={`blk-text-${block.id}`}
                  className="text-[10px] font-bold text-zinc-500"
                >
                  Conteúdo do texto
                </Label>
                <Textarea
                  id={`blk-text-${block.id}`}
                  value={block.text || ''}
                  onChange={(e) => update(idx, { text: e.target.value })}
                  rows={3}
                  placeholder="Escreva o parágrafo aqui…"
                  className="text-xs rounded-xl"
                />
              </div>
            )}

            {block.type === 'heading' && (
              <div className="grid grid-cols-[1fr_auto] gap-2">
                <div className="space-y-1">
                  <Label
                    htmlFor={`blk-head-${block.id}`}
                    className="text-[10px] font-bold text-zinc-500"
                  >
                    Texto do título
                  </Label>
                  <Input
                    id={`blk-head-${block.id}`}
                    value={block.text || ''}
                    onChange={(e) => update(idx, { text: e.target.value })}
                    placeholder="Título da seção"
                    className="h-8 rounded-xl text-xs"
                    autoComplete="off"
                  />
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor={`blk-lvl-${block.id}`}
                    className="text-[10px] font-bold text-zinc-500"
                  >
                    Nível
                  </Label>
                  <select
                    id={`blk-lvl-${block.id}`}
                    value={block.level ?? 2}
                    onChange={(e) => update(idx, { level: Number(e.target.value) })}
                    className="h-8 rounded-xl text-xs font-bold px-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                  >
                    <option value={1}>H1</option>
                    <option value={2}>H2</option>
                    <option value={3}>H3</option>
                  </select>
                </div>
              </div>
            )}

            {(block.type === 'image' || block.type === 'embed') && (
              <div className="space-y-1">
                <Label
                  htmlFor={`blk-url-${block.id}`}
                  className="text-[10px] font-bold text-zinc-500"
                >
                  {block.type === 'image'
                    ? 'URL da imagem (https://…)'
                    : 'URL do embed (https://…)'}
                </Label>
                <Input
                  id={`blk-url-${block.id}`}
                  type="url"
                  value={block.url || ''}
                  onChange={(e) => update(idx, { url: e.target.value })}
                  placeholder="https://…"
                  autoComplete="off"
                  className="h-8 rounded-xl text-xs font-mono"
                />
              </div>
            )}

            {block.type === 'image' && (
              <div className="space-y-1">
                <Label
                  htmlFor={`blk-cap-${block.id}`}
                  className="text-[10px] font-bold text-zinc-500"
                >
                  Legenda (opcional)
                </Label>
                <Input
                  id={`blk-cap-${block.id}`}
                  type="text"
                  value={block.label || ''}
                  onChange={(e) => update(idx, { label: e.target.value })}
                  placeholder="Descrição curta da imagem"
                  autoComplete="off"
                  className="h-8 rounded-xl text-xs"
                />
              </div>
            )}

            {block.type === 'button' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label
                    htmlFor={`blk-lbl-${block.id}`}
                    className="text-[10px] font-bold text-zinc-500"
                  >
                    Rótulo do botão
                  </Label>
                  <Input
                    id={`blk-lbl-${block.id}`}
                    value={block.label || ''}
                    onChange={(e) => update(idx, { label: e.target.value })}
                    className="h-8 rounded-xl text-xs"
                    autoComplete="off"
                  />
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor={`blk-burl-${block.id}`}
                    className="text-[10px] font-bold text-zinc-500"
                  >
                    Link (https://…)
                  </Label>
                  <Input
                    id={`blk-burl-${block.id}`}
                    type="url"
                    value={block.url || ''}
                    onChange={(e) => update(idx, { url: e.target.value })}
                    placeholder="https://…"
                    autoComplete="off"
                    className="h-8 rounded-xl text-xs font-mono"
                  />
                </div>
                <label className="flex items-center gap-2 text-[11px] font-bold text-zinc-600 dark:text-zinc-300 col-span-full">
                  <Switch
                    checked={block.openInNewTab === true}
                    onCheckedChange={(checked) => update(idx, { openInNewTab: checked })}
                    aria-label="Abrir link em nova aba"
                  />
                  Abrir em nova aba
                </label>
              </div>
            )}

            {block.type === 'spacer' && (
              <div className="space-y-1">
                <Label
                  htmlFor={`blk-h-${block.id}`}
                  className="text-[10px] font-bold text-zinc-500"
                >
                  Altura do espaço (px)
                </Label>
                <Input
                  id={`blk-h-${block.id}`}
                  type="number"
                  inputMode="numeric"
                  min={4}
                  max={400}
                  value={block.height ?? 32}
                  onChange={(e) => update(idx, { height: Number(e.target.value) })}
                  className="h-8 rounded-xl text-xs w-28"
                />
              </div>
            )}

            {(block.type === 'text' ||
              block.type === 'heading' ||
              block.type === 'image' ||
              block.type === 'button') && (
              <div className="flex items-center gap-3">
                <Label className="text-[10px] font-bold text-zinc-500">Alinhamento</Label>
                <div className="flex gap-1">
                  {(['left', 'center', 'right'] as const).map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => update(idx, { align: a })}
                      aria-pressed={block.align === a}
                      className={cn(
                        'h-6 px-2 rounded-lg text-[10px] font-bold border',
                        block.align === a
                          ? 'bg-violet-600 text-white border-violet-600'
                          : 'bg-white dark:bg-zinc-900 text-zinc-500 border-zinc-200 dark:border-zinc-800',
                      )}
                    >
                      {a === 'left' ? 'Esquerda' : a === 'center' ? 'Centro' : 'Direita'}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>

      <AddBlockRow newType={newType} setNewType={setNewType} onAdd={add} />
    </div>
  )
}

const AddBlockRow: React.FC<{
  newType: PortalCustomBlockType
  setNewType: (t: PortalCustomBlockType) => void
  onAdd: () => void
}> = ({ newType, setNewType, onAdd }) => (
  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
    <select
      value={newType}
      onChange={(e) => setNewType(e.target.value as PortalCustomBlockType)}
      aria-label="Tipo do novo bloco"
      className="h-9 rounded-xl text-xs font-bold px-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex-1"
    >
      {BLOCK_TYPES.map((opt) => (
        <option key={opt.type} value={opt.type}>
          {opt.label}
        </option>
      ))}
    </select>
    <Button
      type="button"
      size="sm"
      onClick={onAdd}
      className="h-9 bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl gap-1.5"
    >
      <Plus className="h-3.5 w-3.5" />
      Adicionar bloco
    </Button>
  </div>
)

export default PortalCustomBlocksEditor
