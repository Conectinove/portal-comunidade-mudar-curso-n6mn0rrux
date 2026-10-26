import React, { useState } from 'react'
import {
  Compass,
  Link2,
  Cpu,
  Award,
  Trophy,
  Briefcase,
  Coins,
  ShieldCheck,
  Wrench,
  FolderKanban,
  Building2,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ExternalLink,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  ExternalAppEmbedModal,
  EXTERNAL_APPS,
  type ExternalAppConfig,
} from './ExternalAppEmbedModal'

interface MetodoEtapa {
  letter: string
  name: string
  verb: string
  description: string
  resultado: string
  icon: React.ElementType
  color: string
  bgSoft: string
  borderSoft: string
}

const ETAPAS_MUDAR: MetodoEtapa[] = [
  {
    letter: 'M',
    name: 'Mapear',
    verb: 'Descubra seus talentos, conheça a profissão e identifique oportunidades reais no mercado.',
    description:
      'Descubra seus talentos, conheça a profissão e identifique oportunidades reais no mercado.',
    resultado: 'clareza sobre onde você está e aonde pode chegar.',
    icon: Compass,
    color: '#8b5cf6',
    bgSoft: 'from-violet-500/15 via-purple-500/10 to-transparent',
    borderSoft: 'border-violet-200 dark:border-violet-800/80',
  },
  {
    letter: 'U',
    name: 'Unir',
    verb: 'Conecte teoria, ferramentas e experiências para compreender a habilidade por inteiro.',
    description:
      'Conecte teoria, ferramentas e experiências para compreender a habilidade por inteiro.',
    resultado: 'conhecimento que faz sentido para a vida real.',
    icon: Link2,
    color: '#ec4899',
    bgSoft: 'from-pink-500/15 via-rose-500/10 to-transparent',
    borderSoft: 'border-pink-200 dark:border-pink-800/80',
  },
  {
    letter: 'D',
    name: 'Desenvolver',
    verb: 'Aprenda a técnica e pratique com exercícios, projetos e desafios do cotidiano profissional.',
    description:
      'Aprenda a técnica e pratique com exercícios, projetos e desafios do cotidiano profissional.',
    resultado: 'capacidade de fazer, não apenas de assistir.',
    icon: Cpu,
    color: '#6366f1',
    bgSoft: 'from-indigo-500/15 via-blue-500/10 to-transparent',
    borderSoft: 'border-indigo-200 dark:border-indigo-800/80',
  },
  {
    letter: 'A',
    name: 'Apresentar',
    verb: 'Transforme sua prática em evidências: projeto, portfólio, currículo, certificado ou demonstração profissional.',
    description:
      'Transforme sua prática em evidências: projeto, portfólio, currículo, certificado ou demonstração profissional.',
    resultado: 'provas concretas daquilo que você sabe fazer.',
    icon: Award,
    color: '#f59e0b',
    bgSoft: 'from-amber-500/15 via-orange-500/10 to-transparent',
    borderSoft: 'border-amber-200 dark:border-amber-800/80',
  },
  {
    letter: 'R',
    name: 'Realizar',
    verb: 'Use suas novas competências para conquistar emprego, gerar renda, mudar de carreira ou desenvolver o próprio negócio.',
    description:
      'Use suas novas competências para conquistar emprego, gerar renda, mudar de carreira ou desenvolver o próprio negócio.',
    resultado: 'aprendizado convertido em avanço profissional.',
    icon: Trophy,
    color: '#0ea5e9',
    bgSoft: 'from-sky-500/15 via-cyan-500/10 to-transparent',
    borderSoft: 'border-sky-200 dark:border-sky-800/80',
  },
]

interface DestinoCaminho {
  id: string
  titulo: string
  descricao: string
  icon: React.ElementType
  color: string
  appTarget?: 'projovem' | 'donnavende'
  appLabel?: string
}

const CAMINHOS_DESTINO: DestinoCaminho[] = [
  {
    id: 'primeiro-emprego',
    titulo: 'Primeiro emprego',
    descricao: 'Base prática para as primeiras vagas da área.',
    icon: Briefcase,
    color: '#6366f1',
    appTarget: 'projovem',
    appLabel: 'App Projovem',
  },
  {
    id: 'renda-extra',
    titulo: 'Renda extra',
    descricao: 'Serviços rápidos, freelas e trabalhos por projeto.',
    icon: Coins,
    color: '#ec4899',
    appTarget: 'donnavende',
    appLabel: 'App DonnaVende',
  },
  {
    id: 'profissionalizacao',
    titulo: 'Profissionalização',
    descricao: 'Mais organização, técnica e postura no mercado.',
    icon: ShieldCheck,
    color: '#8b5cf6',
    // Pode direcionar para trilha da comunidade ou catálogo de formações
  },
  {
    id: 'prestacao-servico',
    titulo: 'Prestação de serviço',
    descricao: 'Ofereça soluções para clientes locais e online.',
    icon: Wrench,
    color: '#f59e0b',
    appTarget: 'donnavende',
    appLabel: 'App DonnaVende',
  },
  {
    id: 'portfolio',
    titulo: 'Portfólio',
    descricao: 'Evidências reais do que você sabe fazer.',
    icon: FolderKanban,
    color: '#0ea5e9',
    appTarget: 'donnavende',
    appLabel: 'App DonnaVende',
  },
  {
    id: 'negocio-proprio',
    titulo: 'Negócio próprio',
    descricao: 'Ponto de partida para abrir seu próprio serviço.',
    icon: Building2,
    color: '#10b981',
    appTarget: 'donnavende',
    appLabel: 'App DonnaVende',
  },
]

