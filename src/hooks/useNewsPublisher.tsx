import { useState, useCallback } from 'react'
import { Newspaper } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { CARD_BASE } from '@/lib/designTokens'
import { useRealtime } from '@/hooks/use-realtime'
import pb from '@/lib/pocketbase/client'
import type { NewsItemRecord } from '@/lib/news'
import { cn } from '@/lib/utils'

export interface UseNewsPublisher {
  items: NewsItemRecord[]
  loading: boolean
  saving: boolean
  save: (
    draft: NewsItemRecord | null,
    form: { title: string; content: string; published: boolean },
  ) => Promise<boolean>
  remove: (item: NewsItemRecord) => Promise<boolean>
}

export function useNewsPublisher(): UseNewsPublisher {
  const [items, setItems] = useState<NewsItemRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const list = await pb.collection('news_items').getList<NewsItemRecord>(1, 100, {
        sort: '-created',
      })
      setItems(list.items)
    } catch (err) {
      console.error('useNewsPublisher.refresh', err)
      toast.error('Não foi possível carregar as notícias.')
    } finally {
      setLoading(false)
    }
  }, [])

  useRealtime<NewsItemRecord>('news_items', () => {
    void refresh()
  })

  const save: UseNewsPublisher['save'] = useCallback(
    async (draft, form) => {
      setSaving(true)
      try {
        const data = {
          title: form.title.trim(),
          content: form.content.trim(),
          published: form.published,
          criado_por: pb.authStore.record?.id,
        }
        if (draft) {
          await pb.collection('news_items').update(draft.id, data)
          toast.success('Notícia atualizada.')
        } else {
          await pb.collection('news_items').create(data)
          toast.success('Notícia criada.')
        }
        await refresh()
        return true
      } catch (err) {
        console.error('useNewsPublisher.save', err)
        toast.error('Erro ao salvar a notícia.')
        return false
      } finally {
        setSaving(false)
      }
    },
    [refresh],
  )

  const remove: UseNewsPublisher['remove'] = useCallback(
    async (item) => {
      try {
        await pb.collection('news_items').delete(item.id)
        toast.success('Notícia excluída.')
        await refresh()
        return true
      } catch (err) {
        console.error('useNewsPublisher.remove', err)
        toast.error('Erro ao excluir a notícia.')
        return false
      }
    },
    [refresh],
  )

  return { items, loading, saving, save, remove }
}

/** Card "Notícias" — itens publicados, atualizando ao vivo via PocketBase. */
export function NewsLiveSection() {
  const [items, setItems] = useState<NewsItemRecord[]>([])
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      const list = await pb.collection('news_items').getList<NewsItemRecord>(1, 20, {
        sort: '-created',
        filter: 'published = true',
      })
      setItems(list.items)
    } catch (err) {
      console.error('NewsLiveSection.refresh', err)
      toast.error('Não foi possível carregar as notícias.')
    } finally {
      setLoading(false)
    }
  }, [])

  useRealtime<NewsItemRecord>('news_items', () => {
    void refresh()
  })

  if (loading) {
    return <SkeletonCardRows rows={2} />
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<Newspaper className="h-5 w-5" />}
        title="Nenhuma notícia publicada ainda"
        description="Assim que a equipe publicar novidades, elas aparecem aqui em tempo real — sem precisar recarregar."
      />
    )
  }

  return (
    <div className="space-y-3">
      {items.map((n) => (
        <article
          key={n.id}
          className={cn(
            CARD_BASE,
            'p-4 transition-[border-color,box-shadow] duration-200 hover:border-primary/30 hover:shadow-md',
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-bold text-foreground">{n.title}</h3>
            <Badge variant="secondary" className="shrink-0 rounded-md text-[10px] font-bold">
              Ao vivo
            </Badge>
          </div>
          <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{n.content}</p>
        </article>
      ))}
    </div>
  )
}
