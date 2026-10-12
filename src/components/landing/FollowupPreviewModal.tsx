// src/components/landing/FollowupPreviewModal.tsx
import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Mail, Clock, Send, CheckCircle2, Sparkles, AlertCircle } from 'lucide-react'
import type { FollowupEmailItem } from '@/types/landingPages'
import { toast } from 'sonner'
import { scheduleFollowupSequence } from '@/services/landingPages'

interface FollowupPreviewModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  landingId: string
  landingNome: string
  landingSlug: string
  segmento?: string
  emails?: FollowupEmailItem[]
  onSuccess?: () => void
}

export function FollowupPreviewModal({
  open,
  onOpenChange,
  landingId,
  landingNome,
  landingSlug,
  segmento = 'Leads · EMPRESTE LUCRES',
  emails,
  onSuccess,
}: FollowupPreviewModalProps) {
  const defaultEmails: FollowupEmailItem[] = [
    {
      delay_days: 0,
      etapa: 'D+0 | Boas-vindas',
      assunto: 'Acesso liberado: Guia Empreste Lucres',
      preview:
        'Tudo o que você precisa para dominar o mercado de crédito e lucrar alto com certificação.',
      corpo:
        'Olá!\nParabéns por dar o primeiro passo. Você acaba de garantir acesso ao método Empreste Lucres da Mudar Curso.\nAqui você aprende a operar no mercado financeiro com segurança e chancela do MEC. Milhares de...',
      cta_text: 'CTA: ACESSAR MEU MATERIAL AGORA',
      cta_url: 'https://www.mudarcurso.com.br/aluno/material',
      horario_sugerido: '12/10/2026, 12:52:06',
    },
    {
      delay_days: 2,
      etapa: 'D+2 | Prova social',
      assunto: 'Como o João lucrou R$ 5k no primeiro mês 🚀',
      preview:
        'Veja como a certificação MEC da Mudar Curso abre portas reais no mercado de crédito.',
      corpo:
        'Muitos duvidam se é possível lucrar com empréstimos sem ter capital próprio. O João, nosso aluno, aplicou o método Empreste Lucres e faturou R$ 5.200 logo no primeiro mês.\nNossa certificação MEC garante a autoridade que você precisa para fechar negócios. Não é sorte, é método e credibilidade....',
      cta_text: 'CTA: VER DEPOIMENTO COMPLETO DO JOÃO',
      cta_url: 'https://www.mudarcurso.com.br/casos-de-sucesso',
      horario_sugerido: '14/10/2026, 12:52:06',
    },
    {
      delay_days: 4,
      etapa: 'D+4 | Oferta especial',
      assunto: '⚡ Últimas vagas com condição exclusiva da turma MEC ⚡',
      preview: 'Oportunidade limitada para garantir sua mentoria e certificação completa.',
      corpo:
        'Não deixe passar o momento de entrar no mercado de crédito com acompanhamento direto e emissão acelerada de certificado MEC.\nCondição exclusiva liberada por apenas 48 horas para a sua turma.',
      cta_text: 'CTA: GARANTIR MINHA VAGA COM DESCONTO',
      cta_url: 'https://www.mudarcurso.com.br/matricula/serpro',
      horario_sugerido: '16/10/2026, 12:52:06',
    },
  ]

  const sequenceEmails = emails && emails.length > 0 ? emails : defaultEmails
  const [selectedIndices, setSelectedIndices] = useState<number[]>(sequenceEmails.map((_, i) => i))
  const [isScheduling, setIsScheduling] = useState(false)

  const toggleSelect = (index: number) => {
    if (selectedIndices.includes(index)) {
      setSelectedIndices(selectedIndices.filter((i) => i !== index))
    } else {
      setSelectedIndices([...selectedIndices, index].sort())
    }
  }

  const handleSchedule = async () => {
    if (selectedIndices.length === 0) {
      toast.error('Selecione pelo menos 1 e-mail para agendar.')
      return
    }

    setIsScheduling(true)
    try {
      const emailsToSchedule = sequenceEmails.filter((_, idx) => selectedIndices.includes(idx))
      const res = await scheduleFollowupSequence({
        landing_id: landingId,
        segmento: segmento || `Leads · ${landingNome}`,
        emails: emailsToSchedule,
      })

      if (res.success) {
        toast.success(res.message || 'E-mails agendados com sucesso na régua!')
        onOpenChange(false)
        onSuccess?.()
      } else {
        toast.error(res.message || 'Falha ao agendar os e-mails.')
      }
    } catch {
      toast.error('Erro de conexão ao agendar e-mails.')
    } finally {
      setIsScheduling(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-7 rounded-3xl border border-violet-100 shadow-2xl bg-white dark:bg-card">
        {/* Cabeçalho fiel à Captura 1 */}
        <DialogHeader className="space-y-1.5 text-left">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300">
              <Mail className="h-4 w-4" />
            </span>
            <DialogTitle className="text-xl font-black text-foreground tracking-tight">
              Prévia da régua de follow-up
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground font-medium">
            Confira os {sequenceEmails.length} e-mails que serão agendados antes de salvar.
          </DialogDescription>
        </DialogHeader>

        {/* Pílulas de Contexto da Captura 1 */}
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-violet-50 text-violet-700 border border-violet-200/80 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-900/40">
            <span className="h-2 w-2 rounded-full bg-violet-600 animate-pulse" />
            Segmento: {segmento || `Leads · ${landingNome}`}
          </div>
          <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold bg-gray-100 text-gray-700 border border-gray-200 dark:bg-white/5 dark:text-gray-300 dark:border-white/10">
            Landing: {landingNome || 'EMPRESTE LUCRES'}
          </div>
          <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-mono font-bold bg-gray-100 text-gray-700 border border-gray-200 dark:bg-white/5 dark:text-gray-300 dark:border-white/10">
            Slug: /{landingSlug || 'e'}
          </div>
        </div>

        {/* Lista de Cards de E-mail agendados (D+0, D+2, D+4...) */}
        <div className="space-y-4 pt-3">
          {sequenceEmails.map((item, idx) => {
            const isChecked = selectedIndices.includes(idx)
            return (
              <div
                key={idx}
                className={`p-4 sm:p-5 rounded-2xl border transition shadow-xs ${
                  isChecked
                    ? 'border-violet-200 bg-white dark:bg-card/90 dark:border-violet-900/60'
                    : 'border-gray-200 bg-gray-50/60 opacity-60 dark:bg-white/[0.02] dark:border-white/10'
                }`}
              >
                {/* Linha superior: Tag D+X e Horário */}
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-gray-100 dark:border-white/5">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                      {item.delay_days === 0 ? 'D+0' : `D+${item.delay_days}`}
                    </span>
                    <strong className="text-xs font-black text-foreground">
                      {item.etapa || (item.delay_days === 0 ? 'Boas-vindas' : 'Follow-up')}
                    </strong>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-mono">
                    <Clock className="h-3 w-3 text-violet-500" />
                    <span>{item.horario_sugerido || 'Em até 24h'}</span>
                  </div>
                </div>

                {/* Assunto e Checkbox */}
                <div className="mt-3 flex items-start gap-3">
                  <Checkbox
                    id={`email-check-${idx}`}
                    checked={isChecked}
                    onCheckedChange={() => toggleSelect(idx)}
                    className="mt-0.5 border-violet-400 data-[state=checked]:bg-violet-600 data-[state=checked]:border-violet-600"
                  />
                  <div className="space-y-1.5 flex-1">
                    <label
                      htmlFor={`email-check-${idx}`}
                      className="cursor-pointer text-xs font-black text-foreground flex items-center gap-1.5"
                    >
                      <span>✉️</span>
                      <span>{item.assunto}</span>
                    </label>

                    {item.preview && (
                      <p className="text-[11px] italic text-muted-foreground leading-relaxed">
                        {item.preview}
                      </p>
                    )}

                    <p className="text-xs text-foreground/80 leading-relaxed whitespace-pre-wrap pt-1 font-normal">
                      {item.corpo}
                    </p>

                    {/* Botão de CTA Roxo das capturas */}
                    {item.cta_text && (
                      <div className="pt-2">
                        <span className="inline-block px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-violet-600 text-white shadow-xs">
                          {item.cta_text.startsWith('CTA:')
                            ? item.cta_text
                            : `CTA: ${item.cta_text}`}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Rodapé fiel à Captura 1: Cancelar e Agendar N e-mails */}
        <div className="mt-4 pt-4 border-t border-gray-100 dark:border-white/5 flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-full px-5 text-xs font-bold border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-900/50 dark:text-violet-300"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleSchedule}
            disabled={isScheduling || selectedIndices.length === 0}
            className="rounded-full px-6 text-xs font-black bg-violet-600 hover:bg-violet-700 text-white shadow-md shadow-violet-500/25 gap-2 transition"
          >
            <Mail className="h-3.5 w-3.5" />
            {isScheduling
              ? 'Agendando...'
              : `✉ Agendar ${selectedIndices.length} e-mail${selectedIndices.length > 1 ? 's' : ''}`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
