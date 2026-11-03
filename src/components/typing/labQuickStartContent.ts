// src/components/typing/labQuickStartContent.ts
// Conteúdo pedagógico das 4 lições do bloco "Início Rápido" do Typing Lab CtLabs.

export interface FlashCardData {
  front: string
  back: string
  image?: string
}
export interface AccordionItemData {
  title: string
  body: string
}
export interface TabItemData {
  label: string
  body: string
}
export interface CarouselSlideData {
  title: string
  text: string
  image?: string
}

export type LessonBlock =
  | { type: 'text'; title?: string; body: string }
  | { type: 'flashcards'; title: string; cards: FlashCardData[] }
  | { type: 'accordion'; title: string; items: AccordionItemData[] }
  | { type: 'tabs'; title: string; tabs: TabItemData[] }
  | { type: 'carousel'; title: string; slides: CarouselSlideData[] }
  | {
      type: 'checkpoint'
      title: string
      question: string
      options: string[]
      correct: number
      explanation: string
    }

export interface QuickStartLesson {
  id: string
  title: string
  subtitle: string
  blocks: LessonBlock[]
}

export interface QuickStartQuestion {
  question: string
  options: string[]
  correct: number
  explanation: string
}

export const QUICK_START_LESSONS: QuickStartLesson[] = [
  {
    id: 'elementos-interativos',
    title: 'Elementos Interativos',
    subtitle: 'Flash cards, acordeom, abas e carrossel: navegue e aprenda na prática',
    blocks: [
      {
        type: 'text',
        body: 'Estes elementos aparecem nas aulas do Lab e em todo o portal. Interaja com cada um abaixo — o flash card vira com clique, Espaço ou Enter.',
      },
      {
        type: 'flashcards',
        title: 'Flash cards (clique, Espaço ou Enter para virar)',
        cards: [
          {
            front: 'O que mede o WPM?',
            back: 'Palavras por minuto: a velocidade da sua digitação.',
          },
          {
            front: 'O que é precisão?',
            back: 'O percentual de caracteres digitados corretamente.',
          },
          {
            front: 'Frente com imagem',
            back: 'Este verso explica: imagens também viram o card!',
            image: 'https://img.usecurling.com/p/480/240?q=keyboard',
          },
        ],
      },
      {
        type: 'accordion',
        title: 'Acordeom (clique para abrir e fechar)',
        items: [
          {
            title: 'Como o Lab mede minha evolução?',
            body: 'Cada sessão grava WPM, precisão, erros e a timeline de velocidade no histórico de tentativas.',
          },
          {
            title: 'O que é a ofensiva (streak)?',
            body: 'Dias consecutivos com pelo menos uma sessão concluída. Pratique todos os dias para mantê-la.',
          },
          {
            title: 'Posso refazer uma lição?',
            body: 'Sim. A avaliação aceita tentativas ilimitadas — ao reenviar, as respostas anteriores são descartadas.',
          },
        ],
      },
      {
        type: 'tabs',
        title: 'Abas (clique para alternar)',
        tabs: [
          {
            label: 'Velocidade',
            body: 'O WPM é calculado em tempo real enquanto você digita, com pico e média por sessão.',
          },
          {
            label: 'Precisão',
            body: 'A precisão compara cada caractere digitado com o texto de referência, letra por letra.',
          },
          {
            label: 'XP',
            body: 'Cada sessão concluída credita XP, sobe seu nível e alimenta o ranking da turma.',
          },
        ],
      },
      {
        type: 'carousel',
        title: 'Carrossel (navegue com as setas ‹ ›)',
        slides: [
          {
            title: 'Passo 1',
            text: 'Escolha um texto ou programa de treino na lista de materiais.',
            image: 'https://img.usecurling.com/p/480/240?q=computer',
          },
          {
            title: 'Passo 2',
            text: 'Digite acompanhando o teclado virtual ABNT2 ou US.',
            image: 'https://img.usecurling.com/p/480/240?q=laptop',
          },
          {
            title: 'Passo 3',
            text: 'Veja o resultado final: WPM, precisão e histórico sincronizado.',
            image: 'https://img.usecurling.com/p/480/240?q=chart',
          },
        ],
      },
      {
        type: 'checkpoint',
        title: 'Checkpoint da lição',
        question: 'Qual combinação de teclas também vira um flash card?',
        options: ['Espaço ou Enter', 'Esc ou Tab', 'Ctrl ou Alt'],
        correct: 0,
        explanation: 'Além do clique, Espaço e Enter viram o flash card quando ele está em foco.',
      },
    ],
  },
  {
    id: 'embeds',
    title: 'Embeds',
    subtitle: 'Como vídeos, mapas e páginas externas aparecem dentro das aulas',
    blocks: [
      {
        type: 'text',
        body: 'Aulas do Lab e do portal podem embutir conteúdo externo: vídeos, formulários e páginas. O embed é carregado com segurança e nunca quebra o layout da lição.',
      },
      {
        type: 'flashcards',
        title: 'Flash cards sobre embeds',
        cards: [
          {
            front: 'O que é um embed?',
            back: 'Um conteúdo externo (vídeo, mapa, formulário) exibido dentro da própria aula.',
          },
          {
            front: 'Posso abrir em tela cheia?',
            back: 'Sim — a maioria dos embeds tem botão de tela cheia no próprio player.',
          },
        ],
      },
      {
        type: 'accordion',
        title: 'Boas práticas de embed',
        items: [
          {
            title: 'Vídeo não carrega. E agora?',
            body: 'Verifique sua conexão e recarregue a lição. Embeds dependem do serviço de origem.',
          },
          {
            title: 'O embed conta como presença?',
            body: 'A presença é registrada pela conclusão da lição, não pelo tempo de exibição do embed.',
          },
        ],
      },
      {
        type: 'checkpoint',
        title: 'Checkpoint da lição',
        question: 'Um embed é…',
        options: [
          'Um anúncio fixo',
          'Conteúdo externo exibido dentro da aula',
          'Um download obrigatório',
        ],
        correct: 1,
        explanation: 'Embed = conteúdo de outro serviço renderizado dentro da página da aula.',
      },
    ],
  },
  {
    id: 'assistente-ia',
    title: 'Assistente de IA',
    subtitle: 'Use a IA do portal para destravar dúvidas e receber orientação de estudo',
    blocks: [
      {
        type: 'text',
        body: 'O assistente de IA (Donna) responde dúvidas sobre digitação, cursos e rotina de estudo. Ele está disponível no canto do portal e nas aulas do Lab.',
      },
      {
        type: 'tabs',
        title: 'O que pedir para a IA',
        tabs: [
          {
            label: 'Dúvidas',
            body: '“Como melhorar minha precisão acima de 95%?” — a IA sugere exercícios do próprio Lab.',
          },
          {
            label: 'Plano',
            body: '“Monte um plano de 30 dias para chegar a 60 WPM” — gere metas e siga no curso 30 dias.',
          },
          {
            label: 'Revisão',
            body: 'Peça um resumo do seu desempenho recente com base nas últimas sessões.',
          },
        ],
      },
      {
        type: 'flashcards',
        title: 'Flash cards de IA',
        cards: [
          {
            front: 'A IA substitui o professor?',
            back: 'Não. Ela acelera dúvidas do dia a dia; o acompanhamento pedagógico segue humano.',
          },
        ],
      },
      {
        type: 'checkpoint',
        title: 'Checkpoint da lição',
        question: 'Para que serve o assistente de IA no Lab?',
        options: [
          'Digitar por você',
          'Responder dúvidas e orientar o estudo',
          'Bloquear o acesso ao lab',
        ],
        correct: 1,
        explanation: 'A IA orienta e explica — a prática de digitação continua sendo sua.',
      },
    ],
  },
  {
    id: 'gerar-materia',
    title: 'Gerar matéria do curso',
    subtitle: 'Use o gerador IA do Editor Avançado para criar textos e aulas do curso',
    blocks: [
      {
        type: 'text',
        body: 'Professores e Admin Masters geram matérias e aulas completas com IA pelo Editor Avançado (botão “Plano IA” no topo deste laboratório). O conteúdo gerado entra na biblioteca de materiais do lab.',
      },
      {
        type: 'accordion',
        title: 'Fluxo de geração',
        items: [
          {
            title: '1. Abra o Editor Avançado',
            body: 'No cabeçalho do Lab, o card “Plano IA” abre o fluxo de geração com IA já existente no laboratório.',
          },
          {
            title: '2. Descreva o objetivo',
            body: 'Informe tema, nível e tamanho do texto. A IA gera a matéria pronta para revisão.',
          },
          {
            title: '3. Salve como material',
            body: 'O texto revisado vira material de prática disponível para toda a turma.',
          },
        ],
      },
      {
        type: 'carousel',
        title: 'Exemplos de matérias geradas',
        slides: [
          {
            title: 'Manifesto & Movimento',
            text: 'Textos motivacionais curtos para aquecer os dedos no início do treino.',
            image: 'https://img.usecurling.com/p/480/240?q=writing',
          },
          {
            title: 'Redação & Notas',
            text: 'Parágrafos longos para treinar ritmo e pontuação.',
            image: 'https://img.usecurling.com/p/480/240?q=notebook',
          },
        ],
      },
      {
        type: 'checkpoint',
        title: 'Checkpoint da lição',
        question: 'Onde o professor gera matéria com IA?',
        options: ['No card “Plano IA” do cabeçalho', 'No ranking de WPM', 'Na troca de cor do lab'],
        correct: 0,
        explanation: 'O card “Plano IA” abre o gerador IA já existente no Editor Avançado do lab.',
      },
    ],
  },
]

