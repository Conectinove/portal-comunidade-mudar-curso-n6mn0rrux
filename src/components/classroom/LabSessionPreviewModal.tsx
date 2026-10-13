// src/components/classroom/LabSessionPreviewModal.tsx
// Modal de Preview da Sessão com branding MudarCurso
// Fiel à Captura 2 da tarefa, com comparativo com as últimas 10 sessões,
// selo de recorde pessoal, botão "Exportar TXT" (formato ASCII), "Copiar" e "Enviar ao Professor"

import React, { useState } from 'react'
import {
  FileText,
  Copy,
  Send,
  Download,
  Trophy,
  TrendingUp,
  TrendingDown,
  Check,
  Sparkles,
  Calendar,
  User,
  Users,
  BookOpen,
  Layers,
  Award,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from '@/hooks/use-toast'
import { TypingSessionRecord, sendSessionToTeacher } from '@/services/labTypingSessions'

interface LabSessionPreviewModalProps {
  open: boolean
  onClose: () => void
  session: {
    id?: string
    dateStr: string
    aluno: string
    turma: string
    programa: string
    modulo: string
    licao: string
    wpm: number
    wpmPeak?: number
    accuracy: number
    errors: number
    correctChars: number
    totalChars: number
    durationSeconds: number
    typedText: string
    isPersonalBest?: boolean
    past10Sessions?: TypingSessionRecord[]
  }
}

export function LabSessionPreviewModal({ open, onClose, session }: LabSessionPreviewModalProps) {
  const [copied, setCopied] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [sentSuccess, setSentSuccess] = useState(false)

  // Cálculo de Médias das últimas 10 sessões para comparativo
  const pastSessions = session.past10Sessions || []
  const hasHistory = pastSessions.length > 0
  const avgWpmPast10 = hasHistory
    ? Math.round(pastSessions.reduce((acc, s) => acc + (s.wpm || 0), 0) / pastSessions.length)
    : session.wpm
  const avgAccPast10 = hasHistory
    ? Math.round(pastSessions.reduce((acc, s) => acc + (s.accuracy || 0), 0) / pastSessions.length)
    : session.accuracy

  const wpmDiff = session.wpm - avgWpmPast10
  const accDiff = session.accuracy - avgAccPast10

  const progressPct =
    session.totalChars > 0
      ? Math.min(100, Math.round((session.typedText.length / session.totalChars) * 100))
      : 100

  // Formato do Relatório em Texto ASCII Puro (Idêntico ao print)
  const generateAsciiReport = () => {
    return [
      'RELATÓRIO DE SESSÃO DE DIGITAÇÃO',
      'Portal MudarCurso - Laboratório de Digitação',
      '==========================================',
      '',
      `Data: ${session.dateStr || new Date().toLocaleDateString('pt-BR')}`,
      `Aluno: ${session.aluno || 'aluno@mudarcurso.com.br'}`,
      `Turma: ${session.turma || 'CtOnline'}`,
      `Programa: ${session.programa || 'Textos Inspirados'}`,
      `Módulo: ${session.modulo || 'Manifesto & Movimento'}`,
      `Lição: ${session.licao || 'Manifesto — Por que existimos'}`,
      '',
      'ESTATÍSTICAS',
      '-------------',
      `WPM Líquido: ${session.wpm}`,
      `WPM Pico: ${session.wpmPeak || session.wpm}`,
      `Precisão: ${session.accuracy}%`,
      `Progresso: ${progressPct}%`,
      `Tempo: ${session.durationSeconds}s`,
      `Erros: ${session.errors}`,
      `Caracteres Corretos: ${session.correctChars}/${session.totalChars}`,
      session.isPersonalBest ? 'SELO: 🏆 NOVO RECORDE PESSOAL DE VELOCIDADE!' : '',
      hasHistory
        ? `Comparativo com últimas ${pastSessions.length} sessões: ${wpmDiff >= 0 ? '+' : ''}${wpmDiff} WPM`
        : '',
      '',
      'TEXTO DIGITADO',
      '--------------',
      session.typedText || '(Nenhum texto digitado)',
      '',
      '==========================================',
      'Emitido digitalmente via CtLabs · Portal Comunidade MudarCurso',
    ]
      .filter(Boolean)
      .join('\n')
  }

  // Copiar relatório
  const handleCopy = () => {
    const text = generateAsciiReport()
    navigator.clipboard.writeText(text)
    setCopied(true)
    toast.info('Relatório copiado para a área de transferência!')
    setTimeout(() => setCopied(false), 2000)
  }

  // Exportar TXT
  const handleExportTxt = () => {
    const text = generateAsciiReport()
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `relatorio_digitacao_${session.turma.toLowerCase()}_${Date.now()}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    toast.success('Arquivo TXT do relatório exportado com sucesso!')
  }

  // Enviar ao Professor
  const handleSendToTeacher = async () => {
    setIsSending(true)
    try {
      const mockRecord: TypingSessionRecord = {
        id: session.id || 'sess_' + Date.now(),
        user: '',
        user_name: session.aluno,
        user_email: session.aluno,
        turma: session.turma,
        programa: session.programa,
        modulo: session.modulo,
        licao: session.licao,
        wpm: session.wpm,
        wpm_peak: session.wpmPeak || session.wpm,
        accuracy: session.accuracy,
        errors: session.errors,
        correct_chars: session.correctChars,
        total_chars: session.totalChars,
        duration_seconds: session.durationSeconds,
        completed: true,
        xp_earned: 35,
        created: new Date().toISOString(),
        updated: new Date().toISOString(),
      }

      const res = await sendSessionToTeacher(mockRecord.id, mockRecord)
      if (res.success) {
        setSentSuccess(true)
        toast.success('Relatório enviado com sucesso para a coordenação pedagógica! 🎓', {
          description: 'O professor poderá acompanhar sua evolução no painel da turma.',
        })
      } else {
        toast.error('Não foi possível enviar ao professor: ' + res.error)
      }
    } catch {
      toast.error('Erro de conexão ao enviar ao professor.')
    } finally {
      setIsSending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        className="max-w-2xl bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200 dark:border-neutral-800 shadow-2xl max-h-[92vh] flex flex-col"
        aria-describedby={undefined}
      >
        <DialogHeader className="space-y-1 text-left pb-2 border-b border-neutral-100 dark:border-neutral-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
              <DialogTitle className="text-lg font-black text-neutral-900 dark:text-white">
                Preview da Sessão
              </DialogTitle>
            </div>

            {session.isPersonalBest && (
              <Badge className="bg-amber-500 text-white font-bold gap-1 text-xs">
                <Trophy className="w-3.5 h-3.5" />
                Novo Recorde Pessoal!
              </Badge>
            )}
          </div>
          <p className="text-xs text-neutral-500">
            Visualize o conteúdo que será exportado com branding MudarCurso
          </p>
        </DialogHeader>

        {/* Comparativo de Desempenho com Média das Últimas 10 Sessões */}
        {hasHistory && (
          <div className="p-3.5 rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/40 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-600" />
              <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                Comparativo com a média das últimas {pastSessions.length} sessões:
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span
                className={`font-bold flex items-center gap-1 ${
                  wpmDiff >= 0 ? 'text-emerald-600' : 'text-amber-600'
                }`}
              >
                {wpmDiff >= 0 ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5" />
                )}
                {wpmDiff >= 0 ? `+${wpmDiff}` : wpmDiff} WPM
              </span>

              <span
                className={`font-bold flex items-center gap-1 ${
                  accDiff >= 0 ? 'text-emerald-600' : 'text-amber-600'
                }`}
              >
                {accDiff >= 0 ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5" />
                )}
                {accDiff >= 0 ? `+${accDiff}` : accDiff}% Precisão
              </span>
            </div>
          </div>
        )}

        {/* Caixa do Relatório Formatado Fiel ao Print 2 */}
        <div className="flex-1 my-3 overflow-y-auto rounded-2xl bg-neutral-900 text-neutral-100 p-5 font-mono text-xs leading-relaxed border border-neutral-800 shadow-inner select-all">
          <div className="text-emerald-400 font-bold">RELATÓRIO DE SESSÃO DE DIGITAÇÃO</div>
          <div className="text-neutral-300">Portal MudarCurso - Laboratório de Digitação</div>
          <div className="text-neutral-600">==========================================</div>
          <div className="h-2" />

          <div className="space-y-0.5 text-neutral-300">
            <div>
              <span className="text-neutral-400">Data:</span> {session.dateStr}
            </div>
            <div>
              <span className="text-neutral-400">Aluno:</span> {session.aluno}
            </div>
            <div>
              <span className="text-neutral-400">Turma:</span> {session.turma}
            </div>
            <div>
              <span className="text-neutral-400">Programa:</span> {session.programa}
            </div>
            <div>
              <span className="text-neutral-400">Módulo:</span> {session.modulo}
            </div>
            <div>
              <span className="text-neutral-400">Lição:</span> {session.licao}
            </div>
          </div>

          <div className="h-3" />
          <div className="text-violet-400 font-bold">ESTATÍSTICAS</div>
          <div className="text-neutral-600">-------------</div>

          <div className="space-y-0.5 text-neutral-300">
            <div>
              <span className="text-neutral-400">WPM:</span>{' '}
              <strong className="text-white">{session.wpm}</strong>
            </div>
            <div>
              <span className="text-neutral-400">Precisão:</span>{' '}
              <strong className="text-white">{session.accuracy}%</strong>
            </div>
            <div>
              <span className="text-neutral-400">Progresso:</span>{' '}
              <strong className="text-white">{progressPct}%</strong>
            </div>
            <div>
              <span className="text-neutral-400">Tempo:</span>{' '}
              <strong className="text-white">{session.durationSeconds}s</strong>
            </div>
            <div>
              <span className="text-neutral-400">Erros:</span>{' '}
              <strong className={session.errors > 0 ? 'text-red-400' : 'text-emerald-400'}>
                {session.errors}
              </strong>
            </div>
          </div>

          <div className="h-3" />
          <div className="text-amber-400 font-bold">TEXTO DIGITADO</div>
          <div className="text-neutral-600">--------------</div>
          <div className="text-neutral-300 mt-1 whitespace-pre-wrap break-words">
            {session.typedText || '(Nenhum caractere digitado ainda)'}
          </div>
        </div>

        {/* Ações Inferiores: Exportar TXT, Copiar e Enviar ao Professor */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800 text-xs shrink-0">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportTxt}
              className="rounded-xl h-9 font-bold gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar TXT</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopy}
              className="rounded-xl h-9 font-bold gap-1.5"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copied ? 'Copiado!' : 'Copiar'}</span>
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              disabled={isSending || sentSuccess}
              onClick={handleSendToTeacher}
              className={`rounded-xl h-9 font-bold gap-1.5 ${
                sentSuccess
                  ? 'bg-emerald-600 text-white'
                  : 'bg-violet-600 hover:bg-violet-700 text-white'
              }`}
            >
              {sentSuccess ? <Check className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
              <span>
                {sentSuccess
                  ? 'Enviado ao Professor'
                  : isSending
                    ? 'Enviando...'
                    : 'Enviar ao Professor'}
              </span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="rounded-xl h-9 text-neutral-500"
            >
              Fechar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
export default LabSessionPreviewModal
