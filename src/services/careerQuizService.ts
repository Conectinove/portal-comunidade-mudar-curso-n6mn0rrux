import type { RecordModel } from 'pocketbase'
import pb from '@/lib/pocketbase/client'
import type { CareerRecord } from '@/services/careers'

export type CareerAreaName =
  | 'Arquitetura'
  | 'Audiovisual'
  | 'Design'
  | 'Escrita Criativa'
  | 'Games'
  | 'Marketing Digital'
  | 'Moda'
  | 'Música'
  | 'Produção'
  | 'Tecnologia'

export interface QuizOption {
  id: string
  text: string
  description?: string
  icon?: string
  scores: Partial<Record<CareerAreaName, number>>
}

export interface QuizQuestion {
  id: number
  title: string
  subtitle?: string
  options: QuizOption[]
}

export interface AreaScoreItem {
  area: CareerAreaName
  emoji: string
  score: number
  percentage: number
  description: string
}

export interface CareerQuizResultRecord extends RecordModel {
  user: string
  dominant_area: string
  dominant_area_emoji?: string
  area_scores: Record<string, number>
  answers: Record<string, string>
  top_areas?: string[]
  suggested_career_slugs?: string[]
  created?: string
}

export const AREA_METADATA: Record<
  CareerAreaName,
  { emoji: string; color: string; description: string }
