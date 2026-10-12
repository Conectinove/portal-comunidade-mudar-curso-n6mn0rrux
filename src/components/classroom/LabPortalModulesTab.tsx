// src/components/classroom/LabPortalModulesTab.tsx
// Aba "Portal & Módulos" do painel Admin Master do Laboratório Prático:
// Configuração do Portal (identidade/SEO), Informações do Portal, Tema & Cores,
// Tipografia, Layout & Componentes, Código Personalizado e Módulos (19 grupos).
import React, { useMemo } from 'react'
import { AlertTriangle, Globe, Info, Palette, Type, LayoutGrid, Code2, Boxes } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  LabPortalConfig,
  LabPortalTemaConfig,
  LabPortalLayoutConfig,
  LabPortalCodigoConfig,
  LabModulosConfig,
} from '@/services/labConfig'

interface LabPortalModulesTabProps {
  portal: LabPortalConfig
  portalTema: LabPortalTemaConfig
  portalLayout: LabPortalLayoutConfig
  portalCodigo: LabPortalCodigoConfig
  modulos: LabModulosConfig
  onUpdate: (patch: {
    portal?: Partial<LabPortalConfig>
    portal_tema?: Partial<LabPortalTemaConfig>
    portal_layout?: Partial<LabPortalLayoutConfig>
    portal_codigo?: Partial<LabPortalCodigoConfig>
    modulos?: Partial<LabModulosConfig>
  }) => void
}

/* ============================ Paleta de cores ============================ */
const PALETTE_OPTIONS: { key: string; label: string; color: string }[] = [
  { key: 'amber', label: 'amber', color: '#f59e0b' },
  { key: 'emerald', label: 'emerald', color: '#10b981' },
  { key: 'blue', label: 'blue', color: '#3b82f6' },
  { key: 'purple', label: 'purple', color: '#a855f7' },
  { key: 'rose', label: 'rose', color: '#f43f5e' },
  { key: 'slate', label: 'slate', color: '#64748b' },
  { key: 'orange', label: 'orange', color: '#f97316' },
  { key: 'teal', label: 'teal', color: '#14b8a6' },
]

const FONT_OPTIONS = [
  'Plus Jakarta Sans',
  'DM Sans',
  'Inter',
  'Poppins',
  'Quicksand',
  'Montserrat',
  'Lato',
]

/* ============================ Definição dos módulos ============================ */
type ModuleTag = 'Core' | 'IA' | 'Dev'

interface ModuleDef {
  key: keyof LabModulosConfig
  label: string
  desc: string
  tag?: ModuleTag
}

interface ModuleGroupDef {
  id: string
  title: string
  subtitle: string
  icon: string
  counted: boolean
  modules: ModuleDef[]
}

