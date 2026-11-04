import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/hooks/use-toast'
import { Globe, Wand2, Check, AlertCircle } from 'lucide-react'
import { type PortalEmbedCard, sanitizeEmbedUrl } from '@/services/portaisHubService'

interface PortalEmbedCardModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialCard: PortalEmbedCard | null
  onSaveCard: (card: PortalEmbedCard) => void
  onOpenIaHelper?: () => void
}

export const PortalEmbedCardModal: React.FC<PortalEmbedCardModalProps> = ({
  open,
  onOpenChange,
  initialCard,
  onSaveCard,
  onOpenIaHelper,
}) => {
  const [card, setCard] = useState<PortalEmbedCard | null>(null)

  useEffect(() => {
    if (open && initialCard) {
      setCard({ ...initialCard })
    }
  }, [open, initialCard])

  if (!card) return null

  const handleConfirm = () => {
    if (!card.title.trim()) {
      toast({
        title: 'Título obrigatório',
        description: 'Informe o título do portal ou página.',
        variant: 'destructive',
      })
      return
    }

    const sanitized = sanitizeEmbedUrl(card.url)
    if (!sanitized.valid) {
      toast({
        title: 'URL Inválida',
        description: sanitized.error || 'A URL informada não é válida.',
        variant: 'destructive',
      })
      return
    }

    onSaveCard({
      ...card,
      url: sanitized.url,
      updated_at: new Date().toISOString(),
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 overflow-hidden bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
        <DialogHeader className="p-5 pb-3 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/80">
          <DialogTitle className="text-base font-black text-zinc-900 dark:text-white flex items-center gap-2">
            <Globe className="w-4 h-4 text-violet-600" />
            {card.id ? 'Editar Página Incorporada' : 'Incorporar Nova Página'}
          </DialogTitle>
          <DialogDescription className="text-xs text-zinc-500">
            Adicione uma URL externa para exibir em iframe com visualização em tela cheia e fallback
            seguro.
          </DialogDescription>
        </DialogHeader>

        <div className="p-5 space-y-3.5 max-h-[75vh] overflow-y-auto">
          <div className="space-y-1">
            <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
              Título do Portal / Página:*
            </Label>
            <Input
              value={card.title}
              onChange={(e) => setCard({ ...card, title: e.target.value })}
              placeholder="Ex: Hub de Ferramentas / Portal Parceiro"
              className="text-xs h-9"
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
              URL da Página (http:// ou https://):*
            </Label>
            <Input
              value={card.url}
              onChange={(e) => setCard({ ...card, url: e.target.value })}
              placeholder="https://exemplo.com.br"
              className="text-xs h-9 font-mono"
            />
            <p className="text-[10px] text-zinc-500">
              A URL deve iniciar obrigatoriamente com http:// ou https://.
            </p>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Descrição Curta:
              </Label>
              {onOpenIaHelper && (
                <button
                  type="button"
                  onClick={onOpenIaHelper}
                  className="text-[10px] text-violet-600 hover:underline flex items-center gap-1 font-bold"
                >
                  <Wand2 className="w-2.5 h-2.5" /> Gerar com IA
                </button>
              )}
            </div>
            <Textarea
              value={card.description}
              onChange={(e) => setCard({ ...card, description: e.target.value })}
              placeholder="Explique o que o usuário encontrará nesta página..."
              rows={2}
              className="text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Badge de Destaque:
              </Label>
              <Input
                value={card.badge || ''}
                onChange={(e) => setCard({ ...card, badge: e.target.value })}
                placeholder="Ex: Embed / Parceiro"
                className="text-xs h-8"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Tag / Categoria:
              </Label>
              <Input
                value={card.tag || ''}
                onChange={(e) => setCard({ ...card, tag: e.target.value })}
                placeholder="Ex: App Web / Externo"
                className="text-xs h-8"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
              Cor de Destaque (Hex):
            </Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={card.accentColor || '#8b5cf6'}
                onChange={(e) => setCard({ ...card, accentColor: e.target.value })}
                className="w-8 h-8 rounded-lg cursor-pointer border border-zinc-200"
              />
              <Input
                value={card.accentColor || '#8b5cf6'}
                onChange={(e) => setCard({ ...card, accentColor: e.target.value })}
                className="text-xs h-8 font-mono flex-1"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 text-[11px] text-amber-800 dark:text-amber-200 space-y-1">
            <div className="flex items-center gap-1.5 font-bold">
              <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>Compatibilidade de Iframe:</span>
            </div>
            <p>
              Ao clicar no card, o usuário poderá navegar na página incorporada ou abri-la
              diretamente em nova aba caso haja restrição de cabeçalhos X-Frame-Options.
            </p>
          </div>
        </div>

        <DialogFooter className="p-4 px-5 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/80 flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-xs font-bold"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-8 px-4 rounded-xl gap-1"
          >
            <Check className="w-3.5 h-3.5" />
            Concluir Card
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
