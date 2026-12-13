import { useEffect, useState } from 'react'
import { UserPlus, UserCheck, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { isFollowingUser, toggleFollow } from '@/services/community'
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'

interface FollowButtonProps {
  targetUserId: string
  /** Tamanho do botão: sm para cards de busca, default para perfil */
  size?: 'sm' | 'default'
  className?: string
  /** Quando muda, recarrega o estado inicial (ex.: login/logout) */
  currentUserId?: string
}

/**
 * Botão Seguir/Seguindo com alternância otimista.
 * Oculto quando o alvo é o próprio usuário logado.
 */
export function FollowButton({
  targetUserId,
  size = 'default',
  className,
  currentUserId,
}: FollowButtonProps) {
  const { toast } = useToast()
  const [following, setFollowing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    let cancelled = false
    const me = currentUserId ?? undefined
    if (me && me === targetUserId) return
    isFollowingUser(targetUserId)
      .then((v) => {
        if (!cancelled) {
          setFollowing(v)
          setChecked(true)
        }
      })
      .catch(() => {
        if (!cancelled) setChecked(true)
      })
    return () => {
      cancelled = true
    }
  }, [targetUserId, currentUserId])

  const isSelf = (currentUserId ?? '') === targetUserId
  if (isSelf) return null

  async function handleToggle() {
    if (loading) return
    setLoading(true)
    const next = !following
    setFollowing(next) // otimista
    try {
      const result = await toggleFollow(targetUserId)
      setFollowing(result)
      if (result) toast({ title: 'Agora você segue este membro.' })
    } catch {
      setFollowing(!next) // reverte
      toast({
        title: 'Não foi possível atualizar.',
        description: 'Verifique se você está logado e tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button
      type="button"
      size={size}
      variant={following ? 'outline' : 'default'}
      onClick={handleToggle}
      disabled={loading}
      aria-pressed={following}
      aria-label={following ? `Deixar de seguir` : `Seguir`}
      className={cn(
        'gap-1.5 rounded-full font-medium transition-colors',
        following
          ? 'text-[#6B03ED] border-[#6B03ED]/40 hover:bg-[#6B03ED]/10'
          : 'bg-[#6B03ED] hover:bg-[#5a02c9] text-white',
        className,
      )}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : following ? (
        <UserCheck className="h-4 w-4" aria-hidden="true" />
      ) : (
        <UserPlus className="h-4 w-4" aria-hidden="true" />
      )}
      {following ? 'Seguindo' : 'Seguir'}
    </Button>
  )
}

export default FollowButton
