import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Award, Heart, Loader2 } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { toast } from '@/hooks/use-toast'
import {
  isCourseWishlisted,
  addCourseToWishlist,
  removeCourseFromWishlist,
} from '@/services/courseWishlistService'

/**
 * Botão de lista de desejos da página do curso (/curso/:id).
 * Visitante vê CTA de login; logado alterna salvar/remover.
 */
export function WishlistButton({
  courseId,
  variant = 'outline',
  className = '',
  iconOnly = false,
}: {
  courseId: string
  variant?: 'outline' | 'ghost' | 'secondary'
  className?: string
  iconOnly?: boolean
}) {
  const [wishlisted, setWishlisted] = useState(false)
  const [busy, setBusy] = useState(false)
  const isLoggedIn = pb.authStore.isValid

  const refresh = useCallback(async () => {
    if (!isLoggedIn || !courseId) return
    setWishlisted(await isCourseWishlisted(courseId))
  }, [courseId, isLoggedIn])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const toggle = async () => {
    if (!isLoggedIn) return
    setBusy(true)
    try {
      if (wishlisted) {
        const res = await removeCourseFromWishlist(courseId)
        if (res.ok) {
          setWishlisted(false)
          toast({ title: 'Removido da sua lista de desejos.' })
        }
      } else {
        const res = await addCourseToWishlist(courseId)
        if (res.ok) {
          setWishlisted(true)
          toast({ title: 'Salvo na sua lista de desejos! ❤️' })
        }
      }
    } finally {
      setBusy(false)
    }
  }

  if (!isLoggedIn) {
    if (iconOnly) {
      return (
        <Button
          asChild
          variant={variant}
          className={className}
          aria-label="Entrar para salvar na lista de desejos"
        >
          <Link to="/login">
            <Heart className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      )
    }
    return (
      <Button asChild variant={variant} className={className}>
        <Link to="/login">
          <Heart className="mr-2 h-4 w-4" aria-hidden="true" /> Entrar para salvar na lista de
          desejos
        </Link>
      </Button>
    )
  }

  const icon = busy ? (
    <Loader2 className={'h-4 w-4 animate-spin' + (iconOnly ? '' : ' mr-2')} aria-hidden="true" />
  ) : (
    <Heart
      className={
        'h-4 w-4 ' + (iconOnly ? '' : 'mr-2 ') + (wishlisted ? 'fill-red-500 text-red-500' : '')
      }
      aria-hidden="true"
    />
  )

  if (iconOnly) {
    return (
      <Button
        type="button"
        variant={variant}
        className={className}
        onClick={toggle}
        disabled={busy}
        aria-pressed={wishlisted}
        aria-label={wishlisted ? 'Remover da lista de desejos' : 'Salvar curso na lista de desejos'}
        title={wishlisted ? 'Remover da lista de desejos' : 'Salvar na lista de desejos'}
      >
        {icon}
      </Button>
    )
  }

  return (
    <Button
      type="button"
      variant={variant}
      className={className}
      onClick={toggle}
      disabled={busy}
      aria-pressed={wishlisted}
      aria-label={wishlisted ? 'Remover da lista de desejos' : 'Salvar curso na lista de desejos'}
    >
      {icon}
      {wishlisted ? 'Na lista de desejos' : 'Salvar na lista de desejos'}
    </Button>
  )
}
