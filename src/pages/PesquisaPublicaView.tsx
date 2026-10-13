// src/pages/PesquisaPublicaView.tsx
import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getNpsSurvey, submitNpsResponse } from '@/services/community'
import type { NpsSurveyRecord } from '@/types/community'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  CheckCircle2,
  HeartHandshake,
  Sparkles,
  ArrowRight,
  Loader2,
  MessageSquareHeart,
} from 'lucide-react'
import BrandLogo from '@/components/common/BrandLogo'

export default function PesquisaPublicaView() {
  const { id } = useParams<{ id: string }>()
  const [survey, setSurvey] = useState<NpsSurveyRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [score, setScore] = useState<number | null>(null)
  const [feedback, setFeedback] = useState('')
  const [respondentName, setRespondentName] = useState('')
  const [respondentEmail, setRespondentEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    async function load() {
      if (!id) return
      setLoading(true)
      const data = await getNpsSurvey(id)
      setSurvey(data)
      setLoading(false)
    }
    load()
  }, [id])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!survey || score === null) {
      setErrorMsg('Por favor, selecione uma nota de 0 a 10.')
      return
    }

    setSubmitting(true)
    setErrorMsg('')
    try {
      const ok = await submitNpsResponse({
        survey_id: survey.id,
        score,
        feedback: feedback.trim(),
        respondent_name: respondentName.trim() || undefined,
        respondent_email: respondentEmail.trim() || undefined,
      })

      if (ok) {
        setSubmitted(true)
      } else {
        setErrorMsg('Não foi possível registrar sua resposta no momento. Tente novamente.')
      }
    } catch (err) {
      setErrorMsg('Ocorreu um erro ao enviar. Tente novamente.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600 mb-2" />
        <p className="text-slate-600 text-sm">Carregando pesquisa de satisfação...</p>
      </div>
    )
  }

  if (!survey || !survey.active) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <Card className="max-w-md w-full text-center p-6 border-slate-200 shadow-sm">
          <MessageSquareHeart className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-slate-800 mb-2">Pesquisa Indisponível</h2>
          <p className="text-slate-600 text-sm mb-6">
            Esta pesquisa de satisfação foi encerrada ou não está mais ativa.
          </p>
          <Link to="/">
            <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white">
              Voltar ao Portal
            </Button>
          </Link>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50/50 via-slate-50 to-white flex flex-col justify-between">
      {/* Header institucional */}
      <header className="border-b border-purple-100/80 bg-white/80 backdrop-blur-md py-4 px-6 sticky top-0 z-20">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <BrandLogo />
          </Link>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-purple-100 text-purple-700">
            Pesquisa Oficial NPS
          </span>
        </div>
      </header>

      {/* Conteúdo principal */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 my-8">
        <div className="max-w-2xl w-full">
          {submitted ? (
            <Card className="border-purple-200 shadow-xl bg-white text-center p-8 sm:p-12 animate-in fade-in zoom-in duration-300">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Muito obrigado pelo feedback!
              </h1>
              <p className="text-slate-600 mt-3 text-base max-w-lg mx-auto leading-relaxed">
                Sua opinião é fundamental para aprimorarmos continuamente os cursos, o atendimento e
                a experiência na Comunidade MudarCurso.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
                <Link to="/">
                  <Button className="w-full sm:w-auto bg-purple-600 hover:bg-purple-700 text-white gap-2 shadow-md">
                    <Sparkles className="w-4 h-4" />
                    Ir para a Comunidade
                  </Button>
                </Link>
              </div>
            </Card>
          ) : (
            <Card className="border-purple-100 shadow-xl bg-white overflow-hidden">
              <div className="bg-gradient-to-r from-purple-700 to-indigo-700 p-6 text-white text-center">
                <HeartHandshake className="w-10 h-10 mx-auto mb-2 text-purple-200" />
                <h1 className="text-2xl font-bold tracking-tight">{survey.title}</h1>
                {survey.description && (
                  <p className="text-purple-100 text-sm mt-1 max-w-md mx-auto">
                    {survey.description}
                  </p>
                )}
              </div>

              <CardContent className="p-6 sm:p-8">
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Pergunta principal */}
                  <div>
                    <label className="block text-base font-semibold text-slate-900 text-center mb-4">
                      {survey.question ||
                        'Em uma escala de 0 a 10, o quanto você recomendaria a Comunidade MudarCurso para um amigo ou colega?'}
                    </label>

                    {/* Escala 0 a 10 */}
                    <div className="grid grid-cols-11 gap-1 sm:gap-2">
                      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                        const isSelected = score === num
                        let colorClass = 'hover:bg-purple-50 text-slate-700 border-slate-200'
                        if (isSelected) {
                          if (num <= 6)
                            colorClass =
                              'bg-rose-600 text-white border-rose-600 ring-2 ring-rose-200 font-bold'
                          else if (num <= 8)
                            colorClass =
                              'bg-amber-500 text-white border-amber-500 ring-2 ring-amber-200 font-bold'
                          else
                            colorClass =
                              'bg-emerald-600 text-white border-emerald-600 ring-2 ring-emerald-200 font-bold'
                        }
                        return (
                          <button
                            key={num}
                            type="button"
                            onClick={() => setScore(num)}
                            className={`h-11 sm:h-12 rounded-lg border text-sm sm:text-base font-medium flex items-center justify-center transition-all cursor-pointer ${colorClass}`}
                          >
                            {num}
                          </button>
                        )
                      })}
                    </div>

                    <div className="flex justify-between items-center text-xs text-slate-500 mt-2 px-1">
                      <span>0 - Pouco provável</span>
                      <span className="font-semibold text-purple-600">
                        {score !== null ? `Nota selecionada: ${score}` : 'Selecione uma nota'}
                      </span>
                      <span>10 - Altamente provável</span>
                    </div>
                  </div>

                  {/* Feedback descritivo */}
                  <div className="space-y-2">
                    <Label htmlFor="feedback" className="text-slate-800 font-medium">
                      O que motivou sua nota? O que podemos melhorar? (Opcional)
                    </Label>
                    <Textarea
                      id="feedback"
                      rows={3}
                      placeholder="Conte com detalhes seus elogios, dúvidas ou sugestões..."
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      className="border-slate-200 focus:border-purple-500"
                    />
                  </div>

                  {/* Identificação opcional */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                    <div className="space-y-1">
                      <Label htmlFor="name" className="text-xs text-slate-600">
                        Seu nome (opcional)
                      </Label>
                      <Input
                        id="name"
                        placeholder="Ex: Ana Silva"
                        value={respondentName}
                        onChange={(e) => setRespondentName(e.target.value)}
                        className="text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="email" className="text-xs text-slate-600">
                        Seu e-mail ou WhatsApp (opcional)
                      </Label>
                      <Input
                        id="email"
                        placeholder="Ex: ana@exemplo.com ou telefone"
                        value={respondentEmail}
                        onChange={(e) => setRespondentEmail(e.target.value)}
                        className="text-sm"
                      />
                    </div>
                  </div>

                  {errorMsg && (
                    <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
                      {errorMsg}
                    </div>
                  )}

                  <Button
                    type="submit"
                    disabled={submitting || score === null}
                    className="w-full h-12 bg-purple-600 hover:bg-purple-700 text-white font-semibold text-base shadow-md disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin mr-2" />
                        Enviando resposta...
                      </>
                    ) : (
                      <>
                        Enviar Avaliação
                        <ArrowRight className="w-5 h-5 ml-2" />
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      {/* Rodapé institucional */}
      <footer className="border-t border-slate-200 bg-white py-4 px-6 text-center text-xs text-slate-500">
        Comunidade MudarCurso &copy; {new Date().getFullYear()} — Todos os direitos reservados.
      </footer>
    </div>
  )
}
