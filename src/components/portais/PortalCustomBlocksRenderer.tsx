import {
  type PortalCustomBlock,
  type PortalCustomBlockType,
} from '@/services/portalCustomPagesService'
import { cn } from '@/lib/utils'

const LABELS: Record<PortalCustomBlockType, string> = {
  text: 'Texto',
  heading: 'Título',
  image: 'Imagem',
  button: 'Botão/Link',
  spacer: 'Espaçador',
  divider: 'Divisor',
  embed: 'Embed/Iframe',
}

export const PORTAL_CUSTOM_BLOCK_TYPE_LABELS = LABELS

const isSafeHttpUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

const alignClass = (block: PortalCustomBlock): string =>
  block.align === 'center' ? 'text-center' : block.align === 'right' ? 'text-right' : 'text-left'

/** Texto simples em parágrafos (sem innerHTML). */
const TextParagraphs: React.FC<{ text: string; className?: string }> = ({ text, className }) => (
  <div className={className}>
    {(text || '')
      .split(/\n{2,}|\r\n\r\n/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p, i) => (
        <p key={i} className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
          {p.split('\n').map((line, j, arr) => (
            <span key={j}>
              {line}
              {j < arr.length - 1 ? <br /> : null}
            </span>
          ))}
        </p>
      ))}
  </div>
)

interface Props {
  blocks: PortalCustomBlock[]
  accentColor: string
  className?: string
}

/**
 * Renderiza a lista de blocos de uma página personalizada, na ordem salva,
 * com estilo limpo e responsivo. Fallback: se não houver blocos, o caller
 * renderiza o conteúdo HTML antigo.
 */
export const PortalCustomBlocksRenderer: React.FC<Props> = ({ blocks, accentColor, className }) => {
  if (!blocks || blocks.length === 0) return null

  return (
    <div className={cn('space-y-6', className)}>
      {blocks.map((block) => {
        const align = alignClass(block)
        switch (block.type) {
          case 'heading': {
            const level = block.level === 1 ? 1 : block.level === 3 ? 3 : 2
            const Tag = `h${level}` as 'h1' | 'h2' | 'h3'
            return (
              <div key={block.id} className={align}>
                <Tag
                  className={cn(
                    'font-black tracking-tight',
                    level === 1 && 'text-2xl sm:text-3xl',
                    level === 2 && 'text-xl sm:text-2xl',
                    level === 3 && 'text-base sm:text-lg',
                  )}
                >
                  {block.text}
                </Tag>
              </div>
            )
          }
          case 'text':
            return (
              <div key={block.id} className={align}>
                <TextParagraphs text={block.text || ''} />
              </div>
            )
          case 'image':
            return isSafeHttpUrl(block.url || '') ? (
              <figure key={block.id} className={align}>
                <img
                  src={block.url}
                  alt={block.label || 'Imagem da página'}
                  loading="lazy"
                  className="max-w-full h-auto rounded-xl mx-auto"
                  style={block.align === 'center' ? { display: 'block' } : undefined}
                />
                {block.label ? (
                  <figcaption className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                    {block.label}
                  </figcaption>
                ) : null}
              </figure>
            ) : null
          case 'button': {
            if (!isSafeHttpUrl(block.url || '')) return null
            return (
              <div key={block.id} className={align}>
                <a
                  href={block.url}
                  target={block.openInNewTab === false ? undefined : '_blank'}
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-white transition-opacity hover:opacity-90"
                  style={{ backgroundColor: accentColor }}
                >
                  {block.label || 'Abrir'}
                </a>
                <span className="sr-only">
                  {block.openInNewTab === false ? 'Abre no mesmo navegador' : 'Abre em nova aba'}
                </span>
              </div>
            )
          }
          case 'spacer':
            return (
              <div
                key={block.id}
                aria-hidden="true"
                style={{ height: `${Math.min(400, Math.max(4, block.height ?? 32))}px` }}
              />
            )
          case 'divider':
            return (
              <hr
                key={block.id}
                className="border-0 h-px bg-zinc-200 dark:bg-zinc-800"
                aria-hidden="true"
              />
            )
          case 'embed':
            return isSafeHttpUrl(block.url || '') ? (
              <div
                key={block.id}
                className="w-full overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800"
              >
                <iframe
                  src={block.url}
                  title={block.label || 'Conteúdo incorporado'}
                  loading="lazy"
                  className="w-full h-[320px] sm:h-[420px]"
                  sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
                  referrerPolicy="no-referrer"
                />
              </div>
            ) : null
          default:
            return null
        }
      })}
    </div>
  )
}

export default PortalCustomBlocksRenderer
