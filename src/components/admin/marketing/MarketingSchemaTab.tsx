// src/components/admin/marketing/MarketingSchemaTab.tsx
import { useState } from 'react'
import { Code2, Copy, CheckCircle2, ExternalLink, Sparkles, Layers } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'

export function MarketingSchemaTab() {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://www.mudarcurso.com.br'

  // Schema específico para a Comunidade & Feed
  const communitySchemaJson = `{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "EducationalOrganization",
      "@id": "${origin}/#organization",
      "name": "MudarCurso",
      "url": "${origin}",
      "logo": "${origin}/assets/logo-mudarcurso.png",
      "description": "Comunidade e plataforma de formação profissional com foco em tecnologia, redação e concursos.",
      "sameAs": [
        "https://instagram.com/mudarcurso",
        "https://linkedin.com/company/mudarcurso"
      ]
    },
    {
      "@type": "DiscussionForumPosting",
      "@id": "${origin}/comunidade/feed#feed",
      "headline": "Feed da Comunidade MudarCurso — Debates, Dúvidas e Artigos",
      "description": "Espaço colaborativo para dúvidas, debates profissionais e networking entre alunos e mentores.",
      "url": "${origin}/comunidade/feed",
      "publisher": {
        "@id": "${origin}/#organization"
      },
      "inLanguage": "pt-BR"
    }
  ]
}`

  const [copied, setCopied] = useState(false)

  const handleCopySchema = () => {
    navigator.clipboard.writeText(communitySchemaJson)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast.success('JSON-LD do Feed e Organização copiado!')
  }

  return (
    <Card className="rounded-[20px] border-border shadow-sm">
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-black flex items-center gap-2">
              <Code2 className="h-5 w-5 text-violet-600" />
              Schema Markup (JSON-LD Estruturado do Feed & Comunidade)
            </CardTitle>
            <CardDescription className="text-xs">
              Dados estruturados para rich snippets do Google com suporte a DiscussionForumPosting e
              EducationalOrganization.
            </CardDescription>
          </div>
          <Badge className="bg-emerald-600 text-white font-mono text-xs font-bold self-start sm:self-auto">
            Válido Schema.org
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <pre className="p-4 rounded-2xl bg-card border font-mono text-xs text-foreground overflow-x-auto whitespace-pre leading-relaxed max-h-80">
          {communitySchemaJson}
        </pre>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button
            size="sm"
            onClick={handleCopySchema}
            className="rounded-xl gradient-button text-white font-black text-xs gap-1.5 h-10 min-h-[40px]"
          >
            {copied ? (
              <>
                <CheckCircle2 className="h-4 w-4" /> JSON-LD Copiado!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" /> Copiar Código JSON-LD
              </>
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              window.open('https://validator.schema.org/', '_blank')
              toast.info('Abrindo validador oficial do Schema.org...')
            }}
            className="rounded-xl text-xs font-bold h-10 min-h-[40px]"
          >
            <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
            Testar no Validador Schema.org
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
export default MarketingSchemaTab
