import React, { useState } from 'react'
import {
  ExternalLink,
  Eye,
  FileText,
  Flame,
  Globe,
  Layers,
  Link as LinkIcon,
  Paperclip,
  Share2,
  Sparkles,
  Store,
  Tag,
  Trash2,
  Video,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  getPortfolioItemAttachmentUrls,
  getPortfolioItemImageUrl,
  getPortfolioItemPdfUrl,
  type PortfolioItemRecord,
  type TrackVisualIdentity,
} from '@/services/portfolio'
import { convertCommonLinkToNativeEmbed } from '@/lib/embedTransforms'
import { cn } from '@/lib/utils'

interface PortfolioItemStoreCardProps {
  item: PortfolioItemRecord
  track?: TrackVisualIdentity
  canEdit?: boolean
  onEdit?: (item: PortfolioItemRecord) => void
  onDelete?: (itemId: string) => void
  onSelect?: (item: PortfolioItemRecord) => void
}

export function PortfolioItemStoreCard({
  item,
  track,
  canEdit,
  onEdit,
  onDelete,
  onSelect,
}: PortfolioItemStoreCardProps) {
  const imageUrl = getPortfolioItemImageUrl(item)
  const isDraft = item.is_published === false
  const isFeatured = !!item.is_featured
  const hasPrice = typeof item.price === 'number' && item.price > 0
  const tags = Array.isArray(item.tags) ? item.tags : []

  return (
    <div
      onClick={() => onSelect?.(item)}
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-2xl border bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:bg-card cursor-pointer',
        isFeatured
          ? 'border-amber-300 ring-2 ring-amber-400/30 dark:border-amber-600/50'
          : 'border-violet-100 hover:border-violet-300 dark:border-white/5 dark:hover:border-violet-500/40',
      )}
    >
      {/* Imagem de Capa com Badges de Vitrine */}
      <div className="relative aspect-16/10 w-full overflow-hidden bg-gradient-to-br from-violet-100 to-indigo-100 dark:from-violet-950/40 dark:to-indigo-950/30">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={item.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center text-muted-foreground">
            <Store className="h-8 w-8 stroke-1 text-violet-400/80 mb-1" />
            <span className="text-[11px] font-bold">Item de Vitrine</span>
          </div>
        )}

        {/* Badges superiores flutuantes */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5 pointer-events-none">
          <div className="flex items-center gap-1">
            {isFeatured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-xs backdrop-blur-xs">
                <Flame className="h-3 w-3 fill-current" /> Destaque
              </span>
            )}
            {isDraft && (
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900/80 px-2 py-0.5 text-[10px] font-bold text-zinc-200 backdrop-blur-xs">
                Rascunho
              </span>
            )}
          </div>

          {/* Badge do Tipo de Conteúdo */}
          {item.content_type && (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
              {item.content_type === 'embed' && <Video className="h-2.5 w-2.5 text-sky-400" />}
              {item.content_type === 'pdf' && <FileText className="h-2.5 w-2.5 text-rose-400" />}
              {item.content_type === 'anexos' && (
                <Paperclip className="h-2.5 w-2.5 text-emerald-400" />
              )}
              {item.content_type === 'post' && <Share2 className="h-2.5 w-2.5 text-violet-400" />}
              <span className="uppercase">{item.content_type}</span>
            </span>
          )}
        </div>

        {/* Preço estilo Loja (se cadastrado) */}
        {hasPrice ? (
          <div className="absolute bottom-2.5 right-2.5 rounded-xl bg-emerald-600/95 px-2.5 py-1 text-xs font-black text-white shadow-md backdrop-blur-xs">
            R${' '}
            {item.price?.toLocaleString('pt-BR', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
        ) : (
          <div className="absolute bottom-2.5 right-2.5 rounded-xl bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white/90 backdrop-blur-xs">
            Portfólio Aberto
          </div>
        )}
      </div>

      {/* Conteúdo do Card */}
      <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
        <div className="space-y-1.5">
          {/* Trilha / Curso de Origem */}
          {item.course_title && (
            <div className="flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: track?.accentColor || '#8b5cf6' }}
              />
              <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground truncate">
                {item.course_title}
              </span>
            </div>
          )}

          {/* Título do Trabalho */}
          <h4 className="text-sm font-black text-foreground line-clamp-1 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
            {item.title}
          </h4>

          {/* Descrição resumida */}
          {item.description && (
            <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
              {item.description}
            </p>
          )}

          {/* Tags estilo marketplace */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {tags.slice(0, 3).map((tag, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-1.5 py-0.5 text-[10px] font-bold text-violet-700 dark:bg-violet-950/40 dark:text-violet-300"
                >
                  <Tag className="h-2.5 w-2.5 opacity-60" />
                  {tag}
                </span>
              ))}
              {tags.length > 3 && (
                <span className="text-[10px] font-bold text-muted-foreground">
                  +{tags.length - 3}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Rodapé com botões e ações */}
        <div
          className="flex items-center justify-between pt-2.5 border-t border-violet-100/70 dark:border-white/5"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-1 text-[11px] font-black text-violet-600 dark:text-violet-400">
            <Eye className="h-3.5 w-3.5" />
            <span>Ver Detalhes</span>
          </div>

          {canEdit && (
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => onEdit?.(item)}
                className="h-7 px-2 text-[11px] font-bold text-muted-foreground hover:text-foreground"
              >
                Editar
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => onDelete?.(item.id)}
                className="h-7 px-2 text-[11px] font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

interface PortfolioItemDetailsModalProps {
  item: PortfolioItemRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
  track?: TrackVisualIdentity
  canEdit?: boolean
  onEdit?: (item: PortfolioItemRecord) => void
}

export function PortfolioItemDetailsModal({
  item,
  open,
  onOpenChange,
  track,
  canEdit,
  onEdit,
}: PortfolioItemDetailsModalProps) {
  if (!item) return null

  const imageUrl = getPortfolioItemImageUrl(item)
  const pdfUrl = getPortfolioItemPdfUrl(item)
  const attachmentUrls = getPortfolioItemAttachmentUrls(item)
  const tags = Array.isArray(item.tags) ? item.tags : []
  const hasPrice = typeof item.price === 'number' && item.price > 0

  // Sanitização e transformação de URL de Embed via serviço existente
  const embedData = item.embed_url
    ? convertCommonLinkToNativeEmbed(item.embed_url, item.title)
    : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-[26px] p-6 space-y-5">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            {item.course_title && (
              <Badge
                variant="outline"
                className={cn('text-[11px] font-black', track?.badgeBg)}
                style={{ borderColor: track?.accentColor }}
              >
                {item.course_title}
              </Badge>
            )}
            {item.is_featured && (
              <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white font-black text-[10px]">
                <Flame className="mr-1 h-3 w-3 fill-current" /> Destaque da Vitrine
              </Badge>
            )}
            {item.is_published === false && (
              <Badge variant="secondary" className="text-[10px]">
                Rascunho
              </Badge>
            )}
          </div>

          <DialogTitle className="text-xl font-black text-foreground">{item.title}</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Item cadastrado na vitrine de trabalhos em{' '}
            {new Date(item.created).toLocaleDateString('pt-BR')}
          </DialogDescription>
        </DialogHeader>

        {/* Preço de Vitrine / Loja */}
        {hasPrice && (
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
            <div>
              <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 block">
                Disponível para aquisição / contratação direta:
              </span>
              <strong className="text-xl font-black text-emerald-700 dark:text-emerald-400">
                R${' '}
                {item.price?.toLocaleString('pt-BR', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </strong>
            </div>
            {item.link && (
              <Button
                asChild
                className="rounded-xl bg-emerald-600 text-xs font-black text-white hover:bg-emerald-700 shadow-sm"
              >
                <a href={item.link} target="_blank" rel="noreferrer">
                  Comprar / Contratar <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                </a>
              </Button>
            )}
          </div>
        )}

        {/* Visualizador de Mídia Principal (EMBED, PDF ou Imagem) */}
        {item.content_type === 'embed' && embedData ? (
          <div className="space-y-2">
            <span className="text-xs font-black text-foreground flex items-center gap-1.5">
              <Video className="h-4 w-4 text-violet-600" /> Player de Mídia / Protótipo Interativo
            </span>
            <div className="overflow-hidden rounded-2xl border border-violet-100 bg-black/5 dark:border-white/10">
              {embedData.iframeHtml ? (
                <div
                  dangerouslySetInnerHTML={{ __html: embedData.iframeHtml }}
                  className="w-full flex justify-center [&>iframe]:w-full [&>iframe]:rounded-2xl"
                />
              ) : (
                <iframe
                  src={embedData.embedUrl}
                  title={item.title}
                  className="w-full h-80 rounded-2xl border-0"
                  allowFullScreen
                />
              )}
            </div>
          </div>
        ) : item.content_type === 'pdf' && pdfUrl ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-rose-600" /> Documento PDF Integrado
              </span>
              <Button asChild size="sm" variant="outline" className="rounded-xl text-xs font-bold">
                <a href={pdfUrl} target="_blank" rel="noreferrer">
                  Abrir PDF em tela cheia <ExternalLink className="ml-1 h-3 w-3" />
                </a>
              </Button>
            </div>
            <div className="overflow-hidden rounded-2xl border border-violet-100 bg-zinc-100 dark:border-white/10 dark:bg-zinc-900 h-96">
              <iframe
                src={`${pdfUrl}#toolbar=1`}
                title={item.title}
                className="w-full h-full border-0"
              />
            </div>
          </div>
        ) : imageUrl ? (
          <div className="overflow-hidden rounded-2xl border border-violet-100 dark:border-white/10">
            <img
              src={imageUrl}
              alt={item.title}
              className="w-full max-h-96 object-cover rounded-2xl"
            />
          </div>
        ) : null}

        {/* Descrição Completa */}
        {item.description && (
          <div className="space-y-1.5">
            <h5 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
              Sobre o Trabalho
            </h5>
            <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap">
              {item.description}
            </p>
          </div>
        )}

        {/* Tags da Vitrine */}
        {tags.length > 0 && (
          <div className="space-y-1.5">
            <h5 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
              Categorias & Competências
            </h5>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2 py-1 text-xs font-bold text-violet-700 dark:bg-violet-950/40 dark:text-violet-300"
                >
                  <Tag className="h-3 w-3 opacity-60" /> {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Anexos adicionais (arquivos, imagens complementares) */}
        {attachmentUrls.length > 0 && (
          <div className="space-y-2">
            <h5 className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <Paperclip className="h-3.5 w-3.5" /> Arquivos Anexados ({attachmentUrls.length})
            </h5>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {attachmentUrls.map((url, idx) => {
                const name = item.attachments?.[idx] || `Anexo ${idx + 1}`
                return (
                  <a
                    key={idx}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between p-2.5 rounded-xl border border-violet-100 bg-violet-50/40 hover:bg-violet-100/60 dark:border-white/10 dark:bg-violet-950/20 text-xs font-bold text-foreground transition"
                  >
                    <span className="truncate max-w-[200px]">{name}</span>
                    <ExternalLink className="h-3.5 w-3.5 text-violet-600 shrink-0" />
                  </a>
                )
              })}
            </div>
          </div>
        )}

        {/* Link Externo Principal */}
        {item.link && (
          <div className="pt-2">
            <Button
              asChild
              variant="outline"
              className="w-full rounded-xl text-xs font-bold border-violet-200 hover:bg-violet-50 dark:border-violet-800"
            >
              <a href={item.link} target="_blank" rel="noreferrer">
                <Globe className="mr-1.5 h-3.5 w-3.5 text-violet-600" />
                Acessar Link Externo do Projeto ({item.link})
              </a>
            </Button>
          </div>
        )}

        {/* Ações do Dono / Admin */}
        {canEdit && (
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-violet-100 dark:border-white/10">
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={() => {
                onOpenChange(false)
                onEdit?.(item)
              }}
              className="rounded-xl bg-violet-600 text-xs font-black text-white hover:bg-violet-700"
            >
              Editar este Item
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
