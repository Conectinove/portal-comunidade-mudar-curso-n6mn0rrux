import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions, USER_ROLES, type UserRole } from '@/lib/roles'
import type { UserRecord } from '@/types/community'
import { cn } from '@/lib/utils'

interface RoleBadgeProps {
  user?: UserRecord | null
  role?: UserRole | string
  size?: 'sm' | 'md' | 'lg'
  showIcon?: boolean
  showDescription?: boolean
  className?: string
}

export function RoleBadge({
  user,
  role: explicitRole,
  size = 'md',
  showIcon = true,
  className,
}: RoleBadgeProps) {
  const { user: authUser } = useAuth()
  const targetUser = user !== undefined ? user : authUser

  const perms = getUserPermissions(
    explicitRole ? ({ role: explicitRole } as UserRecord) : targetUser,
  )
  const cfg = perms.config || USER_ROLES.visitante

  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 gap-1 font-bold',
    md: 'text-xs px-2.5 py-1 gap-1.5 font-black',
    lg: 'text-sm px-3.5 py-1.5 gap-2 font-black',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border transition-all shadow-2xs',
        cfg.colorBadgeClass,
        cfg.borderBadgeClass,
        sizeClasses[size],
        className,
      )}
      title={`${cfg.label}: ${cfg.description}`}
    >
      {showIcon && <span className="text-[1.1em] leading-none">{cfg.icon}</span>}
      <span className="truncate">{cfg.label}</span>
    </span>
  )
}