const MODULE_GROUPS: ModuleGroupDef[] = [
  {
    id: 'nucleo',
    title: 'Núcleo Educacional',
    subtitle: 'Funcionalidades essenciais de ensino e aprendizagem',
    icon: '🎓',
    counted: true,
    modules: [
      {
        key: 'quizzes_interativos',
        label: 'Quizzes Interativos',
        desc: 'MCQ em vídeos, avaliações e exercícios práticos',
        tag: 'Core',
      },
      {
        key: 'certificados',
        label: 'Certificados',
        desc: 'Emissão automática com templates personalizáveis',
        tag: 'Core',
      },
      {
        key: 'laboratorio_pratico',
        label: 'Laboratório Prático',
        desc: 'Exercícios, sandbox, desafios e projetos práticos',
      },
      { key: 'scorm_xapi', label: 'SCORM / xAPI', desc: 'Importar conteúdo de LMS externos' },
    ],
  },
  {
    id: 'engajamento',
    title: 'Engajamento & Retenção',
    subtitle: 'Gamificação, comunidade e desenvolvimento contínuo',
    icon: '🔥',
    counted: true,
    modules: [
      { key: 'gamificacao', label: 'Gamificação', desc: 'XP, níveis, badges e ranking' },
      {
        key: 'streaks_habitos',
        label: 'Streaks & Hábitos',
        desc: 'Sequências diárias, metas e recompensas',
      },
      {
        key: 'mentoria',
        label: 'Mentoria',
        desc: 'Agendamento, sessões e acompanhamento de mentores',
      },
      {
        key: 'portfolio',
        label: 'Portfólio',
        desc: 'Construção de portfólio profissional com projetos',
      },
      { key: 'foruns', label: 'Fóruns', desc: 'Discussões por curso, módulo ou tema' },
      {
        key: 'aulas_ao_vivo',
        label: 'Aulas ao Vivo',
        desc: 'Streaming e videoconferência integrada',
      },
    ],
  },
  {
    id: 'operacional',
    title: 'Operacional',
    subtitle: 'Ferramentas de gestão e automação',
    icon: '🧰',
    counted: true,
    modules: [
      { key: 'pagamentos', label: 'Pagamentos', desc: 'Asaas: cobranças, links, assinaturas' },
      { key: 'chat', label: 'Chat', desc: 'WhatsApp e chat interno' },
      { key: 'analytics', label: 'Analytics', desc: 'Dashboards, relatórios e métricas' },
      { key: 'webhooks', label: 'Webhooks', desc: 'Integração com sistemas externos' },
      { key: 'notificacoes', label: 'Notificações', desc: 'Push, e-mail e SMS' },
      {
        key: 'assistente_ia',
        label: 'Assistente IA',
        desc: 'Tutor inteligente, resumos, recomendações',
        tag: 'IA',
      },
      { key: 'marketplace', label: 'Marketplace', desc: 'Catálogo de profissionais e serviços' },
      { key: 'blog_conteudo', label: 'Blog / Conteúdo', desc: 'Artigos e notícias do portal' },
      { key: 'calendario', label: 'Calendário', desc: 'Agenda de eventos e aulas' },
    ],
  },
  {
    id: 'seguranca',
    title: 'Segurança',
    subtitle: 'Autenticação e controle de acesso',
    icon: '🔒',
    counted: false,
    modules: [
      {
        key: 'two_fa_required',
        label: '2FA Obrigatório',
        desc: 'Exigir autenticação em dois fatores para todos os usuários',
      },
      {
        key: 'ip_whitelisting',
        label: 'IP Whitelisting',
        desc: 'Restringir acesso admin a IPs específicos',
      },
    ],
  },
  {
    id: 'performance',
    title: 'Performance & Infraestrutura',
    subtitle: 'Cache, CDN e rate limiting',
    icon: '⚡',
    counted: false,
    modules: [
      {
        key: 'rate_limiting_api',
        label: 'Rate Limiting API',
        desc: 'Limitar requisições por minuto',
      },
      { key: 'cdn_ativo', label: 'CDN Ativo', desc: 'Distribuir assets via CDN global' },
    ],
  },
  {
    id: 'dominio',
    title: 'Domínio & White Label',
    subtitle: 'Personalização de marca',
    icon: '🌐',
    counted: false,
    modules: [
      { key: 'white_label', label: 'White Label', desc: 'Remover branding da plataforma' },
      {
        key: 'multi_tenant',
        label: 'Multi-Tenant',
        desc: 'Suporte a múltiplas instâncias isoladas',
      },
    ],
  },
  {
    id: 'operacional_modo',
    title: 'Modo Operacional',
    subtitle: 'Opções de manutenção e debug',
    icon: '🛠️',
    counted: false,
    modules: [
      {
        key: 'maintenance_mode_module',
        label: 'Modo Manutenção',
        desc: 'Exibir página de manutenção para visitantes',
      },
      {
        key: 'debug_mode',
        label: 'Modo Debug',
        desc: 'Ativar logs detalhados e ferramentas de diagnóstico',
        tag: 'Dev',
      },
    ],
  },
]

