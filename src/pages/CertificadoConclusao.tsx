import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Award, Calendar, Loader2, ShieldCheck } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  issueCourseCertificate,
  getStudentCourseCertificate,
} from '@/services/courseCertificatesService'
import { getStudentCourseProgress, type CourseProgressItem } from '@/services/courseProgressService'
import { CertificateShareButtons } from '@/components/common/CertificateShareButtons'
import { CertificateShareActions } from '@/components/common/CertificateShareActions'
import {
  normalizeCertLayout,
  type CertificateCustomLayout,
} from '@/components/classroom/CourseCertificateLayoutEditorModal'

function formatDateBr(iso?: string): string {
  if (!iso) return new Date().toLocaleDateString('pt-BR')
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return new Date().toLocaleDateString('pt-BR')
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
}

/**
 * Página do certificado de conclusão (/certificado/:courseId).
 * Emite (idempotente) o certificado do aluno no curso, valida 100% de progresso
 * e renderiza o documento com botão de impressão/PDF e validação de autenticidade.
 */
export default function CertificadoConclusao() {
  const { courseId } = useParams<{ courseId: string }>()
  const [state, setState] = useState<'loading' | 'sem-acesso' | 'incompleto' | 'pronto'>('loading')
  const [progress, setProgress] = useState<CourseProgressItem | null>(null)
  const [studentName, setStudentName] = useState('')
  const [certCode, setCertCode] = useState<string | null>(null)
  const [issuedAt, setIssuedAt] = useState<string | null>(null)
  const [layout, setLayout] = useState<CertificateCustomLayout | null>(null)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    document.title = 'Certificado de Conclusão · Comunidade Mudar Curso'
  }, [])

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      if (!courseId) {
        setState('sem-acesso')
        return
      }
      if (!pb.authStore.isValid) {
        setState('sem-acesso')
        return
      }
      const uid = pb.authStore.record?.id
      try {
        const report = await getStudentCourseProgress(uid)
        const item = report.courses.find((c) => c.courseId === courseId) ?? null
        if (cancelled) return
        if (!item) {
          setState('sem-acesso')
          return
        }
        setProgress(item)
        if (item.status !== 'concluido') {
          setState('incompleto')
          return
        }

        // Emite (idempotente) e busca o registro para código/data
        const { certificate } = await issueCourseCertificate({
          userId: uid,
          courseId,
          courseTitle: item.courseTitle,
          certificateType: 'curso',
        })
        if (cancelled) return
        const existing = (await getStudentCourseCertificate(courseId, uid)) ?? certificate
        setCertCode(existing.code)
        setIssuedAt(existing.issued_at)
        setStudentName(existing.student_name || pb.authStore.record?.name || 'Aluno MudarCurso')

        // Layout personalizado do curso (courses.custom_layout). A rota admin
        // GET /certificates/layout exige role admin; aqui o aluno lê o campo
        // direto do registro do curso (fallback silencioso = visual padrão).
        try {
          const courseRec = await pb.collection('courses').getOne(courseId, {
            fields: 'custom_layout',
            requestKey: null,
          })
          if (!cancelled) {
            setLayout(normalizeCertLayout((courseRec as any)?.custom_layout ?? null))
          }
        } catch {
          if (!cancelled) setLayout(null)
        }

        setState('pronto')
      } catch (err) {
        if (cancelled) return
        setErrorMsg(err instanceof Error ? err.message : String(err))
        setState('sem-acesso')
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [courseId])

  const hoje = useMemo(() => formatDateBr(issuedAt ?? new Date().toISOString()), [issuedAt])

  // Layout efetivo: personalização do curso com fallback para o visual padrão
  const l = useMemo(() => {
    const m = layout ?? {}
    return {
      titleText: m.title_text?.trim() || 'Certificado de Conclusão',
      signatureText: m.signature_text?.trim() || '',
      primaryColor: m.primary_color?.trim() || '#6d28d9',
      secondaryColor: m.secondary_color?.trim() || '#d97706',
      logoUrl: m.logo_url?.trim() || '',
      borderStyle: m.border_style || 'double',
    }
  }, [layout])

  if (state === 'loading') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" /> Carregando certificado…
      </div>
    )
  }

  if (state === 'sem-acesso') {
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <Award className="mx-auto h-12 w-12 text-muted-foreground" aria-hidden="true" />
        <h1 className="mt-4 text-xl font-black">Certificado indisponível</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {errorMsg
            ? 'Não conseguimos confirmar sua matrícula/progresso neste curso agora. Tente novamente mais tarde.'
            : 'Você precisa estar matriculado e ter concluído 100% das aulas deste curso para emitir o certificado.'}
        </p>
        <Button asChild className="mt-6">
          <Link to="/aluno">Voltar para a Sala do Aluno</Link>
        </Button>
      </div>
    )
  }

  if (state === 'incompleto') {
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <Award className="mx-auto h-12 w-12 text-muted-foreground" aria-hidden="true" />
        <h1 className="mt-4 text-xl font-black">Ainda faltam aulas</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Você concluiu {progress?.completedLessons ?? 0} de {progress?.totalLessons ?? 0} aulas (
          {progress?.progressPercent ?? 0}%). Conclua todas as aulas para liberar seu certificado.
        </p>
        <Button asChild className="mt-6">
          <Link to={`/curso/${courseId}`}>Continuar curso</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/aluno"
          className="text-sm font-semibold text-muted-foreground hover:text-foreground"
        >
          ← Sala do Aluno
        </Link>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm" className="rounded-full font-bold">
            <Link to={`/validar${certCode ? `?code=${encodeURIComponent(certCode)}` : ''}`}>
              <ShieldCheck className="mr-1 h-3.5 w-3.5" aria-hidden="true" /> Validar autenticidade
            </Link>
          </Button>
          <Button
            type="button"
            size="sm"
            className="rounded-full font-bold"
            onClick={() => window.print()}
          >
            Imprimir / Salvar PDF
          </Button>
        </div>
      </div>

      {/* Documento — respeita o layout personalizado do curso (courses.custom_layout) */}
      <div
        id="certificado-documento"
        role="figure"
        aria-label={`Certificado de conclusão do curso ${progress?.courseTitle ?? ''}`}
        className="print-page relative overflow-hidden rounded-xl p-8 shadow-lg sm:p-14"
        style={{
          borderStyle:
            l.borderStyle === 'none' ? 'none' : l.borderStyle === 'solid' ? 'solid' : 'double',
          borderWidth: l.borderStyle === 'none' ? 0 : 4,
          borderColor: l.secondaryColor,
          background: `linear-gradient(135deg, ${l.secondaryColor}14, #ffffff 45%, ${l.primaryColor}14)`,
        }}
      >
        {l.borderStyle !== 'none' && (
          <div
            className="pointer-events-none absolute inset-2 rounded-lg"
            style={{ border: `1px solid ${l.secondaryColor}66` }}
            aria-hidden="true"
          />
        )}
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full"
          style={{ background: `${l.secondaryColor}26` }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full"
          style={{ background: `${l.primaryColor}26` }}
          aria-hidden="true"
        />

        <div className="relative space-y-8 text-center">
          <div className="flex items-center justify-center gap-3">
            {l.logoUrl ? (
              <img
                src={l.logoUrl}
                alt=""
                width={56}
                height={56}
                className="h-14 w-14 rounded-full object-contain"
              />
            ) : (
              <span
                className="flex h-14 w-14 items-center justify-center rounded-full text-white shadow-md"
                style={{ backgroundColor: l.primaryColor }}
              >
                <Award className="h-8 w-8" aria-hidden="true" />
              </span>
            )}
            <div className="text-left">
              <p
                className="text-xl font-black leading-none tracking-tight"
                style={{ color: l.primaryColor }}
              >
                Mudar Curso
              </p>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Comunidade &amp; Cursos
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <p
              className="text-xs font-bold uppercase tracking-[0.35em]"
              style={{ color: l.secondaryColor }}
            >
              {l.titleText}
            </p>
            <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
              Certificamos que
            </h1>
            <p
              className="text-2xl font-black tracking-tight sm:text-4xl"
              style={{ color: l.primaryColor }}
            >
              {studentName || 'Aluno MudarCurso'}
            </p>
            <p className="text-sm text-muted-foreground">concluiu integralmente o curso</p>
            <p className="text-lg font-black tracking-tight text-foreground sm:text-2xl">
              {progress?.courseTitle ?? 'Curso MudarCurso'}
            </p>
          </div>

          <Separator className="mx-auto max-w-sm" />

          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs font-semibold text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" /> Emitido em {hoje}
            </span>
            <span>Carga horária: {progress?.totalLessons ?? 0} aulas concluídas</span>
            {certCode ? (
              <Badge variant="secondary" className="font-mono text-[11px]">
                Código: {certCode}
              </Badge>
            ) : null}
          </div>

          {l.signatureText ? (
            <p
              className="mx-auto max-w-md text-sm font-semibold italic leading-relaxed"
              style={{ color: l.primaryColor }}
            >
              {l.signatureText}
            </p>
          ) : null}

          <p className="mx-auto max-w-md text-[11px] leading-relaxed text-muted-foreground">
            Verifique a autenticidade deste certificado em{' '}
            <span className="font-bold text-foreground">/validar</span> informando o código acima.
            Documento emitido digitalmente pela plataforma Comunidade Mudar Curso.
          </p>
        </div>
      </div>

      <p className="no-print mt-4 text-center text-xs text-muted-foreground">
        Dica: na janela de impressão, escolha “Salvar como PDF” para baixar o certificado.
      </p>

      <section
        className="no-print mt-6 rounded-xl border bg-card p-5"
        aria-label="Compartilhar certificado"
      >
        <h2 className="text-sm font-black uppercase tracking-wide text-foreground">
          Compartilhar conquista
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Divulgue seu certificado com amigos e contatos profissionais.
        </p>
        <CertificateShareButtons
          className="mt-3"
          courseTitle={progress?.courseTitle ?? 'Curso MudarCurso'}
          courseId={courseId ?? ''}
        />
        {certCode ? (
          <CertificateShareActions
            className="mt-4 border-t pt-4"
            code={certCode}
            courseTitle={progress?.courseTitle ?? 'Curso MudarCurso'}
            studentName={studentName}
            isAuthenticated={pb.authStore.isValid}
          />
        ) : null}
      </section>
    </div>
  )
}
