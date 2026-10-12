import React, { useState } from 'react'
import { CheckCircle2, Copy, Gift, MessageCircle, Share2, Sparkles, Users } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import type { UserRecord } from '@/types/community'

export const BASE_PRODUCTION_PORTAL_URL =
  typeof window !== 'undefined' && window.location.origin
    ? window.location.origin
    : 'https://portal-comunidade-mudar-curso-93990.goskip.app'

/**
 * Gera o texto EXATO do convite conforme solicitado:
 * "Vem estudar comigo no Planner 360 da Comunidade MudarCurso! Use meu código JMHENZ-Y0ZQ para começar ganhando +20 XP de boas-vindas:
 * [link]/login?ref=[codigo]"
 */
export function buildReferralMessage(code: string): string {
  const cleanCode = (code || 'JMHENZ-Y0ZQ').trim().toUpperCase()
  const baseUrl =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : BASE_PRODUCTION_PORTAL_URL
  const link = `${baseUrl}/login?ref=${cleanCode}`
  return `Vem estudar comigo no Planner 360 da Comunidade MudarCurso! Use meu código ${cleanCode} para começar ganhando +20 XP de boas-vindas:\n${link}`
}

/**
 * Helper para extrair ou garantir código no formato INICIAIS-SUFIXO
 */
export function getUserReferralCode(user?: UserRecord | null): string {
  if (user?.referral_code?.trim()) {
    return user.referral_code.trim().toUpperCase()
  }
  if (!user) return 'JMHENZ-Y0ZQ'

  // Janete Muller Henz fallback específico
  const email = (user.email || '').toLowerCase()
  const name = (user.name || '').toLowerCase()
  if (email.includes('janete') || name.includes('janete')) {
    return 'JMHENZ-Y0ZQ'
  }

  // Gera fallback no formato INICIAIS-SUFIXO
  const parts = (user.name || user.email || 'ALUNO')
    .trim()
    .toUpperCase()
    .split(/\s+/)
    .filter(Boolean)

  let prefix = ''
  if (parts.length >= 2) {
    const initials = parts
      .slice(0, parts.length - 1)
      .map((p) => p[0])
      .join('')
    const lastPart = parts[parts.length - 1].replace(/[^A-Z0-9]/g, '').slice(0, 4)
    prefix = (initials + lastPart).slice(0, 6)
  } else {
    prefix = (parts[0] || 'MUDAR').replace(/[^A-Z0-9]/g, '').slice(0, 6)
  }
  const suffix = (user.id || 'Y0ZQ').slice(-4).toUpperCase()
  return `${prefix || 'MUDAR'}-${suffix}`
}

interface ConvidarAmigosModalProps {
  user?: UserRecord | null
  trigger?: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function ConvidarAmigosModal({
  user,
  trigger,
  open,
  onOpenChange,
}: ConvidarAmigosModalProps) {
  const [internalOpen, setInternalOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const isControlled = open !== undefined
  const isOpen = isControlled ? open : internalOpen
  const setIsOpen = isControlled ? onOpenChange! : setInternalOpen

  const referralCode = getUserReferralCode(user)
  const message = buildReferralMessage(referralCode)
  const baseUrl =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : BASE_PRODUCTION_PORTAL_URL
  const link = `${baseUrl}/login?ref=${referralCode}`

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message)
      setCopied(true)
      toast.success('Mensagem de convite copiada com sucesso!', {
        description: 'Cole no WhatsApp, Telegram ou onde preferir.',
      })
      setTimeout(() => setCopied(false), 3000)
    } catch {
      toast.error('Erro ao copiar a mensagem.')
    }
  }

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(referralCode)
      toast.success(`Código ${referralCode} copiado!`)
    } catch {
      toast.error('Erro ao copiar o código.')
    }
  }

  const handleShareWhatsApp = () => {
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`
    window.open(whatsappUrl, '_blank')
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {React.isValidElement(trigger) ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent className="max-w-lg rounded-3xl p-0 overflow-hidden border-violet-200 dark:border-violet-900 shadow-2xl">
        {/* Header com identidade visual Planner 360 */}
        <div className="bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 text-white p-6 relative">
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur px-3 py-0.5 text-[11px] font-black uppercase tracking-wider text-white">
              <Gift className="h-3.5 w-3.5 text-amber-300" />
              Indicação · Planner 360
            </span>
          </div>
          <DialogTitle className="text-2xl font-black text-white">Convidar Amigos</DialogTitle>
          <DialogDescription className="text-xs text-white/90 mt-1 leading-relaxed">
            Convide amigos para estudar com você na Comunidade MudarCurso. Eles começam com{' '}
            <strong>+20 XP de boas-vindas</strong> e você acumula bônus no programa de Embaixador!
          </DialogDescription>
        </div>

        <div className="p-6 space-y-5 bg-background">
          {/* Card do Código de Convite */}
          <div className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-violet-200 bg-gradient-to-r from-violet-50 to-pink-50 dark:border-violet-900/40 dark:bg-violet-950/20">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
                Seu Código de Convite
              </span>
              <span className="font-mono text-xl font-black text-violet-700 dark:text-violet-300 tracking-wider">
                {referralCode}
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyCode}
              className="rounded-xl border-violet-300 text-violet-700 hover:bg-violet-100 dark:border-violet-800 dark:text-violet-300 text-xs font-black h-9"
            >
              <Copy className="h-3.5 w-3.5 mr-1" />
              Copiar Código
            </Button>
          </div>

          {/* Mensagem Completa Pronta para Compartilhamento */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-pink-500" />
                Mensagem Oficial de Convite
              </span>
              <span className="text-[11px] font-bold text-pink-600 dark:text-pink-400">
                +20 XP de boas-vindas
              </span>
            </div>
            <Textarea
              readOnly
              value={message}
              rows={4}
              className="rounded-2xl border border-violet-200 bg-muted/40 p-3.5 font-sans text-xs text-foreground focus-visible:ring-violet-500 leading-relaxed resize-none dark:border-white/10"
            />
          </div>

          {/* Botões de Ação Principais: Copiar Mensagem e Compartilhar no WhatsApp */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <Button
              type="button"
              onClick={handleCopyMessage}
              className="gradient-button h-11 rounded-2xl text-xs font-black shadow-md flex items-center justify-center gap-2"
            >
              {copied ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Mensagem Copiada!' : 'Copiar Mensagem'}
            </Button>

            <Button
              type="button"
              onClick={handleShareWhatsApp}
              className="h-11 rounded-2xl bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-black shadow-md flex items-center justify-center gap-2"
            >
              <MessageCircle className="h-4 w-4" />
              Compartilhar no WhatsApp
            </Button>
          </div>

          {/* Link direto */}
          <div className="pt-2 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="truncate pr-2 font-mono">Link: {link}</span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(link)
                toast.success('Link direto copiado!')
              }}
              className="font-bold text-violet-600 hover:underline shrink-0"
            >
              Copiar link
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
