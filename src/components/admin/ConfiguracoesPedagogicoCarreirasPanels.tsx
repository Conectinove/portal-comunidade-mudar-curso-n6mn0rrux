import { GraduationCap, Plus, Trash2, Wallet, Briefcase, Mail, ExternalLink } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  AdminSectionPanel,
  ToggleRow,
  TextField,
  SelectField,
} from '@/components/admin/ConfiguracoesCorePanels'
import type { AdminSectionState } from '@/lib/adminSettingsClient'

/* ===================================================================== */
/* Pedagógico — regras de progressão, prazos e certificação              */
/* ===================================================================== */

function GroupCard({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-3 rounded-2xl border border-violet-100 bg-violet-50/40 p-4 dark:border-violet-900/40 dark:bg-violet-950/20">
      <div>
        <h3 className="text-xs font-black text-foreground">{title}</h3>
        <p className="text-[11px] text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  )
}

export function PedagogicoPanel() {
  return (
    <AdminSectionPanel
      settingsKey="pedagogico"
      title="Pedagógico"
      description="Regras de progressão, prazos, certificação e sequência das trilhas."
      icon={GraduationCap}
    >
      {(state, patch) => (
        <div className="space-y-5">
          <GroupCard
            title="Regras de progressão"
            description="Critérios mínimos para o aluno avançar e receber o certificado."
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <TextField
                label="% mínima de presença (%)"
                type="number"
                value={state.pd_presenca_minima || '75'}
                onChange={(v) => patch({ pd_presenca_minima: v })}
              />
              <TextField
                label="% de aproveitamento (%)"
                type="number"
                value={state.pd_aproveitamento_minimo || '70'}
                onChange={(v) => patch({ pd_aproveitamento_minimo: v })}
              />
              <TextField
                label="Nota mínima (0 a 10)"
                type="number"
                value={state.pd_nota_minima || '6'}
                onChange={(v) => patch({ pd_nota_minima: v })}
              />
            </div>
          </GroupCard>

          <GroupCard
            title="Política de prazos"
            description="Por quanto tempo o aluno acessa o curso e qual a tolerância de atraso."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Prazo de acesso ao curso (meses)"
                type="number"
                value={state.pd_prazo_acesso_meses || '12'}
                onChange={(v) => patch({ pd_prazo_acesso_meses: v })}
              />
              <TextField
                label="Tolerância de atraso em atividades (dias)"
                type="number"
                value={state.pd_tolerancia_atraso_dias || '7'}
                onChange={(v) => patch({ pd_tolerancia_atraso_dias: v })}
              />
            </div>
          </GroupCard>

          <GroupCard
            title="Regras de certificação"
            description="Emissão automática e texto padrão impresso no certificado."
          >
            <ToggleRow
              label="Emitir certificado automaticamente ao concluir 100%"
              hint="Ao finalizar todas as aulas, o certificado é gerado sem aprovação manual."
              checked={Boolean(state.pd_certificado_automatico)}
              onChange={(v) => patch({ pd_certificado_automatico: v })}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Carga horária padrão (horas)"
                type="number"
                value={state.pd_certificado_carga_horaria || '40'}
                onChange={(v) => patch({ pd_certificado_carga_horaria: v })}
              />
              <TextField
                label="Texto do certificado (template)"
                value={state.pd_certificado_texto || ''}
                onChange={(v) => patch({ pd_certificado_texto: v })}
                placeholder="Certificamos que {aluno} concluiu o curso {curso}…"
              />
            </div>
          </GroupCard>

          <ToggleRow
            label="Permitir pular aulas (liberar sequência livre)"
            hint="Desligado, o aluno precisa concluir cada aula para desbloquear a seguinte."
            checked={Boolean(state.pd_permitir_pular_aulas)}
            onChange={(v) => patch({ pd_permitir_pular_aulas: v })}
          />
        </div>
      )}
    </AdminSectionPanel>
  )
}

/* ===================================================================== */
/* Carreiras & Vagas — área de oportunidades do portal                   */
/* ===================================================================== */

export function CarreirasPanel() {
  return (
    <AdminSectionPanel
      settingsKey="carreiras"
      title="Carreiras & Vagas"
      description="Vagas, parceiros e oportunidades publicadas no portal."
      icon={Wallet}
    >
      {(state, patch) => (
        <div className="space-y-5">
          <GroupCard
            title="Área de vagas"
            description="Ativa a seção de Carreiras & Vagas no menu do portal."
          >
            <ToggleRow
              label="Exibir seção de vagas no portal"
              hint="Desligado, a área de carreiras fica oculta para os alunos."
              checked={Boolean(state.ca_secao_ativa)}
              onChange={(v) => patch({ ca_secao_ativa: v })}
            />
            <ToggleRow
              label="Moderar vagas antes de publicar"
              hint="Cada vaga só aparece no portal após aprovação de um administrador."
              checked={Boolean(state.ca_moderacao_previa)}
              onChange={(v) => patch({ ca_moderacao_previa: v })}
            />
          </GroupCard>

          <GroupCard
            title="Parceiros que publicam vagas"
            description="Empresas parceiras com link para a página de carreiras."
          >
            <div className="space-y-2">
              {(Array.isArray(state.ca_parceiros) ? state.ca_parceiros : []).map((p, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 rounded-xl border border-violet-100 bg-background px-3 py-2 dark:border-violet-900/40"
                >
                  <Briefcase className="h-4 w-4 shrink-0 text-violet-500" />
                  <input
                    value={p.nome || ''}
                    onChange={(e) => {
                      const arr = [...(state.ca_parceiros || [])]
                      arr[i] = { ...arr[i], nome: e.target.value }
                      patch({ ca_parceiros: arr })
                    }}
                    placeholder="Nome da empresa"
                    className="min-w-0 flex-1 bg-transparent text-xs font-bold text-foreground outline-none"
                  />
                  <input
                    value={p.url || ''}
                    onChange={(e) => {
                      const arr = [...state.ca_parceiros]
                      arr[i] = { ...arr[i], url: e.target.value }
                      patch({ ca_parceiros: arr })
                    }}
                    placeholder="https://empresa.com/careers"
                    className="min-w-0 flex-1 bg-transparent text-xs text-muted-foreground outline-none"
                  />
                  <button
                    type="button"
                    aria-label={`Remover parceiro ${p.nome || i + 1}`}
                    onClick={() =>
                      patch({
                        ca_parceiros: (state.ca_parceiros || []).filter((_, j) => j !== i),
                      })
                    }
                    className="shrink-0 rounded-lg p-1 text-muted-foreground transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                onClick={() =>
                  patch({
                    ca_parceiros: [...(state.ca_parceiros || []), { nome: '', url: '' }],
                  })
                }
                className="h-8 gap-1.5 rounded-xl bg-violet-600 text-[11px] font-bold text-white hover:bg-violet-700"
              >
                <Plus className="h-3.5 w-3.5" /> Adicionar parceiro
              </Button>
            </div>
          </GroupCard>

          <GroupCard
            title="Campos padrão de uma vaga"
            description="Valores sugeridos no formulário de publicação de vagas."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Título padrão"
                value={state.ca_vaga_titulo_padrao || ''}
                onChange={(v) => patch({ ca_vaga_titulo_padrao: v })}
                placeholder="Ex.: Professor de Redação"
              />
              <TextField
                label="Área padrão"
                value={state.ca_vaga_area_padrao || ''}
                onChange={(v) => patch({ ca_vaga_area_padrao: v })}
                placeholder="Ex.: Educação"
              />
              <SelectField
                label="Tipo de contrato padrão"
                value={state.ca_vaga_contrato_padrao || 'clt'}
                onChange={(v) => patch({ ca_vaga_contrato_padrao: v })}
                options={[
                  { value: 'clt', label: 'CLT' },
                  { value: 'pj', label: 'PJ' },
                  { value: 'estagio', label: 'Estágio' },
                  { value: 'freelance', label: 'Freelance' },
                  { value: 'temporario', label: 'Temporário' },
                ]}
              />
              <TextField
                label="Faixa salarial padrão (opcional)"
                value={state.ca_vaga_faixa_salarial_padrao || ''}
                onChange={(v) => patch({ ca_vaga_faixa_salarial_padrao: v })}
                placeholder="Ex.: R$ 2.000 – R$ 3.000"
              />
            </div>
          </GroupCard>

          <GroupCard
            title="Indicação de candidatos"
            description="Para onde o aluno é levado ao indicar alguém para uma vaga."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="E-mail para indicação"
                type="email"
                value={state.ca_email_indicacao || ''}
                onChange={(v) => patch({ ca_email_indicacao: v })}
                placeholder="vagas@mudarcurso.com.br"
              />
              <TextField
                label="Link de indicação"
                value={state.ca_link_indicacao || ''}
                onChange={(v) => patch({ ca_link_indicacao: v })}
                placeholder="https://mudarcurso.com.br/indique"
              />
            </div>
            {(state.ca_email_indicacao || state.ca_link_indicacao) && (
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <Mail className="h-3.5 w-3.5" />
                <span>{state.ca_email_indicacao || 'sem e-mail'}</span>
                {state.ca_link_indicacao && (
                  <>
                    <ExternalLink className="ml-2 h-3.5 w-3.5" />
                    <span className="truncate">{state.ca_link_indicacao}</span>
                  </>
                )}
              </div>
            )}
          </GroupCard>
        </div>
      )}
    </AdminSectionPanel>
  )
}
