import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { LoaderCircle, Search, Sparkles } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { moodMeta, type MoodValue, type UserRecord } from '@/types/community'

const avatarGradients = [
  'from-violet-400 to-fuchsia-400',
  'from-pink-400 to-rose-400',
  'from-indigo-400 to-violet-400',
  'from-amber-300 to-orange-400',
  'from-emerald-400 to-cyan-400',
  'from-sky-400 to-indigo-400',
]

export function initials(name = 'Pessoa') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

export function MemberAvatar({
  user,
  size = 'md',
  decoration,
  className,
  showOnlineStatus = false,
}: {
  user?: Partial<UserRecord> | null
  size?: 'sm' | 'md' | 'lg' | 'xl'
  decoration?: string
  className?: string
  showOnlineStatus?: boolean
}) {
  const name = user?.name || 'Pessoa'
  const index =
    name.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0) % avatarGradients.length
  const sizes = {
    sm: 'h-8 w-8 text-[11px]',
    md: 'h-10 w-10 text-xs',
    lg: 'h-14 w-14 text-sm',
    xl: 'h-20 w-20 text-xl',
  }

  // Verifica avatar customizado via avatar_config
  const customConfig = (user as any)?.avatar_config
  const isRoundedSquare = customConfig?.shape === 'rounded'
  const shapeClass = isRoundedSquare ? 'rounded-2xl' : 'rounded-full'

  // Verifica se o usuário tem avatar real armazenado no PocketBase ou no avatar_config
  const [imageError, setImageError] = useState(false)
  const avatarUrl = useMemo(() => {
    if (customConfig?.image_url) {
      return customConfig.image_url
    }
    if (!user || !user.avatar || !user.id) return null
    if (
      user.avatar.startsWith('http://') ||
      user.avatar.startsWith('https://') ||
      user.avatar.startsWith('blob:') ||
      user.avatar.startsWith('data:')
    ) {
      return user.avatar
    }
    const colId = (user as any).collectionId || (user as any).collectionName || '_pb_users_auth_'
    return `/api/files/${colId}/${user.id}/${user.avatar}`
  }, [user, customConfig])

  // Se tiver um gradiente ou cor customizada no avatar_config
  const customBgStyle = useMemo(() => {
    if (customConfig?.bg_gradient) {
      return { background: customConfig.bg_gradient }
    }
    if (customConfig?.bg_color) {
      return { backgroundColor: customConfig.bg_color }
    }
    return undefined
  }, [customConfig])

  return (
    <span className={cn('relative inline-flex shrink-0', className)}>
      {avatarUrl && !imageError ? (
        <img
          src={avatarUrl}
          alt={name}
          onError={() => setImageError(true)}
          className={cn(
            'inline-flex object-cover shadow-md ring-2 ring-white/70 dark:ring-white/10',
            shapeClass,
            sizes[size],
          )}
        />
      ) : customConfig?.icon ? (
        <span
          style={customBgStyle}
          className={cn(
            'inline-flex items-center justify-center font-extrabold text-white shadow-md ring-2 ring-white/70 dark:ring-white/10 select-none',
            !customBgStyle && 'bg-gradient-to-br ' + avatarGradients[index],
            shapeClass,
            sizes[size],
          )}
        >
          <span className="scale-125 transform">{customConfig.icon}</span>
        </span>
      ) : (
        <span
          style={customBgStyle}
          className={cn(
            'inline-flex items-center justify-center font-extrabold text-white shadow-md ring-2 ring-white/70 dark:ring-white/10',
            !customBgStyle && 'bg-gradient-to-br ' + avatarGradients[index],
            shapeClass,
            sizes[size],
          )}
        >
          {initials(name)}
        </span>
      )}
      {decoration && (
        <span className="absolute -bottom-1 -right-1 text-sm drop-shadow-sm">{decoration}</span>
      )}
      {showOnlineStatus && Boolean((user as any)?.is_online) && (
        <span
          title="Online agora"
          className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 shadow-sm dark:border-zinc-900"
        />
      )}
    </span>
  )
}

export function Surface({
  children,
  className,
  as = 'div',
  id,
  onClick,
  ...props
}: {
  children: ReactNode
  className?: string
  as?: 'div' | 'section' | 'article'
  id?: string
  onClick?: React.MouseEventHandler<HTMLElement>
  [key: string]: any
}) {
  const Component = as as any
  return (
    <Component id={id} onClick={onClick} className={cn('community-card', className)} {...props}>
      {children}
    </Component>
  )
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <header className="page-hero stagger-item">
      <div>
        {eyebrow && <p className="overline">{eyebrow}</p>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </header>
  )
}

