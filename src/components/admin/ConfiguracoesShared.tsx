import { useState, type ReactNode } from 'react'
import { LoaderCircle } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

/** Linha de toggle reutilizável dos painéis de notificação. */
export function ToggleRow({
  title,
  description,
  checked,
  onCheckedChange,
  icon,
  iconBg,
}: {
  title: string
  description: string
  checked: boolean
  onCheckedChange: (v: boolean) => void
  icon?: ReactNode
  iconBg?: string
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-2xl border border-violet-100 bg-card p-4 shadow-xs transition hover:border-violet-200 dark:border-violet-900/50 dark:bg-card/60">
      <div className="flex items-start gap-3">
        {icon && (
          <div
            className={cn(
              'grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white shadow-xs',
              iconBg || 'bg-gradient-to-br from-violet-500 to-purple-600',
            )}
          >
            {icon}
          </div>
        )}
        <div>
          <strong className="block text-sm font-black text-foreground">{title}</strong>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{description}</p>
        </div>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} className="mt-1 shrink-0" />
    </div>
  )
}

/** Cabeçalho de painel com ícone, título, badges e descrição/note. */
export function PanelHeader({
  icon,
  title,
  badges,
  description,
  note,
  iconBg,
}: {
  icon: ReactNode
  title: string
  badges?: string[]
  description?: string
  note?: string
  iconBg?: string
}) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-violet-100 bg-gradient-to-r from-violet-50/60 via-purple-50/40 to-pink-50/40 p-5 dark:border-violet-900/50 dark:from-violet-950/20 dark:via-purple-950/10 dark:to-pink-950/10 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white shadow-md',
            iconBg || 'bg-gradient-to-br from-violet-600 to-purple-700',
          )}
        >
          {icon}
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-black text-foreground">{title}</h2>
            {badges?.map((b) => (
              <Badge
                key={b}
                variant="secondary"
                className="bg-violet-100 text-[10px] font-extrabold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300"
              >
                {b}
              </Badge>
            ))}
          </div>
          {description && (
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">
              {description}
            </p>
          )}
        </div>
      </div>
      {note && (
        <div className="flex items-start gap-2 rounded-xl border border-violet-200/60 bg-background/80 px-3 py-2 dark:border-violet-900/40">
          <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-violet-600 text-[9px] font-black text-white">
            i
          </span>
          <span className="text-[11px] font-semibold leading-snug text-foreground/80">{note}</span>
        </div>
      )}
    </div>
  )
}

/** Placeholder honesto para seções ainda sem painel dedicado. */
export function ComingSoonPanel({
  icon,
  title,
  description,
}: {
  icon: ReactNode
  title: string
  description: string
}) {
  return (
    <div className="rounded-2xl border border-dashed border-violet-200 bg-violet-50/30 p-8 text-center dark:border-violet-900/50 dark:bg-violet-950/10">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300">
        {icon}
      </div>
      <h2 className="mt-3 text-base font-black text-foreground">{title}</h2>
      <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
        {description}
      </p>
      <Badge
        variant="secondary"
        className="mt-4 bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
      >
        Em breve
      </Badge>
    </div>
  )
}

/** Botão "Salvar" padrão dos painéis com feedback de loading. */
export function SaveButton({
  saving,
  onClick,
  label = 'Salvar',
}: {
  saving: boolean
  onClick: () => void
  label?: string
}) {
  return (
    <div className="flex justify-end pt-2">
      <Button
        type="button"
        disabled={saving}
        onClick={onClick}
        className="gradient-button h-10 rounded-xl px-6 text-xs font-black shadow-sm"
      >
        {saving ? (
          <>
            <LoaderCircle className="mr-2 h-3.5 w-3.5 animate-spin" />
            Salvando…
          </>
        ) : (
          label
        )}
      </Button>
    </div>
  )
}

/** Campo de texto com label e dica opcional. */
export function FieldRow({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-black text-foreground">{label}</label>
      {children}
      {hint && <p className="text-[11px] leading-snug text-muted-foreground">{hint}</p>}
    </div>
  )
}

/** Máscara de telefone brasileiro compartilhada pelos laboratórios de teste. */
export function formatBrazilianPhone(val: string): string {
  const digits = val.replace(/\D/g, '')
  if (!digits) return ''
  const local = digits.startsWith('55') && digits.length > 10 ? digits.slice(2) : digits
  if (local.length <= 2) return `(${local}`
  if (local.length <= 7) return `(${local.slice(0, 2)}) ${local.slice(2)}`
  return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7, 11)}`
}

/** Laboratório de teste de WhatsApp — dispara POST real ao hook /backend/v1/whatsapp/test-send. */
export function WhatsAppTestLab({
  title,
  badge,
  description,
  phone,
  onPhoneChange,
}: {
  title: string
  badge?: string
  description: string
  phone: string
  onPhoneChange: (v: string) => void
}) {
  const [sending, setSending] = useState(false)

  const sendTest = async () => {
    const raw = phone.replace(/\D/g, '')
    if (raw.length < 10 || raw.length > 13) {
      toast.error('Informe um número de celular válido com DDD (ex: (69) 98412-9320).')
      return
    }
    setSending(true)
    try {
      const pb = (await import('@/lib/pocketbase/client')).default
      const res = await pb.send<{ success: boolean; error?: string; status_code?: number }>(
        '/backend/v1/whatsapp/test-send',
        {
          method: 'POST',
          body: JSON.stringify({ phone: raw, message: '' }),
        },
      )
      if (res.success) {
        toast.success(`WhatsApp de teste enviado para ${phone} com sucesso!`)
      } else {
        toast.warning(
          res.error ||
            'A integração de WhatsApp não está configurada no servidor (credenciais ausentes).',
        )
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao chamar o endpoint de teste.'
      toast.warning(
        msg.includes('Credenciais') || msg.includes('404')
          ? 'A integração de WhatsApp (waScript/WATI) não está configurada no servidor — o aviso é honesto.'
          : msg,
      )
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="rounded-2xl border border-pink-200/70 bg-gradient-to-r from-pink-50/60 to-violet-50/40 p-5 dark:border-pink-900/40 dark:from-pink-950/15 dark:to-violet-950/15">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-black text-foreground">{title}</h3>
        {badge && (
          <Badge className="bg-gradient-to-r from-violet-600 to-pink-600 text-[10px] font-extrabold text-white">
            {badge}
          </Badge>
        )}
      </div>
      <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">{description}</p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          type="tel"
          value={phone}
          onChange={(e) => onPhoneChange(formatBrazilianPhone(e.target.value))}
          placeholder="(69) 98412-9320"
          className="rounded-xl text-xs font-bold"
        />
        <Button
          type="button"
          disabled={sending}
          onClick={() => void sendTest()}
          className="h-10 shrink-0 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-xs font-black text-white shadow-sm hover:opacity-90"
        >
          {sending ? (
            <>
              <LoaderCircle className="mr-2 h-3.5 w-3.5 animate-spin" />
              Enviando…
            </>
          ) : (
            'Enviar WhatsApp de teste'
          )}
        </Button>
      </div>
    </div>
  )
}
