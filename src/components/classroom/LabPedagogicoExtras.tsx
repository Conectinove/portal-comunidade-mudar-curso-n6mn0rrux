// src/components/classroom/LabPedagogicoExtras.tsx
// Seções pedagógicas extras do painel Admin Master do Laboratório Prático:
// Sistema de Avaliação, Trilha de Aprendizagem e Metodologia Ativa.
import { Percent, ClipboardCheck, Award, Route, Sparkles } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { LabAvaliacaoConfig, LabTrilhaConfig, LabMetodologiaConfig } from '@/services/labConfig'

interface LabPedagogicoExtrasProps {
  avaliacao: LabAvaliacaoConfig
  trilha: LabTrilhaConfig
  metodologia: LabMetodologiaConfig
  onUpdate: (patch: {
    avaliacao?: Partial<LabAvaliacaoConfig>
    trilha?: Partial<LabTrilhaConfig>
    metodologia?: Partial<LabMetodologiaConfig>
  }) => void
}

/** Linha padrão de toggle com título + descrição (padrão clean do portal). */
function ToggleRow({
  title,
  description,
  checked,
  onCheckedChange,
}: {
  title: string
  description: string
  checked: boolean
  onCheckedChange: (val: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-800">
      <div className="space-y-0.5">
        <Label className="text-xs font-bold cursor-pointer">{title}</Label>
        <p className="text-[11px] text-neutral-500">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  )
}

/** Cartão de seção padrão do painel (bordas violeta suaves, clean). */
function SectionCard({
  icon,
  title,
  subtitle,
  children,
}: {
  icon: React.ReactNode
  title: string
  subtitle: string
  children: React.ReactNode
}) {
  return (
    <div className="border border-violet-100 dark:border-violet-900/40 rounded-2xl p-6 bg-white dark:bg-neutral-900/60 shadow-sm space-y-4">
      <div>
        <h3 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
          {icon} {title}
        </h3>
        <p className="text-xs text-neutral-500 mt-0.5">{subtitle}</p>
      </div>
      {children}
    </div>
  )
}

export function LabPedagogicoExtras({
  avaliacao,
  trilha,
  metodologia,
  onUpdate,
}: LabPedagogicoExtrasProps) {
  const updAval = (patch: Partial<LabAvaliacaoConfig>) => onUpdate({ avaliacao: patch })
  const updTrilha = (patch: Partial<LabTrilhaConfig>) => onUpdate({ trilha: patch })
  const updMet = (patch: Partial<LabMetodologiaConfig>) => onUpdate({ metodologia: patch })

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-150">
      {/* ============ SISTEMA DE AVALIAÇÃO ============ */}
      <SectionCard
        icon={<Percent className="w-5 h-5 text-violet-600" />}
        title="Sistema de Avaliação"
        subtitle="Regras de aprovação, notas e progresso"
      >
        {/* Bloco: Sistema de Notas */}
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-4">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-violet-600" />
            <h4 className="text-xs font-bold uppercase tracking-wide text-neutral-700 dark:text-neutral-300">
              Sistema de Notas
            </h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Sistema de Notas</Label>
              <Select
                value={avaliacao.grading_system}
                onValueChange={(val: any) => updAval({ grading_system: val })}
              >
                <SelectTrigger className="text-xs h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentual">Percentual (0-100%)</SelectItem>
                  <SelectItem value="notas_0_10">Notas (0-10)</SelectItem>
                  <SelectItem value="letras_af">Letras (A-F)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Nota Mínima (70%)</Label>
              <Input
                type="number"
                min={0}
                max={100}
                value={avaliacao.min_grade}
                onChange={(e) => updAval({ min_grade: Number(e.target.value) })}
                className="text-xs h-10"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Tentativas em Quizzes</Label>
              <Input
                type="number"
                min={1}
                max={99}
                value={avaliacao.quiz_attempts}
                onChange={(e) => updAval({ quiz_attempts: Number(e.target.value) })}
                className="text-xs h-10"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Tempo Limite Quiz (min)</Label>
              <Input
                type="number"
                min={1}
                max={600}
                value={avaliacao.quiz_time_limit}
                onChange={(e) => updAval({ quiz_time_limit: Number(e.target.value) })}
                className="text-xs h-10"
              />
            </div>
          </div>

          {/* Frequência & Presença */}
          <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800">
            <div className="flex items-center gap-2 mb-3">
              <ClipboardCheck className="w-4 h-4 text-violet-600" />
              <h4 className="text-xs font-bold uppercase tracking-wide text-neutral-700 dark:text-neutral-300">
                Frequência &amp; Presença
              </h4>
              <span className="text-[11px] text-neutral-500">Controle de participação</span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <ToggleRow
                title="Frequência Obrigatória"
                description="Exigir presença mínima para aprovação"
                checked={avaliacao.attendance_required}
                onCheckedChange={(val) => updAval({ attendance_required: val })}
              />
              <div className="flex items-start gap-3 p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-800">
                <div className="space-y-1.5 flex-1">
                  <Label className="text-xs font-bold">Presença Mínima (75%)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={avaliacao.min_attendance}
                    onChange={(e) => updAval({ min_attendance: Number(e.target.value) })}
                    className="text-xs h-10"
                    disabled={!avaliacao.attendance_required}
                  />
                  <p className="text-[11px] text-neutral-500">
                    Percentual de presença exigido quando a frequência é obrigatória.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bloco: Certificação Automática */}
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-4">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-violet-600" />
            <h4 className="text-xs font-bold uppercase tracking-wide text-neutral-700 dark:text-neutral-300">
              Certificação Automática
            </h4>
            <span className="text-[11px] text-neutral-500">Regras para emissão automática</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <ToggleRow
              title="Emissão Automática"
              description="Gerar certificado ao atingir critérios mínimos"
              checked={avaliacao.auto_certificate}
              onCheckedChange={(val) => updAval({ auto_certificate: val })}
            />
            <div className="flex items-start gap-3 p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-800">
              <div className="space-y-1.5 flex-1">
                <Label className="text-xs font-bold">Progresso Mínimo (100%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={avaliacao.min_progress}
                  onChange={(e) => updAval({ min_progress: Number(e.target.value) })}
                  className="text-xs h-10"
                  disabled={!avaliacao.auto_certificate}
                />
              </div>
            </div>
          </div>
        </div>
      </SectionCard>

      {/* ============ TRILHA DE APRENDIZAGEM ============ */}
      <SectionCard
        icon={<Route className="w-5 h-5 text-violet-600" />}
        title="Trilha de Aprendizagem"
        subtitle="Controle do fluxo de conteúdo"
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <ToggleRow
            title="Módulos Sequenciais"
            description="Completar módulo anterior para avançar"
            checked={trilha.sequential_modules}
            onCheckedChange={(val) => updTrilha({ sequential_modules: val })}
          />
          <ToggleRow
            title="Pré-requisitos"
            description="Cursos podem exigir conclusão de outros"
            checked={trilha.prerequisites}
            onCheckedChange={(val) => updTrilha({ prerequisites: val })}
          />
          <ToggleRow
            title="Liberação Gradual (Drip)"
            description="Liberar conteúdo ao longo do tempo"
            checked={trilha.drip_content}
            onCheckedChange={(val) => updTrilha({ drip_content: val })}
          />
        </div>
      </SectionCard>

      {/* ============ METODOLOGIA ATIVA ============ */}
      <SectionCard
        icon={<Sparkles className="w-5 h-5 text-violet-600" />}
        title="Metodologia Ativa"
        subtitle="Ferramentas avançadas de ensino"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <ToggleRow
            title="Trilhas de Competência"
            description="Mapear habilidades e sugerir trilhas"
            checked={metodologia.competency_tracks}
            onCheckedChange={(val) => updMet({ competency_tracks: val })}
          />
          <ToggleRow
            title="Mapeamento de Skills"
            description="Identificar lacunas e recomendar conteúdo"
            checked={metodologia.skill_mapping}
            onCheckedChange={(val) => updMet({ skill_mapping: val })}
          />
          <ToggleRow
            title="Revisão por Pares"
            description="Alunos avaliam projetos uns dos outros"
            checked={metodologia.peer_review}
            onCheckedChange={(val) => updMet({ peer_review: val })}
          />
          <ToggleRow
            title="Laboratórios"
            description="Exercícios práticos e simulações"
            checked={metodologia.laboratories}
            onCheckedChange={(val) => updMet({ laboratories: val })}
          />
        </div>
      </SectionCard>
    </div>
  )
}
