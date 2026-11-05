// src/components/typing/editor/lib/presentationModels.ts
// 6 modelos profissionais de Apresentação em PT-BR para o espaço Apresentações do Editor Avançado.
// Cada modelo possui slides com conteúdo real, editável, tema de cores, layout e tópicos formatados.

export interface PresentationSlide {
  id: string
  title: string
  subtitle?: string
  content: string
  bullets?: string[]
  notes?: string
  layout: 'title' | 'content' | 'split' | 'quote' | 'metrics' | 'conclusion'
  bgGradient?: string
  textColor?: string
  accentColor?: string
}

export type PresentationModel = PresentationDeck

export interface PresentationDeck {
  id: string
  title: string
  description: string
  category: 'Negócios' | 'Educação' | 'Resultados' | 'Carreira' | 'Projetos' | 'Vendas'
  slides: PresentationSlide[]
  theme: {
    primary: string
    secondary: string
    bg: string
    font: string
  }
}

export const PRESENTATION_MODELS: PresentationDeck[] = [
  {
    id: 'deck-apresentacao-comercial',
    title: 'Apresentação Comercial & Proposta de Valor',
    description:
      'Pitch comercial persuasivo para captação de clientes B2B/B2C, destacando dores, solução e retorno sobre investimento.',
    category: 'Vendas',
    theme: {
      primary: '#7c3aed',
      secondary: '#ec4899',
      bg: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
      font: 'Inter, sans-serif',
    },
    slides: [
      {
        id: 'comercial-1',
        title: 'MudarCurso Solutions',
        subtitle: 'Capacitação Profissional de Alto Impacto para Sua Equipe',
        content:
          'Transformando potencial em resultados através de metodologias práticas e tecnologia de ponta.',
        layout: 'title',
        bgGradient: 'from-violet-900 to-indigo-950',
        textColor: '#ffffff',
        accentColor: '#a78bfa',
      },
      {
        id: 'comercial-2',
        title: 'O Desafio do Mercado Atual',
        subtitle: 'Gaps de produtividade e ferramentas defasadas',
        content:
          'Mais de 68% das equipes perdem até 3 horas semanais por falta de domínio em ferramentas corporativas essenciais.',
        bullets: [
          'Dificuldade no tratamento analítico de dados em planilhas',
          'Comunicação visual e apresentações pouco convincentes',
          'Processos operacionais lentos e retrabalho constante',
        ],
        layout: 'content',
        bgGradient: 'from-slate-900 to-slate-800',
        textColor: '#f8fafc',
        accentColor: '#fb7185',
      },
      {
        id: 'comercial-3',
        title: 'Nossa Solução: O Método Mudar',
        subtitle: 'Treinamentos práticos com retorno imediato',
        content:
          'Trilhas modulares com simulações reais de escritório e acompanhamento individualizado.',
        bullets: [
          'Laboratório prático com digitação, Excel e ferramentas Office',
          'Aulas focadas em resolução de problemas reais de negócios',
          'Certificação com verificação eletrônica e portfólio',
        ],
        layout: 'split',
        bgGradient: 'from-indigo-950 to-slate-900',
        textColor: '#ffffff',
        accentColor: '#38bdf8',
      },
      {
        id: 'comercial-4',
        title: 'Impacto & Métricas Comprovadas',
        subtitle: 'Retorno sobre investimento em 90 dias',
        content:
          '+42% de aumento na velocidade operacional e 98% de índice de satisfação dos alunos participantes.',
        bullets: [
          '+42% de velocidade na entrega de relatórios',
          'Redução de 60% em retrabalho operacional',
          'NPS 94 na avaliação das turmas presenciais e híbridas',
        ],
        layout: 'metrics',
        bgGradient: 'from-violet-950 to-slate-900',
        textColor: '#ffffff',
        accentColor: '#34d399',
      },
      {
        id: 'comercial-5',
        title: 'Próximos Passos & Proposta',
        subtitle: 'Vamos começar a transformação da sua equipe',
        content: 'Cronograma sugerido de implantação em 4 semanas com suporte pedagógico integral.',
        bullets: [
          'Semana 1: Diagnóstico de nível e alinhamento de metas',
          'Semanas 2-3: Execução das oficinas práticas imersivas',
          'Semana 4: Prova de proficiência e entrega de certificados',
        ],
        layout: 'conclusion',
        bgGradient: 'from-purple-900 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#f472b6',
      },
    ],
  },
  {
    id: 'deck-pitch-negocios',
    title: 'Pitch de Negócios para Investidores',
    description:
      'Estrutura clássica de Pitch Deck: Oportunidade, Mercado, Modelo de Negócios, Tração e Rodada.',
    category: 'Negócios',
    theme: {
      primary: '#0ea5e9',
      secondary: '#6366f1',
      bg: 'linear-gradient(135deg, #020617 0%, #0c4a6e 100%)',
      font: 'Inter, sans-serif',
    },
    slides: [
      {
        id: 'pitch-1',
        title: 'EduTech Inovadora',
        subtitle: 'Democratizando a Qualificação Prática para a Nova Economia',
        content:
          'A plataforma que conecta capacitação presencial orientada à prática com tecnologia de ponta.',
        layout: 'title',
        bgGradient: 'from-sky-950 to-indigo-950',
        textColor: '#ffffff',
        accentColor: '#38bdf8',
      },
      {
        id: 'pitch-2',
        title: 'O Tamanho da Oportunidade (TAM / SAM)',
        subtitle: 'Mercado de qualificação profissional em plena expansão',
        content:
          'R$ 14 bilhões investidos anualmente em formação corporativa e cursos livres no Brasil.',
        bullets: [
          'TAM: R$ 14B mercado nacional de treinamento profissional',
          'SAM: R$ 2.8B polo regional e cidades médias em expansão',
          'SOM: R$ 45M foco nos próximos 24 meses em 3 polos',
        ],
        layout: 'split',
        bgGradient: 'from-slate-900 to-sky-950',
        textColor: '#f0f9ff',
        accentColor: '#0284c7',
      },
      {
        id: 'pitch-3',
        title: 'Modelo de Receita Recorrente',
        subtitle: 'Matrículas híbridas + assinaturas de comunidade B2B',
        content:
          'Fluxo previsível de caixa combinando mensalidades, contratos corporativos e taxas de certificação.',
        bullets: [
          'B2C: Mensalidade recorrente acessível para estudantes',
          'B2B: Pacotes sob medida para empresas e comércios locais',
          'LTV / CAC projetado superior a 4.2x',
        ],
        layout: 'content',
        bgGradient: 'from-slate-950 to-slate-900',
        textColor: '#ffffff',
        accentColor: '#22c55e',
      },
      {
        id: 'pitch-4',
        title: 'Nossa Tração nos Últimos 12 Meses',
        subtitle: 'Crescimento consistente e fidelização de alunos',
        content:
          'Mais de 1.200 alunos formados, 87% de conclusão de curso e faturamento crescendo 18% ao mês.',
        bullets: [
          '1.200+ alunos formados com taxa de aprovação de 87%',
          'NPS 92 com recomendação orgânica acima de 35%',
          'Break-even operacional alcançado no 8º mês',
        ],
        layout: 'metrics',
        bgGradient: 'from-sky-900 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#facc15',
      },
      {
        id: 'pitch-5',
        title: 'A Rodada & Uso dos Recursos',
        subtitle: 'Aceleração de expansão para novas unidades e plataforma digital',
        content:
          'Buscamos R$ 800k por 12% de equity para expansão de laboratórios e equipe de marketing.',
        bullets: [
          '50% Expansão de novos polos físicos e equipamentos',
          '30% Marketing digital, aquisição de tráfego e parcerias',
          '20% P&D em inteligência artificial e gamificação pedagógica',
        ],
        layout: 'conclusion',
        bgGradient: 'from-blue-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#60a5fa',
      },
    ],
  },
  {
    id: 'deck-aula-didatica',
    title: 'Aula Didática: Introdução ao Excel & Métricas',
    description:
      'Estrutura pedagógica para professores e instrutores: Introdução, Objetivos, Conceito Teórico, Exercício Prático e Resumo.',
    category: 'Educação',
    theme: {
      primary: '#059669',
      secondary: '#10b981',
      bg: 'linear-gradient(135deg, #022c22 0%, #064e3b 100%)',
      font: 'Inter, sans-serif',
    },
    slides: [
      {
        id: 'aula-1',
        title: 'Módulo 3: Fórmulas & Análise de Dados',
        subtitle: 'Curso de Informática Prática para o Mercado de Trabalho',
        content: 'Instrutor: Equipe Pedagógica MudarCurso · Carga Horária: 4h',
        layout: 'title',
        bgGradient: 'from-emerald-950 to-teal-950',
        textColor: '#ffffff',
        accentColor: '#34d399',
      },
      {
        id: 'aula-2',
        title: 'Objetivos de Aprendizagem de Hoje',
        subtitle: 'Competências que você vai dominar até o fim desta sessão',
        content:
          'Ao final da aula, você será capaz de construir um painel de controle financeiro automático do zero.',
        bullets: [
          'Compreender referências relativas ($A$1) e absolutas',
          'Aplicar as funções SOMA, MÉDIA, SE, PROCV e CONT.SE',
          'Construir gráficos dinâmicos de barras e pizza para relatórios',
        ],
        layout: 'content',
        bgGradient: 'from-slate-900 to-emerald-950',
        textColor: '#f0fdf4',
        accentColor: '#10b981',
      },
      {
        id: 'aula-3',
        title: 'Anatomia de uma Fórmula Inteligente',
        subtitle: 'Como o computador interpreta cada caractere',
        content:
          'Toda fórmula começa com o sinal de igual (=) e pode combinar funções, operadores matemáticos e intervalos de células.',
        bullets: [
          '=SOMA(B2:B10) → totaliza valores numéricos contínuos',
          '=SE(C2>=7; "Aprovado"; "Recuperação") → tomada de decisão lógica',
          'Use parênteses para ditar a prioridade de cálculo matemático',
        ],
        layout: 'split',
        bgGradient: 'from-slate-950 to-teal-950',
        textColor: '#ffffff',
        accentColor: '#a7f3d0',
      },
      {
        id: 'aula-4',
        title: 'Exercício Prático no Laboratório',
        subtitle: 'Coloque a mão na massa no Typing Lab',
        content:
          'Abra o espaço Excel do Editor Avançado e carregue o modelo "Controle de Fluxo de Caixa".',
        bullets: [
          'Passo 1: Preencher as despesas fixas da semana (aluguel, internet)',
          'Passo 2: Calcular o saldo operacional com a fórmula =B15-C15',
          'Passo 3: Aplicar formatação condicional em vermelho para saldos negativos',
        ],
        layout: 'content',
        bgGradient: 'from-emerald-900 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#6ee7b7',
      },
      {
        id: 'aula-5',
        title: 'Resumo & Tarefa de Casa',
        subtitle: 'Fixando o conteúdo e preparando a próxima aula',
        content:
          'Parabéns pelo progresso! Não esqueça de salvar seu arquivo na nuvem ou exportar em CSV.',
        bullets: [
          'Revisar a lista de fórmulas no Material de Apoio',
          'Concluir os 3 desafios de digitação numérica no Lab',
          'Próxima aula: Dashboards visuais e tabelas dinâmicas',
        ],
        layout: 'conclusion',
        bgGradient: 'from-teal-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#5eead4',
      },
    ],
  },
  {
    id: 'deck-relatorio-resultados',
    title: 'Relatório Trimestral de Resultados (Q3/Q4)',
    description:
      'Apresentação executiva de desempenho: KPIs atingidos, receita, retenção e plano para o próximo trimestre.',
    category: 'Resultados',
    theme: {
      primary: '#d97706',
      secondary: '#f59e0b',
      bg: 'linear-gradient(135deg, #451a03 0%, #78350f 100%)',
      font: 'Inter, sans-serif',
    },
    slides: [
      {
        id: 'res-1',
        title: 'Relatório Trimestral de Performance',
        subtitle: 'Resultados Consolidados Q3 — Metas & Próximos Passos',
        content: 'Apresentado à diretoria executiva e conselho consultivo · Outubro/2026',
        layout: 'title',
        bgGradient: 'from-amber-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#fbbf24',
      },
      {
        id: 'res-2',
        title: 'Destaques Principais do Período',
        subtitle: 'Crescimento sólido acima da meta estipulada',
        content:
          'Superamos a meta global de matrículas em 14% com custos de aquisição 8% menores do que o previsto.',
        bullets: [
          'Receita bruta: R$ 342.000 (meta: R$ 300.000)',
          'Novos alunos matriculados: 284 estudantes',
          'Taxa de retenção e adimplência: 93.4%',
        ],
        layout: 'metrics',
        bgGradient: 'from-slate-900 to-amber-950',
        textColor: '#fffbeb',
        accentColor: '#f59e0b',
      },
      {
        id: 'res-3',
        title: 'Performance por Canal de Vendas',
        subtitle: 'Origem dos novos alunos e eficiência por canal',
        content:
          'Indicações de alunos e parcerias locais apresentaram o maior LTV e menor custo por lead.',
        bullets: [
          'Indicação boca a boca: 41% das conversões (CAC zero)',
          'Campanhas Meta & Google Ads: 34% das conversões',
          'Parcerias com escolas e empresas: 25% do volume',
        ],
        layout: 'split',
        bgGradient: 'from-slate-950 to-stone-900',
        textColor: '#ffffff',
        accentColor: '#fde68a',
      },
      {
        id: 'res-4',
        title: 'Desafios & Pontos de Atenção',
        subtitle: 'O que aprendemos e onde precisamos melhorar',
        content:
          'A capacidade de assentos nos horários noturnos atingiu 96% de ocupação, exigindo abertura de novas turmas.',
        bullets: [
          'Gargalo de infraestrutura em computadores nos turnos da noite',
          'Tempo médio de resposta no WhatsApp precisa cair para 5 min',
          'Necessidade de contratar mais 1 instrutor assistente para Excel',
        ],
        layout: 'content',
        bgGradient: 'from-amber-900 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#f87171',
      },
      {
        id: 'res-5',
        title: 'Metas Estratégicas para o Q4',
        subtitle: 'Planejamento para o encerramento do ano letivo',
        content:
          'Foco total nas matrículas de final de ano e lançamento da nova grade de tecnologia.',
        bullets: [
          'Alcançar 450 novas matrículas até 20 de Dezembro',
          'Inaugurar o novo Laboratório Avançado com 25 máquinas',
          'Lançar a certificação oficial Conectinove integrada',
        ],
        layout: 'conclusion',
        bgGradient: 'from-stone-900 to-amber-950',
        textColor: '#ffffff',
        accentColor: '#34d399',
      },
    ],
  },
  {
    id: 'deck-apresentacao-pessoal',
    title: 'Apresentação Pessoal & Portfólio Profissional',
    description:
      'Apresentação visual para processos seletivos, bancas e entrevistas: Quem sou eu, Carreira, Projetos, Habilidades e Contato.',
    category: 'Carreira',
    theme: {
      primary: '#ec4899',
      secondary: '#8b5cf6',
      bg: 'linear-gradient(135deg, #18181b 0%, #3f3f46 100%)',
      font: 'Inter, sans-serif',
    },
    slides: [
      {
        id: 'cv-1',
        title: 'Olá, sou Janete Oliveira',
        subtitle: 'Especialista em Gestão Administrativa & Ferramentas Digitais',
        content:
          'Profissional dedicada à otimização de rotinas corporativas, controle financeiro e atendimento de excelência.',
        layout: 'title',
        bgGradient: 'from-pink-950 to-purple-950',
        textColor: '#ffffff',
        accentColor: '#f472b6',
      },
      {
        id: 'cv-2',
        title: 'Minha Trajetória & Formação',
        subtitle: 'Mais de 6 anos de experiência prática em empresas da região',
        content:
          'Graduada em Administração com certificações recentes em Pacote Office Avançado e Metodologias Ágeis.',
        bullets: [
          'Liderança em rotinas de faturamento, conciliação e RH',
          'Implantação de sistemas integrados de gestão documental',
          'Certificação Ouro em Redação Corporativa e Digitação Veloz',
        ],
        layout: 'content',
        bgGradient: 'from-zinc-900 to-slate-950',
        textColor: '#fdf2f8',
        accentColor: '#e879f9',
      },
      {
        id: 'cv-3',
        title: 'Competências Principais',
        subtitle: 'Hard skills e soft skills em sinergia',
        content:
          'Equilíbrio entre domínio técnico de ferramentas e inteligência interpessoal em ambientes de pressão.',
        bullets: [
          'Microsoft Excel Avançado (Dashboards, Tabelas Dinâmicas, Fórmulas)',
          'Redação Empresarial Clara, Atas de Reunião e Contratos',
          'Comunicação não-violenta, pontualidade e resolução de conflitos',
        ],
        layout: 'split',
        bgGradient: 'from-slate-950 to-zinc-900',
        textColor: '#ffffff',
        accentColor: '#c084fc',
      },
      {
        id: 'cv-4',
        title: 'Projetos Realizados com Sucesso',
        subtitle: 'Casos práticos e resultados entregues',
        content:
          'Redução comprovada de 30% no tempo de emissão de relatórios de fechamento em minha última atuação.',
        bullets: [
          'Projeto A: Automação da planilha de compras e cotações',
          'Projeto B: Manual de Procedimentos Operacionais Padrão (POP)',
          'Projeto C: Organização do arquivo digital em nuvem com zero perdas',
        ],
        layout: 'metrics',
        bgGradient: 'from-fuchsia-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#38bdf8',
      },
      {
        id: 'cv-5',
        title: 'Vamos Conversar?',
        subtitle: 'Disponível para novos desafios profissionais e projetos',
        content: 'Estou pronta para somar e agregar valor imediato à sua equipe e clientes.',
        bullets: [
          'E-mail: janete.oliveira@exemplo.com.br',
          'Telefone / WhatsApp: (69) 99268-0811',
          'LinkedIn: linkedin.com/in/janete-oliveira-adm',
        ],
        layout: 'conclusion',
        bgGradient: 'from-purple-900 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#f472b6',
      },
    ],
  },
  {
    id: 'deck-plano-projeto',
    title: 'Plano de Projeto & Cronograma de Entrega',
    description:
      'Gestão de projetos clássica e ágil: Escopo, Entregáveis, Responsáveis, Matriz de Risco e Marcos.',
    category: 'Projetos',
    theme: {
      primary: '#2563eb',
      secondary: '#38bdf8',
      bg: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
      font: 'Inter, sans-serif',
    },
    slides: [
      {
        id: 'proj-1',
        title: 'Projeto Modernização CtLabs',
        subtitle: 'Plano Diretor de Implementação e Entregas 2026',
        content: 'Gerente do Projeto: Coordenação Técnica MudarCurso · Versão 1.0',
        layout: 'title',
        bgGradient: 'from-blue-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#60a5fa',
      },
      {
        id: 'proj-2',
        title: 'Escopo do Projeto & Alinhamento',
        subtitle: 'O que está dentro e o que está fora do escopo',
        content:
          'Modernização completa dos softwares, computadores e ambiente de ensino do laboratório de práticas.',
        bullets: [
          'Dentro do escopo: 25 novas estações, cabeamento Cat6 e Wi-Fi 6',
          'Dentro do escopo: Treinamento dos 4 professores responsáveis',
          'Fora do escopo: Obras de alvenaria externa no prédio',
        ],
        layout: 'split',
        bgGradient: 'from-slate-900 to-blue-950',
        textColor: '#eff6ff',
        accentColor: '#38bdf8',
      },
      {
        id: 'proj-3',
        title: 'Marcos Principais (Milestones)',
        subtitle: 'Datas críticas e pontos de controle do projeto',
        content:
          'Entrega faseada ao longo de 6 semanas para não interromper as aulas em andamento.',
        bullets: [
          'Marco 1 (Semana 1): Aquisição e entrega de todo o hardware',
          'Marco 2 (Semana 3): Instalação e testes de rede e energia',
          'Marco 3 (Semana 5): Homologação do software e testes de carga',
          'Marco 4 (Semana 6): Inauguração oficial e início das turmas',
        ],
        layout: 'content',
        bgGradient: 'from-slate-950 to-indigo-950',
        textColor: '#ffffff',
        accentColor: '#818cf8',
      },
      {
        id: 'proj-4',
        title: 'Matriz de Riscos & Mitigação',
        subtitle: 'Gestão preventiva de imprevistos técnicos',
        content:
          'Identificamos 3 riscos de impacto médio a alto com planos de ação contingenciais aprovados.',
        bullets: [
          'Risco 1: Atraso de frete dos monitores → Fornecedor local reserva',
          'Risco 2: Queda de energia no polo → No-breaks dedicados para servidor',
          'Risco 3: Falta de adesão dos alunos → Campanha de reengajamento WhatsApp',
        ],
        layout: 'content',
        bgGradient: 'from-blue-900 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#f59e0b',
      },
      {
        id: 'proj-5',
        title: 'Aprovação & Próximas Ações',
        subtitle: 'Assinatura do termo de abertura e pontapé inicial',
        content: 'Projeto pronto para início imediato sob orçamento pré-aprovado.',
        bullets: [
          'Reunião de Kick-off agendada para segunda-feira às 08:30',
          'Abertura dos chamados de compra de insumos técnicos',
          'Canais de comunicação no grupo de liderança ativados',
        ],
        layout: 'conclusion',
        bgGradient: 'from-indigo-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#34d399',
      },
    ],
  },
]
