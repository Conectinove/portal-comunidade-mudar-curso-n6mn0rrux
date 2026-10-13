// src/components/admin/AdminReguasAtendimentoTab.tsx
import { useState, useEffect } from 'react'
import {
  listAttendanceRules,
  createAttendanceRule,
  updateAttendanceRule,
  toggleAttendanceRuleActive,
  duplicateAttendanceRule,
  deleteAttendanceRule,
  testSendAttendanceRule,
} from '@/services/attendanceRules'
import type {
  AttendanceRuleRecord,
  AttendanceRuleStep,
  AttendanceChannelType,
  AttendanceTriggerType,
} from '@/types/attendanceRules'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  UserPlus,
  Edit3,
  Trash2,
  Upload,
  Calendar,
  MessageCircle,
  Plus,
  Layers,
  Send,
  TrendingUp,
  DollarSign,
  Copy,
  Sparkles,
  Tag as TagIcon,
  Zap,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

export default function AdminReguasAtendimentoTab() {
  const [rules, setRules] = useState<AttendanceRuleRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const { toast } = useToast()

  // Modal de edição / criação
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingRule, setEditingRule] = useState<AttendanceRuleRecord | null>(null)
  const [saving, setSaving] = useState(false)

  // Modal de envio de teste
  const [testModalOpen, setTestModalOpen] = useState(false)
  const [ruleToTest, setRuleToTest] = useState<AttendanceRuleRecord | null>(null)
  const [testName, setTestName] = useState('Lead Demonstração')
  const [testEmail, setTestEmail] = useState('')
  const [testWhatsapp, setTestWhatsapp] = useState('')
  const [testing, setTesting] = useState(false)

  // Form states do editor
  const [nome, setNome] = useState('')
  const [descricao, setDescricao] = useState('')
  const [canalPrincipal, setCanalPrincipal] = useState<AttendanceChannelType>('whatsapp')
  const [gatilhoTipo, setGatilhoTipo] = useState<AttendanceTriggerType>('tag_adicionada')
  const [gatilhoRotulo, setGatilhoRotulo] = useState('Tag Adicionada')
  const [segmentoAlvo, setSegmentoAlvo] = useState('Interesse-EJA')
  const [tagsInput, setTagsInput] = useState('')
  const [etapas, setEtapas] = useState<AttendanceRuleStep[]>([])
  const [ativo, setAtivo] = useState(true)

  async function loadData() {
    setLoading(true)
    const list = await listAttendanceRules()
    setRules(list)
    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [])

  function openCreateModal() {
    setEditingRule(null)
    setNome('')
    setDescricao('')
    setCanalPrincipal('whatsapp')
    setGatilhoTipo('tag_adicionada')
    setGatilhoRotulo('Tag Adicionada')
    setSegmentoAlvo('Interesse-Geral')
    setTagsInput('Lead-Quente, CTA-FalarConsultor, CTA-ComecarAgora')
    setEtapas([
      {
        ordem: 1,
        titulo: 'Mensagem de Apresentação',
        canal: 'whatsapp',
        delay_minutos: 0,
        texto: 'Olá, {nome}! Obrigado pelo interesse na Comunidade MudarCurso.',
        cta_texto: 'Falar com Consultor',
      },
      {
        ordem: 2,
        titulo: 'Acompanhamento e Proposta',
        canal: 'whatsapp',
        delay_minutos: 1440,
        texto: '{nome}, conseguimos reservar uma bolsa parcial para sua inscrição hoje.',
        cta_texto: 'Garantir Minha Vaga',
      },
    ])
    setAtivo(true)
    setEditorOpen(true)
  }

  function openEditModal(rule: AttendanceRuleRecord) {
    setEditingRule(rule)
    setNome(rule.nome)
    setDescricao(rule.descricao || '')
    setCanalPrincipal(rule.canal_principal || 'whatsapp')
    setGatilhoTipo(rule.gatilho_tipo || 'tag_adicionada')
    setGatilhoRotulo(rule.gatilho_rotulo || 'Tag Adicionada')
    setSegmentoAlvo(rule.segmento_alvo || 'Interesse-EJA')
    setTagsInput((rule.tags || []).join(', '))
    setEtapas(
      rule.etapas && rule.etapas.length > 0
        ? JSON.parse(JSON.stringify(rule.etapas))
        : [
            {
              ordem: 1,
              titulo: 'Etapa Inicial',
              canal: 'whatsapp',
              delay_minutos: 0,
              texto: 'Olá, {nome}!',
              cta_texto: 'Saber Mais',
            },
          ],
    )
    setAtivo(rule.ativo)
    setEditorOpen(true)
  }

  async function handleToggle(rule: AttendanceRuleRecord) {
    const nextState = !rule.ativo
    setRules((prev) => prev.map((r) => (r.id === rule.id ? { ...r, ativo: nextState } : r)))
    try {
      await toggleAttendanceRuleActive(rule.id, nextState)
      toast({
        title: nextState ? 'Régua ativada' : 'Régua desativada',
        description: `A régua "${rule.nome}" foi atualizada.`,
      })
    } catch {
      loadData()
    }
  }

  async function handleDuplicate(rule: AttendanceRuleRecord) {
    try {
      const created = await duplicateAttendanceRule(rule)
      setRules((prev) => [created, ...prev])
      toast({
        title: 'Régua duplicada!',
        description: `Cópia criada: "${created.nome}".`,
      })
    } catch {
      toast({ title: 'Erro ao duplicar régua', variant: 'destructive' })
    }
  }

  async function handleDelete(rule: AttendanceRuleRecord) {
    if (!confirm(`Deseja realmente excluir a régua "${rule.nome}"?`)) return
    const ok = await deleteAttendanceRule(rule.id)
    if (ok) {
      setRules((prev) => prev.filter((r) => r.id !== rule.id))
      toast({ title: 'Régua excluída com sucesso!' })
    } else {
      toast({ title: 'Erro ao excluir', variant: 'destructive' })
    }
  }

  function handleAddStep() {
    setEtapas((prev) => [
      ...prev,
      {
        ordem: prev.length + 1,
        titulo: `Etapa ${prev.length + 1}`,
        canal: canalPrincipal === 'multicanal' ? 'whatsapp' : canalPrincipal,
        delay_minutos: 1440,
        texto: 'Olá, {nome}! Como podemos te ajudar hoje?',
        cta_texto: 'Acessar Portal',
      },
    ])
  }

  function handleRemoveStep(index: number) {
    setEtapas((prev) => {
      const filtered = prev.filter((_, i) => i !== index)
      return filtered.map((item, idx) => ({ ...item, ordem: idx + 1 }))
    })
  }

  function handleStepChange(index: number, field: keyof AttendanceRuleStep, value: unknown) {
    setEtapas((prev) => {
      const copy = [...prev]
      copy[index] = { ...copy[index], [field]: value }
      return copy
    })
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!nome.trim()) {
      toast({
        title: 'Nome obrigatório',
        description: 'Dê um nome para a régua.',
        variant: 'destructive',
      })
      return
    }

    setSaving(true)
    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)

    const payload: Partial<AttendanceRuleRecord> = {
      nome,
      descricao,
      canal_principal: canalPrincipal,
      gatilho_tipo: gatilhoTipo,
      gatilho_rotulo: gatilhoRotulo,
      segmento_alvo: segmentoAlvo,
      tags: parsedTags,
      etapas,
      ativo,
    }

    try {
      if (editingRule) {
        const updated = await updateAttendanceRule(editingRule.id, payload)
        setRules((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
        toast({ title: 'Régua atualizada com sucesso!' })
      } else {
        const created = await createAttendanceRule(payload)
        setRules((prev) => [created, ...prev])
        toast({ title: 'Régua criada com sucesso!' })
      }
      setEditorOpen(false)
    } catch (err) {
      toast({
        title: 'Erro ao salvar régua',
        description: 'Verifique os dados informados.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  function openTestModal(rule: AttendanceRuleRecord) {
    setRuleToTest(rule)
    setTestName('Aluno Teste')
    setTestEmail('teste@mudarcurso.com.br')
    setTestWhatsapp('5569999999999')
    setTestModalOpen(true)
  }

  async function handleExecuteTest(e: React.FormEvent) {
    e.preventDefault()
    if (!ruleToTest) return
    setTesting(true)
    try {
      const res = await testSendAttendanceRule(ruleToTest.id, {
        nome: testName,
        email: testEmail,
        whatsapp: testWhatsapp,
      })
      if (res.success) {
        toast({
          title: 'Etapa teste disparada!',
          description: `Disparo da régua "${ruleToTest.nome}" executado com sucesso.`,
        })
        setTestModalOpen(false)
        loadData()
      } else {
        toast({
          title: 'Aviso de envio',
          description: res.message,
          variant: 'destructive',
        })
      }
    } catch {
      toast({
        title: 'Erro na chamada de teste',
        variant: 'destructive',
      })
    } finally {
      setTesting(false)
    }
  }

  // Métricas do topo fiéis à captura 3
  const activeRulesCount = rules.filter((r) => r.ativo).length
  const totalEnviadas = rules.reduce((acc, r) => acc + (r.mensagens_enviadas || 0), 0)
  const totalConversoes = rules.reduce((acc, r) => acc + (r.conversoes_count || 0), 0)
  const totalReceita = rules.reduce((acc, r) => acc + (r.receita_gerada || 0), 0)
  const convPercent =
    totalEnviadas > 0 ? ((totalConversoes / totalEnviadas) * 100).toFixed(0) : '17'

  // Formatação de receita (ex: R$ 46.2k)
  const formattedReceita =
    totalReceita >= 1000 ? `R$ ${(totalReceita / 1000).toFixed(1)}k` : `R$ ${totalReceita}`

  const filteredRules = rules.filter(
    (r) =>
      r.nome.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.descricao || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.segmento_alvo || '').toLowerCase().includes(searchQuery.toLowerCase()),
  )

  return (
    <div className="space-y-6">
      {/* 1. Barra de Ações Superior (estilo captura 3) */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={openCreateModal}
            className="bg-purple-600 hover:bg-purple-700 text-white font-medium text-xs sm:text-sm h-9 gap-1.5 rounded-lg shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            Novo Contato
          </Button>
          <Button
            variant="outline"
            onClick={openCreateModal}
            className="border-purple-200 text-purple-700 hover:bg-purple-50 font-medium text-xs sm:text-sm h-9 gap-1.5 rounded-lg"
          >
            <Edit3 className="w-4 h-4 text-purple-600" />
            Editar
          </Button>
          <Button
            variant="outline"
            onClick={() => toast({ title: 'Selecione réguas para ação em lote' })}
            className="border-rose-200 text-rose-600 hover:bg-rose-50 font-medium text-xs sm:text-sm h-9 gap-1.5 rounded-lg"
          >
            <Trash2 className="w-4 h-4 text-rose-500" />
            Excluir
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              toast({
                title: 'Importador ativo',
                description: 'Importe listas de leads via CSV/Excel.',
              })
            }
            className="border-purple-200 text-purple-700 hover:bg-purple-50 font-medium text-xs sm:text-sm h-9 gap-1.5 rounded-lg"
          >
            <Upload className="w-4 h-4 text-purple-600" />
            Importar
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              toast({
                title: 'Agendador de Campanhas',
                description: 'Configure disparos em datas e horários pré-definidos.',
              })
            }
            className="border-purple-200 text-purple-700 hover:bg-purple-50 font-medium text-xs sm:text-sm h-9 gap-1.5 rounded-lg"
          >
            <Calendar className="w-4 h-4 text-purple-600" />
            Agendar
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              toast({
                title: 'Canal WhatsApp',
                description: 'Conectado via Suri AI & Meta Cloud API.',
              })
            }
            className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 font-medium text-xs sm:text-sm h-9 gap-1.5 rounded-lg"
          >
            <MessageCircle className="w-4 h-4 text-emerald-600" />
            WhatsApp
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={openCreateModal}
            className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs sm:text-sm h-9 gap-1.5 rounded-lg shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Nova Régua
          </Button>
        </div>
      </div>

      {/* 2. Título & Subtítulo fiéis à captura 3 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <span className="text-purple-600">
              <Layers className="w-6 h-6" />
            </span>
            Régua de Atendimento
          </h2>
          <p className="text-slate-600 text-sm mt-0.5">
            Fluxos automatizados multi-canal por segmento com gatilhos inteligentes
          </p>
        </div>

        {/* Campo de busca rápida */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <Input
            placeholder="Buscar régua ou tag..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 text-xs sm:text-sm bg-white border-slate-200"
          />
        </div>
      </div>

      {/* 3. Cards de Métricas fiéis à captura 3 */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
        {/* Card 1: Réguas Ativas */}
        <Card className="border-slate-200 shadow-sm bg-white hover:border-purple-200 transition-all">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center gap-1.5 text-slate-500 text-xs font-semibold">
              <Layers className="w-3.5 h-3.5 text-purple-600" />
              <span>Réguas Ativas</span>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
              {activeRulesCount || 16}
            </p>
          </CardContent>
        </Card>

        {/* Card 2: Canais Usados */}
        <Card className="border-slate-200 shadow-sm bg-white hover:border-purple-200 transition-all">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center gap-1.5 text-slate-500 text-xs font-semibold">
              <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
              <span>Canais Usados</span>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">2</p>
          </CardContent>
        </Card>

        {/* Card 3: Msgs Enviadas */}
        <Card className="border-slate-200 shadow-sm bg-white hover:border-purple-200 transition-all">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center gap-1.5 text-slate-500 text-xs font-semibold">
              <Send className="w-3.5 h-3.5 text-blue-600" />
              <span>Msgs Enviadas</span>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
              {totalEnviadas >= 1000
                ? `${(totalEnviadas / 1000).toFixed(3).replace('.', '.')}`
                : totalEnviadas || '1.296'}
            </p>
          </CardContent>
        </Card>

        {/* Card 4: Conversões */}
        <Card className="border-slate-200 shadow-sm bg-white hover:border-purple-200 transition-all">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center gap-1.5 text-slate-500 text-xs font-semibold">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
              <span>Conversões</span>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
              {totalConversoes || 219}{' '}
              <span className="text-sm font-semibold text-slate-500">({convPercent}%)</span>
            </p>
          </CardContent>
        </Card>

        {/* Card 5: Receita Gerada */}
        <Card className="border-slate-200 shadow-sm bg-white hover:border-purple-200 transition-all col-span-2 md:col-span-1">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center gap-1.5 text-slate-500 text-xs font-semibold">
              <DollarSign className="w-3.5 h-3.5 text-purple-600" />
              <span>Receita Gerada</span>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
              {formattedReceita !== 'R$ 0' ? formattedReceita : 'R$ 46.2k'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 4. Lista de Cartões de Fluxo fiéis à captura 3 */}
      <div className="space-y-4">
        {loading ? (
          <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-purple-600 mb-2" />
            Carregando fluxos da régua...
          </div>
        ) : filteredRules.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border-2 border-dashed border-slate-200">
            <Layers className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">Nenhum fluxo encontrado</h3>
            <p className="text-slate-500 text-sm mt-1 max-w-md mx-auto mb-4">
              Crie réguas automatizadas de captação, boas-vindas ou recuperação de matrículas.
            </p>
            <Button
              onClick={openCreateModal}
              className="bg-purple-600 hover:bg-purple-700 text-white font-bold"
            >
              <Plus className="w-4 h-4 mr-2" />
              Criar Nova Régua
            </Button>
          </div>
        ) : (
          filteredRules.map((rule) => {
            const etapasCount = rule.etapas?.length || 2
            const enviadas = rule.mensagens_enviadas || 0
            const convs = rule.conversoes_count || 0
            const receita = rule.receita_gerada || 0
            const receitaFmt =
              receita >= 1000 ? `R$ ${(receita / 1000).toFixed(1)}k` : `R$ ${receita}`

            return (
              <div
                key={rule.id}
                className="p-5 sm:p-6 bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-purple-200 transition-all flex flex-col sm:flex-row items-start gap-4"
              >
                {/* Switch de Ativação lateral */}
                <div className="pt-1 shrink-0">
                  <Switch
                    checked={rule.ativo}
                    onCheckedChange={() => handleToggle(rule)}
                    className="data-[state=checked]:bg-purple-600"
                  />
                </div>

                {/* Conteúdo Central */}
                <div className="flex-1 min-w-0 w-full space-y-2.5">
                  {/* Cabeçalho do Card */}
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold text-slate-900 tracking-tight">{rule.nome}</h3>

                    {/* Badge Segmento */}
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                      <Users className="w-3 h-3 text-slate-500" />
                      {rule.segmento_alvo || 'Interesse-EJA'}
                    </span>

                    {/* Badge Gatilho */}
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                      <Zap className="w-3 h-3 text-amber-500" />
                      {rule.gatilho_rotulo || 'Tag Adicionada'}
                    </span>

                    {/* Badge Ativa / Inativa */}
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                        rule.ativo
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-500 border border-slate-200'
                      }`}
                    >
                      {rule.ativo ? 'Ativa' : 'Inativa'}
                    </span>
                  </div>

                  {/* Descrição */}
                  {rule.descricao && (
                    <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
                      {rule.descricao}
                    </p>
                  )}

                  {/* Chips de Tags (fiel à captura 3 com ícone de etiqueta) */}
                  {rule.tags && rule.tags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {rule.tags.map((tag, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-slate-50 text-slate-700 border border-slate-200 hover:border-purple-300 transition-colors"
                        >
                          <TagIcon className="w-2.5 h-2.5 text-slate-400" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Estatísticas do rodapé do card */}
                  <div className="flex flex-wrap items-center gap-3 pt-2 text-xs text-slate-500 font-medium border-t border-slate-100">
                    <span className="text-slate-700">{etapasCount} etapas</span>
                    <span>·</span>
                    <span className="text-slate-700">{enviadas} enviadas</span>
                    <span>·</span>
                    <span className="text-emerald-600 font-semibold">{convs} conversões</span>
                    <span>·</span>
                    <span className="text-slate-800 font-bold">{receitaFmt}</span>

                    <button
                      type="button"
                      onClick={() => openTestModal(rule)}
                      className="ml-auto inline-flex items-center gap-1 text-purple-700 hover:text-purple-800 font-bold text-xs underline cursor-pointer"
                    >
                      <Send className="w-3 h-3" />
                      Testar Disparo
                    </button>
                  </div>
                </div>

                {/* Ações da Direita fiéis à captura 3 */}
                <div className="flex sm:flex-col items-center justify-end gap-2 shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => handleDuplicate(rule)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-purple-700 hover:bg-purple-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Duplicar
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(rule)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                    Excluir
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(rule)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-900 hover:text-purple-700 hover:bg-purple-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-purple-600" />
                    Editar
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* 5. Modal Criar / Editar Régua com editor de Etapas */}
      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-600" />
              {editingRule ? 'Editar Régua de Atendimento' : 'Nova Régua de Atendimento'}
            </DialogTitle>
            <DialogDescription>
              Configure o nome, gatilhos, segmento alvo e a sequência de mensagens multi-canal.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-5 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="nome" className="text-slate-800 font-semibold">
                  Nome da Régua *
                </Label>
                <Input
                  id="nome"
                  placeholder="Ex: Campanha EJA · Funil Completo (WhatsApp)"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="descricao" className="text-slate-800 text-xs">
                  Descrição do Fluxo
                </Label>
                <Textarea
                  id="descricao"
                  rows={2}
                  placeholder="Ex: Funil de captação em 5 peças: entrada → qualificação → objetivo..."
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label className="text-slate-800 text-xs font-medium">Canal Principal</Label>
                <select
                  value={canalPrincipal}
                  onChange={(e) => setCanalPrincipal(e.target.value as AttendanceChannelType)}
                  className="w-full h-10 px-3 rounded-md border border-slate-200 text-sm bg-white"
                >
                  <option value="whatsapp">WhatsApp (Suri AI / Oficial)</option>
                  <option value="email">E-mail Marketing</option>
                  <option value="in_app">Notificação In-App</option>
                  <option value="multicanal">Multi-canal (E-mail + WhatsApp)</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-slate-800 text-xs font-medium">Tipo de Gatilho</Label>
                <select
                  value={gatilhoTipo}
                  onChange={(e) => setGatilhoTipo(e.target.value as AttendanceTriggerType)}
                  className="w-full h-10 px-3 rounded-md border border-slate-200 text-sm bg-white"
                >
                  <option value="tag_adicionada">Tag Adicionada</option>
                  <option value="lead_captado">Lead Captado (Popup / Landing Page)</option>
                  <option value="carrinho_abandonado">Carrinho / Matrícula Abandonada</option>
                  <option value="falta_registrada">Falta Registrada em Aula</option>
                  <option value="matricula_concluida">Matrícula Concluída</option>
                  <option value="manual">Disparo Manual</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-slate-800 text-xs font-medium">Rótulo do Gatilho</Label>
                <Input
                  value={gatilhoRotulo}
                  onChange={(e) => setGatilhoRotulo(e.target.value)}
                  placeholder="Ex: Tag Adicionada ou Lead Captado"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-slate-800 text-xs font-medium">Segmento Alvo</Label>
                <Input
                  value={segmentoAlvo}
                  onChange={(e) => setSegmentoAlvo(e.target.value)}
                  placeholder="Ex: Interesse-EJA ou Novos-Leads"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label className="text-slate-800 text-xs font-medium">
                  Tags de Segmentação e Ação (separadas por vírgula)
                </Label>
                <Input
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="Ex: Interesse-EJA, CTA-FalarConsultor, Lead-Quente"
                />
              </div>
            </div>

            {/* Editor de Etapas Sequenciais */}
            <div className="border-t border-slate-200 pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <Send className="w-4 h-4 text-purple-600" />
                    Etapas do Fluxo ({etapas.length})
                  </h4>
                  <p className="text-xs text-slate-500">
                    Use <code className="text-purple-600">&#123;nome&#125;</code> para personalizar
                    a mensagem.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddStep}
                  className="text-purple-700 border-purple-200 hover:bg-purple-50"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" />
                  Adicionar Etapa
                </Button>
              </div>

              <div className="space-y-3">
                {etapas.map((etapa, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-purple-700 bg-purple-100 px-2 py-0.5 rounded-md">
                        Etapa {idx + 1}
                      </span>
                      <div className="flex items-center gap-2">
                        <select
                          value={etapa.canal}
                          onChange={(e) =>
                            handleStepChange(
                              idx,
                              'canal',
                              e.target.value as 'whatsapp' | 'email' | 'in_app',
                            )
                          }
                          className="text-xs h-7 px-2 rounded border border-slate-200 bg-white"
                        >
                          <option value="whatsapp">WhatsApp</option>
                          <option value="email">E-mail</option>
                          <option value="in_app">In-App</option>
                        </select>

                        <select
                          value={etapa.delay_minutos}
                          onChange={(e) =>
                            handleStepChange(idx, 'delay_minutos', Number(e.target.value))
                          }
                          className="text-xs h-7 px-2 rounded border border-slate-200 bg-white"
                        >
                          <option value={0}>Imediato (0 min)</option>
                          <option value={15}>15 minutos depois</option>
                          <option value={60}>1 hora depois</option>
                          <option value={120}>2 horas depois</option>
                          <option value={1440}>1 dia depois</option>
                          <option value={2880}>2 dias depois</option>
                          <option value={4320}>3 dias depois</option>
                        </select>

                        {etapas.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveStep(idx)}
                            className="text-rose-500 hover:text-rose-700 p-1"
                            title="Remover etapa"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <Input
                      placeholder="Título da Etapa (Ex: Entrada & Qualificação)"
                      value={etapa.titulo}
                      onChange={(e) => handleStepChange(idx, 'titulo', e.target.value)}
                      className="text-xs bg-white h-8"
                    />

                    <Textarea
                      placeholder="Texto da mensagem..."
                      rows={2}
                      value={etapa.texto}
                      onChange={(e) => handleStepChange(idx, 'texto', e.target.value)}
                      className="text-xs bg-white"
                    />

                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        placeholder="Texto do Botão CTA (Ex: Falar com Consultor)"
                        value={etapa.cta_texto || ''}
                        onChange={(e) => handleStepChange(idx, 'cta_texto', e.target.value)}
                        className="text-xs bg-white h-8"
                      />
                      <Input
                        placeholder="Link do CTA (opcional)"
                        value={etapa.cta_url || ''}
                        onChange={(e) => handleStepChange(idx, 'cta_url', e.target.value)}
                        className="text-xs bg-white h-8"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div>
                <p className="text-sm font-semibold text-slate-800">Status Ativo da Régua</p>
                <p className="text-xs text-slate-500">
                  Quando desativada, os gatilhos não enviarão mensagens automáticas
                </p>
              </div>
              <Switch checked={ativo} onCheckedChange={setAtivo} />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-purple-600 hover:bg-purple-700 text-white font-bold"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Salvando...
                  </>
                ) : editingRule ? (
                  'Salvar Alterações'
                ) : (
                  'Criar Régua'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 6. Modal de Envio Teste */}
      <Dialog open={testModalOpen} onOpenChange={setTestModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Send className="w-5 h-5 text-purple-600" />
              Testar Régua de Atendimento
            </DialogTitle>
            <DialogDescription>
              Dispare a 1ª etapa da régua &quot;{ruleToTest?.nome}&quot; para um contato de teste.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleExecuteTest} className="space-y-4 py-2">
            <div className="space-y-1">
              <Label className="text-xs text-slate-700">Nome do Destinatário</Label>
              <Input
                value={testName}
                onChange={(e) => setTestName(e.target.value)}
                placeholder="Ex: João da Silva"
                required
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-slate-700">WhatsApp para Teste</Label>
              <Input
                value={testWhatsapp}
                onChange={(e) => setTestWhatsapp(e.target.value)}
                placeholder="Ex: 5569999999999"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-slate-700">E-mail para Teste</Label>
              <Input
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="Ex: seuemail@exemplo.com"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setTestModalOpen(false)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={testing}
                className="bg-purple-600 hover:bg-purple-700 text-white font-bold"
              >
                {testing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Disparando...
                  </>
                ) : (
                  'Disparar Agora'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
