import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  CheckCircle2,
  AlertTriangle,
  FileText,
  ShieldCheck,
  User,
  GraduationCap,
  Calendar,
  CreditCard,
  ArrowLeft,
  Lock,
  ExternalLink,
  Printer,
  Sparkles,
} from 'lucide-react'
import { Surface } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { getContractBySignToken, signContractElectronically } from '@/services/community'
import { maskCpf } from '@/lib/masks'
import { cn } from '@/lib/utils'
import { BrandLogo, BRAND_INFO } from '@/components/common/BrandLogo'

export function AssinarContratoPublico() {
  const { token } = useParams<{ token: string }>()
  const [loading, setLoading] = useState(true)
  const [signing, setSigning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [contractData, setContractData] = useState<any | null>(null)

  // Campos de confirmação do signatário
  const [signerName, setSignerName] = useState('')
  const [signerCpf, setSignerCpf] = useState('')
  const [agreedTerms, setAgreedTerms] = useState(false)
  const [signedSuccess, setSignedSuccess] = useState<any | null>(null)

  useEffect(() => {
    if (!token) {
      setError('Token de assinatura não informado.')
      setLoading(false)
      return
    }

    const loadContract = async () => {
      try {
        setLoading(true)
        setError(null)
        const res = await getContractBySignToken(token)
        setContractData(res)
        if (res.student_name && !signerName) {
          setSignerName(res.student_name)
        }
        if (res.status === 'assinado' && res.signed_at) {
          setSignedSuccess({
            contract_number: res.contract_number,
            signature_code: res.signature_code,
            signed_at: res.signed_at,
            signer_name: res.signed_signer_name || res.student_name,
            content_hash: res.signed_content_hash,
          })
        }
      } catch (err: any) {
        console.error(err)
        setError(
          err.message ||
            'Não foi possível carregar o contrato. O link pode ser inválido ou ter expirado.',
        )
      } finally {
        setLoading(false)
      }
    }

    loadContract()
  }, [token])

  const handleSign = async () => {
    if (!token) return
    if (!agreedTerms) {
      toast.error('Você precisa marcar a opção aceitando os termos do contrato.')
      return
    }
    if (!signerName.trim() || signerName.trim().length < 3) {
      toast.error('Por favor, informe seu nome completo para assinar.')
      return
    }

    try {
      setSigning(true)
      const res = await signContractElectronically(token, {
        signer_name: signerName.trim(),
        signer_cpf: signerCpf ? signerCpf.replace(/\D/g, '') : undefined,
        agreed_terms: true,
      })

      setSignedSuccess(res)
      toast.success('Contrato assinado eletronicamente com sucesso!')
    } catch (err: any) {
      console.error(err)
      toast.error(err.message || 'Erro ao processar assinatura eletrônica.')
    } finally {
      setSigning(false)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50/70 via-background to-pink-50/30 flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-3xl space-y-6 my-8">
        {/* Cabeçalho do Portal */}
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <BrandLogo variant="horizontal" size="md" href="/" className="h-10" />
          </div>
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            Portal Oficial de Assinatura Eletrônica Segura de Contratos
          </p>
        </div>

        {/* Card Principal */}
        <Surface className="p-6 sm:p-8 rounded-[32px] border-violet-100 shadow-xl dark:border-violet-900/60 space-y-6">
          {loading ? (
            <div className="py-16 text-center space-y-3">
              <div className="h-10 w-10 border-3 border-violet-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm font-extrabold text-muted-foreground">
                Carregando documento seguro para assinatura...
              </p>
            </div>
          ) : error || !contractData ? (
            <div className="text-center space-y-4 py-8">
              <div className="h-16 w-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto dark:bg-rose-950/60 dark:text-rose-400">
                <AlertTriangle className="h-8 w-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-black text-foreground">
                  Link Indisponível ou Expirado
                </h3>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  {error ||
                    'Este link de assinatura não é mais válido. Entre em contato com a instituição para receber um novo link.'}
                </p>
              </div>
              <div className="pt-2">
                <Link to="/">
                  <Button variant="outline" className="rounded-2xl text-xs font-bold gap-1.5">
                    <ArrowLeft className="h-4 w-4" />
                    Ir para o Início
                  </Button>
                </Link>
              </div>
            </div>
          ) : signedSuccess ? (
            /* Tela de Confirmação de Assinatura Concluída */
            <div className="space-y-6 py-4">
              <div className="flex flex-col items-center text-center space-y-3 p-6 rounded-3xl bg-emerald-50 border border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/50">
                <div className="h-14 w-14 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-md">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-emerald-900 dark:text-emerald-200">
                    Contrato Assinado Eletronicamente!
                  </h3>
                  <p className="text-xs text-emerald-700 dark:text-emerald-300 font-medium mt-1">
                    Sua assinatura eletrônica foi validada e registrada juridicamente com carimbo do
                    tempo.
                  </p>
                </div>
                <Badge className="bg-emerald-600 text-white font-mono text-xs px-3 py-1 uppercase">
                  Válido & Autenticado
                </Badge>
              </div>

              {/* Detalhes do Registro de Assinatura */}
              <div className="space-y-3 text-xs border rounded-2xl p-5 bg-background/50">
                <div className="flex justify-between items-center py-2 border-b">
                  <span className="text-muted-foreground font-semibold">Número do Contrato</span>
                  <strong className="font-mono text-sm text-violet-700 dark:text-violet-300">
                    {signedSuccess.contract_number}
                  </strong>
                </div>

                <div className="flex justify-between items-center py-2 border-b">
                  <span className="text-muted-foreground font-semibold">Código Validador</span>
                  <strong className="font-mono text-foreground">
                    {signedSuccess.signature_code}
                  </strong>
                </div>

                <div className="flex justify-between items-center py-2 border-b">
                  <span className="text-muted-foreground font-semibold">Signatário</span>
                  <strong className="text-foreground">{signedSuccess.signer_name}</strong>
                </div>

                <div className="flex justify-between items-center py-2 border-b">
                  <span className="text-muted-foreground font-semibold">
                    Data e Hora do Registro
                  </span>
                  <span className="font-mono text-foreground font-semibold">
                    {new Date(signedSuccess.signed_at).toLocaleString('pt-BR')}
                  </span>
                </div>

                {signedSuccess.content_hash && (
                  <div className="py-2 space-y-1">
                    <span className="text-muted-foreground font-semibold block">
                      Hash Criptográfico de Integridade (SHA-256):
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground break-all select-all block bg-muted/40 p-2 rounded-xl border">
                      {signedSuccess.content_hash}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Link to={`/contrato/validar/${signedSuccess.contract_number}`}>
                  <Button variant="outline" className="rounded-2xl text-xs font-bold gap-1.5">
                    <ExternalLink className="h-4 w-4" />
                    Consultar Validação Pública
                  </Button>
                </Link>

                <Button
                  onClick={handlePrint}
                  className="gradient-button rounded-2xl text-xs font-black gap-1.5"
                >
                  <Printer className="h-4 w-4" />
                  Imprimir Comprovante
                </Button>
              </div>
            </div>
          ) : (
            /* Fluxo de Assinatura */
            <div className="space-y-6">
              {/* Alerta de Contrato a Assinar */}
              <div className="p-4 rounded-2xl bg-violet-50/80 border border-violet-200/80 dark:bg-violet-950/30 dark:border-violet-900/50 flex items-start gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white shrink-0 shadow-xs">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div className="space-y-0.5">
                  <h3 className="text-sm font-black text-violet-900 dark:text-violet-200">
                    Assinatura Eletrônica de Matrícula
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Leia o resumo e as cláusulas abaixo. Para assinar, preencha seus dados de
                    confirmação no final desta página e clique em{' '}
                    <strong>"Assinar Contrato"</strong>.
                  </p>
                </div>
              </div>

              {/* Resumo do Contrato */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl border bg-background/50 space-y-1">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                    <User className="h-3 w-3 text-violet-600" /> Aluno(a)
                  </span>
                  <strong className="text-foreground block text-sm">
                    {contractData.student_name}
                  </strong>
                  <span className="text-muted-foreground font-mono text-[11px]">
                    CPF: {contractData.student_cpf_masked}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl border bg-background/50 space-y-1">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                    <GraduationCap className="h-3 w-3 text-violet-600" /> Curso / Turma
                  </span>
                  <strong className="text-foreground block text-sm leading-tight">
                    {contractData.course_title}
                  </strong>
                  <span className="text-muted-foreground text-[11px]">
                    {contractData.class_name || 'Turma Presencial'}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl border bg-background/50 space-y-1">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                    <CreditCard className="h-3 w-3 text-violet-600" /> Condições Comerciais
                  </span>
                  <strong className="text-foreground block text-sm">
                    R$ {(contractData.total_amount || 0).toFixed(2).replace('.', ',')}
                  </strong>
                  <span className="text-muted-foreground text-[11px]">
                    {contractData.payment_method || 'Parcelado'}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl border bg-background/50 space-y-1">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-violet-600" /> Identificação
                  </span>
                  <strong className="text-violet-700 dark:text-violet-300 font-mono block text-sm">
                    {contractData.contract_number}
                  </strong>
                  <span className="text-muted-foreground text-[11px]">
                    Emitido em {contractData.issued_at?.slice(0, 10)}
                  </span>
                </div>
              </div>

              {/* Termo Completo do Contrato */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase text-muted-foreground flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-violet-600" /> Termos Integrais do
                    Contrato
                  </span>
                  <span className="text-[11px] text-muted-foreground font-semibold">
                    Role para ler todo o documento
                  </span>
                </div>

                <div className="border border-violet-100 rounded-2xl p-5 max-h-80 overflow-y-auto bg-violet-50/20 dark:bg-violet-950/10 dark:border-violet-900/40 text-xs leading-relaxed space-y-3 font-sans">
                  {contractData.contract_html ? (
                    <div
                      dangerouslySetInnerHTML={{ __html: contractData.contract_html }}
                      className="prose prose-sm dark:prose-invert max-w-none text-foreground"
                    />
                  ) : (
                    <div className="whitespace-pre-wrap font-mono text-xs text-foreground">
                      Contrato nº {contractData.contract_number} referente ao curso{' '}
                      {contractData.course_title}.
                    </div>
                  )}
                </div>
              </div>

              {/* Formulário de Assinatura */}
              <div className="p-5 sm:p-6 rounded-3xl border border-violet-200 bg-violet-50/60 dark:bg-violet-950/30 dark:border-violet-900/60 space-y-4">
                <div className="flex items-center gap-2 text-violet-800 dark:text-violet-300">
                  <Lock className="h-4 w-4" />
                  <h4 className="text-sm font-black uppercase tracking-wider">
                    Confirmação do Signatário
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-black text-foreground block">
                      Nome Completo do Signatário <span className="text-rose-500">*</span>
                    </label>
                    <Input
                      value={signerName}
                      onChange={(e) => setSignerName(e.target.value)}
                      placeholder="Digite seu nome completo igual ao documento"
                      className="rounded-2xl h-11 text-xs bg-white dark:bg-card"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-black text-foreground block">
                      Confirme seu CPF (opcional, para validação cruzada)
                    </label>
                    <Input
                      value={signerCpf}
                      onChange={(e) => setSignerCpf(maskCpf(e.target.value))}
                      placeholder="000.000.000-00"
                      className="rounded-2xl h-11 text-xs font-mono bg-white dark:bg-card"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <label className="flex items-start gap-2.5 cursor-pointer text-xs font-semibold text-foreground">
                    <input
                      type="checkbox"
                      checked={agreedTerms}
                      onChange={(e) => setAgreedTerms(e.target.checked)}
                      className="mt-0.5 rounded border-input text-violet-600 focus:ring-violet-500 h-4 w-4"
                    />
                    <span>
                      Declaro que li e concordo integralmente com todas as cláusulas e condições
                      deste Contrato de Prestação de Serviços Educacionais, autorizando a emissão
                      deste aceite eletrônico com rastro digital (IP, data/hora e hash de
                      integridade).
                    </span>
                  </label>
                </div>

                <div className="pt-3 border-t border-violet-200/60 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <span className="text-[11px] text-muted-foreground font-medium">
                    Assinatura eletrônica respaldada pelo Art. 10 da MP 2.200-2/2001 e Lei
                    14.063/2020.
                  </span>

                  <Button
                    onClick={handleSign}
                    disabled={signing || !agreedTerms || !signerName.trim()}
                    className="w-full sm:w-auto gradient-button rounded-2xl text-xs font-black px-6 h-11 gap-2 shadow-md"
                  >
                    {signing ? (
                      'Gravando Assinatura...'
                    ) : (
                      <>
                        <ShieldCheck className="h-4 w-4" />
                        Assinar Contrato Agora
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Surface>

        {/* Rodapé Oficial */}
        <div className="text-center text-xs text-muted-foreground space-y-1">
          <p className="font-semibold">{BRAND_INFO.legalEntity}</p>
          <p className="text-[11px]">
            Dúvidas ou suporte sobre contratos:{' '}
            <a
              href={`mailto:${BRAND_INFO.contactEmail}`}
              className="font-bold text-violet-600 dark:text-violet-400 hover:underline"
            >
              {BRAND_INFO.contactEmail}
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}