> = {
  Arquitetura: {
    emoji: '🏛️',
    color: '#0ea5e9',
    description:
      'Planejamento de espaços, interiores, sustentabilidade e estética funcional das cidades.',
  },
  Audiovisual: {
    emoji: '🎬',
    color: '#f97316',
    description: 'Criação de histórias em movimento, direção de fotografia, edição, som e efeitos.',
  },
  Design: {
    emoji: '🎨',
    color: '#ec4899',
    description:
      'Identidades visuais, tipografia, produto digital, embalagens e comunicação marcante.',
  },
  'Escrita Criativa': {
    emoji: '✍️',
    color: '#f59e0b',
    description:
      'Roteiros envolventes, copywriting persuasivo, literatura e curadoria de narrativas.',
  },
  Games: {
    emoji: '🎮',
    color: '#8b5cf6',
    description:
      'Jogos digitais, level design, modelagem 3D e programação de experiências interativas.',
  },
  'Marketing Digital': {
    emoji: '📱',
    color: '#10b981',
    description:
      'Tráfego pago, redes sociais, inteligência de mercado e escala de produtos digitais.',
  },
  Moda: {
    emoji: '👗',
    color: '#d946ef',
    description: 'Estilo, tendências globais, modelagem, figurinos autorais e design têxtil.',
  },
  Música: {
    emoji: '🎵',
    color: '#6366f1',
    description:
      'Produção musical, mixagem, trilhas sonoras, composição e sonorização de projetos.',
  },
  Produção: {
    emoji: '🏭',
    color: '#14b8a6',
    description:
      'Gestão executiva de projetos criativos, coordenação de eventos, captação e processos.',
  },
  Tecnologia: {
    emoji: '💻',
    color: '#3b82f6',
    description:
      'Engenharia de software, dados, inteligência artificial, segurança e inovação digital.',
  },
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    title: 'O que você mais gosta de fazer no seu tempo livre?',
    subtitle: 'Escolha a atividade que mais faz suas horas passarem voando.',
    options: [
      {
        id: '1a',
        text: 'Programar projetos pessoais, testar aplicativos ou desvendar como ferramentas funcionam',
        icon: '💻',
        scores: { Tecnologia: 4, Games: 2 },
      },
      {
        id: '1b',
        text: 'Desenhar, editar fotos, ilustrar ou explorar referências visuais no Pinterest/Behance',
        icon: '🎨',
        scores: { Design: 4, Arquitetura: 2, Moda: 1 },
      },
      {
        id: '1c',
        text: 'Escrever crônicas, criar roteiros, ler livros ou compor histórias e reflexões',
        icon: '✍️',
        scores: { 'Escrita Criativa': 4, 'Marketing Digital': 2 },
      },
      {
        id: '1d',
        text: 'Assistir a filmes, maratonar séries reparando em detalhes da fotografia e dos bastidores',
        icon: '🎬',
        scores: { Audiovisual: 4, Produção: 2 },
      },
      {
        id: '1e',
        text: 'Jogar videogame, analisar regras de jogos ou sonhar em criar universos virtuais',
        icon: '🎮',
        scores: { Games: 4, Tecnologia: 2 },
      },
      {
        id: '1f',
        text: 'Ouvir e produzir música, criar playlists conceituais ou tocar instrumentos',
        icon: '🎵',
        scores: { Música: 4, Audiovisual: 1 },
      },
    ],
  },
  {
    id: 2,
    title: 'Na hora de trabalhar, qual tipo de estímulo te deixa mais motivado?',
    subtitle: 'Pense no elemento que te dá mais energia ao longo de um dia inteiro.',
    options: [
      {
        id: '2a',
        text: 'Palavras, narrativas, argumentos bem estruturados e diálogos envolventes',
        icon: '📝',
        scores: { 'Escrita Criativa': 4, 'Marketing Digital': 2 },
      },
      {
        id: '2b',
        text: 'Cores, formas, harmonia estética, tipografias e comunicação puramente visual',
        icon: '✨',
        scores: { Design: 4, Moda: 3, Arquitetura: 2 },
      },
      {
        id: '2c',
        text: 'Números, métricas de crescimento, resultados mensuráveis e conversão',
        icon: '📈',
        scores: { 'Marketing Digital': 4, Tecnologia: 2, Produção: 2 },
      },
      {
        id: '2d',
        text: 'Lógica pura, códigos, sistemas interligados e automações inteligentes',
        icon: '⚡',
        scores: { Tecnologia: 4, Games: 2 },
      },
      {
        id: '2e',
        text: 'Sons, ritmos, efeitos acústicos e experiências que despertam arrepios pelo áudio',
        icon: '🎧',
        scores: { Música: 4, Audiovisual: 2 },
      },
      {
        id: '2f',
        text: 'Espaços físicos, maquetes, iluminação de ambientes e convivência humana',
        icon: '🏛️',
        scores: { Arquitetura: 4, Produção: 2 },
      },
    ],
  },
  {
    id: 3,
    title: 'Quando você se depara com um desafio inédito, qual é sua primeira reação?',
    subtitle: 'Pense na sua estratégia natural diante de uma folha ou projeto em branco.',
    options: [
      {
        id: '3a',
        text: 'Decomponho em partes lógicas, faço testes práticos e busco entender o código/engrenagem por trás',
        icon: '🔍',
        scores: { Tecnologia: 4, Games: 2 },
      },
      {
        id: '3b',
        text: 'Faço um brainstorming visual, monto moodboards de inspiração e desenho rascunhos',
        icon: '💡',
        scores: { Design: 3, Moda: 3, Arquitetura: 2 },
      },
      {
        id: '3c',
        text: 'Escrevo um plano, estruturo a narrativa central e defino a mensagem que precisa ser comunicada',
        icon: '📖',
        scores: { 'Escrita Criativa': 3, 'Marketing Digital': 3 },
      },
      {
        id: '3d',
        text: 'Organizo o cronograma, negocio prazos, distribuo tarefas e garanto que tudo saia do papel',
        icon: '📋',
        scores: { Produção: 4, 'Marketing Digital': 2 },
      },
      {
        id: '3e',
        text: 'Imagino a cena pronta com som, luz e emoção, visualizando o impacto final no público',
        icon: '🎥',
        scores: { Audiovisual: 3, Música: 3 },
      },
    ],
  },
  {
    id: 4,
    title: 'Qual ambiente de trabalho faz seus olhos brilharem?',
    subtitle: 'Onde você se sente mais produtivo, acolhido e realizado profissionalmente?',
    options: [
      {
        id: '4a',
        text: 'Remoto com foco total em software moderno, terminal, monitor duplo e autonomia de horário',
        icon: '🌐',
        scores: { Tecnologia: 4, Games: 2 },
      },
      {
        id: '4b',
        text: 'Estúdio criativo, mesa ampla com tablet digitalizador, amostras de tecidos ou cartelas de cores',
        icon: '🎨',
        scores: { Design: 3, Moda: 4, Arquitetura: 2 },
      },
      {
        id: '4c',
        text: 'Set de filmagem, ilha de edição dinâmica ou cabine de gravação com microfones profissionais',
        icon: '🎬',
        scores: { Audiovisual: 4, Música: 3 },
      },
      {
        id: '4d',
        text: 'Agência ou empresa de crescimento acelerado acompanhando dashboards, campanhas e tendências',
        icon: '🚀',
        scores: { 'Marketing Digital': 4, Produção: 2 },
      },
      {
        id: '4e',
        text: 'Canteiro de obras, escritório de projetos 3D e acompanhamento de reformas e espaços reais',
        icon: '📐',
        scores: { Arquitetura: 4, Produção: 2 },
      },
      {
        id: '4f',
        text: 'Cantinho silencioso com boa música, café e um editor de texto aberto para criar sem pressa',
        icon: '☕',
        scores: { 'Escrita Criativa': 4, 'Marketing Digital': 1 },
      },
    ],
  },
  {
    id: 5,
    title: 'Qual projeto te daria mais orgulho de assinar como autor principal?',
    subtitle: 'Imagine ver seu nome nos créditos de um grande lançamento nacional ou global.',
    options: [
      {
        id: '5a',
        text: 'Um aplicativo ou sistema que milhares de pessoas usam todos os dias para resolver problemas',
        icon: '📱',
        scores: { Tecnologia: 4, Games: 1 },
      },
      {
        id: '5b',
        text: 'Uma identidade visual marcante para uma marca admirada ou um produto com embalagem premiada',
        icon: '🏷️',
        scores: { Design: 4, Moda: 1 },
      },
      {
        id: '5c',
        text: 'Um documentário emocionante, videoclipe marcante ou filme aclamado pela crítica e público',
        icon: '🍿',
        scores: { Audiovisual: 4, Música: 2 },
      },
      {
        id: '5d',
        text: 'Um jogo eletrônico com mecânicas viciantes, personagens inesquecíveis e comunidade ativa',
        icon: '👾',
        scores: { Games: 4, Tecnologia: 2 },
      },
      {
        id: '5e',
        text: 'Uma campanha de lançamento digital que bateu recordes de vendas e viralizou nas redes',
        icon: '🔥',
        scores: { 'Marketing Digital': 4, 'Escrita Criativa': 2 },
      },
      {
        id: '5f',
        text: 'Uma casa, espaço comercial sustentável ou edifício com conceito acolhedor e inovador',
        icon: '🏡',
        scores: { Arquitetura: 4, Produção: 2 },
      },
      {
        id: '5g',
        text: 'Um álbum musical, trilha sonora inesquecível de série ou podcast de grande audiência',
        icon: '🎼',
        scores: { Música: 4, Audiovisual: 2 },
      },
    ],
  },
  {
    id: 6,
    title: 'Como você prefere lidar com o contato com pessoas no dia a dia?',
    subtitle: 'Todo trabalho envolve pessoas, mas o formato e a frequência fazem toda a diferença.',
    options: [
      {
        id: '6a',
        text: 'Prefiro foco individual em tarefas técnicas e profundas, alinhando com a equipe quando necessário',
        icon: '🧘',
        scores: { Tecnologia: 3, 'Escrita Criativa': 3, Games: 2 },
      },
      {
        id: '6b',
        text: 'Gosto de interagir com clientes, entender seus desejos e traduzir em propostas visuais ou espaciais',
        icon: '🤝',
        scores: { Arquitetura: 3, Design: 3, Moda: 3 },
      },
      {
        id: '6c',
        text: 'Adoro conectar pessoas, liderar equipes no set/bastidores e resolver imprevistos em tempo real',
        icon: '📣',
        scores: { Produção: 4, Audiovisual: 2 },
      },
      {
        id: '6d',
        text: 'Prefiro entender o comportamento do público em massa através de comentários, dados e engajamento',
        icon: '📊',
        scores: { 'Marketing Digital': 4, Tecnologia: 1 },
      },
    ],
  },
  {
    id: 7,
    title: 'Qual ferramenta ou habilidade você tem mais vontade de dominar?',
    subtitle: 'Se você pudesse aprender uma competência hoje num passe de mágica, qual seria?',
    options: [
      {
        id: '7a',
        text: 'Linguagens de programação modernas (Python, TypeScript, React), bancos de dados e IA',
        icon: '💻',
        scores: { Tecnologia: 4, Games: 2 },
      },
      {
        id: '7b',
        text: 'Figma, Illustrator, Photoshop e princípios avançados de composição visual e branding',
        icon: '🖌️',
        scores: { Design: 4, Moda: 1 },
      },
      {
        id: '7c',
        text: 'DaVinci Resolve, Premiere, After Effects, câmeras cinema e iluminação de estúdio',
        icon: '🎥',
        scores: { Audiovisual: 4, Música: 1 },
      },
      {
        id: '7d',
        text: 'Unity ou Unreal Engine, modelagem 3D, física de jogos e game design',
        icon: '🕹️',
        scores: { Games: 4, Tecnologia: 2 },
      },
      {
        id: '7e',
        text: 'Plataformas de anúncios (Meta Ads/Google Ads), funis de conversão e estratégias de conteúdo',
        icon: '🚀',
        scores: { 'Marketing Digital': 4, 'Escrita Criativa': 1 },
      },
      {
        id: '7f',
        text: 'AutoCAD, Revit, SketchUp, maquetes virtuais 3D e normas técnicas de construção',
        icon: '📐',
        scores: { Arquitetura: 4, Produção: 1 },
      },
      {
        id: '7g',
        text: 'Softwares de áudio (Pro Tools, Ableton, FL Studio), microfonação e sintetizadores',
        icon: '🎹',
        scores: { Música: 4, Audiovisual: 1 },
      },
      {
        id: '7h',
        text: 'Criação de figurinos, desenho de coleções, tecidos e curadoria de moda',
        icon: '✂️',
        scores: { Moda: 4, Design: 1 },
      },
    ],
  },
  {
    id: 8,
    title: 'Qual dessas frases mais resume sua visão de sucesso profissional?',
    subtitle: 'O tom com que você deseja construir sua trajetória de agora em diante.',
    options: [
      {
        id: '8a',
        text: '"Quero criar coisas visualmente bonitas que emocionem e facilitem a vida de quem as vê."',
        icon: '🌟',
        scores: { Design: 3, Moda: 2, Audiovisual: 2 },
      },
      {
        id: '8b',
        text: '"Quero resolver problemas complexos com lógica, eficiência e alta remuneração global."',
        icon: '💎',
        scores: { Tecnologia: 4, Games: 2 },
      },
      {
        id: '8c',
        text: '"Quero fazer negócios crescerem, dominar estratégias de mercado e gerar impacto financeiro real."',
        icon: '📈',
        scores: { 'Marketing Digital': 4, Produção: 2 },
      },
      {
        id: '8d',
        text: '"Quero contar histórias verdadeiras, dar voz a ideias e tocar o coração das pessoas."',
        icon: '❤️',
        scores: { 'Escrita Criativa': 4, Audiovisual: 2, Música: 2 },
      },
      {
        id: '8e',
        text: '"Quero construir espaços e legados duradouros onde pessoas possam viver com conforto e bem-estar."',
        icon: '🏛️',
        scores: { Arquitetura: 4, Produção: 2 },
      },
      {
        id: '8f',
        text: '"Quero coordenar grandes produções e garantir que ideias incríveis saiam do papel com perfeição."',
        icon: '🎯',
        scores: { Produção: 4, Audiovisual: 2 },
      },
    ],
  },
]

