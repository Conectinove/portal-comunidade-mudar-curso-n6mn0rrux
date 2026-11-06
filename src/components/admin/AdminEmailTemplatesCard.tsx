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
  const [subjectDraft, setSubjectDraft] = useState('')
  const [bodyDraft, setBodyDraft] = useState('')
  const [showPreview, setShowPreview] = useState(true)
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
  }

  // Restaurar padrão
  const handleResetToDefault = () => {
    setSubjectDraft(activeTemplate.subject)
    setBodyDraft(activeTemplate.body)
    toast.info('Restaurado para o modelo padrão (clique em Salvar para fixar).')
  }

  // Inserir tag de variável no cursor
  const handleInsertTag = (tag: string) => {
    setBodyDraft((prev) => `${prev} ${tag} `)
    toast.success(`Variável ${tag} inserida no corpo da mensagem.`)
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

  const isCustomized = Boolean(
    templatesConfig[activeTemplate.id]?.subject || templatesConfig[activeTemplate.id]?.body,
  )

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
                Templates de E-mail Customizados
              </CardTitle>
              <CardDescription className="text-xs">
                Personalize assunto e corpo das mensagens por tipo de evento com variáveis dinâmicas
              </CardDescription>
            </div>
          </div>

          <Badge
            variant="outline"
            className="text-xs font-bold bg-muted/40 gap-1.5 self-start sm:self-auto"
          >
            <Sparkles className="h-3 w-3 text-purple-500" />
            Persistido em app_settings
          </Badge>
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
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-black text-foreground">{activeTemplate.name}</h4>
              {isCustomized ? (
                <Badge
                  variant="outline"
                  className="text-[10px] font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20"
                >
                  Customizado
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="text-[10px] font-bold bg-muted text-muted-foreground"
                >
                  Modelo Padrão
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

        {/* EDITOR DO ASSUNTO E CORPO */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* COLUNA ESQUERDA: CAMPOS EDITÁVEIS */}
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
              <label className="text-xs font-bold text-foreground">Corpo da Mensagem (Texto)</label>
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

          {/* COLUNA DIREITA: PREVIEW COM DADOS DE EXEMPLO */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-black text-foreground">
                <Eye className="h-3.5 w-3.5 text-purple-500" />
                <span>Preview em Tempo Real (Dados de Exemplo)</span>
              </div>
              <Badge variant="outline" className="text-[10px] font-bold text-muted-foreground">
                Destinatário: {sampleVariables.nome}
              </Badge>
            </div>

            <div className="p-4 rounded-2xl border border-border/80 bg-gradient-to-b from-card via-card to-muted/20 shadow-xs space-y-3">
              {/* E-mail mockup header */}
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

              {/* E-mail mockup body */}
              <div className="text-xs leading-relaxed whitespace-pre-wrap text-foreground/90 font-sans min-h-[160px] p-2 bg-muted/20 rounded-xl border border-border/40">
                {previewBody || (
                  <span className="text-muted-foreground italic">(Corpo da mensagem vazio)</span>
                )}
              </div>

              {/* Footer branding preview */}
              <div className="pt-2 border-t border-border/40 flex items-center justify-between text-[10px] text-muted-foreground">
                <span>Portal Comunidade MudarCurso • Notificação Automática</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  Pronto para envio
                </span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
