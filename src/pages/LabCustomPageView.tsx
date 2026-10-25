// src/pages/LabCustomPageView.tsx
import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Sparkles,
  ArrowLeft,
  Share2,
  Calendar,
  Globe,
  Loader2,
  Keyboard,
  Award,
  Trophy,
  Construction,
  Layers,
  FileText,
  Clock,
  BookOpen,
  FolderOpen,
  Sliders,
  Settings,
  Shield,
  GraduationCap,
  Users,
  BarChart3,
  Flame,
  CheckCircle2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { getLabCustomPageBySlug, type LabCustomPageRecord } from '@/services/labCustomPagesService'
import { usePageMeta } from '@/hooks/usePageMeta'

// Mapeamento de metadados para slugs conhecidos da plataforma CtLabs
const KNOWN_PAGES: Record<
  string,
  {
    title: string
    badge: string
    group: 'Praticar Digitação' | 'Pedagógico' | 'Admin Master'
    description: string
    icon: React.ElementType
    highlights: string[]
  }
> = {
  // Grupo 1: Praticar Digitação
  'textos-exercicios': {
    title: 'Textos & Exercícios',
    badge: 'Prática Orientada',
    group: 'Praticar Digitação',
    description:
      'Biblioteca selecionada de textos literários, jurídicos, técnicos e de desenvolvimento pessoal calibrados para treino de precisão e fluência no teclado.',
    icon: FileText,
    highlights: [
      'Textos em português ABNT2',
      'Métricas de ritmo por parágrafo',
      'Foco em pontuação e acentuação',
    ],
  },
  'tutor-ia': {
    title: 'Tutor IA',
    badge: 'Inteligência Artificial CtLabs',
    group: 'Praticar Digitação',
    description:
      'Assistente pedagógico com inteligência artificial para diagnosticar seus padrões de digitação, identificar vícios de postura e prescrever treinos personalizados.',
    icon: Sparkles,
    highlights: [
      'Diagnóstico de teclas críticas',
      'Treinos sob medida com IA',
      'Recomendações ergonômicas em tempo real',
    ],
  },

  // Grupo 2: Pedagógico
  'avaliacoes-provas': {
    title: 'Avaliações & Provas',
    badge: 'Módulo Pedagógico',
    group: 'Pedagógico',
    description:
      'Crie e gerencie provas de digitação cronometradas, bancas de concursos simuladas e testes práticos com nota de corte por WPM e precisão.',
    icon: GraduationCap,
    highlights: [
      'Provas com tempo limite rígido',
      'Nota de corte configurável',
      'Geração de atas e notas oficiais',
    ],
  },
  'turmas-alunos': {
    title: 'Turmas & Alunos',
    badge: 'Módulo Pedagógico',
    group: 'Pedagógico',
    description:
      'Acompanhamento de turmas presenciais e online, frequência de treino dos estudantes e metas pedagógicas coletivas.',
    icon: Users,
    highlights: [
      'Visão consolidada por turma',
      'Taxa de frequência e engajamento',
      'Exportação de listas para coordenação',
    ],
  },
  'ranking-geral': {
    title: 'Ranking Geral',
    badge: 'Módulo Pedagógico',
    group: 'Pedagógico',
    description:
      'Classificação geral de alunos por WPM líquido, precisão e horas de treino no laboratório, com filtros por turma e período.',
    icon: Trophy,
    highlights: [
      'Tabela de líderes por WPM',
      'Métrica de precisão balanceada',
      'Filtros por turma e período',
    ],
  },
  'dashboard-professor': {
    title: 'Dashboard Professor',
    badge: 'Módulo Pedagógico',
    group: 'Pedagógico',
    description:
      'Painel analítico para professores com gráficos de evolução por estudante, alertas de desvio de precisão e métricas de desempenho pedagógico.',
    icon: BarChart3,
    highlights: [
      'Gráficos de evolução semanal',
      'Alertas de alunos com dificuldade',
      'Indicadores de retenção pedagógica',
    ],
  },
  'correcoes-erros': {
    title: 'Correções de Erros',
    badge: 'Módulo Pedagógico',
    group: 'Pedagógico',
    description:
      'Mecanismo de análise minuciosa de teclas com maior incidência de falha (calcanhar de Aquiles) e prescrição de rotinas de recuperação.',
    icon: Shield,
    highlights: [
      'Mapeamento do calcanhar de Aquiles',
      'Histórico de tentativas e acertos',
      'Treinos focados nas teclas críticas',
    ],
  },
  'relatorios-escolares': {
    title: 'Relatórios Escolares',
    badge: 'Módulo Pedagógico',
    group: 'Pedagógico',
    description:
      'Emissão de relatórios acadêmicos oficiais, boletins de progresso em digitação e fichas individuais prontas para impressão e arquivo escolar.',
    icon: FileText,
    highlights: [
      'Boletim individual por estudante',
      'Pronto para impressão em folha A4',
      'Assinatura digital pedagógica',
    ],
  },
  'editor-aulas': {
    title: 'Editor de Aulas',
    badge: 'Módulo Pedagógico / Master',
    group: 'Pedagógico',
    description:
      'Ambiente de autoria para estruturação de novas aulas de digitação, definição de metas de WPM, regras de aprovação e textos-base.',
    icon: BookOpen,
    highlights: [
      'Editor de textos-base com ABNT2',
      'Definição de metas de WPM e precisão',
      'Liberação sequencial de conteúdos',
    ],
  },

  // Grupo 3: Admin Master
  'dashboard-admin': {
    title: 'Dashboard Admin',
    badge: 'Painel Master',
    group: 'Admin Master',
    description:
      'Visão executiva e gerencial de todo o Laboratório CtLabs: volume de sessões, servidores, taxas de conclusão e estatísticas globais.',
    icon: BarChart3,
    highlights: [
      'Sessões totais registradas',
      'Média de WPM da comunidade',
      'Indicadores de uso por horário',
    ],
  },
  'textos-oficiais': {
    title: 'Textos Oficiais',
    badge: 'Painel Master',
    group: 'Admin Master',
    description:
      'Repositório oficial de conteúdos institucionais, manifestos, termos de serviço e materiais de referência padronizados do ecossistema.',
    icon: BookOpen,
    highlights: [
      'Textos institucionais do MudarCurso',
      'Controle de versões de textos',
      'Padronização visual e tipográfica',
    ],
  },
  'biblioteca-arquivos': {
    title: 'Biblioteca de Arquivos',
    badge: 'Painel Master',
    group: 'Admin Master',
    description:
      'Gerenciador central de uploads de PDFs, apostilas, exercícios complementares e mídias de apoio às aulas de digitação.',
    icon: FolderOpen,
    highlights: [
      'Upload seguro via Skip Cloud',
      'Organização por trilhas e programas',
      'Download liberado para estudantes',
    ],
  },
  'atalhos-teclado': {
    title: 'Atalhos de Teclado',
    badge: 'Painel Master',
    group: 'Admin Master',
    description:
      'Módulo especializado no treino de combinações de teclas do sistema operacional, navegadores e ferramentas de escritório (Ctrl+C, Ctrl+V, Alt+Tab, etc.).',
    icon: Keyboard,
    highlights: [
      'Atalhos do Windows e Linux',
      'Combinações em softwares de escritório',
      'Feedback sonoro imediato de acerto',
    ],
  },
  'personalizacao-tema': {
    title: 'Personalização & Tema',
    badge: 'Painel Master',
    group: 'Admin Master',
    description:
      'Configurações visuais do Laboratório CtLabs: paletas de cor de destaque, fontes tipográficas, modos claro/escuro e estilos de cursor.',
    icon: Sliders,
    highlights: [
      'Seletor de paletas elétricas',
      'Tipografia monoespaçada recomendada',
      'Customização dos badges e headers',
    ],
  },
  'configuracoes-globais': {
    title: 'Configurações Globais',
    badge: 'Painel Master',
    group: 'Admin Master',
    description:
      'Parâmetros globais do motor de treino: tempos de sessão, regras de backspace, toggles de mecânicos avançados e limites de tentativas.',
    icon: Settings,
    highlights: [
      'Tempo padrão de sessão (60s)',
      'Penalidade de backspace ativa/inativa',
      'Sincronização com app_settings',
    ],
  },
  'perfil-coordenador': {
    title: 'Perfil do Coordenador',
    badge: 'Painel Master',
    group: 'Admin Master',
    description:
      'Dados institucionais do coordenador pedagógico responsável pelo Laboratório CtLabs, dados de contato e assinaturas de certificados.',
    icon: Shield,
    highlights: [
      'Dados de contato e plantão',
      'Assinatura oficial nos certificados',
      'Registro de coordenação pedagógica',
    ],
  },
  'manifesto-movimento': {
    title: 'Manifesto & Movimento',
    badge: 'Painel Master',
    group: 'Admin Master',
    description:
      'Os princípios fundamentais do projeto MudarCurso: fluência no teclado como alavanca de produtividade real, renda e autonomia profissional.',
    icon: Flame,
    highlights: [
      'Por que existimos: trabalho vivo',
      'Menos promessa, mais prática',
      'Fluência técnica acessível para todos',
    ],
  },
  'conteudos-escola': {
    title: 'Conteúdos da Escola',
    badge: 'Painel Master',
    group: 'Admin Master',
    description:
      'Catálogo completo dos cursos integrados, trilhas de aprendizagem parceiras e matriz curricular do ecossistema de formação.',
    icon: Layers,
    highlights: [
      'Cursos de capacitação profissional',
      'Integração com sala de aula',
      'Matrizes curriculares alinhadas',
    ],
  },
  'exportacao-dados': {
    title: 'Exportação de Dados',
    badge: 'Painel Master',
    group: 'Admin Master',
    description:
      'Ferramenta para exportação completa de registros em CSV, relatórios em JSON e sincronização com sistemas externos ou auditoria.',
    icon: FileText,
    highlights: [
      'Exportação de sessões em CSV',
      'Auditoria de integridade pedagógica',
      'Backup estruturado do histórico',
    ],
  },
}

