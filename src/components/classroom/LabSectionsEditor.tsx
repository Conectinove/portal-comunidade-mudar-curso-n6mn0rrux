import React, { useState } from 'react'
import {
  Sparkles,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  FileText,
  Briefcase,
  Layers,
  MessageSquare,
  Clock,
  Gift,
  Zap,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  LessonLabConfig,
  LessonLabBonusItem,
  LessonLabAdvancedContentItem,
} from '@/types/community'

export interface LabSectionsEditorProps {
  labConfig: LessonLabConfig
  onChange: (newConfig: LessonLabConfig) => void
  markDirty: () => void
}

export const LabSectionsEditor: React.FC<LabSectionsEditorProps> = ({
  labConfig,
  onChange,
  markDirty,
}) => {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    skills: true,
    commercial: true,
    portfolio: true,
    scripts: false,
    pace: false,
    bonus: false,
    advanced: false,
  })

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  // --- Habilidades Técnicas ---
  const technicalSkills = labConfig.technical_skills || {
    meta: '',
    descricao: '',
    tarefas: [],
  }

  const updateTechnicalSkills = (patch: Partial<typeof technicalSkills>) => {
    const updated = { ...technicalSkills, ...patch }
    onChange({ ...labConfig, technical_skills: updated })
    markDirty()
  }

  const addTechnicalTask = () => {
    const current = technicalSkills.tarefas || []
    updateTechnicalSkills({ tarefas: [...current, 'Nova tarefa técnica'] })
  }

  const removeTechnicalTask = (idx: number) => {
    const current = technicalSkills.tarefas || []
    updateTechnicalSkills({ tarefas: current.filter((_, i) => i !== idx) })
  }

  const updateTechnicalTask = (idx: number, val: string) => {
    const current = [...(technicalSkills.tarefas || [])]
    current[idx] = val
    updateTechnicalSkills({ tarefas: current })
  }

  // --- Aplicação Comercial ---
  const commercial = labConfig.commercial_application || {
    meta: '',
    descricao: '',
    tarefas: [],
  }

  const updateCommercial = (patch: Partial<typeof commercial>) => {
    const updated = { ...commercial, ...patch }
    onChange({ ...labConfig, commercial_application: updated })
    markDirty()
  }

  const addCommercialTask = () => {
    const current = commercial.tarefas || []
    updateCommercial({ tarefas: [...current, 'Nova oportunidade comercial'] })
  }

  const removeCommercialTask = (idx: number) => {
    const current = commercial.tarefas || []
    updateCommercial({ tarefas: current.filter((_, i) => i !== idx) })
  }

  const updateCommercialTask = (idx: number, val: string) => {
    const current = [...(commercial.tarefas || [])]
    current[idx] = val
    updateCommercial({ tarefas: current })
  }

  // --- Ativo de Portfólio ---
  const portfolio = labConfig.portfolio_asset || {
    entrega_principal: '',
    tarefas: [],
    entregas_adicionais: [],
  }

  const updatePortfolio = (patch: Partial<typeof portfolio>) => {
    const updated = { ...portfolio, ...patch }
    onChange({ ...labConfig, portfolio_asset: updated })
    markDirty()
  }

  const addPortfolioTask = () => {
    const current = portfolio.tarefas || []
    updatePortfolio({ tarefas: [...current, 'Nova etapa do ativo de portfólio'] })
  }

  const removePortfolioTask = (idx: number) => {
    const current = portfolio.tarefas || []
    updatePortfolio({ tarefas: current.filter((_, i) => i !== idx) })
  }

  const updatePortfolioTask = (idx: number, val: string) => {
    const current = [...(portfolio.tarefas || [])]
    current[idx] = val
    updatePortfolio({ tarefas: current })
  }

  const addAdditionalDelivery = () => {
    const current = portfolio.entregas_adicionais || []
    updatePortfolio({
      entregas_adicionais: [...current, 'Nova entrega adicional (ex: checklist, modelo)'],
    })
  }

  const removeAdditionalDelivery = (idx: number) => {
    const current = portfolio.entregas_adicionais || []
    updatePortfolio({ entregas_adicionais: current.filter((_, i) => i !== idx) })
  }

  const updateAdditionalDelivery = (idx: number, val: string) => {
    const current = [...(portfolio.entregas_adicionais || [])]
    current[idx] = val
    updatePortfolio({ entregas_adicionais: current })
  }

  // --- Scripts e Templates ---
  const scripts = labConfig.scripts_templates || {
    script_whatsapp: '',
    modelo_proposta: '',
    roteiro_reels: '',
    texto_card: '',
    mensagem_padrao: '',
    bio_sugerida: '',
  }

  const updateScripts = (patch: Partial<typeof scripts>) => {
    const updated = { ...scripts, ...patch }
    onChange({ ...labConfig, scripts_templates: updated })
    markDirty()
  }

  // --- Ritmo Semanal ---
  const weeklyPace = labConfig.weekly_pace || ''
  const updateWeeklyPace = (val: string) => {
    onChange({ ...labConfig, weekly_pace: val })
    markDirty()
  }

  // --- Conteúdo Bônus ---
  const bonusList: LessonLabBonusItem[] = Array.isArray(labConfig.bonus_content)
    ? labConfig.bonus_content
    : []

  const addBonusItem = () => {
    const newItem: LessonLabBonusItem = {
      id: 'bonus-' + Date.now().toString(36),
      titulo: 'Novo Item Bônus',
      descricao: 'Descrição do material complementar',
      tipo: 'Planilha / PDF',
      link_ou_anexo: '',
    }
    onChange({ ...labConfig, bonus_content: [...bonusList, newItem] })
    markDirty()
  }

  const removeBonusItem = (idx: number) => {
    onChange({ ...labConfig, bonus_content: bonusList.filter((_, i) => i !== idx) })
    markDirty()
  }

  const updateBonusItem = (idx: number, patch: Partial<LessonLabBonusItem>) => {
    const updated = [...bonusList]
    updated[idx] = { ...updated[idx], ...patch }
    onChange({ ...labConfig, bonus_content: updated })
    markDirty()
  }

  // --- Conteúdo Avançado ---
  const advancedList: LessonLabAdvancedContentItem[] = Array.isArray(labConfig.advanced_content)
    ? labConfig.advanced_content
    : []

  const addAdvancedItem = () => {
    const newItem: LessonLabAdvancedContentItem = {
      id: 'adv-' + Date.now().toString(36),
      titulo: 'Novo Tópico Avançado',
      conteudo: 'Conteúdo detalhado de escala e aprofundamento técnico',
      tipo: 'Artigo / Guia Prático',
      url: '',
    }
    onChange({ ...labConfig, advanced_content: [...advancedList, newItem] })
    markDirty()
  }

  const removeAdvancedItem = (idx: number) => {
    onChange({ ...labConfig, advanced_content: advancedList.filter((_, i) => i !== idx) })
    markDirty()
  }

  const updateAdvancedItem = (idx: number, patch: Partial<LessonLabAdvancedContentItem>) => {
    const updated = [...advancedList]
    updated[idx] = { ...updated[idx], ...patch }
    onChange({ ...labConfig, advanced_content: updated })
    markDirty()
  }

  return (
    <div className="space-y-4 pt-4 border-t border-neutral-200">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-600" />
            <span>Dimensões Avançadas do Método Conectinove</span>
          </h4>
          <p className="text-[11px] text-neutral-500">
            Formulários editáveis de habilidades técnicas, aplicação comercial, ativos de portfólio,
            scripts e bônus.
          </p>
        </div>
      </div>

      {/* 1. HABILIDADES TÉCNICAS */}
      <div className="border border-neutral-200 rounded-xl overflow-hidden bg-white shadow-2xs">
        <button
          type="button"
          onClick={() => toggleSection('skills')}
          className="w-full p-3.5 bg-neutral-50/80 hover:bg-neutral-100 flex items-center justify-between text-left transition"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-neutral-900 block">
                1. Habilidades Técnicas
              </span>
              <span className="text-[10px] text-neutral-500">
                Meta de aprendizagem, descrição pedagógica e lista de tarefas técnicas
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="text-[10px] border-emerald-200 text-emerald-800 bg-emerald-50"
            >
              {technicalSkills.tarefas?.length || 0} tarefa(s)
            </Badge>
            {openSections.skills ? (
              <ChevronUp className="w-4 h-4 text-neutral-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-neutral-500" />
            )}
          </div>
        </button>

        {openSections.skills && (
          <div className="p-4 space-y-3 border-t border-neutral-200 bg-white">
            <div className="space-y-1">
              <Label className="text-xs font-bold text-neutral-700">Meta Técnica</Label>
              <Input
                value={technicalSkills.meta || ''}
                onChange={(e) => updateTechnicalSkills({ meta: e.target.value })}
                placeholder="Ex: Dominar a aplicação prática dos conceitos centrais da aula..."
                className="text-xs h-9 bg-white"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold text-neutral-700">
                Descrição das Competências
              </Label>
              <Textarea
                value={technicalSkills.descricao || ''}
                onChange={(e) => updateTechnicalSkills({ descricao: e.target.value })}
                placeholder="Competências analíticas e operacionais desenvolvidas..."
                rows={2}
                className="text-xs bg-white"
              />
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-neutral-700">Tarefas Técnicas</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addTechnicalTask}
                  className="text-xs h-7 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                >
                  <Plus className="w-3 h-3 mr-1" /> Adicionar Tarefa
                </Button>
              </div>

              {technicalSkills.tarefas?.map((task, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <Input
                    value={task}
                    onChange={(e) => updateTechnicalTask(idx, e.target.value)}
                    className="text-xs h-8 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => removeTechnicalTask(idx)}
                    className="text-neutral-400 hover:text-red-600 p-1"
                    title="Remover"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 2. APLICAÇÃO COMERCIAL */}
      <div className="border border-neutral-200 rounded-xl overflow-hidden bg-white shadow-2xs">
        <button
          type="button"
          onClick={() => toggleSection('commercial')}
          className="w-full p-3.5 bg-neutral-50/80 hover:bg-neutral-100 flex items-center justify-between text-left transition"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-xs">
              <Briefcase className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-neutral-900 block">
                2. Aplicação Comercial & Mercado
              </span>
              <span className="text-[10px] text-neutral-500">
                Geração de receita, otimização de processos e propostas para clientes
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="text-[10px] border-blue-200 text-blue-800 bg-blue-50"
            >
              {commercial.tarefas?.length || 0} ação(ões)
            </Badge>
            {openSections.commercial ? (
              <ChevronUp className="w-4 h-4 text-neutral-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-neutral-500" />
            )}
          </div>
        </button>

        {openSections.commercial && (
          <div className="p-4 space-y-3 border-t border-neutral-200 bg-white">
            <div className="space-y-1">
              <Label className="text-xs font-bold text-neutral-700">Meta Comercial</Label>
              <Input
                value={commercial.meta || ''}
                onChange={(e) => updateCommercial({ meta: e.target.value })}
                placeholder="Ex: Gerar valor financeiro imediato e conversão de oportunidades..."
                className="text-xs h-9 bg-white"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold text-neutral-700">Descrição Comercial</Label>
              <Textarea
                value={commercial.descricao || ''}
                onChange={(e) => updateCommercial({ descricao: e.target.value })}
                placeholder="Como aplicar o aprendizado para faturar mais ou otimizar processos..."
                rows={2}
                className="text-xs bg-white"
              />
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-neutral-700">Ações Comerciais</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addCommercialTask}
                  className="text-xs h-7 border-blue-200 text-blue-700 hover:bg-blue-50"
                >
                  <Plus className="w-3 h-3 mr-1" /> Adicionar Ação
                </Button>
              </div>

              {commercial.tarefas?.map((task, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <Input
                    value={task}
                    onChange={(e) => updateCommercialTask(idx, e.target.value)}
                    className="text-xs h-8 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => removeCommercialTask(idx)}
                    className="text-neutral-400 hover:text-red-600 p-1"
                    title="Remover"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. ATIVO DE PORTFÓLIO */}
      <div className="border border-neutral-200 rounded-xl overflow-hidden bg-white shadow-2xs">
        <button
          type="button"
          onClick={() => toggleSection('portfolio')}
          className="w-full p-3.5 bg-neutral-50/80 hover:bg-neutral-100 flex items-center justify-between text-left transition"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-800 flex items-center justify-center font-bold text-xs">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-neutral-900 block">
                3. Ativo de Portfólio (Entrega Principal)
              </span>
              <span className="text-[10px] text-neutral-500">
                Artefato final comprovável que o aluno leva para o mercado de trabalho
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="text-[10px] border-purple-200 text-purple-800 bg-purple-50"
            >
              {portfolio.tarefas?.length || 0} etapa(s)
            </Badge>
            {openSections.portfolio ? (
              <ChevronUp className="w-4 h-4 text-neutral-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-neutral-500" />
            )}
          </div>
        </button>

        {openSections.portfolio && (
          <div className="p-4 space-y-3 border-t border-neutral-200 bg-white">
            <div className="space-y-1">
              <Label className="text-xs font-bold text-neutral-700">
                Nome da Entrega Principal
              </Label>
              <Input
                value={portfolio.entrega_principal || ''}
                onChange={(e) => updatePortfolio({ entrega_principal: e.target.value })}
                placeholder="Ex: Relatório Executivo e Artefato Prático Final em PDF..."
                className="text-xs h-9 bg-white"
              />
            </div>

            {/* Etapas de Construção */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-neutral-700">
                  Etapas de Construção do Artefato
                </Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addPortfolioTask}
                  className="text-xs h-7 border-purple-200 text-purple-700 hover:bg-purple-50"
                >
                  <Plus className="w-3 h-3 mr-1" /> Adicionar Etapa
                </Button>
              </div>

              {portfolio.tarefas?.map((task, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <Input
                    value={task}
                    onChange={(e) => updatePortfolioTask(idx, e.target.value)}
                    className="text-xs h-8 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => removePortfolioTask(idx)}
                    className="text-neutral-400 hover:text-red-600 p-1"
                    title="Remover"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Entregas Adicionais */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-neutral-700">
                  Entregas Adicionais / Anexos
                </Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addAdditionalDelivery}
                  className="text-xs h-7 border-purple-200 text-purple-700 hover:bg-purple-50"
                >
                  <Plus className="w-3 h-3 mr-1" /> Adicionar Entrega
                </Button>
              </div>

              {portfolio.entregas_adicionais?.map((deliv, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-purple-50 text-purple-700 text-[10px] font-bold flex items-center justify-center shrink-0">
                    +
                  </span>
                  <Input
                    value={deliv}
                    onChange={(e) => updateAdditionalDelivery(idx, e.target.value)}
                    className="text-xs h-8 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => removeAdditionalDelivery(idx)}
                    className="text-neutral-400 hover:text-red-600 p-1"
                    title="Remover"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 4. SCRIPTS E TEMPLATES (6 CAMPOS) */}
      <div className="border border-neutral-200 rounded-xl overflow-hidden bg-white shadow-2xs">
        <button
          type="button"
          onClick={() => toggleSection('scripts')}
          className="w-full p-3.5 bg-neutral-50/80 hover:bg-neutral-100 flex items-center justify-between text-left transition"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-xs">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-neutral-900 block">
                4. Scripts e Templates Prontos (6 Modelos)
              </span>
              <span className="text-[10px] text-neutral-500">
                WhatsApp, Proposta Executiva, Roteiro de Reels, Texto de Card, Mensagem Padrão e Bio
                Sugerida
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="text-[10px] border-amber-200 text-amber-800 bg-amber-50"
            >
              6 modelos
            </Badge>
            {openSections.scripts ? (
              <ChevronUp className="w-4 h-4 text-neutral-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-neutral-500" />
            )}
          </div>
        </button>

        {openSections.scripts && (
          <div className="p-4 space-y-4 border-t border-neutral-200 bg-white">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-neutral-700">1. Script de WhatsApp</Label>
                <Textarea
                  value={scripts.script_whatsapp || ''}
                  onChange={(e) => updateScripts({ script_whatsapp: e.target.value })}
                  placeholder="Mensagem rápida de abordagem direta..."
                  rows={3}
                  className="text-xs bg-white"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-neutral-700">
                  2. Modelo de Proposta Comercial
                </Label>
                <Textarea
                  value={scripts.modelo_proposta || ''}
                  onChange={(e) => updateScripts({ modelo_proposta: e.target.value })}
                  placeholder="Escopo, entregáveis e cronograma..."
                  rows={3}
                  className="text-xs bg-white"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-neutral-700">
                  3. Roteiro para Vídeo Curto / Reels
                </Label>
                <Textarea
                  value={scripts.roteiro_reels || ''}
                  onChange={(e) => updateScripts({ roteiro_reels: e.target.value })}
                  placeholder="[GANCHO] + [CONTEÚDO] + [CTA]..."
                  rows={3}
                  className="text-xs bg-white"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-neutral-700">
                  4. Texto do Card / Legenda para Feed
                </Label>
                <Textarea
                  value={scripts.texto_card || ''}
                  onChange={(e) => updateScripts({ texto_card: e.target.value })}
                  placeholder="Copy persuasiva para redes sociais..."
                  rows={3}
                  className="text-xs bg-white"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-neutral-700">
                  5. Mensagem Padrão de Entrega
                </Label>
                <Textarea
                  value={scripts.mensagem_padrao || ''}
                  onChange={(e) => updateScripts({ mensagem_padrao: e.target.value })}
                  placeholder="Comunicação formal para entrega ao cliente ou instrutor..."
                  rows={2}
                  className="text-xs bg-white"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-neutral-700">
                  6. Bio Sugerida para Perfil
                </Label>
                <Textarea
                  value={scripts.bio_sugerida || ''}
                  onChange={(e) => updateScripts({ bio_sugerida: e.target.value })}
                  placeholder="Posicionamento profissional de autoridade..."
                  rows={2}
                  className="text-xs bg-white"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 5. RITMO SEMANAL */}
      <div className="border border-neutral-200 rounded-xl overflow-hidden bg-white shadow-2xs">
        <button
          type="button"
          onClick={() => toggleSection('pace')}
          className="w-full p-3.5 bg-neutral-50/80 hover:bg-neutral-100 flex items-center justify-between text-left transition"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-xs">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-neutral-900 block">
                5. Ritmo Semanal Recomendado
              </span>
              <span className="text-[10px] text-neutral-500">
                Distribuição de horas e blocos de estudo por semana
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {openSections.pace ? (
              <ChevronUp className="w-4 h-4 text-neutral-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-neutral-500" />
            )}
          </div>
        </button>

        {openSections.pace && (
          <div className="p-4 space-y-2 border-t border-neutral-200 bg-white">
            <Label className="text-xs font-bold text-neutral-700">Cronograma de Foco Semanal</Label>
            <Input
              value={weeklyPace}
              onChange={(e) => updateWeeklyPace(e.target.value)}
              placeholder="Ex: 2 horas de prática semanal distribuídas em 3 blocos de foco de 40 minutos."
              className="text-xs h-9 bg-white"
            />
          </div>
        )}
      </div>

      {/* 6. CONTEÚDO BÔNUS */}
      <div className="border border-neutral-200 rounded-xl overflow-hidden bg-white shadow-2xs">
        <button
          type="button"
          onClick={() => toggleSection('bonus')}
          className="w-full p-3.5 bg-neutral-50/80 hover:bg-neutral-100 flex items-center justify-between text-left transition"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-pink-100 text-pink-800 flex items-center justify-center font-bold text-xs">
              <Gift className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-neutral-900 block">
                6. Conteúdos Bônus da Unidade ({bonusList.length})
              </span>
              <span className="text-[10px] text-neutral-500">
                Planilhas complementares, checklists em PDF e modelos prontos
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                addBonusItem()
                if (!openSections.bonus) toggleSection('bonus')
              }}
              className="text-xs h-7 border-pink-200 text-pink-700 hover:bg-pink-50"
            >
              <Plus className="w-3 h-3 mr-1" /> Novo Bônus
            </Button>
            {openSections.bonus ? (
              <ChevronUp className="w-4 h-4 text-neutral-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-neutral-500" />
            )}
          </div>
        </button>

        {openSections.bonus && (
          <div className="p-4 space-y-3 border-t border-neutral-200 bg-white">
            {bonusList.length === 0 ? (
              <p className="text-xs text-neutral-400 italic">
                Nenhum item bônus configurado. Clique em "+ Novo Bônus" para adicionar.
              </p>
            ) : (
              bonusList.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="p-3 rounded-xl border border-neutral-200 bg-neutral-50/60 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Input
                      value={item.titulo}
                      onChange={(e) => updateBonusItem(idx, { titulo: e.target.value })}
                      placeholder="Título do Bônus"
                      className="font-bold text-xs h-8 bg-white"
                    />
                    <Input
                      value={item.tipo || ''}
                      onChange={(e) => updateBonusItem(idx, { tipo: e.target.value })}
                      placeholder="Tipo (ex: Planilha Excel)"
                      className="w-40 text-xs h-8 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => removeBonusItem(idx)}
                      className="text-neutral-400 hover:text-red-600 p-1"
                      title="Remover"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <Input
                      value={item.descricao || ''}
                      onChange={(e) => updateBonusItem(idx, { descricao: e.target.value })}
                      placeholder="Descrição do material..."
                      className="text-xs h-8 bg-white"
                    />
                    <Input
                      value={item.link_ou_anexo || ''}
                      onChange={(e) => updateBonusItem(idx, { link_ou_anexo: e.target.value })}
                      placeholder="Link ou anexo (URL)..."
                      className="text-xs h-8 bg-white"
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* 7. CONTEÚDO AVANÇADO */}
      <div className="border border-neutral-200 rounded-xl overflow-hidden bg-white shadow-2xs">
        <button
          type="button"
          onClick={() => toggleSection('advanced')}
          className="w-full p-3.5 bg-neutral-50/80 hover:bg-neutral-100 flex items-center justify-between text-left transition"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-800 flex items-center justify-center font-bold text-xs">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-neutral-900 block">
                7. Conteúdo Avançado & Aprofundamento ({advancedList.length})
              </span>
              <span className="text-[10px] text-neutral-500">
                Estratégias de escala, automações e estudos de caso complexos
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                addAdvancedItem()
                if (!openSections.advanced) toggleSection('advanced')
              }}
              className="text-xs h-7 border-indigo-200 text-indigo-700 hover:bg-indigo-50"
            >
              <Plus className="w-3 h-3 mr-1" /> Novo Tópico
            </Button>
            {openSections.advanced ? (
              <ChevronUp className="w-4 h-4 text-neutral-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-neutral-500" />
            )}
          </div>
        </button>

        {openSections.advanced && (
          <div className="p-4 space-y-3 border-t border-neutral-200 bg-white">
            {advancedList.length === 0 ? (
              <p className="text-xs text-neutral-400 italic">
                Nenhum tópico avançado cadastrado. Clique em "+ Novo Tópico" para adicionar.
              </p>
            ) : (
              advancedList.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="p-3 rounded-xl border border-neutral-200 bg-neutral-50/60 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Input
                      value={item.titulo}
                      onChange={(e) => updateAdvancedItem(idx, { titulo: e.target.value })}
                      placeholder="Título do Tópico Avançado"
                      className="font-bold text-xs h-8 bg-white"
                    />
                    <Input
                      value={item.tipo || ''}
                      onChange={(e) => updateAdvancedItem(idx, { tipo: e.target.value })}
                      placeholder="Tipo (ex: Artigo Técnico)"
                      className="w-40 text-xs h-8 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => removeAdvancedItem(idx)}
                      className="text-neutral-400 hover:text-red-600 p-1"
                      title="Remover"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <Textarea
                    value={item.conteudo || ''}
                    onChange={(e) => updateAdvancedItem(idx, { conteudo: e.target.value })}
                    placeholder="Conteúdo aprofundado, diretrizes técnicas ou estudo de caso..."
                    rows={2}
                    className="text-xs bg-white"
                  />
                  <Input
                    value={item.url || ''}
                    onChange={(e) => updateAdvancedItem(idx, { url: e.target.value })}
                    placeholder="Link complementar (opcional)..."
                    className="text-xs h-8 bg-white"
                  />
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}
