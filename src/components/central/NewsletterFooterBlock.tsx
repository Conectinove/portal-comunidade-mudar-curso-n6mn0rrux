import React, { useState } from 'react'
import { BrandLogo } from '@/components/common/BrandLogo'
import {
  Heart,
  MessageSquare,
  Share2,
  Copy,
  Check,
  Facebook,
  Twitter,
  Linkedin,
  Send,
  ExternalLink,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

export interface NewsletterFooterLink {
  label: string
  url: string
}

export interface NewsletterFooterSocial {
  facebook?: string
  instagram?: string
  youtube?: string
  linkedin?: string
  threads?: string
  x?: string
  whatsapp?: string
}

export interface NewsletterFooterData {
  navLinks?: NewsletterFooterLink[]
  headline?: string
  copyrightText?: string
  addressLine1?: string
  addressLine2?: string
  unsubscribeUrl?: string
  unsubscribeText?: string
  badgeText?: string
  socialLinks?: NewsletterFooterSocial
  initialLikes?: number
  initialComments?: number
  backgroundColor?: string
  allowLikes?: boolean
  allowComments?: boolean
}

interface NewsletterFooterBlockProps {
  data?: NewsletterFooterData
  isEditing?: boolean
  postId?: string
  postTitle?: string
  postUrl?: string
  onChange?: (next: NewsletterFooterData) => void
  onCommentClick?: () => void
}

export function NewsletterFooterBlock({
  data,
  isEditing = false,
  postId,
  postTitle = 'Boletim MudarCurso',
  postUrl,
  onChange,
  onCommentClick,
}: NewsletterFooterBlockProps) {
  const currentYear = new Date().getFullYear()

  // Valores padrão fiéis à captura 1
  const navLinks: NewsletterFooterLink[] = data?.navLinks || [
    { label: 'ANUNCIE', url: 'https://mudarcurso.com.br/anuncie' },
    { label: 'APRENDA', url: 'https://mudarcurso.com.br/catalogo' },
    { label: 'INVESTA', url: 'https://mudarcurso.com.br/carreiras' },
    { label: 'COMPRE', url: 'https://mudarcurso.com.br/checkout' },
  ]

  const headline = data?.headline || 'SUCESSO EXIGE UM PLANO APLICADO'
  const copyrightText = data?.copyrightText || `© ${currentYear} MudarCurso.com.br`
  const addressLine1 = data?.addressLine1 || 'Rua Guaporé, 5333'
  const addressLine2 = data?.addressLine2 || 'Rolim de Moura, RO 76940-000, Brazil'
  const unsubscribeUrl =
    data?.unsubscribeUrl || 'mailto:contato@mudarcurso.com.br?subject=Cancelar%20assinatura'
  const unsubscribeText = data?.unsubscribeText || 'Cancelar assinatura'
  const badgeText = data?.badgeText || 'Enviado via MudarCurso'
  const bgColor = data?.backgroundColor || '#9B2CFA' // magenta/violeta da captura 1

  // Estado interativo de curtir
  const [liked, setLiked] = useState(false)
  const [likesCount, setLikesCount] = useState<number>(data?.initialLikes ?? 12)
  const [copied, setCopied] = useState(false)

  // Resolução da URL pública do post
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://portal.mudarcurso.com.br'
  const effectiveUrl =
    postUrl || (postId ? `${origin}/comunidade/central/posts/${postId}/visualizar` : origin)

  const handleUpdate = (patch: Partial<NewsletterFooterData>) => {
    if (onChange) {
      onChange({
        ...(data || {}),
        ...patch,
      })
    }
  }

  const handleLike = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const nextLiked = !liked
    setLiked(nextLiked)
    setLikesCount((prev) => Math.max(0, prev + (nextLiked ? 1 : -1)))
    toast.success(nextLiked ? 'Obrigado pelo seu feedback! ❤️' : 'Curtida removida.')
  }

  const handleCopyLink = () => {
    navigator.clipboard.writeText(effectiveUrl)
    setCopied(true)
    toast.success('Link do post copiado!')
    setTimeout(() => setCopied(false), 2000)
  }

  // Links de compartilhamento reais
  const shareUrls = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(effectiveUrl)}`,
    threads: `https://threads.net/intent/post?text=${encodeURIComponent(`${postTitle} ${effectiveUrl}`)}`,
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(postTitle)}&url=${encodeURIComponent(effectiveUrl)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(effectiveUrl)}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`📰 *${postTitle}*\n${effectiveUrl}`)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(effectiveUrl)}&text=${encodeURIComponent(postTitle)}`,
  }

  return (
    <div className="w-full mt-10 rounded-2xl overflow-hidden shadow-2xl transition-all border border-violet-200/50 dark:border-violet-900/50 font-sans">
      {/* ========================================================= */}
      {/* FAIXA SUPERIOR: LINKS EDITÁVEIS + COMPARTILHAMENTO + CURTIR */}
      {/* ========================================================= */}
      <div className="bg-white dark:bg-card px-5 sm:px-8 py-5 border-b border-border/80 space-y-4 text-foreground">
        {/* Linha 1: "ANUNCIE // APRENDA // INVESTA // COMPRE" */}
        <div className="border border-border/70 rounded-xl p-3 bg-muted/20 text-center">
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm sm:text-base font-black italic tracking-wide">
            {navLinks.map((link, idx) => (
              <React.Fragment key={idx}>
                {isEditing ? (
                  <div className="inline-flex items-center gap-1">
                    <input
                      type="text"
                      value={link.label}
                      onChange={(e) => {
                        const next = [...navLinks]
                        next[idx] = { ...link, label: e.target.value.toUpperCase() }
                        handleUpdate({ navLinks: next })
                      }}
                      className="w-20 sm:w-24 px-1.5 py-0.5 rounded text-xs font-black uppercase tracking-wider underline italic bg-background border border-border text-center"
                    />
                  </div>
                ) : (
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="underline text-violet-800 dark:text-violet-300 hover:text-pink-600 transition decoration-2 underline-offset-2"
                  >
                    {link.label}
                  </a>
                )}
                {idx < navLinks.length - 1 && (
                  <span className="text-muted-foreground/60 select-none font-normal">//</span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Linha 2: "Share on: Facebook | Threads | X | LinkedIn" + Curtir + Comentar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {/* Lado Esquerdo: Share on... */}
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-muted-foreground">
            <span className="text-foreground font-bold">Share on:</span>
            <a
              href={shareUrls.facebook}
              target="_blank"
              rel="noreferrer"
              className="underline text-foreground hover:text-violet-600 transition decoration-1 underline-offset-2"
            >
              Facebook
            </a>
            <span className="text-muted-foreground/40">|</span>
            <a
              href={shareUrls.threads}
              target="_blank"
              rel="noreferrer"
              className="underline text-foreground hover:text-violet-600 transition decoration-1 underline-offset-2"
            >
              Threads
            </a>
            <span className="text-muted-foreground/40">|</span>
            <a
              href={shareUrls.x}
              target="_blank"
              rel="noreferrer"
              className="underline text-foreground hover:text-violet-600 transition decoration-1 underline-offset-2"
            >
              X
            </a>
            <span className="text-muted-foreground/40">|</span>
            <a
              href={shareUrls.linkedin}
              target="_blank"
              rel="noreferrer"
              className="underline text-foreground hover:text-violet-600 transition decoration-1 underline-offset-2"
            >
              LinkedIn
            </a>
          </div>

          {/* Lado Direito: Botões Circulares de Curtir (Coração) e Comentar (Balão) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleLike}
              className={cn(
                'h-9 w-9 rounded-full border flex items-center justify-center transition-all shadow-xs',
                liked
                  ? 'border-pink-500 bg-pink-50 dark:bg-pink-950/60 text-pink-600 scale-105'
                  : 'border-border bg-background text-muted-foreground hover:text-pink-600 hover:border-pink-300',
              )}
              title={liked ? 'Curtido' : 'Curtir este post'}
            >
              <Heart className={cn('h-4 w-4', liked ? 'fill-pink-500 text-pink-500' : '')} />
            </button>

            <button
              type="button"
              onClick={() => {
                if (onCommentClick) {
                  onCommentClick()
                } else {
                  toast.info('Área de comentários ativada no post.')
                }
              }}
              className="h-9 w-9 rounded-full border border-border bg-background flex items-center justify-center text-muted-foreground hover:text-violet-600 hover:border-violet-300 transition-all shadow-xs"
              title="Comentar"
            >
              <MessageSquare className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="h-9 w-9 rounded-full border border-border bg-background flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-border transition-all shadow-xs"
              title="Copiar Link"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-600" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* RODAPÉ INSTITUCIONAL MAGENTA/VIOLETA (Fiel à captura 1) */}
      {/* ========================================================= */}
      <div
        className="px-6 sm:px-10 py-10 sm:py-12 text-white space-y-7 relative overflow-hidden"
        style={{ backgroundColor: bgColor }}
      >
        {/* Logo / Monograma "M" da MudarCurso */}
        <div className="flex items-center justify-start">
          <div className="h-12 w-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-lg border border-white/25">
            <BrandLogo variant="square" size="sm" interactive={false} />
          </div>
        </div>

        {/* Título em Caixa Alta (Padrão: SUCESSO EXIGE UM PLANO APLICADO) */}
        <div>
          {isEditing ? (
            <input
              type="text"
              value={headline}
              onChange={(e) => handleUpdate({ headline: e.target.value })}
              className="w-full bg-white/10 border border-white/30 rounded-xl px-3 py-2 text-white font-black text-lg sm:text-2xl uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-white"
              placeholder="SUCESSO EXIGE UM PLANO APLICADO"
            />
          ) : (
            <h3 className="text-lg sm:text-2xl lg:text-3xl font-black uppercase tracking-wider text-white">
              {headline}
            </h3>
          )}
        </div>

        {/* Informações Institucionais e Endereço */}
        <div className="space-y-1.5 text-xs sm:text-sm text-white/95 font-medium leading-relaxed">
          {isEditing ? (
            <div className="space-y-2 max-w-md">
              <input
                type="text"
                value={copyrightText}
                onChange={(e) => handleUpdate({ copyrightText: e.target.value })}
                className="w-full bg-white/10 border border-white/25 rounded-lg px-2.5 py-1 text-xs text-white"
              />
              <input
                type="text"
                value={addressLine1}
                onChange={(e) => handleUpdate({ addressLine1: e.target.value })}
                className="w-full bg-white/10 border border-white/25 rounded-lg px-2.5 py-1 text-xs text-white"
              />
              <input
                type="text"
                value={addressLine2}
                onChange={(e) => handleUpdate({ addressLine2: e.target.value })}
                className="w-full bg-white/10 border border-white/25 rounded-lg px-2.5 py-1 text-xs text-white"
              />
            </div>
          ) : (
            <>
              <p className="font-semibold underline decoration-1 underline-offset-2">
                {copyrightText}
              </p>
              <p className="italic underline decoration-1 underline-offset-2">{addressLine1}</p>
              <p className="italic underline decoration-1 underline-offset-2">{addressLine2}</p>
            </>
          )}

          {/* Link "Cancelar assinatura" */}
          <div className="pt-2">
            <a
              href={unsubscribeUrl}
              className="inline-block text-xs sm:text-sm underline font-bold text-white hover:text-white/80 transition decoration-1 underline-offset-2"
            >
              {unsubscribeText}
            </a>
          </div>
        </div>

        {/* Ícones Sociais (Facebook, Instagram, YouTube) */}
        <div className="flex items-center gap-4 pt-1">
          <a
            href={data?.socialLinks?.facebook || 'https://facebook.com/mudarcurso'}
            target="_blank"
            rel="noreferrer"
            className="h-8 w-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition"
            title="Facebook"
          >
            <Facebook className="h-4 w-4" />
          </a>
          <a
            href={data?.socialLinks?.instagram || 'https://instagram.com/mudarcurso'}
            target="_blank"
            rel="noreferrer"
            className="h-8 w-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition"
            title="Instagram"
          >
            <span className="font-bold text-xs">IG</span>
          </a>
          <a
            href={data?.socialLinks?.youtube || 'https://youtube.com/@mudarcurso'}
            target="_blank"
            rel="noreferrer"
            className="h-8 w-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition"
            title="YouTube"
          >
            <span className="font-bold text-xs">YT</span>
          </a>
        </div>

        {/* Badge "Alimentado por beehiiv" -> Substituído por "Enviado via MudarCurso" */}
        <div className="pt-2">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-slate-900 font-bold text-xs shadow-md">
            <span className="h-2 w-2 rounded-full bg-violet-600 animate-pulse" />
            <span>{badgeText}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default NewsletterFooterBlock
