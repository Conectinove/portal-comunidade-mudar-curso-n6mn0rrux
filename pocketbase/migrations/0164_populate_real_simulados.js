migrate(
  (app) => {
    const quizzesCol = app.findCollectionByNameOrId('quizzes')
    const questionsCol = app.findCollectionByNameOrId('quiz_questions')

    // ==========================================
    // 1. SIMULADO DE PORTUGUÊS / REDAÇÃO
    // Curso: Redação 1000 — Método das 5 Etapas
    // ==========================================
    let redacaoQuiz = null
    try {
      redacaoQuiz = app.findRecordById('quizzes', '8c68l7ldmsl4f7v')
    } catch (_) {
      try {
        redacaoQuiz = app.findFirstRecordByData('quizzes', 'track', 'Redação')
      } catch (_) {}
    }

    if (!redacaoQuiz) {
      redacaoQuiz = new Record(quizzesCol)
      redacaoQuiz.set('id', '8c68l7ldmsl4f7v')
      redacaoQuiz.set('track', 'Redação')
    }

    redacaoQuiz.set(
      'title',
      'Simulado Redação 1000: Método das 5 Etapas do Texto Dissertativo-Argumentativo',
    )
    redacaoQuiz.set(
      'description',
      'Domine as 5 etapas da Redação 1000 MudarCurso: interpretação da proposta, estrutura do parágrafo, repertório legítimo, coesão/concordância e estratégia de revisão final.',
    )
    redacaoQuiz.set('difficulty', 'Intermediário')
    redacaoQuiz.set('duration_minutes', 25)
    redacaoQuiz.set('xp_per_question', 10)
    redacaoQuiz.set('bonus_perfect_xp', 35)
    redacaoQuiz.set('published', true)
    app.save(redacaoQuiz)

    // Remover questões antigas/placeholders deste quiz para manter o conjunto coeso e limpo
    const oldRedacaoQuestions = app.findRecordsByFilter(
      'quiz_questions',
      'quiz = "' + redacaoQuiz.id + '"',
      'order',
      100,
      0,
    )
    for (const oldQ of oldRedacaoQuestions) {
      try {
        app.delete(oldQ)
      } catch (_) {}
    }

    const redacaoQuestionsData = [
      {
        order: 1,
        statement:
          'Na Etapa 1 do Método MudarCurso ("Compreender a Proposta"), diante de um tema como "Caminhos para combater a invisibilidade do trabalho de cuidado realizado pela mulher no Brasil", o que caracteriza um erro grave de TANGENCIAMENTO ou FUGA AO TEMA?',
        options: [
          {
            id: 'a',
            text: 'Abordar apenas o trabalho doméstico e feminino de forma genérica, esquecendo de recortar a questão da "invisibilidade" e os "caminhos para combater".',
          },
          {
            id: 'b',
            text: 'Definir uma tese crítica apontando a negligência histórica do Estado e a herança patriarcal.',
          },
          {
            id: 'c',
            text: 'Citar dados estatísticos dos textos motivadores com interpretação própria no desenvolvimento.',
          },
          {
            id: 'd',
            text: 'Propor na conclusão ações conjuntas entre o Ministério do Trabalho e veículos de comunicação.',
          },
        ],
        correct_option: 'a',
        explanation:
          'Calma, esse tropeço é muito comum quando lemos com pressa! O tangenciamento acontece quando o candidato aborda apenas o assunto amplo (o trabalho feminino) e esquece as palavras-chave delimitadoras da frase temática ("invisibilidade" e "caminhos para combate"). No método MudarCurso, grifar cada termo do comando garante que você nunca tangencie a proposta!',
      },
      {
        order: 2,
        statement:
          'Na estrutura do parágrafo dissertativo padrão Enem (Etapa 2 — Estrutura e Argumentação), qual é a função essencial do "Tópico Frasal"?',
        options: [
          {
            id: 'a',
            text: 'Apresentar dados estatísticos numéricos exatos para impressionar o corretor logo na abertura.',
          },
          {
            id: 'b',
            text: 'Declarar com clareza, em 1 a 2 linhas, a ideia-núcleo ou o argumento central que aquele parágrafo irá sustentar.',
          },
          {
            id: 'c',
            text: 'Listar cinco conectivos sinônimos para demonstrar riqueza de vocabulário na competência 4.',
          },
          {
            id: 'd',
            text: 'Inserir uma citação poética sem vinculação necessária com a tese.',
          },
        ],
        correct_option: 'b',
        explanation:
          'Perfeito! O tópico frasal é a "bússola" do seu parágrafo. Com ele, o corretor bate os olhos e já compreende exatamente qual linha argumentativa você vai defender. Com essa dica simples de iniciar o desenvolvimento com uma afirmação direta e firme, a sua nota na Competência 3 dá um salto imediato!',
      },
      {
        order: 3,
        statement:
          'Qual é a diferença fundamental entre a tipologia DISSERTATIVA-ARGUMENTATIVA e a tipologia NARRATIVA na redação de exames e concursos?',
        options: [
          {
            id: 'a',
            text: 'A dissertação conta um caso com personagens e desfecho temporal, enquanto a narração avalia teorias científicas abstratas.',
          },
          {
            id: 'b',
            text: 'A dissertação defende uma tese com base em argumentos lógicos e juízo de valor; a narração relata uma sequência de fatos no tempo com enredo e personagens.',
          },
          {
            id: 'c',
            text: 'A dissertação dispensa conectivos lógicos, priorizando o fluxo de consciência em primeira pessoa singular.',
          },
          {
            id: 'd',
            text: 'Ambas compartilham as mesmas regras e a banca aceita criar um personagem fictício como autoridade.',
          },
        ],
        correct_option: 'b',
        explanation:
          'Muito bem! Na dissertação-argumentativa você não está contando uma história: você está convencendo o leitor sobre um ponto de vista com argumentos bem encadeados. Fique tranquilo se você já teve vontade de contar um causo: o segredo do Método MudarCurso é transformar o exemplo em fato social comprobatório, mantendo a impessoalidade e a firmeza da tese.',
      },
      {
        order: 4,
        statement:
          'Segundo a banca avaliadora do Enem (Competência 2), para que um REPERTÓRIO SOCIOCULTURAL seja considerado plenamente válido e alcance pontuação máxima, ele deve ser obrigatoriamente:',
        options: [
          {
            id: 'a',
            text: 'Exclusivamente filosófico, escrito em latim ou grego arcaico.',
          },
          {
            id: 'b',
            text: 'Legítimo (respaldado por área do conhecimento), pertinente (conectado ao tema) e produtivo (articulado à argumentação do texto).',
          },
          {
            id: 'c',
            text: 'Copiado integralmente dos textos motivadores da coletânea sem alteração.',
          },
          {
            id: 'd',
            text: 'Subjetivo, baseado apenas em opinião e vivências individuais do autor.',
          },
        ],
        correct_option: 'b',
        explanation:
          'Excelente! Grave o trio de ouro do MudarCurso: Legitimidade + Pertinência + Produtividade. Não basta citar Bauman, a Constituição de 1988 ou Machado de Assis apenas de enfeite; você precisa explicar como esse conceito comprova o problema em debate. Quando você faz essa "ponte explicativa", a nota 1000 fica muito mais perto!',
      },
      {
        order: 5,
        statement:
          'Analise o período: "A falta de investimentos em saneamento básico geram graves consequências para a saúde pública." Qual é o desvio gramatical (Competência 1) e como corrigi-lo?',
        options: [
          {
            id: 'a',
            text: 'Erro de regência: o verbo "gerar" exige preposição "de" antes de graves consequências.',
          },
          {
            id: 'b',
            text: 'Erro de concordância verbal: o núcleo do sujeito é "falta" (singular), portanto o verbo deve ser "gera".',
          },
          {
            id: 'c',
            text: 'Erro de crase: deveria haver crase antes de "saneamento básico".',
          },
          {
            id: 'd',
            text: 'Erro de colocação pronominal: o verbo deve estar em ênclise obrigatória.',
          },
        ],
        correct_option: 'b',
        explanation:
          'Calma, esse é o erro mais comum nos rascunhos! Quando palavras no plural ficam entre o núcleo do sujeito ("falta") e o verbo ("geram"), nosso cérebro é atraído pelo plural vizinho ("investimentos"). A dica de ouro do MudarCurso é: pergunte ao verbo quem realiza a ação: quem gera? A falta (singular)! Logo, a falta gera. Treinando essa pergunta rápida, você zera desvios na Competência 1!',
      },
      {
        order: 6,
        statement:
          'Na Etapa 4 do texto (Coesão Inter e Intraparágrafos — Competência 4), qual das sequências apresenta conectivos adequados para iniciar, respectivamente, o Desenvolvimento 2 (ideia de soma/continuidade) e a Conclusão (ideia de fechamento lógico)?',
        options: [
          {
            id: 'a',
            text: '"Contudo" para o D2 e "Por outro lado" para a Conclusão.',
          },
          {
            id: 'b',
            text: '"Ademais" (ou "Outrossim") para o D2 e "Portanto" (ou "Infere-se, logo,") para a Conclusão.',
          },
          {
            id: 'c',
            text: '"Entretanto" para o D2 e "Por conseguinte que talvez" para a Conclusão.',
          },
          {
            id: 'd',
            text: '"No entanto" para o D2 e "Mesmo que" para a Conclusão.',
          },
        ],
        correct_option: 'b',
        explanation:
          'Muito bom! "Ademais", "Outrossim" e "Além disso" sinalizam ao corretor a continuidade e o acúmulo argumentativo no D2. Já "Portanto", "Dessa forma" e "Destarte" preparam a mente do leitor para a síntese resolutiva. Dominar esse repertório de operadores argumentativos garante 200 pontos na Competência 4!',
      },
      {
        order: 7,
        statement:
          'Assinale a frase em que o uso do pronome relativo garante a perfeita coesão referencial e atende à norma culta de regência verbal:',
        options: [
          {
            id: 'a',
            text: 'A lei em cuja todos confiam precisa ser atualizada com rigor.',
          },
          {
            id: 'b',
            text: 'O direito a que todos os cidadãos aspiram deve ser garantido pelo Estado.',
          },
          {
            id: 'c',
            text: 'As diretrizes onde os alunos foram orientados estão no manual de estudos.',
          },
          {
            id: 'd',
            text: 'A situação que o país passa exige medidas imediatas do poder público.',
          },
        ],
        correct_option: 'b',
        explanation:
          'Show de bola! O verbo "aspirar" no sentido de desejar/almejar é transitivo indireto e exige a preposição "a" (quem aspira, aspira a algo). Essa preposição deve anteceder o pronome relativo: "o direito a que todos aspiram". Fique tranquilo com pronomes relativos: basta checar a regência do verbo seguinte e você nunca mais erra em redações!',
      },
      {
        order: 8,
        statement:
          'No modelo Enem (Competência 5), a Proposta de Intervenção completa exige 5 elementos obrigatórios. Assinale a alternativa que contém a análise correta desses 5 elementos:',
        options: [
          {
            id: 'a',
            text: 'Agente (quem fará), Ação (o que fará), Meio/Modo (como fará), Efeito (para que fará) e Detalhamento (explicação ou exemplo adicional de um dos elementos).',
          },
          {
            id: 'b',
            text: 'Introdução, Tese, Conectivo adversativo, Citação filosófica e Título chamativo.',
          },
          {
            id: 'c',
            text: 'Governo federal, Punição severa, Prisão imediata, Redes sociais e Justificativa pessoal.',
          },
          {
            id: 'd',
            text: 'Problema, Causa 1, Causa 2, Metáfora e Pergunta retórica final.',
          },
        ],
        correct_option: 'a',
        explanation:
          'Sensacional! O checklist dos 5 elementos da Competência 5 é sagrado no MudarCurso: 1) Agente + 2) Ação + 3) Meio/Modo (por intermédio de...) + 4) Efeito (com o fito de...) + 5) Detalhamento (como desdobramento prático dessa medida...). Cumprindo os 5, são 200 pontos garantidos na conclusão!',
      },
      {
        order: 9,
        statement:
          'Sobre as 5 Competências de Avaliação da Redação do Enem, relacione corretamente o foco pedagógico de cada nota:',
        options: [
          {
            id: 'a',
            text: 'Comp 1 = Tema e repertório; Comp 2 = Proposta de intervenção; Comp 3 = Gramática culta; Comp 4 = Conectivos; Comp 5 = Tese.',
          },
          {
            id: 'b',
            text: 'Comp 1 = Norma culta e gramática; Comp 2 = Compreensão do tema e repertório legitimado; Comp 3 = Projeto de texto e argumentação; Comp 4 = Mecanismos de coesão; Comp 5 = Proposta de intervenção.',
          },
          {
            id: 'c',
            text: 'Comp 1 = Criatividade ficcional; Comp 2 = Tamanho do texto; Comp 3 = Letra bonita; Comp 4 = Quantidade de citações; Comp 5 = Assinatura.',
          },
          {
            id: 'd',
            text: 'Comp 1 = Título obrigatório; Comp 2 = Coesão; Comp 3 = Conclusão; Comp 4 = Tese; Comp 5 = Vocabulário difícil.',
          },
        ],
        correct_option: 'b',
        explanation:
          'Isso aí! Cada competência vale de 0 a 200 pontos, totalizando a nota 1000. Conhecer a régua da banca avaliadora tira a ansiedade da prova e permite que você estude de forma estratégica: você sabe com precisão o que o corretor procura em cada linha do seu texto!',
      },
      {
        order: 10,
        statement:
          'Na Etapa 5 do Método MudarCurso ("Revisão e Polimento Final"), qual é a melhor estratégia de gestão de tempo e verificação nos últimos 10 minutos de prova?',
        options: [
          {
            id: 'a',
            text: 'Reescrever o texto inteiro em outra folha de rascunho mudando a tese na última hora.',
          },
          {
            id: 'b',
            text: 'Passar a limpo sem olhar e usar os últimos minutos apenas para contar palavras.',
          },
          {
            id: 'c',
            text: 'Aplicar o Checklist de Varredura: conferir translineação/hífen, concordâncias verbais dúbias, pontuação entre sujeito-verbo e a presença explícita dos 5 elementos da proposta.',
          },
          {
            id: 'd',
            text: 'Inserir citações complexas de última hora nas margens da folha oficial.',
          },
        ],
        correct_option: 'c',
        explanation:
          'Parabéns, mentalidade de quem conquista 900+! A revisão final não serve para inventar moda ou mudar de ideia no desespero. Ela é um "escaneamento cirúrgico": checar se nenhum verbo escorregou na concordância, se a vírgula não separou sujeito de predicado e se a proposta tem todos os 5 elementos. Esse polimento de 10 minutos costuma salvar de 80 a 160 pontos preciosos!',
      },
    ]

    for (const qData of redacaoQuestionsData) {
      const qRec = new Record(questionsCol)
      qRec.set('quiz', redacaoQuiz.id)
      qRec.set('statement', qData.statement)
      qRec.set('options', qData.options)
      qRec.set('correct_option', qData.correct_option)
      qRec.set('explanation', qData.explanation)
      qRec.set('order', qData.order)
      app.save(qRec)
    }

    // ==========================================
    // 2. SIMULADO DE INFORMÁTICA
    // Curso: Informática Essencial
    // ==========================================
    let informaticaQuiz = null
    try {
      informaticaQuiz = app.findRecordById('quizzes', 'c7rspzcw5gnf1b3')
    } catch (_) {
      try {
        informaticaQuiz = app.findFirstRecordByData('quizzes', 'track', 'Informática')
      } catch (_) {}
    }

    if (!informaticaQuiz) {
      informaticaQuiz = new Record(quizzesCol)
      informaticaQuiz.set('id', 'c7rspzcw5gnf1b3')
      informaticaQuiz.set('track', 'Informática')
    }

    informaticaQuiz.set(
      'title',
      'Simulado Informática Essencial: Rotina Digital, Office e Produtividade',
    )
    informaticaQuiz.set(
      'description',
      'Avalie suas habilidades práticas em atalhos universais, Windows, Word, fórmulas do Excel, organização de pastas, e-mails profissionais e segurança contra ameaças digitais.',
    )
    informaticaQuiz.set('difficulty', 'Iniciante')
    informaticaQuiz.set('duration_minutes', 20)
    informaticaQuiz.set('xp_per_question', 10)
    informaticaQuiz.set('bonus_perfect_xp', 30)
    informaticaQuiz.set('published', true)
    app.save(informaticaQuiz)

    // Remover questões antigas/placeholders deste quiz
    const oldInformaticaQuestions = app.findRecordsByFilter(
      'quiz_questions',
      'quiz = "' + informaticaQuiz.id + '"',
      'order',
      100,
      0,
    )
    for (const oldQ of oldInformaticaQuestions) {
      try {
        app.delete(oldQ)
      } catch (_) {}
    }

    const informaticaQuestionsData = [
      {
        order: 1,
        statement:
          'Em tarefas do dia a dia no Windows e em aplicativos de escritório, qual é a combinação de teclas universal para DESFAZER a última ação realizada e para SALVAR rapidamente o documento?',
        options: [
          {
            id: 'a',
            text: 'Ctrl + Z para desfazer e Ctrl + S (ou Ctrl + B no Office em português) para salvar.',
          },
          { id: 'b', text: 'Ctrl + X para desfazer e Alt + F4 para salvar.' },
          { id: 'c', text: 'Ctrl + C para desfazer e Ctrl + V para salvar.' },
          { id: 'd', text: 'Windows + D para desfazer e Shift + Del para salvar.' },
        ],
        correct_option: 'a',
        explanation:
          'Excelente! O Ctrl + Z é o verdadeiro salva-vidas do usuário de computador: apagou um texto sem querer? Ctrl + Z traz de volta! E criar o reflexo de pressionar Ctrl + S (ou Ctrl + B no Word em português) a cada parágrafo garante que nenhum trabalho seu se perca caso acabe a energia ou ocorra uma pane. Dominando esses atalhos, você já trabalha com muito mais tranquilidade!',
      },
      {
        order: 2,
        statement:
          'Qual é a diferença prática entre as ações de COPIAR (Ctrl + C) e RECORTAR (Ctrl + X) um arquivo ou trecho de texto?',
        options: [
          {
            id: 'a',
            text: 'Copiar apaga o original imediatamente; recortar cria apenas um atalho na Área de Trabalho.',
          },
          {
            id: 'b',
            text: 'Copiar mantém o item original no local de origem e cria uma cópia ao colar; recortar remove o item do local de origem para movê-lo ao colar.',
          },
          {
            id: 'c',
            text: 'Não há diferença alguma, ambos os comandos apenas excluem o item para a Lixeira.',
          },
          {
            id: 'd',
            text: 'Recortar só funciona com imagens e fotos; copiar só funciona com texto.',
          },
        ],
        correct_option: 'b',
        explanation:
          'Muito bem! Pense assim: copiar é tirar uma xerox (o original continua na pasta dele). Recortar é usar a tesoura: você tira dali para transportar e colar em outro lugar. Fique tranquilo: se você recortou por engano, um simples Ctrl + Z desfaz o recorte na hora!',
      },
      {
        order: 3,
        statement:
          'No Microsoft Word, ao formatar um documento formal de trabalho ou acadêmico, qual alinhamento de parágrafo distribui o texto uniformemente entre as margens esquerda e direita, evitando bordas irregulares?',
        options: [
          { id: 'a', text: 'Alinhar à Esquerda (Ctrl + Q)' },
          { id: 'b', text: 'Centralizado (Ctrl + E)' },
          { id: 'c', text: 'Justificado (Ctrl + J)' },
          { id: 'd', text: 'Alinhar à Direita (Ctrl + G)' },
        ],
        correct_option: 'c',
        explanation:
          'Certíssimo! O alinhamento Justificado (Ctrl + J) dá aquele aspecto profissional e elegante aos relatórios, contratos e cartas formais, alinhando perfeitamente as duas extremidades do papel. No MudarCurso, documentos organizados abrem portas em processos seletivos!',
      },
      {
        order: 4,
        statement:
          'No Microsoft Excel ou Google Planilhas, qual fórmula calcula corretamente a SOMA de todos os valores contidos no intervalo contínuo da célula B2 até a célula B10?',
        options: [
          { id: 'a', text: '=SOMA(B2:B10)' },
          { id: 'b', text: '=SOMAR B2 ATE B10' },
          { id: 'c', text: '=TOTAL(B2-B10)' },
          { id: 'd', text: 'B2+B10' },
        ],
        correct_option: 'a',
        explanation:
          'Perfeito! O sinal de dois pontos ":" significa "ATÉ", indicando que você quer somar da célula B2 até a célula B10. Lembre-se sempre de abrir toda fórmula com o sinal de igual (=). Não se preocupe se achar planilhas assustadoras no início: com essa estrutura básica, você já consegue controlar qualquer orçamento doméstico ou lista de vendas!',
      },
      {
        order: 5,
        statement:
          'Ao navegar no Explorador de Arquivos do Windows (Windows Explorer), qual é a melhor prática para manter suas rotinas profissionais e cursos bem organizados?',
        options: [
          {
            id: 'a',
            text: 'Salvar todos os arquivos misturados na Área de Trabalho com nomes como "doc1", "teste", "final_novo".',
          },
          {
            id: 'b',
            text: 'Criar uma hierarquia de pastas lógicas (ex.: "MudarCurso > Informática > Trabalhos") com nomes claros e data nos arquivos.',
          },
          {
            id: 'c',
            text: 'Deixar todos os downloads acumulados na Lixeira para abrir direto de lá.',
          },
          {
            id: 'd',
            text: 'Nunca salvar os arquivos no computador, confiando apenas no histórico do navegador.',
          },
        ],
        correct_option: 'b',
        explanation:
          'Sensacional! Uma estrutura organizada de pastas economiza horas de estresse e retrabalho. Com pastas bem definidas e arquivos nomeados com clareza (ex: "Curriculo_2026.pdf"), você encontra qualquer documento em menos de cinco segundos quando o chefe ou o professor pedir!',
      },
      {
        order: 6,
        statement:
          'Ao enviar um e-mail profissional, para que serve o campo "Cco" (Com Cópia Oculta / BCC)?',
        options: [
          {
            id: 'a',
            text: 'Para enviar anexos maiores que 500 MB sem usar a internet.',
          },
          {
            id: 'b',
            text: 'Para enviar a mensagem a múltiplos destinatários sem que um consiga ver o endereço de e-mail dos outros, preservando a privacidade.',
          },
          {
            id: 'c',
            text: 'Para criptografar o texto de forma que nem o destinatário possa ler.',
          },
          {
            id: 'd',
            text: 'Para agendar o envio automático com atraso proposital de 24 horas.',
          },
        ],
        correct_option: 'b',
        explanation:
          'Mandou muito bem! O campo "Cco" é fundamental tanto para a etiqueta corporativa quanto para a LGPD (Lei Geral de Proteção de Dados). Ao disparar comunicados para clientes ou alunos, o Cco impede que a lista de contatos fique exposta a todos. Uma dica de ouro que demonstra alto profissionalismo!',
      },
      {
        order: 7,
        statement:
          'Antes de desconectar um pen drive da porta USB do computador, qual procedimento correto evita que os dados sejam corrompidos?',
        options: [
          { id: 'a', text: 'Desligar o monitor e puxar o pen drive com força.' },
          {
            id: 'b',
            text: 'Clicar com o botão direito no ícone do dispositivo na barra de tarefas e escolher "Remover com Segurança / Ejetar".',
          },
          { id: 'c', text: 'Excluir todos os arquivos do pen drive antes de retirá-lo.' },
          { id: 'd', text: 'Reiniciar o computador sempre que for tirar qualquer cabo.' },
        ],
        correct_option: 'b',
        explanation:
          'Calma, muita gente puxa o pen drive de repente por comodidade! Mas quando você ejeta com segurança, o sistema operacional finaliza qualquer gravação de dados pendente na memória. Essa precaução simples de dois segundos garante que seu trabalho de conclusão, fotos e planilhas continuem 100% seguros!',
      },
      {
        order: 8,
        statement:
          'Você recebe um e-mail urgente dizendo: "Seu acesso ao banco será cancelado em 2 horas! Clique no link abaixo e confirme sua senha e CPF imediatamente". Esse é um exemplo clássico de:',
        options: [
          { id: 'a', text: 'Backup em nuvem automático.' },
          {
            id: 'b',
            text: 'Tentativa de golpe digital por Phishing (pescaria de dados por engenharia social).',
          },
          { id: 'c', text: 'Atualização periódica de rotina do sistema operacional.' },
          { id: 'd', text: 'Teste de velocidade de rede da provedora de internet.' },
        ],
        correct_option: 'b',
        explanation:
          'Atenção total e parabéns pelo acerto! Golpistas adoram usar tom de urgência e ameaça para fazer a gente agir no impulso. Bancos e instituições sérias nunca pedem senha por link de e-mail ou WhatsApp. Na dúvida, respire fundo, não clique e consulte o canal oficial pelo aplicativo do seu celular. Segurança digital é hábito!',
      },
      {
        order: 9,
        statement:
          'Para criar uma SENHA FORTE e segura para suas contas e serviços digitais, qual é a melhor recomendação prática de segurança?',
        options: [
          { id: 'a', text: 'Usar sua data de nascimento ou número de telefone para não esquecer.' },
          { id: 'b', text: 'Repetir a mesma senha "123456" em todas as redes sociais e bancos.' },
          {
            id: 'c',
            text: 'Combinar pelo menos 8 a 12 caracteres alternando letras maiúsculas, minúsculas, números e símbolos especiais, ativando autenticação em duas etapas quando disponível.',
          },
          {
            id: 'd',
            text: 'Anotar a senha com caneta permanente na moldura da tela do computador do trabalho.',
          },
        ],
        correct_option: 'c',
        explanation:
          'Perfeito! Uma senha forte combinando caracteres variados, somada à autenticação em duas etapas (2FA), bloqueia mais de 99% das tentativas de invasão automatizadas. Você não precisa inventar códigos impossíveis: formar uma frase pessoal com símbolos (ex: "Amo#Estudar*2026") é fácil de lembrar e super segura!',
      },
      {
        order: 10,
        statement:
          'No ambiente Windows, ao pressionar a tecla com o logotipo do Windows (ou clicar no ícone no canto inferior esquerdo), o que acontece?',
        options: [
          { id: 'a', text: 'O computador formata o disco rígido imediatamente.' },
          {
            id: 'b',
            text: 'Abre-se o Menu Iniciar, onde você pode pesquisar programas, abrir configurações e desligar o sistema.',
          },
          { id: 'c', text: 'A tela entra em modo descanso e apaga todas as janelas abertas.' },
          { id: 'd', text: 'A impressora inicia a impressão de todas as páginas da tela.' },
        ],
        correct_option: 'b',
        explanation:
          'Show de bola! O Menu Iniciar é o verdadeiro coração do Windows. Basta apertar a tecla Windows no teclado e começar a digitar o nome do programa (ex: "Word", "Calculadora" ou "Excel") que ele localiza no mesmo instante. Com esse domínio básico, você navega no computador com total autonomia e agilidade!',
      },
    ]

    for (const qData of informaticaQuestionsData) {
      const qRec = new Record(questionsCol)
      qRec.set('quiz', informaticaQuiz.id)
      qRec.set('statement', qData.statement)
      qRec.set('options', qData.options)
      qRec.set('correct_option', qData.correct_option)
      qRec.set('explanation', qData.explanation)
      qRec.set('order', qData.order)
      app.save(qRec)
    }
  },
  (app) => {
    // Reversão segura: os simulados e coleções permanecem, revertendo apenas as questões se necessário
  },
)