/**
 * Calcula a pontuação e percentual de afinidade por área a partir das respostas
 */
export function calculateQuizScores(answers: Record<number, string>): {
  dominantArea: CareerAreaName
  topAreas: AreaScoreItem[]
  allScores: AreaScoreItem[]
} {
  const scores: Record<CareerAreaName, number> = {
    Arquitetura: 0,
    Audiovisual: 0,
    Design: 0,
    'Escrita Criativa': 0,
    Games: 0,
    'Marketing Digital': 0,
    Moda: 0,
    Música: 0,
    Produção: 0,
    Tecnologia: 0,
  }

  QUIZ_QUESTIONS.forEach((q) => {
    const selectedOptionId = answers[q.id]
    if (!selectedOptionId) return
    const option = q.options.find((o) => o.id === selectedOptionId)
    if (!option) return

    Object.entries(option.scores).forEach(([area, points]) => {
      const a = area as CareerAreaName
      if (typeof scores[a] === 'number') {
        scores[a] += points || 0
      }
    })
  })

  const totalPoints = Object.values(scores).reduce((acc, curr) => acc + curr, 0) || 1

  const sortedList: AreaScoreItem[] = (Object.keys(scores) as CareerAreaName[])
    .map((area) => {
      const score = scores[area]
      const meta = AREA_METADATA[area]
      // Percentual proporcional normalizado (pelo menos 5% visual ou zero)
      const pct = Math.round((score / totalPoints) * 100)
      return {
        area,
        emoji: meta?.emoji || '💼',
        score,
        percentage: pct,
        description: meta?.description || '',
      }
    })
    .sort((a, b) => b.score - a.score)

  const dominantArea = sortedList[0]?.area || 'Tecnologia'
  const topAreas = sortedList.slice(0, 3)

  return {
    dominantArea,
    topAreas,
    allScores: sortedList,
  }
}

