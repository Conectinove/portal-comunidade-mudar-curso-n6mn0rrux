// src/components/profile/SecondBrainSection.tsx
// Seção "Segundo Cérebro" na página de perfil (/perfil): lista os itens salvos
// via magicAuthorBrainService (localStorage) com título, trecho/resumo e data,
// com ação de abrir em modal simples (conteúdo HTML renderizado como texto).

import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Brain, Maximize2 } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { loadBrainItems, deleteBrainItem } from '@/services/magicAuthorBrainService'
import type { MagicAuthorBrainItem } from '@/types/magicAuthorBrain'

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
}

/** Resumo em texto simples a partir de contentHtml ou blocks. */
function itemSummary(item: MagicAuthorBrainItem): string {
  if (item.contentHtml) {
    const div = document.createElement('div')
    div.innerHTML = item.contentHtml
    return (div.textContent || '').trim().slice(0, 140)
  }
  if (item.blocks?.length) {
    const text = item.blocks
      .map((b) => {
        const obj = b as unknown as Record<string, unknown>
        return typeof obj.text === 'string' ? obj.text : ''
      })
      .filter(Boolean)
      .join(' ')
    return text.slice(0, 140)
  }
  return item.location || '—'
}

export function SecondBrainSection() {
  const [items, setItems] = useState<MagicAuthorBrainItem[]>([])
  const [loaded, setLoaded] = useState(false)
  const [openItem, setOpenItem] = useState<MagicAuthorBrainItem | null>(null)
  const navigate = useNavigate()

  /** Itens vindos do quadro profissional: clicar reabre o Editor Avançado com o quadro. */
  const openBoardItem = (item: MagicAuthorBrainItem) => {
    if (!item.boardId) return
    setOpenItem(null)
    // O Editor Avançado abre o Dialog do quadro quando encontra este parâmetro.
    navigate('/typing-lab/editor-avancado?board=1')
    toast.success('Abrindo o quadro profissional…')
  }

  useEffect(() => {
    const saved = loadBrainItems().filter((i) => i.type === 'md')
    setItems(saved)
    setLoaded(true)
  }, [])

  const sorted = useMemo(
    () =>
      [...items].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [items],
  )

  const handleDelete = (id: string) => {
    deleteBrainItem(id)
    setItems((prev) => prev.filter((i) => i.id !== id))
    setOpenItem(null)
    toast.success('Item removido do Segundo Cérebro.')
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Brain className="h-4 w-4 text-violet-600" aria-hidden />
          Segundo Cérebro
        </CardTitle>
        <CardDescription>
          Notas e conteúdos que você salvou no Segundo Cérebro do MagicAuthor.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loaded && sorted.length === 0 ? (
          <EmptyState
            icon={<Brain className="h-8 w-8 text-violet-400" aria-hidden />}
            title="Nada salvo ainda"
            description="Itens salvos no Segundo Cérebro do MagicAuthor aparecem aqui automaticamente."
          />
        ) : (
          <ul className="space-y-2">
            {sorted.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-3 rounded-xl border border-neutral-200 p-3 dark:border-neutral-700"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-neutral-800 dark:text-neutral-100">
                    {item.title}
                  </p>
                  <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                    {itemSummary(item)}
                  </p>
                  <p className="mt-1 text-[11px] text-neutral-400">{formatDate(item.createdAt)}</p>
                </div>
                {item.boardId && (
                  <Badge
                    variant="outline"
                    className="hidden items-center gap-1 border-amber-200 text-amber-700 sm:inline-flex dark:border-amber-800 dark:text-amber-300"
                  >
                    <Maximize2 className="h-3 w-3" aria-hidden />
                    Quadro
                  </Badge>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => (item.boardId ? openBoardItem(item) : setOpenItem(item))}
                  aria-label={
                    item.boardId ? `Reabrir o quadro "${item.title}"` : `Abrir "${item.title}"`
                  }
                >
                  {item.boardId ? 'Abrir quadro' : 'Abrir'}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      {/* Modal simples de visualização */}
      <Dialog open={!!openItem} onOpenChange={(open) => !open && setOpenItem(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-base">{openItem?.title}</DialogTitle>
            <DialogDescription>
              Salvo em {openItem ? formatDate(openItem.createdAt) : ''} · Segundo Cérebro
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] space-y-3 overflow-y-auto">
            <p className="whitespace-pre-wrap text-sm text-neutral-700 dark:text-neutral-200">
              {openItem?.contentHtml
                ? (() => {
                    const div = document.createElement('div')
                    div.innerHTML = openItem.contentHtml
                    return (div.textContent || '').trim()
                  })()
                : 'Este item não tem conteúdo de texto salvo.'}
            </p>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            {openItem?.boardId && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => openBoardItem(openItem)}
              >
                Reabrir quadro
              </Button>
            )}
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => openItem && handleDelete(openItem.id)}
            >
              Remover item
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
