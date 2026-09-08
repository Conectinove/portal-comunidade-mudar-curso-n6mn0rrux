import React, { useEffect, useState } from 'react'
import {
  GraduationCap,
  Sparkles,
  Users,
  FileText,
  Clock,
  DollarSign,
  AlertCircle,
  TrendingUp,
} from 'lucide-react'
import { Surface } from '@/components/community/CommunityUI'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PresencialSidebar, type PresencialNavSection, WIZARD_STEPS_DEF } from './PresencialSidebar'
import { WizardProgressBar } from './WizardProgressBar'
import { NovaMatriculaWizard } from './NovaMatriculaWizard'
import { ListaMatriculas } from './ListaMatriculas'
import { FluxoCaixaTab } from './FluxoCaixaTab'
import { ImportarAlunosTab } from './ImportarAlunosTab'
import { ContratosTab } from './ContratosTab'
import { ModuloFinanceiroTab } from './ModuloFinanceiroTab'
import { ModuloPedagogicoIntegrado } from './ModuloPedagogicoTab'
import { toast } from 'sonner'
import {
  listCourses,
  listCourseClasses,
  listEnrollments,
  getCheckoutSettings,
  updateEnrollmentPaymentStatus,
  deleteEnrollment,
} from '@/services/community'
import type {
  CourseRecord,
  CourseClassRecord,
  EnrollmentRecord,
  CheckoutSettingsRecord,
  PresencialEnrollmentResponse,
} from '@/types/community'

interface AdminMatriculasTabProps {
  onNavigateToCheckoutEdit?: () => void
}