/**
 * Busca carreiras sugeridas no banco PocketBase para as áreas dominantes
 */
export async function fetchSuggestedCareers(
  areas: CareerAreaName[],
  limit = 6,
): Promise<CareerRecord[]> {
  try {
    const safeAreas = areas
      .slice(0, 3)
      .map((a) => `'${a.replace(/'/g, "\\'")}'`)
      .join(', ')
    const filter = `area ?= [${safeAreas}]`

    const res = await pb.collection<CareerRecord>('careers').getList(1, limit * 2, {
      filter,
      sort: '-featured,name',
      requestKey: null,
    })

    if (res.items.length > 0) {
      // Prioriza trazer pelo menos 1 de cada uma das top áreas
      const selected: CareerRecord[] = []
      const remaining: CareerRecord[] = []

      areas.forEach((targetArea) => {
        const found = res.items.find(
          (c) => c.area === targetArea && !selected.some((s) => s.id === c.id),
        )
        if (found) selected.push(found)
      })

      res.items.forEach((c) => {
        if (!selected.some((s) => s.id === c.id)) {
          remaining.push(c)
        }
      })

      const combined = [...selected, ...remaining].slice(0, limit)
      return combined
    }
  } catch (err) {
    console.warn('Erro ao buscar carreiras sugeridas do quiz:', err)
  }

  // Fallback seguro usando listagem geral
  try {
    const fallback = await pb.collection<CareerRecord>('careers').getList(1, limit, {
      sort: '-featured,name',
      requestKey: null,
    })
    return fallback.items
  } catch (_) {
    return []
  }
}

