import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  GraduationCap,
  Award,
  CheckCircle2,
  Clock,
  Calendar,
  Lock,
  Unlock,
  Sparkles,
  Download,
  ExternalLink,
  ShieldCheck,
  FileText,
  AlertCircle,
  Copy,
  ChevronRight,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Surface, LoadingState, EmptyState } from '@/components/community/CommunityUI'
import { getStudentPortalData } from '@/services/community'
import { downloadCertificatePdf } from '@/lib/certificatePdf'
import type { StudentPortalData } from '@/types/community'
import { cn } from '@/lib/utils'
import { BrandLogo, BRAND_INFO } from '@/components/common/BrandLogo'

export default function TelaPublicaAluno() {
  const { codigo } = useParams<{ codigo: string }>()
  const [data, setData] = useState<StudentPortalData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!codigo) {
      setError('Código de acesso não fornecido.')
      setLoading(false)
      return
    }

    getStudentPortalData(codigo)
      .then((res) => {
        setData(res)
      })
      .catch((err) => {
        setError(
          err instanceof Error
            ? err.message
            : 'Não foi possível encontrar a matrícula deste aluno. Verifique o código de acesso.',
        )
      })
      .finally(() => setLoading(false))
  }, [codigo])

  const copyCode = () => {
    if (!codigo) return
    navigator.clipboard.writeText(codigo)
    toast.success('Código copiado para a área de transferência!')
  }

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-background px-4">
        <LoadingState />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <Surface className="max-w-md w-full p-8 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-300">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-black">Acesso Não Encontrado</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {error || 'O código de acesso informado é inválido ou expirou.'}
          </p>
          <div className="pt-2">
            <Link
              to="/comunidade"
              className="gradient-button inline-flex text-xs font-bold py-2 px-4 rounded-xl"
            >
              Ir para o Portal Geral
            </Link>
          </div>
        </Surface>
      </div>
    )
  }

  const isPaid = data.payment_status === 'paga'

  return (
    <div className="min-h-screen bg-gradient-to-b from-violet-50/40 via-background to-background dark:from-violet-950/20 text-foreground transition-colors duration-200">
      {/* Topo Público de Identificação */}
      <header className="border-b bg-card/80 backdrop-blur sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo variant="horizontal" size="sm" className="h-8" />
            <div className="hidden sm:block border-l pl-3 border-border/80">
              <span className="text-xs font-black tracking-tight block">Área Pública do Aluno</span>
              <span className="text-[10px] text-muted-foreground block -mt-0.5">
                Acesso Seguro com Código Único
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className={cn(
                'text-[10px] font-mono font-bold px-2.5 py-1 rounded-xl',
                isPaid
                  ? 'border-emerald-500 text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40'
                  : 'border-amber-500 text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40',
              )}
            >
              {isPaid ? 'MATRÍCULA PAGA ✓' : 'PAGAMENTO PENDENTE ⏳'}
            </Badge>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Banner do Aluno */}
        <Surface className="p-6 md:p-8 space-y-4 bg-gradient-to-tr from-violet-900 to-indigo-900 text-white rounded-3xl shadow-xl relative overflow-hidden">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <Badge className="bg-white/10 text-violet-200 text-[10px] font-black uppercase tracking-wider">
                Área Pública do Estudante
              </Badge>
              <h1 className="text-2xl md:text-3xl font-black text-white">
                Olá, {data.student_name}!
              </h1>
              <p className="text-xs text-violet-200 max-w-xl leading-relaxed">
                Acompanhe o status da sua vaga, cronograma das aulas ao vivo, materiais liberados e
                a emissão do seu certificado oficial.
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur rounded-2xl p-4 text-xs space-y-1.5 shrink-0 border border-white/10">
              <span className="text-[10px] uppercase font-bold text-violet-300 block">
                Código Único de Acesso:
              </span>
              <div className="flex items-center gap-2">
                <code className="text-sm font-mono font-black text-pink-300">
                  {data.access_code}
                </code>
                <button
                  onClick={copyCode}
                  className="p-1 hover:bg-white/10 rounded text-violet-200"
                  title="Copiar código"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
              <span className="text-[10px] text-violet-300 block">
                Guarde este link para consultar seu progresso a qualquer momento.
              </span>
            </div>
          </div>
        </Surface>

        {/* Detalhes do Curso & Turma */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Surface className="p-5 space-y-3 md:col-span-1">
            <h3 className="font-extrabold text-sm flex items-center gap-2 border-b pb-2">
              <GraduationCap className="h-4 w-4 text-violet-600" />
              Curso & Turma
            </h3>
            <div className="space-y-2 text-xs">
              <div>
                <span className="text-muted-foreground block text-[11px]">Curso:</span>
                <strong className="font-bold text-foreground">
                  {data.course?.title || 'SERPRÓ — Capacitação'}
                </strong>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Turma:</span>
                <strong className="font-bold text-foreground">
                  {data.class?.name || 'Turma Oficial'}
                </strong>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Horários:</span>
                <span className="text-foreground">
                  {data.class?.schedule_days || 'Segunda, Quarta e Sexta'} (
                  {data.class?.schedule_start_time || '19:30'} às{' '}
                  {data.class?.schedule_end_time || '21:30'})
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Investimento:</span>
                <span className="font-bold text-foreground">
                  R$ {data.amount ? data.amount.toFixed(2) : '297,00'}
                </span>
              </div>
            </div>

            {!isPaid && (
              <div className="pt-2 border-t">
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-200 space-y-1">
                  <p className="font-bold flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5" /> Aulas Bloqueadas
                  </p>
                  <p className="text-[11px] leading-tight">
                    Assim que seu pagamento for confirmado via Asaas, todas as aulas serão liberadas
                    imediatamente aqui!
                  </p>
                </div>
              </div>
            )}
          </Surface>

          {/* Grade Curricular / Aulas Liberadas */}
          <Surface className="p-5 space-y-4 md:col-span-2">
            <div className="flex items-center justify-between border-b pb-2">
              <div>
                <h3 className="font-extrabold text-sm flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-pink-500" />
                  Grade de Aulas & Conteúdos
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  {data.completed_lessons.length} de {data.lessons.length} aulas concluídas
                </p>
              </div>
              {isPaid ? (
                <Badge className="bg-emerald-600 text-white text-[10px] font-bold">
                  <Unlock className="h-3 w-3 mr-1" /> AULAS LIBERADAS
                </Badge>
              ) : (
                <Badge variant="outline" className="text-amber-600 text-[10px]">
                  <Lock className="h-3 w-3 mr-1" /> AGUARDANDO PAGAMENTO
                </Badge>
              )}
            </div>

            <div className="space-y-2.5">
              {data.lessons.map((lesson) => {
                const isConcluida = lesson.status === 'concluida'
                const isLiberada = isPaid

                return (
                  <div
                    key={lesson.id}
                    className={cn(
                      'rounded-2xl border p-3.5 transition flex items-center justify-between gap-3',
                      isConcluida
                        ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/40 dark:bg-emerald-950/20'
                        : isLiberada
                          ? 'border-violet-100 bg-card dark:border-violet-900/40'
                          : 'border-border/60 bg-muted/30 opacity-70',
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={cn(
                          'flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs font-black',
                          isConcluida
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300'
                            : 'bg-violet-100 text-violet-700 dark:bg-violet-900 dark:text-violet-300',
                        )}
                      >
                        {lesson.order}
                      </span>
                      <div>
                        <h4 className="font-extrabold text-xs flex items-center gap-2">
                          {lesson.title}
                          {isConcluida && (
                            <Badge className="bg-emerald-600 text-white text-[9px] py-0">
                              Assistida ✓
                            </Badge>
                          )}
                        </h4>
                        <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                          {lesson.summary || 'Conteúdo oficial da grade preparatória.'}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isLiberada ? (
                        <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400">
                          {lesson.duration_minutes || 90} min
                        </span>
                      ) : (
                        <Lock className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </Surface>
        </div>

        {/* Certificado Emitido Oficial (Se houver) */}
        <Surface className="p-6 space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <div className="flex items-center gap-2.5">
              <Award className="h-5 w-5 text-amber-500" />
              <div>
                <h3 className="font-black text-base">Certificado de Conclusão do Aluno</h3>
                <p className="text-xs text-muted-foreground">
                  Documento oficial autenticado com chave única de validação digital.
                </p>
              </div>
            </div>
            {data.certificate ? (
              <Badge className="bg-amber-500 text-white text-xs">EMITIDO 🎓</Badge>
            ) : (
              <Badge variant="outline" className="text-xs">
                EM PROGRESSO
              </Badge>
            )}
          </div>

          {data.certificate ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 dark:border-amber-900/40 dark:bg-amber-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-xs font-black text-amber-900 dark:text-amber-200">
                  {data.certificate.track.toUpperCase()} — Certificado Conquistado!
                </span>
                <p className="text-xs text-muted-foreground">
                  Emitido em: {new Date(data.certificate.issued_at).toLocaleDateString('pt-BR')} ·
                  Carga: {data.certificate.duration_hours}h · Código de Validação:{' '}
                  <strong className="font-mono text-foreground">{data.certificate.code}</strong>
                </p>
              </div>

              <Button
                onClick={() => {
                  if (!data.certificate) return
                  downloadCertificatePdf({
                    userName: data.certificate.user_name || data.student_name,
                    track: data.certificate.track,
                    hours: data.certificate.duration_hours,
                    lessonsCount: data.certificate.lessons_count,
                    issueDate: new Date(data.certificate.issued_at).toLocaleDateString('pt-BR'),
                    verificationCode: data.certificate.code,
                  })
                  toast.success('Certificado baixado em PDF com sucesso!')
                }}
                className="gradient-button text-xs font-bold gap-2 shrink-0"
              >
                <Download className="h-4 w-4" /> Baixar Certificado Oficial (PDF)
              </Button>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed p-6 text-center text-xs text-muted-foreground space-y-2">
              <Award className="h-8 w-8 text-muted-foreground/60 mx-auto" />
              <p className="font-bold text-foreground">Certificado ainda não emitido</p>
              <p className="max-w-md mx-auto">
                Assim que você concluir todas as aulas da grade da turma e obtiver a presença do
                professor, seu certificado oficial em PDF será gerado e ficará disponível para
                download nesta mesma tela.
              </p>
            </div>
          )}
        </Surface>

        {/* Histórico da Jornada do Aluno */}
        <Surface className="p-6 space-y-4">
          <h3 className="font-black text-base flex items-center gap-2 border-b pb-3">
            <Clock className="h-4 w-4 text-violet-600" />
            Histórico da Sua Matrícula & Eventos
          </h3>

          <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-violet-200 dark:before:bg-violet-900">
            {data.history.map((evt) => {
              const isCompleted = evt.status === 'completed'
              return (
                <div key={evt.id} className="relative flex items-start gap-4">
                  <span
                    className={cn(
                      'absolute -left-6 mt-1 flex h-5 w-5 items-center justify-center rounded-full text-white text-[10px] ring-4 ring-background',
                      isCompleted ? 'bg-emerald-500' : 'bg-amber-400',
                    )}
                  >
                    ✓
                  </span>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <strong className="text-xs font-black">{evt.title}</strong>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(evt.date).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">{evt.description}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </Surface>
      </main>

      {/* Rodapé Oficial */}
      <footer className="border-t py-6 text-center text-xs text-muted-foreground space-y-2">
        <div className="flex justify-center mb-1">
          <BrandLogo
            variant="horizontal"
            size="sm"
            className="h-6 opacity-80 hover:opacity-100 transition-opacity"
          />
        </div>
        <p className="font-semibold">{BRAND_INFO.legalEntity}</p>
        <p className="text-[11px]">
          Suporte ao aluno:{' '}
          <a
            href={`mailto:${BRAND_INFO.contactEmail}`}
            className="font-bold text-violet-600 dark:text-violet-400 hover:underline"
          >
            {BRAND_INFO.contactEmail}
          </a>
        </p>
      </footer>
    </div>
  )
}
