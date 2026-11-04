import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { lookupValidationDocument, type ValidationLookupResult } from '@/services/community'
import { findCertificateByVerificationCode } from '@/services/courseCertificatesService'
import { QRCodeRenderer } from '@/components/common/QRCodeRenderer'
import {
  ShieldCheck,
  XCircle,
  Award,
  CreditCard,
  Calendar,
  Clock,
  BookOpen,
  Building2,
  ArrowLeft,
  CheckCircle2,
  Search,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { BrandLogo, BRAND_INFO } from '@/components/common/BrandLogo'

export default function ValidarCertificado() {
  const { codigo } = useParams<{ codigo: string }>()
  const [searchCode, setSearchCode] = useState(codigo || '')
  const [doc, setDoc] = useState<ValidationLookupResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [searched, setSearched] = useState(false)

  const activeCode = (codigo || searchCode || '').trim()

  useEffect(() => {
    if (codigo) {
      setSearchCode(codigo)
      void handleValidate(codigo)
    } else {
      setLoading(false)
    }
  }, [codigo])

  const handleValidate = async (targetCode: string) => {
    const clean = targetCode.trim()
    if (!clean) return
    setLoading(true)
    setSearched(true)
    try {
      // 1. Tenta consultar diretamente em course_certificates
      const courseCert = await findCertificateByVerificationCode(clean).catch(() => null)
      if (courseCert) {
        const studentName =
          courseCert.student_name ||
          courseCert.expand?.user?.name ||
          courseCert.expand?.user?.email?.split('@')[0] ||
          'Aluno Concluinte'
        const courseTitle =
          courseCert.course_title || courseCert.expand?.course?.title || 'Curso Oficial MudarCurso'
        const instructor =
          courseCert.instructor_name ||
          courseCert.expand?.course?.instructor_name ||
          'Prof. Ronaldo Barreto'
        const hours = courseCert.duration_hours || courseCert.expand?.course?.duration_hours || 15
        const date = courseCert.issued_at || courseCert.created
        const issueDate = date
          ? new Date(date).toLocaleDateString('pt-BR')
          : new Date().toLocaleDateString('pt-BR')

        const isLesson = courseCert.certificate_type === 'aula' || Boolean(courseCert.lesson)
        const lessonTitle = courseCert.lesson_title || 'Aula Concluída'

        setDoc({
          type: 'certificado',
          code: courseCert.code,
          title: isLesson
            ? 'Certificado de Conclusão de Aula'
            : 'Certificado de Conclusão de Curso',
          studentName,
          courseOrProgram: isLesson ? `${courseTitle} — Aula: ${lessonTitle}` : courseTitle,
          issueDate,
          hoursOrValidity: `${hours} hora${hours > 1 ? 's' : ''} de formação técnica`,
          status: 'valid',
          institution: `Comunidade MudarCurso & Instituto Conectinove (Instrutor: ${instructor})`,
          details: {
            lessonsCount: courseCert.metadata?.lessonsCount || (isLesson ? 1 : 10),
            modulesList: isLesson
              ? [
                  `Aula Específica: ${lessonTitle}`,
                  'Conteúdo Teórico, Demonstração e Exercícios Aplicados',
                  'Participação e Aproveitamento Registrados na Plataforma',
                ]
              : [
                  'Aulas Teóricas e Demonstrações Práticas Passo a Passo',
                  'Exercícios Aplicados e Fixação de Conteúdo',
                  'Avaliação de Desempenho e Domínio das Competências',
                ],
            observations: isLesson
              ? `Certificado oficial de aula registrado em nome de ${studentName} referente à aula "${lessonTitle}" do curso "${courseTitle}".`
              : `Certificado oficial registrado com aproveitamento de ${courseCert.score || 100}% e autenticidade pública comprovada.`,
          },
        })
        return
      }

      // 2. Fallback para lookupValidationDocument (trilhas / carteirinha)
      const res = await lookupValidationDocument(clean)
      setDoc(res)
    } catch {
      setDoc(null)
    } finally {
      setLoading(false)
    }
  }

  const handleManualSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchCode.trim()) {
      void handleValidate(searchCode.trim())
    }
  }

  const currentUrl = typeof window !== 'undefined' ? window.location.href : ''

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-violet-950/5 to-pink-950/5 py-10 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Cabeçalho Público com Logo Oficial */}
        <div className="text-center space-y-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar ao Portal MudarCurso.com.br
          </Link>

          <div className="flex flex-col items-center justify-center gap-2 pt-1">
            <BrandLogo variant="horizontal" size="lg" />
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 text-xs font-bold border border-violet-200 dark:border-violet-800">
              <ShieldCheck className="h-4 w-4" />
              Autenticação &amp; Verificação de Registro Acadêmico
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground pt-1">
              Portal Oficial de Validação Digital
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-lg mx-auto">
            Verifique a autenticidade de <strong>Certificados de Conclusão</strong> e{' '}
            <strong>Carteirinhas Estudantis</strong> emitidos pelo Portal MudarCurso.com.br.
          </p>
        </div>

        {/* Barra de Pesquisa de Código */}
        <form
          onSubmit={handleManualSearch}
          className="p-2 rounded-2xl bg-card border border-violet-200/80 dark:border-violet-800/80 shadow-lg flex items-center gap-2"
        >
          <Search className="h-4 w-4 ml-2 text-muted-foreground shrink-0" />
          <Input
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value)}
            placeholder="Digite o código (ex: MUDAR-8K9P-4X2L ou MC-CERT-7X89K2)..."
            className="border-0 shadow-none focus-visible:ring-0 text-xs sm:text-sm font-mono h-10"
          />
          <Button
            type="submit"
            className="gradient-button text-xs font-black rounded-xl h-10 px-5 shrink-0"
          >
            Validar
          </Button>
        </form>

        {/* Resultado da Validação */}
        {loading ? (
          <div className="p-12 text-center rounded-3xl bg-card border border-violet-100 dark:border-violet-900/40 shadow-xl space-y-3">
            <div className="h-8 w-8 mx-auto border-3 border-violet-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-muted-foreground font-bold">
              Consultando registro oficial no banco de dados...
            </p>
          </div>
        ) : doc ? (
          /* ================= CASO VÁLIDO: VERDE / ROXO-ROSA ================= */
          <div className="rounded-3xl bg-card text-card-foreground border-2 border-emerald-500/40 dark:border-emerald-500/30 shadow-2xl overflow-hidden relative">
            {/* Faixa Superior de Sucesso */}
            <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-green-600 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-6 w-6 text-white shrink-0" />
                <div>
                  <h2 className="text-base font-black tracking-tight flex items-center gap-2">
                    <span>Documento Oficial Válido e Autêntico</span>
                  </h2>
                  <span className="text-[11px] text-white/90">
                    Registro verificado na base acadêmica da instituição
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-black/20 px-2.5 py-1 rounded-full">
                {doc.type}
              </span>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              {/* Aluno e Programa */}
              <div className="space-y-1">
                <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  {doc.type === 'certificado' ? (
                    <Award className="h-4 w-4 text-violet-600" />
                  ) : (
                    <CreditCard className="h-4 w-4 text-violet-600" />
                  )}
                  {doc.title}
                </span>
                <h3 className="text-2xl font-black text-foreground tracking-tight">
                  {doc.studentName}
                </h3>
                <p className="text-sm font-semibold text-violet-700 dark:text-violet-300">
                  {doc.courseOrProgram}
                </p>
              </div>

              {/* Grid de Metadados Oficiais */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-violet-50/50 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/40 text-xs">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-muted-foreground block flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {doc.type === 'certificado' ? 'Carga Horária' : 'Validade'}
                  </span>
                  <strong className="text-foreground font-black block">
                    {doc.hoursOrValidity}
                  </strong>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-muted-foreground block flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {doc.type === 'certificado' ? 'Data de Emissão' : 'Emissão'}
                  </span>
                  <strong className="text-foreground font-black block">{doc.issueDate}</strong>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-muted-foreground block flex items-center gap-1">
                    <Building2 className="h-3 w-3" />
                    Instituição Emissora
                  </span>
                  <strong className="text-foreground font-semibold block text-[11px] leading-tight">
                    {doc.institution}
                  </strong>
                </div>
              </div>

              {/* Detalhes específicos de Certificado (Módulos) ou Carteirinha (Turma/Matrícula) */}
              {doc.details?.modulesList && doc.details.modulesList.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 text-violet-600" />
                    Grade Curricular e Competências Concluídas
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {doc.details.modulesList.map((m, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-card border text-[11px] flex items-center gap-2"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                        <span className="truncate">{m}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {doc.details?.matriculaCode && (
                <div className="p-3 rounded-2xl bg-muted/40 border text-xs flex items-center justify-between">
                  <span className="text-muted-foreground font-bold">Matrícula do Aluno:</span>
                  <code className="font-mono font-black text-violet-700 dark:text-violet-300">
                    {doc.details.matriculaCode}
                  </code>
                </div>
              )}

              {/* Box de Confirmação com QR Code */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-gradient-to-r from-violet-50/70 to-pink-50/70 dark:from-violet-950/40 dark:to-pink-950/30 border border-violet-200 dark:border-violet-800">
                <div className="space-y-1 text-center sm:text-left">
                  <span className="text-[10px] font-black uppercase tracking-widest text-violet-700 dark:text-violet-300 block">
                    Hash Criptográfico de Registro
                  </span>
                  <code className="text-sm font-mono font-black text-foreground block">
                    {doc.code}
                  </code>
                  <p className="text-[11px] text-muted-foreground">
                    URL de validação pública ativa permanentemente.
                  </p>
                </div>

                <div className="p-2 rounded-2xl bg-white text-slate-900 shadow-md border border-slate-200 shrink-0">
                  <QRCodeRenderer
                    value={currentUrl || `https://www.mudarcurso.com.br/validar/${doc.code}`}
                    size={72}
                  />
                </div>
              </div>
            </div>
          </div>
        ) : searched || activeCode ? (
          /* ================= CASO INVÁLIDO OU NÃO ENCONTRADO ================= */
          <div className="p-8 sm:p-10 rounded-3xl bg-card border-2 border-red-500/40 dark:border-red-500/30 shadow-xl text-center space-y-4">
            <div className="h-14 w-14 mx-auto rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center">
              <XCircle className="h-8 w-8" />
            </div>

            <div className="space-y-1">
              <h2 className="text-xl font-black text-foreground">
                Documento Não Encontrado ou Inválido
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
                Não localizamos nenhum certificado ou carteirinha correspondente ao código{' '}
                <strong className="font-mono text-red-600 dark:text-red-400">"{activeCode}"</strong>
                .
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-muted/40 border max-w-md mx-auto text-left text-xs space-y-2 text-muted-foreground">
              <strong className="block text-foreground font-bold">Dicas para validação:</strong>
              <ul className="list-disc pl-4 space-y-1 text-[11px]">
                <li>
                  Verifique se digitou todos os caracteres incluindo hífens (ex: MC-CERT-...).
                </li>
                <li>Escanear a câmera diretamente sobre o QR Code preenche o link exato.</li>
                <li>Se você acabou de emitir, recarregue a página ou aguarde 1 minuto.</li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="p-10 rounded-3xl bg-card border border-violet-100 dark:border-violet-900/40 text-center space-y-2 shadow-xs">
            <p className="text-xs text-muted-foreground">
              Digite o código de verificação impresso no certificado/carteirinha ou posicione a
              câmera no QR Code.
            </p>
          </div>
        )}

        {/* Rodapé Oficial com Contato oi@mudarcurso.com.br */}
        <div className="pt-6 border-t border-violet-100 dark:border-violet-950 text-center text-xs text-muted-foreground space-y-1">
          <p className="font-semibold">{BRAND_INFO.legalEntity}</p>
          <p className="text-[11px]">
            Em caso de dúvidas sobre emissão ou autenticidade:{' '}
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