export const MetodoMudarSection: React.FC = () => {
  const [selectedApp, setSelectedApp] = useState<ExternalAppConfig | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [cardContext, setCardContext] = useState<string>('')

  const handleCardClick = (caminho: DestinoCaminho) => {
    if (caminho.appTarget) {
      setSelectedApp(EXTERNAL_APPS[caminho.appTarget])
      setCardContext(caminho.titulo)
      setModalOpen(true)
    } else {
      // Para "Profissionalização", rolar suavemente até a vitrine de cursos oficiais
      const elem = document.getElementById('cursos')
      if (elem) {
        elem.scrollIntoView({ behavior: 'smooth' })
      }
    }
  }

  return (
    <section id="metodo-mudar" className="relative py-16 sm:py-24 overflow-hidden border-b">
      {/* Luzes e gradientes de fundo sutis */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(139,92,246,0.1),transparent_40%),radial-gradient(circle_at_80%_80%,rgba(236,72,153,0.1),transparent_40%)] pointer-events-none" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10 space-y-16">
        {/* Bloco 1: Abertura e Título */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-100 dark:bg-violet-950/70 border border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 text-xs font-black uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5 text-pink-500 animate-pulse" />
            Metodologia Exclusiva MudarCurso
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-foreground">
            Método MUDAR
          </h2>

          <p className="text-lg sm:text-xl font-bold bg-gradient-to-r from-violet-600 via-pink-500 to-indigo-600 bg-clip-text text-transparent">
            Sucesso Exige Um Plano Aplicado.
          </p>

          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed pt-1">
            No MudarCurso, você não compra apenas aulas. Você entra em uma jornada prática para
            transformar conhecimento em competência — e competência em novas oportunidades.
          </p>
        </div>

        {/* Bloco 2: As 5 Etapas do Método MUDAR (M - U - D - A - R) */}
        <div className="space-y-4">
          <div className="text-center sm:text-left">
            <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
              Passo a Passo da Metodologia
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-foreground">
              As 5 etapas da sua transformação
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-3 sm:gap-4">
            {ETAPAS_MUDAR.map((etapa, idx) => {
              const IconComp = etapa.icon
              return (
                <div
                  key={etapa.letter}
                  className="group relative flex flex-col justify-between rounded-2xl border bg-card p-5 shadow-xs hover:shadow-lg transition-all duration-300 hover:-translate-y-1 overflow-hidden"
                  style={{
                    borderColor: `${etapa.color}35`,
                  }}
                >
                  {/* Gradiente superior suave */}
                  <div
                    className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r opacity-90 transition-opacity"
                    style={{
                      background: `linear-gradient(90deg, ${etapa.color}, #a855f7)`,
                    }}
                  />

                  <div className="space-y-3.5">
                    {/* Topo do card: Letra gigante + Ícone */}
                    <div className="flex items-center justify-between">
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center font-black text-2xl text-white shadow-md transition-transform group-hover:scale-105"
                        style={{
                          backgroundColor: etapa.color,
                          boxShadow: `0 8px 16px -4px ${etapa.color}50`,
                        }}
                      >
                        {etapa.letter}
                      </div>
                      <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold transition-colors"
                        style={{
                          backgroundColor: `${etapa.color}15`,
                          color: etapa.color,
                        }}
                      >
                        <IconComp className="h-4 w-4" />
                      </div>
                    </div>

                    {/* Nome da Etapa */}
                    <div>
                      <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                        <span>Etapa 0{idx + 1}</span>
                      </div>
                      <h4
                        className="text-lg font-black tracking-tight"
                        style={{ color: etapa.color }}
                      >
                        {etapa.name}
                      </h4>
                    </div>

                    {/* Descrição Literal */}
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      {etapa.description}
                    </p>
                  </div>

                  {/* Resultado com o rótulo "Resultado:" */}
                  <div className="mt-4 pt-3.5 border-t border-border/80">
                    <div className="rounded-xl p-2.5 bg-muted/50 dark:bg-muted/30 border border-border/60">
                      <p className="text-xs leading-snug">
                        <span className="font-black text-foreground mr-1">Resultado:</span>
                        <span className="text-muted-foreground italic font-medium">
                          {etapa.resultado}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Bloco 3: Projeto prático e portfólio */}
        <div className="relative overflow-hidden rounded-3xl border-2 border-violet-200 dark:border-violet-900 bg-gradient-to-br from-violet-500/10 via-purple-500/5 to-pink-500/10 p-6 sm:p-10 shadow-lg">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-8 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-100 dark:bg-violet-950/70 border border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 text-[11px] font-black uppercase tracking-wider">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                Entrega Prática Guiada
              </div>

              <h3 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
                Projeto prático e portfólio
              </h3>

              <p className="text-sm sm:text-base font-bold text-violet-700 dark:text-violet-300">
                Cada trilha tem uma entrega final aplicável. É a sua prova de que aprendeu.
              </p>

              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Uma entrega prática guiada para mostrar o que você aprendeu — algo real, aplicável e
                que gera prova de habilidade.
              </p>
            </div>

            <div className="md:col-span-4 flex flex-col gap-3">
              <div className="p-4 rounded-2xl bg-card border shadow-xs space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-violet-600 text-white flex items-center justify-center font-bold">
                    <FolderKanban className="h-4 w-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-black text-foreground">Portfólio Real</h5>
                    <p className="text-[10px] text-muted-foreground">Provas concretas de prática</p>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground leading-snug">
                  Trabalhos aplicados em formatos profissionais prontos para apresentar em
                  entrevistas ou prospecção.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-card border shadow-xs space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-pink-600 text-white flex items-center justify-center font-bold">
                    <Award className="h-4 w-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-black text-foreground">Certificação Digital</h5>
                    <p className="text-[10px] text-muted-foreground">Validação com QR Code</p>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground leading-snug">
                  Autenticidade garantida por link público e código rastreável da Comunidade
                  MudarCurso.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bloco 4: Onde isso pode te levar (6 Caminhos) */}
        <div className="space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h3 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
              Onde isso pode te levar
            </h3>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Caminhos reais que a trilha abre — escolha o que faz sentido para você agora.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            {CAMINHOS_DESTINO.map((caminho) => {
              const Icon = caminho.icon
              const hasApp = Boolean(caminho.appTarget)

              return (
                <button
                  key={caminho.titulo}
                  type="button"
                  onClick={() => handleCardClick(caminho)}
                  className="group relative rounded-2xl border bg-card p-5 shadow-xs hover:shadow-lg transition-all duration-200 hover:-translate-y-1 space-y-3 text-left w-full cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-violet-400/50"
                  style={{
                    borderColor: `${caminho.color}35`,
                  }}
                >
                  {/* Luz de hover no canto do card */}
                  <div
                    className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-10 transition-opacity pointer-events-none"
                    style={{ backgroundColor: caminho.color }}
                  />

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm transition-transform duration-300 group-hover:scale-110"
                        style={{
                          backgroundColor: caminho.color,
                          boxShadow: `0 6px 14px -3px ${caminho.color}45`,
                        }}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm sm:text-base font-black text-foreground tracking-tight group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                          {caminho.titulo}
                        </h4>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge
                            variant="outline"
                            className="text-[9px] px-1.5 py-0 mt-0.5 font-bold uppercase tracking-wider"
                            style={{
                              borderColor: `${caminho.color}50`,
                              color: caminho.color,
                            }}
                          >
                            Oportunidade Real
                          </Badge>
                          {caminho.appLabel && (
                            <span className="text-[9px] font-bold text-muted-foreground/80 mt-0.5">
                              · {caminho.appLabel}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {hasApp && (
                      <span
                        className="w-6 h-6 rounded-lg flex items-center justify-center text-xs opacity-60 group-hover:opacity-100 group-hover:bg-muted transition-all"
                        title={`Abrir ${caminho.appLabel} embutido`}
                      >
                        <ExternalLink className="h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground" />
                      </span>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {caminho.descricao}
                  </p>

                  <div className="pt-1 flex items-center justify-between border-t border-border/60">
                    <div className="flex items-center gap-1.5 text-[11px] font-black text-violet-700 dark:text-violet-300 group-hover:text-violet-600 dark:group-hover:text-violet-200 transition-colors">
                      <span>Aprender na prática</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </div>

                    <span className="text-[10px] text-muted-foreground font-semibold">
                      {hasApp ? 'Embutido nativo' : 'Na plataforma'}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Modal Embutido Nativo com Iframe + Fallback */}
      <ExternalAppEmbedModal
        app={selectedApp}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initialPathContext={cardContext}
      />
    </section>
  )
}
