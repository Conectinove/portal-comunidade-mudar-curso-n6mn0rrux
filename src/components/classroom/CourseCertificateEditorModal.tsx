import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { CourseCertificateTemplate } from '@/types/community'
import {
  getCourseCertificateTemplate,
  saveCourseCertificateTemplate,
  listCourseModules,
} from '@/services/community'
import { downloadCertificatePdf } from '@/lib/certificatePdf'
import { QRCodeRenderer } from '@/components/common/QRCodeRenderer'
import { toast } from 'sonner'
import {
  Award,
  Download,
  Eye,
  Settings,
  ShieldCheck,
  QrCode,
  Layers,
  BookOpen,
  Sparkles,
  RefreshCw,
  Plus,
  Trash2,
} from 'lucide-react'
import { BrandLogo, BRAND_INFO } from '@/components/common/BrandLogo'

interface CourseCertificateEditorModalProps {
  open: boolean
  onClose: () => void
  courseSlug?: string
  studentName?: string
  onTemplateSaved?: (tpl: CourseCertificateTemplate) => void
}

const COLOR_PRESETS = [
  {
    id: 'roxo-rosa',
    name: 'Roxo → Rosa (Planner 360)',
    bg: 'from-purple-600 to-pink-500',
    primaryHex: '#7c3aed',
  },
  {
    id: 'violeta',
    name: 'Violeta Profundo',
    bg: 'from-purple-900 to-violet-700',
    primaryHex: '#581c87',
  },
  {
    id: 'dourado',
    name: 'Dourado Acadêmico',
    bg: 'from-amber-600 to-yellow-500',
    primaryHex: '#b45309',
  },
  {
    id: 'azul',
    name: 'Azul Executivo',
    bg: 'from-blue-700 to-cyan-500',
    primaryHex: '#2563eb',
  },
] as const

