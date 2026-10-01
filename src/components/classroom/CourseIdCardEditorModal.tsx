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
import type { CourseIdCardTemplate } from '@/types/community'
import { getCourseIdCardTemplate, saveCourseIdCardTemplate } from '@/services/community'
import { downloadIdCardPdf } from '@/lib/certificatePdf'
import { QRCodeRenderer } from '@/components/common/QRCodeRenderer'
import { toast } from 'sonner'
import {
  CreditCard,
  Download,
  Eye,
  Settings,
  ShieldCheck,
  Layers,
  FileText,
  Phone,
  Calendar,
} from 'lucide-react'
import { BrandLogo, BRAND_INFO } from '@/components/common/BrandLogo'

interface CourseIdCardEditorModalProps {
  open: boolean
  onClose: () => void
  courseSlug?: string
  studentName?: string
  studentLevel?: number
  onTemplateSaved?: (tpl: CourseIdCardTemplate) => void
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

export function CourseIdCardEditorModal({
  open,
  onClose,
  courseSlug = 'domine-informatica',
  studentName = 'Aluno Oficial Planner 360',
  studentLevel = 7,
  onTemplateSaved,
}: CourseIdCardEditorModalProps) {
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('preview')
  const [previewSide, setPreviewSide] = useState<'frente' | 'verso'>('frente')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(false)
  const [demoMatricula] = useState(() => 'MC-INF-8924')
  const [demoCode] = useState(() => 'MC-ID-99A12B')

  const [template, setTemplate] = useState<CourseIdCardTemplate>({
    programName: 'Portal MudarCurso.com.br',
    instituteSubtitle: 'Planner 360 · Aluno Oficial',
    validityText: 'Dezembro / 2027',
    colorPreset: 'roxo-rosa',
    showQrCode: true,
    showMatricula: true,
    showTurma: true,
    showLevel: true,
    matriculaPrefix: 'MC-INF',
    turmaName: 'Turma 2026.2 - Presencial & EAD',
    layoutStyle: 'vertical-cracha',
    layoutMode: 'frente-verso',
    backTemplate: {
      rulesOfUseText:
        '1. Esta carteirinha é pessoal e intransferível, válida em todo o território nacional para comprovação de vínculo de estudos ativos no Portal MudarCurso.com.br.\n2. Dá direito a acesso a benefícios de parceiros, sala de aula e eventos presenciais/online.\n3. Em caso de perda, solicite a 2ª via digital diretamente no suporte.',
      institutionContact: `${BRAND_INFO.contactEmail} · WhatsApp: (11) 98765-4321`,
      observationsText: 'Metodologia Planner 360 · Registro Acadêmico Digital Certificado.',
      showValidity: true,
      showQrCode: true,
      websiteUrl: 'https://www.mudarcurso.com.br',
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
      const tpl = await getCourseIdCardTemplate(courseSlug)
      setTemplate({
        ...tpl,
        layoutMode: tpl.layoutMode ?? 'frente-verso',
        showQrCode: tpl.showQrCode ?? true,
        backTemplate: tpl.backTemplate || {
          rulesOfUseText:
            '1. Esta carteirinha é pessoal e intransferível, válida para comprovação de vínculo ativo.\n2. Dá direito a benefícios acadêmicos e sala de aula.\n3. Suporte: atendimento@mudarcurso.com.br',
          institutionContact: 'atendimento@mudarcurso.com.br · (11) 98765-4321',
          observationsText: 'Registro Acadêmico Digital Oficial.',
          showValidity: true,
          showQrCode: true,
          websiteUrl: 'https://www.mudarcurso.com.br',
        },
      })
    } catch {
      toast.error('Erro ao carregar configurações da carteirinha')
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await saveCourseIdCardTemplate(template, courseSlug)
      toast.success('Template da carteirinha salvo com sucesso!')
      onTemplateSaved?.(template)
      onClose()
    } catch (err: any) {
      toast.error(err.message || 'Erro ao salvar template da carteirinha')
    } finally {
      setSaving(false)
    }
  }

  const handleDownloadDemo = async () => {
    try {
      await downloadIdCardPdf({
        studentName,
        studentLevel,
        matriculaCode: demoMatricula,
        turmaName: template.turmaName,
        validityText: template.validityText,
        verificationCode: demoCode,
        template,
      })
      toast.success(
        template.layoutMode === 'frente-verso'
          ? 'Carteirinha PDF completa (Frente e Verso) baixada!'
          : 'Carteirinha PDF (Só Frente) baixada!',
      )
    } catch {
      toast.error('Erro ao gerar carteirinha em PDF.')
    }
  }

  const getGradientBg = () => {
    switch (template.colorPreset) {
      case 'dourado':
        return 'from-amber-600 via-yellow-600 to-amber-700'
      case 'azul':
        return 'from-blue-700 via-indigo-600 to-cyan-600'
      case 'violeta':
        return 'from-purple-900 via-violet-800 to-indigo-900'
      default:
        return 'from-purple-700 via-fuchsia-600 to-pink-600'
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
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 text-purple-600 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800/50 shadow-2xs">
                <CreditCard className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-black tracking-tight flex items-center gap-2 text-foreground">
                  <span>🪪 Carteirinha Estudantil & Crachá Digital</span>
                </DialogTitle>
                <p className="text-xs text-muted-foreground leading-tight mt-0.5">
                  Layout Frente e Verso com QR Code de validação 24/7, matrícula e regras de uso.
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
                Frente e Verso 🪪
              </button>
            </div>
          </div>
        </DialogHeader>

        {/* Abas Superiores */}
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
            <span>Prévia do Crachá ({isTwoSided ? 'Frente & Verso' : 'Frente'})</span>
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
             ABA 1: PRÉVIA AO VIVO DA CARTEIRINHA
             ======================================================== */
          <div className="space-y-4 pt-1">
            {/* Controles de Lado ou Visualização Lado a Lado em telas grandes */}
            {isTwoSided && (
              <div className="flex items-center justify-between pb-1">
                <span className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-violet-600" />
                  Modo <strong>Frente e Verso</strong> ativado (visualize abaixo os dois lados).
                </span>
                <div className="flex sm:hidden items-center gap-1.5 bg-violet-100/70 dark:bg-violet-950/50 p-1 rounded-xl text-xs font-bold">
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
                    2. Verso
                  </button>
                </div>
              </div>
            )}

            {/* CONTAINER DAS PRÉVIAS (Lado a lado no Desktop se Frente e Verso) */}
            <div
              className={`flex flex-col sm:flex-row items-center justify-center gap-6 py-4 bg-muted/20 rounded-3xl border border-violet-100 dark:border-violet-900/30 p-4`}
            >
              {/* ================= FRENTE DA CARTEIRINHA ================= */}
              {(previewSide === 'frente' || !isTwoSided || typeof window !== 'undefined') && (
                <div
                  className={`w-72 h-[420px] rounded-3xl bg-gradient-to-br ${getGradientBg()} p-5 text-white shadow-2xl relative flex flex-col justify-between overflow-hidden border-2 border-white/20 transition-all shrink-0 ${
                    isTwoSided && previewSide === 'verso' ? 'hidden sm:flex' : 'flex'
                  }`}
                >
                  {/* Furo de Crachá Superior */}
                  <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-12 h-2.5 rounded-full bg-black/40 border border-white/20" />

                  {/* Badge de Lado */}
                  <span className="absolute top-3 left-3 text-[8px] font-black uppercase tracking-wider bg-black/30 px-2 py-0.5 rounded-full">
                    Frente
                  </span>

                  {/* Topo: Nome do Programa e Instituição com Logo Oficial */}
                  <div className="text-center pt-3 space-y-1">
                    <div className="flex justify-center">
                      <BrandLogo
                        variant="white"
                        size="xs"
                        className="h-5"
                        interactive={false}
                        animateEntrance={false}
                      />
                    </div>
                    <h3 className="text-[10px] font-black tracking-widest uppercase drop-shadow-xs">
                      {template.programName || BRAND_INFO.name}
                    </h3>
                    <p className="text-[9px] text-white/80 font-medium">
                      {template.instituteSubtitle}
                    </p>
                  </div>

                  {/* Centro: Foto / Avatar do Aluno e Dados */}
                  <div className="text-center space-y-2 py-2">
                    <div className="relative inline-block">
                      <div className="w-20 h-20 mx-auto rounded-2xl bg-white/20 backdrop-blur-md p-1 shadow-lg border border-white/30 flex items-center justify-center text-3xl font-black text-white">
                        {studentName.charAt(0).toUpperCase() || 'A'}
                      </div>
                      <div className="absolute -bottom-1 -right-1 p-1 bg-green-500 rounded-full border-2 border-white shadow-xs">
                        <ShieldCheck className="h-3 w-3 text-white" />
                      </div>
                    </div>

                    <div>
                      <h4 className="text-base font-black tracking-tight leading-tight drop-shadow-xs truncate px-2">
                        {studentName}
                      </h4>
                      {template.showLevel && (
                        <span className="inline-block mt-1 text-[10px] font-black px-2.5 py-0.5 rounded-full bg-white/20 text-white border border-white/30">
                          Nível {studentLevel} · Aluno Oficial
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Box de Metadados: Matrícula, Turma e Validade */}
                  <div className="p-3 rounded-2xl bg-black/35 backdrop-blur-md border border-white/15 space-y-1.5 text-[10px]">
                    {template.showMatricula && (
                      <div className="flex items-center justify-between">
                        <span className="text-white/70">Matrícula:</span>
                        <code className="font-mono font-bold text-white">{demoMatricula}</code>
                      </div>
                    )}
                    {template.showTurma && (
                      <div className="flex items-center justify-between">
                        <span className="text-white/70">Turma:</span>
                        <span className="font-semibold text-white truncate max-w-[140px]">
                          {template.turmaName}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-white/70">Validade:</span>
                      <span className="font-black text-yellow-300">{template.validityText}</span>
                    </div>
                  </div>

                  {/* Rodapé: QR Code Real e Autenticação */}
                  {template.showQrCode && (
                    <div className="flex items-center gap-2.5 p-2 rounded-2xl bg-white text-slate-900 shadow-lg">
                      <div className="shrink-0 p-0.5 bg-white rounded-lg">
                        <QRCodeRenderer
                          value={validationUrl}
                          size={46}
                          fgColor={
                            COLOR_PRESETS.find((c) => c.id === template.colorPreset)?.primaryHex ||
                            '#7c3aed'
                          }
                        />
                      </div>
                      <div className="text-left text-[9px] leading-tight">
                        <strong className="block font-black text-slate-900">
                          Autenticação Digital
                        </strong>
                        <span className="text-slate-500 block text-[8px]">
                          Escaneie para validar status
                        </span>
                        <code className="font-mono text-[8px] font-bold text-violet-700">
                          {demoCode}
                        </code>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ================= VERSO DA CARTEIRINHA ================= */}
              {isTwoSided && (
                <div
                  className={`w-72 h-[420px] rounded-3xl bg-card text-card-foreground p-5 shadow-2xl relative flex flex-col justify-between overflow-hidden border-2 border-violet-200 dark:border-violet-800 transition-all shrink-0 ${
                    previewSide === 'frente' ? 'hidden sm:flex' : 'flex'
                  }`}
                >
                  {/* Furo Superior */}
                  <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-12 h-2.5 rounded-full bg-muted border border-border" />

                  {/* Badge de Lado */}
                  <span className="absolute top-3 left-3 text-[8px] font-black uppercase tracking-wider bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300 px-2 py-0.5 rounded-full">
                    Verso
                  </span>

                  {/* Topo do Verso */}
                  <div className="text-center pt-3 border-b border-border pb-2">
                    <div className="flex justify-center mb-1">
                      <BrandLogo
                        variant="horizontal"
                        size="xs"
                        className="h-5"
                        interactive={false}
                        animateEntrance={false}
                      />
                    </div>
                    <span className="text-[9px] font-black uppercase tracking-wider text-muted-foreground block">
                      TERMOS & REGRAS DE USO
                    </span>
                    <strong className="text-[11px] font-black text-foreground">
                      {template.programName || BRAND_INFO.name}
                    </strong>
                  </div>

                  {/* Regras de Uso / Orientações */}
                  <div className="space-y-2 py-1 flex-1 overflow-y-auto">
                    <div className="space-y-1">
                      <span className="text-[10px] font-black uppercase tracking-wider text-violet-600 dark:text-violet-400 flex items-center gap-1">
                        <FileText className="h-3 w-3" />
                        Orientações ao Estudante
                      </span>
                      <p className="text-[10px] text-muted-foreground leading-relaxed whitespace-pre-line bg-muted/40 p-2.5 rounded-xl border border-border">
                        {template.backTemplate?.rulesOfUseText ||
                          '1. Uso pessoal e intransferível.\n2. Válida com documento oficial com foto.'}
                      </p>
                    </div>

                    {/* Contatos / Suporte */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-black uppercase tracking-wider text-violet-600 dark:text-violet-400 flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        Contato & Suporte
                      </span>
                      <p className="text-[10px] text-muted-foreground bg-muted/40 p-2 rounded-xl border border-border leading-tight">
                        {template.backTemplate?.institutionContact ||
                          'oi@mudarcurso.com.br · WhatsApp: (11) 98765-4321'}
                      </p>
                    </div>
                  </div>

                  {/* QR Code Centralizado de Conferência */}
                  <div className="p-2.5 rounded-2xl bg-violet-50/70 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 flex items-center gap-3">
                    <div className="p-1 rounded-xl bg-white shadow-xs shrink-0">
                      <QRCodeRenderer
                        value={validationUrl}
                        size={48}
                        fgColor={
                          COLOR_PRESETS.find((c) => c.id === template.colorPreset)?.primaryHex ||
                          '#7c3aed'
                        }
                      />
                    </div>
                    <div className="text-left text-[9px] leading-tight space-y-0.5">
                      <strong className="block font-black text-violet-700 dark:text-violet-300">
                        Validação Pública
                      </strong>
                      <span className="text-muted-foreground block text-[8px]">
                        Consulta em tempo real de autenticidade
                      </span>
                      <code className="font-mono text-[8px] font-bold text-foreground block truncate">
                        {demoCode}
                      </code>
                    </div>
                  </div>

                  {/* Validade Destacada no Rodapé */}
                  <div className="text-center pt-2 border-t border-border">
                    <span className="text-[10px] font-black uppercase tracking-wide text-foreground flex items-center justify-center gap-1">
                      <Calendar className="h-3 w-3 text-pink-600" />
                      Validade: {template.validityText}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Ações de Download e Lado */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-violet-100 dark:border-violet-900/40">
              <span className="text-xs text-muted-foreground font-medium">
                Modo: <strong>{template.layoutMode}</strong> · Formato:{' '}
                <strong>Crachá Vertical (85x125mm)</strong> · QR:{' '}
                <strong>{template.showQrCode ? 'Sim' : 'Não'}</strong>
              </span>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadDemo}
                  className="rounded-xl border-violet-300 text-violet-700 dark:border-violet-700 dark:text-violet-300 text-xs font-black gap-1.5 shadow-2xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  Baixar Carteirinha PDF ({isTwoSided ? 'Frente & Verso' : 'Frente'})
                </Button>
              </div>
            </div>
          </div>
        ) : (
          /* ========================================================
             ABA 2: CONFIGURAÇÕES & VERSO
             ======================================================== */
          <div className="space-y-5 pt-1">
            {/* Seletor de Modo Frente e Verso */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-violet-50/70 via-purple-50/50 to-pink-50/70 dark:from-violet-950/30 dark:to-pink-950/20 border border-violet-200 dark:border-violet-800 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <strong className="text-xs font-black text-foreground block">
                    Modo da Carteirinha
                  </strong>
                  <span className="text-[11px] text-muted-foreground">
                    Escolha se o documento é impresso/exportado apenas na frente ou frente e verso.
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
                    Frente e Verso 🪪
                  </button>
                </div>
              </div>
            </div>

            {/* Tema de Cores */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">Tema e Paleta do Crachá</Label>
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

            {/* Programa e Subtítulo */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Nome do Programa</Label>
                <Input
                  value={template.programName}
                  onChange={(e) => setTemplate({ ...template, programName: e.target.value })}
                  className="h-10 rounded-xl text-xs font-bold"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Subtítulo / Instituto</Label>
                <Input
                  value={template.instituteSubtitle}
                  onChange={(e) => setTemplate({ ...template, instituteSubtitle: e.target.value })}
                  className="h-10 rounded-xl text-xs font-bold"
                />
              </div>
            </div>

            {/* Turma, Validade e Prefixo de Matrícula */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Identificação da Turma</Label>
                <Input
                  value={template.turmaName}
                  onChange={(e) => setTemplate({ ...template, turmaName: e.target.value })}
                  className="h-10 rounded-xl text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Data de Validade</Label>
                <Input
                  value={template.validityText}
                  onChange={(e) => setTemplate({ ...template, validityText: e.target.value })}
                  className="h-10 rounded-xl text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Prefixo de Matrícula</Label>
                <Input
                  value={template.matriculaPrefix}
                  onChange={(e) => setTemplate({ ...template, matriculaPrefix: e.target.value })}
                  className="h-10 rounded-xl text-xs"
                />
              </div>
            </div>

            {/* Toggles da Frente */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <label className="flex items-center gap-2 p-2.5 rounded-xl border border-violet-200 dark:border-violet-800 bg-background text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={template.showQrCode}
                  onChange={(e) => setTemplate({ ...template, showQrCode: e.target.checked })}
                  className="rounded text-violet-600 focus:ring-violet-500"
                />
                <span>QR Code</span>
              </label>

              <label className="flex items-center gap-2 p-2.5 rounded-xl border border-violet-200 dark:border-violet-800 bg-background text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={template.showMatricula}
                  onChange={(e) => setTemplate({ ...template, showMatricula: e.target.checked })}
                  className="rounded text-violet-600 focus:ring-violet-500"
                />
                <span>Matrícula</span>
              </label>

              <label className="flex items-center gap-2 p-2.5 rounded-xl border border-violet-200 dark:border-violet-800 bg-background text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={template.showTurma}
                  onChange={(e) => setTemplate({ ...template, showTurma: e.target.checked })}
                  className="rounded text-violet-600 focus:ring-violet-500"
                />
                <span>Turma</span>
              </label>

              <label className="flex items-center gap-2 p-2.5 rounded-xl border border-violet-200 dark:border-violet-800 bg-background text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={template.showLevel}
                  onChange={(e) => setTemplate({ ...template, showLevel: e.target.checked })}
                  className="rounded text-violet-600 focus:ring-violet-500"
                />
                <span>Nível / XP</span>
              </label>
            </div>

            {/* ================= CONFIGURAÇÃO DEDICADA DO VERSO DA CARTEIRINHA ================= */}
            {isTwoSided && (
              <div className="space-y-3 p-4 rounded-3xl border border-pink-200/80 bg-pink-50/20 dark:border-pink-900/50 dark:bg-pink-950/10">
                <div className="border-b border-pink-100 dark:border-pink-900/40 pb-2">
                  <h4 className="text-xs font-black uppercase tracking-wider text-pink-700 dark:text-pink-300 flex items-center gap-1.5">
                    <Layers className="h-4 w-4" />
                    Configuração do Verso da Carteirinha
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    Regras de uso, contatos institucionais e conferência impressos no verso.
                  </p>
                </div>

                {/* Regras de Uso */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground">
                    Regras e Termos de Uso (Verso)
                  </Label>
                  <textarea
                    rows={3}
                    value={template.backTemplate?.rulesOfUseText || ''}
                    onChange={(e) =>
                      setTemplate({
                        ...template,
                        backTemplate: {
                          ...template.backTemplate,
                          showValidity: true,
                          showQrCode: true,
                          rulesOfUseText: e.target.value,
                        },
                      })
                    }
                    placeholder="1. Uso pessoal e intransferível..."
                    className="w-full rounded-2xl border border-violet-200/80 bg-background p-3 text-xs text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80 leading-relaxed"
                  />
                </div>

                {/* Contatos da Instituição */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground">
                    Contatos da Instituição / Suporte
                  </Label>
                  <Input
                    value={template.backTemplate?.institutionContact || ''}
                    onChange={(e) =>
                      setTemplate({
                        ...template,
                        backTemplate: {
                          ...template.backTemplate,
                          showValidity: true,
                          showQrCode: true,
                          institutionContact: e.target.value,
                        },
                      })
                    }
                    placeholder="oi@mudarcurso.com.br · WhatsApp: (11) 98765-4321"
                    className="h-10 rounded-xl text-xs"
                  />
                </div>

                {/* Observações Livres */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground">
                    Observações Livres (Verso)
                  </Label>
                  <Input
                    value={template.backTemplate?.observationsText || ''}
                    onChange={(e) =>
                      setTemplate({
                        ...template,
                        backTemplate: {
                          ...template.backTemplate,
                          showValidity: true,
                          showQrCode: true,
                          observationsText: e.target.value,
                        },
                      })
                    }
                    placeholder="Registro Acadêmico Digital Certificado."
                    className="h-10 rounded-xl text-xs"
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
            {saving ? 'Salvando...' : 'Salvar Template da Carteirinha'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
