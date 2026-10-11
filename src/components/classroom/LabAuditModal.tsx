import React from 'react'
import {
  ShieldCheck,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  X,
  ArrowRight,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { LessonLabAuditResult } from '@/types/community'

export interface LabAuditModalProps {
  open: boolean
  onClose: () => void
  auditResult: LessonLabAuditResult
  onNavigateToField?: (sectionId: string) => void
}

export const LabAuditModal: React.FC<LabAuditModalProps> = ({
  open,
  onClose,
  auditResult,
  onNavigateToField,
}) => {
  if (!open) return null

  const { errors, warnings, issues, total_points, has_checklist, has_prohibited_terms } =
    auditResult

  const passed = errors === 0

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-violet-200 max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden text-neutral-800">
        {/* Cabeçalho */}
        <div className="p-5 border-b border-neutral-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shadow-sm ${
                passed ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'
              }`}
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-neutral-900">
                  Auditoria Pedagógica do Laboratório
                </h3>
                <Badge
                  className={`text-[10px] font-bold ${
                    passed
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                      : 'bg-red-100 text-red-800 border-red-200'
                  }`}
                >
                  {passed ? 'Aprovado ✓' : 'Ajustes Necessários ✕'}
                </Badge>
              </div>
              <p className="text-[11px] text-neutral-500">
                Avaliação de conformidade com os critérios do Método Conectinove e boas práticas.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-700 p-1.5 rounded-lg hover:bg-neutral-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corpo */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {/* Métricas Principais */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 text-center">
              <span className="text-[11px] font-semibold text-neutral-500 block">Pontuação</span>
              <span
                className={`text-base font-black ${
                  total_points === 100 ? 'text-emerald-600' : 'text-amber-600'
                }`}
              >
                {total_points} / 100
              </span>
            </div>

            <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 text-center">
              <span className="text-[11px] font-semibold text-neutral-500 block">
                Erros Críticos
              </span>
              <span
                className={`text-base font-black ${
                  errors === 0 ? 'text-emerald-600' : 'text-red-600'
                }`}
              >
                {errors}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 text-center">
              <span className="text-[11px] font-semibold text-neutral-500 block">Avisos</span>
              <span
                className={`text-base font-black ${
                  warnings === 0 ? 'text-emerald-600' : 'text-amber-600'
                }`}
              >
                {warnings}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 text-center">
              <span className="text-[11px] font-semibold text-neutral-500 block">Checklist</span>
              <span
                className={`text-base font-black ${
                  has_checklist ? 'text-emerald-600' : 'text-amber-600'
                }`}
              >
                {has_checklist ? 'Detectado' : 'Ausente'}
              </span>
            </div>
          </div>

          {/* Banner de Status */}
          <div
            className={`p-3.5 rounded-xl border flex items-start gap-3 ${
              passed
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                : 'bg-red-50/70 border-red-200 text-red-900'
            }`}
          >
            {passed ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            )}
            <div className="text-xs space-y-0.5">
              <p className="font-bold">
                {passed
                  ? 'Laboratório pronto para publicação!'
                  : 'Existem pontos impeditivos antes da publicação.'}
              </p>
              <p className="text-[11px] leading-relaxed opacity-90">
                {passed
                  ? 'Todas as tarefas e campos atendem às exigências pedagógicas. O aluno receberá instruções completas com gabarito.'
                  : 'Corrija os erros listados abaixo na etapa "2. Editar" para liberar a publicação com excelência.'}
              </p>
            </div>
          </div>

          {/* Lista detalhada de apontamentos */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-neutral-800 uppercase tracking-wider">
              Apontamentos e Sugestões Acionáveis ({issues.length})
            </h4>

            {issues.length === 0 ? (
              <div className="p-6 text-center text-xs text-neutral-400 bg-neutral-50 rounded-xl border border-neutral-200">
                Nenhum problema encontrado. Estrutura impecável!
              </div>
            ) : (
              <div className="space-y-2">
                {issues.map((issue, idx) => {
                  const isError = issue.toLowerCase().startsWith('erro')
                  return (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border flex items-start justify-between gap-3 text-xs ${
                        isError
                          ? 'bg-red-50/50 border-red-200 text-red-900'
                          : 'bg-amber-50/50 border-amber-200 text-amber-900'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {isError ? (
                          <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        )}
                        <span className="leading-relaxed font-medium">{issue}</span>
                      </div>

                      {onNavigateToField && (
                        <button
                          type="button"
                          onClick={() => {
                            onNavigateToField('step-2')
                            onClose()
                          }}
                          className="shrink-0 text-[11px] font-bold text-violet-700 hover:text-violet-800 flex items-center gap-1 underline underline-offset-2"
                        >
                          <span>Corrigir</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Rodapé */}
        <div className="p-4 border-t border-neutral-100 bg-neutral-50 flex items-center justify-between">
          <span className="text-[11px] text-neutral-500">
            Termos genéricos ({has_prohibited_terms ? 'detectados' : 'nenhum'})
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="text-xs border-neutral-300"
          >
            Fechar
          </Button>
        </div>
      </div>
    </div>
  )
}