export const QUICK_START_QUESTIONS: QuickStartQuestion[] = [
  {
    question: '1. Quais teclas viram um flash card além do clique?',
    options: ['Espaço ou Enter', 'Esc ou Tab', 'Shift ou Ctrl', 'F1 ou F2'],
    correct: 0,
    explanation: 'Com o flash card em foco, Espaço ou Enter viram o card — igual ao clique.',
  },
  {
    question: '2. Como funciona a avaliação rápida deste bloco?',
    options: [
      '2 perguntas, aprovação com 50%',
      '4 perguntas, aprovação com 70%',
      '1 pergunta, sem gabarito',
      '10 perguntas, aprovação com 100%',
    ],
    correct: 1,
    explanation:
      'São 4 perguntas e a aprovação exige 70% (3 acertos). As tentativas são ilimitadas.',
  },
  {
    question: '3. O que o botão “Marcar como concluída” faz?',
    options: [
      'Apaga seu histórico de tentativas',
      'Salva o progresso da lição por usuário e por curso no banco',
      'Reinicia o cronômetro de digitação',
      'Envia um e-mail para o professor',
    ],
    correct: 1,
    explanation:
      'O progresso é persistido no banco (coleção lab_quick_start_progress) por usuário e por curso.',
  },
  {
    question: '4. Ao refazer a avaliação depois de errar, o que acontece?',
    options: [
      'As respostas anteriores são mantidas',
      'A nota anterior é somada à nova',
      'As respostas anteriores são descartadas e você recomeça',
      'O Lab bloqueia novas tentativas',
    ],
    correct: 2,
    explanation:
      'Cada nova tentativa descarta as respostas anteriores — tentativas ilimitadas, sempre do zero.',
  },
]

export const QUICK_START_PASS_PCT = 70
