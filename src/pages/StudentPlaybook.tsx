import { useEffect, useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Compass,
  FileCode,
  FileText,
  Copy,
  Printer,
  Upload,
  Save,
  Link2,
  MoreVertical,
  Pencil,
  Eye,
  Plus,
  Trash2,
  Check,
  ChevronDown,
  ChevronUp,
  Sparkles,
  ArrowLeft,
  Loader2,
  MoveUp,
  MoveDown,
  Layers,
  Brain,
  Wrench,
  Rocket,
  RefreshCw,
  MessageSquare,
  Pin,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import {
  getStudentPlaybook,
  saveStudentPlaybook,
  type StudentPlaybook,
  type PlaybookModuleNote,
  type PlaybookActionItem,
  type PlaybookHabitItem,
} from '@/services/studentPortal'

export default function StudentPlaybookPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [playbook, setPlaybook] = useState<StudentPlaybook | null>(null)
  const [isEditMode, setIsEditMode] = useState(false)
  const [saving, setSaving] = useState(false)
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null)

  // Dialogs
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [importJsonText, setImportJsonText] = useState('')

  // Accordion active items
  const [openAccordions, setOpenAccordions] = useState<string[]>([
    'dados-iniciais',
    'anotacoes-modulos',
    'habilidades-ferramentas',
    'plano-acao',
    'micro-habitos',
    'reflexao-final',
    'nota-importa',
  ])

  useEffect(() => {
    if (!user) return
    let isMounted = true

    async function loadData() {
      try {
        const pbData = await getStudentPlaybook(user!.id)
        if (isMounted) {
          setPlaybook(pbData)
          if (pbData.last_autosaved_at) {
            setLastSavedTime(new Date(pbData.last_autosaved_at).toLocaleTimeString())
          }
        }
      } catch (err) {
        console.error('Erro ao carregar playbook:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    void loadData()
    return () => {
      isMounted = false
    }
  }, [user])

  // Save changes
  const handleSavePlaybook = async (silent = false) => {
    if (!playbook || !user) return
    setSaving(true)
    try {
      const updated = await saveStudentPlaybook(playbook.id, playbook)
      setPlaybook(updated)
      const now = new Date().toLocaleTimeString()
      setLastSavedTime(now)
      if (!silent) {
        toast({
          title: 'Playbook salvo com sucesso! 💾',
          description: `Todas as suas anotações e planos foram atualizados às ${now}.`,
        })
      }
    } catch {
      if (!silent) {
        toast({
          title: 'Erro ao salvar playbook',
          description: 'Verifique sua conexão e tente novamente.',
          variant: 'destructive',
        })
      }
    } finally {
      setSaving(false)
    }
  }

  // Steps: 1 Mapear, 2 Unir, 3 Desenvolver, 4 Apresentar, 5 Realizar
  const handleStepClick = (stepNum: '1' | '2' | '3' | '4' | '5') => {
    if (!playbook) return
    const updated = { ...playbook, current_step: stepNum }
    setPlaybook(updated)
    void saveStudentPlaybook(playbook.id, { current_step: stepNum })
  }

  // Export TXT
  const handleExportTxt = () => {
    if (!playbook) return
    const content = `
=========================================
${playbook.title}
Meu plano, minhas práticas e meus próximos passos.
Etapa Atual: Etapa ${playbook.current_step} do Método MUDAR
=========================================

1. DADOS INICIAIS
- Projeto: ${playbook.dados_iniciais.nome_projeto}
- Objetivo Principal: ${playbook.dados_iniciais.objetivo_principal}
- Público-Alvo: ${playbook.dados_iniciais.publico_alvo}
- Dor a Resolver: ${playbook.dados_iniciais.dor_a_resolver}
- Proposta de Valor: ${playbook.dados_iniciais.proposta_valor}

2. ANOTAÇÕES POR MÓDULO (${playbook.anotacoes_modulos.length} módulos)
${playbook.anotacoes_modulos
  .map(
    (m) => `
* ${m.modulo_titulo}
  - Conceitos-chave: ${m.conceitos_chave}
  - Insights práticos: ${m.insights_praticos}
  - Ação imediata: ${m.acao_imediata}
`,
  )
  .join('\n')}

3. HABILIDADES & FERRAMENTAS
- Técnicas: ${playbook.habilidades_ferramentas.tecnicas.join(', ')}
- Comportamentais: ${playbook.habilidades_ferramentas.comportamentais.join(', ')}
- Ferramentas Digitais: ${playbook.habilidades_ferramentas.ferramentas_digitais.join(', ')}

4. PLANO DE AÇÃO IMEDIATO (60 DIAS)
${playbook.plano_acao_60_dias
  .map((a) => `[${a.concluido ? 'X' : ' '}] ${a.fase} (${a.dias} dias): ${a.descricao}`)
  .join('\n')}

5. ROTINA DE MICRO-HÁBITOS (5–15 MIN/DIA)
${playbook.micro_habitos
  .map((h) => `- ${h.habito} (${h.duracao_minutos} min | ${h.frequencia}) -> Gatilho: ${h.gatilho}`)
  .join('\n')}

6. REFLEXÃO FINAL
${playbook.reflexao_final}

7. NOTA QUE IMPORTA
${playbook.nota_importa}
`
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `playbook-metodo-mudar-${user?.name?.replace(/\s+/g, '_') || 'aluno'}.txt`
    a.click()
    URL.revokeObjectURL(url)
    toast({ title: 'Exportado em TXT com sucesso!' })
  }

  // Export JSON
  const handleExportJson = () => {
    if (!playbook) return
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(playbook, null, 2))
    const a = document.createElement('a')
    a.href = dataStr
    a.download = `playbook-metodo-mudar.json`
    a.click()
    toast({ title: 'Exportado em JSON com sucesso!' })
  }

  // Copy to Clipboard
  const handleCopyAll = async () => {
    if (!playbook) return
    const text = `${playbook.title}\n${playbook.dados_iniciais.nome_projeto}\nObjetivo: ${playbook.dados_iniciais.objetivo_principal}\n\nNota: ${playbook.nota_importa}`
    await navigator.clipboard.writeText(text)
    toast({ title: 'Playbook copiado para a área de transferência!' })
  }

  // Copy Link
  const handleCopyLink = async () => {
    const url = `${window.location.origin}/aluno/playbook`
    await navigator.clipboard.writeText(url)
    toast({ title: 'Link copiado!', description: 'Compartilhe o link do seu playbook.' })
  }

  // Print
  const handlePrint = () => {
    window.print()
  }

  // Import JSON
  const handleImportJson = async () => {
    if (!importJsonText.trim() || !playbook) return
    try {
      const parsed = JSON.parse(importJsonText)
      const merged: StudentPlaybook = {
        ...playbook,
        dados_iniciais: parsed.dados_iniciais || playbook.dados_iniciais,
        anotacoes_modulos: parsed.anotacoes_modulos || playbook.anotacoes_modulos,
        habilidades_ferramentas: parsed.habilidades_ferramentas || playbook.habilidades_ferramentas,
        plano_acao_60_dias: parsed.plano_acao_60_dias || playbook.plano_acao_60_dias,
        micro_habitos: parsed.micro_habitos || playbook.micro_habitos,
        reflexao_final: parsed.reflexao_final || playbook.reflexao_final,
        nota_importa: parsed.nota_importa || playbook.nota_importa,
      }
      setPlaybook(merged)
      await saveStudentPlaybook(playbook.id, merged)
      setImportModalOpen(false)
      setImportJsonText('')
      toast({ title: 'Playbook importado com sucesso!' })
    } catch {
      toast({
        title: 'JSON Inválido',
        description: 'Certifique-se de que o texto colado é um JSON válido do Playbook.',
        variant: 'destructive',
      })
    }
  }

  // Handlers para adicionar itens nas anotações de módulo
  const handleAddModule = () => {
    if (!playbook) return
    const nextNum = (playbook.anotacoes_modulos.length || 0) + 1
    const newModule: PlaybookModuleNote = {
      id: `mod-${Date.now()}`,
      modulo_numero: nextNum,
      modulo_titulo: `Módulo ${nextNum}: Novo Módulo de Aprendizado`,
      conceitos_chave: 'Anotar os conceitos fundamentais desta etapa.',
      insights_praticos: 'Exemplos práticos e lições aprendidas.',
      acao_imediata: 'Aplicação imediata em um exercício ou case.',
    }
    const updated = {
      ...playbook,
      anotacoes_modulos: [...playbook.anotacoes_modulos, newModule],
    }
    setPlaybook(updated)
  }

  const handleRemoveModule = (id: string) => {
    if (!playbook) return
    const updated = {
      ...playbook,
      anotacoes_modulos: playbook.anotacoes_modulos.filter((m) => m.id !== id),
    }
    setPlaybook(updated)
  }

  // Handlers para plano de ação
  const handleAddAction = () => {
    if (!playbook) return
    const newAct: PlaybookActionItem = {
      id: `act-${Date.now()}`,
      fase: `Dias ${playbook.plano_acao_60_dias.length * 15 + 1} a ${(playbook.plano_acao_60_dias.length + 1) * 15}`,
      dias: `${playbook.plano_acao_60_dias.length * 15 + 1}–${(playbook.plano_acao_60_dias.length + 1) * 15}`,
      descricao: 'Nova meta de execução acelerada do Método MUDAR.',
      concluido: false,
    }
    setPlaybook({
      ...playbook,
      plano_acao_60_dias: [...playbook.plano_acao_60_dias, newAct],
    })
  }

  // Handlers para micro-hábitos
  const handleAddHabit = () => {
    if (!playbook) return
    const newHabit: PlaybookHabitItem = {
      id: `hab-${Date.now()}`,
      habito: 'Novo micro-hábito de alta performance',
      duracao_minutos: 10,
      frequencia: 'Diária',
      gatilho: 'Ao iniciar os estudos',
    }
    setPlaybook({
      ...playbook,
      micro_habitos: [...playbook.micro_habitos, newHabit],
    })
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf8ff] text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
        <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
      </div>
    )
  }

  if (!playbook) return null

  return (
    <div className="min-h-screen bg-[#faf8ff] text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 pb-20">
      {/* Top back navigation bar */}
      <div className="border-b border-violet-100/80 bg-white/80 backdrop-blur-md px-4 py-3 sm:px-8 dark:border-zinc-800 dark:bg-zinc-900/80 sticky top-0 z-20 print:hidden">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link
            to="/aluno"
            className="flex items-center gap-2 text-xs font-bold text-violet-700 hover:text-violet-900 dark:text-violet-400"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar para Sala do Aluno
          </Link>
          {lastSavedTime && (
            <span className="text-[11px] font-semibold text-muted-foreground">
              Salvo às {lastSavedTime}
            </span>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-8">
        {/* TÍTULO E SUBTÍTULO EXATOS CONFORME SCREENSHOT */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2">
            <span className="text-violet-600 text-2xl">✨</span>
            <h1 className="font-display text-2xl sm:text-4xl font-black text-zinc-900 dark:text-white tracking-tight">
              Playbook · Método MUDAR
            </h1>
          </div>
          <p className="mt-2 text-sm sm:text-base font-medium text-zinc-600 dark:text-zinc-300">
            Meu plano, minhas práticas e meus próximos passos.
          </p>
        </div>

        {/* 5 TABS NUMERADAS CONFORME SCREENSHOT: 1 Mapear | 2 Unir | 3 Desenvolver | 4 Apresentar | 5 Realizar */}
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-3">
          {[
            { num: '1', label: '1 Mapear' },
            { num: '2', label: '2 Unir' },
            { num: '3', label: '3 Desenvolver' },
            { num: '4', label: '4 Apresentar' },
            { num: '5', label: '5 Realizar' },
          ].map((tab) => {
            const active = playbook.current_step === tab.num
            return (
              <button
                key={tab.num}
                type="button"
                onClick={() => handleStepClick(tab.num as any)}
                className={`flex items-center justify-center rounded-xl border-2 py-3 px-4 text-xs sm:text-sm font-black transition ${
                  active
                    ? 'border-violet-600 bg-white text-violet-700 shadow-xs dark:bg-zinc-900 dark:text-violet-300'
                    : 'border-violet-200/60 bg-white/60 text-zinc-600 hover:border-violet-400 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-400'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* BARRA DE AÇÕES EXATA CONFORME SCREENSHOT:
            [Editar | Visualizar] [⋮] ... [Copiar link]
            [JSON] [TXT] [Copiar] [Imprimir] [Importar] [Salvar (destaque)] */}
        <div className="mt-6 rounded-2xl border border-violet-200/80 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 print:hidden">
          {/* Linha superior */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-violet-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              {/* Toggle Editar / Visualizar */}
              <div className="inline-flex rounded-xl border border-violet-300 p-0.5 bg-violet-50/50 dark:border-zinc-700 dark:bg-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsEditMode(true)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black transition ${
                    isEditMode
                      ? 'bg-white text-violet-700 shadow-xs dark:bg-zinc-900 dark:text-white'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400'
                  }`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditMode(false)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black transition ${
                    !isEditMode
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Visualizar
                </button>
              </div>

              {/* Menu ⋮ */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex h-8 w-8 items-center justify-center rounded-xl border border-violet-200 text-zinc-600 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300">
                    <MoreVertical className="h-4 w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  className="rounded-xl border-violet-100 dark:border-zinc-800"
                >
                  <DropdownMenuItem onClick={handleCopyAll} className="text-xs font-bold">
                    <Copy className="mr-2 h-3.5 w-3.5" />
                    Copiar resumo
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handlePrint} className="text-xs font-bold">
                    <Printer className="mr-2 h-3.5 w-3.5" />
                    Imprimir limpo
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setImportModalOpen(true)}
                    className="text-xs font-bold"
                  >
                    <Upload className="mr-2 h-3.5 w-3.5" />
                    Importar JSON
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Copiar Link */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyLink}
              className="border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 text-xs font-bold h-8"
            >
              <Link2 className="mr-1.5 h-3.5 w-3.5" />
              Copiar link
            </Button>
          </div>

          {/* Linha inferior de botões */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportJson}
                className="border-violet-200 text-xs font-bold text-zinc-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 h-8"
              >
                <FileCode className="mr-1.5 h-3.5 w-3.5 text-violet-600" />
                JSON
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportTxt}
                className="border-violet-200 text-xs font-bold text-zinc-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 h-8"
              >
                <FileText className="mr-1.5 h-3.5 w-3.5 text-violet-600" />
                TXT
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyAll}
                className="border-violet-200 text-xs font-bold text-zinc-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 h-8"
              >
                <Copy className="mr-1.5 h-3.5 w-3.5 text-violet-600" />
                Copiar
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrint}
                className="border-violet-200 text-xs font-bold text-zinc-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 h-8"
              >
                <Printer className="mr-1.5 h-3.5 w-3.5 text-violet-600" />
                Imprimir
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setImportModalOpen(true)}
                className="border-violet-200 text-xs font-bold text-zinc-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 h-8"
              >
                <Upload className="mr-1.5 h-3.5 w-3.5 text-violet-600" />
                Importar
              </Button>
            </div>

            {/* Botão Salvar em Destaque Lilás/Violeta conforme screenshot */}
            <Button
              size="sm"
              onClick={() => handleSavePlaybook(false)}
              disabled={saving}
              className="bg-violet-400 hover:bg-violet-500 text-white font-black text-xs px-5 h-8 shadow-xs"
            >
              {saving ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  <Save className="mr-1.5 h-3.5 w-3.5" />
                  Salvar
                </>
              )}
            </Button>
          </div>
        </div>

        {/* ACORDEÕES EXATOS CONFORME O PRINT:
            1. 🧭 Dados Iniciais
            2. 🧠 📝 Anotações por Módulo (badge "4 módulos")
            3. 🔧 🛠 Habilidades & Ferramentas
            4. 🚀 📈 Plano de Ação Imediato (60 dias)
            5. 🔄 🔁 Rotina de Micro-Hábitos (5–15 min/dia)
            6. 💬 🪞 Reflexão Final
            7. 📌 📝 Nota que Importa */}
        <div className="mt-8 space-y-4">
          {/* 1. DADOS INICIAIS */}
          <div className="rounded-2xl border border-violet-100 bg-white dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden shadow-2xs">
            <button
              type="button"
              onClick={() =>
                setOpenAccordions((prev) =>
                  prev.includes('dados-iniciais')
                    ? prev.filter((k) => k !== 'dados-iniciais')
                    : [...prev, 'dados-iniciais'],
                )
              }
              className="w-full flex items-center justify-between p-4 sm:p-5 text-left hover:bg-violet-50/40 transition"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-300">
                  📖
                </span>
                <span className="font-display font-black text-base text-zinc-900 dark:text-white">
                  🧭 Dados Iniciais
                </span>
              </div>
              <ChevronDown
                className={`h-5 w-5 text-zinc-400 transition-transform ${
                  openAccordions.includes('dados-iniciais') ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openAccordions.includes('dados-iniciais') && (
              <div className="p-5 pt-0 border-t border-violet-100/60 dark:border-zinc-800 text-xs sm:text-sm space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="font-extrabold text-zinc-700 dark:text-zinc-300 block mb-1">
                      Nome do Projeto / Transição
                    </label>
                    {isEditMode ? (
                      <Input
                        value={playbook.dados_iniciais.nome_projeto}
                        onChange={(e) =>
                          setPlaybook({
                            ...playbook,
                            dados_iniciais: {
                              ...playbook.dados_iniciais,
                              nome_projeto: e.target.value,
                            },
                          })
                        }
                      />
                    ) : (
                      <p className="p-2.5 rounded-xl bg-violet-50/50 dark:bg-zinc-800/60 font-semibold text-zinc-800 dark:text-zinc-200">
                        {playbook.dados_iniciais.nome_projeto}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="font-extrabold text-zinc-700 dark:text-zinc-300 block mb-1">
                      Objetivo Principal
                    </label>
                    {isEditMode ? (
                      <Input
                        value={playbook.dados_iniciais.objetivo_principal}
                        onChange={(e) =>
                          setPlaybook({
                            ...playbook,
                            dados_iniciais: {
                              ...playbook.dados_iniciais,
                              objetivo_principal: e.target.value,
                            },
                          })
                        }
                      />
                    ) : (
                      <p className="p-2.5 rounded-xl bg-violet-50/50 dark:bg-zinc-800/60 font-semibold text-zinc-800 dark:text-zinc-200">
                        {playbook.dados_iniciais.objetivo_principal}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="font-extrabold text-zinc-700 dark:text-zinc-300 block mb-1">
                      Público-Alvo
                    </label>
                    {isEditMode ? (
                      <Input
                        value={playbook.dados_iniciais.publico_alvo}
                        onChange={(e) =>
                          setPlaybook({
                            ...playbook,
                            dados_iniciais: {
                              ...playbook.dados_iniciais,
                              publico_alvo: e.target.value,
                            },
                          })
                        }
                      />
                    ) : (
                      <p className="p-2.5 rounded-xl bg-violet-50/50 dark:bg-zinc-800/60 font-semibold text-zinc-800 dark:text-zinc-200">
                        {playbook.dados_iniciais.publico_alvo}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="font-extrabold text-zinc-700 dark:text-zinc-300 block mb-1">
                      Dor a Resolver
                    </label>
                    {isEditMode ? (
                      <Input
                        value={playbook.dados_iniciais.dor_a_resolver}
                        onChange={(e) =>
                          setPlaybook({
                            ...playbook,
                            dados_iniciais: {
                              ...playbook.dados_iniciais,
                              dor_a_resolver: e.target.value,
                            },
                          })
                        }
                      />
                    ) : (
                      <p className="p-2.5 rounded-xl bg-violet-50/50 dark:bg-zinc-800/60 font-semibold text-zinc-800 dark:text-zinc-200">
                        {playbook.dados_iniciais.dor_a_resolver}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="font-extrabold text-zinc-700 dark:text-zinc-300 block mb-1">
                      Proposta de Valor
                    </label>
                    {isEditMode ? (
                      <Input
                        value={playbook.dados_iniciais.proposta_valor}
                        onChange={(e) =>
                          setPlaybook({
                            ...playbook,
                            dados_iniciais: {
                              ...playbook.dados_iniciais,
                              proposta_valor: e.target.value,
                            },
                          })
                        }
                      />
                    ) : (
                      <p className="p-2.5 rounded-xl bg-violet-50/50 dark:bg-zinc-800/60 font-semibold text-zinc-800 dark:text-zinc-200">
                        {playbook.dados_iniciais.proposta_valor}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 2. ANOTAÇÕES POR MÓDULO (badge "4 módulos") */}
          <div className="rounded-2xl border border-violet-100 bg-white dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden shadow-2xs">
            <button
              type="button"
              onClick={() =>
                setOpenAccordions((prev) =>
                  prev.includes('anotacoes-modulos')
                    ? prev.filter((k) => k !== 'anotacoes-modulos')
                    : [...prev, 'anotacoes-modulos'],
                )
              }
              className="w-full flex items-center justify-between p-4 sm:p-5 text-left hover:bg-violet-50/40 transition"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white font-black text-sm">
                  🧠
                </span>
                <span className="font-display font-black text-base text-zinc-900 dark:text-white">
                  📝 Anotações por Módulo
                </span>
                <Badge className="bg-violet-600 text-white font-black hover:bg-violet-700 text-xs">
                  {playbook.anotacoes_modulos.length} módulos
                </Badge>
              </div>
              <ChevronDown
                className={`h-5 w-5 text-zinc-400 transition-transform ${
                  openAccordions.includes('anotacoes-modulos') ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openAccordions.includes('anotacoes-modulos') && (
              <div className="p-5 pt-0 border-t border-violet-100/60 dark:border-zinc-800 text-xs sm:text-sm space-y-4">
                <div className="space-y-4">
                  {playbook.anotacoes_modulos.map((mod, idx) => (
                    <div
                      key={mod.id}
                      className="rounded-xl border border-violet-100 bg-violet-50/30 p-4 dark:border-zinc-800 dark:bg-zinc-900/60"
                    >
                      <div className="flex items-center justify-between mb-3">
                        {isEditMode ? (
                          <Input
                            value={mod.modulo_titulo}
                            onChange={(e) => {
                              const updated = [...playbook.anotacoes_modulos]
                              updated[idx].modulo_titulo = e.target.value
                              setPlaybook({ ...playbook, anotacoes_modulos: updated })
                            }}
                            className="font-extrabold text-sm max-w-md"
                          />
                        ) : (
                          <h4 className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100">
                            {mod.modulo_titulo}
                          </h4>
                        )}

                        {isEditMode && (
                          <button
                            type="button"
                            onClick={() => handleRemoveModule(mod.id)}
                            className="text-zinc-400 hover:text-red-500 p-1"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      <div className="grid sm:grid-cols-3 gap-3">
                        <div>
                          <span className="font-bold text-violet-700 dark:text-violet-400 text-xs block mb-1">
                            Conceitos-chave
                          </span>
                          {isEditMode ? (
                            <Textarea
                              rows={2}
                              value={mod.conceitos_chave}
                              onChange={(e) => {
                                const updated = [...playbook.anotacoes_modulos]
                                updated[idx].conceitos_chave = e.target.value
                                setPlaybook({ ...playbook, anotacoes_modulos: updated })
                              }}
                            />
                          ) : (
                            <p className="text-zinc-700 dark:text-zinc-300 font-medium">
                              {mod.conceitos_chave}
                            </p>
                          )}
                        </div>

                        <div>
                          <span className="font-bold text-violet-700 dark:text-violet-400 text-xs block mb-1">
                            Insights Práticos
                          </span>
                          {isEditMode ? (
                            <Textarea
                              rows={2}
                              value={mod.insights_praticos}
                              onChange={(e) => {
                                const updated = [...playbook.anotacoes_modulos]
                                updated[idx].insights_praticos = e.target.value
                                setPlaybook({ ...playbook, anotacoes_modulos: updated })
                              }}
                            />
                          ) : (
                            <p className="text-zinc-700 dark:text-zinc-300 font-medium">
                              {mod.insights_praticos}
                            </p>
                          )}
                        </div>

                        <div>
                          <span className="font-bold text-violet-700 dark:text-violet-400 text-xs block mb-1">
                            Ação Imediata
                          </span>
                          {isEditMode ? (
                            <Textarea
                              rows={2}
                              value={mod.acao_imediata}
                              onChange={(e) => {
                                const updated = [...playbook.anotacoes_modulos]
                                updated[idx].acao_imediata = e.target.value
                                setPlaybook({ ...playbook, anotacoes_modulos: updated })
                              }}
                            />
                          ) : (
                            <p className="text-zinc-700 dark:text-zinc-300 font-medium">
                              {mod.acao_imediata}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {isEditMode && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleAddModule}
                    className="w-full border-dashed border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 font-bold"
                  >
                    <Plus className="mr-1.5 h-4 w-4" />
                    Adicionar Novo Módulo
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* 3. HABILIDADES & FERRAMENTAS */}
          <div className="rounded-2xl border border-violet-100 bg-white dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden shadow-2xs">
            <button
              type="button"
              onClick={() =>
                setOpenAccordions((prev) =>
                  prev.includes('habilidades-ferramentas')
                    ? prev.filter((k) => k !== 'habilidades-ferramentas')
                    : [...prev, 'habilidades-ferramentas'],
                )
              }
              className="w-full flex items-center justify-between p-4 sm:p-5 text-left hover:bg-violet-50/40 transition"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white font-black text-sm">
                  🔧
                </span>
                <span className="font-display font-black text-base text-zinc-900 dark:text-white">
                  🛠 Habilidades & Ferramentas
                </span>
              </div>
              <ChevronDown
                className={`h-5 w-5 text-zinc-400 transition-transform ${
                  openAccordions.includes('habilidades-ferramentas') ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openAccordions.includes('habilidades-ferramentas') && (
              <div className="p-5 pt-0 border-t border-violet-100/60 dark:border-zinc-800 text-xs sm:text-sm space-y-4">
                <div className="grid sm:grid-cols-3 gap-4">
                  {/* Técnicas */}
                  <div className="rounded-xl border border-violet-100 bg-violet-50/20 p-4 dark:border-zinc-800">
                    <h5 className="font-black text-violet-800 dark:text-violet-300 mb-2">
                      Habilidades Técnicas
                    </h5>
                    <ul className="space-y-1.5 list-disc list-inside text-zinc-700 dark:text-zinc-300 font-medium">
                      {playbook.habilidades_ferramentas.tecnicas.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Comportamentais */}
                  <div className="rounded-xl border border-violet-100 bg-violet-50/20 p-4 dark:border-zinc-800">
                    <h5 className="font-black text-violet-800 dark:text-violet-300 mb-2">
                      Comportamentais
                    </h5>
                    <ul className="space-y-1.5 list-disc list-inside text-zinc-700 dark:text-zinc-300 font-medium">
                      {playbook.habilidades_ferramentas.comportamentais.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Ferramentas Digitais */}
                  <div className="rounded-xl border border-violet-100 bg-violet-50/20 p-4 dark:border-zinc-800">
                    <h5 className="font-black text-violet-800 dark:text-violet-300 mb-2">
                      Ferramentas Digitais
                    </h5>
                    <ul className="space-y-1.5 list-disc list-inside text-zinc-700 dark:text-zinc-300 font-medium">
                      {playbook.habilidades_ferramentas.ferramentas_digitais.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 4. PLANO DE AÇÃO IMEDIATO (60 DIAS) */}
          <div className="rounded-2xl border border-violet-100 bg-white dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden shadow-2xs">
            <button
              type="button"
              onClick={() =>
                setOpenAccordions((prev) =>
                  prev.includes('plano-acao')
                    ? prev.filter((k) => k !== 'plano-acao')
                    : [...prev, 'plano-acao'],
                )
              }
              className="w-full flex items-center justify-between p-4 sm:p-5 text-left hover:bg-violet-50/40 transition"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-300">
                  🚀
                </span>
                <span className="font-display font-black text-base text-zinc-900 dark:text-white">
                  📈 Plano de Ação Imediato (60 dias)
                </span>
              </div>
              <ChevronDown
                className={`h-5 w-5 text-zinc-400 transition-transform ${
                  openAccordions.includes('plano-acao') ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openAccordions.includes('plano-acao') && (
              <div className="p-5 pt-0 border-t border-violet-100/60 dark:border-zinc-800 text-xs sm:text-sm space-y-3">
                {playbook.plano_acao_60_dias.map((action, idx) => (
                  <div
                    key={action.id}
                    className="flex items-center justify-between rounded-xl border border-violet-100 bg-violet-50/30 p-3.5 dark:border-zinc-800"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0 pr-3">
                      <button
                        type="button"
                        onClick={() => {
                          const updated = [...playbook.plano_acao_60_dias]
                          updated[idx].concluido = !updated[idx].concluido
                          setPlaybook({ ...playbook, plano_acao_60_dias: updated })
                        }}
                        className={`flex h-5 w-5 items-center justify-center rounded-md border transition ${
                          action.concluido
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : 'border-zinc-300'
                        }`}
                      >
                        {action.concluido && <Check className="h-3.5 w-3.5" />}
                      </button>

                      <div className="flex-1 min-w-0">
                        <span className="text-[11px] font-black uppercase text-violet-700 dark:text-violet-400 block">
                          {action.fase}
                        </span>
                        {isEditMode ? (
                          <Input
                            value={action.descricao}
                            onChange={(e) => {
                              const updated = [...playbook.plano_acao_60_dias]
                              updated[idx].descricao = e.target.value
                              setPlaybook({ ...playbook, plano_acao_60_dias: updated })
                            }}
                            className="text-xs font-semibold mt-1"
                          />
                        ) : (
                          <p
                            className={`font-semibold text-xs text-zinc-800 dark:text-zinc-200 mt-0.5 ${
                              action.concluido ? 'line-through text-zinc-400' : ''
                            }`}
                          >
                            {action.descricao}
                          </p>
                        )}
                      </div>
                    </div>

                    <Badge
                      className={`text-[10px] font-bold ${
                        action.concluido
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                      }`}
                    >
                      {action.concluido ? 'Concluído' : 'Pendente'}
                    </Badge>
                  </div>
                ))}

                {isEditMode && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleAddAction}
                    className="w-full border-dashed border-violet-300 text-violet-700 hover:bg-violet-50 font-bold"
                  >
                    <Plus className="mr-1.5 h-4 w-4" />
                    Adicionar Ação
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* 5. ROTINA DE MICRO-HÁBITOS (5–15 MIN/DIA) */}
          <div className="rounded-2xl border border-violet-100 bg-white dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden shadow-2xs">
            <button
              type="button"
              onClick={() =>
                setOpenAccordions((prev) =>
                  prev.includes('micro-habitos')
                    ? prev.filter((k) => k !== 'micro-habitos')
                    : [...prev, 'micro-habitos'],
                )
              }
              className="w-full flex items-center justify-between p-4 sm:p-5 text-left hover:bg-violet-50/40 transition"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-300">
                  🔄
                </span>
                <span className="font-display font-black text-base text-zinc-900 dark:text-white">
                  🔁 Rotina de Micro-Hábitos (5–15 min/dia)
                </span>
              </div>
              <ChevronDown
                className={`h-5 w-5 text-zinc-400 transition-transform ${
                  openAccordions.includes('micro-habitos') ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openAccordions.includes('micro-habitos') && (
              <div className="p-5 pt-0 border-t border-violet-100/60 dark:border-zinc-800 text-xs sm:text-sm space-y-3">
                <div className="grid sm:grid-cols-2 gap-3">
                  {playbook.micro_habitos.map((habit, idx) => (
                    <div
                      key={habit.id}
                      className="rounded-xl border border-violet-100 bg-violet-50/30 p-3.5 dark:border-zinc-800"
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-violet-700 dark:text-violet-400 mb-1">
                        <span>{habit.frequencia}</span>
                        <span>{habit.duracao_minutos} min</span>
                      </div>
                      {isEditMode ? (
                        <div className="space-y-2 mt-2">
                          <Input
                            value={habit.habito}
                            onChange={(e) => {
                              const updated = [...playbook.micro_habitos]
                              updated[idx].habito = e.target.value
                              setPlaybook({ ...playbook, micro_habitos: updated })
                            }}
                            className="text-xs"
                          />
                          <Input
                            placeholder="Gatilho"
                            value={habit.gatilho}
                            onChange={(e) => {
                              const updated = [...playbook.micro_habitos]
                              updated[idx].gatilho = e.target.value
                              setPlaybook({ ...playbook, micro_habitos: updated })
                            }}
                            className="text-xs"
                          />
                        </div>
                      ) : (
                        <div>
                          <p className="font-extrabold text-xs text-zinc-900 dark:text-zinc-100">
                            {habit.habito}
                          </p>
                          <p className="text-[11px] text-zinc-500 mt-1">Gatilho: {habit.gatilho}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {isEditMode && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleAddHabit}
                    className="w-full border-dashed border-violet-300 text-violet-700 hover:bg-violet-50 font-bold"
                  >
                    <Plus className="mr-1.5 h-4 w-4" />
                    Adicionar Micro-Hábito
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* 6. REFLEXÃO FINAL */}
          <div className="rounded-2xl border border-violet-100 bg-white dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden shadow-2xs">
            <button
              type="button"
              onClick={() =>
                setOpenAccordions((prev) =>
                  prev.includes('reflexao-final')
                    ? prev.filter((k) => k !== 'reflexao-final')
                    : [...prev, 'reflexao-final'],
                )
              }
              className="w-full flex items-center justify-between p-4 sm:p-5 text-left hover:bg-violet-50/40 transition"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white font-black text-sm">
                  💬
                </span>
                <span className="font-display font-black text-base text-zinc-900 dark:text-white">
                  🪞 Reflexão Final
                </span>
              </div>
              <ChevronDown
                className={`h-5 w-5 text-zinc-400 transition-transform ${
                  openAccordions.includes('reflexao-final') ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openAccordions.includes('reflexao-final') && (
              <div className="p-5 pt-0 border-t border-violet-100/60 dark:border-zinc-800 text-xs sm:text-sm">
                {isEditMode ? (
                  <Textarea
                    rows={4}
                    value={playbook.reflexao_final}
                    onChange={(e) => setPlaybook({ ...playbook, reflexao_final: e.target.value })}
                    className="font-medium"
                  />
                ) : (
                  <blockquote className="p-4 rounded-xl bg-violet-50/50 dark:bg-zinc-800/60 border-l-4 border-violet-600 text-zinc-700 dark:text-zinc-300 font-medium italic leading-relaxed">
                    "{playbook.reflexao_final}"
                  </blockquote>
                )}
              </div>
            )}
          </div>

          {/* 7. NOTA QUE IMPORTA (CARD DESTACADO LILÁS/VIOLETA CONFORME SCREENSHOT) */}
          <div className="rounded-2xl border-2 border-violet-300 bg-violet-50/70 p-5 dark:border-violet-900 dark:bg-violet-950/40 shadow-xs">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-violet-700 dark:text-violet-400">📌</span>
              <h3 className="font-display font-black text-base text-zinc-900 dark:text-white">
                Nota que Importa
              </h3>
            </div>

            {isEditMode ? (
              <Textarea
                rows={3}
                value={playbook.nota_importa}
                onChange={(e) => setPlaybook({ ...playbook, nota_importa: e.target.value })}
                className="bg-white dark:bg-zinc-900 text-xs font-semibold"
              />
            ) : (
              <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 font-medium leading-relaxed">
                {playbook.nota_importa}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* MODAL: IMPORTAR JSON */}
      {importModalOpen && (
        <Dialog open={importModalOpen} onOpenChange={setImportModalOpen}>
          <DialogContent className="max-w-md rounded-2xl border-violet-200 dark:border-zinc-800">
            <DialogHeader>
              <DialogTitle className="text-base font-extrabold">
                Importar Playbook (JSON)
              </DialogTitle>
            </DialogHeader>

            <p className="text-xs text-muted-foreground">
              Cole o conteúdo JSON exportado anteriormente para restaurar ou atualizar seu playbook.
            </p>

            <Textarea
              rows={8}
              placeholder='{"dados_iniciais": {...}}'
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              className="font-mono text-xs mt-2"
            />

            <DialogFooter className="mt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setImportModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                size="sm"
                onClick={handleImportJson}
                disabled={!importJsonText.trim()}
                className="bg-violet-600 text-white hover:bg-violet-700"
              >
                Importar Dados
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
