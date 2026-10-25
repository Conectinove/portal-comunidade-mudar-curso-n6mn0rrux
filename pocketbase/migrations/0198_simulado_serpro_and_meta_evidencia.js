migrate(
  (app) => {
    const quizzesCol = app.findCollectionByNameOrId('quizzes')
    const questionsCol = app.findCollectionByNameOrId('quiz_questions')

    // ==========================================
    // 1. SIMULADO REAL SERPRÓ
    // ID gerado pelo PocketBase ou fixo com 15 chars alfanuméricos
    // ==========================================
    let serproQuiz = null
    try {
      serproQuiz = app.findRecordById('quizzes', 'c7rspzcwserpro1')
    } catch (_) {
      try {
        serproQuiz = app.findFirstRecordByData(
          'quizzes',
          'title',
          'Simulado Oficial SERPRÓ: Conhecimentos Básicos (Língua Portuguesa e TI)',
        )
      } catch (_) {}
    }

    if (!serproQuiz) {
      serproQuiz = new Record(quizzesCol)
      serproQuiz.set('id', 'c7rspzcwserpro1')
    }

    serproQuiz.set('track', 'Informática')
    serproQuiz.set(
      'title',
      'Simulado Oficial SERPRÓ: Conhecimentos Básicos (Língua Portuguesa e TI)',
    )
    serproQuiz.set(
      'description',
      'Simulado real da trilha preparatória SERPRÓ (nível médio/técnico). Abrange compreensão textual, norma culta, redes de computadores, arquitetura cloud, segurança da informação, LGPD e banco de dados.',
    )
    serproQuiz.set('difficulty', 'Intermediário')
    serproQuiz.set('duration_minutes', 30)
    serproQuiz.set('xp_per_question', 15)
    serproQuiz.set('bonus_perfect_xp', 50)
    serproQuiz.set('published', true)
    app.save(serproQuiz)

    // Limpar questões anteriores do quiz para garantir idempotência
    const oldQuestions = app.findRecordsByFilter(
      'quiz_questions',
      'quiz = "' + serproQuiz.id + '"',
      'order',
      100,
      0,
    )
    for (const q of oldQuestions) {
      try {
        app.delete(q)
      } catch (_) {}
    }

    const serproQuestions = [
      {
        order: 1,
        statement:
          'No contexto da computação em nuvem (Cloud Computing) adotada pelo SERPRÓ e órgãos federais, qual modelo de serviço entrega ao cliente uma infraestrutura completa de execução e desenvolvimento (runtime, bibliotecas e banco de dados gerenciado), sem que o desenvolvedor precise administrar o sistema operacional ou o hardware físico subjacente?',
        options: [
          { id: 'a', text: 'IaaS (Infrastructure as a Service)' },
          { id: 'b', text: 'PaaS (Platform as a Service)' },
          { id: 'c', text: 'SaaS (Software as a Service)' },
          { id: 'd', text: 'DaaS (Desktop as a Service)' },
        ],
        correct_option: 'b',
        explanation:
          'Correto! O PaaS (Plataforma como Serviço) fornece um ambiente gerenciado onde o desenvolvedor faz o deploy do código da aplicação sem se preocupar com provisionamento de VMs, patches de SO ou drivers físicos. Exemplos comuns incluem ambientes de containers e plataformas de microsserviços do governo digital.',
      },
      {
        order: 2,
        statement:
          'Considere o trecho: "O SERPRÓ desenvolveu soluções tecnológicas cuja a eficiência otimizou o atendimento aos cidadãos." De acordo com a norma-padrão da Língua Portuguesa referente ao pronome relativo "cujo", assinale a alternativa correta:',
        options: [
          {
            id: 'a',
            text: 'A frase está correta, pois o artigo definido "a" é facultativo após o pronome relativo "cuja".',
          },
          {
            id: 'b',
            text: 'Há desvio gramatical, visto que não se deve empregar artigo definido imediatamente após o pronome relativo "cujo" (e suas flexões).',
          },
          {
            id: 'c',
            text: 'Deveria ser empregado "onde" em lugar de "cuja", já que se refere a soluções.',
          },
          {
            id: 'd',
            text: 'O pronome "cuja" deveria ser substituído obrigatoriamente por "o qual".',
          },
        ],
        correct_option: 'b',
        explanation:
          'Perfeito! É regra clássica cobrada em provas de concurso: após o pronome relativo "cujo/cuja/cujos/cujas", NUNCA se utiliza artigo ("cujo o", "cuja a"). A forma gramaticalmente escorreita é: "cuja eficiência otimizou o atendimento".',
      },
      {
        order: 3,
        statement:
          'Em segurança da informação e criptografia aplicada a sistemas públicos, qual é o princípio que garante que o remetente de uma mensagem ou autor de uma transação digital não possa negar falsamente a autoria do envio?',
        options: [
          { id: 'a', text: 'Confidencialidade' },
          { id: 'b', text: 'Disponibilidade' },
          { id: 'c', text: 'Não repúdio (Irretratabilidade)' },
          { id: 'd', text: 'Anonimato' },
        ],
        correct_option: 'c',
        explanation:
          'Exato! O Não Repúdio (ou Irretratabilidade) impede que uma entidade recuse a autoria de uma operação realizada digitalmente. É garantido principalmente por assinaturas digitais respaldadas por certificados no padrão ICP-Brasil.',
      },
      {
        order: 4,
        statement:
          'Na arquitetura de redes TCP/IP, qual protocolo da camada de aplicação opera por padrão sobre a porta 443 e emprega criptografia TLS para assegurar sessões seguras na web?',
        options: [
          { id: 'a', text: 'HTTP' },
          { id: 'b', text: 'SSH' },
          { id: 'c', text: 'HTTPS' },
          { id: 'd', text: 'FTP' },
        ],
        correct_option: 'c',
        explanation:
          'Muito bem! O HTTPS (Hypertext Transfer Protocol Secure) utiliza a porta TCP 443 e adiciona uma camada de segurança por meio do protocolo TLS (Transport Layer Security), criptografando os dados trafegados entre cliente e servidor.',
      },
      {
        order: 5,
        statement:
          'Conforme a Lei Geral de Proteção de Dados Pessoais (LGPD - Lei nº 13.709/2018), a pessoa natural ou jurídica a quem competem as decisões referentes ao tratamento de dados pessoais é denominada:',
        options: [
          { id: 'a', text: 'Operador' },
          { id: 'b', text: 'Controlador' },
          { id: 'c', text: 'Encarregado (DPO)' },
          { id: 'd', text: 'Auditor Geral' },
        ],
        correct_option: 'b',
        explanation:
          'Correto! Pelo art. 5º da LGPD: Controlador é a pessoa a quem competem as decisões sobre o tratamento de dados pessoais. O Operador realiza o tratamento em nome do controlador, e o Encarregado (DPO) atua como canal de comunicação entre as partes.',
      },
      {
        order: 6,
        statement:
          'Em bancos de dados relacionais (SQL), qual comando DDL (Data Definition Language) é empregado para criar uma nova estrutura de tabela?',
        options: [
          { id: 'a', text: 'INSERT INTO' },
          { id: 'b', text: 'ALTER TABLE' },
          { id: 'c', text: 'CREATE TABLE' },
          { id: 'd', text: 'UPDATE TABLE' },
        ],
        correct_option: 'c',
        explanation:
          'Exato! CREATE TABLE é o comando DDL padrão para criar a definição de uma nova tabela e de suas colunas/chaves. INSERT e UPDATE pertencem à categoria DML (Data Manipulation Language).',
      },
      {
        order: 7,
        statement:
          'Assinale a alternativa em que a concordância verbal está em estrita conformidade com a norma-padrão:',
        options: [
          { id: 'a', text: 'Haviam muitos candidatos inscritos no concurso do SERPRÓ.' },
          { id: 'b', text: 'Fazem dois anos que os novos servidores foram empossados.' },
          { id: 'c', text: 'Havia muitos candidatos inscritos no concurso do SERPRÓ.' },
          { id: 'd', text: 'Tratam-se de questões prioritárias da transformação digital.' },
        ],
        correct_option: 'c',
        explanation:
          'Parabéns! O verbo "haver" no sentido de "existir" ou "ocorrer" é impessoal e não tem sujeito, permanecendo invariavelmente na 3ª pessoa do singular: "Havia muitos candidatos". O mesmo ocorre com "fazer" indicando tempo decorrido: "Faz dois anos".',
      },
      {
        order: 8,
        statement:
          'No sistema operacional Linux utilizado amplamente em servidores do SERPRÓ, qual comando é utilizado no terminal para alterar as permissões de leitura, escrita e execução de um arquivo?',
        options: [
          { id: 'a', text: 'chown' },
          { id: 'b', text: 'chmod' },
          { id: 'c', text: 'ls -l' },
          { id: 'd', text: 'touch' },
        ],
        correct_option: 'b',
        explanation:
          'Correto! O utilitário "chmod" (change mode) altera permissões de acesso (rwx para usuário, grupo e outros). Já "chown" altera o proprietário/grupo do arquivo.',
      },
      {
        order: 9,
        statement:
          'O ataque cibernético no qual o invasor sobrecarrega deliberadamente a capacidade de processamento ou link de rede de um serviço web, tornando-o indisponível para os usuários legítimos, é conhecido como:',
        options: [
          { id: 'a', text: 'Phishing' },
          { id: 'b', text: 'SQL Injection' },
          { id: 'c', text: 'DDoS (Distributed Denial of Service)' },
          { id: 'd', text: 'Keylogger' },
        ],
        correct_option: 'c',
        explanation:
          'Isso mesmo! O ataque de negação de serviço distribuído (DDoS) utiliza múltiplos computadores (botnets) para inundar o alvo com tráfego simultâneo, esgotando recursos e comprometendo a disponibilidade.',
      },
      {
        order: 10,
        statement:
          'Em gerenciamento ágil de projetos e engenharia de software no setor público, qual cerimônia diária do Scrum tem o objetivo de sincronizar a equipe em uma reunião breve de até 15 minutos?',
        options: [
          { id: 'a', text: 'Sprint Review' },
          { id: 'b', text: 'Sprint Retrospective' },
          { id: 'c', text: 'Daily Scrum (Reunião Diária)' },
          { id: 'd', text: 'Sprint Planning' },
        ],
        correct_option: 'c',
        explanation:
          'Exato! A Daily Scrum é um evento diário de 15 minutos para que a equipe alinhe o progresso em direção à Meta da Sprint e identifique rapidamente quaisquer impedimentos.',
      },
    ]

    for (const q of serproQuestions) {
      const qRec = new Record(questionsCol)
      qRec.set('quiz', serproQuiz.id)
      qRec.set('statement', q.statement)
      qRec.set('options', q.options)
      qRec.set('correct_option', q.correct_option)
      qRec.set('explanation', q.explanation)
      qRec.set('order', q.order)
      app.save(qRec)
    }

    // ==========================================
    // 2. CAMPOS DE EVIDÊNCIA EM monthly_goals
    // ==========================================
    try {
      const monthlyGoalsCol = app.findCollectionByNameOrId('monthly_goals')
      if (monthlyGoalsCol) {
        let changed = false
        if (!monthlyGoalsCol.fields.getByName('evidence_text')) {
          monthlyGoalsCol.fields.add(
            new TextField({
              name: 'evidence_text',
              required: false,
            }),
          )
          changed = true
        }
        if (!monthlyGoalsCol.fields.getByName('evidence_url')) {
          monthlyGoalsCol.fields.add(
            new URLField({
              name: 'evidence_url',
              required: false,
            }),
          )
          changed = true
        }
        if (!monthlyGoalsCol.fields.getByName('evidence_submitted_at')) {
          monthlyGoalsCol.fields.add(
            new DateField({
              name: 'evidence_submitted_at',
              required: false,
            }),
          )
          changed = true
        }
        if (!monthlyGoalsCol.fields.getByName('evidence_status')) {
          monthlyGoalsCol.fields.add(
            new SelectField({
              name: 'evidence_status',
              values: ['sem_evidencia', 'submetida', 'validada', 'revisao_solicitada'],
              required: false,
            }),
          )
          changed = true
        }
        if (changed) {
          app.save(monthlyGoalsCol)
        }
      }
    } catch (_) {}
  },
  (app) => {
    try {
      const q = app.findRecordById('quizzes', 'c7rspzcwserpro1')
      if (q) app.delete(q)
    } catch (_) {}
  },
)
