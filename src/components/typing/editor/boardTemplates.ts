// src/components/typing/editor/boardTemplates.ts
// Catálogo de templates do quadro infinito (galeria "Templates sugeridos").

export type BoardTemplateCategory = 'mapas' | 'diagramas' | 'quadros' | 'wireframes'

export interface BoardTemplateCard {
  title: string
  text: string
}

export interface BoardTemplate {
  id: string
  label: string
  icon: string
  category: BoardTemplateCategory
  cards: BoardTemplateCard[]
}

export const BOARD_TEMPLATES: BoardTemplate[] = [
  {
    id: 'tpl-mapa-simples',
    label: 'Mapa Mental Simples',
    icon: '🧠',
    category: 'mapas',
    cards: [
      { title: 'Tema central', text: 'Escreva aqui o tema do mapa.' },
      { title: 'Ramo 1', text: 'Primeiro aspecto do tema.' },
      { title: 'Ramo 2', text: 'Segundo aspecto do tema.' },
      { title: 'Ramo 3', text: 'Terceiro aspecto do tema.' },
      { title: 'Ramo 4', text: 'Quarto aspecto do tema.' },
    ],
  },
  {
    id: 'tpl-mapa-aula',
    label: 'Mapa Mental de Aula',
    icon: '🎓',
    category: 'mapas',
    cards: [
      { title: 'Objetivo da aula', text: 'O que o aluno vai aprender.' },
      { title: 'Conceitos-chave', text: 'Definições essenciais.' },
      { title: 'Exemplos', text: 'Casos práticos e analogias.' },
      { title: 'Atividade', text: 'Exercício de fixação.' },
      { title: 'Avaliação', text: 'Como verificar o aprendizado.' },
    ],
  },
  {
    id: 'tpl-brainstorm',
    label: 'Chuva de Ideias',
    icon: '💡',
    category: 'mapas',
    cards: [
      { title: 'Problema', text: 'Desafio a ser resolvido.' },
      { title: 'Ideia 1', text: 'Descreva a ideia.' },
      { title: 'Ideia 2', text: 'Descreva a ideia.' },
      { title: 'Ideia 3', text: 'Descreva a ideia.' },
      { title: 'Ideia 4', text: 'Descreva a ideia.' },
    ],
  },
  {
    id: 'tpl-fluxograma',
    label: 'Fluxograma Simples',
    icon: '🔀',
    category: 'diagramas',
    cards: [
      { title: 'Início', text: 'Ponto de partida do processo.' },
      { title: 'Etapa 1', text: 'Primeira ação do fluxo.' },
      { title: 'Decisão', text: 'Condição: sim ou não?' },
      { title: 'Etapa 2', text: 'Ação seguinte do fluxo.' },
      { title: 'Fim', text: 'Resultado do processo.' },
    ],
  },
  {
    id: 'tpl-pdca',
    label: 'Ciclo PDCA',
    icon: '🔄',
    category: 'diagramas',
    cards: [
      { title: 'Plan', text: 'Planejar a ação.' },
      { title: 'Do', text: 'Executar o combinado.' },
      { title: 'Check', text: 'Verificar os resultados.' },
      { title: 'Act', text: 'Ajustar e padronizar.' },
    ],
  },
  {
    id: 'tpl-organograma',
    label: 'Organograma',
    icon: '🏢',
    category: 'diagramas',
    cards: [
      { title: 'Direção', text: 'Liderança geral.' },
      { title: 'Coordenação', text: 'Área intermediária.' },
      { title: 'Equipe A', text: 'Time operacional.' },
      { title: 'Equipe B', text: 'Time operacional.' },
    ],
  },
  {
    id: 'tpl-quadro-livre',
    label: 'Quadro Branco Livre',
    icon: '⬜',
    category: 'quadros',
    cards: [
      { title: 'Nota 1', text: 'Anotação livre.' },
      { title: 'Nota 2', text: 'Anotação livre.' },
      { title: 'Nota 3', text: 'Anotação livre.' },
      { title: 'Nota 4', text: 'Anotação livre.' },
      { title: 'Nota 5', text: 'Anotação livre.' },
      { title: 'Nota 6', text: 'Anotação livre.' },
    ],
  },
  {
    id: 'tpl-retrospectiva',
    label: 'Retrospectiva',
    icon: '🔍',
    category: 'quadros',
    cards: [
      { title: 'O que funcionou', text: 'Pontos positivos do ciclo.' },
      { title: 'O que melhorar', text: 'Pontos de atenção.' },
      { title: 'Ações', text: 'Próximos passos definidos.' },
    ],
  },
  {
    id: 'tpl-storyboard',
    label: 'Storyboard',
    icon: '🎬',
    category: 'quadros',
    cards: [
      { title: 'Cena 1', text: 'Descreva a abertura.' },
      { title: 'Cena 2', text: 'Desenvolvimento.' },
      { title: 'Cena 3', text: 'Clímax.' },
      { title: 'Cena 4', text: 'Encerramento.' },
    ],
  },
  {
    id: 'tpl-kanban',
    label: 'Kanban Simples',
    icon: '🗂️',
    category: 'quadros',
    cards: [
      { title: 'A fazer', text: 'Tarefas pendentes.' },
      { title: 'Fazendo', text: 'Tarefas em andamento.' },
      { title: 'Feito', text: 'Tarefas concluídas.' },
    ],
  },
  {
    id: 'tpl-wire-landing',
    label: 'Wireframe de Landing Page',
    icon: '🖥️',
    category: 'wireframes',
    cards: [
      { title: 'Hero', text: 'Título principal + CTA.' },
      { title: 'Benefícios', text: 'Lista de benefícios.' },
      { title: 'Prova social', text: 'Depoimentos e números.' },
      { title: 'CTA final', text: 'Chamada para ação.' },
    ],
  },
  {
    id: 'tpl-wire-app',
    label: 'Wireframe de App Mobile',
    icon: '📱',
    category: 'wireframes',
    cards: [
      { title: 'Login', text: 'E-mail, senha, entrar.' },
      { title: 'Home', text: 'Lista principal.' },
      { title: 'Detalhe', text: 'Tela de conteúdo.' },
      { title: 'Perfil', text: 'Configurações do usuário.' },
    ],
  },
]

/** IDs das categorias fixas da galeria (além de "todos" e "meus"). */
export const BOARD_GALLERY_CATEGORY_IDS = [
  'sugeridos',
  'mapas',
  'diagramas',
  'quadros',
  'wireframes',
  'todos',
  'meus',
] as const

export type BoardGalleryCategoryId = (typeof BOARD_GALLERY_CATEGORY_IDS)[number]
