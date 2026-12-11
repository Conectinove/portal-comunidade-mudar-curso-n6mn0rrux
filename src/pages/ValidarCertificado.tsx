import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Award, Loader2, ShieldCheck, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { verifyCertificateByCode } from '@/services/courseCertificatesService'
import type { CertificateVerificationResult } from '@/services/courseCertificatesService'

/**
 * Página pública de validação de certificado (/validar e /verificar-certificado).
 * Aceita :codigo na URL (?code= ou /:codigo — link vindo do certificado) ou digitação manual.
 * Consulta a rota PÚBLICA /backend/v1/certificates/verify — nunca dados sensíveis.
 */
export default function ValidarCertificadoPage() {
  const [code, setCode] = useState('')
  const [checking, setChecking] = useState(false)
  const [result, setResult] = useState<CertificateVerificationResult | 'invalid' | null>(null)
  const [searchParams] = useSearchParams()
  const params = useParams<{ codigo?: string }>()

  useEffect(() => {
    document.title = 'Validar Certificado · Comunidade Mudar Curso'
  }, [])

  // Preenche e valida automaticamente o código vindo da URL (?code= ou /:codigo)
  useEffect(() => {
    const initial = searchParams.get('code') || params.codigo || ''
    if (initial) {
      setCode(initial.toUpperCase())
      void check(initial)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, params.codigo])

  const check = async (raw?: string) => {
    const target = (raw ?? code).trim()
    if (!target) return
    setChecking(true)
    setResult(null)
    try {
      const verification = await verifyCertificateByCode(target)
      setResult(verification && verification.found ? verification : 'invalid')
    } catch {
      setResult('invalid')
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-emerald-600" aria-hidden="true" />
        <h1 className="mt-3 text-2xl font-black tracking-tight">Validar certificado</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Digite o código impresso no certificado (ex.: MUDAR-A1B2-C3D4) para confirmar sua
          autenticidade.
        </p>
      </div>

      <form
        className="mt-8 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          void check()
        }}
      >
        <Input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Código do certificado"
          aria-label="Código do certificado"
          className="font-mono uppercase"
        />
        <Button type="submit" disabled={checking || !code.trim()}>
          {checking ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : 'Validar'}
        </Button>
      </form>

      {result === 'invalid' ? (
        <div className="mt-8 rounded-lg border border-red-200 bg-red-50 p-6 text-center dark:border-red-900 dark:bg-red-950/30">
          <XCircle className="mx-auto h-10 w-10 text-red-600" aria-hidden="true" />
          <p className="mt-3 font-black text-red-700 dark:text-red-300">
            Certificado não encontrado
          </p>
          <p className="mt-1 text-sm text-red-600/80 dark:text-red-300/70">
            Confira o código digitado. Certificados válidos seguem o formato PREFIXO-XXXX-XXXX.
          </p>
        </div>
      ) : result ? (
        <div className="mt-8 rounded-lg border border-emerald-200 bg-emerald-50 p-6 dark:border-emerald-900 dark:bg-emerald-950/30">
          <Award className="mx-auto h-10 w-10 text-emerald-600" aria-hidden="true" />
          <p className="mt-3 text-center font-black text-emerald-700 dark:text-emerald-300">
            Certificado autêntico ✓
          </p>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="font-semibold text-muted-foreground">Aluno</dt>
              <dd className="font-bold">{result.student_name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-semibold text-muted-foreground">Curso</dt>
              <dd className="text-right font-bold">{result.course_title}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-semibold text-muted-foreground">Emitido em</dt>
              <dd className="font-bold">
                {new Date(result.issued_at).toLocaleDateString('pt-BR')}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-semibold text-muted-foreground">Tipo</dt>
              <dd>
                <Badge variant="secondary">
                  {result.instructor_name ? 'Com instrutor' : 'Curso'}
                </Badge>
              </dd>
            </div>
          </dl>
        </div>
      ) : null}
    </div>
  )
}