export function LoadingState({ label = 'Carregando comunidade…' }: { label?: string }) {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 text-muted-foreground">
      <LoaderCircle className="h-7 w-7 animate-spin text-violet-500" />
      <p className="text-sm font-bold">{label}</p>
    </div>
  )
}

export function EmptyState({
  icon = <Sparkles />,
  title,
  description,
  action,
}: {
  icon?: ReactNode
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center rounded-[20px] border border-dashed border-violet-200 bg-violet-50/50 p-8 text-center dark:border-violet-900 dark:bg-violet-950/20">
      <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-white text-violet-500 shadow-sm dark:bg-white/5">
        {icon}
      </div>
      <h3 className="text-lg font-extrabold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function SearchField({
  value,
  onChange,
  placeholder = 'Buscar…',
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}) {
  return (
    <div className="relative">
      <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-12 rounded-full border-violet-100 bg-white pl-11 dark:border-violet-900 dark:bg-card"
      />
    </div>
  )
}

export function MoodPicker({
  initialMood,
  initialNote = '',
  compact = false,
  saving = false,
  onSave,
}: {
  initialMood?: MoodValue
  initialNote?: string
  compact?: boolean
  saving?: boolean
  onSave: (mood: MoodValue, note: string) => void | Promise<void>
}) {
  const [mood, setMood] = useState<MoodValue | undefined>(initialMood)
  const [note, setNote] = useState(initialNote)

  useEffect(() => {
    setMood(initialMood)
    setNote(initialNote)
  }, [initialMood, initialNote])

  return (
    <div className="space-y-4">
      <div
        className="flex items-center justify-between gap-1.5"
        role="radiogroup"
        aria-label="Escolha seu humor"
      >
        {(Object.keys(moodMeta) as MoodValue[]).map((key) => (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={mood === key}
            aria-label={moodMeta[key].label}
            title={moodMeta[key].label}
            onClick={() => setMood(key)}
            className={cn(
              'grid place-items-center rounded-2xl transition-all duration-200 hover:-translate-y-1 hover:shadow-xs active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500',
              compact
                ? 'min-h-[44px] min-w-[44px] h-11 w-11 text-2xl bg-violet-50/50 hover:bg-violet-100/70 dark:bg-white/5 dark:hover:bg-white/10'
                : 'min-h-[48px] min-w-[48px] h-12 w-12 text-2xl bg-violet-50/50 hover:bg-violet-100/70 dark:bg-white/5 dark:hover:bg-white/10',
              mood === key
                ? 'bg-gradient-to-br from-violet-100 to-pink-100 ring-2 ring-violet-500 shadow-sm scale-105 dark:from-violet-900/60 dark:to-pink-900/40 dark:ring-violet-400'
                : 'border border-violet-100/60 dark:border-white/10',
            )}
          >
            <span className="m-auto select-none pointer-events-none transform transition-transform duration-200 hover:scale-110">
              {moodMeta[key].emoji}
            </span>
          </button>
        ))}
      </div>
      {!compact && (
        <Textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Quer contar um pouco sobre seu dia? (opcional)"
          className="min-h-[90px] rounded-2xl border-violet-100 dark:border-violet-900"
        />
      )}
      <Button
        type="button"
        disabled={!mood || saving}
        className="gradient-button w-full"
        onClick={() => mood && void onSave(mood, note)}
      >
        {saving && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
        {initialMood ? 'Atualizar humor' : 'Registrar humor'}
      </Button>
    </div>
  )
}

export function Confetti({ active, onDone }: { active: boolean; onDone?: () => void }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 28 }, (_, index) => ({
        id: index,
        left: `${8 + ((index * 37) % 84)}%`,
        delay: `${(index % 7) * 45}ms`,
        color: ['#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#38bdf8'][index % 5],
      })),
    [],
  )

  useEffect(() => {
    if (!active || !onDone) return
    const timer = window.setTimeout(onDone, 1300)
    return () => window.clearTimeout(timer)
  }, [active, onDone])

  if (!active) return null
  return (
    <div className="pointer-events-none fixed inset-0 z-[100] overflow-hidden" aria-hidden="true">
      {pieces.map((piece) => (
        <i
          key={piece.id}
          className="confetti-piece"
          style={{ left: piece.left, animationDelay: piece.delay, backgroundColor: piece.color }}
        />
      ))}
    </div>
  )
}
