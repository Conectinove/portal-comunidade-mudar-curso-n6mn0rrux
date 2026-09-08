import { useEffect, useState } from 'react'
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  GraduationCap,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'
import { downloadCertificatePdf } from '@/lib/certificatePdf'
import { createPost, getCertificateByCode } from '@/services/community'
import type { CertificateRecord } from '@/types/community'

export default function ValidarCertificado() {
  const { codigo } = useParams<{ codigo: string }>()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [cert, setCert] = useState<CertificateRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [checked, setChecked] = useState(false)
  const [sharing, setSharing] = useState(false)

  useEffect(() => {
    if (!codigo) {
      setLoading(false)
      setChecked(true)
      return
    }

    getCertificateByCode(codigo)
      .then((res) => {
        setCert(res)
      })
      .catch(() => {
        setCert(null)
      })
      .finally(() => {
        setLoading(false)
        setChecked(true)
      })
  }, [codigo])

  const handleDownload = () => {
    if (!cert) return
    const issueDate = cert.issued_at
      ? new Date(cert.issued_at).toLocaleDateString('pt-BR')
      : new Date().toLocaleDateString('pt-BR')

    downloadCertificatePdf({
      userName: cert.user_name || 'Estudante MudarCurso',
      track: cert.track,
      hours: cert.duration_hours || 10,
      lessonsCount: cert.lessons_count || 5,
      issueDate,
      verificationCode: cert.code,
    })
  }

  const handleShareOnFeed = async () => {
    if (!cert) return
    if (!user) {
      toast.error('Faça login na plataforma para compartilhar em seu feed.')
      navigate('/login')
      return
    }
    setSharing(true)
    try {
      const message = `🏆 Concluí a trilha ${cert.track} e recebi meu certificado oficial! Muito feliz em dar mais esse passo no Planner 360 e compartilhar com a Comunidade MudarCurso. 🎓✨`
      await createPost(message, undefined, false, {
        post_type: 'certificate',
        certificate: cert.id,
        certificate_code: cert.code,
        certificate_track: cert.track,
      })
      toast.success('Certificado compartilhado no seu Feed com sucesso! 🎉', {
        action: {
          label: 'Ir ao Feed',
          onClick: () => navigate('/comunidade/feed'),
        },
      })
    } catch {
      toast.error('Não foi possível compartilhar no feed agora.')
    } finally {
      setSharing(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-violet-50/70 via-background to-pink-50/40 text-foreground flex flex-col justify-between p-4 sm:p-6 dark:from-background dark:via-background dark:to-violet-950/20">
      {/* Header público */}
      <header className="mx-auto w-full max-w-4xl py-4 flex items-center justify-between border-b border-violet-100/80 dark:border-white/10">
        <Link to="/comunidade" className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <strong className="block text-sm font-black leading-tight">
              Comunidade MudarCurso
            </strong>
            <small className="text-[11px] text-muted-foreground font-bold">
              Portal Planner 360 · Validação Pública
            </small>
          </div>
        </Link>

        <Link to="/comunidade">
          <Button
            variant="outline"
            size="sm"
            className="rounded-full text-xs font-bold border-violet-200"
          >
            Acessar Comunidade
          </Button>
        </Link>
      </header>

      {/* Conteúdo Central */}
      <main className="mx-auto w-full max-w-2xl py-8">
        {loading ? (
          <div className="grid min-h-64 place-items-center rounded-3xl bg-card p-8 shadow-sm border border-violet-100 dark:border-white/5">
            <div className="flex flex-col items-center gap-3">
              <span className="h-9 w-9 animate-spin rounded-full border-4 border-violet-200 border-t-violet-600" />
              <p className="text-sm font-bold text-muted-foreground">
                Consultando base pública de certificados...
              </p>
            </div>
          </div>
        ) : cert ? (
          <div className="overflow-hidden rounded-3xl border border-emerald-200/80 bg-card p-6 sm:p-8 shadow-lg dark:border-emerald-900/40">
            {/* Status de Autenticidade */}
            <div className="flex items-center gap-3 border-b border-emerald-100 pb-5 dark:border-emerald-950">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-emerald-100 text-emerald-700 shadow-sm dark:bg-emerald-950 dark:text-emerald-300">
                <ShieldCheck className="h-8 w-8" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-black text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5" /> CERTIFICADO AUTÊNTICO E VÁLIDO
                </span>
                <h1 className="mt-1 text-xl sm:text-2xl font-black text-foreground">
                  Comprovante Oficial de Conclusão
                </h1>
              </div>
            </div>

            {/* Dados do Certificado */}
            <div className="mt-6 space-y-4">
              <div className="rounded-2xl bg-violet-50/60 p-4 dark:bg-white/[0.03] border border-violet-100 dark:border-white/5">
                <span className="text-[11px] font-black uppercase tracking-wider text-pink-600 dark:text-pink-400 block">
                  Estudante Certificado
                </span>
                <p className="mt-1 text-lg sm:text-xl font-black text-foreground">
                  {cert.user_name}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl border border-violet-100 p-4 dark:border-white/5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Award className="h-3.5 w-3.5 text-violet-500" /> Trilha Dominada
                  </span>
                  <p className="mt-1 text-sm font-black text-foreground">{cert.track}</p>
                </div>

                <div className="rounded-2xl border border-violet-100 p-4 dark:border-white/5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-violet-500" /> Carga Horária Estimada
                  </span>
                  <p className="mt-1 text-sm font-black text-foreground">
                    {cert.duration_hours || 10} horas ({cert.lessons_count || 5} aulas)
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl border border-violet-100 p-4 dark:border-white/5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-violet-500" /> Data de Emissão
                  </span>
                  <p className="mt-1 text-sm font-black text-foreground">
                    {cert.issued_at
                      ? new Date(cert.issued_at).toLocaleDateString('pt-BR')
                      : 'Data não informada'}
                  </p>
                </div>

                <div className="rounded-2xl border border-violet-100 p-4 dark:border-white/5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                    Código de Registro
                  </span>
                  <p className="mt-1 font-mono text-xs font-black text-violet-700 dark:text-violet-300">
                    {cert.code}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-violet-100/70 p-4 text-xs text-muted-foreground space-y-1 dark:border-white/5">
                <p className="font-bold text-foreground">
                  Sobre a Comunidade MudarCurso & Planner 360:
                </p>
                <p>
                  Este certificado atesta que o estudante concluiu 100% dos módulos teóricos e
                  práticos da respectiva trilha de capacitação na plataforma oficial Comunidade
                  MudarCurso.
                </p>
              </div>

              <div className="mt-6 flex flex-col sm:flex-row items-center gap-3 pt-2">
                <Button
                  onClick={handleDownload}
                  className="gradient-button w-full sm:w-auto rounded-full px-5 font-bold text-xs"
                >
                  <Download className="mr-1.5 h-4 w-4" /> Baixar via PDF Oficial
                </Button>
                {user && (
                  <Button
                    variant="outline"
                    disabled={sharing}
                    onClick={handleShareOnFeed}
                    className="w-full sm:w-auto rounded-full text-xs font-bold border-pink-200 text-pink-700 hover:bg-pink-50 dark:border-pink-900 dark:text-pink-300"
                  >
                    <Share2 className="mr-1.5 h-4 w-4 text-pink-500" />
                    {sharing ? 'Compartilhando...' : 'Compartilhar no Feed'}
                  </Button>
                )}
                <Link to="/comunidade/sala-de-aula" className="w-full sm:w-auto">
                  <Button
                    variant="outline"
                    className="w-full rounded-full text-xs font-bold border-violet-200"
                  >
                    <GraduationCap className="mr-1.5 h-4 w-4" /> Conhecer as Trilhas
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-3xl border border-red-200 bg-card p-6 sm:p-8 text-center shadow-lg dark:border-red-900/40">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-300">
              <ShieldAlert className="h-8 w-8" />
            </div>
            <span className="mt-4 inline-flex items-center gap-1 rounded-full bg-red-100 px-3 py-0.5 text-xs font-black text-red-800 dark:bg-red-900/60 dark:text-red-200">
              CERTIFICADO NÃO LOCALIZADO
            </span>
            <h1 className="mt-2 text-xl font-black text-foreground">
              Código de validação inexistente ou inválido
            </h1>
            <p className="mt-2 text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
              Não encontramos nenhum certificado emitido com o código informado{' '}
              <strong className="text-foreground font-mono">"{codigo}"</strong>. Verifique se
              digitou todos os caracteres corretamente (incluindo hifens).
            </p>

            <div className="mt-6 flex flex-col sm:flex-row justify-center gap-3">
              <Link to="/comunidade">
                <Button className="gradient-button rounded-full px-6 text-xs font-bold">
                  Ir para a Comunidade
                </Button>
              </Link>
              <Link to="/comunidade/certificados">
                <Button
                  variant="outline"
                  className="rounded-full text-xs font-bold border-violet-200"
                >
                  Meus Certificados
                </Button>
              </Link>
            </div>
          </div>
        )}
      </main>

      {/* Footer público */}
      <footer className="mx-auto w-full max-w-4xl py-6 text-center text-xs text-muted-foreground border-t border-violet-100/80 dark:border-white/10">
        <p>
          © {new Date().getFullYear()} Comunidade MudarCurso · Metodologia Planner 360 ·
          www.mudarcurso.com.br
        </p>
      </footer>
    </div>
  )
}
