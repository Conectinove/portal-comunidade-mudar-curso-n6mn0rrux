import {
  type RichBlock,
  type RichDoc,
  type RichInlineImage,
  type RichMark,
  isValidRichDoc,
} from '@/services/portalRichTextBridge'
import { cn } from '@/lib/utils'

/**
 * Renderizador público do rich content das páginas personalizadas. Modelo de
 * documento (array de blocos com marks/links/imagens) é re-renderizado como
 * JSX — nada de innerHTML/dangerouslySetInnerHTML, então não há risco de XSS.
 */

const RichInline: React.FC<{ block: RichBlock }> = ({ block }) => {
  const spans: React.ReactNode[] = []
  const images = block.images || []
  const marks = [...(block.marks || [])].sort((a, b) => a.offset - b.offset)
  const links = [...(block.links || [])].sort((a, b) => a.offset - b.offset)
  let cursor = 0
  type Ev = { at: number; kind: 'mark' | 'unmark' | 'link' | 'unlink' | 'img'; arg?: any }
  const events: Ev[] = []
  marks.forEach((m) => {
    events.push({ at: m.offset, kind: 'mark', arg: m })
    events.push({ at: m.offset + m.length, kind: 'unmark', arg: m })
  })
  links.forEach((l) => {
    events.push({ at: l.offset, kind: 'link', arg: l })
    events.push({ at: l.offset + l.length, kind: 'unlink', arg: l })
  })
  images.forEach((img) => {
    events.push({ at: img.offset, kind: 'img', arg: img })
  })
  events.sort((a, b) => a.at - b.at)
  const active: RichMark[] = []
  let activeLink: RichLink | null = null
  const sameMark = (a: RichMark, b: RichMark) =>
    a.type === b.type && a.offset === b.offset && a.length === b.length
  const pushText = (to: number) => {
    if (to <= cursor) return
    const chunk = block.text.slice(cursor, to)
    let node: React.ReactNode = chunk
    active.forEach((m) => {
      if (m.type === 'bold') node = <strong key={'b' + spans.length + m.offset}>{node}</strong>
      else if (m.type === 'italic') node = <em key={'i' + spans.length + m.offset}>{node}</em>
      else if (m.type === 'underline') node = <u key={'u' + spans.length + m.offset}>{node}</u>
      else if (m.type === 'code')
        node = (
          <code
            key={'c' + spans.length + m.offset}
            className="rounded bg-zinc-100 px-1 py-0.5 text-[0.9em] dark:bg-zinc-800"
          >
            {node}
          </code>
        )
    })
    if (activeLink) {
      node = (
        <a
          key={'l' + spans.length + activeLink.offset}
          href={activeLink.href}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2"
        >
          {node}
        </a>
      )
    }
    spans.push(<span key={spans.length + '-' + cursor}>{node}</span>)
    cursor = to
  }
  events.forEach((ev, idx) => {
    if (ev.kind === 'img') {
      pushText(ev.at)
      const img = ev.arg as RichInlineImage
      if (INLINE_IMAGE_RE.test(img.src || '')) {
        spans.push(
          <img
            key={'img' + idx + img.offset}
            src={img.src}
            alt={img.alt || ''}
            loading="lazy"
            className="my-2 inline-block max-w-full h-auto rounded-lg align-middle"
          />,
        )
      }
      cursor = ev.at
      return
    }
    pushText(ev.at)
    if (ev.kind === 'mark') active.push(ev.arg)
    else if (ev.kind === 'unmark') {
      const i = active.findIndex((m) => sameMark(m, ev.arg))
      if (i >= 0) active.splice(i, 1)
    } else if (ev.kind === 'link') activeLink = ev.arg
    else if (ev.kind === 'unlink') activeLink = null
  })
  pushText(block.text.length)
  return <>{spans}</>
}

const INLINE_IMAGE_RE = /^https?:\/\/\S+$/i

interface Props {
  /** RichDoc direto ou o campo raw do banco (JSON string/array) — validado aqui. */
  doc: RichDoc | unknown | null
  accentColor?: string
  className?: string
}

export const PortalRichContentView: React.FC<Props> = ({ doc, className }) => {
  const parsed: RichDoc = isValidRichDoc(doc) ? doc : []
  if (!parsed.length) return null
  return (
    <div className={cn('space-y-4', className)}>
      {parsed.map((block) => {
        if (block.type === 'heading') {
          const level = block.level === 1 ? 1 : block.level === 3 ? 3 : 2
          const Tag = `h${level}` as 'h1' | 'h2' | 'h3'
          return (
            <Tag
              key={block.id}
              className={cn(
                'font-black tracking-tight text-zinc-900 dark:text-zinc-50',
                level === 1 && 'text-2xl sm:text-3xl',
                level === 2 && 'text-xl sm:text-2xl',
                level === 3 && 'text-base sm:text-lg',
              )}
            >
              {block.text}
            </Tag>
          )
        }
        if (block.type === 'quote')
          return (
            <blockquote
              key={block.id}
              className="border-l-4 border-zinc-300 pl-4 text-sm italic leading-relaxed text-zinc-700 dark:border-zinc-700 dark:text-zinc-300"
            >
              <RichInline block={block} />
            </blockquote>
          )
        if (block.type === 'bullet_list' || block.type === 'ordered_list')
          return (
            <ul
              key={block.id}
              className="list-inside list-disc space-y-1.5 pl-1 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300"
            >
              <li>
                <RichInline block={block} />
              </li>
            </ul>
          )
        return (
          <p key={block.id} className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
            <RichInline block={block} />
          </p>
        )
      })}
    </div>
  )
}

export default PortalRichContentView
