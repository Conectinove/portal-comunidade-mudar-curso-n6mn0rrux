// src/components/admin/marketing/MarketingAiContentTab.tsx
import { useState } from 'react'
import { Brain, Sparkles, Copy, CheckCircle2, RefreshCw, Send, ArrowRight } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface GeneratedIdea {
  id: string
  title: string
  targetRoute: string
  hook: string
  cta: string
}

const DEFAULT_IDEAS: GeneratedIdea[] = [
  {
    id: 'idea-1',
    title: '5 Dúvidas Reais de Carreira que Nossos Alunos Responderam no Feed',
    targetRoute: '/comunidade/feed',
    hook: 'Você não precisa errar sozinho no início da carreira.',
    cta: 'Participe do debate aberto no Feed da Comunidade MudarCurso.',
  },
  {
    id: 'idea-2',
    title: 'Como Usar o Feed da Comunidade para Conectar com Mentores e Conseguir Vagas',
    targetRoute: '/comunidade/feed',
    hook: 'Networking prático vale mais que 100 candidaturas sem resposta.',
    cta: 'Veja os relatos e faça networking agora no Feed.',
  },
  {
    id: 'idea-3',
    title: 'Da Redação ao Pacote Office: O que os Concursos Estão Cobrando em 2026',
    targetRoute: '/comunidade/feed',
    hook: 'O edital mudou e quem estuda com método sai na frente.',
    cta: 'Acesse os resumos em PDF compartilhados pelos professores no Feed.',
  },
]

export function MarketingAiContentTab() {
  const [topic, setTopic] = useState('Feed da Comunidade e Transição de Carreira')
  const [generating, setGenerating] = useState(false)
  const [ideas, setIdeas] = useState<GeneratedIdea[]>(DEFAULT_IDEAS)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const handleGenerate = () => {
    if (!topic.trim()) {
      toast.error('Digite um tema para a inteligência artificial.')
      return
    }

    setGenerating(true)
    setTimeout(() => {
      const generated: GeneratedIdea[] = [
        {
          id: `idea-${Date.now()}-1`,
          title: `Por que o Feed da Comunidade se tornou o hub #1 para quem busca ${topic}?`,
          targetRoute: '/comunidade/feed',
          hook: `Os melhores materiais e mentorias práticas para ${topic} acontecem em tempo real.`,
          cta: 'Clique para conferir os debates e materiais gratuitos no Feed.',
        },
        {
          id: `idea-${Date.now()}-2`,
          title: `3 Lições Práticas sobre ${topic} que você não aprende na faculdade`,
          targetRoute: '/comunidade/feed',
          hook: 'Aprender na prática economiza anos de tentativa e erro.',
          cta: 'Veja o passo a passo completo no Feed da Comunidade MudarCurso.',
        },
        ...ideas,
      ]

      setIdeas(generated.slice(0, 8))
      setGenerating(false)
      toast.success('Pautas geradas com sucesso com foco na divulgação do Feed!')
    }, 600)
  }

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
    toast.success('Pauta copiada!')
  }

  return (
    <Card className="rounded-[20px] border-border shadow-sm">
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-black flex items-center gap-2">
              <Brain className="h-5 w-5 text-violet-600" />
              IA & Geração de Conteúdo Estratégico para Divulgação
            </CardTitle>
            <CardDescription className="text-xs">
              Gere títulos magnéticos, ganchos e chamadas com foco em promover o Feed da Comunidade.
            </CardDescription>
          </div>
          <Badge className="bg-violet-600 text-white text-xs font-bold self-start sm:self-auto">
            <Sparkles className="h-3 w-3 mr-1 text-yellow-300" />
            IA MudarCurso
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Input de tema */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <Input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Digite um tema (ex: Feed da Comunidade, Redação Nota 1000, SERPRÓ)..."
            className="h-11 rounded-xl text-xs font-medium"
          />
          <Button
            onClick={handleGenerate}
            disabled={generating}
            className="h-11 rounded-xl gradient-button text-white font-black text-xs px-5 shadow-sm min-h-[44px]"
          >
            {generating ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 mr-2 text-yellow-300" />
            )}
            Gerar Ideias com IA
          </Button>
        </div>

        {/* Lista de Ideias */}
        <div className="space-y-3">
          {ideas.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-2xl border border-border bg-card hover:border-violet-300 transition-all space-y-2"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <h4 className="text-xs font-black text-foreground leading-snug">{item.title}</h4>
                  <p className="text-[11px] text-muted-foreground">
                    <strong className="text-violet-600">Gancho:</strong> {item.hook}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    <strong className="text-emerald-600">CTA de Divulgação:</strong> {item.cta}
                  </p>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    handleCopy(
                      item.id,
                      `${item.title}\n\n${item.hook}\n\n${item.cta}\n${item.targetRoute}`,
                    )
                  }
                  className="rounded-xl text-xs font-bold h-8 px-2.5 shrink-0"
                >
                  {copiedId === item.id ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 mr-1" /> Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 mr-1" /> Copiar Pauta
                    </>
                  )}
                </Button>
              </div>

              <div className="pt-2 border-t flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                <span>Página de Destino Promovida:</span>
                <span className="text-violet-600 font-bold">{item.targetRoute}</span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
export default MarketingAiContentTab
