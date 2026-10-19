import React from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Sparkles, Clock, Calendar } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { CentralBeehiivLayout } from '@/components/central/CentralBeehiivLayout'

const SECTION_DATA: Record<string, { title: string; desc: string; icon: string }> = {
  podcasts: {
    title: 'Podcasts & Aulas em Áudio',
    desc: 'Hospede episódios de podcasts e distribua áudios das aulas diretamente para seus assinantes.',
    icon: '🎙️',
  },
  assinantes: {
    title: 'Gerenciamento de Assinantes',
    desc: 'Visualize assinantes ativos, controle de aprovações, histórico de leitura e segmentações por tags.',
    icon: '👥',
  },
  automacoes: {
    title: 'Automações & Réguas de E-mail',
    desc: 'Fluxos de boas-vindas, reengajamento automático e notificações inteligentes via e-mail e WhatsApp.',
    icon: '⚡',
  },
  'recomendacoes-pagas': {
    title: 'Recomendações Pagas',
    desc: 'Faça parcerias com outros criadores da rede beehiiv e seja remunerado por cada leitor qualificado enviado.',
    icon: '🎁',
  },
  assinaturas: {
    title: 'Planos de Assinatura Premium',
    desc: 'Configure planos pagos, cobrança recorrente e conteúdo exclusivo para membros pagantes.',
    icon: '💳',
  },
  recomendacoes: {
    title: 'Rede de Recomendações',
    desc: 'Cresça organicamente trocando recomendações mútuas com publicações parceiras da comunidade.',
    icon: '🤝',
  },
}

export default function CentralPlaceholderPage() {
  const { section = 'podcasts' } = useParams<{ section: string }>()
  const data = SECTION_DATA[section] || {
    title: 'Módulo em Expansão',
    desc: 'Este recurso do motor beehiiv da Central de Comando estará disponível nas próximas versões.',
    icon: '🚀',
  }

  return (
    <CentralBeehiivLayout activeItem={section}>
      <div className="p-4 sm:p-12 max-w-2xl mx-auto text-center space-y-6 pt-16 animate-in fade-in duration-300">
        <div className="text-5xl">{data.icon}</div>

        <div className="space-y-2">
          <Badge className="bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300 border-violet-200 dark:border-violet-800 text-[11px] font-black">
            Central de Comando · Em Breve
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
            {data.title}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-lg mx-auto">
            {data.desc}
          </p>
        </div>

        <div className="rounded-2xl border border-violet-200/80 dark:border-violet-900/60 bg-gradient-to-br from-violet-50/50 via-card to-pink-50/30 p-5 text-left text-xs space-y-2">
          <div className="flex items-center gap-2 font-bold text-violet-800 dark:text-violet-300">
            <Sparkles className="h-4 w-4 text-violet-600" />
            <span>Estrutura de expansão beehiiv</span>
          </div>
          <p className="text-muted-foreground leading-relaxed">
            A infraestrutura desta seção já está mapeada na navegação lateral da Central de Comando.
            Você pode navegar livremente pelo <strong>Painel</strong>, pelo{' '}
            <strong>Boletim informativo</strong> com Edição Avançada e pela{' '}
            <strong>Rede de Anúncios</strong>.
          </p>
        </div>

        <div className="flex items-center justify-center gap-3 pt-4">
          <Link to="/comunidade/central">
            <Button variant="outline" className="rounded-xl text-xs font-bold gap-1.5">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Voltar ao Painel</span>
            </Button>
          </Link>
          <Link to="/comunidade/central/posts/novo/editor">
            <Button className="rounded-xl text-xs font-black bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-md shadow-violet-500/20">
              Abrir Edição Avançada
            </Button>
          </Link>
        </div>
      </div>
    </CentralBeehiivLayout>
  )
}
