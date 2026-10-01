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
import { CourseCertificateTemplate } from '@/types/community'
import { getCourseCertificateTemplate, saveCourseCertificateTemplate } from '@/services/community'
import { downloadCertificatePdf } from '@/lib/certificatePdf'
import { toast } from 'sonner'
import { Award, Download, Eye, Settings, ShieldCheck, CheckCircle2 } from 'lucide-react'

interface CourseCertificateEditorModalProps {
  open: boolean
  onClose: () => void
  courseSlug?: string
  studentName?: string
  onTemplateSaved?: (tpl: CourseCertificateTemplate) => void
}

const COLOR_PRESETS = [
  { id: 'roxo-rosa', name: 'Roxo → Rosa (Planner 360)', bg: 'from-purple-600 to-pink-500' },
  { id: 'violeta', name: 'Violeta Profundo', bg: 'from-purple-900 to-violet-700' },
  { id: 'dourado', name: 'Dourado Acadêmico', bg: 'from-amber-600 to-yellow-500' },
  { id: 'azul', name: 'Azul Executivo', bg: 'from-blue-700 to-cyan-500' },
] as const

export function CourseCertificateEditorModal({
  open,
  onClose,
  courseSlug = 'domine-informatica',
  studentName = 'Aluno Oficial Planner 360',
  onTemplateSaved,
}: CourseCertificateEditorModalProps) {
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('preview')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(false)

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
      setTemplate(tpl)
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

  const handleDownloadDemo = () => {
    downloadCertificatePdf({
      userName: studentName,
      track: 'Informática Essencial',
      hours: template.durationHours || 6,
      lessonsCount: 24,
      issueDate: new Date().toLocaleDateString('pt-BR'),
      verificationCode: 'MC-CERT-' + Math.random().toString(36).substring(2, 8).toUpperCase(),
      template,
    })
    toast.success('Download do certificado PDF personalizado iniciado!')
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

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[94vh] max-w-3xl overflow-y-auto rounded-3xl border border-violet-200/80 bg-card p-6 text-card-foreground shadow-2xl backdrop-blur-md dark:border-violet-800/60 sm:p-7">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 text-violet-600 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800/50 shadow-2xs">
              <Award className="h-4 w-4" />
            </div>
            <DialogTitle className="text-lg font-black tracking-tight flex items-center gap-2 text-foreground">
              <span>🏅 Edição Avançada do Certificado de Conclusão</span>
            </DialogTitle>
          </div>
          <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
            Personalize o layout, signatários duplos, texto acadêmico e estilo visual do certificado
            oficial emitido para os alunos que concluírem o curso.
          </p>
        </DialogHeader>

        {/* Abas Superiores: Prévia ao Vivo vs Formulário de Edição */}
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
            <span>Prévia ao Vivo do Certificado</span>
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
            <span>Editar Textos & Assinaturas</span>
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-muted-foreground font-bold">
            Carregando template...
          </div>
        ) : activeTab === 'preview' ? (
          /* ========================================================
             ABA 1: PRÉVIA AO VIVO RENDERIZADA EM TEMPO REAL
             ======================================================== */
          <div className="space-y-4 pt-2">
            {/* Certificado Renderizado no Navegador (Proporção Paisagem) */}
            <div
              className={`p-6 sm:p-8 rounded-3xl border-2 ${getBorderColorClass()} bg-card text-card-foreground shadow-lg relative overflow-hidden transition-all`}
            >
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

              {/* Cabeçalho da Instituição */}
              <div className="text-center space-y-1">
                <span className="text-[11px] font-black uppercase tracking-widest text-muted-foreground">
                  {template.instituteName}
                </span>
                <p className="text-[10px] text-muted-foreground">{template.programSubtitle}</p>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground pt-2">
                  {template.titleText}
                </h2>
                <div className="w-16 h-0.5 mx-auto bg-gradient-to-r from-purple-500 to-pink-500 rounded-full" />
              </div>

              {/* Corpo do Certificado */}
              <div className="mt-6 text-center space-y-2">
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
              <div className="mt-5 flex justify-center">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl border border-violet-300 dark:border-violet-800 bg-violet-50/60 dark:bg-violet-950/40 text-xs font-black text-violet-700 dark:text-violet-300 shadow-2xs">
                  <ShieldCheck className="h-4 w-4" />
                  <span>TODAS AS AULAS DOMINADAS (100%)</span>
                  {template.showScore && (
                    <span className="text-[10px] font-normal text-muted-foreground">
                      · Nota Mínima: {template.minPassingScore}%
                    </span>
                  )}
                </div>
              </div>

              {/* Duas Assinaturas Reais */}
              <div className="mt-8 grid grid-cols-2 gap-6 pt-6 border-t border-violet-100 dark:border-violet-900/40 text-center">
                <div className="space-y-1">
                  <div className="w-3/4 mx-auto border-t border-muted-foreground/40 pt-1" />
                  <strong className="block text-xs font-bold text-foreground">
                    {template.signer1Name}
                  </strong>
                  <span className="text-[10px] text-muted-foreground block">
                    {template.signer1Role}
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
              <div className="mt-5 text-center text-[10px] text-muted-foreground">
                Validação oficial de autenticidade via QR Code e código digital único na Comunidade
                MudarCurso.
              </div>
            </div>

            {/* Ações de Download Direto em PDF */}
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-muted-foreground font-medium">
                Duração configurada: <strong>{template.durationHours}h</strong> · Layout:{' '}
                <strong>{template.layoutStyle}</strong>
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDownloadDemo}
                className="rounded-xl border-violet-300 text-violet-700 dark:border-violet-700 dark:text-violet-300 text-xs font-black gap-1.5"
              >
                <Download className="h-3.5 w-3.5" />
                Baixar Exemplo em PDF
              </Button>
            </div>
          </div>
        ) : (
          /* ========================================================
             ABA 2: FORMULÁRIO DE EDIÇÃO DAS OPÇÕES AVANÇADAS
             ======================================================== */
          <div className="space-y-4 pt-2">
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
                Texto de Conclusão Acadêmica
              </Label>
              <textarea
                value={template.completionText}
                onChange={(e) => setTemplate({ ...template, completionText: e.target.value })}
                rows={3}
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

            {/* Carga Horária, Layout e Toggle Nota */}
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

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Estilo do Layout</Label>
                <select
                  value={template.layoutStyle}
                  onChange={(e) => setTemplate({ ...template, layoutStyle: e.target.value as any })}
                  className="w-full h-10 rounded-xl border border-violet-200/80 bg-background px-3 text-xs font-medium text-foreground focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80"
                >
                  <option value="gradiente">Gradiente Oficial 360</option>
                  <option value="moderno">Moderno Clean</option>
                  <option value="classico">Clássico Institucional</option>
                </select>
              </div>

              <div className="space-y-1.5 flex flex-col justify-end">
                <label className="flex items-center gap-2 p-2 rounded-xl border border-violet-200 dark:border-violet-800 bg-background text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={template.showScore}
                    onChange={(e) => setTemplate({ ...template, showScore: e.target.checked })}
                    className="rounded text-violet-600 focus:ring-violet-500"
                  />
                  <span>Exibir nota mínima ({template.minPassingScore}%)</span>
                </label>
              </div>
            </div>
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
