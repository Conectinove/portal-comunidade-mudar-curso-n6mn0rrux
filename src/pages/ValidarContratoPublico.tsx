import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  CheckCircle2,
  AlertTriangle,
  FileText,
  ShieldCheck,
  Building2,
  Calendar,
  User,
  GraduationCap,
  ArrowLeft,
  ExternalLink,
} from 'lucide-react'
import { Surface } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { validatePublicContract } from '@/services/community'
import { BrandLogo, BRAND_INFO } from '@/components/common/BrandLogo'

export function ValidarContratoPublico() {
  const { codigo } = useParams<{ codigo: string }>()
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<{
    valid: boolean
    contract_number: string
    signature_code: string
    student_name: string
    student_cpf_masked: string
    course_title: string
    class_name: string
    issued_at: string
    status: string
    signed_at?: string
    signer_name?: string
    content_hash?: string
    is_electronically_signed?: boolean
    institution: string
    director_role: string
  } | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!codigo) {
      setError('Código do contrato não informado.')
      setLoading(false)
      return
    }

    const checkContract = async () => {
      try {
        setLoading(true)
        setError(null)
        const res = await validatePublicContract(codigo)
        setData(res)
      } catch (err: any) {
        console.error(err)
        setError(
          err.message ||
            'Não foi possível autenticar o contrato. Verifique o código e tente novamente.',
        )
      } finally {
        setLoading(false)
      }
    }

    checkContract()
  }, [codigo])

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50/70 via-background to-pink-50/30 flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-xl space-y-6">
        {/* Cabeçalho do Portal */}
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <BrandLogo variant="horizontal" size="md" href="/" className="h-10" />
          </div>
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            Portal Oficial de Autenticidade e Validação de Documentos
          </p>
        </div>

        {/* Card Principal */}
        <Surface className="p-6 sm:p-8 rounded-[32px] border-violet-100 shadow-xl dark:border-violet-900/60 space-y-6">
          {loading ? (
            <div className="py-12 text-center space-y-3">
              <div className="h-10 w-10 border-3 border-violet-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm font-extrabold text-muted-foreground">
                Consultando autenticidade do documento...
              </p>
            </div>
          ) : error || !data ? (
            <div className="text-center space-y-4 py-6">
              <div className="h-16 w-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto dark:bg-rose-950/60 dark:text-rose-400">
                <AlertTriangle className="h-8 w-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-black text-foreground">Contrato Não Localizado</h3>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  {error ||
                    'O código informado não corresponde a nenhum contrato ativo ou emitido.'}
                </p>
              </div>
              <div className="pt-2">
                <Link to="/">
                  <Button variant="outline" className="rounded-2xl text-xs font-bold gap-1.5">
                    <ArrowLeft className="h-4 w-4" />
                    Voltar ao Início
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Badge de Validação com Sucesso */}
              <div className="flex items-center justify-between p-4 rounded-2xl bg-emerald-50 border border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/50">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-white shrink-0">
                    <CheckCircle2 className="h-6 w-6" />
                  </span>
                  <div>
                    <h3 className="text-sm font-black text-emerald-900 dark:text-emerald-200">
                      Documento Autêntico e Válido
                    </h3>
                    <p className="text-[11px] text-emerald-700 font-medium dark:text-emerald-300">
                      Emitido oficialmente pela instituição de ensino
                    </p>
                  </div>
                </div>
                <Badge className="bg-emerald-600 text-white font-mono text-xs uppercase px-2.5 py-0.5">
                  Autenticado
                </Badge>
              </div>

              {/* Selo de Assinatura Eletrônica quando assinado */}
              {data.status === 'assinado' && (
                <div className="p-4 rounded-2xl bg-violet-50/80 border border-violet-200 dark:bg-violet-950/30 dark:border-violet-900/50 space-y-2">
                  <div className="flex items-center gap-2 text-violet-800 dark:text-violet-300 font-black text-xs uppercase tracking-wider">
                    <ShieldCheck className="h-4 w-4" />
                    Selo de Assinatura Eletrônica Válida
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                    <div>
                      <span className="text-muted-foreground block text-[10px] font-bold uppercase">
                        Signatário
                      </span>
                      <strong className="text-foreground">
                        {data.signer_name || data.student_name}
                      </strong>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-[10px] font-bold uppercase">
                        Data/Hora da Assinatura
                      </span>
                      <span className="font-mono text-foreground font-semibold">
                        {data.signed_at
                          ? new Date(data.signed_at).toLocaleString('pt-BR')
                          : data.issued_at?.slice(0, 10)}
                      </span>
                    </div>
                  </div>
                  {data.content_hash && (
                    <div className="pt-1.5 border-t border-violet-200/60 dark:border-violet-900/40">
                      <span className="text-muted-foreground block text-[10px] font-bold uppercase">
                        Hash de Integridade (SHA-256)
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground break-all select-all block bg-white/70 dark:bg-background/70 p-1.5 rounded-lg border">
                        {data.content_hash}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Detalhes do Contrato */}
              <div className="space-y-3.5 text-xs">
                <div className="flex justify-between items-center py-2 border-b border-border/60">
                  <span className="text-muted-foreground font-semibold flex items-center gap-1.5">
                    <FileText className="h-4 w-4 text-violet-600" />
                    Número do Contrato
                  </span>
                  <strong className="font-mono text-sm text-violet-700 dark:text-violet-300">
                    {data.contract_number}
                  </strong>
                </div>

                <div className="flex justify-between items-center py-2 border-b border-border/60">
                  <span className="text-muted-foreground font-semibold flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-violet-600" />
                    Código de Assinatura
                  </span>
                  <span className="font-mono font-bold text-foreground">
                    {data.signature_code || data.contract_number}
                  </span>
                </div>

                <div className="flex justify-between items-center py-2 border-b border-border/60">
                  <span className="text-muted-foreground font-semibold flex items-center gap-1.5">
                    <User className="h-4 w-4 text-violet-600" />
                    Aluno(a)
                  </span>
                  <div className="text-right">
                    <strong className="text-foreground block">{data.student_name}</strong>
                    <span className="text-[11px] text-muted-foreground font-mono">
                      CPF: {data.student_cpf_masked}
                    </span>
                  </div>
                </div>

                <div className="flex justify-between items-center py-2 border-b border-border/60">
                  <span className="text-muted-foreground font-semibold flex items-center gap-1.5">
                    <GraduationCap className="h-4 w-4 text-violet-600" />
                    Curso / Formação
                  </span>
                  <strong className="text-foreground text-right max-w-[260px]">
                    {data.course_title}
                  </strong>
                </div>

                <div className="flex justify-between items-center py-2 border-b border-border/60">
                  <span className="text-muted-foreground font-semibold flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-violet-600" />
                    Data de Emissão
                  </span>
                  <span className="font-mono font-semibold text-foreground">
                    {data.issued_at?.slice(0, 10) || '14/08/2026'}
                  </span>
                </div>

                <div className="flex justify-between items-center py-2">
                  <span className="text-muted-foreground font-semibold flex items-center gap-1.5">
                    <Building2 className="h-4 w-4 text-violet-600" />
                    Instituição Emissora
                  </span>
                  <div className="text-right">
                    <strong className="text-foreground block">{data.institution}</strong>
                    <span className="text-[11px] text-muted-foreground">{data.director_role}</span>
                  </div>
                </div>
              </div>

              {/* Rodapé Seguro */}
              <div className="pt-2 text-center text-[11px] text-muted-foreground font-medium">
                Esta página é uma certidão eletrônica de autenticidade protegida por assinatura
                digital.
              </div>
            </div>
          )}
        </Surface>

        {/* Rodapé Oficial */}
        <div className="text-center text-xs text-muted-foreground space-y-1">
          <p className="font-semibold">{BRAND_INFO.legalEntity}</p>
          <p className="text-[11px]">
            Contato para verificação acadêmica:{' '}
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