export default function LabCustomPageView() {
  const { slug } = useParams<{ slug: string }>()
  const cleanSlug = (slug || '').trim().toLowerCase().replace(/^\/+/, '')
  const [page, setPage] = useState<LabCustomPageRecord | null>(null)
  const [loading, setLoading] = useState(true)

  // Metadados estáticos pré-configurados
  const known = KNOWN_PAGES[cleanSlug]

  useEffect(() => {
    if (!cleanSlug) return
    setLoading(true)
    getLabCustomPageBySlug(cleanSlug)
      .then((data) => setPage(data))
      .catch((err) => {
        console.warn('[LabCustomPageView] Erro ao carregar página customizada:', err)
        setPage(null)
      })
      .finally(() => setLoading(false))
  }, [cleanSlug])

  const title =
    page?.title ||
    known?.title ||
    cleanSlug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  const description =
    page?.seo_description ||
    known?.description ||
    'Módulo em implantação pedagógica no Laboratório de Digitação CtLabs · MudarCurso.'
  const heroBadge = page?.hero_badge || known?.badge || 'Laboratório CtLabs'
  const groupLabel = known?.group || 'Laboratório CtLabs'

  usePageMeta({
    title: `${title} · Laboratório CtLabs`,
    description,
  })

  const handleShare = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href)
      toast.success('Link copiado para a área de transferência!')
    }
  }

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-8 h-8 animate-spin text-violet-600" />
        <p className="text-sm text-neutral-500 font-medium">Carregando módulo do laboratório...</p>
      </div>
    )
  }

  const IconComponent = known?.icon || Layers

  return (
    <div className="min-h-screen bg-neutral-50/60 dark:bg-neutral-950/40 pb-20">
      {/* Topo / Breadcrumb */}
      <div className="border-b border-neutral-200 dark:border-neutral-800 bg-white/90 dark:bg-neutral-900/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <Link
            to="/typing-lab"
            className="inline-flex items-center gap-2 text-xs font-bold text-neutral-600 dark:text-neutral-400 hover:text-violet-600 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar ao Typing Lab</span>
          </Link>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleShare}
              className="text-xs h-8 rounded-xl gap-1.5 border-neutral-200 dark:border-neutral-700"
            >
              <Share2 className="w-3.5 h-3.5 text-neutral-500" />
              <span>Compartilhar</span>
            </Button>
            <Link to="/typing-lab">
              <Button
                size="sm"
                className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold h-8 rounded-xl gap-1.5 shadow-xs"
              >
                <Keyboard className="w-3.5 h-3.5" />
                <span>Praticar Digitação</span>
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        {/* Hero Card da Rota */}
        <div className="rounded-[28px] border-2 border-violet-100 dark:border-violet-900/40 bg-white dark:bg-neutral-900 p-6 sm:p-10 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Badge className="bg-gradient-to-r from-violet-600 to-pink-500 text-white font-black text-[11px] px-3 py-1 rounded-full uppercase tracking-wider shadow-2xs">
              {heroBadge}
            </Badge>
            <span className="text-xs font-bold text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-900/60 px-2.5 py-0.5 rounded-full">
              {groupLabel}
            </span>
            <span className="text-xs font-mono text-neutral-400">/typing-lab/{cleanSlug}</span>
          </div>

          <div className="flex items-start gap-4 pt-1">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500/10 to-pink-500/10 border border-violet-200 dark:border-violet-900/50 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0 shadow-2xs">
              <IconComponent className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-4xl font-black text-neutral-900 dark:text-white tracking-tight">
                {title}
              </h1>
              <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-2xl">
                {description}
              </p>
            </div>
          </div>

          {/* Destaques / Funcionalidades do Módulo */}
          {known?.highlights && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-neutral-100 dark:border-neutral-800">
              {known.highlights.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/70 dark:border-neutral-700/60 text-xs font-semibold text-neutral-700 dark:text-neutral-300"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">{item}</span>
                </div>
              ))}
            </div>
          )}

          <div className="pt-2 flex items-center gap-4 text-xs text-neutral-400 border-t border-neutral-100 dark:border-neutral-800">
            <span className="flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-violet-600" />
              Laboratório CtLabs Ativo
            </span>
            <span>&bull;</span>
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-neutral-400" />
              Portal MudarCurso
            </span>
          </div>
        </div>

        {/* Conteúdo Dinâmico OU Banner Elegante de Em Construção */}
        {page?.content_html ? (
          <div className="rounded-[28px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 sm:p-10 shadow-sm prose prose-neutral dark:prose-invert max-w-none">
            <div
              className="space-y-4 text-neutral-800 dark:text-neutral-200 leading-relaxed"
              dangerouslySetInnerHTML={{ __html: page.content_html }}
            />
          </div>
        ) : (
          <div className="rounded-[28px] border-2 border-dashed border-amber-300 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 p-8 sm:p-10 text-center space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 flex items-center justify-center mx-auto shadow-2xs">
              <Construction className="w-8 h-8" />
            </div>
            <div className="space-y-2 max-w-lg mx-auto">
              <Badge
                variant="outline"
                className="bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 border-amber-300 text-[10px] font-black uppercase tracking-wider px-3 py-1"
              >
                Módulo em Construção
              </Badge>
              <h2 className="text-xl sm:text-2xl font-black text-neutral-900 dark:text-white">
                Módulo Pedagógico em Fase de Ativação
              </h2>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                A tela <strong>{title}</strong> faz parte do plano pedagógico e administrativo do
                Laboratório CtLabs. Os recursos interativos estão sendo preparados pela coordenação
                e estarão disponíveis para prática e gestão em breve.
              </p>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link to="/typing-lab">
                <Button className="bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold h-10 px-5 gap-2 shadow-sm">
                  <Keyboard className="w-4 h-4" />
                  <span>Praticar Digitação Agora</span>
                </Button>
              </Link>
              <Link to="/ranking">
                <Button
                  variant="outline"
                  className="rounded-xl text-xs font-bold h-10 px-5 gap-2 border-neutral-300 dark:border-neutral-700"
                >
                  <Trophy className="w-4 h-4 text-amber-500" />
                  <span>Ver Ranking Geral</span>
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Banners Auxiliares do Ecossistema CtLabs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            to="/ranking"
            className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-violet-300 dark:hover:border-violet-700 transition flex items-center gap-4 group shadow-2xs"
          >
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                Ranking Geral de WPM
              </h3>
              <p className="text-xs text-neutral-500">
                Veja o quadro de líderes e os maiores ritmos da comunidade.
              </p>
            </div>
          </Link>

          <Link
            to="/recompensas"
            className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-violet-300 dark:hover:border-violet-700 transition flex items-center gap-4 group shadow-2xs"
          >
            <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                Loja de Premiações
              </h3>
              <p className="text-xs text-neutral-500">
                Troque seus XPs conquistados nas sessões por recompensas.
              </p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  )
}
