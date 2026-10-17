import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Sparkles,
  ArrowRight,
  TrendingUp,
  Briefcase,
  GraduationCap,
  Layers,
  CheckCircle2,
  Bookmark,
  Share2,
  Compass,
  DollarSign,
  ChevronRight,
  Lightbulb,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export interface CarreiraSugestao {
  id: string
  titulo: string
  area: string
  faixaSalarial: string
  tagsHabilidades: string[]
  emAlta: boolean
  descricao: string
  trilhaSugerida: string
  linkMatricula?: string
}

export const CARREIRAS_QUIZ_SEED: CarreiraSugestao[] = [
  {
    id: 'social-media-manager',
    titulo: 'Social Media Manager',
    area: 'Marketing Digital',
    faixaSalarial: 'R$ 2.000 - R$ 7.000',
    tagsHabilidades: ['Copywriting', 'Estratégia de conteúdo', 'Análise de métricas'],
    emAlta: true,
    descricao:
      'Planeja e executa estratégias de conteúdo em redes sociais, cria calendários editoriais, gera engajamento e analisa KPIs de crescimento orgânico e pago.',
    trilhaSugerida: 'Marketing Digital & Gestão de Conteúdo',
    linkMatricula: '/catalogo',
  },
  {
    id: 'gestor-de-trafego-pago',
    titulo: 'Gestor de Tráfego Pago',
    area: 'Marketing Digital',
    faixaSalarial: 'R$ 2.500 - R$ 15.000',
    tagsHabilidades: ['Meta Ads', 'Google Ads', 'Análise de dados'],
    emAlta: true,
    descricao:
      'Especialista em compra de mídia e campanhas de alta conversão em Meta Ads, Google Ads e TikTok Ads para empresas e infoprodutores.',
    trilhaSugerida: 'Tráfego Pago & Performance',
    linkMatricula: '/catalogo',
  },
  {
    id: 'copywriter',
    titulo: 'Copywriter',
    area: 'Marketing Digital',
    faixaSalarial: 'R$ 2.000 - R$ 12.000',
    tagsHabilidades: ['Persuasão', 'Pesquisa de público', 'Storytelling'],
    emAlta: true,
    descricao:
      'Escreve textos altamente persuasivos para páginas de vendas, roteiros de vídeos promocionais, anúncios e e-mails que convertem leitores em clientes.',
    trilhaSugerida: 'Redação Publicitária & Copywriting SERPRÓ',
    linkMatricula: '/catalogo',
  },
  {
    id: 'analista-de-marketing',
    titulo: 'Analista de Marketing',
    area: 'Marketing Digital',
    faixaSalarial: 'R$ 2.500 - R$ 9.000',
    tagsHabilidades: ['Planejamento', 'Métricas', 'Campanhas'],
    emAlta: true,
    descricao:
      'Atua de ponta a ponta no funil de vendas, pesquisa de concorrentes, criação de planos de ação e acompanhamento de ROI em empresas e agências.',
    trilhaSugerida: 'Marketing Estratégico & Vendas',
    linkMatricula: '/catalogo',
  },
  // Mais carreiras para os outros interesses
  {
    id: 'designer-grafico-comercial',
    titulo: 'Designer Gráfico Comercial',
    area: 'Design Gráfico',
    faixaSalarial: 'R$ 2.200 - R$ 8.000',
    tagsHabilidades: ['Photoshop', 'Illustrator', 'Identidade Visual'],
    emAlta: true,
    descricao:
      'Cria peças visuais comerciais, embalagens, cartazes, posts e identidades visuais marcantes para marcas do varejo e serviços.',
    trilhaSugerida: 'Design Gráfico Profissional SERPRÓ',
    linkMatricula: '/catalogo',
  },
  {
    id: 'ui-ux-designer',
    titulo: 'UI/UX Designer',
    area: 'UX/UI',
    faixaSalarial: 'R$ 3.500 - R$ 14.000',
    tagsHabilidades: ['Figma', 'Prototipagem', 'Design Systems'],
    emAlta: true,
    descricao:
      'Projeta interfaces de aplicativos e sites focadas em usabilidade e experiência agradável para o usuário final.',
    trilhaSugerida: 'Web Design & Experiência Digital',
    linkMatricula: '/catalogo',
  },
  {
    id: 'desenvolvedor-frontend',
    titulo: 'Desenvolvedor Front-end',
    area: 'Programação',
    faixaSalarial: 'R$ 3.000 - R$ 13.000',
    tagsHabilidades: ['React', 'TypeScript', 'Tailwind CSS'],
    emAlta: true,
    descricao:
      'Constrói telas dinâmicas e portais modernos conectando APIs e garantindo alta performance na web.',
    trilhaSugerida: 'Programação Web do Zero ao Avançado',
    linkMatricula: '/catalogo',
  },
  {
    id: 'editor-de-video-reels',
    titulo: 'Editor de Vídeos & Shorts',
    area: 'Produção de Vídeo',
    faixaSalarial: 'R$ 2.000 - R$ 8.500',
    tagsHabilidades: ['Premiere Pro', 'After Effects', 'CapCut Pro'],
    emAlta: true,
    descricao:
      'Edição dinâmica de vídeos verticais para TikTok, Instagram Reels e YouTube Shorts com ritmo acelerado e retenção alta.',
    trilhaSugerida: 'Edição de Vídeo & Motion Design',
    linkMatricula: '/catalogo',
  },
]

