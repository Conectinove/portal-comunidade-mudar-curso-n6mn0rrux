// src/components/typing/editor/lib/presentationModels.ts
// 18 modelos profissionais de Apresentação em PT-BR para o espaço Apresentações do Editor Avançado.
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
  category:
    | 'Negócios'
    | 'Educação'
    | 'Resultados'
    | 'Carreira'
    | 'Projetos'
    | 'Vendas'
    | 'Estratégia'
    | 'Operações'
    | 'Tecnologia'
  slides: PresentationSlide[]
  theme: {
    primary: string
    secondary: string
    bg: string
    font: string
  }
}

export const PRESENTATION_MODELS: PresentationDeck[] = [
  // 1. Apresentação Comercial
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

  // 2. Pitch de Negócios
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

  // 3. Aula Didática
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

  // 4. Relatório Trimestral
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

  // 5. Apresentação Pessoal & Portfólio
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

  // 6. Plano de Projeto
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

  // 7. Proposta de Negócio Completa (NOVO)
  {
    id: 'deck-proposta-negocio',
    title: 'Proposta Comercial de Negócios & ROI',
    description:
      'Apresentação completa de proposta comercial com diagnóstico, solução, cronograma, tabela de investimento e projeção de ROI.',
    category: 'Vendas',
    theme: {
      primary: '#4f46e5',
      secondary: '#06b6d4',
      bg: 'linear-gradient(135deg, #030712 0%, #1e1b4b 100%)',
      font: 'Inter, sans-serif',
    },
    slides: [
      {
        id: 'prop-1',
        title: 'Proposta de Prestação de Serviços',
        subtitle: 'Transformação Digital & Capacitação Operacional Corporativa',
        content: 'Preparado exclusivamente para a Diretoria de Operações e Recursos Humanos.',
        layout: 'title',
        bgGradient: 'from-indigo-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#818cf8',
      },
      {
        id: 'prop-2',
        title: 'Diagnóstico & Desafios Identificados',
        subtitle: 'Gargalos que impactam a produtividade da organização',
        content:
          'Durante o levantamento inicial, mapeamos oportunidades cruciais de melhoria nos fluxos diários.',
        bullets: [
          'Tempo excessivo gasto na consolidação manual de dados em planilhas',
          'Comunicação fragmentada entre setores e retrabalho em relatórios',
          'Curva de aprendizado demorada para novos colaboradores na operação',
        ],
        layout: 'split',
        bgGradient: 'from-slate-900 to-indigo-950',
        textColor: '#f1f5f9',
        accentColor: '#f43f5e',
      },
      {
        id: 'prop-3',
        title: 'Escopo da Solução Proposta',
        subtitle: 'Metodologia prática e customizada para sua empresa',
        content:
          'Três pilares integrados para elevar o nível técnico e a velocidade da sua equipe em 60 dias.',
        bullets: [
          'Pilar 1: Trilha Imersiva de Excel & Dashboards Gerenciais para Tomada de Decisão',
          'Pilar 2: Redação Empresarial Moderna, Documentação Ágil e Padronização POP',
          'Pilar 3: Automação Básica de Rotinas e Integração com Ferramentas em Nuvem',
        ],
        layout: 'content',
        bgGradient: 'from-slate-950 to-slate-900',
        textColor: '#ffffff',
        accentColor: '#38bdf8',
      },
      {
        id: 'prop-4',
        title: 'Tabela de Investimento & Condições',
        subtitle: 'Planos flexíveis adaptados ao porte da empresa',
        content:
          'Pacote fechado com garantia de proficiência, material incluso e suporte estendido por 90 dias.',
        bullets: [
          'Plano Inicial (até 15 colaboradores): R$ 8.500 em 3x sem juros',
          'Plano Corporativo (até 40 colaboradores): R$ 16.900 com workshops presenciais',
          'Plano Enterprise (turmas ilimitadas): R$ 24.500 com mentoria individual dos gestores',
        ],
        layout: 'metrics',
        bgGradient: 'from-indigo-900 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#34d399',
      },
      {
        id: 'prop-5',
        title: 'Retorno Sobre o Investimento (ROI)',
        subtitle: 'Economia financeira real calculada por colaborador',
        content:
          'Economia média de 4 horas semanais por analista resulta em amortização do treinamento em apenas 42 dias úteis.',
        bullets: [
          'Economia média de 16 horas/mês por profissional capacitado',
          'Redução de 75% nos erros de digitação e cálculos em planilhas financeiras',
          'ROI estimado em 310% no primeiro semestre após a implantação',
        ],
        layout: 'content',
        bgGradient: 'from-slate-950 to-indigo-900',
        textColor: '#ffffff',
        accentColor: '#facc15',
      },
      {
        id: 'prop-6',
        title: 'Validade & Próxima Etapa',
        subtitle: 'Como iniciar a transformação da sua equipe',
        content:
          'Esta proposta tem validade comercial de 15 dias corridos a partir da data de emissão.',
        bullets: [
          'Aprovação do contrato e emissão da ordem de serviço',
          'Agendamento do alinhamento inicial com os gestores dos setores',
          'Início imediato das turmas no Laboratório CtLabs ou in-company',
        ],
        layout: 'conclusion',
        bgGradient: 'from-indigo-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#a78bfa',
      },
    ],
  },

  // 8. Análise SWOT Estratégica (NOVO)
  {
    id: 'deck-analise-swot',
    title: 'Análise SWOT & Planejamento Estratégico',
    description:
      'Matriz completa de Forças, Oportunidades, Fraquezas e Ameaças para planejamento estratégico de negócios e produtos.',
    category: 'Estratégia',
    theme: {
      primary: '#0891b2',
      secondary: '#6366f1',
      bg: 'linear-gradient(135deg, #082f49 0%, #020617 100%)',
      font: 'Inter, sans-serif',
    },
    slides: [
      {
        id: 'swot-1',
        title: 'Análise Estratégica SWOT / FOFA',
        subtitle: 'Diagnóstico Competitivo de Mercado & Posicionamento 2026/2027',
        content:
          'Avaliação multidimensional de forças internas e fatores externos para tomada de decisão executiva.',
        layout: 'title',
        bgGradient: 'from-cyan-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#22d3ee',
      },
      {
        id: 'swot-2',
        title: 'Forças Internas (Strengths)',
        subtitle: 'Diferenciais consolidados que impulsionam o negócio',
        content:
          'Recursos, ativos e vantagens competitivas onde nossa organização supera concorrentes diretos.',
        bullets: [
          'Laboratório próprio com metodologia proprietária baseada em prática contínua',
          'Índice de retenção de alunos superior a 92% com satisfação atestada (NPS 94)',
          'Equipe docente altamente qualificada com forte vivência no mercado regional',
        ],
        layout: 'split',
        bgGradient: 'from-slate-900 to-cyan-950',
        textColor: '#ffffff',
        accentColor: '#10b981',
      },
      {
        id: 'swot-3',
        title: 'Fraquezas Internas (Weaknesses)',
        subtitle: 'Gargalos e vulnerabilidades operacionais mapeadas',
        content:
          'Aspectos internos que exigem correção urgente para sustentar o crescimento sustentável.',
        bullets: [
          'Dependência acentuada de canais de aquisição locais e boca a boca',
          'Espaço físico limitado nos horários nobres de segunda a quinta-feira',
          'Necessidade de modernizar o portal digital com mais gamificação interativa',
        ],
        layout: 'split',
        bgGradient: 'from-slate-950 to-slate-900',
        textColor: '#ffffff',
        accentColor: '#f59e0b',
      },
      {
        id: 'swot-4',
        title: 'Oportunidades Externas (Opportunities)',
        subtitle: 'Tendências e aberturas de mercado para expansão',
        content:
          'Condições externas favoráveis que podem ser convertidas em receita e liderança de mercado.',
        bullets: [
          'Crescimento da demanda de empresas locais por capacitação corporativa in-company',
          'Expansão das parcerias com cooperativas e escolas técnicas regionais',
          'Lançamento de cursos híbridos com certificado reconhecido nacionalmente',
        ],
        layout: 'split',
        bgGradient: 'from-cyan-950 to-slate-900',
        textColor: '#ffffff',
        accentColor: '#38bdf8',
      },
      {
        id: 'swot-5',
        title: 'Ameaças Externas (Threats)',
        subtitle: 'Fatores externos de risco e concorrência',
        content:
          'Desafios macroeconômicos e movimentos de mercado que requerem planos de contingência.',
        bullets: [
          'Entrada de plataformas de ensino 100% online a preços predatórios',
          'Volatilidade no poder de compra e orçamento familiar da classe média regional',
          'Escassez de instrutores seniores disponíveis para contratação imediata',
        ],
        layout: 'split',
        bgGradient: 'from-slate-900 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#ef4444',
      },
      {
        id: 'swot-6',
        title: 'Matriz Cruzada & Plano de Ação',
        subtitle: 'Cruzamento estratégico Forças × Oportunidades',
        content:
          'Diretrizes prioritárias para maximizar vantagens e neutralizar fragilidades no próximo ciclo.',
        bullets: [
          'Estratégia SO: Usar a alta reputação para fechar grandes contratos corporativos',
          'Estratégia WO: Criar turmas híbridas para destravar o limite de espaço físico',
          'Estratégia ST: Reforçar o valor do acompanhamento presencial frente aos cursos online genéricos',
        ],
        layout: 'conclusion',
        bgGradient: 'from-cyan-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#06b6d4',
      },
    ],
  },

  // 9. Plano de Marketing Digital (NOVO)
  {
    id: 'deck-plano-marketing',
    title: 'Plano de Marketing Digital & Aquisição',
    description:
      'Estratégia completa de marketing: personas, funil de conversão, canais pagos e orgânicos, calendário e KPIs.',
    category: 'Vendas',
    theme: {
      primary: '#e11d48',
      secondary: '#f97316',
      bg: 'linear-gradient(135deg, #4c0519 0%, #1c1917 100%)',
      font: 'Inter, sans-serif',
    },
    slides: [
      {
        id: 'mkt-1',
        title: 'Plano Diretor de Marketing & Vendas',
        subtitle: 'Estratégia Integrada de Aquisição e Retenção 2026',
        content:
          'Aceleração comercial através de canais digitais de alta performance e engajamento comunitário.',
        layout: 'title',
        bgGradient: 'from-rose-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#fb7185',
      },
      {
        id: 'mkt-2',
        title: 'Definição de Persona Ideal (ICP)',
        subtitle: 'Quem é o estudante e o tomador de decisão corporativo',
        content:
          'Compreensão aprofundada das dores, ambições e hábitos de consumo do nosso público-alvo.',
        bullets: [
          'Persona Estudante: Jovem (18-28 anos) buscando inserção rápida ou promoção no mercado regional',
          'Persona Corporativa: Gestor de RH/Operações que precisa de equipe autônoma e produtiva',
          'Dores centrais: Medo de reprovação em testes práticos e falta de domínio técnico real',
        ],
        layout: 'content',
        bgGradient: 'from-slate-900 to-rose-950',
        textColor: '#ffffff',
        accentColor: '#f43f5e',
      },
      {
        id: 'mkt-3',
        title: 'Arquitetura do Funil de Conversão',
        subtitle: 'Jornada do visitante até o aluno matriculado',
        content:
          'Estruturação por etapas com métricas claras de passagem e taxa de conversão esperada.',
        bullets: [
          'Topo (Atração): Tráfego pago em Meta Ads e Google Search voltado para testes gratuitos no Lab',
          'Meio (Engajamento): Sequência de nutrição via WhatsApp e simulações com certificado preliminar',
          'Fundo (Conversão): Agendamento de aula experimental presencial e matrícula assistida',
        ],
        layout: 'split',
        bgGradient: 'from-slate-950 to-stone-900',
        textColor: '#ffffff',
        accentColor: '#fb923c',
      },
      {
        id: 'mkt-4',
        title: 'Investimento em Mídia & Metas de Aquisição',
        subtitle: 'Alocação orçamentária dos próximos 90 dias',
        content: 'Orçamento mensal de R$ 6.000 projetado para gerar 120 novas matrículas diretas.',
        bullets: [
          'Meta Ads (Instagram/Facebook): R$ 3.200/mês (Custo por Lead estimado: R$ 4,50)',
          'Google Search (Palavras-chave locais): R$ 1.800/mês (Alta intenção de busca)',
          'Ações Locais e Parcerias com Escolas: R$ 1.000/mês (Geração de prova social)',
        ],
        layout: 'metrics',
        bgGradient: 'from-rose-950 to-stone-950',
        textColor: '#ffffff',
        accentColor: '#facc15',
      },
      {
        id: 'mkt-5',
        title: 'Métricas de Sucesso (KPIs Comerciais)',
        subtitle: 'Como vamos mensurar o retorno de cada centavo investido',
        content: 'Acompanhamento semanal em dashboard integrado com alertas de performance.',
        bullets: [
          'CAC (Custo de Aquisição de Cliente) meta: abaixo de R$ 85 por matrícula',
          'Taxa de conversão de Lead para Matrícula: meta mínima de 12%',
          'LTV (Valor do Tempo de Vida) projetado: R$ 890 por estudante',
        ],
        layout: 'conclusion',
        bgGradient: 'from-stone-900 to-rose-950',
        textColor: '#ffffff',
        accentColor: '#4ade80',
      },
    ],
  },

  // 10. Roadmap de Produto & Tecnologia (NOVO)
  {
    id: 'deck-roadmap-produto',
    title: 'Roadmap de Produto & Timeline Tecnológica',
    description:
      'Linha do tempo de evolução do produto: Q1 a Q4, entregas de engenharia, novas funcionalidades e marcos de lançamento.',
    category: 'Tecnologia',
    theme: {
      primary: '#6366f1',
      secondary: '#8b5cf6',
      bg: 'linear-gradient(135deg, #1e1b4b 0%, #09090b 100%)',
      font: 'Inter, sans-serif',
    },
    slides: [
      {
        id: 'road-1',
        title: 'Roadmap Tecnológico 2026/2027',
        subtitle: 'Evolução da Plataforma Educacional & Typing Lab',
        content:
          'Visão de produto alinhada às demandas pedagógicas, experiência do aluno e inovação de mercado.',
        layout: 'title',
        bgGradient: 'from-indigo-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#a5b4fc',
      },
      {
        id: 'road-2',
        title: 'Q1: Consolidação do Laboratório Prático',
        subtitle: 'Estabilidade, performance e novos espaços de criação',
        content:
          'Foco na entrega do Editor Avançado v2.0 com suporte a múltiplos espaços de trabalho integrados.',
        bullets: [
          'Entrega do espaço Word (20 modelos) e Excel interativo com fórmulas',
          'Integração nativa com Google Drive e OneDrive em modo individual',
          'Colaboração em tempo real com indicador de presença e chat lateral',
        ],
        layout: 'split',
        bgGradient: 'from-slate-900 to-indigo-950',
        textColor: '#ffffff',
        accentColor: '#818cf8',
      },
      {
        id: 'road-3',
        title: 'Q2: Gamificação & Inteligência Artificial Pedagógica',
        subtitle: 'Aumento de engajamento diário e auxílio no aprendizado',
        content:
          'Introdução de desafios interativos com correção instantânea e recomendações personalizadas.',
        bullets: [
          'Assistente Donna AI integrada para tirar dúvidas ao vivo durante os exercícios',
          'Sistema de insígnias, ranking semanal por turmas e recompensas digitais',
          'Modo Batalha de Digitação em tempo real entre alunos da mesma unidade',
        ],
        layout: 'content',
        bgGradient: 'from-indigo-900 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#c084fc',
      },
      {
        id: 'road-4',
        title: 'Q3: Aplicativo Mobile & Modo Offline',
        subtitle: 'Aprendizado contínuo na palma da mão do estudante',
        content:
          'Disponibilização do ecossistema para smartphones Android e iOS com sincronização em nuvem.',
        bullets: [
          'PWA otimizado com cache inteligente para revisão teórica sem internet',
          'Notificações push personalizadas com lembretes de aula e conquistas',
          'Carteira de estudante digital com QR Code de presença automática',
        ],
        layout: 'content',
        bgGradient: 'from-slate-950 to-indigo-900',
        textColor: '#ffffff',
        accentColor: '#38bdf8',
      },
      {
        id: 'road-5',
        title: 'Q4: Expansão Enterprise & Portal de Empregabilidade',
        subtitle: 'Conexão direta dos formandos com empresas contratantes',
        content: 'Vitrine de talentos verificados e painel exclusivo para recrutadores parceiros.',
        bullets: [
          'Banco de currículos com proficiência técnica auditada pelo Typing Lab',
          'Mural de vagas exclusivas e agendamento de entrevistas pelo portal',
          'Relatório analítico corporativo para empresas que contratam turmas fechadas',
        ],
        layout: 'metrics',
        bgGradient: 'from-slate-900 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#34d399',
      },
      {
        id: 'road-6',
        title: 'Visão de Futuro & Compromisso',
        subtitle: 'Construindo o ecossistema educacional de maior impacto prático',
        content:
          'Nosso roadmap é dinâmico e iterativo, priorizando sempre a empregabilidade real dos nossos estudantes.',
        bullets: [
          'Ciclos quinzenais de entrega contínua com feedback dos alunos',
          'Segurança de ponta a ponta e conformidade total com a LGPD',
          'Infraestrutura em nuvem escalável com 99.9% de disponibilidade garantida',
        ],
        layout: 'conclusion',
        bgGradient: 'from-indigo-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#818cf8',
      },
    ],
  },

  // 11. Onboarding de Novos Funcionários (NOVO)
  {
    id: 'deck-onboarding-funcionario',
    title: 'Manual de Onboarding & Boas-Vindas à Equipe',
    description:
      'Guia de integração de novos colaboradores: cultura, ferramentas, normas, rotinas da primeira semana e contatos-chave.',
    category: 'Operações',
    theme: {
      primary: '#0d9488',
      secondary: '#14b8a6',
      bg: 'linear-gradient(135deg, #042f2e 0%, #0f172a 100%)',
      font: 'Inter, sans-serif',
    },
    slides: [
      {
        id: 'onb-1',
        title: 'Bem-vindo(a) ao Time MudarCurso!',
        subtitle: 'Manual de Integração & Primeiros Passos na Nossa Equipe',
        content:
          'Estamos muito felizes em ter você conosco na missão de transformar vidas pela educação prática.',
        layout: 'title',
        bgGradient: 'from-teal-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#2dd4bf',
      },
      {
        id: 'onb-2',
        title: 'Nossa Missão, Visão & Valores',
        subtitle: 'Os princípios inegociáveis que guiam nosso dia a dia',
        content:
          'Mais do que uma escola, somos um agente de transformação social e qualificação de alta performance.',
        bullets: [
          'Missão: Capacitar pessoas com habilidades práticas imediatas para o mercado',
          'Visão: Ser a referência regional número 1 em empregabilidade e ensino aplicado',
          'Valores: Empatia, rigor técnico, transparência, pontualidade e espírito de equipe',
        ],
        layout: 'content',
        bgGradient: 'from-slate-900 to-teal-950',
        textColor: '#f0fdfa',
        accentColor: '#5eead4',
      },
      {
        id: 'onb-3',
        title: 'Ferramentas de Trabalho & Acessos',
        subtitle: 'Softwares essenciais que você utilizará no expediente',
        content: 'Seu kit de ferramentas já foi pré-configurado pela equipe de suporte técnico.',
        bullets: [
          'Portal Interno & Typing Lab: Acesso via login individual com autenticação segura',
          'Comunicação Diária: Canal interno no Slack/WhatsApp para avisos rápidos e alinhamentos',
          'Documentos em Nuvem: Google Drive e OneDrive corporativos para armazenamento compartilhado',
        ],
        layout: 'split',
        bgGradient: 'from-slate-950 to-slate-900',
        textColor: '#ffffff',
        accentColor: '#2dd4bf',
      },
      {
        id: 'onb-4',
        title: 'Cronograma da Sua Primeira Semana',
        subtitle: 'Roteiro planejado para sua ambientação tranquila e produtiva',
        content: 'Um passo a passo estruturado para você absorver processos sem sobrecarga.',
        bullets: [
          'Dia 1: Boas-vindas, entrega de equipamentos e tour pelas instalações do polo',
          'Dia 2: Reunião com seu mentor(a) e leitura dos POPs (Procedimentos Operacionais)',
          'Dias 3-4: Acompanhamento assistido das turmas e primeiras tarefas supervisionadas',
          'Dia 5: Café de alinhamento com a coordenação e avaliação das primeiras impressões',
        ],
        layout: 'content',
        bgGradient: 'from-teal-900 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#facc15',
      },
      {
        id: 'onb-5',
        title: 'Contatos Importantes & Canais de Ajuda',
        subtitle: 'Quem procurar para qualquer dúvida ou imprevisto',
        content: 'Nunca hesite em pedir ajuda. Estamos todos juntos para apoiar o seu sucesso.',
        bullets: [
          'Recursos Humanos: rh@mudarcurso.com.br · Ramal 201',
          'Suporte Técnico / TI: suporte@mudarcurso.com.br · Ramal 204',
          'Coordenação Pedagógica: pedagogico@mudarcurso.com.br · Ramal 202',
        ],
        layout: 'conclusion',
        bgGradient: 'from-slate-950 to-teal-950',
        textColor: '#ffffff',
        accentColor: '#5eead4',
      },
    ],
  },

  // 12. Workshop & Curso Prático (NOVO)
  {
    id: 'deck-workshop-curso',
    title: 'Apresentação de Workshop & Curso Prático',
    description:
      'Estrutura para oficinas imersivas, palestras e workshops: abertura, dinâmica, atividades em grupo e encerramento.',
    category: 'Educação',
    theme: {
      primary: '#8b5cf6',
      secondary: '#ec4899',
      bg: 'linear-gradient(135deg, #2e1065 0%, #172554 100%)',
      font: 'Inter, sans-serif',
    },
    slides: [
      {
        id: 'wks-1',
        title: 'Workshop: Domínio em Produtividade Digital',
        subtitle: 'Oficina Prática de Alta Intensidade com o Typing Lab',
        content: 'Carga Horária: 3 horas imersivas · Exercícios reais com feedback ao vivo.',
        layout: 'title',
        bgGradient: 'from-purple-950 to-indigo-950',
        textColor: '#ffffff',
        accentColor: '#c084fc',
      },
      {
        id: 'wks-2',
        title: 'Acordo de Convivência & Dinâmica',
        subtitle: 'Regras do jogo para aproveitarmos ao máximo cada minuto',
        content:
          'Um ambiente seguro de colaboração, troca de experiências e foco no aprendizado prático.',
        bullets: [
          'Celulares no modo silencioso para mantermos o foco total nas práticas',
          'Perguntas são muito bem-vindas em qualquer momento da explicação',
          'Mão na massa imediata: o aprendizado acontece digitando e resolvendo casos reais',
        ],
        layout: 'content',
        bgGradient: 'from-slate-900 to-purple-950',
        textColor: '#ffffff',
        accentColor: '#f472b6',
      },
      {
        id: 'wks-3',
        title: 'Dinâmica 1: Velocidade com Precisão',
        subtitle: 'Técnicas de posicionamento ergonômico e memorização de teclado',
        content:
          'Como digitar sem olhar para o teclado e dobrar sua velocidade de produção sem cansaço muscular.',
        bullets: [
          'Postura corporal correta e ajuste de altura de cadeira e monitor',
          'Posicionamento base nas teclas F e J com marcas táteis',
          'Meta da sessão: alcançar 40 Palavras Por Minuto (PPM) com 95% de precisão',
        ],
        layout: 'split',
        bgGradient: 'from-purple-900 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#a78bfa',
      },
      {
        id: 'wks-4',
        title: 'Dinâmica 2: Automação em Planilhas',
        subtitle: 'Resolvendo em 5 minutos o que antes demorava meio período',
        content: 'Construção coletiva de um modelo inteligente de orçamento no espaço Excel.',
        bullets: [
          'Limpeza e padronização de dados importados em CSV',
          'Uso da função SE combinada com PROCV para relatórios executivos',
          'Formatação condicional com alertas visuais automáticos de estoque baixo',
        ],
        layout: 'content',
        bgGradient: 'from-slate-950 to-indigo-950',
        textColor: '#ffffff',
        accentColor: '#38bdf8',
      },
      {
        id: 'wks-5',
        title: 'Certificado & Encerramento',
        subtitle: 'Parabéns pela dedicação e conclusão com êxito!',
        content:
          'Você deu um passo decisivo rumo ao domínio de ferramentas essenciais de trabalho.',
        bullets: [
          'Certificado de participação emitido automaticamente com chave digital',
          'Acesso vitalício ao material de apoio e modelos de documentos no portal',
          'Desconto exclusivo de 20% para o próximo módulo avançado',
        ],
        layout: 'conclusion',
        bgGradient: 'from-indigo-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#34d399',
      },
    ],
  },

  // 13. Case de Sucesso & Depoimentos (NOVO)
  {
    id: 'deck-case-sucesso',
    title: 'Cases de Sucesso & Histórias Reais de Alunos',
    description:
      'Apresentação de prova social com estudos de caso, métricas de contratação, depoimentos com foto e dados de transformação.',
    category: 'Vendas',
    theme: {
      primary: '#ca8a04',
      secondary: '#ea580c',
      bg: 'linear-gradient(135deg, #422006 0%, #18181b 100%)',
      font: 'Inter, sans-serif',
    },
    slides: [
      {
        id: 'case-1',
        title: 'Histórias que Transformam',
        subtitle: 'Estudos de Caso Reais de Egressos do Portal MudarCurso',
        content:
          'Como nossos alunos conquistaram seu primeiro emprego ou foram promovidos através das trilhas práticas.',
        layout: 'title',
        bgGradient: 'from-amber-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#f59e0b',
      },
      {
        id: 'case-2',
        title: 'Case 1: De Aprendiz a Analista Pleno',
        subtitle: 'Marcos Silveira — Aluno da Trilha Informática & Gestão',
        content:
          '"O treinamento prático no Typing Lab me deu a segurança necessária para passar no teste de Excel do banco regional em menos de 10 minutos."',
        bullets: [
          'Ponto de partida: Dificuldade em manusear planilhas e digitação lenta',
          'Após o curso: Conquistou nota máxima no teste prático de admissão',
          'Resultado: Contratado em regime CLT com remuneração 40% superior à anterior',
        ],
        layout: 'quote',
        bgGradient: 'from-slate-900 to-amber-950',
        textColor: '#fef3c7',
        accentColor: '#fbbf24',
      },
      {
        id: 'case-3',
        title: 'Case 2: Automação em Cooperativa de Crédito',
        subtitle: 'Treinamento de Turma In-Company com 18 Colaboradores',
        content:
          'Redução drástica no tempo de atendimento aos cooperados através de padronização de atas e planilhas.',
        bullets: [
          '65% de redução no tempo de digitação e emissão de contratos de financiamento',
          'Eliminação total de erros manuais em cálculos de juros e amortizações',
          'NPS da turma in-company atingiu nota máxima (100) na avaliação da diretoria',
        ],
        layout: 'metrics',
        bgGradient: 'from-amber-900 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#34d399',
      },
      {
        id: 'case-4',
        title: 'Nossos Indicadores Consolidados',
        subtitle: 'A força da prova social em números auditados',
        content:
          'Mais de 1.200 histórias construídas ao longo de mais de 3 anos de atuação presencial e digital.',
        bullets: [
          '83% dos formandos estão inseridos formalmente no mercado de trabalho em até 90 dias',
          '98.2% recomendam o método MudarCurso para colegas e familiares',
          'Mais de 45 empresas parceiras cadastradas contratando nossos egressos',
        ],
        layout: 'split',
        bgGradient: 'from-slate-950 to-amber-950',
        textColor: '#ffffff',
        accentColor: '#facc15',
      },
      {
        id: 'case-5',
        title: 'Seja a Próxima História de Sucesso',
        subtitle: 'Dê o primeiro passo hoje mesmo rumo à sua conquista',
        content:
          'Nossa equipe está pronta para desenhar o plano de capacitação ideal para você ou sua empresa.',
        bullets: [
          'Agende sua avaliação de perfil gratuita no laboratório',
          'Experimente 1 aula prática demonstrativa sem compromisso',
          'Fale com nosso consultor pedagógico no WhatsApp: (69) 99268-0811',
        ],
        layout: 'conclusion',
        bgGradient: 'from-amber-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#f59e0b',
      },
    ],
  },

  // 14. Revisão de Desempenho / Performance Review (NOVO)
  {
    id: 'deck-revisao-desempenho',
    title: 'Revisão de Desempenho & Avaliação 360°',
    description:
      'Modelo executivo para reuniões de feedback 1:1 e fechamento de ciclo: metas atingidas, competências, pontos fortes e PDI.',
    category: 'Carreira',
    theme: {
      primary: '#2563eb',
      secondary: '#4f46e5',
      bg: 'linear-gradient(135deg, #172554 0%, #0f172a 100%)',
      font: 'Inter, sans-serif',
    },
    slides: [
      {
        id: 'rev-1',
        title: 'Ciclo de Avaliação de Desempenho',
        subtitle: 'Alinhamento 1:1, Metas Atingidas & Plano de Desenvolvimento Individual (PDI)',
        content:
          'Período avaliado: 2º Semestre/2026 · Gestor e Colaborador alinhados para evolução contínua.',
        layout: 'title',
        bgGradient: 'from-blue-950 to-indigo-950',
        textColor: '#ffffff',
        accentColor: '#60a5fa',
      },
      {
        id: 'rev-2',
        title: 'Cumprimento de Metas (OKRs)',
        subtitle: 'Resultados quantitativos entregues no último semestre',
        content:
          'Desempenho geral classificado como "Supera as Expectativas" na maioria dos indicadores-chave.',
        bullets: [
          'Meta 1: Pontualidade nas entregas operacionais atingiu 98% (esperado: 90%)',
          'Meta 2: Atendimento de chamados com satisfação média de 4.9/5 estrelas',
          'Meta 3: Implantação do novo padrão de relatórios automatizados no setor',
        ],
        layout: 'metrics',
        bgGradient: 'from-slate-900 to-blue-950',
        textColor: '#ffffff',
        accentColor: '#34d399',
      },
      {
        id: 'rev-3',
        title: 'Competências em Destaque (Pontos Fortes)',
        subtitle: 'Comportamentos e habilidades que inspiram a equipe',
        content:
          'Reconhecimento formal da liderança pelo comprometimento e qualidade no relacionamento interpessoal.',
        bullets: [
          'Excelente capacidade analítica e atenção a detalhes em documentos críticos',
          'Iniciativa para resolver problemas operacionais sem necessidade de microgestão',
          'Disponibilidade constante para apoiar e mentorar novos colegas de equipe',
        ],
        layout: 'content',
        bgGradient: 'from-blue-900 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#93c5fd',
      },
      {
        id: 'rev-4',
        title: 'Oportunidades de Melhoria & Gaps',
        subtitle: 'Áreas identificadas para acelerar sua próxima promoção',
        content:
          'Desafios técnicos e estratégicos para os próximos meses com apoio direto da coordenação.',
        bullets: [
          'Aprofundar conhecimentos em análise de dados avançada e automação com scripts',
          'Melhorar a oratória e apresentação de relatórios executivos em reuniões gerais',
          'Aprimorar o gerenciamento de tempo em semanas de fechamento de múltiplos projetos',
        ],
        layout: 'split',
        bgGradient: 'from-slate-950 to-blue-900',
        textColor: '#ffffff',
        accentColor: '#f59e0b',
      },
      {
        id: 'rev-5',
        title: 'Plano de Desenvolvimento Individual (PDI)',
        subtitle: 'Ações práticas com prazos e recursos alocados',
        content:
          'Compromissos firmados entre gestor e colaborador para o próximo ciclo de 6 meses.',
        bullets: [
          'Ação 1: Concluir o curso de Excel Avançado & Dashboards até 30 de Novembro',
          'Ação 2: Conduzir ao menos 2 apresentações de resultados trimestrais para a gerência',
          'Ação 3: Reunião mensal de acompanhamento de PDI com feedback construtivo',
        ],
        layout: 'conclusion',
        bgGradient: 'from-indigo-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#38bdf8',
      },
    ],
  },

  // 15. Relatório de Pesquisa & Dados de Mercado (NOVO)
  {
    id: 'deck-relatorio-pesquisa',
    title: 'Relatório de Pesquisa de Mercado & Tendências',
    description:
      'Apresentação analítica com metodologia de pesquisa, gráficos de dados, amostragem estatística, conclusões e recomendações.',
    category: 'Resultados',
    theme: {
      primary: '#0284c7',
      secondary: '#0ea5e9',
      bg: 'linear-gradient(135deg, #082f49 0%, #0369a1 100%)',
      font: 'Inter, sans-serif',
    },
    slides: [
      {
        id: 'pesq-1',
        title: 'Pesquisa Setorial: Futuro da Qualificação Profissional',
        subtitle: 'Estudo Estatístico Regional sobre Demandas do Mercado de Trabalho',
        content: 'Amostragem com 420 gestores de empresas e 850 estudantes em busca de colocação.',
        layout: 'title',
        bgGradient: 'from-sky-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#38bdf8',
      },
      {
        id: 'pesq-2',
        title: 'Metodologia & Perfil da Amostra',
        subtitle: 'Rigor estatístico e representatividade da pesquisa',
        content:
          'Coleta realizada entre Julho e Setembro/2026 com intervalo de confiança de 95% e margem de erro de 3.2%.',
        bullets: [
          '420 empresas consultadas dos setores de Comércio (45%), Serviços (35%) e Agro (20%)',
          '850 candidatos entrevistados em processos seletivos regionais',
          'Questionário estruturado com 28 perguntas de múltipla escolha e testes práticos',
        ],
        layout: 'split',
        bgGradient: 'from-slate-900 to-sky-950',
        textColor: '#ffffff',
        accentColor: '#7dd3fc',
      },
      {
        id: 'pesq-3',
        title: 'Descoberta 1: O Abismo das Habilidades Práticas',
        subtitle: '78% das empresas reprovam candidatos no teste de informática básica',
        content:
          'Apesar de utilizarem smartphones diariamente, candidatos apresentam severas lacunas no uso corporativo de computadores.',
        bullets: [
          '78% reprovam em testes simples de formatação de texto e digitação estruturada',
          '84% não dominam funções básicas de Excel como SOMA, MÉDIA e PROCV',
          '92% dos gestores afirmam que contratariam imediatamente se houvesse domínio dessas ferramentas',
        ],
        layout: 'metrics',
        bgGradient: 'from-sky-950 to-slate-900',
        textColor: '#ffffff',
        accentColor: '#f43f5e',
      },
      {
        id: 'pesq-4',
        title: 'Descoberta 2: Preferência pelo Ensino Prático Presencial',
        subtitle: 'Cursos 100% online sofrem com taxa de desistência superior a 80%',
        content:
          'A pesquisa revelou que o estudante regional prefere ambientes com acompanhamento de instrutor presencial.',
        bullets: [
          '72% dos alunos afirmam que não conseguem terminar cursos em vídeo sem suporte presencial',
          '89% valorizam o computador disponível no laboratório por não possuírem máquina adequada em casa',
          'O modelo híbrido (prática presencial + plataforma em nuvem) atingiu 94% de aprovação',
        ],
        layout: 'content',
        bgGradient: 'from-slate-950 to-sky-900',
        textColor: '#ffffff',
        accentColor: '#facc15',
      },
      {
        id: 'pesq-5',
        title: 'Recomendações Estratégicas Finais',
        subtitle: 'Diretrizes para tomadores de decisão e lideranças educacionais',
        content:
          'Oportunidade histórica para expandir unidades com foco em laboratórios imersivos.',
        bullets: [
          'Ampliar convênios com empresas locais para formação sob medida de mão de obra',
          'Certificar os cursos com chaves eletrônicas para facilitar a auditoria dos RHs parceiros',
          'Criar trilhas rápidas de nivelamento voltadas exclusivamente para quem busca emprego imediato',
        ],
        layout: 'conclusion',
        bgGradient: 'from-sky-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#38bdf8',
      },
    ],
  },

  // 16. Palestra Institucional & Formatura (NOVO)
  {
    id: 'deck-palestra-formatura',
    title: 'Cerimônia de Formatura & Entrega de Certificados',
    description:
      'Apresentação festiva para cerimônias de conclusão de turmas: abertura solene, retrospectiva, homenagens, chamada de formandos e votos.',
    category: 'Educação',
    theme: {
      primary: '#eab308',
      secondary: '#ca8a04',
      bg: 'linear-gradient(135deg, #1c1917 0%, #422006 100%)',
      font: 'Inter, sans-serif',
    },
    slides: [
      {
        id: 'form-1',
        title: 'Solenidade de Formatura 2026',
        subtitle: 'Parabéns aos Concluintes das Trilhas Profissionalizantes MudarCurso',
        content:
          'Uma noite inesquecível de celebração do esforço, dedicação e vitória de cada estudante.',
        layout: 'title',
        bgGradient: 'from-amber-950 to-stone-950',
        textColor: '#ffffff',
        accentColor: '#fbbf24',
      },
      {
        id: 'form-2',
        title: 'Nossa Jornada Juntos: Uma Retrospectiva',
        subtitle: 'Relembrando cada desafio superado em sala de aula',
        content:
          'Centenas de horas de laboratório, dezenas de simulados concluídos e muitas barreiras rompidas.',
        bullets: [
          'Mais de 2.000 textos digitados no Typing Lab com evolução constante de PPM',
          'Projetos finais apresentados com excelência diante de bancas examinadoras',
          'Amizades construídas e redes de contato profissional que durarão a vida inteira',
        ],
        layout: 'content',
        bgGradient: 'from-stone-900 to-amber-950',
        textColor: '#ffffff',
        accentColor: '#fde047',
      },
      {
        id: 'form-3',
        title: 'Homenagem aos Professores & Famílias',
        subtitle: 'A gratidão a quem caminhou ao nosso lado em cada etapa',
        content:
          '"O conhecimento é o único tesouro que cresce quando compartilhado." — Nosso muito obrigado!',
        bullets: [
          'Às mães, pais e familiares pelo suporte incondicional nos dias de cansaço',
          'Aos nossos instrutores pela paciência didática e dedicação incansável',
          'À comunidade de colegas pelo incentivo mútuo nos momentos mais desafiadores',
        ],
        layout: 'quote',
        bgGradient: 'from-amber-900 to-stone-950',
        textColor: '#ffffff',
        accentColor: '#f59e0b',
      },
      {
        id: 'form-4',
        title: 'Entrega Oficial dos Certificados',
        subtitle: 'O passaporte formal para o seu novo futuro profissional',
        content:
          'Certificados emitidos em conformidade com as diretrizes do MEC para cursos de qualificação profissional.',
        bullets: [
          'Chave de autenticação digital única e QR Code para comprovação eletrônica em currículos',
          'Carga horária e grade curricular discriminada no verso do documento',
          'Registro permanente no portal de egressos para consulta pública de empresas',
        ],
        layout: 'metrics',
        bgGradient: 'from-stone-950 to-amber-900',
        textColor: '#ffffff',
        accentColor: '#34d399',
      },
      {
        id: 'form-5',
        title: 'Voem Alto! O Futuro Pertence a Vocês',
        subtitle: 'Mensagem final de despedida e felicitações da coordenação',
        content:
          'O encerramento deste curso é apenas o início de uma trajetória brilhante que está por vir.',
        bullets: [
          'Mantenham sempre a curiosidade de aprender e a coragem de inovar',
          'As portas do Portal MudarCurso estarão sempre abertas para vocês',
          'Parabéns, formandos! Vocês venceram!',
        ],
        layout: 'conclusion',
        bgGradient: 'from-amber-950 to-stone-950',
        textColor: '#ffffff',
        accentColor: '#fbbf24',
      },
    ],
  },

  // 17. Manual Operacional POP & Segurança (NOVO)
  {
    id: 'deck-manual-pop',
    title: 'Manual de Procedimentos Operacionais Padrão (POP)',
    description:
      'Documento visual para padronização de processos de escritório, abertura e fechamento de unidade, segurança de dados e rotinas.',
    category: 'Operações',
    theme: {
      primary: '#0f766e',
      secondary: '#059669',
      bg: 'linear-gradient(135deg, #042f2e 0%, #064e3b 100%)',
      font: 'Inter, sans-serif',
    },
    slides: [
      {
        id: 'pop-1',
        title: 'Procedimento Operacional Padrão (POP)',
        subtitle: 'Manual de Rotinas Administrativas, Abertura & Segurança do Trabalho',
        content:
          'Documento normativo de cumprimento obrigatório por todos os colaboradores da unidade.',
        layout: 'title',
        bgGradient: 'from-emerald-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#34d399',
      },
      {
        id: 'pop-2',
        title: 'POP 01: Rotina Matinal de Abertura da Unidade',
        subtitle: 'Checklist obrigatório a ser executado 30 minutos antes do início das aulas',
        content:
          'Garantia de que o laboratório e a recepção estejam 100% preparados para receber os alunos.',
        bullets: [
          'Desativar alarme de segurança e ligar o sistema central de iluminação e ar-condicionado (23°C)',
          'Ligar o servidor central de rede e verificar a conexão de internet com ping para o gateway',
          'Ligar as 25 estações de computadores dos alunos e certificar que o Typing Lab está carregado',
        ],
        layout: 'content',
        bgGradient: 'from-slate-900 to-emerald-950',
        textColor: '#ffffff',
        accentColor: '#10b981',
      },
      {
        id: 'pop-3',
        title: 'POP 02: Segurança da Informação & LGPD',
        subtitle: 'Tratamento ético e sigiloso de cadastros de estudantes e contratos',
        content:
          'Proteção absoluta contra vazamento de dados pessoais ou perda de arquivos digitais.',
        bullets: [
          'Bloquear a tela do computador sempre que se ausentar da mesa de trabalho (Win + L)',
          'Nunca salvar senhas em arquivos de texto desprotegidos ou post-its visíveis na bancada',
          'Backups automáticos diários em nuvem sincronizados às 22h00',
        ],
        layout: 'split',
        bgGradient: 'from-emerald-950 to-slate-900',
        textColor: '#ffffff',
        accentColor: '#f59e0b',
      },
      {
        id: 'pop-4',
        title: 'POP 03: Protocolo para Queda de Energia ou Rede',
        subtitle: 'Plano de contingência imediata sem prejuízo pedagógico',
        content: 'Como agir com calma e eficiência em imprevistos técnicos durante as turmas.',
        bullets: [
          'Os servidores possuem autonomia de no-break por 45 minutos para encerramento seguro',
          'Ativar imediatamente o roteador de redundância 4G/5G para manter chamadas ativas',
          'Orientar os alunos a salvar rascunhos locais antes de qualquer reinício de máquina',
        ],
        layout: 'content',
        bgGradient: 'from-slate-950 to-emerald-900',
        textColor: '#ffffff',
        accentColor: '#f43f5e',
      },
      {
        id: 'pop-5',
        title: 'POP 04: Fechamento Noturno da Unidade',
        subtitle: 'Checklist final para encerramento do expediente às 21h30',
        content:
          'Responsabilidade compartilhada do instrutor da última turma e da equipe de recepção.',
        bullets: [
          'Executar desligamento remoto ordenado de todas as estações de alunos',
          'Conferir o fechamento de todas as janelas, portas e acionar o sistema de câmeras e alarme',
          'Registrar qualquer intercorrência no livro diário de ocorrências do portal',
        ],
        layout: 'conclusion',
        bgGradient: 'from-emerald-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#34d399',
      },
    ],
  },

  // 18. Apresentação para Captação de Recursos & Empréstimo Bancário (NOVO)
  {
    id: 'deck-captacao-bancaria',
    title: 'Dossiê Financeiro para Captação de Recursos & Crédito',
    description:
      'Apresentação institucional para gerentes de banco, cooperativas de crédito e investidores: saúde financeira, garantias e fluxo de caixa.',
    category: 'Negócios',
    theme: {
      primary: '#15803d',
      secondary: '#047857',
      bg: 'linear-gradient(135deg, #052e16 0%, #022c22 100%)',
      font: 'Inter, sans-serif',
    },
    slides: [
      {
        id: 'cred-1',
        title: 'Dossiê Financeiro & Solicitação de Linha de Crédito',
        subtitle: 'Expansão de Infraestrutura do Polo Educacional CtLabs 2026/2027',
        content: 'Apresentado ao Comitê de Crédito e Fomento do Banco Parceiro · Confidencial.',
        layout: 'title',
        bgGradient: 'from-green-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#4ade80',
      },
      {
        id: 'cred-2',
        title: 'Objetivo da Captação: Expansão Física',
        subtitle: 'Valor solicitado: R$ 350.000,00 amortizado em 48 parcelas',
        content:
          'Destinação integral para aquisição de novos equipamentos de informática e climatização do segundo andar.',
        bullets: [
          'R$ 180.000 para 30 estações de trabalho de alta performance (Intel Core i5 / 16GB)',
          'R$ 90.000 para modernização de redes elétricas estabilizadas, gerador solar e no-breaks',
          'R$ 80.000 para capital de giro e campanhas de lançamento da nova grade curricular',
        ],
        layout: 'split',
        bgGradient: 'from-slate-900 to-green-950',
        textColor: '#ffffff',
        accentColor: '#22c55e',
      },
      {
        id: 'cred-3',
        title: 'Demonstrativo de Resultados (DRE Histórico)',
        subtitle: 'Consistência de faturamento e margens saudáveis nos últimos 3 anos',
        content: 'Apresentamos lucro líquido sustentável com margem operacional média de 24.5%.',
        bullets: [
          'Receita Bruta 2024: R$ 820.000 · Margem Líquida: 22%',
          'Receita Bruta 2025: R$ 1.150.000 · Margem Líquida: 24%',
          'Receita Projetada 2026 (com expansão): R$ 1.680.000 · Margem Líquida: 27%',
        ],
        layout: 'metrics',
        bgGradient: 'from-green-900 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#facc15',
      },
      {
        id: 'cred-4',
        title: 'Garantias Reais & Capacidade de Pagamento',
        subtitle: 'Índice de cobertura do serviço da dívida (ICSD) de 3.8x',
        content:
          'O fluxo de caixa operacional cobre folgadamente as parcelas estimadas do financiamento.',
        bullets: [
          'Garantia real: Imóvel comercial próprio avaliado em R$ 920.000,00',
          'Recebíveis de cartão de crédito e boletos de mensalidades com histórico comprovado',
          'Adimplência histórica superior a 93% com baixíssimo índice de perdas financeiras',
        ],
        layout: 'content',
        bgGradient: 'from-slate-950 to-green-900',
        textColor: '#ffffff',
        accentColor: '#86efac',
      },
      {
        id: 'cred-5',
        title: 'Conclusão & Solicitação de Parecer',
        subtitle: 'Parceria sólida que gera empregos e desenvolvimento regional',
        content:
          'Estamos à inteira disposição para fornecimento de balancetes auditados e certidões negativas.',
        bullets: [
          'Certidões de regularidade fiscal e trabalhista anexadas ao processo',
          'Plano de negócio detalhado com cronograma de desembolso físico-financeiro',
          'Agradecemos a atenção do comitê de crédito e aguardamos o deferimento',
        ],
        layout: 'conclusion',
        bgGradient: 'from-green-950 to-slate-950',
        textColor: '#ffffff',
        accentColor: '#4ade80',
      },
    ],
  },
]
