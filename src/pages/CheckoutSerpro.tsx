import { useState, useMemo, useRef, FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Clock,
  BookOpen,
  CreditCard,
  QrCode,
  FileText,
  Copy,
  ExternalLink,
  Lock,
  ArrowRight,
  GraduationCap,
  Users,
  Award,
  AlertTriangle,
  RefreshCw,
  PhoneCall,
  Check,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Surface } from '@/components/community/CommunityUI'
import { submitPublicCheckout, recordCheckoutLead } from '@/services/community'
import type { PublicCheckoutResponse } from '@/types/community'
import { cn } from '@/lib/utils'

function maskCpf(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11)
  if (digits.length <= 3) return digits
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`
}

function isValidCpf(raw: string): boolean {
  const cpf = raw.replace(/\D/g, '')
  if (cpf.length !== 11) return false
  if (/^(\d)\1{10}$/.test(cpf)) return false

  let sum = 0
  for (let i = 0; i < 9; i++) {
    sum += parseInt(cpf.charAt(i), 10) * (10 - i)
  }
  let rev = 11 - (sum % 11)
  if (rev === 10 || rev === 11) rev = 0
  if (rev !== parseInt(cpf.charAt(9), 10)) return false

  sum = 0
  for (let i = 0; i < 10; i++) {
    sum += parseInt(cpf.charAt(i), 10) * (11 - i)
  }
  rev = 11 - (sum % 11)
  if (rev === 10 || rev === 11) rev = 0
  return rev === parseInt(cpf.charAt(10), 10)
}

export default function CheckoutSerpro() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [cpf, setCpf] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<PublicCheckoutResponse | null>(null)
  const [copiedPix, setCopiedPix] = useState(false)
  const [copiedBoleto, setCopiedBoleto] = useState(false)
  const [copiedCode, setCopiedCode] = useState(false)

  // Rastreamento automático de abandono de carrinho / checkout lead
  const lastRecordedEmail = useRef<string>('')

  const handleBlurEmail = () => {
    const trimmed = email.trim().toLowerCase()
    if (trimmed && trimmed.includes('@') && trimmed !== lastRecordedEmail.current) {
      lastRecordedEmail.current = trimmed
      recordCheckoutLead({
        email: trimmed,
        name: name.trim() || undefined,
        course_slug: 'serpro-capacitacao',
      }).catch((e) => console.warn('Aviso: falha ao registrar checkout lead:', e))
    }
  }

  const isCpfValid = useMemo(() => {
    if (!cpf) return null
    return isValidCpf(cpf)
  }, [cpf])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    if (!name.trim() || name.trim().length < 3) {
      toast.error('Informe seu nome completo.')
      return
    }

    if (!email.trim() || !email.includes('@')) {
      toast.error('Informe um e-mail válido para receber o acesso.')
      return
    }

    if (!isCpfValid) {
      toast.error('CPF inválido. Por favor, confira os números digitados.')
      return
    }

    setSubmitting(true)
    try {
      // Registrar/atualizar lead com dados completos
      recordCheckoutLead({
        email: email.trim().toLowerCase(),
        name: name.trim(),
        course_slug: 'serpro-capacitacao',
      }).catch(() => {})

      const resp = await submitPublicCheckout({
        name: name.trim(),
        email: email.trim(),
        cpf: cpf.trim(),
        course_slug: 'serpro-capacitacao',
      })
      setResult(resp)
      toast.success('Inscrição registrada com sucesso!')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Não foi possível processar a matrícula no momento.'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const copyToClipboard = (text: string, type: 'pix' | 'boleto' | 'code') => {
    navigator.clipboard.writeText(text)
    if (type === 'pix') {
      setCopiedPix(true)
      setTimeout(() => setCopiedPix(false), 2500)
    } else if (type === 'boleto') {
      setCopiedBoleto(true)
      setTimeout(() => setCopiedBoleto(false), 2500)
    } else {
      setCopiedCode(true)
      setTimeout(() => setCopiedCode(false), 2500)
    }
    toast.success('Copiado para a área de transferência!')
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-violet-50/60 via-background to-background dark:from-violet-950/20 text-foreground transition-colors duration-200">
      {/* Topo com identidade Planner 360 */}
      <header className="border-b bg-card/80 backdrop-blur sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/comunidade" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <span className="text-sm font-black tracking-tight block">Comunidade MudarCurso</span>
              <span className="text-[10px] text-muted-foreground block -mt-1 font-bold">
                Método Planner 360 · Concursos de TI
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3 text-xs">
            <Link
              to="/curso/serpro"
              className="font-bold text-violet-600 dark:text-violet-400 hover:text-pink-600 transition-colors flex items-center gap-1"
            >
              Conheça o curso <ArrowRight className="h-3 w-3" />
            </Link>
            <Badge
              variant="outline"
              className="border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 font-bold hidden md:inline-flex"
            >
              <ShieldCheck className="h-3.5 w-3.5 mr-1 text-emerald-500" /> Ambiente Seguro
            </Badge>
            <Link
              to="/login"
              className="font-bold text-muted-foreground hover:text-foreground transition-colors hidden sm:inline"
            >
              Já é membro? Entrar
            </Link>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-12">
        {/* Caso já tenha finalizado e gerado a resposta */}
        {result ? (
          <div className="max-w-3xl mx-auto space-y-6">
            {/* Banner de Sucesso */}
            <Surface className="p-6 md:p-8 space-y-4 bg-gradient-to-tr from-violet-900 to-indigo-900 text-white rounded-3xl shadow-xl relative overflow-hidden">
              <div className="relative z-10 space-y-3">
                <Badge className="bg-emerald-500 text-white text-xs font-black uppercase tracking-wider px-3 py-1">
                  Matrícula Solicitada com Sucesso
                </Badge>
                <h1 className="text-2xl md:text-3xl font-black text-white">
                  Parabéns, {name.split(' ')[0]}! Sua vaga no SERPRÓ está reservada.
                </h1>
                <p className="text-xs text-violet-200 leading-relaxed max-w-2xl">
                  Seu código de acesso único foi gerado. Assim que o pagamento for confirmado pelo
                  gateway Asaas, suas aulas, cronograma e emissão de certificado serão liberados
                  automaticamente na sua tela pública do aluno.
                </p>

                {/* Código de Acesso com destaque */}
                <div className="bg-white/10 backdrop-blur rounded-2xl p-4 border border-white/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-violet-300 block">
                      Seu Código Único de Acesso:
                    </span>
                    <span className="text-lg md:text-xl font-mono font-black text-pink-300">
                      {result.access_code}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyToClipboard(result.access_code, 'code')}
                      className="rounded-xl text-xs font-bold bg-white/10 border-white/20 text-white hover:bg-white/20"
                    >
                      {copiedCode ? (
                        <Check className="h-3.5 w-3.5 mr-1" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 mr-1" />
                      )}
                      Copiar Código
                    </Button>
                    <Link
                      to={`/aluno/${result.access_code}`}
                      target="_blank"
                      className="gradient-button text-xs font-bold py-2 px-3 rounded-xl flex items-center gap-1 shrink-0"
                    >
                      Ver Minha Tela do Aluno <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </div>
            </Surface>

            {/* Formas de Pagamento Asaas */}
            {result.asaas.is_configured && result.asaas.is_available ? (
              <Surface className="p-6 md:p-8 space-y-6">
                <div>
                  <h2 className="text-lg font-black flex items-center gap-2">
                    <CreditCard className="h-5 w-5 text-emerald-500" />
                    Escolha Como Pagar (R$ {result.amount.toFixed(2)})
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Pagamento 100% processado pelo Asaas com liberação imediata via Pix.
                  </p>
                </div>

                <Tabs defaultValue="pix" className="space-y-4">
                  <TabsList className="grid grid-cols-3 h-auto p-1.5 rounded-2xl bg-violet-100/60 dark:bg-violet-950/40">
                    <TabsTrigger
                      value="pix"
                      className="rounded-xl font-bold text-xs py-2.5 gap-1.5"
                    >
                      <QrCode className="h-4 w-4 text-emerald-500" />
                      Pix (Instantâneo)
                    </TabsTrigger>
                    <TabsTrigger
                      value="boleto"
                      className="rounded-xl font-bold text-xs py-2.5 gap-1.5"
                    >
                      <FileText className="h-4 w-4 text-violet-500" />
                      Boleto Bancário
                    </TabsTrigger>
                    <TabsTrigger
                      value="cartao"
                      className="rounded-xl font-bold text-xs py-2.5 gap-1.5"
                    >
                      <CreditCard className="h-4 w-4 text-pink-500" />
                      Cartão / Fatura
                    </TabsTrigger>
                  </TabsList>

                  {/* Aba Pix */}
                  <TabsContent value="pix" className="space-y-4">
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/40 dark:bg-emerald-950/20 p-5 space-y-4">
                      <div className="flex flex-col sm:flex-row items-center gap-5">
                        {result.asaas.pix_qr_code ? (
                          <div className="bg-white p-3 rounded-2xl shadow-md border shrink-0">
                            <img
                              src={`data:image/png;base64,${result.asaas.pix_qr_code}`}
                              alt="QR Code Pix"
                              className="h-44 w-44 object-contain"
                            />
                          </div>
                        ) : (
                          <div className="flex h-36 w-36 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300 font-bold text-xs p-4 text-center shrink-0">
                            Abra o link da fatura para o QR Code dinâmico
                          </div>
                        )}

                        <div className="space-y-3 flex-1 w-full">
                          <h4 className="font-extrabold text-sm text-emerald-900 dark:text-emerald-200">
                            Pague com Pix e libere suas aulas agora
                          </h4>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            Abra o app do seu banco, escolha a opção{' '}
                            <strong>Pix Copia e Cola</strong> ou leia o QR Code ao lado. A
                            compensação é automática em menos de 1 minuto!
                          </p>

                          {result.asaas.pix_copy_paste ? (
                            <div className="space-y-2">
                              <label className="text-[10px] font-bold uppercase text-muted-foreground block">
                                Código Pix Copia e Cola:
                              </label>
                              <div className="flex items-center gap-2">
                                <Input
                                  readOnly
                                  value={result.asaas.pix_copy_paste}
                                  className="font-mono text-xs rounded-xl bg-background"
                                />
                                <Button
                                  type="button"
                                  onClick={() =>
                                    copyToClipboard(result.asaas.pix_copy_paste || '', 'pix')
                                  }
                                  className="gradient-button shrink-0 text-xs font-bold rounded-xl"
                                >
                                  {copiedPix ? (
                                    <Check className="h-3.5 w-3.5 mr-1" />
                                  ) : (
                                    <Copy className="h-3.5 w-3.5 mr-1" />
                                  )}
                                  {copiedPix ? 'Copiado!' : 'Copiar'}
                                </Button>
                              </div>
                            </div>
                          ) : null}

                          {result.asaas.invoice_url && (
                            <a
                              href={result.asaas.invoice_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 underline pt-1"
                            >
                              Abrir fatura completa no Asaas <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  {/* Aba Boleto */}
                  <TabsContent value="boleto" className="space-y-4">
                    <div className="rounded-2xl border p-5 space-y-4 bg-muted/20">
                      <div className="space-y-1">
                        <h4 className="font-black text-sm">Boleto Bancário Asaas</h4>
                        <p className="text-xs text-muted-foreground">
                          Vencimento em 3 dias. A liberação ocorre em até 1 dia útil após a
                          liquidação bancária.
                        </p>
                      </div>

                      {result.asaas.bank_slip_code && (
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold uppercase text-muted-foreground block">
                            Linha digitável do boleto:
                          </label>
                          <div className="flex items-center gap-2">
                            <Input
                              readOnly
                              value={result.asaas.bank_slip_code}
                              className="font-mono text-xs rounded-xl bg-background"
                            />
                            <Button
                              type="button"
                              onClick={() =>
                                copyToClipboard(result.asaas.bank_slip_code || '', 'boleto')
                              }
                              className="gradient-button shrink-0 text-xs font-bold rounded-xl"
                            >
                              {copiedBoleto ? (
                                <Check className="h-3.5 w-3.5 mr-1" />
                              ) : (
                                <Copy className="h-3.5 w-3.5 mr-1" />
                              )}
                              {copiedBoleto ? 'Copiado!' : 'Copiar'}
                            </Button>
                          </div>
                        </div>
                      )}

                      {result.asaas.invoice_url && (
                        <div className="pt-2">
                          <a
                            href={result.asaas.invoice_url}
                            target="_blank"
                            rel="noreferrer"
                            className="gradient-button inline-flex items-center gap-2 text-xs font-bold py-2.5 px-4 rounded-xl"
                          >
                            <FileText className="h-4 w-4" /> Visualizar & Imprimir Boleto em PDF{' '}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      )}
                    </div>
                  </TabsContent>

                  {/* Aba Cartão */}
                  <TabsContent value="cartao" className="space-y-4">
                    <div className="rounded-2xl border p-5 space-y-4 bg-muted/20">
                      <div className="space-y-1">
                        <h4 className="font-black text-sm">Cartão de Crédito via Asaas</h4>
                        <p className="text-xs text-muted-foreground">
                          Pague em até 12x no cartão com total segurança pelo checkout oficial do
                          Asaas.
                        </p>
                      </div>

                      {result.asaas.invoice_url ? (
                        <div className="pt-2">
                          <a
                            href={result.asaas.invoice_url}
                            target="_blank"
                            rel="noreferrer"
                            className="gradient-button inline-flex items-center gap-2 text-xs font-bold py-3 px-5 rounded-xl shadow-lg"
                          >
                            <CreditCard className="h-4 w-4" /> Pagar com Cartão no Checkout Asaas{' '}
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          Acesse o link da fatura gerado para concluir o pagamento com cartão.
                        </p>
                      )}
                    </div>
                  </TabsContent>
                </Tabs>
              </Surface>
            ) : (
              /* Caso o Asaas não esteja configurado no momento */
              <Surface className="p-6 md:p-8 space-y-4 border-amber-300 dark:border-amber-900 bg-amber-50/40 dark:bg-amber-950/20">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300 shrink-0">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-black text-amber-900 dark:text-amber-200">
                      Cobrança online temporariamente indisponível
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Sua pré-matrícula foi <strong>salva e reservada com sucesso</strong> sob o
                      código{' '}
                      <strong className="font-mono text-foreground">{result.access_code}</strong>. O
                      módulo de cobrança online automatizada está em manutenção ou aguardando
                      ativação da chave de integração da instituição.
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-card border p-4 space-y-2 text-xs">
                  <p className="font-bold">O que fazer agora?</p>
                  <p className="text-muted-foreground leading-relaxed">
                    Você pode guardar seu código de acesso e entrar em contato com nossa equipe
                    pedagógica para receber o link direto de pagamento ou a liberação manual da sua
                    matrícula:
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-2">
                    <a
                      href="mailto:contato@mudarcurso.com.br"
                      className="gradient-button text-xs font-bold py-2 px-3 rounded-xl inline-flex items-center gap-1.5"
                    >
                      <PhoneCall className="h-3.5 w-3.5" /> Falar com o Atendimento
                    </a>
                    <Link
                      to={`/aluno/${result.access_code}`}
                      className="border border-input hover:bg-muted text-xs font-bold py-2 px-3 rounded-xl inline-flex items-center gap-1.5"
                    >
                      Acompanhar Status na Página do Aluno <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </Surface>
            )}

            {/* Próximos Passos */}
            <Surface className="p-6 space-y-3">
              <h3 className="font-black text-sm flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-violet-600" />
                Como funciona a liberação das suas aulas?
              </h3>
              <ol className="text-xs text-muted-foreground space-y-2 list-decimal list-inside leading-relaxed">
                <li>Você realiza o pagamento via Pix, Boleto ou Cartão no Asaas.</li>
                <li>
                  O webhook do Asaas confirma a transação e marca sua matrícula como{' '}
                  <strong>PAGA</strong>.
                </li>
                <li>
                  Você recebe um e-mail de confirmação e todas as 4 aulas da turma ficam liberadas
                  na sua tela pública:{' '}
                  <strong className="font-mono text-foreground">/aluno/{result.access_code}</strong>
                  .
                </li>
              </ol>
            </Surface>
          </div>
        ) : (
          /* Formulário de Matrícula + Apresentação do Curso */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Coluna Esquerda: Detalhes do Curso SERPRÓ Planner 360 */}
            <div className="lg:col-span-7 space-y-6">
              {/* Selo & Título */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="gradient-button text-[11px] font-black uppercase tracking-wider py-1 px-3">
                    Turma 1 · Intensivo Oficial
                  </Badge>
                  <Badge
                    variant="outline"
                    className="text-xs font-bold border-pink-400 text-pink-600"
                  >
                    4 Aulas Ao Vivo + Gravadas
                  </Badge>
                </div>

                <h1 className="text-3xl md:text-4xl font-black tracking-tight text-foreground">
                  SERPRÓ — Tecnologia, Métodos & Carreira Pública
                </h1>

                <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
                  Prepare-se para o concurso do SERPRÓ com o método exclusivo{' '}
                  <strong>Planner 360</strong>. Aulas imersivas, resolução de provas de TI,
                  fundamentos de infraestrutura em nuvem, segurança da informação e mentoria ao vivo
                  com cronômetro.{' '}
                  <Link
                    to="/curso/serpro"
                    className="font-bold text-violet-600 dark:text-violet-400 underline hover:text-pink-600 inline-flex items-center gap-1"
                  >
                    Conheça a página completa do curso <ArrowRight className="h-3 w-3" />
                  </Link>
                </p>
              </div>

              {/* O que está incluído */}
              <Surface className="p-6 space-y-4">
                <h3 className="font-black text-base flex items-center gap-2 border-b pb-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  O Que Está Incluído no Seu Pacote:
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="flex items-start gap-2.5 p-2 rounded-xl bg-muted/30">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-100 dark:bg-violet-900 text-violet-700 dark:text-violet-300 font-bold shrink-0">
                      1
                    </div>
                    <div>
                      <strong className="block text-foreground font-bold">
                        Grade Completa com 4 Aulas
                      </strong>
                      <span className="text-muted-foreground">
                        Nuvem, Segurança, Banco de Dados e Mentoria.
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-2 rounded-xl bg-muted/30">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-pink-100 dark:bg-pink-900 text-pink-700 dark:text-pink-300 font-bold shrink-0">
                      2
                    </div>
                    <div>
                      <strong className="block text-foreground font-bold">
                        Sala de Aula Ao Vivo & Chat
                      </strong>
                      <span className="text-muted-foreground">
                        Interação com o professor e registro de presença.
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-2 rounded-xl bg-muted/30">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300 font-bold shrink-0">
                      3
                    </div>
                    <div>
                      <strong className="block text-foreground font-bold">
                        Área do Aluno Sem Senha
                      </strong>
                      <span className="text-muted-foreground">
                        Acesso fácil e seguro via link e código exclusivo.
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-2 rounded-xl bg-muted/30">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300 font-bold shrink-0">
                      4
                    </div>
                    <div>
                      <strong className="block text-foreground font-bold">
                        Certificado Oficial em PDF
                      </strong>
                      <span className="text-muted-foreground">
                        Com código de validação pública autenticado.
                      </span>
                    </div>
                  </div>
                </div>
              </Surface>

              {/* Informações da Turma */}
              <Surface className="p-6 space-y-4">
                <h3 className="font-black text-base flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-violet-600" />
                  Cronograma & Turma
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-3 rounded-2xl border bg-card">
                    <span className="text-[11px] text-muted-foreground block font-bold">
                      Turma:
                    </span>
                    <strong className="text-sm font-black text-foreground">SERPRÓ — Turma 1</strong>
                  </div>
                  <div className="p-3 rounded-2xl border bg-card">
                    <span className="text-[11px] text-muted-foreground block font-bold">
                      Dias das Aulas:
                    </span>
                    <strong className="text-sm font-black text-foreground">Seg, Qua e Sex</strong>
                  </div>
                  <div className="p-3 rounded-2xl border bg-card">
                    <span className="text-[11px] text-muted-foreground block font-bold">
                      Horário:
                    </span>
                    <strong className="text-sm font-black text-foreground">19:30 às 21:30</strong>
                  </div>
                </div>
              </Surface>
            </div>

            {/* Coluna Direita: Formulário de Inscrição */}
            <div className="lg:col-span-5 space-y-6">
              <Surface className="p-6 md:p-8 space-y-5 border-violet-200 dark:border-violet-800 shadow-xl relative">
                {/* Cabeçalho do Card */}
                <div className="border-b pb-4 space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-pink-600 dark:text-pink-400">
                    INSCRIÇÃO IMEDIATA
                  </span>
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-xl font-black text-foreground">Matrícula no Curso</h3>
                    <div className="text-right">
                      <span className="text-2xl font-black text-violet-600 dark:text-violet-400">
                        R$ 297,00
                      </span>
                      <span className="text-[10px] text-muted-foreground block">
                        Pagamento único
                      </span>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <label className="field-label">
                    <span className="text-xs font-bold text-foreground">Nome Completo:</span>
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex: Carlos Eduardo de Morais"
                      className="rounded-2xl h-11 text-xs"
                      required
                    />
                  </label>

                  <label className="field-label">
                    <span className="text-xs font-bold text-foreground">E-mail para Acesso:</span>
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onBlur={handleBlurEmail}
                      placeholder="seu.email@exemplo.com"
                      className="rounded-2xl h-11 text-xs"
                      required
                    />
                    <small className="text-[11px] text-muted-foreground mt-0.5">
                      Você receberá as confirmações e o link de acesso neste e-mail.
                    </small>
                  </label>

                  <label className="field-label">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-foreground">CPF do Aluno:</span>
                      {isCpfValid !== null && (
                        <span
                          className={cn(
                            'text-[10px] font-bold',
                            isCpfValid ? 'text-emerald-600' : 'text-red-500',
                          )}
                        >
                          {isCpfValid ? 'CPF válido ✓' : 'CPF inválido'}
                        </span>
                      )}
                    </div>
                    <Input
                      value={cpf}
                      onChange={(e) => setCpf(maskCpf(e.target.value))}
                      placeholder="000.000.000-00"
                      className={cn(
                        'rounded-2xl h-11 text-xs font-mono',
                        isCpfValid === false && 'border-red-500 focus-visible:ring-red-400',
                      )}
                      maxLength={14}
                      required
                    />
                    <small className="text-[11px] text-muted-foreground mt-0.5">
                      Exigido pela legislação fiscal e para emissão da cobrança no Asaas.
                    </small>
                  </label>

                  <div className="pt-2">
                    <Button
                      type="submit"
                      disabled={submitting}
                      className="gradient-button w-full h-12 rounded-2xl text-sm font-black shadow-lg"
                    >
                      {submitting ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Processando Matrícula...
                        </>
                      ) : (
                        <>
                          Gerar Matrícula & Pagamento Asaas
                          <ArrowRight className="h-4 w-4 ml-2" />
                        </>
                      )}
                    </Button>
                  </div>

                  <div className="rounded-xl bg-violet-50/50 dark:bg-violet-950/20 p-3 text-center text-[11px] text-muted-foreground space-y-1">
                    <p className="flex items-center justify-center gap-1 font-bold text-foreground">
                      <Lock className="h-3.5 w-3.5 text-emerald-500" /> Pagamento Seguro via Asaas
                    </p>
                    <p>Suporte a Pix, Boleto e Cartão de Crédito.</p>
                  </div>
                </form>
              </Surface>

              {/* Depoimento / Garantia */}
              <div className="rounded-2xl border border-dashed p-4 text-center space-y-1 text-xs text-muted-foreground">
                <span className="font-bold text-foreground">Garantia Incondicional de 7 Dias</span>
                <p>
                  Assista à primeira aula e se não gostar do método, devolvemos 100% do seu
                  investimento.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
