import React, { useState, useEffect } from 'react'
import {
  FileText,
  Save,
  RotateCcw,
  Eye,
  CheckCircle2,
  Sparkles,
  Info,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import {
  DEFAULT_EMAIL_TEMPLATES,
  getEmailTemplatesConfig,
  saveEmailTemplatesConfig,
  interpolateVariables,
  type EmailTemplatesConfig,
  type EmailTemplateItem,
} from '@/services/emailTemplatesService'

export function AdminEmailTemplatesCard() {
  const [templatesConfig, setTemplatesConfig] = useState<EmailTemplatesConfig>({})
  const [activeEventId, setActiveEventId] = useState<string>('goal_created')
  const [channelTab, setChannelTab] = useState<'email' | 'whatsapp'>('email')
  const [subjectDraft, setSubjectDraft] = useState('')
  const [bodyDraft, setBodyDraft] = useState('')
  const [whatsappDraft, setWhatsappDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  const activeTemplate: EmailTemplateItem =
    DEFAULT_EMAIL_TEMPLATES.find((t) => t.id === activeEventId) || DEFAULT_EMAIL_TEMPLATES[0]

  // Carregar templates salvos
  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        const configs = await getEmailTemplatesConfig()
        if (mounted) {
          setTemplatesConfig(configs)
          const custom = configs[activeTemplate.id]
          setSubjectDraft(custom?.subject || activeTemplate.subject)
          setBodyDraft(custom?.body || activeTemplate.body)
          setWhatsappDraft(custom?.whatsapp_text || activeTemplate.whatsappDefaultText)
        }
      } catch (err) {
        console.error('Erro ao carregar templates:', err)
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [])

  // Quando o admin troca de evento
  const handleSelectEvent = (template: EmailTemplateItem) => {
    setActiveEventId(template.id)
    const custom = templatesConfig[template.id]
    setSubjectDraft(custom?.subject || template.subject)
    setBodyDraft(custom?.body || template.body)
    setWhatsappDraft(custom?.whatsapp_text || template.whatsappDefaultText)
  }

  // Restaurar padrão
  const handleResetToDefault = () => {
    if (channelTab === 'email') {
      setSubjectDraft(activeTemplate.subject)
      setBodyDraft(activeTemplate.body)
      toast.info('Template de e-mail restaurado para o modelo padrão.')
    } else {
      setWhatsappDraft(activeTemplate.whatsappDefaultText)
      toast.info('Template de WhatsApp restaurado para o modelo padrão.')
    }
  }

  // Inserir tag de variável no cursor
  const handleInsertTag = (tag: string) => {
    if (channelTab === 'email') {
      setBodyDraft((prev) => `${prev} ${tag} `)
      toast.success(`Variável ${tag} inserida no corpo do e-mail.`)
    } else {
      setWhatsappDraft((prev) => `${prev} ${tag} `)
      toast.success(`Variável ${tag} inserida na mensagem WhatsApp.`)
    }
  }

  // Salvar template
  const handleSave = async () => {
    setSaving(true)
    try {
      const updatedConfig: EmailTemplatesConfig = {
        ...templatesConfig,
        [activeTemplate.id]: {
          subject: subjectDraft.trim(),
          body: bodyDraft.trim(),
          whatsapp_text: whatsappDraft.trim(),
        },
      }
      setTemplatesConfig(updatedConfig)

      const res = await saveEmailTemplatesConfig(updatedConfig)
      if (res.success) {
        toast.success(`Template para "${activeTemplate.name}" salvo com sucesso!`, {
          description: res.persistedInCloud
            ? 'Gravado e sincronizado em app_settings.'
            : 'Salvo localmente neste navegador.',
        })
      } else {
        toast.error('Erro ao salvar template em app_settings.')
      }
    } catch (err) {
      console.error('Erro ao salvar template:', err)
      toast.error('Falha ao salvar template de e-mail.')
    } finally {
      setSaving(false)
    }
  }

  // Amostra para preview em tempo real
  const sampleVariables: Record<string, string> = {
    nome: 'Maria Fernandes',
    titulo: activeTemplate.id.includes('deadline')
      ? 'Avançar no Módulo de Redação Nota 1000'
      : activeTemplate.id.includes('achieved')
        ? 'Digitação Rápida 60 PPM'
        : activeTemplate.id === 'lesson_completed'
          ? 'Funções PROCV e SE no Excel'
          : activeTemplate.id === 'submission_feedback'
            ? 'Redação Dissertativa Tema 03'
            : activeTemplate.id === 'community_event'
              ? 'Mentoria Ao Vivo de Redação'
              : activeTemplate.id === 'achievement_unlocked'
                ? 'Mestre da Digitação'
                : 'Dominar Fórmulas do Excel',
    prazo: activeTemplate.id.includes('deadline') ? '2 dias' : '15/12/2026',
    curso: 'Informática Essencial',
    xp: '20',
    nota: '95/100',
    feedback: 'Excelente argumentação, coesão e respeito à norma culta!',
    data: '12/12 às 19:30',
    link:
      typeof window !== 'undefined'
        ? `${window.location.origin}/aluno`
        : 'https://mudarcurso.com.br/aluno',
  }

  const previewSubject = interpolateVariables(
    subjectDraft || activeTemplate.subject,
    sampleVariables,
  )
  const previewBody = interpolateVariables(bodyDraft || activeTemplate.body, sampleVariables)
  const previewWhatsApp = interpolateVariables(
    whatsappDraft || activeTemplate.whatsappDefaultText,
    sampleVariables,
  )

  const isEmailCustomized = Boolean(
    templatesConfig[activeTemplate.id]?.subject || templatesConfig[activeTemplate.id]?.body,
  )
  const isWhatsAppCustomized = Boolean(templatesConfig[activeTemplate.id]?.whatsapp_text)
  const isCustomized = isEmailCustomized || isWhatsAppCustomized

  return (
    <Card className="rounded-3xl border-border/80 shadow-xs">
      <CardHeader className="p-5 sm:p-6 pb-4 border-b border-border/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base font-black">
                Templates de Mensagens (E-mail & WhatsApp)
              </CardTitle>
              <CardDescription className="text-xs">
                Personalize templates de e-mail e versões curtas para WhatsApp/Suri com variáveis
                dinâmicas
              </CardDescription>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {/* ABAS DE CANAL: E-MAIL vs WHATSAPP */}
            <div className="flex items-center bg-muted/60 p-1 rounded-xl border border-border/60">
              <button
                type="button"
                onClick={() => setChannelTab('email')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                  channelTab === 'email'
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                E-mail (HTML)
              </button>
              <button
                type="button"
                onClick={() => setChannelTab('whatsapp')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                  channelTab === 'whatsapp'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                WhatsApp (Curto)
              </button>
            </div>

            <Badge
              variant="outline"
              className="text-xs font-bold bg-muted/40 gap-1.5 hidden sm:inline-flex"
            >
              <Sparkles className="h-3 w-3 text-purple-500" />
              app_settings
            </Badge>
          </div>
        </div>

        {/* SELETOR DE EVENTOS */}
        <div className="pt-4 flex items-center gap-2 overflow-x-auto pb-1">
          {DEFAULT_EMAIL_TEMPLATES.map((tmpl) => {
            const isSelected = tmpl.id === activeTemplate.id
            const hasCustom = Boolean(
              templatesConfig[tmpl.id]?.subject || templatesConfig[tmpl.id]?.body,
            )

            return (
              <button
                key={tmpl.id}
                type="button"
                onClick={() => handleSelectEvent(tmpl)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap border ${
                  isSelected
                    ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                    : 'bg-muted/40 hover:bg-muted text-foreground border-border/70'
                }`}
              >
                <span>{tmpl.name}</span>
                {hasCustom && (
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isSelected ? 'bg-amber-300' : 'bg-purple-500'
                    }`}
                    title="Template customizado ativo"
                  />
                )}
              </button>
            )
          })}
        </div>
      </CardHeader>

      <CardContent className="p-5 sm:p-6 space-y-6">
        {/* CABEÇALHO DO EVENTO ATIVO */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-muted/30 border border-border/60">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-sm font-black text-foreground">{activeTemplate.name}</h4>
              {channelTab === 'email' ? (
                isEmailCustomized ? (
                  <Badge
                    variant="outline"
                    className="text-[10px] font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20"
                  >
                    E-mail Customizado
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="text-[10px] font-bold bg-muted text-muted-foreground"
                  >
                    E-mail Padrão
                  </Badge>
                )
              ) : isWhatsAppCustomized ? (
                <Badge
                  variant="outline"
                  className="text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                >
                  WhatsApp Customizado
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="text-[10px] font-bold bg-muted text-muted-foreground"
                >
                  WhatsApp Padrão
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">{activeTemplate.description}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetToDefault}
              className="text-xs font-bold rounded-xl h-8 gap-1.5"
            >
              <RotateCcw className="h-3 w-3" />
              Restaurar Padrão
            </Button>
            <Button
              size="sm"
              onClick={handleSave}
              disabled={saving || loading}
              className="text-xs font-black rounded-xl h-8 bg-purple-600 hover:bg-purple-700 text-white gap-1.5 shadow-sm"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Salvando...' : 'Salvar Template'}
            </Button>
          </div>
        </div>

        {/* VARIÁVEIS DISPONÍVEIS */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
            <Info className="h-3.5 w-3.5 text-purple-500" />
            <span>Variáveis disponíveis para este evento (clique para inserir no texto):</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {activeTemplate.availableVariables.map((v) => (
              <button
                key={v.tag}
                type="button"
                onClick={() => handleInsertTag(v.tag)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20 hover:bg-purple-500/20 transition-colors"
                title={`${v.description} (Ex: ${v.example})`}
              >
                <span>{v.tag}</span>
                <span className="text-[10px] font-sans font-normal opacity-70">
                  — {v.description}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* EDITOR CONFORME A ABA DO CANAL */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {channelTab === 'email' ? (
            <>
              {/* COLUNA ESQUERDA: E-MAIL */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Assunto do E-mail</label>
                  <Input
                    value={subjectDraft}
                    onChange={(e) => setSubjectDraft(e.target.value)}
                    placeholder="Digite o assunto com tags como {{titulo}}..."
                    className="text-xs rounded-xl h-9 font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">
                    Corpo da Mensagem (Texto)
                  </label>
                  <Textarea
                    value={bodyDraft}
                    onChange={(e) => setBodyDraft(e.target.value)}
                    rows={10}
                    placeholder="Escreva a mensagem com as variáveis {{nome}}, {{titulo}}, {{prazo}}, {{link}}..."
                    className="text-xs rounded-xl font-mono leading-relaxed"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Dica: O portal converte as quebras de linha em parágrafos de e-mail e aplica o
                    design oficial MudarCurso no disparo.
                  </p>
                </div>
              </div>

              {/* COLUNA DIREITA: PREVIEW DO E-MAIL */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-black text-foreground">
                    <Eye className="h-3.5 w-3.5 text-purple-500" />
                    <span>Preview E-mail (Dados de Exemplo)</span>
                  </div>
                  <Badge variant="outline" className="text-[10px] font-bold text-muted-foreground">
                    Destinatário: {sampleVariables.nome}
                  </Badge>
                </div>

                <div className="p-4 rounded-2xl border border-border/80 bg-gradient-to-b from-card via-card to-muted/20 shadow-xs space-y-3">
                  <div className="border-b border-border/60 pb-3 space-y-1 text-xs">
                    <div className="flex items-center justify-between text-muted-foreground text-[11px]">
                      <span>
                        De: <strong className="text-foreground">Comunidade MudarCurso</strong>{' '}
                        &lt;contato@mudarcurso.com.br&gt;
                      </span>
                      <span>Agora</span>
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Para: <strong className="text-foreground">{sampleVariables.nome}</strong>{' '}
                      &lt;aluno@exemplo.com&gt;
                    </div>
                    <div className="pt-1 font-bold text-sm text-foreground">
                      {previewSubject || (
                        <span className="text-muted-foreground italic">(Sem assunto)</span>
                      )}
                    </div>
                  </div>

                  <div className="text-xs leading-relaxed whitespace-pre-wrap text-foreground/90 font-sans min-h-[160px] p-2 bg-muted/20 rounded-xl border border-border/40">
                    {previewBody || (
                      <span className="text-muted-foreground italic">
                        (Corpo da mensagem vazio)
                      </span>
                    )}
                  </div>

                  <div className="pt-2 border-t border-border/40 flex items-center justify-between text-[10px] text-muted-foreground">
                    <span>Portal Comunidade MudarCurso • E-mail Transacional</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      Pronto para envio
                    </span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* COLUNA ESQUERDA: WHATSAPP */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-foreground">
                      Texto Curto para WhatsApp / Suri AI
                    </label>
                    <span
                      className={`text-[11px] font-mono ${
                        whatsappDraft.length > 300
                          ? 'text-amber-600 font-bold'
                          : 'text-muted-foreground'
                      }`}
                    >
                      {whatsappDraft.length} / ~300 caracteres
                    </span>
                  </div>
                  <Textarea
                    value={whatsappDraft}
                    onChange={(e) => setWhatsappDraft(e.target.value)}
                    rows={7}
                    placeholder="Escreva a mensagem curta (ex: 🎯 Olá {{nome}}, sua meta {{titulo}} foi criada: {{link}})..."
                    className="text-xs rounded-xl font-mono leading-relaxed"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Mensagens curtas têm taxa de entrega e leitura muito maior no WhatsApp. Não
                    utilize HTML nem tags complexas.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-xs text-muted-foreground space-y-1">
                  <strong className="text-foreground block font-bold text-emerald-700 dark:text-emerald-400">
                    💡 Canal Oficial de Mensageria Instantânea
                  </strong>
                  <span>
                    No Portal Mudar Curso, o WhatsApp via Suri AI substitui de forma oficial o canal
                    SMS. Disparos reais exigem Webhook Customizado ativo na Suri.
                  </span>
                </div>
              </div>

              {/* COLUNA DIREITA: PREVIEW FORMATO WHATSAPP */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-black text-foreground">
                    <Eye className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Preview do Formato WhatsApp</span>
                  </div>
                  <Badge
                    variant="outline"
                    className="text-[10px] font-bold text-emerald-600 border-emerald-500/20 bg-emerald-500/5"
                  >
                    +55 (69) 9••••-••••
                  </Badge>
                </div>

                {/* WHATSAPP CHAT BUBBLE PREVIEW */}
                <div className="p-4 rounded-2xl border border-border/80 bg-muted/40 shadow-xs space-y-3">
                  <div className="p-3 rounded-2xl bg-card border border-border/60 max-w-[90%] shadow-xs space-y-2">
                    <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      Mudar Curso Comunidade
                    </p>
                    <p className="text-xs font-sans whitespace-pre-wrap leading-relaxed text-foreground">
                      {previewWhatsApp || (
                        <span className="text-muted-foreground italic">(Mensagem vazia)</span>
                      )}
                    </p>
                    <div className="flex items-center justify-end gap-1 text-[10px] text-muted-foreground pt-1">
                      <span>Agora</span>
                      <span className="text-sky-500 font-bold">✓✓</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border/40 flex items-center justify-between text-[10px] text-muted-foreground">
                    <span>Disparo via Suri AI Webhook</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      Texto curto validado
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
