import React, { useState } from 'react'
import {
  Copy,
  Check,
  MessageSquare,
  FileText,
  Video,
  Smartphone,
  Send,
  Sparkles,
  BookOpen,
  Clock,
  Gift,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from '@/hooks/use-toast'
import type { CourseRecord } from '@/types/community'

interface CourseTemplatesViewProps {
  course: CourseRecord
  accentColor: string
}

export const CourseTemplatesView: React.FC<CourseTemplatesViewProps> = ({
  course,
  accentColor,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const copyToClipboard = async (key: string, title: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content)
      setCopiedKey(key)
      toast({
        title: `${title} copiado! ✅`,
        description: 'Texto copiado para a área de transferência. Pode colar diretamente.',
      })
      setTimeout(() => setCopiedKey(null), 2500)
    } catch {
      toast({
        variant: 'destructive',
        title: 'Erro ao copiar',
        description: 'Não foi possível copiar automaticamente para sua área de transferência.',
      })
    }
  }

  // Textos com fallbacks bem estruturados no padrão MudarCurso
  const scriptWhatsApp =
    course.script_whatsapp ||
    `Olá! Tudo bem? Vi que você tem interesse em dominar ${course.title || 'esta formação'}. ` +
      `Estou abrindo turmas práticas onde você sai com projetos prontos para o mercado. ` +
      `Quer que eu te envie o cronograma oficial com as aulas práticas e certificado com QR Code?`

  const proposalModel =
    course.proposal_model ||
    course.proposal_template ||
    `PROPOSTA DE SERVIÇO PROFISSIONAL — ${course.title || 'FORMAÇÃO PRÁTICA'}\n\n` +
      `1. OBJETIVO: Implementação prática de soluções de ${course.category || 'tecnologia'} focada em resultados reais.\n` +
      `2. ESCOPO: Diagnóstico inicial, execução dos ativos práticos, homologação e treinamento.\n` +
      `3. ENTREGAS: Arquivos finais editáveis, documentação completa e suporte de 15 dias pós-entrega.\n` +
      `4. INVESTIMENTO: R$ 850,00 a R$ 2.400,00 (conforme volume e módulos selecionados).\n` +
      `5. PRAZO ESTIMADO: 5 a 10 dias úteis.`

  const reelsRoteiro =
    course.reels_roteiro ||
    course.reels_script ||
    `[ROTEIRO REELS / TIKTOK — 30 a 45 SEGUNDOS]\n\n` +
      `[00-03s - GANCHO VISUAL]: "Você ainda perde horas tentando fazer isso do jeito antigo?" (Mostrar erro comum na tela)\n` +
      `[04-15s - PROBLEMA & AGITAÇÃO]: "A maioria das pessoas trava porque não domina a técnica do Método MUDAR..."\n` +
      `[16-32s - RESOLUÇÃO PRÁTICA]: "Olha como fica fácil em 3 passos: Passo 1..., Passo 2..., Passo 3..."\n` +
      `[33-45s - CTA FORTE]: "Quer aprender o passo a passo completo? Comente CURSO que eu te mando o link com desconto exclusivo!"`

  const textoCard =
    course.texto_card ||
    course.card_text ||
    `🚀 Domine ${course.title || 'esta habilidade'} na prática!\n\n` +
      `O mercado busca profissionais que resolvem, não quem só tem teoria. Aprenda com o Método MUDAR ` +
      `com laboratórios reais, templates prontos e certificado verificado.\n\n` +
      `👉 Vagas abertas por tempo limitado. Garanta a sua agora mesmo!`

  const mensagemCurta =
    course.mensagem_curta ||
    course.short_message ||
    `Oi! Acabei de liberar uma vaga especial para o curso ${course.title || ''} com condição promocional. Vale muito a pena conferir o cronograma prático: `

  const bioProfissional =
    course.bio_profissional ||
    course.bio ||
    `Especialista prático em ${course.category || 'Tecnologia & Negócios'} | Projetos reais pelo Método MUDAR | Consultoria & Execução Rápida 🎯`

  const bonusList = Array.isArray(course.initial_products)
    ? course.initial_products
    : typeof course.initial_products === 'string'
      ? (course.initial_products as string).split('\n').filter(Boolean)
      : [
          'Kit com 10 Modelos Prontos para Apresentações e Propostas',
          'Acesso vitalício ao Grupo de Estudos e Networking da Comunidade',
          'Planilha Inteligente de Precificação de Serviços Autônomos',
          'Checklist do Especialista para Fechamento Rápido de Clientes',
        ]

  const ritmoSemanal =
    course.weekly_rhythm ||
    course.weekly_pace ||
    'Recomendamos dedicar de 2 a 4 horas por semana, dividindo em 2 sessões práticas de 60 a 90 minutos. O segredo é concluir 1 aula e suas tarefas de laboratório antes de avançar para a próxima etapa.'

  const templates = [
    {
      key: 'script_whatsapp',
      title: 'Script WhatsApp',
      icon: MessageSquare,
      color: 'text-emerald-400',
      borderColor: 'border-emerald-500/30',
      bgHeader: 'bg-emerald-950/30',
      content: scriptWhatsApp,
      description: 'Mensagem validada para abordagem direta de clientes ou leads interessados.',
    },
    {
      key: 'proposal_model',
      title: 'Modelo de Proposta',
      icon: FileText,
      color: 'text-blue-400',
      borderColor: 'border-blue-500/30',
      bgHeader: 'bg-blue-950/30',
      content: proposalModel,
      description: 'Estrutura formal pronta para envio por e-mail ou PDF comercial.',
    },
    {
      key: 'reels_roteiro',
      title: 'Roteiro do Reels (30-45s)',
      icon: Video,
      color: 'text-pink-400',
      borderColor: 'border-pink-500/30',
      bgHeader: 'bg-pink-950/30',
      content: reelsRoteiro,
      description: 'Gancho visual, retenção e chamada para ação para atração orgânica.',
    },
    {
      key: 'texto_card',
      title: '📱 Texto para Card',
      icon: Smartphone,
      color: 'text-violet-400',
      borderColor: 'border-violet-500/30',
      bgHeader: 'bg-violet-950/30',
      content: textoCard,
      description: 'Legenda persuasiva pronta para feed do Instagram, LinkedIn ou Stories.',
    },
    {
      key: 'mensagem_curta',
      title: '💬 Mensagem Curta',
      icon: Send,
      color: 'text-amber-400',
      borderColor: 'border-amber-500/30',
      bgHeader: 'bg-amber-950/30',
      content: mensagemCurta,
      description: 'Disparo rápido para status, listas de transmissão ou Direct.',
    },
  ]

  return (
    <div className="space-y-10">
      {/* Título da seção */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-950/80 border border-indigo-800 text-indigo-300 text-xs font-bold">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Scripts e Templates Prontos</span>
        </div>
        <h3 className="text-xl sm:text-2xl font-black text-white">
          Comunicação e Vendas Prontas para Copiar e Usar
        </h3>
        <p className="text-xs sm:text-sm text-neutral-400 max-w-2xl leading-relaxed">
          Copie os scripts e adapte apenas seus dados pessoais. Todos os modelos foram desenhados
          para gerar confiança imediata e facilitar seus primeiros contatos comerciais.
        </p>
      </div>

      {/* Grid com os 5 cards de templates */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {templates.map((tpl) => {
          const Icon = tpl.icon
          const isCopied = copiedKey === tpl.key

          return (
            <div
              key={tpl.key}
              className={`rounded-2xl border ${tpl.borderColor} bg-[#1E1B4B]/30 overflow-hidden flex flex-col justify-between hover:border-indigo-700/60 transition shadow-lg`}
            >
              <div>
                {/* Header do card */}
                <div
                  className={`p-4 border-b border-indigo-950/80 ${tpl.bgHeader} flex items-center justify-between`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${tpl.color}`} />
                    <span className="text-xs font-bold text-white">{tpl.title}</span>
                  </div>
                  <Badge
                    variant="outline"
                    className="text-[10px] text-neutral-400 border-indigo-900 bg-indigo-950/40"
                  >
                    Pronto para uso
                  </Badge>
                </div>

                {/* Conteúdo textual */}
                <div className="p-4 space-y-2">
                  <p className="text-[11px] text-neutral-400 leading-snug">{tpl.description}</p>
                  <div className="p-3 rounded-xl bg-[#0D091B]/80 border border-indigo-950 font-mono text-[11px] text-neutral-300 whitespace-pre-wrap max-h-48 overflow-y-auto leading-relaxed select-all">
                    {tpl.content}
                  </div>
                </div>
              </div>

              {/* Botão Copiar */}
              <div className="p-4 pt-0">
                <Button
                  type="button"
                  onClick={() => void copyToClipboard(tpl.key, tpl.title, tpl.content)}
                  size="sm"
                  className="w-full rounded-xl bg-indigo-900/60 hover:bg-indigo-800 text-white font-bold text-xs gap-2 border border-indigo-700/40"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar {tpl.title.replace(/^[^\w\s]+/, '').trim()}</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Seção Recursos Adicionais */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-[#1E1B4B]/40 via-[#120E24]/60 to-[#0D091B]/80 border border-indigo-950 space-y-6">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-indigo-400" />
          <h4 className="text-base sm:text-lg font-black text-white">Recursos Adicionais</h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* 📝 Bio Profissional */}
          <div className="p-4 rounded-2xl bg-[#0D091B]/60 border border-indigo-950 space-y-3 flex flex-col justify-between">
            <div className="space-y-1.5">
              <span className="text-xs font-black text-indigo-300">📝 Bio Profissional</span>
              <p className="text-[11px] text-neutral-400">
                Descrição de impacto para colocar no seu perfil do Instagram, LinkedIn ou WhatsApp
                Business.
              </p>
              <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-900/40 text-xs text-neutral-200 leading-relaxed font-sans">
                {bioProfissional}
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void copyToClipboard('bio', 'Bio Profissional', bioProfissional)}
              className="w-full text-xs font-bold border-indigo-800 text-indigo-200 hover:bg-indigo-950 gap-2 mt-2"
            >
              {copiedKey === 'bio' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Bio Copiada!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar Bio Profissional</span>
                </>
              )}
            </Button>
          </div>

          {/* Produtos Iniciais (Bônus) */}
          <div className="p-4 rounded-2xl bg-[#0D091B]/60 border border-indigo-950 space-y-3">
            <div className="flex items-center gap-2">
              <Gift className="w-4 h-4 text-pink-400" />
              <span className="text-xs font-black text-pink-300">Produtos Iniciais (Bônus)</span>
            </div>
            <p className="text-[11px] text-neutral-400">
              Ativos e materiais inclusos nesta formação para acelerar seus resultados.
            </p>
            <ul className="space-y-2 text-xs text-neutral-300">
              {bonusList.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-pink-400 font-bold shrink-0">✓</span>
                  <span className="text-[11px] leading-tight">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Ritmo Semanal Recomendado */}
          <div className="p-4 rounded-2xl bg-[#0D091B]/60 border border-indigo-950 space-y-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-black text-amber-300">Ritmo Semanal Recomendado</span>
            </div>
            <p className="text-[11px] text-neutral-400">
              Como organizar sua rotina de estudos para absorver o conteúdo sem sobrecarga.
            </p>
            <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-900/30 text-xs text-amber-200/90 leading-relaxed">
              {ritmoSemanal}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
export default CourseTemplatesView
