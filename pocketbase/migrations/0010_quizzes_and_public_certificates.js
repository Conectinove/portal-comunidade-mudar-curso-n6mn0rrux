migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users')
    const userCollectionId = users.id

    // 1. Atualizar regras de RLS da coleção 'certificates' para permitir validação pública por código
    try {
      const certCol = app.findCollectionByNameOrId('certificates')
      certCol.listRule = '' // público para permitir consulta/validação pelo código
      certCol.viewRule = '' // público para permitir visualização pelo id/código
      app.save(certCol)
    } catch (e) {
      console.log('Aviso ao ajustar regras de certificados:', e)
    }

    // 2. Criar coleção 'quizzes'
    let quizzesCol
    try {
      quizzesCol = app.findCollectionByNameOrId('quizzes')
    } catch (_) {
      quizzesCol = new Collection({
        name: 'quizzes',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        fields: [
          { name: 'title', type: 'text', required: true, max: 200 },
          { name: 'description', type: 'text', max: 800 },
          {
            name: 'track',
            type: 'select',
            required: true,
            values: ['Português', 'Matemática', 'Redação', 'Informática', 'Metodologia & Rotina'],
            maxSelect: 1,
          },
          {
            name: 'difficulty',
            type: 'select',
            values: ['Iniciante', 'Intermediário', 'Avançado'],
            maxSelect: 1,
          },
          { name: 'duration_minutes', type: 'number', onlyInt: true, min: 1, max: 180 },
          { name: 'xp_per_question', type: 'number', onlyInt: true, min: 1, max: 100 },
          { name: 'bonus_perfect_xp', type: 'number', onlyInt: true, min: 0, max: 500 },
          { name: 'published', type: 'bool' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_quizzes_track ON quizzes (track)',
          'CREATE INDEX idx_quizzes_published ON quizzes (published)',
        ],
      })
      app.save(quizzesCol)
    }

    const quizzesCollectionId = quizzesCol.id

    // 3. Criar coleção 'quiz_questions'
    let questionsCol
    try {
      questionsCol = app.findCollectionByNameOrId('quiz_questions')
    } catch (_) {
      questionsCol = new Collection({
        name: 'quiz_questions',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        fields: [
          {
            name: 'quiz',
            type: 'relation',
            required: true,
            collectionId: quizzesCollectionId,
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'statement', type: 'text', required: true, max: 2000 },
          { name: 'options', type: 'json', required: true }, // array de strings [{ id: 'a', text: '...' }]
          { name: 'correct_option', type: 'text', required: true, max: 10 }, // 'a', 'b', 'c', 'd'
          { name: 'explanation', type: 'text', max: 2000 },
          { name: 'order', type: 'number', onlyInt: true, min: 1 },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE INDEX idx_quiz_questions_quiz_order ON quiz_questions (quiz, "order")'],
      })
      app.save(questionsCol)
    }

    // 4. Criar coleção 'quiz_attempts'
    let attemptsCol
    try {
      attemptsCol = app.findCollectionByNameOrId('quiz_attempts')
    } catch (_) {
      attemptsCol = new Collection({
        name: 'quiz_attempts',
        type: 'base',
        listRule:
          "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin')",
        viewRule:
          "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin')",
        createRule: "@request.auth.id != '' && user = @request.auth.id",
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: userCollectionId,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'quiz',
            type: 'relation',
            required: true,
            collectionId: quizzesCollectionId,
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'score', type: 'number', required: true, onlyInt: true, min: 0 },
          { name: 'total_questions', type: 'number', required: true, onlyInt: true, min: 1 },
          { name: 'percentage', type: 'number', required: true, min: 0, max: 100 },
          { name: 'xp_earned', type: 'number', required: true, onlyInt: true, min: 0 },
          { name: 'is_first_attempt', type: 'bool' },
          { name: 'answers', type: 'json' }, // { [questionId]: chosenOption }
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_quiz_attempts_user_quiz ON quiz_attempts (user, quiz)',
          'CREATE INDEX idx_quiz_attempts_percentage ON quiz_attempts (percentage DESC)',
        ],
      })
      app.save(attemptsCol)
    }

    // 5. Popular quizzes e questões de exemplo (1 por trilha, 5 questões cada)
    const seedQuizzes = [
      {
        track: 'Português',
        title: 'Simulado de Português: Concordância, Crase e Interpretação',
        description:
          'Teste seus conhecimentos em gramática aplicada, uso da crase e coerência textual para concursos e vestibulares.',
        difficulty: 'Intermediário',
        duration_minutes: 20,
        xp_per_question: 10,
        bonus_perfect_xp: 25,
        questions: [
          {
            statement:
              'Assinale a alternativa em que o uso do acento indicativo de crase é OBRIGATÓRIO:',
            options: [
              { id: 'a', text: 'Entregamos o cronograma à coordenadora do curso ontem à tarde.' },
              { id: 'b', text: 'Os alunos começaram a estudar com dedicação desde segunda.' },
              { id: 'c', text: 'Fomos a pé até a biblioteca da faculdade.' },
              { id: 'd', text: 'Ele redigiu a redação a lápis para evitar rasuras.' },
            ],
            correct_option: 'a',
            explanation:
              'O verbo "entregar" rege a preposição "a" (quem entrega, entrega algo a alguém), e "coordenadora" é substantivo feminino com artigo "a". A fusão a + a resulta em crase obrigatória.',
          },
          {
            statement: 'Em relação à concordância verbal, assinale a opção correta:',
            options: [
              { id: 'a', text: 'Haviam muitos alunos na sala de aula durante a revisão.' },
              { id: 'b', text: 'Faz três meses que iniciei minha preparação no Planner 360.' },
              { id: 'c', text: 'Devem haver soluções mais rápidas para a organização.' },
              { id: 'd', text: 'Tratam-se de questões prioritárias para a transição de carreira.' },
            ],
            correct_option: 'b',
            explanation:
              'O verbo "fazer", quando indica tempo decorrido, é impessoal e fica na 3ª pessoa do singular: "Faz três meses". Já "haver" no sentido de existir também não flexiona para o plural.',
          },
          {
            statement: 'Identifique a oração com pontuação adequada conforme a norma culta:',
            options: [
              { id: 'a', text: 'O candidato após revisar o edital, iniciou os simulados.' },
              { id: 'b', text: 'O candidato, após revisar o edital iniciou os simulados.' },
              { id: 'c', text: 'O candidato, após revisar o edital, iniciou os simulados.' },
              { id: 'd', text: 'O candidato após revisar o edital iniciou, os simulados.' },
            ],
            correct_option: 'c',
            explanation:
              'A oração adverbial intercalada ("após revisar o edital") deve vir isolada por duas vírgulas quando separa o sujeito do verbo principal.',
          },
          {
            statement:
              'Qual das alternativas apresenta uma figura de linguagem classificada como METÁFORA?',
            options: [
              { id: 'a', text: 'O tempo é um rio veloz que não retrocede.' },
              { id: 'b', text: 'Li Machado de Assis durante todo o final de semana.' },
              { id: 'c', text: 'O rugido do trovão estremeceu as janelas.' },
              { id: 'd', text: 'Ele partiu desta para uma vida melhor.' },
            ],
            correct_option: 'a',
            explanation:
              '"O tempo é um rio veloz" é uma metáfora pura — comparação implícita sem conectivo comparativo direto ("como", "tal qual").',
          },
          {
            statement:
              'Assinale o termo que funciona como objeto direto na frase: "O estudante concluiu todas as metas do mês."',
            options: [
              { id: 'a', text: 'O estudante' },
              { id: 'b', text: 'todas as metas do mês' },
              { id: 'c', text: 'concluiu' },
              { id: 'd', text: 'do mês' },
            ],
            correct_option: 'b',
            explanation:
              'O verbo "concluiu" é transitivo direto: quem conclui, conclui algo ("todas as metas do mês" completa o sentido sem preposição obrigatória).',
          },
        ],
      },
      {
        track: 'Matemática',
        title: 'Simulado de Matemática: Porcentagem, Razão e Geometria',
        description:
          'Domine raciocínio quantitativo, regra de três, cálculo percentual e análise geométrica prática.',
        difficulty: 'Intermediário',
        duration_minutes: 25,
        xp_per_question: 10,
        bonus_perfect_xp: 25,
        questions: [
          {
            statement:
              'Um estudante tinha a meta de estudar 40 horas no mês e conseguiu cumprir 32 horas. Qual foi o percentual de cumprimento da meta?',
            options: [
              { id: 'a', text: '75%' },
              { id: 'b', text: '80%' },
              { id: 'c', text: '85%' },
              { id: 'd', text: '90%' },
            ],
            correct_option: 'b',
            explanation: '32 / 40 = 0,80 = 80%. O estudante cumpriu 80% da sua meta planejada.',
          },
          {
            statement:
              'Se 3 estudantes resolvem 15 questões de simulado em 30 minutos, quantas questões 6 estudantes resolverão em 60 minutos no mesmo ritmo?',
            options: [
              { id: 'a', text: '30 questões' },
              { id: 'b', text: '45 questões' },
              { id: 'c', text: '60 questões' },
              { id: 'd', text: '90 questões' },
            ],
            correct_option: 'c',
            explanation:
              'Dobrando o número de estudantes (3 -> 6) a produção dobra (15 -> 30). Dobrando o tempo (30 -> 60 min), a produção dobra novamente (30 -> 60 questões).',
          },
          {
            statement:
              'Um retângulo tem comprimento de 12 metros e largura de 5 metros. Qual é o comprimento de sua diagonal?',
            options: [
              { id: 'a', text: '13 metros' },
              { id: 'b', text: '15 metros' },
              { id: 'c', text: '17 metros' },
              { id: 'd', text: '10 metros' },
            ],
            correct_option: 'a',
            explanation:
              'Pelo Teorema de Pitágoras: d² = 12² + 5² = 144 + 25 = 169 -> d = √169 = 13 metros.',
          },
          {
            statement:
              'Após um desconto de 15%, um curso preparatório passou a custar R$ 340,00. Qual era o valor original antes do desconto?',
            options: [
              { id: 'a', text: 'R$ 380,00' },
              { id: 'b', text: 'R$ 391,00' },
              { id: 'c', text: 'R$ 400,00' },
              { id: 'd', text: 'R$ 420,00' },
            ],
            correct_option: 'c',
            explanation:
              'Com 15% de desconto, o valor atual representa 85% do original (0,85x = 340). Logo, x = 340 / 0,85 = R$ 400,00.',
          },
          {
            statement:
              'A média aritmética das notas de 4 simulados de um candidato foi 7,5. Se nas três primeiras ele tirou 7, 8 e 6, qual foi a nota do quarto simulado?',
            options: [
              { id: 'a', text: '8,0' },
              { id: 'b', text: '8,5' },
              { id: 'c', text: '9,0' },
              { id: 'd', text: '9,5' },
            ],
            correct_option: 'c',
            explanation:
              'Soma total necessária = 4 * 7,5 = 30. A soma das três primeiras é 7 + 8 + 6 = 21. Logo, a 4ª nota é 30 - 21 = 9,0.',
          },
        ],
      },
      {
        track: 'Redação',
        title: 'Simulado de Redação: Estrutura Dissertativa e Repertório',
        description:
          'Avalie seu domínio da tese, operadores argumentativos, conectivos e proposta de intervenção padrão Enem.',
        difficulty: 'Avançado',
        duration_minutes: 20,
        xp_per_question: 10,
        bonus_perfect_xp: 25,
        questions: [
          {
            statement:
              'Qual dos seguintes conectivos expressa ideia de conformidade ao introduzir repertório sociocultural?',
            options: [
              { id: 'a', text: 'Consoante o pensamento de Zygmunt Bauman...' },
              { id: 'b', text: 'Porquanto a sociedade evolui...' },
              { id: 'c', text: 'Contanto que haja mobilização social...' },
              { id: 'd', text: 'Não obstante os esforços governamentais...' },
            ],
            correct_option: 'a',
            explanation:
              '"Consoante", assim como "segundo" e "conforme", introduz oração subordinada adverbial conformativa, ideal para ancorar repertórios teóricos.',
          },
          {
            statement:
              'Na estrutura da dissertação-argumentativa, a tese central deve estar preferencialmente localizada:',
            options: [
              { id: 'a', text: 'Apenas no último parágrafo, junto à conclusão.' },
              { id: 'b', text: 'No parágrafo de introdução, guiando o projeto de texto.' },
              { id: 'c', text: 'Exclusivamente no segundo desenvolvimento.' },
              { id: 'd', text: 'No título da redação, sendo dispensável no corpo do texto.' },
            ],
            correct_option: 'b',
            explanation:
              'A tese deve ser explícita já na introdução, demonstrando planejamento e projeto de texto coerente para que os desenvolvimentos sustentem esse posicionamento.',
          },
          {
            statement:
              'No modelo Enem de redação, uma proposta de intervenção completa exige cinco elementos fundamentais. Quais são eles?',
            options: [
              { id: 'a', text: 'Agente, ação, meio/modo, efeito e detalhamento.' },
              { id: 'b', text: 'Introdução, desenvolvimento, tese, clímax e desfecho.' },
              { id: 'c', text: 'Agente, citação, metáfora, causa e consequência.' },
              { id: 'd', text: 'Governo, leis, punição, tempo e justificativa.' },
            ],
            correct_option: 'a',
            explanation:
              'A Competência 5 avalia: quem fará (agente), o que fará (ação), como fará (modo/meio), para que fará (efeito) e o desdobramento explicativo (detalhamento de um dos elementos).',
          },
          {
            statement:
              'Assinale a alternativa que apresenta um desvio de coesão referencial por ambiguidade:',
            options: [
              { id: 'a', text: 'O professor conversou com o aluno sobre suas notas na prova.' },
              {
                id: 'b',
                text: 'O professor dialogou com o estudante a respeito do rendimento deste.',
              },
              { id: 'c', text: 'O estudante consultou o docente sobre o próprio desempenho.' },
              { id: 'd', text: 'Ao término da aula, ambos analisaram o simulado com calma.' },
            ],
            correct_option: 'a',
            explanation:
              'Na frase "suas notas", o pronome possessivo "suas" gera ambiguidade sintática: as notas eram do professor ou do aluno? O uso de "deste" ou reescrita desfaz o vício.',
          },
          {
            statement:
              'O conceito sociológico de "Cidadania de Papel" é frequentemente atribuído à obra de qual autor brasileiro?',
            options: [
              { id: 'a', text: 'Gilberto Dimenstein' },
              { id: 'b', text: 'Sérgio Buarque de Holanda' },
              { id: 'c', text: 'Darcy Ribeiro' },
              { id: 'd', text: 'Paulo Freire' },
            ],
            correct_option: 'a',
            explanation:
              'Gilberto Dimenstein, em "O Cidadão de Papel", discute como os direitos garantidos na Constituição muitas vezes não se materializam na vida prática de grande parte dos cidadãos.',
          },
        ],
      },
      {
        track: 'Informática',
        title: 'Simulado de Informática: Segurança, Planilhas e Conceitos Web',
        description:
          'Questões essenciais sobre fórmulas de planilhas, atalhos, navegação segura e computação em nuvem.',
        difficulty: 'Iniciante',
        duration_minutes: 15,
        xp_per_question: 10,
        bonus_perfect_xp: 25,
        questions: [
          {
            statement:
              'Em softwares de planilhas (como Excel e Google Sheets), qual função calcula a média aritmética de um intervalo?',
            options: [
              { id: 'a', text: '=MEDIAN(A1:A10)' },
              { id: 'b', text: '=MEDIA(A1:A10)' },
              { id: 'c', text: '=CALCULAR.MEDIA(A1:A10)' },
              { id: 'd', text: '=SOMAMEDIA(A1:A10)' },
            ],
            correct_option: 'b',
            explanation:
              'Em português, a função padrão é =MEDIA(intervalo). No Excel em inglês corresponde a =AVERAGE().',
          },
          {
            statement:
              'O ataque cibernético baseado em engenharia social que tenta enganar usuários com emails ou sites fraudulentos para roubar senhas chama-se:',
            options: [
              { id: 'a', text: 'Ransomware' },
              { id: 'b', text: 'Phishing' },
              { id: 'c', text: 'DDoS' },
              { id: 'd', text: 'Spyware' },
            ],
            correct_option: 'b',
            explanation:
              'Phishing é a técnica em que o invasor "pesca" dados sensíveis da vítima simulando comunicações confiáveis de bancos ou instituições.',
          },
          {
            statement:
              'Qual protocolo de rede garante que a transmissão entre o navegador e o servidor seja criptografada?',
            options: [
              { id: 'a', text: 'HTTP' },
              { id: 'b', text: 'FTP' },
              { id: 'c', text: 'HTTPS' },
              { id: 'd', text: 'SMTP' },
            ],
            correct_option: 'c',
            explanation:
              'HTTPS (Hypertext Transfer Protocol Secure) utiliza criptografia SSL/TLS para assegurar integridade e privacidade nas conexões web.',
          },
          {
            statement:
              'Em sistemas operacionais Windows, qual atalho de teclado é utilizado para alternar rapidamente entre janelas abertas?',
            options: [
              { id: 'a', text: 'Alt + Tab' },
              { id: 'b', text: 'Ctrl + Esc' },
              { id: 'c', text: 'Shift + F4' },
              { id: 'd', text: 'Windows + L' },
            ],
            correct_option: 'a',
            explanation: 'Alt + Tab é o atalho universal de alternância entre aplicações ativas.',
          },
          {
            statement:
              'Qual das alternativas descreve corretamente o conceito de "Computação em Nuvem" (Cloud Computing)?',
            options: [
              {
                id: 'a',
                text: 'Armazenamento de dados exclusivamente em discos rígidos locais desconectados.',
              },
              {
                id: 'b',
                text: 'Disponibilização sob demanda de recursos de TI (servidores, banco de dados, storage) via internet.',
              },
              {
                id: 'c',
                text: 'Protocolo de internet para acelerar conexões cabeadas residenciais.',
              },
              { id: 'd', text: 'Dispositivo físico portátil de backup.' },
            ],
            correct_option: 'b',
            explanation:
              'A nuvem oferece poder computacional, dados e serviços acessíveis pela internet sem necessidade de gerenciar hardware localmente.',
          },
        ],
      },
      {
        track: 'Metodologia & Rotina',
        title: 'Simulado de Metodologia & Planner 360: Foco e Hábitos',
        description:
          'Técnicas de estudo ativo, repetição espaçada, organização do tempo e princípios do Planner 360.',
        difficulty: 'Iniciante',
        duration_minutes: 15,
        xp_per_question: 10,
        bonus_perfect_xp: 25,
        questions: [
          {
            statement:
              'Na Técnica Pomodoro clássica, qual é a divisão padrão de tempo recomendada?',
            options: [
              { id: 'a', text: '50 minutos de estudo e 10 minutos de pausa' },
              { id: 'b', text: '25 minutos de foco total e 5 minutos de pausa' },
              { id: 'c', text: '90 minutos de foco e 30 minutos de descanso' },
              { id: 'd', text: '15 minutos de leitura e 15 minutos de exercício' },
            ],
            correct_option: 'b',
            explanation:
              'O método clássico criado por Francesco Cirillo preconiza blocos de 25 minutos de concentração absoluta seguidos de 5 minutos de descanso.',
          },
          {
            statement:
              'A Curva do Esquecimento, mapeada por Hermann Ebbinghaus, é combatida principalmente por meio de:',
            options: [
              { id: 'a', text: 'Leitura passiva repetida no mesmo dia.' },
              { id: 'b', text: 'Revisões ativas espaçadas ao longo do tempo (Spaced Repetition).' },
              { id: 'c', text: 'Grifar textos inteiros com marcadores fluorescentes.' },
              { id: 'd', text: 'Madrugadas consecutivas de estudo antes da prova.' },
            ],
            correct_option: 'b',
            explanation:
              'Revisões espaçadas no tempo reativam a memória de longo prazo, reduzindo drasticamente a taxa de esquecimento progressivo.',
          },
          {
            statement:
              'No Planner 360, a estratégia de "Definir 3 Prioridades do Dia" serve essencialmente para:',
            options: [
              {
                id: 'a',
                text: 'Evitar a sobrecarga cognitiva e garantir que o essencial seja executado.',
              },
              { id: 'b', text: 'Proibir qualquer outra tarefa mesmo se sobrar tempo.' },
              { id: 'c', text: 'Eliminar a necessidade de fazer pausas no estudo.' },
              { id: 'd', text: 'Substituir os simulados do fim de semana.' },
            ],
            correct_option: 'a',
            explanation:
              'Focar em três tarefas cruciais combate o efeito de lista infinita e previne a procrastinação por excesso de demandas diárias.',
          },
          {
            statement: 'Qual das seguintes práticas é um exemplo legítimo de ESTUDO ATIVO?',
            options: [
              { id: 'a', text: 'Assistir a uma videoaula deitado sem anotar nada.' },
              {
                id: 'b',
                text: 'Resolver questões de provas anteriores e elaborar flashcards com as dúvidas.',
              },
              { id: 'c', text: 'Reler a mesma página do livro 4 vezes seguidas.' },
              { id: 'd', text: 'Ouvir um podcast enquanto navega em redes sociais.' },
            ],
            correct_option: 'b',
            explanation:
              'O estudo ativo envolve esforço de recuperação de memória (retrieval practice), aplicação prática e autoexplicação, gerando retenção superior.',
          },
          {
            statement:
              'Segundo a psicologia comportamental de formação de hábitos (James Clear, Charles Duhigg), o ciclo do hábito é formado por:',
            options: [
              { id: 'a', text: 'Desejo, culpa e desistência.' },
              { id: 'b', text: 'Deixa (estímulo), rotina e recompensa.' },
              { id: 'c', text: 'Cobrança externa, prazo e punição.' },
              { id: 'd', text: 'Planejamento, perfeccionismo e cobrança.' },
            ],
            correct_option: 'b',
            explanation:
              'O loop do hábito consiste em deixa (gatilho), rotina (comportamento executado) e recompensa (estímulo positivo que fixa o padrão neuronal).',
          },
        ],
      },
    ]

    for (const quizData of seedQuizzes) {
      let existingQuiz = null
      try {
        existingQuiz = app.findFirstRecordByData('quizzes', 'track', quizData.track)
      } catch (_) {}

      let quizRecord = existingQuiz
      if (!quizRecord) {
        quizRecord = new Record(quizzesCol)
        quizRecord.set('track', quizData.track)
        quizRecord.set('title', quizData.title)
        quizRecord.set('description', quizData.description)
        quizRecord.set('difficulty', quizData.difficulty)
        quizRecord.set('duration_minutes', quizData.duration_minutes)
        quizRecord.set('xp_per_question', quizData.xp_per_question)
        quizRecord.set('bonus_perfect_xp', quizData.bonus_perfect_xp)
        quizRecord.set('published', true)
        app.save(quizRecord)
      }

      // Popular questões deste quiz se ainda não existirem
      const existingQuestions = app.findRecordsByFilter(
        'quiz_questions',
        'quiz = "' + quizRecord.id + '"',
        'order',
        10,
        0,
      )

      if (existingQuestions.length === 0) {
        quizData.questions.forEach((q, idx) => {
          const qRecord = new Record(questionsCol)
          qRecord.set('quiz', quizRecord.id)
          qRecord.set('statement', q.statement)
          qRecord.set('options', q.options)
          qRecord.set('correct_option', q.correct_option)
          qRecord.set('explanation', q.explanation)
          qRecord.set('order', idx + 1)
          app.save(qRecord)
        })
      }
    }

    // 6. Seed de uma tentativa prévia e de um certificado de teste para o usuário demo ronaldoconectinove@gmail.com
    try {
      const demoUser = app.findAuthRecordByEmail('users', 'ronaldoconectinove@gmail.com')
      const demoQuiz = app.findFirstRecordByData('quizzes', 'track', 'Português')

      const existingAttempts = app.findRecordsByFilter(
        'quiz_attempts',
        'user = "' + demoUser.id + '" && quiz = "' + demoQuiz.id + '"',
        'created',
        1,
        0,
      )

      if (existingAttempts.length === 0) {
        const attempt = new Record(attemptsCol)
        attempt.set('user', demoUser.id)
        attempt.set('quiz', demoQuiz.id)
        attempt.set('score', 4)
        attempt.set('total_questions', 5)
        attempt.set('percentage', 80)
        attempt.set('xp_earned', 40)
        attempt.set('is_first_attempt', true)
        attempt.set('answers', { q1: 'a', q2: 'b', q3: 'c', q4: 'a', q5: 'a' })
        app.save(attempt)
      }

      // Seed de certificado de teste se não houver
      const existingCerts = app.findRecordsByFilter(
        'certificates',
        'user = "' + demoUser.id + '"',
        'created',
        1,
        0,
      )

      if (existingCerts.length === 0) {
        const certCol = app.findCollectionByNameOrId('certificates')
        const cert = new Record(certCol)
        cert.set('user', demoUser.id)
        cert.set('track', 'Metodologia & Rotina')
        cert.set('user_name', demoUser.getString('name') || 'Ronaldo')
        cert.set('duration_hours', 12)
        cert.set('issued_at', new Date().toISOString())
        cert.set('code', 'MC-MET-DEMO89')
        cert.set('lessons_count', 8)
        app.save(cert)
      }
    } catch (_) {}
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('quiz_attempts'))
    } catch (_) {}
    try {
      app.delete(app.findCollectionByNameOrId('quiz_questions'))
    } catch (_) {}
    try {
      app.delete(app.findCollectionByNameOrId('quizzes'))
    } catch (_) {}

    // Restaurar RLS de certificados
    try {
      const certCol = app.findCollectionByNameOrId('certificates')
      certCol.listRule =
        "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin')"
      certCol.viewRule =
        "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin')"
      app.save(certCol)
    } catch (_) {}
  },
)