export function AdminMatriculasTab({ onNavigateToCheckoutEdit }: AdminMatriculasTabProps) {
  // Navigation State
  const [currentSection, setCurrentSection] = useState<PresencialNavSection>('nova-matricula')
  const [wizardStep, setWizardStep] = useState<number>(1)

  // Data State
  const [loading, setLoading] = useState(true)
  const [courses, setCourses] = useState<CourseRecord[]>([])
  const [classes, setClasses] = useState<CourseClassRecord[]>([])
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([])
  const [checkoutConfig, setCheckoutConfig] = useState<CheckoutSettingsRecord | null>(null)

  // Carregar Dados
  const loadData = async () => {
    try {
      setLoading(true)
      const [crs, cls, enrs, cSett] = await Promise.all([
        listCourses().catch(() => []),
        listCourseClasses().catch(() => []),
        listEnrollments().catch(() => []),
        getCheckoutSettings('matricula-presencial').catch(() => null),
      ])
      setCourses(crs)
      setClasses(cls)
      setEnrollments(enrs)
      setCheckoutConfig(cSett)
    } catch (err) {
      console.error('Erro ao carregar dados de matrículas:', err)
      toast.error('Erro ao carregar dados de matrículas presenciais.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Ações de Matrículas
  const handleToggleStatus = async (enr: EnrollmentRecord) => {
    const nextStatus =
      enr.payment_status === 'paga'
        ? 'pendente'
        : enr.payment_status === 'pendente'
          ? 'cancelada'
          : 'paga'
    try {
      await updateEnrollmentPaymentStatus(enr.id, nextStatus)
      setEnrollments((prev) =>
        prev.map((item) => (item.id === enr.id ? { ...item, payment_status: nextStatus } : item)),
      )
      toast.success(`Status da matrícula alterado para ${nextStatus.toUpperCase()}`)
    } catch {
      toast.error('Erro ao alterar status da matrícula.')
    }
  }

  const handleDeleteEnrollment = async (enrollmentId: string) => {
    if (!window.confirm('Tem certeza que deseja excluir esta matrícula?')) return
    try {
      await deleteEnrollment(enrollmentId)
      setEnrollments((prev) => prev.filter((item) => item.id !== enrollmentId))
      toast.success('Matrícula removida com sucesso.')
    } catch {
      toast.error('Erro ao excluir matrícula.')
    }
  }

  const handleEnrollmentCreated = (res: PresencialEnrollmentResponse) => {
    loadData()
  }

  const isWizardActive = currentSection === 'nova-matricula'

  // Breadcrumb Title conforme Print
  // Matrículas Presenciais > Nova Matrícula > Dados Pessoais
  const currentStepDef = WIZARD_STEPS_DEF.find((s) => s.step === wizardStep)
  const currentStepTitle = currentStepDef ? currentStepDef.label : 'Dados Pessoais'

  // Métricas do Dashboard
  const totalMatriculas = enrollments.length
  const totalAtivas = enrollments.filter((e) => e.payment_status === 'paga').length
  const totalReceita = enrollments
    .filter((e) => e.payment_status === 'paga')
    .reduce((acc, curr) => acc + (curr.amount || 0), 0)

  return (
    <div className="space-y-6">
      {/* Header com Ícone e Breadcrumb conforme o Print 3 */}
      <div className="rounded-3xl border border-violet-100/80 bg-white/70 p-5 shadow-xs backdrop-blur-md dark:border-violet-900/40 dark:bg-card/70">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500 to-violet-600 text-white shadow-xs">
            <GraduationCap className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-xl font-black tracking-tight text-foreground">
              Matrículas Presenciais
            </h2>
            <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground mt-0.5">
              <span>Matrículas Presenciais</span>
              <span>›</span>
              <span className="text-violet-700 dark:text-violet-300">
                {isWizardActive ? 'Nova Matrícula' : 'Painel de Controle'}
              </span>
              {isWizardActive && (
                <>
                  <span>›</span>
                  <span className="text-foreground font-black">{currentStepTitle}</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Grid Principal: Sidebar + Conteúdo */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Sidebar com estilo exato dos prints anexados */}
        <PresencialSidebar
          currentSection={currentSection}
          onSelectSection={(sec) => setCurrentSection(sec)}
          currentWizardStep={wizardStep}
          onSelectWizardStep={(step) => {
            setCurrentSection('nova-matricula')
            setWizardStep(step)
          }}
          isWizardActive={isWizardActive}
        />

        {/* Área Central de Conteúdo */}
        <main className="flex-1 w-full space-y-6 min-w-0">
          {/* Se estiver no Wizard (Nova Matrícula) */}
          {isWizardActive && (
            <div className="space-y-6">
              {/* Barra de Progresso com ícones circulares */}
              <WizardProgressBar
                currentStep={wizardStep}
                onStepClick={(step) => setWizardStep(step)}
              />

              {/* Wizard Form */}
              <NovaMatriculaWizard
                currentStep={wizardStep}
                onStepChange={(step) => setWizardStep(step)}
                courses={courses}
                classes={classes}
                checkoutConfig={checkoutConfig}
                onEnrollmentCreated={handleEnrollmentCreated}
                onOpenAdvancedEdit={() => onNavigateToCheckoutEdit?.()}
              />
            </div>
          )}

          {/* Seção Dashboard das Matrículas */}
          {currentSection === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Surface className="p-5 flex items-center gap-4">
                  <div className="p-3 rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                    <Users className="h-6 w-6" />
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground font-bold">
                      Total Matrículas
                    </span>
                    <strong className="text-2xl font-black block">{totalMatriculas}</strong>
                  </div>
                </Surface>

                <Surface className="p-5 flex items-center gap-4">
                  <div className="p-3 rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <TrendingUp className="h-6 w-6" />
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground font-bold">
                      Matrículas Ativas
                    </span>
                    <strong className="text-2xl font-black block text-emerald-600">
                      {totalAtivas}
                    </strong>
                  </div>
                </Surface>

                <Surface className="p-5 flex items-center gap-4">
                  <div className="p-3 rounded-2xl bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                    <DollarSign className="h-6 w-6" />
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground font-bold">
                      Receita Confirmada
                    </span>
                    <strong className="text-2xl font-black block text-purple-700 dark:text-purple-300">
                      R$ {totalReceita.toFixed(2).replace('.', ',')}
                    </strong>
                  </div>
                </Surface>
              </div>

              {/* Tabela Rápida */}
              <ListaMatriculas
                enrollments={enrollments}
                statusFilter="todas"
                onStatusFilterChange={() => {}}
                onToggleStatus={handleToggleStatus}
                onDeleteEnrollment={handleDeleteEnrollment}
                onNovaMatriculaClick={() => {
                  setCurrentSection('nova-matricula')
                  setWizardStep(1)
                }}
              />
            </div>
          )}

          {/* Seção Lista de Matrículas (Todas / Ativas / Pendentes / Canceladas) */}
          {currentSection.startsWith('matriculas-') && (
            <ListaMatriculas
              enrollments={enrollments}
              statusFilter={
                currentSection === 'matriculas-ativas'
                  ? 'ativas'
                  : currentSection === 'matriculas-pendentes'
                    ? 'pendentes'
                    : currentSection === 'matriculas-canceladas'
                      ? 'canceladas'
                      : 'todas'
              }
              onStatusFilterChange={(st) =>
                setCurrentSection(
                  st === 'todas'
                    ? 'matriculas-todas'
                    : st === 'ativas'
                      ? 'matriculas-ativas'
                      : st === 'pendentes'
                        ? 'matriculas-pendentes'
                        : 'matriculas-canceladas',
                )
              }
              onToggleStatus={handleToggleStatus}
              onDeleteEnrollment={handleDeleteEnrollment}
              onNovaMatriculaClick={() => {
                setCurrentSection('nova-matricula')
                setWizardStep(1)
              }}
            />
          )}

          {/* Seção Importar Alunos (CSV em Lote) */}
          {currentSection === 'importar-alunos' && <ImportarAlunosTab />}

          {/* Seção Fluxo de Caixa */}
          {currentSection === 'fluxo-caixa' && <FluxoCaixaTab />}

          {/* Seções de Fluxo de Caixa vinculadas (Entradas / Previsto x Recebido) */}
          {currentSection === 'fluxo-caixa-entradas' && (
            <ModuloFinanceiroTab initialSubTab="fluxo-caixa" subSectionFilter="entradas" />
          )}

          {currentSection === 'fluxo-caixa-previsto-recebido' && (
            <ModuloFinanceiroTab initialSubTab="fluxo-caixa" subSectionFilter="previsto-recebido" />
          )}

          {/* Módulo de Contratos (4 abas: Modelos, Editor, Configurações, Assinatura + Lista + Modal Detalhes) */}
          {currentSection === 'contratos' && <ContratosTab />}

          {/* Módulo Financeiro e suas sub-rotas da sidebar */}
          {currentSection === 'financeiro-parcelas' && (
            <ModuloFinanceiroTab initialSubTab="cobrancas" subSectionFilter="parcelas" />
          )}

          {currentSection === 'financeiro-recebimentos' && (
            <ModuloFinanceiroTab initialSubTab="historico" subSectionFilter="recebimentos" />
          )}

          {currentSection === 'financeiro-inadimplencia' && (
            <ModuloFinanceiroTab initialSubTab="cobrancas" subSectionFilter="inadimplencia" />
          )}

          {currentSection === 'financeiro-descontos' && (
            <ModuloFinanceiroTab initialSubTab="cobrancas" subSectionFilter="descontos" />
          )}

          {/* Seção Pedagógico e Sub-Rotas fiéis aos screenshots */}
          {(currentSection === 'pedagogico' ||
            currentSection === 'pedagogico-progresso' ||
            currentSection === 'pedagogico-modulo' ||
            currentSection === 'pedagogico-controle') && (
            <ModuloPedagogicoIntegrado
              enrollments={enrollments}
              courses={courses}
              classes={classes}
            />
          )}

          {/* Seções Auxiliares (Turmas, Horários) */}
          {(currentSection.startsWith('turmas-') || currentSection.startsWith('horarios-')) && (
            <Surface className="p-8 text-center space-y-4 max-w-xl mx-auto">
              <div className="h-12 w-12 rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 mx-auto flex items-center justify-center">
                <Clock className="h-6 w-6" />
              </div>
              <h3 className="text-base font-black">
                Módulo Presencial Integrado: {currentSection.toUpperCase()}
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Este módulo do painel administrativo está integrado às turmas e contratos emitidos.
                As matrículas geradas no fluxo presencial e as importações já alimentam o Fluxo de
                Caixa, as Turmas e o Pedagógico em tempo real.
              </p>
              <div className="flex justify-center gap-3 pt-2">
                <Button
                  type="button"
                  onClick={() => {
                    setCurrentSection('pedagogico')
                  }}
                  className="gradient-button rounded-2xl text-xs font-black"
                >
                  Abrir Módulo Pedagógico
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCurrentSection('fluxo-caixa')}
                  className="rounded-2xl text-xs font-bold"
                >
                  Abrir Fluxo de Caixa
                </Button>
              </div>
            </Surface>
          )}
        </main>
      </div>
    </div>
  )
}
