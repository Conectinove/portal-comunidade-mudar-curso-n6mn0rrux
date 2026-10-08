import React from 'react'
import {
  Trash2,
  ChevronUp,
  ChevronDown,
  GripVertical,
  Image as ImageIcon,
  Video as VideoIcon,
  Music,
  Plus,
  Minus,
  Quote,
  Heading as HeadingIcon,
  AlignLeft,
  List,
  ListOrdered,
  Maximize2,
  Link as LinkIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import type { MagicAuthorBlock } from '@/types/community'

export interface MagicAuthorBlockItemProps {
  block: MagicAuthorBlock
  index: number
  total: number
  isSelected: boolean
  onSelect: () => void
  onChange: (updated: Partial<MagicAuthorBlock>) => void
  onMoveUp: () => void
  onMoveDown: () => void
  onDelete: () => void
}

/**
 * Extrai o ID do YouTube ou Vimeo de uma URL comum
 */
export function extractVideoEmbedUrl(url?: string): string | null {
  if (!url) return null
  const trimmed = url.trim()

  // YouTube match: v=ID or youtu.be/ID or youtube.com/embed/ID
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/,
  )
  if (ytMatch && ytMatch[1]) {
    return `https://www.youtube.com/embed/${ytMatch[1]}`
  }

  // Vimeo match: vimeo.com/ID
  const vimeoMatch = trimmed.match(
    /vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/([^/]*)\/videos\/|album\/(\d+)\/video\/|video\/|)(\d+)/,
  )
  if (vimeoMatch && vimeoMatch[3]) {
    return `https://player.vimeo.com/video/${vimeoMatch[3]}`
  }

  // Se já for uma URL de embed ou iframe direto
  if (
    trimmed.startsWith('https://www.youtube.com/embed/') ||
    trimmed.startsWith('https://player.vimeo.com/')
  ) {
    return trimmed
  }

  return null
}