export const CHIPS_INTERESSES = [
  'Design Gráfico',
  'UX/UI',
  'Programação',
  'Marketing Digital',
  'Produção de Vídeo',
  'Fotografia',
  'Música',
  'Games',
  'Moda',
  'Arquitetura',
  'Escrita Criativa',
  'Animação',
  'Social Media',
  'Branding',
  'Dados & Analytics',
  'IA Aplicada',
]

export default function QuizCarreira() {
  const [interessesSelecionados, setInteressesSelecionados] = useState<string[]>([
    'Marketing Digital',
  ])
  const [salvos, setSalvos] = useState<string[]>([])

  const toggleInteresse = (item: string) => {
    setInteressesSelecionados((prev) => {
      if (prev.includes(item)) {
        if (prev.length === 1) {
          toast.info('Selecione pelo menos 1 interesse para ver carreiras sugeridas.')
          return prev
        }
        return prev.filter((i) => i !== item)
      }
      if (prev.length >= 5) {
        toast.info('Você pode selecionar no máximo 5 interesses por vez.')
        return prev
      }
      return [...prev, item]
    })
  }

  const toggleSalvar = (id: string, titulo: string) => {
    setSalvos((prev) => {
      const exists = prev.includes(id)
      if (exists) {
        toast.info(`Removido dos favoritos: ${titulo}`)
        return prev.filter((i) => i !== id)
      } else {
        toast.success(`Carreira salva com sucesso: ${titulo}! ⭐`)
        return [...prev, id]
      }
    })
  }

  // Filtragem de carreiras sugeridas de acordo com os interesses selecionados
  const carreirasSugeridas = useMemo(() => {
    const list = CARREIRAS_QUIZ_SEED.filter((carreira) => {
      // Se Marketing Digital estiver selecionado ou a área bater com algum selecionado
      return (
        interessesSelecionados.includes(carreira.area) ||
        (interessesSelecionados.includes('Social Media') &&
          carreira.id === 'social-media-manager') ||
        (interessesSelecionados.includes('Branding') && carreira.id === 'copywriter') ||
        (interessesSelecionados.includes('Dados & Analytics') &&
          carreira.id === 'gestor-de-trafego-pago')
      )
    })

    if (list.length === 0) {
      return CARREIRAS_QUIZ_SEED.slice(0, 4)
    }
    return list
  }, [interessesSelecionados])

  return (
    <div className="min-h-screen bg-[#faf8ff] text-slate-900 selection:bg-violet-500 selection:text-white">
      {/* Topo da página com navegação e marca */}
      <header className="sticky top-0 z-40 border-b border-violet-100 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 via-purple-600 to-fuchsia-500 text-white shadow-md shadow-violet-500/20 group-hover:scale-105 transition-transform">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-black tracking-tight text-violet-950">
                Mudar<span className="text-violet-600">Curso</span>
              </span>
              <span className="block text-[10px] font-bold text-muted-foreground -mt-1">
                Quiz de Carreira & Vocacional
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link to="/catalogo">
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl border-violet-200 text-xs font-bold text-violet-700 hover:bg-violet-50"
              >
                Ver Catálogo
              </Button>
            </Link>
            <Link to="/comunidade">
              <Button
                size="sm"
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black shadow-xs"
              >
                Acessar Portal
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal fiel à Captura 3 */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
        {/* Cabeçalho do Quiz */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-extrabold text-violet-700 mb-2">
            <Sparkles className="h-3.5 w-3.5 text-violet-600" />
            Diagnóstico Vocacional Inteligente
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-violet-950">
            Descubra a carreira ideal para o seu perfil
          </h1>
          <p className="mt-2 text-sm sm:text-base text-muted-foreground max-w-2xl">
            Selecione de 1 a 5 áreas de interesse abaixo para gerar recomendações personalizadas com
            faixas salariais reais do mercado brasileiro e habilidades mais valorizadas.
          </p>
        </div>

        {/* Grid bipartido fiel à captura: Seus Interesses à esquerda | Carreiras Sugeridas à direita */}
        <div className="grid gap-8 lg:grid-cols-12 items-start">
          {/* COLUNA ESQUERDA: Seus Interesses */}
          <div className="lg:col-span-5 rounded-3xl border border-violet-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-violet-100 pb-4 mb-5">
              <h2 className="text-lg font-black text-violet-950 tracking-tight">Seus Interesses</h2>
              <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-black text-violet-600 border border-violet-100">
                {interessesSelecionados.length}/5 selecionados
              </span>
            </div>

            {/* Chips de Interesses (fiel à captura 3) */}
            <div className="flex flex-wrap gap-2.5">
              {CHIPS_INTERESSES.map((chip) => {
                const isSelected = interessesSelecionados.includes(chip)
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => toggleInteresse(chip)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all shadow-2xs ${
                      isSelected
                        ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-sm shadow-violet-500/25 scale-[1.02]'
                        : 'border border-violet-100 bg-white text-slate-700 hover:border-violet-300 hover:bg-violet-50/50'
                    }`}
                  >
                    {isSelected && <CheckCircle2 className="h-3.5 w-3.5" />}
                    {chip}
                  </button>
                )
              })}
            </div>

            {/* Dica da Donna Simpática */}
            <div className="mt-8 rounded-2xl bg-gradient-to-br from-violet-50/70 to-fuchsia-50/50 p-4 border border-violet-100 text-xs">
              <div className="flex items-center gap-2 font-black text-violet-900 mb-1">
                <Lightbulb className="h-4 w-4 text-violet-600 shrink-0" />
                Como funciona o algoritmo?
              </div>
              <p className="text-muted-foreground leading-relaxed">
                Cruzamos suas escolhas com mais de 101 ocupações mapeadas no mercado brasileiro pelo
                Método Conectinove, priorizando vagas com alta demanda e formação profissional
                acessível.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-violet-100 flex items-center justify-between text-xs">
              <span className="text-muted-foreground font-medium">
                Precisa de orientação ao vivo?
              </span>
              <Link
                to="/curso/serpro"
                className="font-bold text-violet-600 hover:text-violet-800 flex items-center gap-1"
              >
                Falar com consultor <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* COLUNA DIREITA: Carreiras Sugeridas (Cards fiéis à captura 3) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="text-violet-600 text-lg">✨</span>
                <h2 className="text-lg font-black text-violet-950 tracking-tight">
                  Carreiras Sugeridas
                </h2>
              </div>
              <span className="text-xs font-bold text-muted-foreground">
                {carreirasSugeridas.length} opções encontradas
              </span>
            </div>

            {/* Lista de cards conforme captura */}
            <div className="space-y-3.5">
              {carreirasSugeridas.map((item) => {
                const isSaved = salvos.includes(item.id)
                return (
                  <div
                    key={item.id}
                    className="rounded-3xl border border-violet-100/90 bg-white p-5 shadow-sm hover:shadow-md hover:border-violet-300 transition-all group"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base sm:text-lg font-black text-violet-950">
                            {item.titulo}
                          </h3>
                          <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-bold text-violet-700 border border-violet-100">
                            {item.area}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-500">
                          Faixa salarial:{' '}
                          <strong className="text-slate-800 font-black">
                            {item.faixaSalarial}
                          </strong>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.emAlta && (
                          <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-[10px] font-black text-purple-700 border border-purple-200/80">
                            Em alta
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleSalvar(item.id, item.titulo)}
                          className="rounded-xl p-1.5 text-muted-foreground hover:bg-violet-50 hover:text-violet-600 transition"
                          title="Salvar carreira"
                        >
                          <Bookmark
                            className={`h-4 w-4 ${isSaved ? 'fill-violet-600 text-violet-600' : ''}`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Descrição resumida */}
                    <p className="mt-2 text-xs text-muted-foreground leading-relaxed line-clamp-2">
                      {item.descricao}
                    </p>

                    {/* Tags de Habilidades fiéis à captura 3 (pílulas roxas) */}
                    <div className="mt-3.5 flex flex-wrap gap-1.5 items-center">
                      {item.tagsHabilidades.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-purple-600 px-3 py-1 text-[11px] font-bold text-white shadow-2xs"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    {/* Rodapé do card: Trilha sugerida + Botão de Matrícula */}
                    <div className="mt-4 pt-3 border-t border-violet-100/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-1.5 text-muted-foreground font-medium truncate">
                        <GraduationCap className="h-3.5 w-3.5 text-violet-600 shrink-0" />
                        <span>Trilha indicada:</span>
                        <strong className="text-violet-900 font-bold truncate">
                          {item.trilhaSugerida}
                        </strong>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Link to={item.linkMatricula || '/catalogo'}>
                          <Button
                            size="sm"
                            className="rounded-xl h-8 px-3 text-xs font-black bg-gradient-to-r from-violet-600 to-purple-600 text-white hover:from-violet-700 hover:to-purple-700 shadow-xs gap-1"
                          >
                            Ver Formação <ArrowRight className="h-3 w-3" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Rodapé inferior com botão "Versões publicadas" / FAQ rápido */}
        <div className="mt-12 rounded-3xl border border-violet-100 bg-white p-6 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-violet-100 text-violet-700">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-black text-violet-950">
                Quer ver todas as 101 carreiras mapeadas?
              </h4>
              <p className="text-xs text-muted-foreground">
                Consulte nosso diretório oficial com filtros de trabalho remoto, tickets médios e
                requisitos.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/comunidade/carreiras">
              <Button
                variant="outline"
                className="rounded-xl border-violet-200 text-xs font-bold text-violet-700 hover:bg-violet-50"
              >
                Abrir Hub de Carreiras
              </Button>
            </Link>
            <Link to="/curso/serpro">
              <Button className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black">
                Formação SERPRÓ
              </Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