/** Valida o JSON Raw digitado (usado pela aba e no salvar do painel). */
export function validateJsonRaw(raw: string): { ok: boolean; error?: string } {
  const trimmed = (raw || '').trim()
  if (!trimmed) return { ok: true }
  try {
    JSON.parse(trimmed)
    return { ok: true }
  } catch (err: any) {
    return { ok: false, error: err?.message || 'JSON inválido' }
  }
}

/* ============================ Helpers visuais ============================ */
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

function Field({
  label,
  hint,
  children,
  className = '',
}: {
  label: string
  hint?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <Label className="text-xs font-bold">{label}</Label>
      {children}
      {hint && <p className="text-[11px] text-neutral-500">{hint}</p>}
    </div>
  )
}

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

function ModuleRow({
  def,
  checked,
  onCheckedChange,
}: {
  def: ModuleDef
  checked: boolean
  onCheckedChange: (val: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-800 gap-3">
      <div className="space-y-0.5 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <Label className="text-xs font-bold cursor-pointer">{def.label}</Label>
          {def.tag && (
            <span className="bg-violet-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide">
              {def.tag}
            </span>
          )}
        </div>
        <p className="text-[11px] text-neutral-500">{def.desc}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  )
}

/* ============================ Componente principal ============================ */
export function LabPortalModulesTab({
  portal,
  portalTema,
  portalLayout,
  portalCodigo,
  modulos,
  onUpdate,
}: LabPortalModulesTabProps) {
  const updPortal = (patch: Partial<LabPortalConfig>) => onUpdate({ portal: patch })
  const updTema = (patch: Partial<LabPortalTemaConfig>) => onUpdate({ portal_tema: patch })
  const updLayout = (patch: Partial<LabPortalLayoutConfig>) => onUpdate({ portal_layout: patch })
  const updCodigo = (patch: Partial<LabPortalCodigoConfig>) => onUpdate({ portal_codigo: patch })
  const updMod = (patch: Partial<LabModulosConfig>) => onUpdate({ modulos: patch })

  const jsonRawCheck = useMemo(() => validateJsonRaw(modulos.raw_json), [modulos.raw_json])

  const countedModules = useMemo(
    () =>
      MODULE_GROUPS.filter((g) => g.counted).flatMap((g) =>
        g.modules.map((m) => ({ ...m, groupId: g.id })),
      ),
    [],
  )
  const totalCounted = countedModules.length
  const activeCounted = countedModules.filter((m) => Boolean(modulos[m.key])).length

  const setCountedModules = (value: boolean) => {
    const patch: Partial<LabModulosConfig> = {}
    for (const m of countedModules) {
      ;(patch as Record<string, boolean>)[m.key as string] = value
    }
    updMod(patch)
  }

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-150">
      {/* ============ CONFIGURAÇÃO DO PORTAL (IDENTIDADE / SEO) ============ */}
      <SectionCard
        icon={<Globe className="w-5 h-5 text-violet-600" />}
        title="Configuração do Portal"
        subtitle="Identidade e SEO do portal público"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Nome do Portal">
            <Input
              value={portal.name}
              onChange={(e) => updPortal({ name: e.target.value })}
              placeholder="CtLabs"
              className="text-xs h-10"
            />
          </Field>

          <Field label="Rota (URL)">
            <Input
              value={portal.route}
              onChange={(e) => updPortal({ route: e.target.value })}
              placeholder="/ctlabs"
              className="text-xs h-10 font-mono"
            />
          </Field>

          <Field label="Descrição" className="sm:col-span-2">
            <Textarea
              value={portal.description}
              onChange={(e) => updPortal({ description: e.target.value })}
              rows={2}
              placeholder="Laboratório de cursos, editor avançado e certificação"
              className="text-xs"
            />
          </Field>

          <Field label="Meta Title (SEO)" hint="Título para buscadores">
            <Input
              value={portal.meta_title}
              onChange={(e) => updPortal({ meta_title: e.target.value })}
              placeholder="CtLabs — Cursos, Editor Avançado e Certificação"
              className="text-xs h-10"
            />
          </Field>

          <Field label="Meta Description" hint="Descrição para buscadores">
            <Input
              value={portal.meta_description}
              onChange={(e) => updPortal({ meta_description: e.target.value })}
              placeholder="Pratique, aprenda e certifique-se no CtLabs"
              className="text-xs h-10"
            />
          </Field>

          <Field label="OG Image">
            <Input
              value={portal.og_image}
              onChange={(e) => updPortal({ og_image: e.target.value })}
              placeholder="https://..."
              className="text-xs h-10 font-mono"
            />
          </Field>

          <Field label="Keywords">
            <Input
              value={portal.keywords}
              onChange={(e) => updPortal({ keywords: e.target.value })}
              placeholder="cursos, ead, online"
              className="text-xs h-10"
            />
          </Field>

          <Field label="Canonical URL" className="sm:col-span-2">
            <Input
              value={portal.canonical_url}
              onChange={(e) => updPortal({ canonical_url: e.target.value })}
              placeholder="https://www.mudarcurso.com.br/..."
              className="text-xs h-10 font-mono"
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 pt-3 border-t border-neutral-100 dark:border-neutral-800">
          <ToggleRow
            title="Publicado"
            description="Portal visível para os alunos"
            checked={portal.published}
            onCheckedChange={(val) => updPortal({ published: val })}
          />
          <ToggleRow
            title="Destaque na Home"
            description="Exibir card de destaque na home do portal"
            checked={portal.featured_home}
            onCheckedChange={(val) => updPortal({ featured_home: val })}
          />
          <ToggleRow
            title="noindex"
            description="Não indexar em mecanismos de busca"
            checked={portal.noindex}
            onCheckedChange={(val) => updPortal({ noindex: val })}
          />
        </div>
      </SectionCard>

      {/* ============ INFORMAÇÕES DO PORTAL ============ */}
      <SectionCard
        icon={<Info className="w-5 h-5 text-violet-600" />}
        title="Informações do Portal"
        subtitle="Dados essenciais de identificação e contato"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Tagline">
            <Input
              value={portal.tagline}
              onChange={(e) => updPortal({ tagline: e.target.value })}
              placeholder="Aprenda digitando de verdade"
              className="text-xs h-10"
            />
          </Field>

          <Field label="Mensagem de Boas-vindas">
            <Input
              value={portal.welcome_message}
              onChange={(e) => updPortal({ welcome_message: e.target.value })}
              placeholder="Bem-vindo ao laboratório!"
              className="text-xs h-10"
            />
          </Field>

          <Field label="URL do Logo">
            <Input
              value={portal.logo_url}
              onChange={(e) => updPortal({ logo_url: e.target.value })}
              placeholder="https://..."
              className="text-xs h-10 font-mono"
            />
          </Field>

          <Field label="URL do Favicon">
            <Input
              value={portal.favicon_url}
              onChange={(e) => updPortal({ favicon_url: e.target.value })}
              placeholder="https://..."
              className="text-xs h-10 font-mono"
            />
          </Field>

          <Field label="WhatsApp">
            <Input
              value={portal.whatsapp}
              onChange={(e) => updPortal({ whatsapp: e.target.value })}
              placeholder="(69) 90000-0000"
              className="text-xs h-10"
            />
          </Field>

          <Field label="E-mail de contato">
            <Input
              value={portal.contact_email}
              onChange={(e) => updPortal({ contact_email: e.target.value })}
              placeholder="contato@mudarcurso.com.br"
              className="text-xs h-10"
            />
          </Field>

          <Field label="IDs de Cursos (separados por vírgula)">
            <Input
              value={portal.course_ids}
              onChange={(e) => updPortal({ course_ids: e.target.value })}
              placeholder="101, 102, 103"
              className="text-xs h-10 font-mono"
            />
          </Field>

          <Field label="Máx. Alunos">
            <Input
              type="number"
              min={1}
              value={portal.max_students}
              onChange={(e) => updPortal({ max_students: Number(e.target.value) })}
              className="text-xs h-10"
            />
          </Field>

          <Field label="Fuso Horário">
            <Input
              value={portal.timezone}
              onChange={(e) => updPortal({ timezone: e.target.value })}
              placeholder="America/Sao_Paulo"
              className="text-xs h-10 font-mono"
            />
          </Field>

          <Field label="Idioma">
            <Input
              value={portal.language}
              onChange={(e) => updPortal({ language: e.target.value })}
              placeholder="pt-BR"
              className="text-xs h-10 font-mono"
            />
          </Field>
        </div>

        <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800">
          <ToggleRow
            title="Modo Manutenção"
            description="exibe página de manutenção para visitantes"
            checked={portal.maintenance_mode}
            onCheckedChange={(val) => updPortal({ maintenance_mode: val })}
          />
        </div>
      </SectionCard>

      {/* ============ TEMA & CORES ============ */}
      <SectionCard
        icon={<Palette className="w-5 h-5 text-violet-600" />}
        title="Tema & Cores"
        subtitle="Identidade visual do portal"
      >
        <div className="space-y-1.5">
          <Label className="text-xs font-bold">Paleta</Label>
          <div className="flex flex-wrap gap-2.5">
            {PALETTE_OPTIONS.map((p) => {
              const isActive = portalTema.palette === p.key
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => updTema({ palette: p.key, primary_color: p.color })}
                  title={p.label}
                  className={`flex flex-col items-center gap-1 p-2 rounded-xl border-2 transition ${
                    isActive
                      ? 'border-violet-600 bg-violet-50 dark:bg-violet-950/40'
                      : 'border-neutral-200 dark:border-neutral-800 hover:border-violet-300'
                  }`}
                >
                  <span
                    className="w-9 h-9 rounded-lg shadow-sm"
                    style={{ backgroundColor: p.color }}
                  />
                  <span className="text-[10px] font-bold text-neutral-600 dark:text-neutral-400">
                    {p.label}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-neutral-100 dark:border-neutral-800">
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">Cor Primária</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={portalTema.primary_color || '#8b5cf6'}
                onChange={(e) => updTema({ primary_color: e.target.value })}
                className="w-10 h-10 rounded-lg cursor-pointer border-0 p-0"
              />
              <Input
                value={portalTema.primary_color}
                onChange={(e) => updTema({ primary_color: e.target.value })}
                className="text-xs font-mono h-10"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold">Cor de Destaque</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={portalTema.accent_color || '#ec4899'}
                onChange={(e) => updTema({ accent_color: e.target.value })}
                className="w-10 h-10 rounded-lg cursor-pointer border-0 p-0"
              />
              <Input
                value={portalTema.accent_color}
                onChange={(e) => updTema({ accent_color: e.target.value })}
                className="text-xs font-mono h-10"
              />
            </div>
          </div>
        </div>
      </SectionCard>

      {/* ============ TIPOGRAFIA ============ */}
      <SectionCard
        icon={<Type className="w-5 h-5 text-violet-600" />}
        title="Tipografia"
        subtitle="Fontes e hierarquia de texto"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label="Fonte Display">
            <Select
              value={portalTema.display_font}
              onValueChange={(val) => updTema({ display_font: val })}
            >
              <SelectTrigger className="text-xs h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FONT_OPTIONS.map((f) => (
                  <SelectItem key={f} value={f}>
                    {f}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Fonte Corpo">
            <Select
              value={portalTema.body_font}
              onValueChange={(val) => updTema({ body_font: val })}
            >
              <SelectTrigger className="text-xs h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FONT_OPTIONS.map((f) => (
                  <SelectItem key={f} value={f}>
                    {f}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Tamanho Base (px)">
            <Input
              type="number"
              min={10}
              max={24}
              value={portalTema.base_font_size}
              onChange={(e) => updTema({ base_font_size: Number(e.target.value) })}
              className="text-xs h-10"
            />
          </Field>
        </div>
      </SectionCard>

      {/* ============ LAYOUT & COMPONENTES ============ */}
      <SectionCard
        icon={<LayoutGrid className="w-5 h-5 text-violet-600" />}
        title="Layout & Componentes"
        subtitle="Forma, densidade e comportamento visual"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <Field label="Arredondamento (12px)">
            <Input
              type="number"
              min={0}
              max={32}
              value={portalLayout.border_radius}
              onChange={(e) => updLayout({ border_radius: Number(e.target.value) })}
              className="text-xs h-10"
            />
          </Field>

          <Field label="Densidade">
            <Select
              value={portalLayout.density}
              onValueChange={(val: any) => updLayout({ density: val })}
            >
              <SelectTrigger className="text-xs h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="confortavel">Confortável</SelectItem>
                <SelectItem value="compacta">Compacta</SelectItem>
              </SelectContent>
            </Select>
          </Field>

          <Field label="Estilo do Hero">
            <Select
              value={portalLayout.hero_style}
              onValueChange={(val: any) => updLayout({ hero_style: val })}
            >
              <SelectTrigger className="text-xs h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="gradiente">Gradiente</SelectItem>
                <SelectItem value="solido">Sólido</SelectItem>
                <SelectItem value="imagem">Imagem</SelectItem>
              </SelectContent>
            </Select>
          </Field>

          <Field label="Estilo dos Cards">
            <Select
              value={portalLayout.card_style}
              onValueChange={(val: any) => updLayout({ card_style: val })}
            >
              <SelectTrigger className="text-xs h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="elevado">Elevado (sombra)</SelectItem>
                <SelectItem value="plano">Plano</SelectItem>
                <SelectItem value="contorno">Contorno</SelectItem>
              </SelectContent>
            </Select>
          </Field>

          <Field label="Posição da Navegação">
            <Select
              value={portalLayout.nav_position}
              onValueChange={(val: any) => updLayout({ nav_position: val })}
            >
              <SelectTrigger className="text-xs h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="topo">Topo (horizontal)</SelectItem>
                <SelectItem value="lateral">Lateral (vertical)</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-3 border-t border-neutral-100 dark:border-neutral-800">
          <ToggleRow
            title="Dark Mode Padrão"
            description="Iniciar o portal em modo escuro"
            checked={portalLayout.dark_mode_default}
            onCheckedChange={(val) => updLayout({ dark_mode_default: val })}
          />
          <ToggleRow
            title="Animações"
            description="Transições e micro-interações habilitadas"
            checked={portalLayout.animations}
            onCheckedChange={(val) => updLayout({ animations: val })}
          />
        </div>
      </SectionCard>

      {/* ============ CÓDIGO PERSONALIZADO ============ */}
      <SectionCard
        icon={<Code2 className="w-5 h-5 text-violet-600" />}
        title="Código Personalizado"
        subtitle="Injeção de CSS e scripts no portal público"
      >
        <div className="grid grid-cols-1 gap-4">
          <Field label="CSS Customizado">
            <Textarea
              value={portalCodigo.custom_css}
              onChange={(e) => updCodigo({ custom_css: e.target.value })}
              rows={4}
              placeholder={':root { --brand: #8b5cf6; }'}
              className="text-xs font-mono"
            />
          </Field>

          <Field label="Script no Header">
            <Textarea
              value={portalCodigo.header_script}
              onChange={(e) => updCodigo({ header_script: e.target.value })}
              rows={3}
              placeholder="<script>...</script>"
              className="text-xs font-mono"
            />
          </Field>

          <Field label="Script no Footer">
            <Textarea
              value={portalCodigo.footer_script}
              onChange={(e) => updCodigo({ footer_script: e.target.value })}
              rows={3}
              placeholder="<script>...</script>"
              className="text-xs font-mono"
            />
          </Field>
        </div>
      </SectionCard>

      {/* ============ MÓDULOS ============ */}
      <SectionCard
        icon={<Boxes className="w-5 h-5 text-violet-600" />}
        title="Módulos"
        subtitle="Ative ou desative os módulos do laboratório"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Badge className="bg-violet-600 text-white text-[11px] font-bold px-3 py-1 rounded-full">
            {activeCounted} de {totalCounted} módulos ativos
          </Badge>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => setCountedModules(true)}
              className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-xl h-8"
            >
              Ativar Todos
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setCountedModules(false)}
              className="text-xs h-8 rounded-xl border-neutral-300 dark:border-neutral-700"
            >
              Desativar Todos
            </Button>
          </div>
        </div>

        <div className="space-y-5">
          {MODULE_GROUPS.map((group) => (
            <div
              key={group.id}
              className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-3"
            >
              <div>
                <h4 className="text-xs font-black uppercase tracking-wide text-neutral-800 dark:text-neutral-200 flex items-center gap-2">
                  <span>{group.icon}</span> {group.title}
                </h4>
                <p className="text-[11px] text-neutral-500">{group.subtitle}</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {group.modules.map((m) => (
                  <ModuleRow
                    key={m.key as string}
                    def={m}
                    checked={Boolean(modulos[m.key])}
                    onCheckedChange={(val) => updMod({ [m.key]: val } as Partial<LabModulosConfig>)}
                  />
                ))}
              </div>

              {/* Configurações numéricas / seletores extras do grupo */}
              {group.id === 'seguranca' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <Field label="Timeout de Sessão (min)">
                    <Input
                      type="number"
                      min={1}
                      value={modulos.session_timeout_min}
                      onChange={(e) => updMod({ session_timeout_min: Number(e.target.value) })}
                      className="text-xs h-10"
                    />
                  </Field>
                  <Field label="Limite de Upload (MB)">
                    <Input
                      type="number"
                      min={1}
                      value={modulos.upload_limit_mb}
                      onChange={(e) => updMod({ upload_limit_mb: Number(e.target.value) })}
                      className="text-xs h-10"
                    />
                  </Field>
                </div>
              )}

              {group.id === 'performance' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <Field label="Requisições/min">
                    <Input
                      type="number"
                      min={1}
                      value={modulos.requests_per_min}
                      onChange={(e) => updMod({ requests_per_min: Number(e.target.value) })}
                      className="text-xs h-10"
                      disabled={!modulos.rate_limiting_api}
                    />
                  </Field>
                  <Field label="Estratégia de Cache">
                    <Select
                      value={modulos.cache_strategy}
                      onValueChange={(val: any) => updMod({ cache_strategy: val })}
                    >
                      <SelectTrigger className="text-xs h-10">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="em_memoria">Em memória</SelectItem>
                        <SelectItem value="redis">Redis</SelectItem>
                        <SelectItem value="arquivo">Arquivo</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Backup Automático">
                    <Select
                      value={modulos.backup_automatico}
                      onValueChange={(val: any) => updMod({ backup_automatico: val })}
                    >
                      <SelectTrigger className="text-xs h-10">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="diario">Diário</SelectItem>
                        <SelectItem value="semanal">Semanal</SelectItem>
                        <SelectItem value="desativado">Desativado</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
              )}

              {group.id === 'dominio' && (
                <div className="pt-1">
                  <Field label="Domínio Customizado">
                    <Input
                      value={modulos.custom_domain}
                      onChange={(e) => updMod({ custom_domain: e.target.value })}
                      placeholder="portal.seudominio.com.br"
                      className="text-xs h-10 font-mono"
                    />
                  </Field>
                </div>
              )}

              {group.id === 'operacional_modo' && (
                <div className="pt-1 space-y-1.5">
                  <Field label="Configuração JSON Raw">
                    <Textarea
                      value={modulos.raw_json}
                      onChange={(e) => updMod({ raw_json: e.target.value })}
                      rows={3}
                      placeholder='{ "chave": "valor" }'
                      className={`text-xs font-mono ${
                        jsonRawCheck.ok ? '' : 'border-red-400 focus:ring-red-400'
                      }`}
                    />
                  </Field>
                  {!jsonRawCheck.ok && (
                    <p className="text-[11px] text-red-600 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      JSON inválido: {jsonRawCheck.error}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  )
}
