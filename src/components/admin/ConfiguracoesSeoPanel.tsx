import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  Globe,
  Search,
  BarChart3,
  Sparkles,
  Wand2,
  Megaphone,
  Users,
  Timer,
  LogOut,
  MessageCircle,
  X,
  LoaderCircle,
} from 'lucide-react'

import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  PanelHeader,
  FieldRow,
  ToggleRow,
  SaveButton,
} from '@/components/admin/ConfiguracoesShared'
import {
  getAdminSection,
  saveAdminSection,
  refineSeoWithAi,
  type AdminSectionState,
} from '@/lib/adminSettingsClient'

interface LandingPageOption {
  id: string
  name: string
  title: string
  description: string
}

export function SeoPanel() {
  const [state, setState] = useState<AdminSectionState>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // IA
  const [aiOpen, setAiOpen] = useState(false)
  const [aiField, setAiField] = useState<'title' | 'description'>('title')
  const [aiMode, setAiMode] = useState<'refine' | 'instruct'>('refine')
  const [aiInstruction, setAiInstruction] = useState('')
  const [aiBusy, setAiBusy] = useState(false)
  const [aiResult, setAiResult] = useState('')

  // Landing pages
  const [landings, setLandings] = useState<LandingPageOption[]>([])
  const [selectedLanding, setSelectedLanding] = useState('')
  const [landingTitle, setLandingTitle] = useState('')
  const [landingDesc, setLandingDesc] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([
      getAdminSection('seo'),
      (async () => {
        try {
          const pb = (await import('@/lib/pocketbase/client')).default
          const res = await pb.collection('landing_pages').getList(1, 100, {
            fields: 'id,name,title,description',
          })
          return res.items.map((r) => ({
            id: r.id,
            name: String(r.get('name') || 'Landing page'),
            title: String(r.get('title') || ''),
            description: String(r.get('description') || ''),
          })) as LandingPageOption[]
        } catch {
          return [] as LandingPageOption[]
        }
      })(),
    ]).then(([saved, lp]) => {
      if (cancelled) return
      if (saved) setState(saved)
      setLandings(lp)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const set = (patch: Partial<AdminSectionState>) => setState((s) => ({ ...s, ...patch }))

  const save = async () => {
    // inclui o SEO da landing selecionada antes de gravar
    const withLanding: AdminSectionState = selectedLanding
      ? {
          ...state,
          landing_seo: {
            ...(state.landing_seo || {}),
            [selectedLanding]: { title: landingTitle, description: landingDesc },
          },
        }
      : state
    setSaving(true)
    const ok = await saveAdminSection('seo', withLanding)
    setSaving(false)
    if (ok) toast.success('Configurações de SEO salvas!')
    else toast.error('Não foi possível salvar as configurações de SEO.')
  }

  const openAi = (field: 'title' | 'description', mode: 'refine' | 'instruct') => {
    setAiField(field)
    setAiMode(mode)
    setAiResult('')
    setAiInstruction('')
    setAiOpen(true)
  }

  const runAi = async () => {
    const text = aiField === 'title' ? state.seo_title || '' : state.seo_description || ''
    if (!text.trim() && aiMode === 'refine') {
      toast.error('Preencha o campo atual antes de refinar com IA.')
      return
    }
    if (aiMode === 'instruct' && !aiInstruction.trim()) {
      toast.error('Escreva a instrução para a IA.')
      return
    }
    setAiBusy(true)
    const res = await refineSeoWithAi({
      mode: aiMode,
      field: aiField,
      text,
      instruction: aiInstruction,
    })
    setAiBusy(false)
    if (res.success && res.text) {
      setAiResult(res.text)
    } else {
      toast.error(res.error || 'A IA não conseguiu gerar o texto agora.')
    }
  }

  const applyAi = () => {
    if (!aiResult) return
    if (aiField === 'title') set({ seo_title: aiResult })
    else set({ seo_description: aiResult })
    setAiOpen(false)
    toast.success('Texto da IA aplicado — clique em Salvar para gravar.')
  }

  const selectLanding = (id: string) => {
    setSelectedLanding(id)
    const saved = id ? state.landing_seo?.[id] : undefined
    setLandingTitle(saved?.title || '')
    setLandingDesc(saved?.description || '')
  }

  // contadores
  const titleLen = (state.seo_title || '').length
  const descLen = (state.seo_description || '').length
  const titleStatus = useMemo(() => {
    if (titleLen === 0) return { label: '0 / 50-60', tone: 'text-muted-foreground' }
    if (titleLen < 50) return { label: `${titleLen} / 50-60 — muito curto`, tone: 'text-amber-600' }
    if (titleLen <= 60) return { label: `${titleLen} / 50-60 — ideal`, tone: 'text-emerald-600' }
    return { label: `${titleLen} / 50-60 — será truncado`, tone: 'text-rose-600' }
  }, [titleLen])
  const descStatus = useMemo(() => {
    if (descLen === 0) return { label: '0 / 155', tone: 'text-muted-foreground' }
    if (descLen <= 155)
      return { label: `${descLen} / 155 — dentro do limite`, tone: 'text-emerald-600' }
    return { label: `${descLen} / 155 — será truncado`, tone: 'text-rose-600' }
  }, [descLen])

  if (loading) return <LoadingBlock />

  const selectedLandingData = landings.find((l) => l.id === selectedLanding)

  return (
    <div className="space-y-4">
      {/* Domínio e Identidade */}
      <PanelHeader
        icon={<Globe className="h-5 w-5" />}
        title="Domínio e Identidade"
        description="Configure o nome e endereço do seu portal."
        iconBg="bg-gradient-to-br from-violet-600 to-purple-700"
      />
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-violet-100 bg-card p-4 dark:border-violet-900/50 sm:grid-cols-2">
        <FieldRow
          label="Nome do Portal"
          hint="Aparece na aba do navegador e no cabeçalho do portal."
        >
          <Input
            value={state.portal_name ?? 'CtLabs'}
            onChange={(e) => set({ portal_name: e.target.value })}
            placeholder="CtLabs"
            className="rounded-xl text-xs font-bold"
          />
        </FieldRow>
        <FieldRow label="Domínio Personalizado" hint="Ex: alunos.minhaescola.com.br">
          <Input
            value={state.custom_domain ?? ''}
            onChange={(e) => set({ custom_domain: e.target.value })}
            placeholder="Ex: alunos.minhaescola.com.br"
            className="rounded-xl text-xs font-bold"
          />
        </FieldRow>
      </div>

      {/* SEO Global */}
      <PanelHeader
        icon={<Search className="h-5 w-5" />}
        title="SEO Global"
        description="Otimize como seu portal aparece nos motores de busca."
        iconBg="bg-gradient-to-br from-sky-500 to-blue-600"
      />
      <div className="space-y-3 rounded-2xl border border-sky-100 bg-card p-4 dark:border-sky-900/50">
        <FieldRow label="Título SEO">
          <div className="relative">
            <Input
              value={state.seo_title ?? ''}
              onChange={(e) => set({ seo_title: e.target.value })}
              placeholder="Ex: CtLabs — Cursos de Tecnologia e Concursos"
              className="rounded-xl pr-24 text-xs font-bold"
            />
            <div className="absolute right-1.5 top-1.5 flex gap-1">
              <AiMiniButton
                onClick={() => openAi('title', 'refine')}
                icon={<Wand2 className="h-3 w-3" />}
                label="Refinar com IA"
              />
              <AiMiniButton
                onClick={() => openAi('title', 'instruct')}
                icon={<Sparkles className="h-3 w-3" />}
                label="Instruir IA"
              />
            </div>
          </div>
          <p className={`mt-1 text-[11px] font-bold ${titleStatus.tone}`}>{titleStatus.label}</p>
        </FieldRow>
        <FieldRow label="Descrição SEO">
          <div className="relative">
            <Textarea
              value={state.seo_description ?? ''}
              onChange={(e) => set({ seo_description: e.target.value })}
              placeholder="Descreva seu portal em até 155 caracteres para os resultados de busca."
              className="min-h-[70px] rounded-xl pb-8 text-xs font-bold"
            />
            <div className="absolute bottom-1.5 right-1.5 flex gap-1">
              <AiMiniButton
                onClick={() => openAi('description', 'refine')}
                icon={<Wand2 className="h-3 w-3" />}
                label="Refinar com IA"
              />
              <AiMiniButton
                onClick={() => openAi('description', 'instruct')}
                icon={<Sparkles className="h-3 w-3" />}
                label="Instruir IA"
              />
            </div>
          </div>
          <p className={`mt-1 text-[11px] font-bold ${descStatus.tone}`}>{descStatus.label}</p>
        </FieldRow>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FieldRow
            label="Verificação do Google Search Console (content da meta tag)"
            hint="Cole o código de verificação para vincular o portal ao Search Console e liberar indexação e relatórios de busca."
          >
            <Input
              value={state.google_site_verification ?? ''}
              onChange={(e) => set({ google_site_verification: e.target.value })}
              placeholder="Ex: d1A2b3C4e5F6g7H8i9J0kL_mNoPqRsTuVwXyZ"
              className="rounded-xl font-mono text-xs"
            />
            <p className="text-[10px] text-muted-foreground">Label: google-site-verification</p>
          </FieldRow>
          <FieldRow
            label="Google Analytics (Measurement ID / ID da Métrica GA4)"
            hint="Ao preencher, o script oficial gtag.js é carregado e rastreia automaticamente as mudanças de rota. Sem ID, nada carrega."
          >
            <Input
              value={state.ga4_measurement_id ?? ''}
              onChange={(e) => set({ ga4_measurement_id: e.target.value })}
              placeholder="G-XXXXXXXXXX"
              className={`rounded-xl font-mono text-xs ${ga4Invalid(state.ga4_measurement_id) ? 'border-rose-400 focus-visible:ring-rose-300' : ''}`}
            />
            {ga4Invalid(state.ga4_measurement_id) && (
              <p className="text-[11px] font-bold text-rose-600">
                Formato inválido — use G-XXXXXXXXXX (GA4) ou UA-XXXXXXX-X (Universal).
              </p>
            )}
          </FieldRow>
        </div>
      </div>

      {/* Ferramentas de Conversão */}
      <PanelHeader
        icon={<Megaphone className="h-5 w-5" />}
        title="Ferramentas de Conversão"
        description="Ative gatilhos mentais e ferramentas para aumentar suas vendas."
        iconBg="bg-gradient-to-br from-pink-500 to-rose-600"
      />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <ToggleRow
          icon={<Users className="h-4 w-4" />}
          title="Social Proof (Prova Social)"
          description="Mostra notificações de compras recentes"
          checked={state.conv_social_proof ?? false}
          onCheckedChange={(v) => set({ conv_social_proof: v })}
        />
        <ToggleRow
          icon={<Timer className="h-4 w-4" />}
          iconBg="bg-gradient-to-br from-amber-400 to-orange-500"
          title="Timer de Urgência"
          description="Exibe contador regressivo em páginas de checkout"
          checked={state.conv_timer_urgencia ?? false}
          onCheckedChange={(v) => set({ conv_timer_urgencia: v })}
        />
        <ToggleRow
          icon={<LogOut className="h-4 w-4" />}
          iconBg="bg-gradient-to-br from-rose-500 to-red-600"
          title="Exit Intent Popup"
          description="Mostra oferta quando o usuário tenta sair da página"
          checked={state.conv_exit_intent ?? false}
          onCheckedChange={(v) => set({ conv_exit_intent: v })}
        />
        <ToggleRow
          icon={<MessageCircle className="h-4 w-4" />}
          iconBg="bg-gradient-to-br from-emerald-500 to-teal-600"
          title="Chat ao Vivo"
          description="Habilita widget de suporte no canto da tela"
          checked={state.conv_chat_ao_vivo ?? false}
          onCheckedChange={(v) => set({ conv_chat_ao_vivo: v })}
        />
      </div>

      {/* SEO de Landing Pages */}
      <PanelHeader
        icon={<BarChart3 className="h-5 w-5" />}
        title="SEO de Landing Pages"
        description="Gerencie metadados SEO individuais para cada landing page do portal."
        iconBg="bg-gradient-to-br from-violet-500 to-purple-600"
      />
      <div className="space-y-3 rounded-2xl border border-violet-100 bg-card p-4 dark:border-violet-900/50">
        <FieldRow label="Selecionar Landing Page">
          <select
            value={selectedLanding}
            onChange={(e) => selectLanding(e.target.value)}
            className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs font-bold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
          >
            <option value="">Escolha uma página</option>
            {landings.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </FieldRow>
        {selectedLanding ? (
          <>
            <FieldRow
              label="Título da página"
              hint={`Atual na landing: ${selectedLandingData?.title || '—'}`}
            >
              <Input
                value={landingTitle}
                onChange={(e) => setLandingTitle(e.target.value)}
                placeholder="Título SEO desta landing"
                className="rounded-xl text-xs font-bold"
              />
            </FieldRow>
            <FieldRow
              label="Descrição da página"
              hint={`Atual na landing: ${selectedLandingData?.description || '—'}`}
            >
              <Textarea
                value={landingDesc}
                onChange={(e) => setLandingDesc(e.target.value)}
                placeholder="Descrição SEO desta landing"
                className="min-h-[70px] rounded-xl text-xs font-bold"
              />
            </FieldRow>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">
            Nenhuma landing page selecionada — escolha uma para editar os metadados.
          </p>
        )}
      </div>

      <SaveButton saving={saving} onClick={() => void save()} />

      {/* Modal IA */}
      <Dialog open={aiOpen} onOpenChange={setAiOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-black">
              <Sparkles className="h-4 w-4 text-violet-500" />
              {aiMode === 'refine' ? 'Refinar com IA' : 'Instruir IA'} —{' '}
              {aiField === 'title' ? 'Título SEO' : 'Descrição SEO'}
            </DialogTitle>
          </DialogHeader>
          {aiMode === 'instruct' && (
            <div className="space-y-1.5">
              <Label className="text-xs font-black">Instrução para a IA</Label>
              <Textarea
                value={aiInstruction}
                onChange={(e) => setAiInstruction(e.target.value)}
                placeholder="Ex: destaque o selo de aprovação e o nome da escola…"
                className="min-h-[70px] rounded-xl text-xs font-bold"
              />
            </div>
          )}
          <div className="flex gap-2">
            <Button
              type="button"
              disabled={aiBusy}
              onClick={() => void runAi()}
              className="h-9 flex-1 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-xs font-black text-white hover:opacity-90"
            >
              {aiBusy ? (
                <>
                  <LoaderCircle className="mr-2 h-3.5 w-3.5 animate-spin" />
                  Gerando…
                </>
              ) : (
                'Gerar texto'
              )}
            </Button>
            {aiResult && (
              <Button
                type="button"
                variant="outline"
                onClick={applyAi}
                className="h-9 rounded-xl text-xs font-black"
              >
                Aplicar
              </Button>
            )}
          </div>
          {aiResult && (
            <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-3 text-xs leading-relaxed text-foreground dark:border-violet-900/50 dark:bg-violet-950/20">
              {aiResult}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function AiMiniButton({
  onClick,
  icon,
  label,
}: {
  onClick: () => void
  icon: ReactNode
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="grid h-7 w-7 place-items-center rounded-lg border border-violet-200 bg-background text-violet-600 shadow-xs transition hover:bg-violet-50 dark:border-violet-900/50 dark:hover:bg-violet-950/40"
    >
      {icon}
    </button>
  )
}

function ga4Invalid(id: string | undefined): boolean {
  const v = (id || '').trim()
  if (!v) return false
  return !/^G-[A-Z0-9]{6,}$/i.test(v) && !/^UA-\d{4,}-\d{1,}$/i.test(v)
}

function LoadingBlock() {
  return (
    <div className="grid min-h-52 place-items-center rounded-2xl border border-violet-100 bg-card/50 dark:border-violet-900/50">
      <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
        <LoaderCircle className="h-4 w-4 animate-spin text-violet-500" />
        Carregando seção…
      </div>
    </div>
  )
}
