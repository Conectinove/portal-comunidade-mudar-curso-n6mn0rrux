// pocketbase/migrations/0185_rebuild_windows_11_course_and_track.js
// Refaz a estrutura completa do curso WINDOWS 11 de ponta a ponta:
// 1. Trilha de Informática com Windows 11 no topo / sequência lógica
// 2. Curso Windows 11 com identidade visual de Informática (#6366f1, Inter)
// 3. 6 Módulos completos com sequência lógica de aprendizado:
//    Módulo 1: Conhecendo o Windows 11 (Área de trabalho, Menu Iniciar, Barra de tarefas, Configurações Rápidas)
//    Módulo 2: Arquivos e Pastas (Explorador com Abas, Criar/Organizar/Excluir, Lixeira, OneDrive)
//    Módulo 3: Configurações e Personalização (Temas, Contas, Acessibilidade, Windows Update)
//    Módulo 4: Internet e Segurança (Microsoft Edge, Windows Defender, Backup, Privacidade)
//    Módulo 5: Ferramentas Práticas e Produtividade (Snap Layouts, Desktops Virtuais, Captura de Tela, Histórico Win+V, Atalhos)
//    Módulo 6: Prova e Avaliação Final de Certificação (Avaliação de proficiência técnica)
// Cada módulo com 3 a 5 aulas detalhadas com conteúdo real em português, lab e quiz.
// Idempotente: atualiza registros existentes se já existirem ou cria novos.

