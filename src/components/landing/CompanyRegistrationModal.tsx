import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { Building2, Briefcase, Award, GraduationCap, Loader2, CheckCircle2 } from 'lucide-react'
import {
  submitCompanyRegistration,
  type CreateCompanyRegistrationInput,
} from '@/services/creativeLeadsService'

export type ModalType = 'empresa' | 'oportunidade' | 'embaixador' | 'parceria_institucional' | null

interface CompanyRegistrationModalProps {
  type: ModalType
  open: boolean
  onOpenChange: (open: boolean) => void
}

const MODAL_CONFIG: Record<
  NonNullable<ModalType>,
  {
    title: string
    description: string
    icon: React.ComponentType<{ className?: string }>
    orgLabel: string
    orgPlaceholder: string
    detailsPlaceholder: string
    successMessage: string
  }
> = {
  empresa: {
    title: 'Cadastrar Minha Empresa',
    description:
      'Participe do Mês MudarCurso de Carreiras Criativas. Conecte sua organização a novos talentos preparados para o mercado.',
    icon: Building2,
    orgLabel: 'Nome da Empresa / Organização',
    orgPlaceholder: 'Ex.: Estúdio Criativo, Agência ou Empresa Tech',
    detailsPlaceholder:
      'Conte brevemente sobre as áreas de interesse da sua empresa (Design, Tech, Vídeo, Marketing...)',
    successMessage: 'Cadastro de empresa enviado com sucesso! Nossa equipe entrará em contato.',
  },
  oportunidade: {
    title: 'Cadastrar Oportunidades para Jovens 16+',
    description:
      'Divulgue estágios, bootcamps, hackathons e vagas de nível inicial para profissionais criativos em início de jornada.',
    icon: Briefcase,
    orgLabel: 'Empresa / Projeto Responsável',
    orgPlaceholder: 'Ex.: Nome da sua empresa ou startup',
    detailsPlaceholder:
      'Descreva a vaga ou oportunidade (estágio, bootcamp, modelo presencial/remoto, requisitos básicos)',
    successMessage:
      'Oportunidade submetida com sucesso! Em breve estará visível aos nossos alunos.',
  },
  embaixador: {
    title: 'Programa de Embaixadores(as) Criativos',
    description:
      'Seja a voz da criatividade na sua região, escola ou universidade. Ajude a inspirar novas trajetórias profissionais.',
    icon: Award,
    orgLabel: 'Instituição de Origem ou Cidade',
    orgPlaceholder: 'Ex.: Faculdade, Escola, Coletivo ou Cidade',
    detailsPlaceholder:
      'Conte sobre sua motivação para ser embaixador(a) e como deseja mobilizar talentos na sua comunidade.',
    successMessage: 'Candidatura a embaixador(a) enviada com sucesso! Vamos avaliar e chamar você.',
  },
  parceria_institucional: {
    title: 'Solicitar Parceria Institucional',
    description:
      'Leve o Programa de Carreiras Criativas para sua escola pública ou privada, EJA, projeto social, instituto federal ou faculdade.',
    icon: GraduationCap,
    orgLabel: 'Nome da Instituição de Ensino / Projeto Social',
    orgPlaceholder: 'Ex.: Escola Estadual, Instituto Federal, EJA ou ONG',
    detailsPlaceholder:
      'Quantos alunos planeja impactar e quais recursos mais interessam (Planos de Aula, Vídeos, Eventos, E-learning)?',
    successMessage:
      'Solicitação de parceria institucional recebida! Nossa coordenação pedagógica entrará em contato.',
  },
}