export const MagicAuthorBlockItem: React.FC<MagicAuthorBlockItemProps> = ({
  block,
  index,
  total,
  isSelected,
  onSelect,
  onChange,
  onMoveUp,
  onMoveDown,
  onDelete,
}) => {
  const isFirst = index === 0
  const isLast = index === total - 1

  return (
    <div
      onClick={onSelect}
      className={cn(
        'group relative rounded-2xl p-4 transition-all duration-150 border',
        isSelected
          ? 'bg-slate-900/90 border-violet-500 shadow-lg shadow-violet-500/10 ring-1 ring-violet-500/30'
          : 'bg-slate-900/50 border-violet-900/30 hover:bg-slate-900/80 hover:border-violet-700/50',
      )}
    >
      {/* Barra de Ações Superior do Bloco (mover, tipo e excluir) */}
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-violet-900/20 text-slate-400">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-violet-950/70 text-violet-300 border border-violet-800/40">
            #{index + 1} · {getBlockLabel(block.type)}
          </span>
          {isSelected && (
            <span className="text-[9px] font-bold text-pink-400 bg-pink-950/50 px-1.5 py-0.2 rounded">
              Ponto de inserção ativo
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={isFirst}
            onClick={(e) => {
              e.stopPropagation()
              onMoveUp()
            }}
            title="Mover para cima"
            className="h-7 w-7 rounded-lg text-slate-300 hover:text-white hover:bg-violet-900/40 disabled:opacity-30"
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={isLast}
            onClick={(e) => {
              e.stopPropagation()
              onMoveDown()
            }}
            title="Mover para baixo"
            className="h-7 w-7 rounded-lg text-slate-300 hover:text-white hover:bg-violet-900/40 disabled:opacity-30"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation()
              onDelete()
            }}
            title="Excluir bloco"
            className="h-7 w-7 rounded-lg text-rose-400 hover:text-rose-200 hover:bg-rose-950/50"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Renderização do Bloco Conforme o Tipo */}
      <div className="space-y-3">
        {/* 1. PARÁGRAFO */}
        {block.type === 'paragraph' && (
          <Textarea
            value={block.content || ''}
            onChange={(e) => onChange({ content: e.target.value })}
            placeholder="Clique para digitar o texto deste parágrafo..."
            rows={3}
            className="w-full bg-slate-950/60 border-slate-800 text-slate-200 text-sm leading-relaxed rounded-xl focus:border-violet-500 focus:ring-1 focus:ring-violet-500/50 resize-y"
          />
        )}

        {/* 2. TÍTULO / SUBTÍTULO */}
        {block.type === 'heading' && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-bold">Nível:</span>
              <div className="inline-flex rounded-lg bg-slate-950 p-0.5 border border-slate-800">
                {([1, 2, 3] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onChange({ level: lvl })}
                    className={cn(
                      'px-2 py-0.5 text-[10px] font-black rounded-md transition-all',
                      (block.level || 1) === lvl
                        ? 'bg-violet-600 text-white shadow-xs'
                        : 'text-slate-400 hover:text-white',
                    )}
                  >
                    H{lvl}
                  </button>
                ))}
              </div>
            </div>

            <Input
              value={block.title || ''}
              onChange={(e) => onChange({ title: e.target.value })}
              placeholder="Digite o título principal da seção..."
              className={cn(
                'bg-slate-950/60 border-slate-800 text-white font-black rounded-xl focus:border-violet-500',
                block.level === 3 ? 'text-base' : block.level === 2 ? 'text-lg' : 'text-xl',
              )}
            />

            <Input
              value={block.subtitle || ''}
              onChange={(e) => onChange({ subtitle: e.target.value })}
              placeholder="Subtítulo ou contexto complementar (opcional)..."
              className="bg-slate-950/40 border-slate-800/80 text-violet-200/80 text-xs rounded-xl focus:border-violet-500"
            />
          </div>
        )}

        {/* 3. CITAÇÃO (BLOCKQUOTE ESTILIZADO) */}
        {block.type === 'quote' && (
          <div className="rounded-xl border-l-4 border-violet-500 bg-gradient-to-r from-violet-950/40 to-slate-900/20 p-3.5 space-y-2">
            <div className="flex items-center gap-2 text-violet-400">
              <Quote className="h-4 w-4" />
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Citação / Destaque
              </span>
            </div>
            <Textarea
              value={block.content || ''}
              onChange={(e) => onChange({ content: e.target.value })}
              placeholder="Digite a frase marcante, citação de autor ou insight do módulo..."
              rows={2}
              className="w-full bg-slate-950/60 border-slate-800 text-slate-100 italic text-sm rounded-xl focus:border-violet-500 resize-none"
            />
            <Input
              value={block.quoteAuthor || ''}
              onChange={(e) => onChange({ quoteAuthor: e.target.value })}
              placeholder="Autor ou referência (ex: Steve Jobs / Guia Oficial)..."
              className="h-7 text-xs bg-slate-950/40 border-slate-800/80 text-slate-300 rounded-lg focus:border-violet-500"
            />
          </div>
        )}

        {/* 4. LISTA (COM MARCADORES OU NUMERADA) */}
        {block.type === 'list' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onChange({ listType: 'bullet' })}
                  className={cn(
                    'h-6 px-2 text-[10px] font-bold rounded-md',
                    block.listType !== 'ordered'
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-400 hover:text-white',
                  )}
                >
                  <List className="h-3 w-3 mr-1" /> Marcadores
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onChange({ listType: 'ordered' })}
                  className={cn(
                    'h-6 px-2 text-[10px] font-bold rounded-md',
                    block.listType === 'ordered'
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-400 hover:text-white',
                  )}
                >
                  <ListOrdered className="h-3 w-3 mr-1" /> Numerada
                </Button>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const current = block.listItems || []
                  onChange({ listItems: [...current, `Novo item ${current.length + 1}`] })
                }}
                className="h-6 px-2 text-[10px] font-bold border-violet-800/60 bg-violet-950/40 text-violet-300 hover:bg-violet-900/60 rounded-md"
              >
                <Plus className="h-2.5 w-2.5 mr-1" /> Adicionar Item
              </Button>
            </div>

            <div className="space-y-1.5 pt-1">
              {(block.listItems || ['Item 1', 'Item 2', 'Item 3']).map((item, itemIdx) => (
                <div key={itemIdx} className="flex items-center gap-2">
                  <span className="text-xs text-violet-400 font-bold shrink-0 w-5 text-right">
                    {block.listType === 'ordered' ? `${itemIdx + 1}.` : '•'}
                  </span>
                  <Input
                    value={item}
                    onChange={(e) => {
                      const next = [...(block.listItems || [])]
                      next[itemIdx] = e.target.value
                      onChange({ listItems: next })
                    }}
                    placeholder={`Item ${itemIdx + 1}...`}
                    className="h-8 text-xs bg-slate-950/60 border-slate-800 text-slate-200 rounded-lg focus:border-violet-500"
                  />
                  {(block.listItems || []).length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        const next = (block.listItems || []).filter((_, idx) => idx !== itemIdx)
                        onChange({ listItems: next })
                      }}
                      className="h-7 w-7 text-slate-500 hover:text-rose-400 shrink-0"
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. DIVISOR SIMPLES */}
        {block.type === 'divider' && (
          <div className="py-2 space-y-2">
            <div className="w-full border-t border-slate-700/80" />
            <p className="text-[10px] text-center text-slate-500 font-mono">
              Linha simples divisória
            </p>
          </div>
        )}

        {/* 6. DIVISOR GRADIENTE ROXO -> ROSA */}
        {block.type === 'spacer' && block.dividerVariant === 'gradient' && (
          <div className="py-3 space-y-2">
            <div className="h-1 w-full rounded-full bg-gradient-to-r from-violet-500 via-purple-500 to-pink-500 shadow-sm shadow-pink-500/20" />
            <p className="text-[10px] text-center text-pink-400/80 font-mono">
              Divisor gradiente oficial (Roxo → Rosa)
            </p>
          </div>
        )}

        {/* 7. ESPAÇADOR EM BRANCO (SPACER) */}
        {block.type === 'spacer' && block.dividerVariant !== 'gradient' && (
          <div className="py-2 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-bold">Altura do Respiro:</span>
              <div className="inline-flex rounded-lg bg-slate-950 p-0.5 border border-slate-800">
                {(['sm', 'md', 'lg'] as const).map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => onChange({ spacerHeight: h })}
                    className={cn(
                      'px-2 py-0.5 text-[10px] font-bold rounded-md',
                      (block.spacerHeight || 'md') === h
                        ? 'bg-violet-600 text-white'
                        : 'text-slate-400 hover:text-white',
                    )}
                  >
                    {h === 'sm' ? 'Pequeno (16px)' : h === 'md' ? 'Médio (32px)' : 'Grande (64px)'}
                  </button>
                ))}
              </div>
            </div>
            <div
              className={cn(
                'w-full rounded-lg border border-dashed border-slate-800 bg-slate-950/40 flex items-center justify-center text-[10px] text-slate-500 font-mono select-none',
                block.spacerHeight === 'sm' ? 'h-6' : block.spacerHeight === 'lg' ? 'h-16' : 'h-10',
              )}
            >
              Espaço em branco{' '}
              {block.spacerHeight === 'sm' ? '16px' : block.spacerHeight === 'lg' ? '64px' : '32px'}
            </div>
          </div>
        )}

        {/* 8. DIVISOR COM TÍTULO CENTRALIZADO */}
        {block.type === 'divider-title' && (
          <div className="py-2 space-y-2">
            <div className="relative flex items-center justify-center py-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-violet-800/50" />
              </div>
              <div className="relative bg-slate-900 px-4">
                <Input
                  value={block.dividerTitle || ''}
                  onChange={(e) => onChange({ dividerTitle: e.target.value })}
                  placeholder="Título da seção centralizado..."
                  className="h-8 max-w-xs text-center text-xs font-black uppercase tracking-wider bg-slate-950 border-violet-800 text-violet-300 rounded-full focus:border-violet-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* 9. IMAGEM POR URL */}
        {block.type === 'image' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <ImageIcon className="h-3.5 w-3.5 text-violet-400" />
                URL da Imagem:
              </label>
              <Input
                value={block.url || ''}
                onChange={(e) => onChange({ url: e.target.value })}
                placeholder="https://exemplo.com/imagem.png ou https://img.usecurling.com/p/800/400?q=study"
                className="text-xs bg-slate-950/60 border-slate-800 text-slate-200 rounded-xl focus:border-violet-500"
              />
            </div>

            {block.url ? (
              <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-slate-950/80 max-h-72 flex items-center justify-center">
                <img
                  src={block.url}
                  alt={block.caption || 'Mídia da aula'}
                  className="max-h-72 w-full object-contain"
                  onError={(e) => {
                    // Fallback visual caso falhe
                    ;(e.target as HTMLElement).style.display = 'none'
                  }}
                />
              </div>
            ) : (
              <div className="p-6 rounded-xl border border-dashed border-slate-800 bg-slate-950/40 flex flex-col items-center justify-center text-center text-slate-500">
                <ImageIcon className="h-6 w-6 mb-1 text-slate-600" />
                <p className="text-xs font-medium">Nenhuma imagem carregada</p>
                <p className="text-[10px] text-slate-600">Insira uma URL direta acima</p>
              </div>
            )}

            <Input
              value={block.caption || ''}
              onChange={(e) => onChange({ caption: e.target.value })}
              placeholder="Legenda da imagem (opcional)..."
              className="h-7 text-xs bg-slate-950/40 border-slate-800/80 text-slate-300 rounded-lg focus:border-violet-500"
            />
          </div>
        )}

        {/* 10. VÍDEO EMBED (YouTube / Vimeo) */}
        {block.type === 'video' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <VideoIcon className="h-3.5 w-3.5 text-pink-400" />
                Link do Vídeo (YouTube ou Vimeo):
              </label>
              <Input
                value={block.url || ''}
                onChange={(e) => onChange({ url: e.target.value })}
                placeholder="https://www.youtube.com/watch?v=... ou https://vimeo.com/..."
                className="text-xs bg-slate-950/60 border-slate-800 text-slate-200 rounded-xl focus:border-violet-500"
              />
            </div>

            {(() => {
              const embedUrl = extractVideoEmbedUrl(block.url)
              if (embedUrl) {
                return (
                  <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-slate-800 bg-slate-950 shadow-lg">
                    <iframe
                      src={embedUrl}
                      title="Vídeo do módulo"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="absolute inset-0 w-full h-full"
                    />
                  </div>
                )
              }
              return (
                <div className="p-6 rounded-xl border border-dashed border-slate-800 bg-slate-950/40 flex flex-col items-center justify-center text-center text-slate-500">
                  <VideoIcon className="h-6 w-6 mb-1 text-slate-600" />
                  <p className="text-xs font-medium">Cole um link de YouTube ou Vimeo</p>
                  <p className="text-[10px] text-slate-600">
                    O player responsivo será gerado automaticamente
                  </p>
                </div>
              )
            })()}

            <Input
              value={block.caption || ''}
              onChange={(e) => onChange({ caption: e.target.value })}
              placeholder="Anotação ou legenda do vídeo (opcional)..."
              className="h-7 text-xs bg-slate-950/40 border-slate-800/80 text-slate-300 rounded-lg focus:border-violet-500"
            />
          </div>
        )}

        {/* 11. ÁUDIO EMBED */}
        {block.type === 'audio' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Music className="h-3.5 w-3.5 text-violet-400" />
                URL do Áudio ou Podcast (.mp3, SoundCloud, etc):
              </label>
              <Input
                value={block.url || ''}
                onChange={(e) => onChange({ url: e.target.value })}
                placeholder="https://exemplo.com/audio.mp3 ou link de áudio direto"
                className="text-xs bg-slate-950/60 border-slate-800 text-slate-200 rounded-xl focus:border-violet-500"
              />
            </div>

            {block.url ? (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center">
                <audio controls className="w-full">
                  <source src={block.url} />
                  Seu navegador não suporta reprodução de áudio.
                </audio>
              </div>
            ) : (
              <div className="p-4 rounded-xl border border-dashed border-slate-800 bg-slate-950/40 flex items-center justify-center gap-2 text-slate-500 text-xs">
                <Music className="h-4 w-4" />
                <span>Insira o link de áudio acima</span>
              </div>
            )}

            <Input
              value={block.caption || ''}
              onChange={(e) => onChange({ caption: e.target.value })}
              placeholder="Título ou descrição do áudio/podcast..."
              className="h-7 text-xs bg-slate-950/40 border-slate-800/80 text-slate-300 rounded-lg focus:border-violet-500"
            />
          </div>
        )}

        {/* 12. GALERIA SIMPLES (2+ IMAGENS EM GRID) */}
        {block.type === 'gallery' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <ImageIcon className="h-3.5 w-3.5 text-pink-400" />
                Grid de Imagens ({(block.images || []).length}):
              </label>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const current = block.images || []
                  onChange({
                    images: [
                      ...current,
                      {
                        url: `https://img.usecurling.com/p/600/400?q=workspace&sig=${current.length + 1}`,
                        caption: `Foto ${current.length + 1}`,
                      },
                    ],
                  })
                }}
                className="h-6 px-2 text-[10px] font-bold border-violet-800/60 bg-violet-950/40 text-violet-300 hover:bg-violet-900/60 rounded-md"
              >
                <Plus className="h-2.5 w-2.5 mr-1" /> Adicionar Imagem
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {(block.images || []).map((img, imgIdx) => (
                <div
                  key={imgIdx}
                  className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 space-y-2 relative group/img"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400">Foto #{imgIdx + 1}</span>
                    {(block.images || []).length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = (block.images || []).filter((_, idx) => idx !== imgIdx)
                          onChange({ images: next })
                        }}
                        className="text-slate-500 hover:text-rose-400 text-xs"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  {img.url && (
                    <div className="h-28 rounded-lg overflow-hidden bg-slate-900 border border-slate-800">
                      <img
                        src={img.url}
                        alt={img.caption || `Imagem ${imgIdx + 1}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          ;(e.target as HTMLElement).style.display = 'none'
                        }}
                      />
                    </div>
                  )}

                  <Input
                    value={img.url}
                    onChange={(e) => {
                      const next = [...(block.images || [])]
                      next[imgIdx] = { ...next[imgIdx], url: e.target.value }
                      onChange({ images: next })
                    }}
                    placeholder="URL da imagem..."
                    className="h-7 text-[11px] bg-slate-950/80 border-slate-800 text-slate-200 rounded-md"
                  />
                  <Input
                    value={img.caption || ''}
                    onChange={(e) => {
                      const next = [...(block.images || [])]
                      next[imgIdx] = { ...next[imgIdx], caption: e.target.value }
                      onChange({ images: next })
                    }}
                    placeholder="Legenda (opcional)..."
                    className="h-6 text-[10px] bg-slate-950/40 border-slate-800/80 text-slate-400 rounded-md"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function getBlockLabel(type: MagicAuthorBlock['type']): string {
  switch (type) {
    case 'paragraph':
      return 'Parágrafo'
    case 'heading':
      return 'Título / Subtítulo'
    case 'quote':
      return 'Citação em Destaque'
    case 'list':
      return 'Lista'
    case 'divider':
      return 'Linha Simples'
    case 'spacer':
      return 'Espaço / Gradiente'
    case 'divider-title':
      return 'Divisor com Título'
    case 'image':
      return 'Imagem'
    case 'video':
      return 'Vídeo Embed'
    case 'audio':
      return 'Áudio Embed'
    case 'gallery':
      return 'Galeria de Imagens'
    default:
      return 'Bloco'
  }
}
