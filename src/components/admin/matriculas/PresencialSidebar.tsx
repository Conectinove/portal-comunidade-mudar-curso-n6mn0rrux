import React from 'react'
import {
  LayoutDashboard,
  UserPlus,
  Users,
  Calendar,
  DollarSign,
  Briefcase,
  FileText,
  GraduationCap,
  Clock,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Upload,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

export type PresencialNavSection =
  | 'dashboard'
  | 'nova-matricula'
  | 'matriculas-todas'
  | 'matriculas-ativas'
  | 'matriculas-pendentes'
  | 'matriculas-canceladas'
  | 'matriculas-busca'
  | 'importar-alunos'
  | 'turmas-todas'
  | 'turmas-nova'
  | 'turmas-ocupacao'
  | 'turmas-ociosidade'
  | 'turmas-comunicacao'
  | 'turmas-lista'
  | 'horarios-todos'
  | 'horarios-novo'
  | 'horarios-salas'
  | 'horarios-professores'
  | 'financeiro-parcelas'
  | 'financeiro-recebimentos'
  | 'financeiro-inadimplencia'
  | 'financeiro-descontos'
  | 'regras-financeiras'
  | 'fluxo-caixa'
  | 'fluxo-caixa-entradas'
  | 'fluxo-caixa-previsto-recebido'
  | 'portal-vendas'
  | 'contratos'
  | 'pedagogico'
  | 'pedagogico-progresso'
  | 'pedagogico-modulo'
  | 'pedagogico-controle'
  | 'configuracoes'

interface PresencialSidebarProps {
  currentSection: PresencialNavSection
  onSelectSection: (section: PresencialNavSection) => void
  currentWizardStep?: number
  onSelectWizardStep?: (step: number) => void
  isWizardActive: boolean
}

export const WIZARD_STEPS_DEF = [
  { step: 1, id: 'dados', label: 'Dados Pessoais' },
  { step: 2, id: 'endereco', label: 'Endereço' },
  { step: 3, id: 'curso', label: 'Curso' },
  { step: 4, id: 'pagamento', label: 'Pagamento' },
  { step: 5, id: 'contrato', label: 'Contrato' },
  { step: 6, id: 'revisao', label: 'Revisão Final' },
]

export function PresencialSidebar({
  currentSection,
  onSelectSection,
  currentWizardStep = 1,
  onSelectWizardStep,
  isWizardActive,
}: PresencialSidebarProps) {
  const [openNovaMatricula, setOpenNovaMatricula] = React.useState(true)
  const [openMatriculas, setOpenMatriculas] = React.useState(true)
  const [openTurmas, setOpenTurmas] = React.useState(false)
  const [openHorarios, setOpenHorarios] = React.useState(false)
  const [openFinanceiro, setOpenFinanceiro] = React.useState(false)
  const [openPedagogico, setOpenPedagogico] = React.useState(true)

  const isNovaMatriculaActive = isWizardActive || currentSection === 'nova-matricula'

  return (
    <aside className="w-full lg:w-64 shrink-0 rounded-[28px] border border-violet-100 bg-white/80 p-4 shadow-sm backdrop-blur-md dark:border-violet-900/50 dark:bg-card/80">
      <div className="px-3 pb-3 pt-1">
        <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground/80">
          Navegação
        </span>
      </div>

      <nav className="space-y-1.5 text-xs">
        {/* 0. Portal de Vendas (Referência Lovable /matriculas-presenciais?group=portal&view=portal-vendas) */}
        <button
          type="button"
          onClick={() => onSelectSection('portal-vendas')}
          className={cn(
            'flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 font-bold transition-all text-left',
            currentSection === 'portal-vendas'
              ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-sm'
              : 'text-foreground/80 hover:bg-violet-50 hover:text-violet-900 dark:hover:bg-violet-950/40 dark:hover:text-violet-200',
          )}
        >
          <Briefcase className="h-4 w-4 shrink-0 text-violet-500 dark:text-violet-300" />
          <span className="flex-1">Portal de Vendas</span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-violet-100 dark:bg-violet-900/60 text-violet-700 dark:text-violet-300 font-bold">
            Portal
          </span>
        </button>

        {/* 1. Dashboard */}
        <button
          type="button"
          onClick={() => onSelectSection('dashboard')}
          className={cn(
            'flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 font-bold transition-all text-left',
            currentSection === 'dashboard'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'text-foreground/80 hover:bg-violet-50 hover:text-violet-900 dark:hover:bg-violet-950/40 dark:hover:text-violet-200',
          )}
        >
          <LayoutDashboard className="h-4 w-4 shrink-0" />
          <span>Dashboard</span>
        </button>

        {/* 2. Nova Matrícula (com sub-itens do wizard conforme print) */}
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              onSelectSection('nova-matricula')
              setOpenNovaMatricula(true)
            }}
            className={cn(
              'flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 font-bold transition-all text-left',
              isNovaMatriculaActive
                ? 'bg-violet-100/80 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                : 'text-foreground/80 hover:bg-violet-50 hover:text-violet-900 dark:hover:bg-violet-950/40 dark:hover:text-violet-200',
            )}
          >
            <div className="flex items-center gap-3">
              <UserPlus className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" />
              <span className="font-extrabold">Nova Matrícula</span>
            </div>
            <span
              onClick={(e) => {
                e.stopPropagation()
                setOpenNovaMatricula((v) => !v)
              }}
              className="p-0.5 hover:bg-violet-200/50 rounded-lg"
            >
              {openNovaMatricula ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </span>
          </button>

          {openNovaMatricula && (
            <div className="ml-5 space-y-0.5 border-l-2 border-violet-100 pl-3 dark:border-violet-900/40 py-1">
              {WIZARD_STEPS_DEF.map((st) => {
                const isActive = isNovaMatriculaActive && currentWizardStep === st.step
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      onSelectSection('nova-matricula')
                      onSelectWizardStep?.(st.step)
                    }}
                    className={cn(
                      'flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-colors text-left',
                      isActive
                        ? 'bg-violet-600 text-white font-black shadow-xs'
                        : 'text-muted-foreground hover:bg-violet-50 hover:text-violet-700 dark:hover:bg-violet-950/30',
                    )}
                  >
                    <span>{st.label}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* 3. Matrículas (com bolinha vermelha no print) */}
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              onSelectSection('matriculas-todas')
              setOpenMatriculas((v) => !v)
            }}
            className={cn(
              'flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 font-bold transition-all text-left',
              currentSection.startsWith('matriculas-')
                ? 'bg-violet-100/70 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300'
                : 'text-foreground/80 hover:bg-violet-50 hover:text-violet-900 dark:hover:bg-violet-950/40',
            )}
          >
            <div className="flex items-center gap-3">
              <FileText className="h-4 w-4 shrink-0" />
              <span>Matrículas</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-red-500 shadow-xs animate-pulse" />
              <ChevronDown
                className={cn('h-3.5 w-3.5 transition-transform', !openMatriculas && '-rotate-90')}
              />
            </div>
          </button>

          {openMatriculas && (
            <div className="ml-5 space-y-0.5 border-l-2 border-violet-100 pl-3 dark:border-violet-900/40 py-1">
              {[
                { id: 'matriculas-todas', label: 'Todas' },
                { id: 'matriculas-ativas', label: 'Ativas' },
                { id: 'matriculas-pendentes', label: 'Pendentes' },
                { id: 'matriculas-canceladas', label: 'Canceladas' },
                { id: 'matriculas-busca', label: 'Busca Avançada' },
              ].map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onSelectSection(sub.id as PresencialNavSection)}
                  className={cn(
                    'flex w-full items-center rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-colors text-left',
                    currentSection === sub.id
                      ? 'bg-violet-600 text-white font-black'
                      : 'text-muted-foreground hover:bg-violet-50 hover:text-violet-700 dark:hover:bg-violet-950/30',
                  )}
                >
                  {sub.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 4. Importar Alunos */}
        <button
          type="button"
          onClick={() => onSelectSection('importar-alunos')}
          className={cn(
            'flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 font-bold transition-all text-left',
            currentSection === 'importar-alunos'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'text-foreground/80 hover:bg-violet-50 hover:text-violet-900 dark:hover:bg-violet-950/40',
          )}
        >
          <Upload className="h-4 w-4 shrink-0" />
          <span>Importar Alunos</span>
        </button>

        {/* 5. Turmas */}
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              onSelectSection('turmas-todas')
              setOpenTurmas((v) => !v)
            }}
            className={cn(
              'flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 font-bold transition-all text-left',
              currentSection.startsWith('turmas-')
                ? 'bg-violet-100/70 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300'
                : 'text-foreground/80 hover:bg-violet-50 hover:text-violet-900 dark:hover:bg-violet-950/40',
            )}
          >
            <div className="flex items-center gap-3">
              <Users className="h-4 w-4 shrink-0" />
              <span>Turmas</span>
            </div>
            <ChevronDown
              className={cn('h-3.5 w-3.5 transition-transform', !openTurmas && '-rotate-90')}
            />
          </button>

          {openTurmas && (
            <div className="ml-5 space-y-0.5 border-l-2 border-violet-100 pl-3 dark:border-violet-900/40 py-1">
              {[
                { id: 'turmas-todas', label: 'Todas' },
                { id: 'turmas-nova', label: 'Nova' },
                { id: 'turmas-ocupacao', label: 'Ocupação' },
                { id: 'turmas-ociosidade', label: 'Ociosidade' },
                { id: 'turmas-comunicacao', label: 'Comunicação' },
                { id: 'turmas-lista', label: 'Lista de Alunos' },
              ].map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onSelectSection(sub.id as PresencialNavSection)}
                  className={cn(
                    'flex w-full items-center rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-colors text-left',
                    currentSection === sub.id
                      ? 'bg-violet-600 text-white font-black'
                      : 'text-muted-foreground hover:bg-violet-50 hover:text-violet-700 dark:hover:bg-violet-950/30',
                  )}
                >
                  {sub.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 6. Horários */}
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              onSelectSection('horarios-todos')
              setOpenHorarios((v) => !v)
            }}
            className={cn(
              'flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 font-bold transition-all text-left',
              currentSection.startsWith('horarios-')
                ? 'bg-violet-100/70 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300'
                : 'text-foreground/80 hover:bg-violet-50 hover:text-violet-900 dark:hover:bg-violet-950/40',
            )}
          >
            <div className="flex items-center gap-3">
              <Clock className="h-4 w-4 shrink-0" />
              <span>Horários</span>
            </div>
            <ChevronDown
              className={cn('h-3.5 w-3.5 transition-transform', !openHorarios && '-rotate-90')}
            />
          </button>

          {openHorarios && (
            <div className="ml-5 space-y-0.5 border-l-2 border-violet-100 pl-3 dark:border-violet-900/40 py-1">
              {[
                { id: 'horarios-todos', label: 'Todos' },
                { id: 'horarios-novo', label: 'Novo' },
                { id: 'horarios-salas', label: 'Salas' },
                { id: 'horarios-professores', label: 'Professores' },
              ].map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onSelectSection(sub.id as PresencialNavSection)}
                  className={cn(
                    'flex w-full items-center rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-colors text-left',
                    currentSection === sub.id
                      ? 'bg-violet-600 text-white font-black'
                      : 'text-muted-foreground hover:bg-violet-50 hover:text-violet-700 dark:hover:bg-violet-950/30',
                  )}
                >
                  {sub.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 7. Financeiro */}
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              onSelectSection('financeiro-parcelas')
              setOpenFinanceiro((v) => !v)
            }}
            className={cn(
              'flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 font-bold transition-all text-left',
              currentSection.startsWith('financeiro-')
                ? 'bg-violet-100/70 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300'
                : 'text-foreground/80 hover:bg-violet-50 hover:text-violet-900 dark:hover:bg-violet-950/40',
            )}
          >
            <div className="flex items-center gap-3">
              <DollarSign className="h-4 w-4 shrink-0" />
              <span>Financeiro</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-pink-500 shadow-xs animate-pulse" />
              <ChevronDown
                className={cn('h-3.5 w-3.5 transition-transform', !openFinanceiro && '-rotate-90')}
              />
            </div>
          </button>

          {openFinanceiro && (
            <div className="ml-5 space-y-0.5 border-l-2 border-violet-100 pl-3 dark:border-violet-900/40 py-1">
              {[
                { id: 'financeiro-parcelas', label: 'Parcelas' },
                { id: 'financeiro-recebimentos', label: 'Recebimentos' },
                { id: 'financeiro-inadimplencia', label: 'Inadimplência' },
                { id: 'financeiro-descontos', label: 'Descontos e Bolsas' },
                { id: 'regras-financeiras', label: 'Regras Financeiras' },
              ].map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onSelectSection(sub.id as PresencialNavSection)}
                  className={cn(
                    'flex w-full items-center rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-colors text-left',
                    currentSection === sub.id
                      ? 'bg-violet-600 text-white font-black'
                      : 'text-muted-foreground hover:bg-violet-50 hover:text-violet-700 dark:hover:bg-violet-950/30',
                  )}
                >
                  {sub.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 8. Fluxo de Caixa (com sub-itens: Entradas, Previsto x Recebido conforme a Captura 3) */}
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onSelectSection('fluxo-caixa')}
            className={cn(
              'flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 font-bold transition-all text-left',
              currentSection.startsWith('fluxo-caixa')
                ? 'bg-violet-100/70 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300'
                : 'text-foreground/80 hover:bg-violet-50 hover:text-violet-900 dark:hover:bg-violet-950/40',
            )}
          >
            <div className="flex items-center gap-3">
              <Briefcase className="h-4 w-4 shrink-0" />
              <span>Fluxo de Caixa</span>
            </div>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>

          <div className="ml-5 space-y-0.5 border-l-2 border-violet-100 pl-3 dark:border-violet-900/40 py-1">
            {[
              { id: 'fluxo-caixa-entradas', label: 'Entradas' },
              { id: 'fluxo-caixa-previsto-recebido', label: 'Previsto x Recebido' },
            ].map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => onSelectSection(sub.id as PresencialNavSection)}
                className={cn(
                  'flex w-full items-center rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-colors text-left',
                  currentSection === sub.id
                    ? 'bg-violet-600 text-white font-black'
                    : 'text-muted-foreground hover:bg-violet-50 hover:text-violet-700 dark:hover:bg-violet-950/30',
                )}
              >
                {sub.label}
              </button>
            ))}
          </div>
        </div>

        {/* 9. Contratos */}
        <button
          type="button"
          onClick={() => onSelectSection('contratos')}
          className={cn(
            'flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 font-bold transition-all text-left',
            currentSection === 'contratos'
              ? 'bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-sm'
              : 'text-foreground/80 hover:bg-violet-50 hover:text-violet-900 dark:hover:bg-violet-950/40',
          )}
        >
          <div className="flex items-center gap-3">
            <FileText className="h-4 w-4 shrink-0" />
            <span>Contratos</span>
          </div>
          <span className="h-2 w-2 rounded-full bg-purple-500 shadow-xs animate-pulse" />
        </button>

        {/* 10. Configurações / Regras Financeiras */}
        <button
          type="button"
          onClick={() => onSelectSection('regras-financeiras')}
          className={cn(
            'flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 font-bold transition-all text-left',
            currentSection === 'regras-financeiras' || currentSection === 'configuracoes'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'text-foreground/80 hover:bg-violet-50 hover:text-violet-900 dark:hover:bg-violet-950/40',
          )}
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>Configurações</span>
        </button>

        {/* 11. Pedagógico */}
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              onSelectSection('pedagogico')
              setOpenPedagogico((v) => !v)
            }}
            className={cn(
              'flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 font-bold transition-all text-left',
              currentSection.startsWith('pedagogico')
                ? 'bg-violet-600 text-white shadow-sm'
                : 'text-foreground/80 hover:bg-violet-50 hover:text-violet-900 dark:hover:bg-violet-950/40',
            )}
          >
            <div className="flex items-center gap-3">
              <GraduationCap className="h-4 w-4 shrink-0" />
              <span>Pedagógico</span>
            </div>
            <ChevronDown
              className={cn('h-3.5 w-3.5 transition-transform', !openPedagogico && '-rotate-90')}
            />
          </button>

          {openPedagogico && (
            <div className="ml-5 space-y-0.5 border-l-2 border-violet-100 pl-3 dark:border-violet-900/40 py-1">
              {[
                { id: 'pedagogico-progresso', label: 'Progresso dos Alunos' },
                { id: 'pedagogico-modulo', label: 'Módulo & Evasão' },
                { id: 'pedagogico-controle', label: 'Controle Avançado' },
              ].map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onSelectSection(sub.id as PresencialNavSection)}
                  className={cn(
                    'flex w-full items-center rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-colors text-left',
                    currentSection === sub.id
                      ? 'bg-violet-600 text-white font-black'
                      : 'text-muted-foreground hover:bg-violet-50 hover:text-violet-700 dark:hover:bg-violet-950/30',
                  )}
                >
                  {sub.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </nav>
    </aside>
  )
}