export function CourseCertificateEditorModal({
  open,
  onClose,
  courseSlug = 'domine-informatica',
  studentName = 'Aluno Oficial Planner 360',
  onTemplateSaved,
}: CourseCertificateEditorModalProps) {
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('preview')
  const [previewSide, setPreviewSide] = useState<'frente' | 'verso'>('frente')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(false)
  const [pullingModules, setPullingModules] = useState(false)
  const [demoCode] = useState(() => 'MC-CERT-7X89K2')

  const [template, setTemplate] = useState<CourseCertificateTemplate>({
    titleText: 'CERTIFICADO DE CONCLUSÃO',
    instituteName: 'COMUNIDADE MUDARCURSO · PLANNER 360',
    programSubtitle: 'Programa Oficial de Capacitação, Foco e Constância nos Estudos',
    signer1Name: 'Comunidade MudarCurso',
    signer1Role: 'Coordenação Pedagógica & Metodologia 360',
    signer2Name: 'Instituto Conectinove Educação',
    signer2Role: 'Direção Acadêmica & Certificação Oficial',
    completionText:
      'concluiu com êxito todas as 24 aulas práticas e teóricas da Formação Oficial de Informática Essencial na Sala de Aula da Comunidade MudarCurso, perfazendo a carga horária de 6 horas de estudos práticos.',
    durationHours: 6,
    colorPreset: 'roxo-rosa',
    layoutStyle: 'gradiente',
    showScore: true,
    minPassingScore: 80,
    showQrCode: true,
    layoutMode: 'frente-verso',
    backTemplate: {
      showSyllabus: true,
      showQrCode: true,
      showIssueDate: true,
      showVerificationCode: true,
      observationsText:
        'Documento emitido conforme a Lei de Diretrizes e Bases da Educação Nacional (LDB 9.394/96) e Decreto Federal 5.154/04 como curso livre de capacitação profissional.',
      modulesList: [
        'Módulo 1: Introdução ao Ambiente Digital & Sistema Operacional',
        'Módulo 2: Digitação Profissional, Produtividade & Atalhos do Teclado',
        'Módulo 3: Ferramentas de Escritório: Editor de Textos & Documentos Técnicos',
        'Módulo 4: Planilhas Inteligentes: Funções, Fórmulas & Controle Financeiro',
        'Módulo 5: Internet Segura, Gestão de Arquivos em Nuvem & E-mails Profissionais',
        'Módulo 6: Inteligência Artificial no Trabalho & Ferramentas Modernas',
      ],
    },
  })

  useEffect(() => {
    if (open) {
      void loadTemplate()
    }
  }, [open, courseSlug])

  const loadTemplate = async () => {
    setLoading(true)
    try {
      const tpl = await getCourseCertificateTemplate(courseSlug)
      // Garantir integridade dos campos novos
      setTemplate({
        ...tpl,
        showQrCode: tpl.showQrCode ?? true,
        layoutMode: tpl.layoutMode ?? 'frente-verso',
        backTemplate: tpl.backTemplate || {
          showSyllabus: true,
          showQrCode: true,
          showIssueDate: true,
          showVerificationCode: true,
          observationsText:
            'Documento emitido conforme a Lei de Diretrizes e Bases da Educação Nacional (LDB 9.394/96) e Decreto Federal 5.154/04.',
          modulesList: [
            'Módulo 1: Introdução ao Ambiente Digital',
            'Módulo 2: Produtividade e Ferramentas Práticas',
            'Módulo 3: Metodologia de Foco & Constância',
          ],
        },
      })
    } catch {
      toast.error('Erro ao carregar configurações do certificado')
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await saveCourseCertificateTemplate(template, courseSlug)
      toast.success('Template do certificado salvo com sucesso!')
      onTemplateSaved?.(template)
      onClose()
    } catch (err: any) {
      toast.error(err.message || 'Erro ao salvar template do certificado')
    } finally {
      setSaving(false)
    }
  }

  const handlePullModulesFromCourse = async () => {
    setPullingModules(true)
    try {
      const realModules = await listCourseModules()
      if (realModules.length > 0) {
        const sorted = [...realModules].sort((a, b) => (a.order || 0) - (b.order || 0))
        const list = sorted.map(
          (m, idx) =>
            `${m.badge_label || `Módulo ${idx + 1}`}: ${m.title || 'Módulo do Curso'}${
              m.tecnica_text ? ` — ${m.tecnica_text}` : ''
            }`,
        )
        setTemplate((prev) => ({
          ...prev,
          backTemplate: {
            ...prev.backTemplate,
            showSyllabus: true,
            showQrCode: true,
            showIssueDate: true,
            showVerificationCode: true,
            modulesList: list,
          },
        }))
        toast.success(`${list.length} módulos reais importados para o verso com sucesso!`)
      } else {
        toast.info('Nenhum módulo cadastrado encontrado no banco. Mantivemos a grade atual.')
      }
    } catch {
      toast.error('Não foi possível buscar módulos do curso agora.')
    } finally {
      setPullingModules(false)
    }
  }

  const handleDownloadDemo = async () => {
    try {
      await downloadCertificatePdf({
        userName: studentName,
        track: 'Informática Essencial',
        hours: template.durationHours || 6,
        lessonsCount: 24,
        issueDate: new Date().toLocaleDateString('pt-BR'),
        verificationCode: demoCode,
        template,
      })
      toast.success(
        template.layoutMode === 'frente-verso'
          ? 'Certificado PDF completo (Frente e Verso) baixado!'
          : 'Certificado PDF (Só Frente) baixado!',
      )
    } catch {
      toast.error('Erro ao gerar certificado em PDF.')
    }
  }

  const getBorderColorClass = () => {
    switch (template.colorPreset) {
      case 'dourado':
        return 'border-amber-400 bg-amber-50/20'
      case 'azul':
        return 'border-blue-400 bg-blue-50/20'
      case 'violeta':
        return 'border-purple-500 bg-purple-50/20'
      default:
        return 'border-fuchsia-400 bg-fuchsia-50/20'
    }
  }

  const getPrimaryTextColorClass = () => {
    switch (template.colorPreset) {
      case 'dourado':
        return 'text-amber-700 dark:text-amber-400'
      case 'azul':
        return 'text-blue-700 dark:text-blue-400'
      case 'violeta':
        return 'text-purple-800 dark:text-purple-300'
      default:
        return 'text-violet-700 dark:text-violet-300'
    }
  }

  const validationUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/validar/${demoCode}`
      : `https://www.mudarcurso.com.br/validar/${demoCode}`

  const isTwoSided = template.layoutMode === 'frente-verso'

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[95vh] max-w-4xl overflow-y-auto rounded-3xl border border-violet-200/80 bg-card p-6 text-card-foreground shadow-2xl backdrop-blur-md dark:border-violet-800/60 sm:p-7">
        <DialogHeader>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 text-violet-600 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800/50 shadow-2xs">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-black tracking-tight flex items-center gap-2 text-foreground">
                  <span>🏅 Edição Avançada do Certificado Oficial</span>
                </DialogTitle>
                <p className="text-xs text-muted-foreground leading-tight mt-0.5">
                  Layout Frente e Verso com QR Code escaneável, grade programática e validação
                  pública.
                </p>
              </div>
            </div>

            {/* SELETOR DE LAYOUT FRENTE / FRENTE E VERSO (PILL ROXO->ROSA) */}
            <div className="flex items-center gap-1 p-1 rounded-2xl bg-violet-100/70 dark:bg-violet-950/50 border border-violet-200/70 dark:border-violet-800/50 shrink-0">
              <button
                type="button"
                onClick={() => setTemplate({ ...template, layoutMode: 'frente' })}
                className={`text-xs font-black py-1.5 px-3 rounded-xl transition-all ${
                  template.layoutMode === 'frente'
                    ? 'gradient-button text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Só Frente
              </button>
              <button
                type="button"
                onClick={() => setTemplate({ ...template, layoutMode: 'frente-verso' })}
                className={`text-xs font-black py-1.5 px-3 rounded-xl transition-all ${
                  template.layoutMode === 'frente-verso'
                    ? 'gradient-button text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Frente e Verso 📄
              </button>
            </div>
          </div>
        </DialogHeader>

        {/* Abas Superiores: Prévia ao Vivo vs Edição */}
        <div className="flex items-center gap-2 p-1 rounded-2xl bg-violet-100/60 dark:bg-violet-950/40 border border-violet-200/60 dark:border-violet-900/40 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl transition-all ${
              activeTab === 'preview'
                ? 'bg-card text-foreground shadow-xs font-black'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Prévia ao Vivo ({isTwoSided ? 'Frente & Verso' : 'Frente'})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('editor')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl transition-all ${
              activeTab === 'editor'
                ? 'bg-card text-foreground shadow-xs font-black'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Configurações & Verso</span>
          </button>
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs text-muted-foreground font-bold">
            Carregando template...
          </div>
        ) : activeTab === 'preview' ? (
          /* ========================================================
             ABA 1: PRÉVIA AO VIVO RENDERIZADA EM TEMPO REAL
             ======================================================== */
          <div className="space-y-4 pt-1">
            {/* Controles de Lado no modo Frente e Verso */}
            {isTwoSided && (
              <div className="flex items-center justify-between pb-1">
                <span className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-violet-600" />
                  Modo <strong>Frente e Verso</strong> ativado (exporta 2 páginas no PDF oficial).
                </span>
                <div className="flex items-center gap-1.5 bg-violet-100/70 dark:bg-violet-950/50 p-1 rounded-xl text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setPreviewSide('frente')}
                    className={`py-1 px-3 rounded-lg transition-all ${
                      previewSide === 'frente'
                        ? 'bg-card text-foreground font-black shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    1. Frente
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewSide('verso')}
                    className={`py-1 px-3 rounded-lg transition-all ${
                      previewSide === 'verso'
                        ? 'bg-card text-foreground font-black shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    2. Verso (Grade & QR)
                  </button>
                </div>
              </div>
            )}

            {/* Renderização do Lado: FRENTE ou VERSO */}
            {previewSide === 'frente' || !isTwoSided ? (
              /* ================= FRENTE ================= */
              <div
                className={`p-6 sm:p-8 rounded-3xl border-2 ${getBorderColorClass()} bg-card text-card-foreground shadow-xl relative overflow-hidden transition-all`}
              >
                {/* Indicador de Lado */}
                <div className="absolute top-3 left-4 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 dark:bg-violet-900/60 dark:text-violet-200">
                  Frente do Certificado
                </div>

                {/* Faixas Superior e Inferior */}
                <div
                  className={`absolute top-0 left-0 right-0 h-2 bg-gradient-to-r ${
                    COLOR_PRESETS.find((c) => c.id === template.colorPreset)?.bg ||
                    'from-purple-600 to-pink-500'
                  }`}
                />
                <div
                  className={`absolute bottom-0 left-0 right-0 h-2 bg-gradient-to-r ${
                    COLOR_PRESETS.find((c) => c.id === template.colorPreset)?.bg ||
                    'from-purple-600 to-pink-500'
                  }`}
                />

                {/* Cabeçalho da Instituição com Logo Oficial */}
                <div className="text-center space-y-1 pt-2">
                  <div className="flex justify-center mb-1">
                    <BrandLogo
                      variant="horizontal"
                      size="md"
                      className="h-8 sm:h-9"
                      interactive={false}
                      animateEntrance={false}
                    />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                    {template.instituteName || BRAND_INFO.name}
                  </span>
                  <p className="text-[9px] text-muted-foreground">{template.programSubtitle}</p>
                  <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground pt-1">
                    {template.titleText}
                  </h2>
                  <div className="w-16 h-0.5 mx-auto bg-gradient-to-r from-purple-500 to-pink-500 rounded-full" />
                </div>

                {/* Corpo do Certificado */}
                <div className="mt-5 text-center space-y-2">
                  <p className="text-xs text-muted-foreground">
                    Certificamos para os devidos fins legais que
                  </p>
                  <div
                    className={`text-xl sm:text-2xl font-black ${getPrimaryTextColorClass()} tracking-tight`}
                  >
                    {studentName}
                  </div>
                  <p className="text-xs text-foreground/90 max-w-xl mx-auto leading-relaxed pt-1">
                    {template.completionText}
                  </p>
                </div>

                {/* Selo Central de Aprovação */}
                <div className="mt-4 flex justify-center">
                  <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-2xl border border-violet-300 dark:border-violet-800 bg-violet-50/60 dark:bg-violet-950/40 text-xs font-black text-violet-700 dark:text-violet-300 shadow-2xs">
                    <ShieldCheck className="h-4 w-4" />
                    <span>TODAS AS AULAS DOMINADAS (100%)</span>
                    {template.showScore && (
                      <span className="text-[10px] font-normal text-muted-foreground">
                        · Nota Mínima: {template.minPassingScore}%
                      </span>
                    )}
                  </div>
                </div>

                {/* Duas Assinaturas Reais e QR Code opcional */}
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end pt-5 border-t border-violet-100 dark:border-violet-900/40 text-center">
                  <div className="space-y-1">
                    <div className="w-3/4 mx-auto border-t border-muted-foreground/40 pt-1" />
                    <strong className="block text-xs font-bold text-foreground">
                      {template.signer1Name}
                    </strong>
                    <span className="text-[10px] text-muted-foreground block">
                      {template.signer1Role}
                    </span>
                  </div>

                  {/* QR Code Real centralizado */}
                  <div className="flex flex-col items-center justify-center space-y-1">
                    {template.showQrCode ? (
                      <div className="flex flex-col items-center p-1.5 rounded-xl bg-white text-slate-900 shadow-sm border border-slate-200">
                        <QRCodeRenderer
                          value={validationUrl}
                          size={54}
                          fgColor={
                            COLOR_PRESETS.find((c) => c.id === template.colorPreset)?.primaryHex ||
                            '#7c3aed'
                          }
                        />
                        <span className="text-[8px] font-mono font-bold text-slate-700 mt-0.5">
                          {demoCode}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[10px] text-muted-foreground">QR Oculto</span>
                    )}
                    <span className="text-[9px] text-muted-foreground font-semibold">
                      Validação Digital
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="w-3/4 mx-auto border-t border-muted-foreground/40 pt-1" />
                    <strong className="block text-xs font-bold text-foreground">
                      {template.signer2Name}
                    </strong>
                    <span className="text-[10px] text-muted-foreground block">
                      {template.signer2Role}
                    </span>
                  </div>
                </div>

                {/* Rodapé de autenticação */}
                <div className="mt-4 text-center text-[10px] text-muted-foreground">
                  Validação oficial via QR Code ou no link:{' '}
                  <strong className="font-mono text-foreground">{validationUrl}</strong>
                </div>
              </div>
            ) : (
              /* ================= VERSO ================= */
              <div
                className={`p-6 sm:p-7 rounded-3xl border-2 ${getBorderColorClass()} bg-card text-card-foreground shadow-xl relative overflow-hidden transition-all`}
              >
                {/* Indicador de Lado */}
                <div className="absolute top-3 left-4 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-pink-100 text-pink-800 dark:bg-pink-900/60 dark:text-pink-200">
                  Verso do Certificado (Grade Oficial & Registro)
                </div>

                {/* Topo do Verso */}
                <div className="text-center pt-2 pb-4 border-b border-violet-100 dark:border-violet-900/50">
                  <div className="flex justify-center mb-1.5">
                    <BrandLogo
                      variant="horizontal"
                      size="sm"
                      className="h-6"
                      interactive={false}
                      animateEntrance={false}
                    />
                  </div>
                  <h3 className="text-sm font-black tracking-wider uppercase text-foreground">
                    CONTEÚDO PROGRAMÁTICO & REGISTRO ACADÊMICO OFICIAL
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    Portal MudarCurso.com.br · Contato: {BRAND_INFO.contactEmail} · Metodologia
                    Planner 360
                  </p>
                </div>

                <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                  {/* Coluna Esquerda: Lista de Módulos / Competências */}
                  <div className="md:col-span-8 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
                        <BookOpen className="h-3.5 w-3.5 text-violet-600" />
                        Módulos e Competências Desenvolvidas
                      </span>
                      <span className="text-[10px] font-bold text-muted-foreground">
                        {template.backTemplate?.modulesList?.length || 0} módulos
                      </span>
                    </div>

                    <div className="space-y-1.5 p-3 rounded-2xl bg-violet-50/50 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/40 text-xs text-foreground/90 max-h-56 overflow-y-auto">
                      {(
                        template.backTemplate?.modulesList || [
                          'Módulo 1: Introdução ao Ambiente Digital',
                        ]
                      ).map((mod, i) => (
                        <div key={i} className="flex items-start gap-2 text-[11px] leading-tight">
                          <span className="h-1.5 w-1.5 rounded-full bg-violet-600 shrink-0 mt-1.5" />
                          <span>{mod}</span>
                        </div>
                      ))}
                    </div>

                    {template.backTemplate?.observationsText && (
                      <div className="p-3 rounded-2xl bg-muted/40 border text-[10px] text-muted-foreground space-y-1">
                        <strong className="block font-bold text-foreground">
                          Base Legal e Observações:
                        </strong>
                        <p className="leading-relaxed">{template.backTemplate.observationsText}</p>
                      </div>
                    )}
                  </div>

                  {/* Coluna Direita: Box de Autenticação Digital e QR Code */}
                  <div className="md:col-span-4 p-4 rounded-2xl border border-violet-200 dark:border-violet-800 bg-gradient-to-b from-violet-50/60 to-pink-50/30 dark:from-violet-950/40 dark:to-pink-950/20 text-center space-y-3 shadow-xs">
                    <span className="text-[10px] font-black uppercase tracking-widest text-violet-700 dark:text-violet-300 block">
                      Autenticação Digital
                    </span>

                    <div className="flex justify-center">
                      <div className="p-2 rounded-2xl bg-white text-slate-900 shadow-md border border-slate-200 inline-block">
                        <QRCodeRenderer
                          value={validationUrl}
                          size={100}
                          fgColor={
                            COLOR_PRESETS.find((c) => c.id === template.colorPreset)?.primaryHex ||
                            '#7c3aed'
                          }
                        />
                      </div>
                    </div>

                    <div className="space-y-1 text-[10px] text-muted-foreground text-left">
                      <div>
                        <span className="block font-bold text-foreground">Registro Único:</span>
                        <code className="font-mono text-violet-700 dark:text-violet-300 font-black">
                          {demoCode}
                        </code>
                      </div>
                      <div>
                        <span className="block font-bold text-foreground">Carga Horária:</span>
                        <span>{template.durationHours || 6} horas de estudos</span>
                      </div>
                      <div>
                        <span className="block font-bold text-foreground">Data de Emissão:</span>
                        <span>{new Date().toLocaleDateString('pt-BR')}</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-violet-200 dark:border-violet-800/60 text-[9px] text-muted-foreground">
                      Escaneie o QR Code para validar autenticidade na página pública do portal.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Ações de Download e Alternância de Lado */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-violet-100 dark:border-violet-900/40">
              <span className="text-xs text-muted-foreground font-medium">
                Layout ativo: <strong>{template.layoutMode}</strong> · Duração:{' '}
                <strong>{template.durationHours}h</strong> · QR Code:{' '}
                <strong>{template.showQrCode ? 'Sim' : 'Não'}</strong>
              </span>

              <div className="flex items-center gap-2">
                {isTwoSided && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setPreviewSide((prev) => (prev === 'frente' ? 'verso' : 'frente'))
                    }
                    className="rounded-xl border-violet-300 text-xs font-bold gap-1"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    Ver {previewSide === 'frente' ? 'Verso' : 'Frente'}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadDemo}
                  className="rounded-xl border-violet-300 text-violet-700 dark:border-violet-700 dark:text-violet-300 text-xs font-black gap-1.5 shadow-2xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  Baixar Exemplo PDF ({isTwoSided ? 'Frente & Verso' : 'Frente'})
                </Button>
              </div>
            </div>
          </div>
        ) : (
          /* ========================================================
             ABA 2: FORMULÁRIO DE EDIÇÃO DAS OPÇÕES AVANÇADAS & VERSO
             ======================================================== */
          <div className="space-y-5 pt-1">
            {/* Seletor do Modo de Layout */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-violet-50/70 via-purple-50/50 to-pink-50/70 dark:from-violet-950/30 dark:to-pink-950/20 border border-violet-200 dark:border-violet-800 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <strong className="text-xs font-black text-foreground block">
                    Modo de Exibição & Impressão
                  </strong>
                  <span className="text-[11px] text-muted-foreground">
                    Escolha se o certificado é emitido em folha simples ou frente e verso com grade.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTemplate({ ...template, layoutMode: 'frente' })}
                    className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition-all ${
                      template.layoutMode === 'frente'
                        ? 'border-violet-600 bg-card text-foreground shadow-xs font-black'
                        : 'border-violet-200 dark:border-violet-900 bg-muted/40 text-muted-foreground'
                    }`}
                  >
                    Só Frente
                  </button>
                  <button
                    type="button"
                    onClick={() => setTemplate({ ...template, layoutMode: 'frente-verso' })}
                    className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition-all ${
                      template.layoutMode === 'frente-verso'
                        ? 'border-violet-600 bg-card text-foreground shadow-xs font-black'
                        : 'border-violet-200 dark:border-violet-900 bg-muted/40 text-muted-foreground'
                    }`}
                  >
                    Frente e Verso 📄
                  </button>
                </div>
              </div>
            </div>

            {/* Preset de Cores */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">Tema e Paleta de Cores</Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {COLOR_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setTemplate({ ...template, colorPreset: p.id as any })}
                    className={`p-2.5 rounded-xl border text-left text-xs font-bold transition-all ${
                      template.colorPreset === p.id
                        ? 'border-violet-600 bg-violet-50 dark:bg-violet-950/50 shadow-xs'
                        : 'border-violet-200 dark:border-violet-900/40 bg-card hover:border-violet-400'
                    }`}
                  >
                    <div className={`h-4 rounded-md bg-gradient-to-r ${p.bg} mb-1.5`} />
                    <span className="block text-[11px] truncate text-foreground">{p.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Título e Instituição */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Título do Certificado</Label>
                <Input
                  value={template.titleText}
                  onChange={(e) => setTemplate({ ...template, titleText: e.target.value })}
                  className="h-10 rounded-xl text-xs font-bold"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Nome da Instituição</Label>
                <Input
                  value={template.instituteName}
                  onChange={(e) => setTemplate({ ...template, instituteName: e.target.value })}
                  className="h-10 rounded-xl text-xs font-bold"
                />
              </div>
            </div>

            {/* Texto de Conclusão */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">
                Texto de Conclusão Acadêmica (Frente)
              </Label>
              <textarea
                value={template.completionText}
                onChange={(e) => setTemplate({ ...template, completionText: e.target.value })}
                rows={2}
                className="w-full rounded-2xl border border-violet-200/80 bg-background p-3 text-xs text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80"
              />
            </div>

            {/* Signatários 1 e 2 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-violet-50/40 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40">
              <div className="space-y-2">
                <span className="text-xs font-black text-foreground block">
                  Signatário 1 (Instituição / Coordenação)
                </span>
                <Input
                  value={template.signer1Name}
                  onChange={(e) => setTemplate({ ...template, signer1Name: e.target.value })}
                  placeholder="Nome do Signatário 1"
                  className="h-9 rounded-xl text-xs"
                />
                <Input
                  value={template.signer1Role}
                  onChange={(e) => setTemplate({ ...template, signer1Role: e.target.value })}
                  placeholder="Cargo / Função"
                  className="h-9 rounded-xl text-xs"
                />
              </div>

              <div className="space-y-2">
                <span className="text-xs font-black text-foreground block">
                  Signatário 2 (Direção Acadêmica / Parceiro)
                </span>
                <Input
                  value={template.signer2Name}
                  onChange={(e) => setTemplate({ ...template, signer2Name: e.target.value })}
                  placeholder="Nome do Signatário 2"
                  className="h-9 rounded-xl text-xs"
                />
                <Input
                  value={template.signer2Role}
                  onChange={(e) => setTemplate({ ...template, signer2Role: e.target.value })}
                  placeholder="Cargo / Função"
                  className="h-9 rounded-xl text-xs"
                />
              </div>
            </div>

            {/* Carga Horária, QR Code e Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Carga Horária (h)</Label>
                <Input
                  type="number"
                  value={template.durationHours}
                  onChange={(e) =>
                    setTemplate({ ...template, durationHours: Number(e.target.value) || 6 })
                  }
                  className="h-10 rounded-xl text-xs font-bold"
                />
              </div>

              <div className="space-y-1.5 flex flex-col justify-end">
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-violet-200 dark:border-violet-800 bg-background text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={template.showQrCode}
                    onChange={(e) => setTemplate({ ...template, showQrCode: e.target.checked })}
                    className="rounded text-violet-600 focus:ring-violet-500"
                  />
                  <span>Mostrar QR Code</span>
                </label>
              </div>

              <div className="space-y-1.5 flex flex-col justify-end">
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-violet-200 dark:border-violet-800 bg-background text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={template.showScore}
                    onChange={(e) => setTemplate({ ...template, showScore: e.target.checked })}
                    className="rounded text-violet-600 focus:ring-violet-500"
                  />
                  <span>Nota mínima ({template.minPassingScore}%)</span>
                </label>
              </div>
            </div>

            {/* ================= CONFIGURAÇÃO DEDICADA DO VERSO ================= */}
            {isTwoSided && (
              <div className="space-y-3 p-4 rounded-3xl border border-pink-200/80 bg-pink-50/20 dark:border-pink-900/50 dark:bg-pink-950/10">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-pink-100 dark:border-pink-900/40 pb-3">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-pink-700 dark:text-pink-300 flex items-center gap-1.5">
                      <BookOpen className="h-4 w-4" />
                      Configuração do Verso (Grade de Módulos & Observações)
                    </h4>
                    <p className="text-[11px] text-muted-foreground">
                      Defina a grade curricular impressa no verso do certificado e observações
                      legais.
                    </p>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    disabled={pullingModules}
                    onClick={handlePullModulesFromCourse}
                    className="gradient-button rounded-xl text-[11px] font-black h-8 gap-1.5 shadow-2xs"
                  >
                    <RefreshCw className={`h-3 w-3 ${pullingModules ? 'animate-spin' : ''}`} />
                    {pullingModules ? 'Puxando...' : 'Puxar módulos do curso'}
                  </Button>
                </div>

                {/* Grade de Módulos Editável */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-bold text-foreground">
                      Grade Curricular / Competências (uma por linha)
                    </Label>
                    <span className="text-[10px] text-muted-foreground">
                      {template.backTemplate?.modulesList?.length || 0} itens configurados
                    </span>
                  </div>

                  <textarea
                    rows={5}
                    value={(template.backTemplate?.modulesList || []).join('\n')}
                    onChange={(e) => {
                      const lines = e.target.value
                        .split('\n')
                        .map((l) => l.trim())
                        .filter(Boolean)
                      setTemplate({
                        ...template,
                        backTemplate: {
                          ...template.backTemplate,
                          showSyllabus: true,
                          showQrCode: true,
                          showIssueDate: true,
                          showVerificationCode: true,
                          modulesList: lines,
                        },
                      })
                    }}
                    placeholder="Módulo 1: Introdução&#10;Módulo 2: Ferramentas..."
                    className="w-full rounded-2xl border border-violet-200/80 bg-background p-3 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80 leading-relaxed"
                  />
                </div>

                {/* Observações Livres / Base Legal */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground">
                    Texto Livre de Observações / Base Legal (Verso)
                  </Label>
                  <textarea
                    rows={2}
                    value={template.backTemplate?.observationsText || ''}
                    onChange={(e) =>
                      setTemplate({
                        ...template,
                        backTemplate: {
                          ...template.backTemplate,
                          showSyllabus: true,
                          showQrCode: true,
                          showIssueDate: true,
                          showVerificationCode: true,
                          modulesList: template.backTemplate?.modulesList || [],
                          observationsText: e.target.value,
                        },
                      })
                    }
                    className="w-full rounded-2xl border border-violet-200/80 bg-background p-2.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        <DialogFooter className="pt-4 border-t border-violet-100 dark:border-violet-900/50 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="rounded-xl h-10 text-xs font-bold"
          >
            Fechar
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="gradient-button rounded-xl h-10 text-xs font-black shadow-md px-5"
          >
            {saving ? 'Salvando...' : 'Salvar Template do Certificado'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