/**
 * Salva o resultado do quiz para o usuário logado e concede conquista/XP
 */
export async function saveQuizResult(params: {
  userId: string
  answers: Record<string, string>
  dominantArea: string
  dominantAreaEmoji?: string
  areaScores: Record<string, number>
  topAreas: string[]
  suggestedCareerSlugs: string[]
}): Promise<{
  success: boolean
  record?: CareerQuizResultRecord
  xpAwarded: number
  isFirstCompletion: boolean
}> {
  const {
    userId,
    answers,
    dominantArea,
    dominantAreaEmoji,
    areaScores,
    topAreas,
    suggestedCareerSlugs,
  } = params

  if (!userId) {
    return { success: false, xpAwarded: 0, isFirstCompletion: false }
  }

  let record: CareerQuizResultRecord | undefined
  let isFirstCompletion = false
  let xpAwarded = 0

  try {
    // 1. Salva o resultado na coleção career_quiz_results
    record = await pb.collection<CareerQuizResultRecord>('career_quiz_results').create({
      user: userId,
      dominant_area: dominantArea,
      dominant_area_emoji: dominantAreaEmoji || '✨',
      area_scores: areaScores,
      answers,
      top_areas: topAreas,
      suggested_career_slugs: suggestedCareerSlugs,
    })

    // 2. Verifica se é a primeira conclusão do quiz pelo usuário
    const ACHIEVEMENT_KEY = 'quiz_carreira_concluido'
    const existingAchievements = await pb.collection('achievements').getList(1, 1, {
      filter: `user = '${userId}' && key = '${ACHIEVEMENT_KEY}'`,
      requestKey: null,
    })

    if (existingAchievements.totalItems === 0) {
      isFirstCompletion = true
      xpAwarded = 25

      // Cria a conquista
      try {
        await pb.collection('achievements').create({
          user: userId,
          key: ACHIEVEMENT_KEY,
          label: 'Explorador Vocacional',
          xp_reward: xpAwarded,
          unlocked_at: new Date().toISOString(),
        })
      } catch (achErr) {
        console.warn('Erro ao salvar conquista do quiz:', achErr)
      }

      // Adiciona XP ao usuário
      try {
        const userRec = await pb.collection('users').getOne(userId, { requestKey: null })
        const currentMonth = Number(userRec.xp_month || 0)
        const currentTotal = Number(userRec.xp_total || 0)
        await pb.collection('users').update(userId, {
          xp_month: currentMonth + xpAwarded,
          xp_total: currentTotal + xpAwarded,
        })
      } catch (uErr) {
        console.warn('Erro ao atualizar saldo de XP do usuário após quiz:', uErr)
      }
    }

    return { success: true, record, xpAwarded, isFirstCompletion }
  } catch (err) {
    console.warn('Erro ao salvar resultado do quiz de carreira:', err)
    return { success: false, xpAwarded: 0, isFirstCompletion: false }
  }
}

/**
 * Obtém o último resultado salvo do usuário (se houver)
 */
export async function getLatestUserQuizResult(
  userId: string,
): Promise<CareerQuizResultRecord | null> {
  if (!userId) return null
  try {
    const list = await pb.collection<CareerQuizResultRecord>('career_quiz_results').getList(1, 1, {
      filter: `user = '${userId}'`,
      sort: '-created',
      requestKey: null,
    })
    return list.items[0] || null
  } catch (err) {
    console.warn('Erro ao obter último resultado do quiz de carreira:', err)
    return null
  }
}