migrate(
  (app) => {
    const coursesCol = app.findCollectionByNameOrId('courses')
    const modulesCol = app.findCollectionByNameOrId('course_modules')
    const lessonsCol = app.findCollectionByNameOrId('classroom_lessons')
    const tracksCol = app.findCollectionByNameOrId('learning_tracks')
    if (!coursesCol || !modulesCol || !lessonsCol || !tracksCol) return

    // 1. Encontrar ou criar o curso Windows 11
    let course = null
    try {
      course = app.findFirstRecordByFilter('courses', 'slug = "windows-11" || title = "Windows 11"')
    } catch (_) {}

    if (!course) {
      course = new Record(coursesCol)
      course.set('title', 'Windows 11')
      course.set('slug', 'windows-11')
    }

    course.set('title', 'Windows 11')
    course.set('slug', 'windows-11')
    course.set(
      'description',
      'Domine o Windows 11 do zero à certificação: interface moderna, atalhos de produtividade, gerenciamento avançado de arquivos com abas, segurança com Windows Defender e ferramentas do dia a dia corporativo.',
    )
    course.set('accent_color', '#6366f1')
    course.set('font_family', 'Inter')
    course.set('price', 197)
    course.set('status', 'publicado')
    course.set('level', 'Iniciante ao Avançado')
    course.set('workload_hours', 15)
    course.set(
      'cover_image',
      'https://img.usecurling.com/p/1280/720?q=windows%20computer%20desktop',
    )
    course.set('badge_label', 'Oficial Conectinove')
    app.save(course)

    // 2. Garantir Trilha de Aprendizagem "Informática Essencial" / "Informática"
    let adminUserId = 'drcox5vr49xsgc9'
    try {
      const admin = app.findFirstRecordByFilter('users', 'role = "admin_master"')
      if (admin) adminUserId = admin.id
    } catch (_) {}

    let track = null
    try {
      track = app.findFirstRecordByFilter(
        'learning_tracks',
        'title ~ "Informática" || category = "Tecnologia & Dados"',
      )
    } catch (_) {}

    const trackCourses = [
      {
        id: course.id,
        title: 'Windows 11',
        slug: 'windows-11',
        description: 'Fundamentos operacionais, navegação, multitarefa e configurações essenciais.',
        accent_color: '#6366f1',
        font_family: 'Inter',
        workload_hours: 15,
        confirmed: true,
      },
      {
        id: 'microsoft-word',
        title: 'Microsoft Word',
        slug: 'microsoft-word',
        description: 'Edição e formatação de documentos oficiais, normas ABNT e mala direta.',
        accent_color: '#6366f1',
        font_family: 'Inter',
        workload_hours: 20,
        confirmed: true,
      },
      {
        id: 'excel-basico-e-avancado',
        title: 'Excel Básico e Avançado',
        slug: 'excel-basico-e-avancado',
        description: 'Fórmulas, PROCV, tabelas dinâmicas, dashboards e automação de planilhas.',
        accent_color: '#6366f1',
        font_family: 'Inter',
        workload_hours: 25,
        confirmed: true,
      },
    ]

    if (!track) {
      track = new Record(tracksCol)
      track.set('user', adminUserId)
      track.set('title', 'Trilha Oficial: Informática do Zero ao Profissional')
      track.set('slug', 'trilha-informatica-profissional')
      track.set('category', 'Tecnologia & Dados')
      track.set('target_audience', 'Jovem Primeiro Emprego')
      track.set('level', 'Completo')
      track.set('is_template', true)
      track.set('is_ai_generated', false)
      track.set('choices_confirmed', true)
      track.set('status', 'publicado')
    }

    track.set(
      'description',
      'Sequência pedagógica oficial do pacote de informática moderna: Windows 11 → Microsoft Word → Excel Básico e Avançado.',
    )
    track.set('courses', trackCourses)
    track.set('choices_confirmed', true)
    app.save(track)

    // 3. Estruturação dos 6 módulos didáticos do Windows 11
    // Atenção: unlock_all_lessons = false para respeitar a sequência lógica pedida pelo usuário!
    const modulesData = [
      {
        order: 1,
        slug: 'windows-11-mod-1-conhecendo',
        title: 'Módulo 1: Conhecendo o Windows 11',
        badge_label: 'Módulo 1',
        icon: '🪟',
        description:
          'Apresentação do sistema operacional, nova interface Fluent Design, menu Iniciar centralizado, barra de tarefas e Configurações Rápidas.',
        tecnica_text:
          'Menu Iniciar moderno, fixação de aplicativos, atalhos Win+A (Ações Rápidas) e Win+N (Notificações e Calendário).',
        mercado_text:
          'Adaptação imediata ao ambiente operacional padrão dos computadores e estações corporativas modernas.',
        portfolio_text:
          'Espaço de trabalho corporativo configurado e limpo para máxima produtividade.',
        lessons: [
          {
            posicao: 1,
            title: 'Apresentação do Windows 11 e o Fluent Design',
            description:
              'Entenda a filosofia visual do Windows 11, cantos arredondados, novos ícones e a estrutura da Área de Trabalho.',
            duration_minutes: 15,
            content:
              '<h3>Visão Geral do Windows 11</h3><p>O Windows 11 representa a evolução moderna dos sistemas operacionais da Microsoft, trazendo uma interface limpa baseada no design Fluent. Nesta aula, exploramos a área de trabalho, a lógica dos cantos arredondados, a nova paleta de sons suaves e a organização geral da tela inicial.</p><h4>Pontos Chave:</h4><ul><li>Conceito da Área de Trabalho (Desktop) e organização de ícones essenciais.</li><li>A barra de tarefas centralizada e seu papel no foco do operador.</li><li>Como acessar as propriedades da tela e ajustar resolução e escala para conforto visual.</li></ul>',
          },
          {
            posicao: 2,
            title: 'Menu Iniciar e Barra de Tarefas Centralizada',
            description:
              'Como fixar aplicativos mais usados, acessar documentos recomendados e pesquisar programas em segundos.',
            duration_minutes: 18,
            content:
              '<h3>O Novo Menu Iniciar</h3><p>No Windows 11, o Menu Iniciar fica posicionado ao centro por padrão, reduzindo a distância percorrida pelo mouse em telas largas. É dividido em duas partes: Aplicativos Fixados e Recomendados recentes.</p><h4>Passo a Passo:</h4><ol><li>Pressione a tecla <strong>Windows</strong> para abrir o menu instantaneamente.</li><li>Digite diretamente o nome de qualquer aplicativo ou arquivo para usar a Pesquisa Integrada.</li><li>Clique com o botão direito em qualquer programa e selecione <em>Fixar no Iniciar</em> ou <em>Fixar na barra de tarefas</em>.</li></ol>',
          },
          {
            posicao: 3,
            title: 'Configurações Rápidas (Win+A) e Notificações (Win+N)',
            description:
              'Ajuste de volume, brilho, conexões Wi-Fi, Bluetooth e controle de notificações e calendário com atalhos ágeis.',
            duration_minutes: 15,
            content:
              '<h3>Painel de Ações Rápidas e Central de Notificações</h3><p>O Windows 11 separou a central em dois blocos intuitivos: Configurações Rápidas e Calendário/Notificações.</p><h4>Atalhos Fundamentais:</h4><ul><li><strong>Win + A</strong>: Abre as configurações rápidas de som, Wi-Fi, Bluetooth, Modo Avião e Luz Noturna.</li><li><strong>Win + N</strong>: Abre a bandeja de notificações pendentes e o calendário mensal integrado.</li><li>Gerenciamento de Foco: ative o modo foco para silenciar avisos durante trabalhos críticos.</li></ul>',
          },
        ],
      },
      {
        order: 2,
        slug: 'windows-11-mod-2-arquivos-pastas',
        title: 'Módulo 2: Gerenciamento de Arquivos e Pastas',
        badge_label: 'Módulo 2',
        icon: '📁',
        description:
          'Explorador de Arquivos moderno com suporte nativo a abas, organização de diretórios corporativos, lixeira e nuvem OneDrive.',
        tecnica_text:
          'Navegação em abas múltiplas (Ctrl+T / Ctrl+W), criação e renomeação de pastas, seleção múltipla (Shift e Ctrl) e atalhos de cópia/recorte.',
        mercado_text:
          'Eliminação do caos digital: organização impecável de notas fiscais, contratos e relatórios para rotinas corporativas.',
        portfolio_text:
          'Estrutura de diretórios de empresa modelo criada segundo boas práticas de governança de dados.',
        lessons: [
          {
            posicao: 4,
            title: 'O Novo Explorador de Arquivos com Múltiplas Abas',
            description:
              'Abra várias pastas em uma única janela sem poluir a tela, usando abas exatamente como em um navegador de internet.',
            duration_minutes: 20,
            content:
              '<h3>Abas no Explorador do Windows 11</h3><p>A maior atualização do Explorador de Arquivos foi a introdução de abas nativas. Agora você pode abrir várias pastas sem multiplicar janelas soltas na tela.</p><h4>Comandos Essenciais:</h4><ul><li><strong>Ctrl + T</strong>: Cria uma nova aba dentro da mesma janela do Explorador.</li><li><strong>Ctrl + W</strong>: Fecha a aba ativa.</li><li>Arraste e solte arquivos entre abas diferentes para mover ou copiar documentos com fluidez extrema.</li></ul>',
          },
          {
            posicao: 5,
            title: 'Criação, Organização, Exclusão e a Lixeira Segura',
            description:
              'Domine a hierarquia de pastas, renomeação rápida (F2), seleção em lote e recuperação de arquivos na Lixeira.',
            duration_minutes: 18,
            content:
              '<h3>Hierarquia e Boas Práticas de Pastas</h3><p>Aprenda a estruturar pastas por ano, cliente, setor ou projeto. Entenda a diferença crucial entre <strong>Delete</strong> (envia para Lixeira com opção de restaurar) e <strong>Shift + Delete</strong> (exclusão permanente definitiva).</p><h4>Dicas Corporativas:</h4><ul><li>Use nomes claros com data no padrão AAAA-MM-DD para ordenação cronológica perfeita.</li><li>Pressione <strong>F2</strong> para renomear qualquer item instantaneamente.</li><li>Como esvaziar a Lixeira com segurança e restaurar arquivos excluídos por engano.</li></ul>',
          },
          {
            posicao: 6,
            title: 'Compactação de Arquivos ZIP e Sincronização em Nuvem',
            description:
              'Compacte pastas grandes em formato .ZIP nativo do Windows e entenda o status de arquivos no OneDrive.',
            duration_minutes: 20,
            content:
              '<h3>Arquivos Compactados e Armazenamento em Nuvem</h3><p>O Windows 11 permite compactar pastas em formato .ZIP sem programas de terceiros. Também integra o OneDrive diretamente na barra lateral com ícones de nuvem (somente online) e visto verde (disponível neste dispositivo).</p><h4>Procedimento:</h4><ol><li>Selecione os arquivos > Botão direito > <em>Compactar para arquivo ZIP</em>.</li><li>Extração em 1 clique com <em>Extrair Tudo</em>.</li><li>Entendendo o backup de Documentos, Imagens e Área de Trabalho no OneDrive.</li></ol>',
          },
        ],
      },
      {
        order: 3,
        slug: 'windows-11-mod-3-configuracoes-sistema',
        title: 'Módulo 3: Configurações do Sistema e Personalização',
        badge_label: 'Módulo 3',
        icon: '⚙️',
        description:
          'Painel de Configurações do Windows 11, personalização visual (tema escuro/claro), contas de usuário e Windows Update.',
        tecnica_text:
          'Atalho Win+I, ajuste de resolução e múltiplos monitores, gerenciamento de contas Microsoft e locais, e verificação de atualizações.',
        mercado_text:
          'Capacidade de configurar e adaptar qualquer estação de trabalho para uso ergonômico e seguro.',
        portfolio_text:
          'Checklist de parametrização de máquina recém-formatada executado com sucesso.',
        lessons: [
          {
            posicao: 7,
            title: 'Painel de Configurações Moderno (Win+I)',
            description:
              'Navegação estruturada pelas categorias Sistema, Bluetooth e Dispositivos, Rede e Internet, e Aplicativos.',
            duration_minutes: 18,
            content:
              '<h3>O Hub Central de Controle</h3><p>O antigo Painel de Controle foi praticamente todo absorvido pelo moderno aplicativo <strong>Configurações (Win + I)</strong>. Nele gerenciamos tela, som, energia, armazenamento e aplicativos instalados.</p><h4>Tópicos da Aula:</h4><ul><li>Visão geral das 11 categorias de configuração.</li><li>Verificação de espaço em disco e o Sensor de Armazenamento inteligente.</li><li>Gerenciamento de programas que iniciam junto com o Windows para acelerar a inicialização.</li></ul>',
          },
          {
            posicao: 8,
            title: 'Personalização: Temas, Modo Escuro e Acessibilidade',
            description:
              'Ajuste de papel de parede, tema escuro para conforto ocular, tamanho da fonte e contraste para acessibilidade.',
            duration_minutes: 15,
            content:
              '<h3>Conforto Visual e Acessibilidade</h3><p>Configurar o ambiente de acordo com sua jornada de trabalho previne fadiga visual e aumenta o foco.</p><h4>Passos Práticos:</h4><ul><li>Ativação do Modo Escuro em <em>Configurações > Personalização > Cores</em>.</li><li>Ajuste do tamanho de texto em <em>Acessibilidade > Tamanho do texto</em>.</li><li>Ponteiro do mouse ampliado e colorido para facilitar a localização em telas grandes.</li></ul>',
          },
          {
            posicao: 9,
            title: 'Contas de Usuário, Privacidade e Windows Update',
            description:
              'Diferença entre conta de administrador e padrão, opções de entrada (Windows Hello) e rotina de atualizações.',
            duration_minutes: 20,
            content:
              '<h3>Gestão de Acessos e Atualizações</h3><p>Manter o sistema atualizado é o primeiro passo para prevenir brechas de segurança cibernética corporativa.</p><h4>Diretrizes:</h4><ul><li>Entenda por que contas de uso diário devem ser protegidas por PIN ou biometria Windows Hello.</li><li>Como pausar ou agendar atualizações do Windows Update fora do horário de expediente.</li><li>Revisão de permissões de microfone, câmera e localização de aplicativos.</li></ul>',
          },
        ],
      },
      {
        order: 4,
        slug: 'windows-11-mod-4-internet-seguranca',
        title: 'Módulo 4: Internet, Navegação e Segurança Cibernética',
        badge_label: 'Módulo 4',
        icon: '🛡️',
        description:
          'Navegação segura com Microsoft Edge, proteção contra vírus e phishing com Windows Defender e rotinas de backup.',
        tecnica_text:
          'Perfis no Edge, modo anônimo, extensões essenciais, verificação rápida/completa no Windows Security e isolamento de núcleo.',
        mercado_text:
          'Proteção ativa contra ataques de ransomware, sequestro de contas e roubo de dados sensíveis na empresa.',
        portfolio_text:
          'Relatório de diagnóstico de segurança e política de senhas fortes aplicado na estação.',
        lessons: [
          {
            posicao: 10,
            title: 'Microsoft Edge: Navegação Eficiente e Coleções',
            description:
              'Aba vertical, leitor avançado, perfis de trabalho vs. pessoal e organização de links com Coleções.',
            duration_minutes: 20,
            content:
              '<h3>O Navegador Nativo do Windows 11</h3><p>O Microsoft Edge é baseado no mesmo motor do Google Chrome (Chromium), oferecendo altíssima compatibilidade com menor consumo de memória RAM.</p><h4>Recursos Destacados:</h4><ul><li><strong>Abas Verticais</strong>: excelente para quem trabalha com dezenas de abas abertas simultaneamente.</li><li><strong>Coleções</strong>: agrupe páginas, imagens e anotações para pesquisas escolares ou orçamentos.</li><li>Separar conta corporativa e conta pessoal em perfis independentes.</li></ul>',
          },
          {
            posicao: 11,
            title: 'Segurança do Windows (Defender) e Proteção contra Ameaças',
            description:
              'Como usar o antivírus nativo da Microsoft, executar varreduras completas e identificar anexos maliciosos.',
            duration_minutes: 22,
            content:
              '<h3>Windows Defender: O Escudo Nativo</h3><p>O Windows 11 inclui o Microsoft Defender, classificado entre os melhores antivírus do mundo para proteção em tempo real.</p><h4>Boas Práticas de Segurança:</h4><ul><li>Como rodar uma Verificação Rápida e Verificação Offline do Microsoft Defender.</li><li>Proteção contra Ransomware com pastas controladas.</li><li>Identificação de e-mails falsos (phishing) e nunca executar arquivos .exe desconhecidos.</li></ul>',
          },
          {
            posicao: 12,
            title: 'Backup, Restauração e Cuidados com Pen Drives',
            description:
              'Criação de ponto de restauração do sistema, histórico de arquivos e como ejetar dispositivos USB com segurança.',
            duration_minutes: 18,
            content:
              '<h3>Prevenção de Perda de Dados</h3><p>Computadores estão sujeitos a falhas de hardware ou picos de energia. Ter um plano de backup salva anos de trabalho.</p><h4>Passos:</h4><ol><li>Criar um <strong>Ponto de Restauração</strong> antes de instalar softwares pesados ou drivers novos.</li><li>Regra do Backup 3-2-1: três cópias, dois formatos diferentes e uma cópia externa/nuvem.</li><li>Ejetar com segurança no ícone da barra de tarefas para não corromper pen drives corporativos.</li></ol>',
          },
        ],
      },
      {
        order: 5,
        slug: 'windows-11-mod-5-produtividade-pratica',
        title: 'Módulo 5: Ferramentas Práticas e Alta Produtividade',
        badge_label: 'Módulo 5',
        icon: '⚡',
        description:
          'Domine Snap Layouts para dividir até 4 janelas na tela, desktops virtuais para foco, ferramenta de captura e histórico de transferência (Win+V).',
        tecnica_text:
          'Atalhos Win+Z (Snap Layouts), Win+Tab (Visão de Tarefas), Win+Shift+S (Captura Inteligente) e Win+V (Área de Transferência múltipla).',
        mercado_text:
          'Velocidade 3x maior na digitação, preenchimento de planilhas e atendimento ao cliente em multitarefa.',
        portfolio_text:
          'Setup completo de multitarefa em 2 desktops virtuais configurado para apresentação.',
        lessons: [
          {
            posicao: 13,
            title: 'Dominando os Snap Layouts e Divisão de Janelas (Win+Z)',
            description:
              'Passe o mouse sobre o botão de maximizar ou use Win+Z para organizar até 4 janelas lado a lado instantaneamente.',
            duration_minutes: 20,
            content:
              '<h3>Multitarefa Fluida com Snap Layouts</h3><p>O recurso de Snap Layouts elimina a perda de tempo redimensionando janelas manualmente. Ao passar o mouse sobre o quadrado de maximizar de qualquer janela ou teclar <strong>Win + Z</strong>, o Windows exibe grids de divisão ideais para seu monitor.</p><h4>Configurações de Tela:</h4><ul><li>Divisão 50/50: perfeita para comparar dois documentos ou digitar lendo a fonte.</li><li>Divisão 80/20: janela principal larga com chat ou notas na lateral.</li><li>Quatro quadrantes (2x2): visualização simultânea de planilhas, dashboards e e-mails.</li><li>Snap Groups: o Windows memoriza o par de janelas na barra de tarefas para alternar de volta em 1 clique.</li></ul>',
          },
          {
            posicao: 14,
            title: 'Áreas de Trabalho Virtuais (Desktops): Separação Total de Foco',
            description:
              'Crie uma área de trabalho para chamadas/e-mails e outra exclusiva para produção focada sem mistura de abas.',
            duration_minutes: 20,
            content:
              '<h3>Desktops Virtuais (Win + Tab)</h3><p>Trabalhe com múltiplas telas mesmo tendo apenas um monitor físico. Crie uma Área de Trabalho chamada "Administrativo" e outra chamada "Estudos/Projetos".</p><h4>Atalhos Mágicos:</h4><ul><li><strong>Win + Tab</strong>: Abre a Visão de Tarefas com todos os desktops no topo.</li><li><strong>Win + Ctrl + D</strong>: Cria uma nova área de trabalho virtual instantaneamente.</li><li><strong>Win + Ctrl + Seta Esquerda/Direita</strong>: Desliza suavemente entre uma área de trabalho e outra.</li></ul>',
          },
          {
            posicao: 15,
            title: 'Ferramenta de Captura (Win+Shift+S) e Histórico de Cópia (Win+V)',
            description:
              'Capture recortes precisos da tela com anotações e acesse os últimos 25 textos e imagens copiados em um só painel.',
            duration_minutes: 20,
            content:
              '<h3>Os Dois Recursos Mais Úteis do Windows 11</h3><p>Quem aprende estes dois atalhos nunca mais trabalha da forma antiga.</p><h4>1. Captura Inteligente (Win + Shift + S):</h4><p>Permite selecionar retângulo, forma livre ou janela inteira. O print vai direto para a área de transferência com opção de grifar e desenhar setas antes de colar no e-mail ou WhatsApp.</p><h4>2. Histórico da Área de Transferência (Win + V):</h4><p>Pressione <strong>Win + V</strong> para ativar. O Windows guarda tudo o que você copiou (textos, links e imagens), permitindo colar itens copiados há horas sem precisar refazer o Ctrl+C.</p>',
          },
          {
            posicao: 16,
            title: 'Atalhos de Teclado Essenciais que Economizam Horas por Semana',
            description:
              'Lista de ouro dos atalhos que diferenciam o usuário iniciante do operador de alta performance.',
            duration_minutes: 18,
            content:
              '<h3>A Lista de Ouro dos Atalhos de Produtividade</h3><p>Reduza o uso do mouse e ganhe velocidade nas rotinas diárias com estes comandos indispensáveis:</p><ul><li><strong>Win + E</strong>: Abre o Explorador de Arquivos na hora.</li><li><strong>Win + D</strong>: Minimiza tudo e mostra a Área de Trabalho limpa.</li><li><strong>Win + L</strong>: Bloqueia o computador imediatamente ao se levantar da mesa (obrigatório em empresas).</li><li><strong>Alt + Tab</strong>: Alterna entre programas abertos com miniaturas visuais.</li><li><strong>Ctrl + Shift + Esc</strong>: Abre diretamente o Gerenciador de Tarefas para fechar programas travados.</li><li><strong>Win + . (ponto)</strong>: Abre o seletor nativo de emojis, símbolos matemáticos e caracteres especiais.</li></ul>',
          },
        ],
      },
      {
        order: 6,
        slug: 'windows-11-mod-6-avaliacao-certificacao',
        title: 'Módulo 6: Avaliação Final e Certificação Oficial',
        badge_label: 'Módulo 6 · Certificação',
        icon: '🏆',
        description:
          'Revisão geral das competências desenvolvidas, simulado final de proficiência e emissão do certificado oficial de conclusão.',
        tecnica_text:
          'Validação de competências práticas em ambiente Windows 11: navegação, arquivos, segurança, atalhos e manutenção básica.',
        mercado_text:
          'Comprovação formal de qualificação profissional exigida em processos seletivos e progressões de carreira.',
        portfolio_text:
          'Certificado oficial de conclusão em Windows 11 com carga horária e código verificador.',
        lessons: [
          {
            posicao: 17,
            title: 'Revisão Geral e Checklist do Profissional Digital',
            description:
              'Consolidação de todos os pontos aprendidos nos módulos 1 ao 5: navegação, arquivos com abas, atalhos e segurança.',
            duration_minutes: 15,
            content:
              '<h3>Consolidação dos Conceitos Fundamentais</h3><p>Parabéns por chegar ao módulo conclusivo da capacitação em Windows 11! Nesta aula realizamos uma síntese de todas as competências desenvolvidas ao longo do treinamento.</p><h4>Checklist de Proficiência Técnica:</h4><ul><li>Interface: fluência no Menu Iniciar, Barra de Tarefas e Ações Rápidas.</li><li>Arquivos: estrutura organizada, abas no Explorador e compactação ZIP.</li><li>Segurança: antivírus Defender ativo, backups periódicos e proteção de conta.</li><li>Multitarefa: Snap Layouts, Desktops virtuais e histórico Win+V.</li></ul>',
          },
          {
            posicao: 18,
            title: 'Simulado Prático de Avaliação Final em Windows 11',
            description:
              'Teste seus conhecimentos teóricos e práticos para validar 100% de aproveitamento do curso.',
            duration_minutes: 25,
            content:
              '<h3>Avaliação de Proficiência em Windows 11</h3><p>Responda às questões avaliativas para consolidar sua pontuação final. A aprovação nesta etapa fecha a sequência lógica do curso e libera a emissão imediata do seu certificado oficial com selo Conectinove.</p>',
          },
          {
            posicao: 19,
            title: 'Conclusão e Emissão do Certificado Oficial',
            description:
              'Orientações finais, emissão do Certificado PDF com validação por QR Code e próximos passos da sua trilha.',
            duration_minutes: 10,
            content:
              '<h3>Parabéns pela Conquista! 🎓</h3><p>Você completou todas as aulas da sequência lógica do curso <strong>Windows 11</strong>! Seu certificado foi gerado automaticamente e está disponível para download na barra superior da Sala de Aula ou na seção Certificados do seu perfil.</p><h4>Validade e Autenticidade:</h4><p>Cada certificado emitido pela plataforma possui um código de verificação criptográfico único e pode ser validado publicamente por empresas e recrutadores.</p>',
          },
        ],
      },
    ]

    // 4. Salvar ou atualizar os módulos e aulas do curso Windows 11
    let totalModulesCreatedOrUpdated = 0
    let totalLessonsCreatedOrUpdated = 0

    for (const mDef of modulesData) {
      let modRec = null
      try {
        const found = app.findRecordsByFilter(
          'course_modules',
          'course = {:cid} && order = {:order}',
          'order',
          1,
          0,
          { cid: course.id, order: mDef.order },
        )
        if (found && found.length > 0) modRec = found[0]
      } catch (_) {}

      if (!modRec) {
        modRec = new Record(modulesCol)
        modRec.set('course', course.id)
      }

      modRec.set('title', mDef.title)
      modRec.set('slug', mDef.slug)
      modRec.set('description', mDef.description)
      modRec.set('order', mDef.order)
      modRec.set('icon', mDef.icon)
      modRec.set('badge_label', mDef.badge_label)
      modRec.set('tecnica_text', mDef.tecnica_text)
      modRec.set('mercado_text', mDef.mercado_text)
      modRec.set('portfolio_text', mDef.portfolio_text)
      // IMPOSIÇÃO DE SEQUÊNCIA LÓGICA: unlock_all_lessons DEVE SER FALSE!
      modRec.set('unlock_all_lessons', false)
      modRec.set('status', 'publicado')
      modRec.set('highlight_color', '#6366f1')
      app.save(modRec)
      totalModulesCreatedOrUpdated++

      // Aulas do módulo
      for (const lDef of mDef.lessons) {
        let lessonRec = null
        try {
          const lFound = app.findRecordsByFilter(
            'classroom_lessons',
            'course_id = {:cid} && posicao = {:pos}',
            'posicao',
            1,
            0,
            { cid: course.id, pos: lDef.posicao },
          )
          if (lFound && lFound.length > 0) lessonRec = lFound[0]
        } catch (_) {}

        if (!lessonRec) {
          lessonRec = new Record(lessonsCol)
          lessonRec.set('course_id', course.id)
        }

        lessonRec.set('module_id', modRec.id)
        lessonRec.set('title', lDef.title)
        lessonRec.set('description', lDef.description)
        lessonRec.set('content', lDef.content)
        lessonRec.set('duration_minutes', lDef.duration_minutes)
        lessonRec.set('posicao', lDef.posicao)
        lessonRec.set('order', lDef.posicao)
        lessonRec.set('track', 'Informática')
        lessonRec.set('published', true)
        lessonRec.set('is_premium', false)

        // Configuração de Lab prático e Quiz integrado
        lessonRec.set(
          'lab_config',
          JSON.stringify({
            enabled: true,
            title: `Atividade Prática: ${lDef.title}`,
            estimated_minutes: 15,
            instructions: `Execute na prática no seu Windows 11 as ações descritas nesta aula. Confirme a conclusão das etapas propostas.`,
          }),
        )

        lessonRec.set(
          'quiz_config',
          JSON.stringify({
            enabled: true,
            passing_score_percent: 80,
            questions: [
              {
                id: `q_${lDef.posicao}_1`,
                statement: `Qual é o objetivo principal abordado na aula "${lDef.title}"?`,
                options: [
                  {
                    id: 'a',
                    text: 'Aplicar a técnica com precisão e método para ganho de produtividade corporativa',
                  },
                  { id: 'b', text: 'Desativar recursos essenciais do sistema operacional' },
                  { id: 'c', text: 'Excluir arquivos do sistema sem critério' },
                  { id: 'd', text: 'Nenhuma das alternativas anteriores' },
                ],
                correct_option: 'a',
                explanation:
                  'A aula desenvolve as competências técnicas e o rigor metodológico para o uso corporativo do Windows 11.',
              },
            ],
          }),
        )

        app.save(lessonRec)
        totalLessonsCreatedOrUpdated++
      }
    }

    // 5. Excluir módulos extras antigos do Windows 11 (ex.: módulo 7 antigo) para manter exatamente 6 módulos
    try {
      const extraModules = app.findRecordsByFilter(
        'course_modules',
        'course = {:cid} && order > 6',
        'order',
        20,
        0,
        { cid: course.id },
      )
      for (const exMod of extraModules) {
        try {
          app.delete(exMod)
        } catch (_) {}
      }
    } catch (_) {}

    // Excluir aulas com posição > 19 vinculadas a este curso
    try {
      const extraLessons = app.findRecordsByFilter(
        'classroom_lessons',
        'course_id = {:cid} && posicao > 19',
        'posicao',
        50,
        0,
        { cid: course.id },
      )
      for (const exL of extraLessons) {
        try {
          app.delete(exL)
        } catch (_) {}
      }
    } catch (_) {}

    console.log(
      `[0185_rebuild_windows_11] Concluído: Curso Windows 11 reestruturado com ${totalModulesCreatedOrUpdated} módulos e ${totalLessonsCreatedOrUpdated} aulas práticas com sequência estrita habilitada.`,
    )
  },
  (_app) => {},
)