export function CompanyRegistrationModal({
  type,
  open,
  onOpenChange,
}: CompanyRegistrationModalProps) {
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [telefone, setTelefone] = useState('')
  const [organizacao, setOrganizacao] = useState('')
  const [cargo, setCargo] = useState('')
  const [cidadeUf, setCidadeUf] = useState('')
  const [detalhes, setDetalhes] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  if (!type) return null
  const config = MODAL_CONFIG[type]
  const Icon = config.icon

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nome.trim() || !email.trim() || !telefone.trim()) {
      toast.error('Preencha seu nome, e-mail e telefone/WhatsApp.')
      return
    }

    setLoading(true)
    try {
      const payload: CreateCompanyRegistrationInput = {
        tipo: type,
        nome_contato: nome.trim(),
        email: email.trim(),
        telefone: telefone.trim(),
        empresa_ou_instituicao: organizacao.trim() || undefined,
        cargo: cargo.trim() || undefined,
        cidade_uf: cidadeUf.trim() || undefined,
        detalhes: detalhes.trim() || undefined,
      }
      await submitCompanyRegistration(payload)
      setSuccess(true)
      // Disparar conversão Google Ads (Cadastro Empresa / B2B)
      import('@/services/googleAdsService')
        .then((m) => m.googleAdsService.trackCompanyRegistrationConversion())
        .catch(() => {})

      // Disparar conversão Facebook Ads (Lead / Cadastro Empresa)
      import('@/services/facebookAdsService')
        .then((m) =>
          m.facebookAdsService.trackCompanyRegistration({
            companyName: organizacao.trim() || undefined,
            email: email.trim().toLowerCase(),
            phone: telefone.trim(),
          }),
        )
        .catch(() => {})

      toast.success(config.successMessage)
    } catch {
      toast.error('Erro ao enviar solicitação. Verifique sua conexão e tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    onOpenChange(false)
    setTimeout(() => {
      setSuccess(false)
      setNome('')
      setEmail('')
      setTelefone('')
      setOrganizacao('')
      setCargo('')
      setCidadeUf('')
      setDetalhes('')
    }, 200)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg rounded-3xl p-6 sm:p-8 bg-white border border-violet-100 shadow-2xl">
        <DialogHeader className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-black text-violet-950 font-display">
                {config.title}
              </DialogTitle>
              <span className="text-[11px] font-bold text-violet-600 uppercase tracking-wide">
                MudarCurso · Indústrias Criativas
              </span>
            </div>
          </div>
          <DialogDescription className="text-xs text-slate-600 leading-relaxed pt-1">
            {config.description}
          </DialogDescription>
        </DialogHeader>

        {success ? (
          <div className="py-8 text-center space-y-4">
            <div className="h-16 w-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h4 className="text-lg font-black text-slate-900">Solicitação Recebida!</h4>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
              Obrigado pelo seu interesse. Nossa equipe de parcerias e talentos da MudarCurso
              retornará o contato em até 1 dia útil via WhatsApp ou e-mail.
            </p>
            <Button
              onClick={handleClose}
              className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs"
            >
              Concluir
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Seu Nome *</label>
                <Input
                  required
                  placeholder="Nome completo"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="rounded-xl border-slate-200 text-xs h-10"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">
                  WhatsApp / Telefone *
                </label>
                <Input
                  required
                  placeholder="(00) 00000-0000"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  className="rounded-xl border-slate-200 text-xs h-10"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">
                  E-mail Profissional *
                </label>
                <Input
                  required
                  type="email"
                  placeholder="seu@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="rounded-xl border-slate-200 text-xs h-10"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">{config.orgLabel}</label>
                <Input
                  placeholder={config.orgPlaceholder}
                  value={organizacao}
                  onChange={(e) => setOrganizacao(e.target.value)}
                  className="rounded-xl border-slate-200 text-xs h-10"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Cargo / Função</label>
                <Input
                  placeholder="Ex.: Coordenador(a), RH, Diretor(a)"
                  value={cargo}
                  onChange={(e) => setCargo(e.target.value)}
                  className="rounded-xl border-slate-200 text-xs h-10"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Cidade / UF</label>
                <Input
                  placeholder="Ex.: Ji-Paraná / RO, São Paulo / SP"
                  value={cidadeUf}
                  onChange={(e) => setCidadeUf(e.target.value)}
                  className="rounded-xl border-slate-200 text-xs h-10"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700">Detalhes / Mensagem</label>
              <Textarea
                rows={3}
                placeholder={config.detailsPlaceholder}
                value={detalhes}
                onChange={(e) => setDetalhes(e.target.value)}
                className="rounded-xl border-slate-200 text-xs resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={handleClose}
                className="rounded-xl text-xs font-bold text-slate-600"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs gap-2 min-w-[120px]"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Enviando...
                  </>
                ) : (
                  'Enviar Cadastro'
                )}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
