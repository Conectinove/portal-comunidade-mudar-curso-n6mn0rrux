// pocketbase/migrations/0174_seed_gestao_em_tecnologia_serpro_track_and_courses.js
// Criação da Trilha "Gestão em Tecnologia - SERPRO" e dos cursos com módulo completo (grade pedagógica IA Turbo)
// 12 Cursos: Canva, Corel Draw X8, Digitação Interativa, Excel Básico e Avançado, Illustrator 2022,
// InDesign, Introdução a Informática, Microsoft Word (já existente), PhotoShop CC, Power Point,
// Segurança na Internet, Windows 11.
// Identidade visual Trilha Informática / Tecnologia: #6366f1 e Inter.

migrate(
  (app) => {
    const coursesCol = app.findCollectionByNameOrId('courses')
    const modulesCol = app.findCollectionByNameOrId('course_modules')
    const lessonsCol = app.findCollectionByNameOrId('classroom_lessons')
    const tracksCol = app.findCollectionByNameOrId('learning_tracks')
    if (!coursesCol || !modulesCol || !lessonsCol || !tracksCol) return

    // 1. Localizar usuário admin para vincular a trilha
    let adminUserId = 'drcox5vr49xsgc9'
    try {
      const adminUser = app.findFirstRecordByFilter(
        'users',
        'role = "admin_master" || role = "admin"',
      )
      if (adminUser) adminUserId = adminUser.id
    } catch (_) {
      try {
        const ronaldo = app.findFirstRecordByData('users', 'email', 'ronaldoconectinove@gmail.com')
        if (ronaldo) adminUserId = ronaldo.id
      } catch (_) {}
    }

    // 2. Dados dos 11 novos cursos (Microsoft Word será reutilizado)
    const newCoursesDefinitions = [
      {
        title: 'Canva',
        slug: 'canva',
        description:
          'Design gráfico ágil e comunicação visual descomplicada: crie apresentações, identidades visuais, relatórios corporativos e posts profissionais com o Canva.',
        coverKeyword: 'canva graphic design visual presentation',
        bannerKeyword: 'abstract graphic design creative banner purple',
        modules: [
          {
            order: 1,
            title: 'Introdução ao Canva',
            icon: '🎨',
            badge_label: 'Módulo 1',
            description:
              'Apresentação da ferramenta, interface, planos, configuração de equipe e primeiros passos no design ágil.',
            tecnica_text:
              'Interface, criação de conta, navegação por templates e configuração de dimensões personalizadas.',
            mercado_text:
              'Produção rápida de peças gráficas para comunicação interna, marketing e relatórios executivos.',
            portfolio_text: 'Primeiro kit de boas-vindas e banner corporativo criado do zero.',
            lessons: [
              {
                order: 1,
                title: 'Visão Geral do Canva e Configuração do Espaço de Trabalho',
                duration: 15,
                description:
                  'Conheça o ecossistema do Canva, tipos de planos e como organizar projetos e pastas de equipe.',
              },
              {
                order: 2,
                title: 'Navegação por Templates e Criação de Documentos',
                duration: 18,
                description:
                  'Como escolher templates adequados e ajustar dimensões para padrões corporativos e mídias digitais.',
              },
              {
                order: 3,
                title: 'Elementos Visuais Básicos: Formas, Linhas e Ícones',
                duration: 20,
                description:
                  'Uso estratégico de elementos gráficos para estruturar layouts limpos e profissionais.',
              },
            ],
          },
          {
            order: 2,
            title: 'Fundamentos e Identidade Visual no Canva',
            icon: '🎯',
            badge_label: 'Módulo 2',
            description:
              'Teoria das cores, hierarquia tipográfica, alinhamento e criação do kit de marca.',
            tecnica_text:
              'Kit de marca (Brand Kit), paletas de cores harmônicas, contrastes acessíveis e fontes corporativas.',
            mercado_text:
              'Padronização da identidade institucional da organização em todos os materiais de comunicação.',
            portfolio_text: 'Manual básico de identidade visual e guia de estilo montado no Canva.',
            lessons: [
              {
                order: 1,
                title: 'Kit de Marca: Cores, Fontes e Logotipos',
                duration: 20,
                description:
                  'Centralize a identidade corporativa configurando o Brand Kit para manter coerência em todas as peças.',
              },
              {
                order: 2,
                title: 'Tipografia e Hierarquia de Informação',
                duration: 18,
                description:
                  'Como combinar fontes, trabalhar pesos e guiar o olhar do leitor com clareza visual.',
              },
              {
                order: 3,
                title: 'Alinhamento, Espaçamento e Réguas de Precisão',
                duration: 15,
                description:
                  'Técnicas de alinhamento milimétrico, guias magnéticas e agrupamento para designs equilibrados.',
              },
            ],
          },
          {
            order: 3,
            title: 'Design Corporativo: Apresentações e Relatórios',
            icon: '📊',
            badge_label: 'Módulo 3',
            description:
              'Criação de slides executivos, infográficos, relatórios anuais e dashboards visuais no Canva.',
            tecnica_text:
              'Estruturação de slides, gráficos dinâmicos, tabelas comparativas e exportação em PDF de alta qualidade.',
            mercado_text:
              'Comunicação executiva de alto impacto para reuniões de diretoria, pitches e prestação de contas.',
            portfolio_text:
              'Apresentação executiva completa com 10 slides e infográfico comparativo.',
            lessons: [
              {
                order: 1,
                title: 'Apresentações Executivas de Alto Impacto',
                duration: 22,
                description:
                  'Como montar decks corporativos que comunicam resultados sem poluição visual.',
              },
              {
                order: 2,
                title: 'Infográficos e Visualização de Dados',
                duration: 20,
                description:
                  'Transforme dados e números complexos em gráficos intuitivos e atrativos.',
              },
              {
                order: 3,
                title: 'Relatórios Formais e Propostas em PDF',
                duration: 20,
                description:
                  'Diagramação de relatórios técnicos, propostas comerciais e catálogos com paginação.',
              },
            ],
          },
          {
            order: 4,
            title: 'Recursos Avançados e Inteligência Artificial',
            icon: '⚡',
            badge_label: 'Módulo 4',
            description:
              'Uso de IA no Canva (Magic Studio): geração de imagens, edição mágica, remoção de fundo e animação.',
            tecnica_text:
              'Ferramentas do Magic Studio, edição de fotos avançada, mockups realistas e animações de página.',
            mercado_text:
              'Aumento expressivo de produtividade aplicando recursos generativos nas rotinas de design.',
            portfolio_text: 'Conjunto de mockups corporativos e arte animada interativa com IA.',
            lessons: [
              {
                order: 1,
                title: 'Magic Studio: Escrita e Edição com IA',
                duration: 20,
                description:
                  'Automatize redação de títulos, tradução de materiais e redimensionamento inteligente.',
              },
              {
                order: 2,
                title: 'Edição Avançada de Imagens e Mockups Realistas',
                duration: 18,
                description:
                  'Remoção de fundos em 1 clique, expansão mágica e aplicação de designs em produtos e telas.',
              },
              {
                order: 3,
                title: 'Animações Dinâmicas e Vídeos Curtos',
                duration: 20,
                description:
                  'Crie transições fluidas e vídeos curtos para apresentações e comunicações internas.',
              },
            ],
          },
          {
            order: 5,
            title: 'Atividades Práticas',
            icon: '🛠️',
            badge_label: 'Módulo 5',
            description:
              'Laboratório prático: produção de um kit completo de comunicação corporativa para um projeto real.',
            tecnica_text:
              'Briefing, planejamento de arte, execução das peças e validação de resolução para impressão e web.',
            mercado_text:
              'Comprovação prática de habilidade em entregar demandas reais com velocidade e padrão técnico.',
            portfolio_text: 'Kit completo de comunicação institucional publicado no portfólio.',
            lessons: [
              {
                order: 1,
                title: 'Laboratório Guiado: Kit Corporativo Completo',
                duration: 30,
                description:
                  'Passo a passo da concepção à entrega de uma campanha institucional completa.',
              },
              {
                order: 2,
                title: 'Revisão Técnica, Fechamento de Arquivo e Exportação',
                duration: 20,
                description:
                  'Checklist de sangria, cores RGB/CMYK, formatos PNG, PDF para impressão e links interativos.',
              },
            ],
          },
          {
            order: 6,
            title: 'Vídeos Recomendados',
            icon: '🎬',
            badge_label: 'Módulo 6',
            description:
              'Curadoria de cases reais de marcas que escalaram sua produção visual e tendências de design ágil.',
            tecnica_text:
              'Análise de cases de sucesso em design de apresentações e identidade visual contemporânea.',
            mercado_text:
              'Visão crítica de mercado sobre estética, comunicação acessível e tendências de design corporativo.',
            portfolio_text: 'Ficha de síntese reflexiva sobre design ágil e aplicação no SERPRO.',
            lessons: [
              {
                order: 1,
                title: 'Estudo de Caso: Padronização Visual em Grandes Empresas',
                duration: 25,
                description:
                  'Como grandes organizações mantêm governança de marca com times descentralizados no Canva.',
              },
              {
                order: 2,
                title: 'Tendências Globais de Design e Comunicação Visual',
                duration: 20,
                description:
                  'Minimalismo funcional, microinterações e tendências visuais para os próximos anos.',
              },
            ],
          },
          {
            order: 7,
            title: 'Conclusão',
            icon: '🏆',
            badge_label: 'Módulo 7',
            description:
              'Revisão das competências desenvolvidas, próximos passos e certificação profissional em Canva.',
            tecnica_text:
              'Checklist final de competências em design visual rápido e comunicação eficiente.',
            mercado_text:
              'Apresentação do portfólio consolidado para oportunidades e progressão funcional.',
            portfolio_text: 'Certificado oficial e portfólio de peças visuais homologado.',
            lessons: [
              {
                order: 1,
                title: 'Revisão Integrada e Boas Práticas Contínuas',
                duration: 15,
                description:
                  'Consolidação das diretrizes de design, consistência visual e organização de repositórios.',
              },
              {
                order: 2,
                title: 'Certificação Oficial e Portfólio de Design Ágil',
                duration: 15,
                description:
                  'Orientações para emissão de certificado e publicação do portfólio no perfil profissional.',
              },
            ],
          },
        ],
      },
      {
        title: 'Corel Draw X8',
        slug: 'corel-draw-x8',
        description:
          'Ilustração vetorial, diagramação técnica e comunicação visual impressa: domine curvas bézier, soldagem, efeitos e pré-impressão com Corel Draw X8.',
        coverKeyword: 'coreldraw vector illustration graphic design print',
        bannerKeyword: 'abstract vector design colorful shapes banner',
        modules: [
          {
            order: 1,
            title: 'Introdução ao Corel Draw X8',
            icon: '✒️',
            badge_label: 'Módulo 1',
            description:
              'Conhecendo a interface do Corel X8, espaço de trabalho, ferramentas essenciais e criação de pranchas.',
            tecnica_text:
              'Gerenciador de objetos, janelas de encaixe, paleta de cores padrão e configuração de páginas.',
            mercado_text:
              'Compreensão do ecossistema de birôs de impressão, gráficas e sinalização visual corporativa.',
            portfolio_text: 'Arquivo modelo de gabarito técnico com sangria e marcas de corte.',
            lessons: [
              {
                order: 1,
                title: 'Interface e Espaço de Trabalho do Corel Draw X8',
                duration: 15,
                description:
                  'Personalização da barra de ferramentas, janelas de encaixe e configuração de unidades de medida.',
              },
              {
                order: 2,
                title: 'Criando Documentos: Dimensões, Sangria e Margens de Segurança',
                duration: 18,
                description:
                  'Parâmetros técnicos para projetos destinados a corte, vinco e acabamentos gráficos.',
              },
              {
                order: 3,
                title: 'Formas Básicas e Transformações Geométricas',
                duration: 20,
                description:
                  'Retângulos, elipses, polígonos, espelhamento, rotação e coordenadas exatas.',
              },
            ],
          },
          {
            order: 2,
            title: 'Fundamentos de Vetorização e Curvas Bézier',
            icon: '📐',
            badge_label: 'Módulo 2',
            description:
              'Ferramenta Caneta, B-Spline, controle de nós, curvatura e vetorização manual precisa.',
            tecnica_text:
              'Manipulação de nós suaves, simétricos e cúspides; ferramenta forma e conversão em curvas.',
            mercado_text:
              'Redesenho de marcas, vetorização de croquis e criação de ilustrações técnicas industriais.',
            portfolio_text:
              'Vetorização completa de um logotipo corporativo complexo com malha geométrica.',
            lessons: [
              {
                order: 1,
                title: 'Dominando a Ferramenta Forma e Tipos de Nós',
                duration: 20,
                description:
                  'Entenda nós cúspide, suave e simétrico para desenhar qualquer curva sem irregularidades.',
              },
              {
                order: 2,
                title: 'Vetorização Manual com Caneta e B-Spline',
                duration: 25,
                description:
                  'Prática de contorno de imagens rasterizadas com economia de nós e máxima fidelidade.',
              },
              {
                order: 3,
                title: 'Operações Booleanas: Soldar, Aparar e Interseção',
                duration: 20,
                description:
                  'Combinação inteligente de formas para criar silhuetas e símbolos complexos.',
              },
            ],
          },
          {
            order: 3,
            title: 'Tipografia, Cores e Efeitos Especiais',
            icon: '🎨',
            badge_label: 'Módulo 3',
            description:
              'Texto artístico vs. parágrafo, gradientes, lentes, extrusão 3D, sombra e transparência interativa.',
            tecnica_text:
              'Preenchimento gradiente interativo, malha de preenchimento, powerclip e texto ao longo do caminho.',
            mercado_text:
              'Desenvolvimento de sinalização corporativa, crachás de segurança e layouts publicitários.',
            portfolio_text:
              'Cartaz publicitário de evento institucional com PowerClip e texto modelado.',
            lessons: [
              {
                order: 1,
                title: 'Tipografia Avançada: Texto ao Longo do Caminho e Envoltório',
                duration: 20,
                description:
                  'Ajuste textos sobre curvas, adapte fontes em selos circulares e faça diagramação técnica.',
              },
              {
                order: 2,
                title: 'Preenchimentos Especiais: Gradientes, Texturas e Malha',
                duration: 22,
                description:
                  'Crie gradientes realistas, simule iluminação e aplique preenchimento por malha.',
              },
              {
                order: 3,
                title: 'Efeitos Interativos: PowerClip, Extrusão e Sombreamento',
                duration: 25,
                description:
                  'Insira gráficos em recipientes (PowerClip) e aplique sombras suaves sem serrilhamento.',
              },
            ],
          },
          {
            order: 4,
            title: 'Fechamento de Arquivo e Pré-Impressão',
            icon: '🖨️',
            badge_label: 'Módulo 4',
            description:
              'Gerenciamento de cores CMYK/Pantone, conversão em curvas, separação de cores e PDF/X-1a.',
            tecnica_text:
              'Preflight nativo, conversão de fontes em curvas, resolução de bitmaps e geração de PDF/X-1a.',
            mercado_text:
              'Garantia de fidelidade de cor e ausência de erros em gráficas expressas e offset de grande porte.',
            portfolio_text:
              'Arquivo pronto para envio com folha de prova e especificações técnicas de impressão.',
            lessons: [
              {
                order: 1,
                title: 'Gerenciamento de Cores: RGB, CMYK e Paleta Pantone',
                duration: 20,
                description:
                  'Diferenças de gamut de cores, conversão de perfis ICC e uso de tintas especiais.',
              },
              {
                order: 2,
                title: 'Checklist de Pré-impressão (Preflight)',
                duration: 20,
                description:
                  'Verificação de fontes ausentes, resolução mínima de 300 DPI e sobreposição de tintas (overprint).',
              },
              {
                order: 3,
                title: 'Exportação Profissional em PDF/X-1a e Arquivos de Corte',
                duration: 22,
                description:
                  'Geração de arquivos finais com marcas de corte, registro e gabaritos para corte a laser.',
              },
            ],
          },
          {
            order: 5,
            title: 'Atividades Práticas',
            icon: '🛠️',
            badge_label: 'Módulo 5',
            description:
              'Laboratório prático: criação de um manual de identidade visual e projeto completo de sinalização predial.',
            tecnica_text:
              'Desenvolvimento de pranchas técnicas com cotas, escala e especificação de materiais.',
            mercado_text:
              'Aplicação em projetos de sinalização de edifícios governamentais e escritórios corporativos.',
            portfolio_text: 'Projeto vetorial de sinalização predial completo em Corel Draw X8.',
            lessons: [
              {
                order: 1,
                title: 'Laboratório: Projeto de Sinalização e Identidade Visual',
                duration: 30,
                description:
                  'Construa placas de sinalização interna e crachás funcionais em escala precisa.',
              },
              {
                order: 2,
                title: 'Montagem de Prancha Técnica de Apresentação',
                duration: 20,
                description:
                  'Organize o manual de aplicação da marca com diretrizes de uso e restrições.',
              },
            ],
          },
          {
            order: 6,
            title: 'Vídeos Recomendados',
            icon: '🎬',
            badge_label: 'Módulo 6',
            description:
              'Estudos de caso da indústria gráfica sobre fluxo de trabalho, acabamentos especiais e birôs de corte.',
            tecnica_text:
              'Análise de processos gráficos: hot-stamping, verniz localizado e corte e vinco industrial.',
            mercado_text:
              'Conhecimento prático da cadeia de suprimentos de comunicação visual e gráfica.',
            portfolio_text:
              'Resumo crítico sobre melhores práticas de pré-impressão e acabamentos.',
            lessons: [
              {
                order: 1,
                title: 'Bastidores da Gráfica: Do Arquivo Digital à Impressão Final',
                duration: 25,
                description:
                  'Entenda como os birôs processam seu PDF e evite os 10 erros mais comuns de pré-impressão.',
              },
              {
                order: 2,
                title: 'Evolução da Comunicação Visual e Sinalização Técnica',
                duration: 20,
                description:
                  'Materiais modernos: ACM, acrílico, vinil adesivo e corte computadorizado.',
              },
            ],
          },
          {
            order: 7,
            title: 'Conclusão',
            icon: '🏆',
            badge_label: 'Módulo 7',
            description:
              'Síntese das competências vetoriais desenvolvidas e validação para certificação oficial.',
            tecnica_text:
              'Avaliação de proficiência em curvas bézier, tipografia técnica e fechamento de arquivos.',
            mercado_text:
              'Habilitação profissional para desenvolvimento de projetos gráficos institucionais.',
            portfolio_text: 'Certificado de conclusão em Corel Draw X8 e portfólio técnico.',
            lessons: [
              {
                order: 1,
                title: 'Revisão dos Fundamentos Vetoriais e Dicas de Eficiência',
                duration: 15,
                description:
                  'Atalhos de produtividade, organização de camadas e bibliotecas de símbolos no Corel Draw.',
              },
              {
                order: 2,
                title: 'Encerramento e Emissão do Certificado Oficial',
                duration: 15,
                description: 'Consolidação das entregas no portfólio da comunidade e certificação.',
              },
            ],
          },
        ],
      },
      {
        title: 'Digitação Interativa',
        slug: 'digitacao-interativa',
        description:
          'Desenvolva alta velocidade e precisão no teclado pelo método touch-typing: ergonomia, posicionamento de dedos, teclado alfanumérico e numérico.',
        coverKeyword: 'typing keyboard typing tutor technology computer',
        bannerKeyword: 'abstract keyboard technology coding modern banner',
        modules: [
          {
            order: 1,
            title: 'Introdução à Digitação Interativa',
            icon: '⌨️',
            badge_label: 'Módulo 1',
            description:
              'Princípios do método touch-typing, história do layout QWERTY/ABNT2 e benefícios da digitação rápida.',
            tecnica_text:
              'Reconhecimento das teclas-guia F e J, layout ABNT2 com Ç e divisão lógica das mãos.',
            mercado_text:
              'Aumento direto de produtividade profissional em rotinas administrativas e redação técnica.',
            portfolio_text: 'Teste inicial de WPM (palavras por minuto) e acurácia de partida.',
            lessons: [
              {
                order: 1,
                title: 'Por que Dominar a Digitação sem Olhar para o Teclado',
                duration: 15,
                description:
                  'Benefícios cognitivos e de velocidade da digitação pelo método às cegas (touch typing).',
              },
              {
                order: 2,
                title: 'O Teclado Brasileiro ABNT2: Estrutura e Diferenciais',
                duration: 15,
                description:
                  'Compreenda a tecla Ç, AltGr, teclas mortas de acentuação e mapa de caracteres especiais.',
              },
              {
                order: 3,
                title: 'As Teclas-Guia F e J: Posição Base das Mãos',
                duration: 18,
                description:
                  'Treino de localização tátil dos ressaltos nas teclas F e J para repouso correto dos dedos.',
              },
            ],
          },
          {
            order: 2,
            title: 'Ergonomia e Saúde no Trabalho Digital',
            icon: '🧘',
            badge_label: 'Módulo 2',
            description:
              'Postura correta, altura da cadeira, alinhamento dos punhos e prevenção de LER/DORT.',
            tecnica_text:
              'Norma Regulamentadora NR-17, pausas ativas, exercícios de alongamento e ergonomia de punhos.',
            mercado_text:
              'Prevenção de afastamentos, saúde laboral sustentável e aumento de resistência ao digitar.',
            portfolio_text: 'Checklist pessoal de adequação ergonômica da estação de trabalho.',
            lessons: [
              {
                order: 1,
                title: 'Postura Corporal Correta e Ajuste da Cadeira e Monitor',
                duration: 15,
                description:
                  'Ângulos corretos de 90° nos cotovelos e joelhos e altura da linha dos olhos no monitor.',
              },
              {
                order: 2,
                title: 'Posicionamento dos Punhos e Prevenção de LER/DORT',
                duration: 18,
                description:
                  'Como manter punhos neutros sem apoiar o peso nas quinas da mesa durante a digitação.',
              },
              {
                order: 3,
                title: 'Pausas Ativas e Micro-Alongamentos Diários',
                duration: 15,
                description:
                  'Série de 5 minutos de alongamentos de dedos, antebraços e ombros para rotinas intensas.',
              },
            ],
          },
          {
            order: 3,
            title: 'Fileira Guia e Fileiras Superior e Inferior',
            icon: '🎯',
            badge_label: 'Módulo 3',
            description:
              'Mapeamento progressivo dedo a dedo: ASDF / JKLÇ, expansão para QWERTY e ZXCVB.',
            tecnica_text:
              'Exercícios de repetição muscular, alcance dos dedos sem mover os braços e ritmo constante.',
            mercado_text:
              'Eliminação definitiva do hábito de "catar milho" e aumento da velocidade sustentável.',
            portfolio_text:
              'Relatório de evolução com taxa de precisão acima de 95% em palavras do cotidiano.',
            lessons: [
              {
                order: 1,
                title: 'Dominando a Fileira Guia: ASDFG e ÇLKJH',
                duration: 20,
                description:
                  'Treinos focados na fileira central até automatizar a memória muscular de cada dedo.',
              },
              {
                order: 2,
                title: 'Subindo para a Fileira Superior: QWERTYUIOP',
                duration: 22,
                description:
                  'Técnica de extensão dos dedos para alcançar a linha superior retornando à base.',
              },
              {
                order: 3,
                title: 'Descendo para a Fileira Inferior: ZXCVBNM',
                duration: 22,
                description:
                  'Coordenação fina para alcançar as teclas inferiores mantendo o ritmo de batidas.',
              },
            ],
          },
          {
            order: 4,
            title: 'Pontuação, Acentuação e Teclado Numérico',
            icon: '🔢',
            badge_label: 'Módulo 4',
            description:
              'Uso ágil de Shift, acentos agudo/til/circunflexo/crase e domínio do teclado numérico comercial.',
            tecnica_text:
              'Coordenação bimanual para teclas Shift, lógica de acentos em duas etapas e digitação no Numpad.',
            mercado_text:
              'Entrada rápida e precisa de dados fiscais, planilhas orçamentárias e contratos formais.',
            portfolio_text:
              'Demonstração de digitação de parágrafo formal completo com acentuação e números sem erros.',
            lessons: [
              {
                order: 1,
                title: 'Acentuação no Padrão Brasileiro: Agudo, Til, Circunflexo e Crase',
                duration: 20,
                description:
                  'Automatize a sequência lógica de teclar o acento antes da vogal sem travamentos.',
              },
              {
                order: 2,
                title: 'Sinais de Pontuação e Caracteres Especiais com Shift e AltGr',
                duration: 20,
                description:
                  'Parênteses, aspas, barras, cifrão, porcentagem e atalhos rápidos com teclas modificadoras.',
              },
              {
                order: 3,
                title: 'Domínio do Teclado Numérico (Numpad) para Finanças e Dados',
                duration: 22,
                description:
                  'Técnica de 10 teclas com ponto cego no número 5 para inserção ultrarrápida de valores.',
              },
            ],
          },
          {
            order: 5,
            title: 'Atividades Práticas',
            icon: '🛠️',
            badge_label: 'Módulo 5',
            description:
              'Laboratório de velocidade e precisão: bateria de testes com textos jurídicos, técnicos e corporativos.',
            tecnica_text: 'Medição em WPM bruto vs. WPM líquido descontando penalidades por erro.',
            mercado_text: 'Certificação de velocidade para processos seletivos e editais públicos.',
            portfolio_text:
              'Histórico de sessões de digitação com meta atingida de 45+ WPM com 98% de precisão.',
            lessons: [
              {
                order: 1,
                title: 'Laboratório de Velocidade: Textos Corporativos e Oficiais',
                duration: 25,
                description:
                  'Pratique digitação de memorandos, pareceres e termos contratuais com cronômetro ativo.',
              },
              {
                order: 2,
                title: 'Desafio de Acurácia: Eliminando Vícios de Teclado',
                duration: 25,
                description:
                  'Estratégias para reduzir o uso do Backspace desacelerando temporariamente para ganhar precisão.',
              },
            ],
          },
          {
            order: 6,
            title: 'Vídeos Recomendados',
            icon: '🎬',
            badge_label: 'Módulo 6',
            description:
              'Curadoria de palestras sobre produtividade de escrita, campeonato mundial de digitação e tecnologia.',
            tecnica_text:
              'Comparação de switches mecânicos, teclados ergonômicos ortolineares e layouts alternativos.',
            mercado_text:
              'Compreensão de equipamentos profissionais para alta performance de escrita contínua.',
            portfolio_text:
              'Síntese de aprendizados sobre hardware de escrita e ergonomia aplicada.',
            lessons: [
              {
                order: 1,
                title: 'A Ciência da Velocidade: Como Digitadores Ultrapassam 120 WPM',
                duration: 20,
                description:
                  'Análise biomecânica dos campeões mundiais de digitação e princípios aplicáveis ao trabalho diário.',
              },
              {
                order: 2,
                title: 'Teclados Ergonômicos e Tipos de Switches Mecânicos',
                duration: 20,
                description:
                  'Guia de escolha de teclados ergonômicos (split) e tipos de acionamento para conforto diário.',
              },
            ],
          },
          {
            order: 7,
            title: 'Conclusão',
            icon: '🏆',
            badge_label: 'Módulo 7',
            description:
              'Teste final de velocidade, metas de manutenção diária e emissão do certificado de proficiência.',
            tecnica_text: 'Avaliação auditada de palavras por minuto e precisão em texto longo.',
            mercado_text:
              'Comprovação curricular de destreza em digitação para funções administrativas e técnicas.',
            portfolio_text:
              'Certificado de proficiência em digitação rápida com laudo de WPM registrado.',
            lessons: [
              {
                order: 1,
                title: 'Rotina de Manutenção: 5 Minutos Diários de Aquecimento',
                duration: 15,
                description:
                  'Como manter o cérebro afiado com exercícios rápidos de aquecimento antes de iniciar o expediente.',
              },
              {
                order: 2,
                title: 'Avaliação Final e Emissão do Certificado Oficial',
                duration: 15,
                description:
                  'Execução do teste oficial de certificação e emissão do selo de velocidade de digitação.',
              },
            ],
          },
        ],
      },
      {
        title: 'Excel Básico e Avançado',
        slug: 'excel-basico-e-avancado',
        description:
          'Formação completa em planilhas eletrônicas corporativas: do PROCV/PROCX, fórmulas lógicas e tabelas dinâmicas a dashboards e macros para tomada de decisão.',
        coverKeyword: 'excel spreadsheet business data analytics charts',
        bannerKeyword: 'abstract financial chart spreadsheet gradient banner',
        modules: [
          {
            order: 1,
            title: 'Introdução ao Excel Básico e Avançado',
            icon: '📊',
            badge_label: 'Módulo 1',
            description:
              'Estrutura de pastas de trabalho, células, tipos de dados, operadores matemáticos e formatação profissional.',
            tecnica_text:
              'Endereçamento de células (relativo, absoluto e misto com $), operadores básicos e atalhos essenciais.',
            mercado_text:
              'Organização de controles operacionais, despesas departamentais e listas organizadas.',
            portfolio_text:
              'Planilha de controle orçamentário mensal formatada com cabeçalhos executivos.',
            lessons: [
              {
                order: 1,
                title: 'Interface do Excel, Faixa de Opções e Pastas de Trabalho',
                duration: 18,
                description:
                  'Conheça a estrutura de linhas, colunas, células e principais atalhos de produtividade.',
              },
              {
                order: 2,
                title: 'Entrada de Dados, Tipos de Dados e Operadores Matemáticos',
                duration: 20,
                description:
                  'Diferença entre texto, número, data e uso correto de adição, subtração, multiplicação e divisão.',
              },
              {
                order: 3,
                title: 'Bloqueio de Células: Referências Relativas, Absolutas e Mistas ($)',
                duration: 22,
                description:
                  'Domine a fixação de referências para replicar fórmulas sem corromper cálculos com a tecla F4.',
              },
            ],
          },
          {
            order: 2,
            title: 'Fórmulas Lógicas, Estatísticas e de Texto',
            icon: '🧮',
            badge_label: 'Módulo 2',
            description:
              'Domínio das funções essenciais: SOMA, MÉDIA, CONT.VALORES, SE, E, OU, SOMASE, CONT.SE e manipulação de texto.',
            tecnica_text:
              'Sintaxe de fórmulas condicionais simples e aninhadas; funções CONCAT, TEXTO, MAIÚSCULA e ARRUMAR.',
            mercado_text:
              'Automação de regras de aprovação de crédito, classificação de prioridades e relatórios de vendas.',
            portfolio_text: 'Calculadora de comissões e indicadores com regras lógicas aninhadas.',
            lessons: [
              {
                order: 1,
                title: 'Fórmulas Básicas: SOMA, MÉDIA, MÍNIMO, MÁXIMO e CONT.SE',
                duration: 20,
                description:
                  'Cálculos estatísticos rápidos e contagens condicionais para análise de conjuntos de dados.',
              },
              {
                order: 2,
                title: 'A Função SE Simples e Composta com Operadores E/OU',
                duration: 25,
                description:
                  'Como criar lógica de decisão automática para aprovação, status e alertas automáticos.',
              },
              {
                order: 3,
                title: 'SOMASE e SOMASES: Totalizadores Condicionais Avançados',
                duration: 25,
                description:
                  'Some valores filtrados por múltiplos critérios temporais, departamentais e operacionais.',
              },
            ],
          },
          {
            order: 3,
            title: 'Funções de Busca e Referência: PROCV, ÍNDICE/CORRESP e PROCX',
            icon: '🔍',
            badge_label: 'Módulo 3',
            description:
              'Cruze bases de dados de forma infalível: de PROCV tradicional à revolução moderna do PROCX e ÍNDICE/CORRESP.',
            tecnica_text:
              'Busca exata vs. aproximada, tratamento de erros com SEERRO, e vantagens do PROCX bidirecional.',
            mercado_text:
              'Cruzamento de cadastros governamentais, conciliação de pagamentos e auditoria de planilhas.',
            portfolio_text:
              'Sistema de consulta cadastral e orçamentária automatizado com PROCX e SEERRO.',
            lessons: [
              {
                order: 1,
                title: 'PROCV Clássico: Funcionamento, Limitações e Boas Práticas',
                duration: 22,
                description:
                  'Busca vertical de valores em tabelas de apoio, correspondência exata e tratamento com SEERRO.',
              },
              {
                order: 2,
                title: 'A Dupla Poderosa: ÍNDICE e CORRESP para Buscas Flexíveis',
                duration: 25,
                description:
                  'Como buscar à esquerda e criar pesquisas bidirecionais imunes à inserção de novas colunas.',
              },
              {
                order: 3,
                title: 'PROCX Moderno: A Função Definitiva de Busca do Excel',
                duration: 25,
                description:
                  'Busca em qualquer direção, valor se não encontrado nativo e busca aproximada inteligente.',
              },
            ],
          },
          {
            order: 4,
            title: 'Tabelas Dinâmicas, Gráficos e Dashboards Executivos',
            icon: '📈',
            badge_label: 'Módulo 4',
            description:
              'Transformação de dados brutos em resumos dinâmicos, segmentação de dados, linha do tempo e painéis executivos.',
            tecnica_text:
              'Campos calculados, agrupamentos por mês/ano, formatação condicional por regras e gráficos dinâmicos interativos.',
            mercado_text:
              'Construção de relatórios de gestão estratégica para diretoria e lideranças técnicas.',
            portfolio_text:
              'Dashboard executivo completo de indicadores de TI e gestão com filtros interativos.',
            lessons: [
              {
                order: 1,
                title: 'Criando e Formatando Tabelas Oficiais no Excel',
                duration: 20,
                description:
                  'Benefícios de usar Tabelas (Ctrl+L/T): expansão automática de fórmulas e referências estruturadas.',
              },
              {
                order: 2,
                title: 'Tabela Dinâmica: Agrupamento, Percentuais e Campos Calculados',
                duration: 28,
                description:
                  'Resuma milhares de linhas em segundos, crie visões mensais e calcule margens percentuais.',
              },
              {
                order: 3,
                title: 'Montagem de Dashboard com Gráficos Dinâmicos e Segmentação de Dados',
                duration: 30,
                description:
                  'Conecte múltiplos gráficos dinâmicos a segmentadores de dados (Slicers) em um painel executivo elegante.',
              },
            ],
          },
          {
            order: 5,
            title: 'Atividades Práticas',
            icon: '🛠️',
            badge_label: 'Módulo 5',
            description:
              'Laboratório prático: modelagem de uma planilha completa de auditoria de dados e planejamento de capacidade do SERPRO.',
            tecnica_text:
              'Validação de dados com listas suspensas, proteção de células com senha e fórmulas aninhadas.',
            mercado_text:
              'Entrega de ferramentas operacionais prontas para uso corporativo por equipes multidisciplinares.',
            portfolio_text:
              'Planilha corporativa blindada com validação, fórmulas avançadas e dashboard integrado.',
            lessons: [
              {
                order: 1,
                title: 'Laboratório Prático: Validação de Dados e Proteção de Planilha',
                duration: 25,
                description:
                  'Crie listas suspensas dinâmicas, restrinja entradas erradas e proteja fórmulas contra edição acidental.',
              },
              {
                order: 2,
                title: 'Estudo de Caso Prático: Auditoria e Conciliação de Dados em Larga Escala',
                duration: 30,
                description:
                  'Identifique divergências entre duas bases extensas utilizando PROCX, formatação condicional e filtros.',
              },
            ],
          },
          {
            order: 6,
            title: 'Vídeos Recomendados',
            icon: '🎬',
            badge_label: 'Módulo 6',
            description:
              'Curadoria de palestras sobre o futuro do Excel com IA (Copilot), modelagem financeira e automação.',
            tecnica_text: 'Introdução ao ecossistema Power Query e integração com Power BI.',
            mercado_text:
              'Visão de carreira para especialistas em análise de dados e automação de planilhas.',
            portfolio_text:
              'Relatório reflexivo sobre modernização de processos analíticos via Excel e IA.',
            lessons: [
              {
                order: 1,
                title: 'O Futuro das Planilhas: Excel Integrado ao Power BI e IA Copilot',
                duration: 25,
                description:
                  'Como a inteligência artificial generativa está acelerando a análise e visualização de dados.',
              },
              {
                order: 2,
                title: 'Introdução ao Power Query: O Fim do Copiar e Colar Diário',
                duration: 25,
                description:
                  'Conceito de ETL (Extrair, Transformar e Carregar) para automatizar importações repetitivas de arquivos.',
              },
            ],
          },
          {
            order: 7,
            title: 'Conclusão',
            icon: '🏆',
            badge_label: 'Módulo 7',
            description:
              'Síntese das competências em Excel Básico e Avançado, orientações de carreira e certificação oficial.',
            tecnica_text:
              'Revisão das 10 fórmulas mais exigidas em entrevistas e rotinas corporativas.',
            mercado_text:
              'Certificação de peso no currículo para áreas administrativas, de TI, finanças e gestão pública.',
            portfolio_text:
              'Certificado de conclusão de Excel Básico e Avançado com portfólio de planilhas anexado.',
            lessons: [
              {
                order: 1,
                title: 'Checklist Definitivo do Analista de Excel',
                duration: 15,
                description:
                  'Boas práticas de documentação de planilhas, nomes de intervalos e limpeza de modelos antigos.',
              },
              {
                order: 2,
                title: 'Encerramento e Emissão do Certificado Oficial',
                duration: 15,
                description:
                  'Finalização do curso, publicação das planilhas no portfólio da comunidade e emissão do certificado.',
              },
            ],
          },
        ],
      },
      {
        title: 'Illustrator 2022',
        slug: 'illustrator-2022',
        description:
          'Design vetorial profissional de padrão internacional: crie ilustrações escaláveis, ícones, logotipos, tipografia estilizada e arte para interfaces e impressão.',
        coverKeyword: 'illustrator vector graphics design branding logos',
        bannerKeyword: 'abstract illustrator vector orange yellow gradient banner',
        modules: [
          {
            order: 1,
            title: 'Introdução ao Illustrator 2022',
            icon: '✒️',
            badge_label: 'Módulo 1',
            description:
              'Espaço de trabalho do Adobe Illustrator 2022, pranchetas múltiplas, modos de cor e ferramentas essenciais.',
            tecnica_text:
              'Painel Propriedades, Pranchetas (Artboards), atalhos de navegação e modos de visualização (GPU/CPU).',
            mercado_text:
              'Padrão da indústria criativa para branding, agências digitais e interfaces de software.',
            portfolio_text:
              'Prancheta com conjunto de ícones vetoriais padronizados em grade modular.',
            lessons: [
              {
                order: 1,
                title: 'Espaço de Trabalho e Novidades do Illustrator 2022',
                duration: 18,
                description:
                  'Configuração do ambiente de trabalho Essenciais Clássicos, personalização de atalhos e preferências.',
              },
              {
                order: 2,
                title: 'Trabalhando com Múltiplas Pranchetas (Artboards)',
                duration: 18,
                description:
                  'Crie variações de tamanho para web, mobile e impressão em um mesmo documento organizado.',
              },
              {
                order: 3,
                title: 'Formas Básicas, Alinhamento Inteligente e Guias',
                duration: 20,
                description:
                  'Uso de Smart Guides, ferramentas geométricas e controle de cantos vivos e arredondados.',
              },
            ],
          },
          {
            order: 2,
            title: 'A Arte da Vetorização: Caneta, Curvature e Shaper',
            icon: '📐',
            badge_label: 'Módulo 2',
            description:
              'Ferramenta Caneta (Pen Tool), Curvature Tool, Pathfinder e ferramenta Criador de Formas (Shape Builder).',
            tecnica_text:
              'Manipulação precisa de pontos de ancoragem, alças de direção e união/exclusão de segmentos com Shape Builder.',
            mercado_text:
              'Construção de logotipos matematicamente precisos, mascotes e iconografia técnica.',
            portfolio_text:
              'Logotipo vetorial construído sobre grade geométrica com o Shape Builder.',
            lessons: [
              {
                order: 1,
                title: 'Pen Tool Descomplicada: O Segredo das Curvas Perfeitas',
                duration: 25,
                description:
                  'Regra dos pontos cardeais, controle do ponto de ancoragem e ajuste fino de alças tangenciais.',
              },
              {
                order: 2,
                title: 'Curvature Tool: Vetorização Suave em Poucos Cliques',
                duration: 20,
                description:
                  'Desenhe curvas orgânicas com facilidade sem necessidade de ajustar alças manualmente.',
              },
              {
                order: 3,
                title: 'Pathfinder vs. Shape Builder Tool (Criador de Formas)',
                duration: 25,
                description:
                  'Combine, subtraia e corte formas vetoriais com a ferramenta mais produtiva do Illustrator.',
              },
            ],
          },
          {
            order: 3,
            title: 'Cores, Gradientes e Tipografia Avançada',
            icon: '🎨',
            badge_label: 'Módulo 3',
            description:
              'Painel Amostras, Gradientes de forma livre (Freeform Gradient), Adobe Fonts e formatação de texto vetorial.',
            tecnica_text:
              'Amostras globais, gradientes lineares/radiais/livres, conversão de texto em contornos (Ctrl+Shift+O).',
            mercado_text:
              'Desenvolvimento de manuais de identidade visual e peças publicitárias com estética refinada.',
            portfolio_text:
              'Cartaz tipográfico conceitual com gradientes livres e efeitos de distorção.',
            lessons: [
              {
                order: 1,
                title: 'Paletas de Cores, Amostras Globais e Bibliotecas Pantone',
                duration: 20,
                description:
                  'Trabalhe com amostras globais para alterar cores de dezenas de elementos simultaneamente.',
              },
              {
                order: 2,
                title: 'Gradientes de Forma Livre (Freeform Gradients)',
                duration: 22,
                description:
                  'Crie transições de cores fotorealistas e gradientes complexos com pontos e linhas de cor.',
              },
              {
                order: 3,
                title: 'Tipografia no Illustrator: Estilização, Kerning e Contornos',
                duration: 22,
                description:
                  'Ajustes finos de espaçamento, uso de OpenType glyphs e preparação de fontes para produção final.',
              },
            ],
          },
          {
            order: 4,
            title: 'Efeitos 3D, Mockups e Exportação para Telas',
            icon: '💎',
            badge_label: 'Módulo 4',
            description:
              'Novas ferramentas 3D com renderização em tempo real (Ray Tracing), mapeamento de texturas e Asset Export.',
            tecnica_text:
              'Inflar, extrudar e rotacionar em 3D, controle de iluminação, exportação de ativos em SVG, PNG @2x e PDF.',
            mercado_text:
              'Produção de ilustrações 3D modernas para sites, aplicativos e materiais promocionais.',
            portfolio_text:
              'Cena vetorial 3D renderizada com iluminação e conjunto de ícones exportados em SVG limpo.',
            lessons: [
              {
                order: 1,
                title: 'O Novo Motor 3D do Illustrator 2022: Extrusão e Inflar',
                duration: 25,
                description:
                  'Transforme formas planas em objetos 3D volumosos com iluminação ambiente e sombras suaves.',
              },
              {
                order: 2,
                title: 'Mapeamento de Materiais e Gráficos sobre Superfícies 3D',
                duration: 22,
                description:
                  'Aplique ilustrações vetoriais sobre embalagens e objetos curvos de forma realista.',
              },
              {
                order: 3,
                title: 'Exportação para Telas e SVG Otimizado para Desenvolvedores',
                duration: 22,
                description:
                  'Painel Asset Export: como gerar ícones leves em SVG e PNGs em múltiplas escalas (1x, 2x, 3x).',
              },
            ],
          },
          {
            order: 5,
            title: 'Atividades Práticas',
            icon: '🛠️',
            badge_label: 'Módulo 5',
            description:
              'Laboratório prático: concepção e entrega de um sistema completo de design system de ícones e marca institucional.',
            tecnica_text:
              'Estruturação de bibliotecas de símbolos, guias de estilo e especificações técnicas de cor.',
            mercado_text:
              'Habilidade exigida em times de produto digital, UX/UI e comunicação corporativa do SERPRO.',
            portfolio_text:
              'Pacote de 12 ícones corporativos autorais e identidade visual completa em Illustrator.',
            lessons: [
              {
                order: 1,
                title: 'Laboratório Prático: Criação de um Design System de Ícones',
                duration: 30,
                description:
                  'Construção de família de ícones com espessura de traço consistente e grade pixel-perfect.',
              },
              {
                order: 2,
                title: 'Preparação do Pacote de Arquivos para o Cliente ou Equipe',
                duration: 22,
                description:
                  'Organização de pastas, arquivos AI, EPS, SVG e guia de aplicação da marca em PDF.',
              },
            ],
          },
          {
            order: 6,
            title: 'Vídeos Recomendados',
            icon: '🎬',
            badge_label: 'Módulo 6',
            description:
              'Curadoria de conferências do Adobe MAX sobre ilustração vetorial, branding e futuro do design digital.',
            tecnica_text:
              'Análise de processos criativos de ilustradores renomados e diretores de arte globais.',
            mercado_text:
              'Inspiração e visão de futuro sobre tendências de ilustração editorial e digital.',
            portfolio_text:
              'Ensaio crítico sobre o papel da ilustração vetorial na identidade de marcas modernas.',
            lessons: [
              {
                order: 1,
                title: 'Adobe MAX Highlights: O Futuro da Ilustração Vetorial',
                duration: 25,
                description:
                  'Apresentação das principais tendências de design vetorial, colaboração em nuvem e automação.',
              },
              {
                order: 2,
                title: 'Desconstrução de Projetos de Marcas Icônicas no Illustrator',
                duration: 20,
                description:
                  'Análise minuciosa de como grandes marcas mundiais foram construídas em curvas vetoriais.',
              },
            ],
          },
          {
            order: 7,
            title: 'Conclusão',
            icon: '🏆',
            badge_label: 'Módulo 7',
            description:
              'Revisão das competências desenvolvidas no Illustrator 2022 e certificação oficial de especialista vetorial.',
            tecnica_text:
              'Validação final de precisão técnica, nomenclatura de camadas e otimização de arquivos.',
            mercado_text:
              'Qualificação curricular de destaque para atuar em projetos de comunicação e interfaces de TI.',
            portfolio_text:
              'Certificado oficial de conclusão em Adobe Illustrator 2022 com portfólio.',
            lessons: [
              {
                order: 1,
                title: 'Melhores Práticas de Organização de Camadas e Bibliotecas',
                duration: 15,
                description:
                  'Padronize a estrutura de seus arquivos para facilitar a colaboração com outros designers e desenvolvedores.',
              },
              {
                order: 2,
                title: 'Encerramento e Emissão do Certificado Oficial',
                duration: 15,
                description:
                  'Orientações para emissão de certificado e integração dos trabalhos ao portfólio profissional.',
              },
            ],
          },
        ],
      },
      {
        title: 'InDesign',
        slug: 'indesign',
        description:
          'Diagramação editorial e publicação profissional: domine páginas mestras, estilos de parágrafo e caractere, tabelas, sumários automáticos e fechamento de livros e PDFs interativos.',
        coverKeyword: 'indesign editorial publishing layout magazine book design',
        bannerKeyword: 'abstract editorial magazine layout modern purple banner',
        modules: [
          {
            order: 1,
            title: 'Introdução ao InDesign',
            icon: '📖',
            badge_label: 'Módulo 1',
            description:
              'Conceitos editoriais fundamentais, interface do Adobe InDesign, criação de documentos multipáginas e margens.',
            tecnica_text:
              'Páginas opostas (facing pages), colunas, medianiz (gutter), sangria (bleed) e área de corte.',
            mercado_text:
              'Diagramação de manuais técnicos, relatórios de sustentabilidade, livros e revistas corporativas.',
            portfolio_text:
              'Documento editorial de 4 páginas com grid estruturado e margens técnicas corretas.',
            lessons: [
              {
                order: 1,
                title: 'O Papel do InDesign no Fluxo Editorial Profissional',
                duration: 15,
                description:
                  'Por que o InDesign é o padrão mundial absoluto para projetos de múltiplas páginas e editoração.',
              },
              {
                order: 2,
                title: 'Configurando um Documento Editorial: Páginas Opostas e Sangrias',
                duration: 20,
                description:
                  'Ajuste de margens, colunas, sangrias de 3mm e entendimento de pranchas e lâminas de leitura.',
              },
              {
                order: 3,
                title: 'Caixas de Texto e Molduras de Imagem: O Conceito de Frames',
                duration: 20,
                description:
                  'Diferença entre quadros de texto e de imagem, importação de conteúdo e encadeamento de texto.',
              },
            ],
          },
          {
            order: 2,
            title: 'Páginas Mestras, Numeração e Grids Editoriais',
            icon: '📐',
            badge_label: 'Módulo 2',
            description:
              'Automatização de cabeçalhos, rodapés, paginação automática e criação de sistemas de grids complexos.',
            tecnica_text:
              'Páginas mestras (Parent Pages), marcadores especiais de número de página atual e guias automáticas.',
            mercado_text:
              'Produtividade máxima na diagramação de documentos longos de dezenas ou centenas de páginas.',
            portfolio_text:
              'Template mestre estruturado com 3 variações de layout de página para publicações.',
            lessons: [
              {
                order: 1,
                title: 'Dominando as Páginas Mestras (Parent Pages)',
                duration: 22,
                description:
                  'Crie padrões repetitivos de topo, rodapé e numeração automática aplicados em cascata.',
              },
              {
                order: 2,
                title: 'Marcadores de Numeração Automática e Variáveis de Seção',
                duration: 18,
                description:
                  'Configure numeração sequencial, capítulos e títulos correntes automáticos com marcadores.',
              },
              {
                order: 3,
                title: 'Grids Tipográficos e Modulares para Leitura Fluida',
                duration: 22,
                description:
                  'Alinhe blocos de texto à grade de linha de base (baseline grid) para harmonia visual impecável.',
              },
            ],
          },
          {
            order: 3,
            title: 'Estilos de Parágrafo, Caractere e Tabelas',
            icon: '✍️',
            badge_label: 'Módulo 3',
            description:
              'A espinha dorsal da editoração profissional: estilos em cascata, sumários automáticos e tabelas elegantes.',
            tecnica_text:
              'Paragraph Styles, Character Styles, estilo seguinte, atalhos de teclado e gerador de sumário (TOC).',
            mercado_text:
              'Garantia de consistência editorial em relatórios institucionais volumosos e e-books oficiais.',
            portfolio_text:
              'Manual corporativo com hierarquia completa de estilos e sumário gerado automaticamente.',
            lessons: [
              {
                order: 1,
                title: 'Estilos de Parágrafo (Paragraph Styles) em Profundidade',
                duration: 25,
                description:
                  'Defina títulos, subtítulos, corpo de texto, listas com marcadores e aplique em 1 clique.',
              },
              {
                order: 2,
                title: 'Estilos de Caractere e Expressões Regulares (GREP Styles)',
                duration: 25,
                description:
                  'Formate termos técnicos, siglas e valores automaticamente dentro do texto usando estilos GREP.',
              },
              {
                order: 3,
                title: 'Sumário Automático (TOC) e Estilização de Tabelas',
                duration: 25,
                description:
                  'Gere sumários com links automáticos e numeração de página sincronizada a partir dos estilos.',
              },
            ],
          },
          {
            order: 4,
            title: 'Fechamento de Arquivo, Pré-Impressão e PDFs Interativos',
            icon: '🖨️',
            badge_label: 'Módulo 4',
            description:
              'Painel Preflight, empacotamento de fontes e links (Package), exportação para gráfica e PDF interativo.',
            tecnica_text:
              'Gerenciamento de vínculos de imagem (Links), resolução efetiva vs. real e PDF/X-1a/PDF Interativo.',
            mercado_text:
              'Entrega de arquivos prontos para birôs de impressão e documentos digitais com links navegáveis.',
            portfolio_text:
              'Pacote de arquivo (Package) auditado e PDF interativo com botões e hiperlinks funcionais.',
            lessons: [
              {
                order: 1,
                title: 'Painel Vínculos (Links) e Resolução Efetiva das Imagens',
                duration: 20,
                description:
                  'Como monitorar vínculos rompidos e garantir que todas as imagens estejam a 300 DPI efetivos.',
              },
              {
                order: 2,
                title: 'Preflight Automático e Empacotamento de Arquivos (Package)',
                duration: 22,
                description:
                  'Colete fontes, imagens e crie um pacote completo blindado para enviar à equipe gráfica.',
              },
              {
                order: 3,
                title: 'Exportação: PDF para Impressão de Alta Qualidade vs. PDF Interativo',
                duration: 25,
                description:
                  'Gere PDFs leves para download com links clicáveis ou PDFs em CMYK com marcas de corte.',
              },
            ],
          },
          {
            order: 5,
            title: 'Atividades Práticas',
            icon: '🛠️',
            badge_label: 'Módulo 5',
            description:
              'Laboratório prático: diagramação completa de um Relatório Técnico de Gestão em Tecnologia de 12 páginas.',
            tecnica_text:
              'Importação de manuscrito Word, aplicação de estilos, inserção de gráficos e geração de PDF final.',
            mercado_text:
              'Simulação de entrega de documento oficial para publicação no portal corporativo do SERPRO.',
            portfolio_text:
              'Relatório técnico oficial diagramado de 12 páginas publicado no portfólio.',
            lessons: [
              {
                order: 1,
                title: 'Laboratório: Diagramação Completa do Relatório de TI',
                duration: 30,
                description:
                  'Aplicação integral de grid, estilos, tabelas comparativas e imagens em alta definição.',
              },
              {
                order: 2,
                title: 'Revisão Editorial, Ajuste de Linhas Órfãs e Fechamento',
                duration: 25,
                description:
                  'Correção de viúvas e órfãs, controle de hifenação e exportação do arquivo final perfeito.',
              },
            ],
          },
          {
            order: 6,
            title: 'Vídeos Recomendados',
            icon: '🎬',
            badge_label: 'Módulo 6',
            description:
              'Curadoria de cases editoriais mundiais sobre tipografia, revistas digitais interativas e livros premiados.',
            tecnica_text:
              'Análise de diagramação moderna, respiro visual e direção de arte editorial contemporânea.',
            mercado_text:
              'Tendências de publicação híbrida (impressa + digital interativa) em grandes corporações.',
            portfolio_text:
              'Resenha técnica sobre arquitetura de informação e legibilidade editorial.',
            lessons: [
              {
                order: 1,
                title: 'Análise Editorial de Publicações Premiadas Internacionalmente',
                duration: 25,
                description:
                  'Estudo detalhado do uso de tipografia, grids assimétricos e espaços em branco expressivos.',
              },
              {
                order: 2,
                title: 'O Futuro da Publicação Digital e Documentos Acessíveis',
                duration: 20,
                description:
                  'Acessibilidade em documentos PDF (tags, leitura por tela) e publicação digital na nuvem.',
              },
            ],
          },
          {
            order: 7,
            title: 'Conclusão',
            icon: '🏆',
            badge_label: 'Módulo 7',
            description:
              'Síntese das competências em editoração profissional, boas práticas contínuas e certificação InDesign.',
            tecnica_text:
              'Validação de domínio em estilos automatizados, sumários e conformidade de pré-impressão.',
            mercado_text:
              'Reconhecimento como especialista editorial apto a liderar projetos de publicação corporativa.',
            portfolio_text:
              'Certificado oficial de conclusão em Adobe InDesign com peça editorial publicada.',
            lessons: [
              {
                order: 1,
                title: 'Boas Práticas de Governança de Arquivos Editoriais em Equipe',
                duration: 15,
                description:
                  'Padronização de modelos, controle de versão e bibliotecas compartilhadas da Creative Cloud.',
              },
              {
                order: 2,
                title: 'Encerramento e Emissão do Certificado Oficial',
                duration: 15,
                description:
                  'Orientações para emissão do certificado oficial e publicação das páginas no portfólio.',
              },
            ],
          },
        ],
      },
      {
        title: 'Introdução a Informática',
        slug: 'introducao-a-informatica',
        description:
          'Os alicerces da tecnologia para o profissional moderno: arquitetura de computadores, periféricos, sistemas operacionais, arquivos, rede e conceitos digitais essenciais.',
        coverKeyword: 'computer basics technology hardware beginner education',
        bannerKeyword: 'abstract computer technology hardware motherboard banner',
        modules: [
          {
            order: 1,
            title: 'Introdução à Informática',
            icon: '💻',
            badge_label: 'Módulo 1',
            description:
              'O que é informática, história da computação, conceitos de hardware e software e o ecossistema digital contemporâneo.',
            tecnica_text:
              'Diferenciação de hardware, software, firmware, dados e informação; unidades de medida (bit, byte, MB, GB, TB).',
            mercado_text:
              'Compreensão sólida da tecnologia para uso eficiente em qualquer carreira corporativa e pública.',
            portfolio_text: 'Glossário técnico essencial com termos e arquitetura de computadores.',
            lessons: [
              {
                order: 1,
                title: 'O que é Informática e Como Funcionam os Computadores',
                duration: 15,
                description:
                  'Entenda o ciclo de processamento de dados: entrada, processamento, saída e armazenamento.',
              },
              {
                order: 2,
                title: 'Hardware vs. Software: Entendendo a Divisão Essencial',
                duration: 18,
                description:
                  'Diferença entre componentes físicos e programas lógicos que fazem a máquina funcionar.',
              },
              {
                order: 3,
                title: 'Unidades de Medida Digitais: De Bits e Bytes a Terabytes',
                duration: 18,
                description:
                  'Como calcular espaço de armazenamento, velocidades de download e memória do sistema.',
              },
            ],
          },
          {
            order: 2,
            title: 'Componentes de Hardware e Periféricos',
            icon: '🖥️',
            badge_label: 'Módulo 2',
            description:
              'Processador (CPU), memória RAM, armazenamento (HD vs. SSD), placa-mãe, portas e periféricos de entrada e saída.',
            tecnica_text:
              'Identificação de conectores (USB-C, HDMI, DisplayPort), barramentos e velocidade de SSDs NVMe.',
            mercado_text:
              'Capacidade de avaliar especificações técnicas de computadores para compra e suporte básico.',
            portfolio_text:
              'Ficha técnica detalhada especificando um computador ideal para produtividade e escritório.',
            lessons: [
              {
                order: 1,
                title: 'O Cérebro da Máquina: Processador (CPU) e Memória RAM',
                duration: 20,
                description:
                  'Como a CPU executa instruções e qual a função da memória RAM no desempenho diário.',
              },
              {
                order: 2,
                title: 'Armazenamento: Por que o SSD Revolucionou os Computadores',
                duration: 18,
                description:
                  'Diferenças de velocidade e durabilidade entre discos rígidos tradicionais (HD) e SSDs rápidos.',
              },
              {
                order: 3,
                title: 'Portas de Conexão e Periféricos de Entrada e Saída',
                duration: 18,
                description:
                  'Teclados, mouses, monitores, impressoras, portas USB, USB-C e padrões de vídeo modernos.',
              },
            ],
          },
          {
            order: 3,
            title: 'Sistemas Operacionais e Gestão de Arquivos',
            icon: '📁',
            badge_label: 'Módulo 3',
            description:
              'O papel do Sistema Operacional, estrutura hierárquica de pastas, extensões de arquivos e backups seguros.',
            tecnica_text:
              'Navegação por pastas, cópia, recorte, exclusão segura, atalhos de teclado e formatos de arquivo (.pdf, .docx, .xlsx, .zip).',
            mercado_text:
              'Organização eficiente de documentos de trabalho evitando perdas e retrabalho.',
            portfolio_text:
              'Estrutura padronizada de diretórios corporativos montada com árvore lógica de pastas.',
            lessons: [
              {
                order: 1,
                title: 'O que Faz um Sistema Operacional (Windows, Linux, macOS)',
                duration: 18,
                description:
                  'A camada que gerencia recursos de hardware e oferece a interface para o usuário.',
              },
              {
                order: 2,
                title: 'Gestão Inteligente de Pastas, Nomes e Organização de Arquivos',
                duration: 20,
                description:
                  'Boas práticas de nomenclatura, controle de versões de documentos e prevenção de perdas.',
              },
              {
                order: 3,
                title: 'Extensões de Arquivo, Compactação (.zip) e Nuvem',
                duration: 20,
                description:
                  'Identifique formatos de arquivos, aprenda a compactar pastas e use armazenamento em nuvem.',
              },
            ],
          },
          {
            order: 4,
            title: 'Redes de Computadores e a Internet',
            icon: '🌐',
            badge_label: 'Módulo 4',
            description:
              'Como funciona a internet, redes locais (LAN/Wi-Fi), endereçamento IP, roteadores, navegadores e DNS.',
            tecnica_text:
              'Conceito de cliente-servidor, protocolo HTTP/HTTPS, navegadores web, cookies e velocidade de conexão.',
            mercado_text:
              'Diagnóstico básico de problemas de conexão e navegação segura em ambientes de trabalho.',
            portfolio_text:
              'Mapa conceitual ilustrando como uma requisição na web viaja do computador até o servidor.',
            lessons: [
              {
                order: 1,
                title: 'Como a Internet Funciona: Da Rede Local aos Servidores Mundiais',
                duration: 20,
                description:
                  'Entenda cabos submarinos, roteadores, Wi-Fi e como dados viajam em pacotes pela rede.',
              },
              {
                order: 2,
                title: 'Navegadores Web (Browsers): Abas, Histórico, Cache e Cookies',
                duration: 18,
                description:
                  'Como usar navegadores com eficiência, limpar dados de navegação e gerenciar favoritos.',
              },
              {
                order: 3,
                title: 'Segurança Básica ao Navegar: O Cadeado HTTPS e Golpes Comuns',
                duration: 20,
                description:
                  'Identificação de conexões criptografadas seguras e primeiros cuidados com links suspeitos.',
              },
            ],
          },
          {
            order: 5,
            title: 'Atividades Práticas',
            icon: '🛠️',
            badge_label: 'Módulo 5',
            description:
              'Laboratório prático: diagnóstico de hardware, organização completa de uma estação de trabalho e testes de rede.',
            tecnica_text:
              'Consulta de especificações no Gerenciador de Tarefas, organização de arquivos e teste de velocidade de rede.',
            mercado_text:
              'Autonomia para solucionar pequenos travamentos e manter seu ambiente digital operando perfeitamente.',
            portfolio_text:
              'Checklist executado de manutenção básica e auditoria de sistema computacional.',
            lessons: [
              {
                order: 1,
                title: 'Laboratório Prático: Verificando as Configurações do seu Computador',
                duration: 25,
                description:
                  'Aprenda a consultar modelo de processador, quantidade de memória RAM e espaço livre em disco.',
              },
              {
                order: 2,
                title: 'Organização Prática da Estação Digital e Teste de Conexão',
                duration: 20,
                description:
                  'Estruture pastas de trabalho, realize backup de arquivos vitais e meça latência de internet.',
              },
            ],
          },
          {
            order: 6,
            title: 'Vídeos Recomendados',
            icon: '🎬',
            badge_label: 'Módulo 6',
            description:
              'Curadoria de documentários sobre a história da computação, datacenters modernos e o futuro da inteligência artificial.',
            tecnica_text:
              'Visão histórica dos pioneiros da computação e a evolução dos supercomputadores.',
            mercado_text:
              'Compreensão panorâmica da importância da infraestrutura de TI em empresas estratégicas como o SERPRO.',
            portfolio_text:
              'Resumo crítico sobre como a computação em nuvem moldou o mundo moderno.',
            lessons: [
              {
                order: 1,
                title: 'A Revolução dos Computadores: Dos Tubos de Vácuo ao Silício',
                duration: 25,
                description:
                  'Documentário didático sobre os saltos tecnológicos que permitiram computadores portáteis e velozes.',
              },
              {
                order: 2,
                title: 'Por Dentro de um Datacenter de Grande Porte',
                duration: 20,
                description:
                  'Como funcionam os prédios com milhares de servidores que sustentam a internet e os serviços públicos.',
              },
            ],
          },
          {
            order: 7,
            title: 'Conclusão',
            icon: '🏆',
            badge_label: 'Módulo 7',
            description:
              'Síntese das competências em informática essencial, consolidação dos conceitos e certificação oficial.',
            tecnica_text:
              'Fixação de termos técnicos, postura profissional diante da tecnologia e preparação para cursos avançados.',
            mercado_text:
              'Base indispensável para progressão nos demais cursos da trilha Gestão em Tecnologia - SERPRO.',
            portfolio_text:
              'Certificado oficial de conclusão em Introdução à Informática com laudo de aproveitamento.',
            lessons: [
              {
                order: 1,
                title: 'Revisão Geral e Ponte para os Cursos Avançados da Trilha',
                duration: 15,
                description:
                  'Como os fundamentos de informática desbloqueiam seu aprendizado em Word, Excel, design e segurança.',
              },
              {
                order: 2,
                title: 'Encerramento e Emissão do Certificado Oficial',
                duration: 15,
                description:
                  'Conclusão do curso introdutório e emissão do primeiro certificado da formação SERPRO.',
              },
            ],
          },
        ],
      },
      {
        title: 'PhotoShop CC',
        slug: 'photoshop-cc',
        description:
          'Tratamento profissional de imagens, manipulação fotográfica e arte digital: domine camadas, seleções precisas, máscaras, retoques e efeitos com o padrão da indústria Adobe Photoshop CC.',
        coverKeyword: 'photoshop photo editing digital retouching creative design',
        bannerKeyword: 'abstract photo manipulation blue cyan gradient banner',
        modules: [
          {
            order: 1,
            title: 'Introdução ao PhotoShop CC',
            icon: '🖼️',
            badge_label: 'Módulo 1',
            description:
              'Interface do Adobe Photoshop CC, espaço de trabalho, resolução de imagens, DPI vs. PPI e criação de documentos.',
            tecnica_text:
              'Tamanho da imagem vs. tamanho da tela de pintura (canvas), resolução de 72 vs. 300 DPI, perfis sRGB e CMYK.',
            mercado_text:
              'Padrão global para fotografia, agências publicitárias, e-commerce e comunicação corporativa.',
            portfolio_text:
              'Documento fotográfico preparado com enquadramento e corte técnico não destrutivo.',
            lessons: [
              {
                order: 1,
                title: 'Interface e Espaço de Trabalho do Photoshop CC',
                duration: 18,
                description:
                  'Personalização dos painéis essenciais: Camadas, Propriedades, Histórico e barra de ferramentas.',
              },
              {
                order: 2,
                title: 'Tamanho da Imagem, Resolução e Proporções de Tela',
                duration: 20,
                description:
                  'Entenda pixels, redimensionamento sem distorção e formatos ideais para web e impressão.',
              },
              {
                order: 3,
                title: 'Navegação Ágil, Réguas, Guias e Ferramenta Corte (Crop Tool)',
                duration: 18,
                description:
                  'Atalhos de zoom e enquadramento de fotos respeitando a regra dos terços.',
              },
            ],
          },
          {
            order: 2,
            title: 'O Poder das Camadas e Máscaras de Camada',
            icon: '🥞',
            badge_label: 'Módulo 2',
            description:
              'O conceito mais importante do Photoshop: fluxo não destrutivo com camadas, modos de mesclagem e máscaras.',
            tecnica_text:
              'Camadas de pixel, camadas de ajuste, máscaras pretas/brancas, opacidade e modos de mesclagem (Blend Modes).',
            mercado_text:
              'Habilidade fundamental de montagem e composição sem danificar o arquivo original da imagem.',
            portfolio_text:
              'Composição de duas imagens integradas suavemente com máscara de camada e blend modes.',
            lessons: [
              {
                order: 1,
                title: 'Camadas em Profundidade: Organização, Grupos e Bloqueios',
                duration: 20,
                description:
                  'Como empilhar elementos, criar grupos organizados e manter o arquivo editável por terceiros.',
              },
              {
                order: 2,
                title: 'Máscaras de Camada (Layer Masks): O Fim da Borracha Destrutiva',
                duration: 25,
                description:
                  'O princípio universal do preto esconde e branco revela para recortes suaves e reversíveis.',
              },
              {
                order: 3,
                title: 'Modos de Mesclagem Essenciais: Multiplicação, Divisão e Sobrepor',
                duration: 22,
                description:
                  'Efeitos de iluminação, remoção de fundos pretos/brancos e fusão perfeita de texturas.',
              },
            ],
          },
          {
            order: 3,
            title: 'Seleções Avançadas e Recortes de Precisão',
            icon: '✂️',
            badge_label: 'Módulo 3',
            description:
              'Laço magnético, Seleção de Objeto com IA, Caneta para recorte rígido e seleção de cabelos/pelos.',
            tecnica_text:
              'Select and Mask (Selecionar e Mascarar), pincel de refinar borda, detecção de cabelo e caneta para produtos.',
            mercado_text:
              'Recortes perfeitos para e-commerce, campanhas publicitárias e montagens executivas.',
            portfolio_text:
              'Recorte complexo de modelo com cabelos finos sobre novo fundo harmonizado.',
            lessons: [
              {
                order: 1,
                title: 'Seleção Rápida e a Ferramenta de Seleção de Objeto com IA',
                duration: 20,
                description:
                  'Recorte automático de pessoas e objetos com um clique usando o motor Adobe Sensei.',
              },
              {
                order: 2,
                title: 'O Espaço Selecionar e Mascarar (Select and Mask)',
                duration: 25,
                description:
                  'Refinamento milimétrico de bordas transparentes, fios de cabelo e pelagem de animais.',
              },
              {
                order: 3,
                title: 'Recorte Técnico Perfeito com a Ferramenta Caneta (Pen Tool)',
                duration: 25,
                description:
                  'O padrão exigido para produtos e embalagens com bordas nítidas sem halos de cor.',
              },
            ],
          },
          {
            order: 4,
            title: 'Tratamento de Pele, Retoque e Camadas de Ajuste',
            icon: '✨',
            badge_label: 'Módulo 4',
            description:
              'Pincel de recuperação de manchas, carimbo, separação de frequência, curvas, níveis e colorimetria.',
            tecnica_text:
              'Healing Brush, Clone Stamp, camadas de ajuste (Curvas, Matiz/Saturação, Cor Seletiva) e filtros neurais de IA.',
            mercado_text:
              'Tratamento fotográfico corporativo para retratos executivos, crachás e publicações institucionais.',
            portfolio_text:
              'Retrato executivo profissional tratado com preservação de textura natural de pele.',
            lessons: [
              {
                order: 1,
                title: 'Retoque de Pele: Pincel de Recuperação e Carimbo',
                duration: 22,
                description:
                  'Remova imperfeições, manchas e poeiras mantendo a textura natural e realista da fotografia.',
              },
              {
                order: 2,
                title: 'Camadas de Ajuste: Curvas e Níveis para Contraste Profissional',
                duration: 25,
                description:
                  'Ajuste de brancos, pretos e tons médios para conferir profundidade e impacto à imagem.',
              },
              {
                order: 3,
                title: 'Color Grading e Harmonização de Cores com Pesquisa de Cores (LUTs)',
                duration: 22,
                description:
                  'Aplique paletas cromáticas cinematográficas e padronize fotos de uma mesma campanha.',
              },
            ],
          },
          {
            order: 5,
            title: 'Atividades Práticas',
            icon: '🛠️',
            badge_label: 'Módulo 5',
            description:
              'Laboratório prático: criação de uma peça promocional completa para campanha institucional do SERPRO.',
            tecnica_text:
              'Recorte de fotos, tratamento, aplicação de texto com efeitos de sombra e exportação para redes e web.',
            mercado_text:
              'Entrega de material promocional de alto nível pronto para veiculação oficial.',
            portfolio_text:
              'Peça gráfica completa tratada no Photoshop CC com camadas salvas em PSD e JPG otimizado.',
            lessons: [
              {
                order: 1,
                title: 'Laboratório: Composição Publicitária Completa',
                duration: 30,
                description:
                  'Passo a passo da integração de pessoa recortada, fundo tecnológico, luzes e tipografia de destaque.',
              },
              {
                order: 2,
                title: 'Exportação Profissional: Formatos Web, Compactação e Metadados',
                duration: 20,
                description:
                  'Otimização com Exportar Como, controle de peso do arquivo JPG/PNG e preservação de nitidez.',
              },
            ],
          },
          {
            order: 6,
            title: 'Vídeos Recomendados',
            icon: '🎬',
            badge_label: 'Módulo 6',
            description:
              'Curadoria de palestras sobre o impacto da IA Generativa (Adobe Firefly) na edição de imagens e ética digital.',
            tecnica_text:
              'Uso de Generative Fill para expansão de fotos e remoção inteligente de elementos indesejados.',
            mercado_text:
              'Posicionamento profissional sobre edição responsável de imagem e ferramentas do futuro.',
            portfolio_text:
              'Ensaio sobre o uso ético de retoque fotográfico e inteligência artificial generativa.',
            lessons: [
              {
                order: 1,
                title: 'Adobe Firefly e Generative Fill: A Nova Era do Photoshop',
                duration: 25,
                description:
                  'Como expandir fotos e substituir cenários inteiros com comandos de texto integrados ao Photoshop.',
              },
              {
                order: 2,
                title: 'Ética na Edição de Imagem e Autenticidade Digital (Content Authenticity)',
                duration: 20,
                description:
                  'Padrões internacionais de credenciais de conteúdo para rastreabilidade de edições digitais.',
              },
            ],
          },
          {
            order: 7,
            title: 'Conclusão',
            icon: '🏆',
            badge_label: 'Módulo 7',
            description:
              'Síntese das competências em Photoshop CC, fechamento de portfólio fotográfico e certificação oficial.',
            tecnica_text:
              'Revisão das melhores práticas de preservação de arquivo original (fluxo 100% não destrutivo).',
            mercado_text:
              'Chave de ouro no currículo visual para atuação em qualquer equipe de comunicação e marketing.',
            portfolio_text:
              'Certificado oficial de conclusão em Adobe Photoshop CC com peças tratadas.',
            lessons: [
              {
                order: 1,
                title: 'Boas Práticas Finais de Organização de Arquivos PSD',
                duration: 15,
                description:
                  'Como nomear camadas, arquivar cópias de alta resolução e organizar assets para equipes.',
              },
              {
                order: 2,
                title: 'Encerramento e Emissão do Certificado Oficial',
                duration: 15,
                description:
                  'Conclusão oficial do curso com laudo e inclusão no certificado da trilha de Gestão em Tecnologia.',
              },
            ],
          },
        ],
      },
      {
        title: 'Power Point',
        slug: 'power-point',
        description:
          'Apresentações executivas de alto impacto corporativo: design de slides, roteiro de pitch, gráficos interativos, animações profissionais e técnicas de oratória corporativa.',
        coverKeyword: 'powerpoint presentation business slides keynote',
        bannerKeyword: 'abstract presentation slides corporate orange red banner',
        modules: [
          {
            order: 1,
            title: 'Introdução ao Power Point',
            icon: '📽️',
            badge_label: 'Módulo 1',
            description:
              'Apresentação do Microsoft PowerPoint, formatos de slides (16:9 widescreen vs. 4:3), interface e princípios do design de apresentação.',
            tecnica_text:
              'Navegação por modos de exibição (Classificador, Apresentação de Slides), atalhos de projeção e criação de slides.',
            mercado_text:
              'Comunicação persuasiva de projetos, resultados e prestação de contas na administração pública e privada.',
            portfolio_text:
              'Deck inicial de 3 slides com introdução, problema e proposta estruturada.',
            lessons: [
              {
                order: 1,
                title: 'O Papel Estratégico de uma Apresentação Executiva',
                duration: 15,
                description:
                  'Por que o slide não é um bloco de texto: o princípio da apresentação visual limpa e memorável.',
              },
              {
                order: 2,
                title: 'Interface, Proporção Widescreen 16:9 e Modos de Visualização',
                duration: 18,
                description:
                  'Configuração adequada de telas modernas, modo apresentador com anotações e atalhos de tela preta (B) e branca (W).',
              },
              {
                order: 3,
                title: 'Estruturação de Roteiro: Início, Meio e Chamada para Ação (CTA)',
                duration: 20,
                description:
                  'A lógica de storytelling corporativo para manter a atenção e engajar a audiência.',
              },
            ],
          },
          {
            order: 2,
            title: 'Slide Mestre, Cores e Tipografia Corporativa',
            icon: '🎨',
            badge_label: 'Módulo 2',
            description:
              'Padronização visual automática com Slide Mestre, paletas de cores institucionais e hierarquia de fontes.',
            tecnica_text:
              'Criação de layouts no Slide Mestre, marcadores personalizados, campos de data e rodapé e fontes seguras.',
            mercado_text:
              'Garantia de que apresentações de qualquer membro da equipe sigam a identidade institucional da organização.',
            portfolio_text:
              'Template corporativo mestre padronizado para a área de Tecnologia do SERPRO.',
            lessons: [
              {
                order: 1,
                title: 'Dominando o Slide Mestre: O Segredo dos Templates Profissionais',
                duration: 22,
                description:
                  'Como editar o slide mestre para aplicar logotipos, cores e fontes em todas as páginas sem esforço.',
              },
              {
                order: 2,
                title: 'Paleta de Cores e Contraste Acessível para Telas e Projetores',
                duration: 18,
                description:
                  'Escolha de contrastes adequados que funcionem bem tanto em monitores de alta nitidez quanto em projetores fracos.',
              },
              {
                order: 3,
                title: 'Tipografia em Apresentações: Menos é Mais',
                duration: 18,
                description:
                  'Regra de ouro de no máximo 2 fontes, tamanhos mínimos de leitura e eliminação de blocos densos de texto.',
              },
            ],
          },
          {
            order: 3,
            title: 'Visualização de Dados: Gráficos, SmartArt e Infográficos',
            icon: '📊',
            badge_label: 'Módulo 3',
            description:
              'Transforme dados brutos em gráficos limpos e modernos, diagramas de processo com SmartArt e ícones visuais.',
            tecnica_text:
              'Gráficos de barras, linhas e rosca estilizados; personalização de elementos de dados; ícones SVG vetoriais.',
            mercado_text:
              'Apresentação de métricas de TI, SLAs de sistemas e indicadores financeiros com clareza executiva.',
            portfolio_text:
              'Lâmina de indicadores com gráfico de tendência e fluxo de processo desenhado.',
            lessons: [
              {
                order: 1,
                title: 'Limpando Gráficos: Eliminando Ruídos Visuais Desnecessários',
                duration: 20,
                description:
                  'Como remover linhas de grade, eixos redundantes e destacar apenas os números que contam a história.',
              },
              {
                order: 2,
                title: 'Diagramas de Processo e Fluxos com SmartArt Customizado',
                duration: 20,
                description:
                  'Estruture cronogramas, etapas e organogramas sem criar desenhos manuais desalinhados.',
              },
              {
                order: 3,
                title: 'Uso de Ícones Vetoriais e Imagens em Alta Resolução com Recorte',
                duration: 22,
                description:
                  'Substitua tópicos com marcadores por ícones limpos acompanhados de palavras-chave concisas.',
              },
            ],
          },
          {
            order: 4,
            title: 'Transições Modernas, Efeito Transformar (Morph) e Multimídia',
            icon: '✨',
            badge_label: 'Módulo 4',
            description:
              'A revolução da transição Transformar (Morph) para animações fluidas, zoom de slides e inserção de vídeos.',
            tecnica_text:
              'Efeito Transformar com nomes de objetos (!objeto), zoom de resumo de apresentação e controle de áudio/vídeo.',
            mercado_text:
              'Criação de apresentações com dinamismo comparável a vídeos profissionais sem sair do PowerPoint.',
            portfolio_text:
              'Sequência animada com transição Transformar destacando evolução de métricas.',
            lessons: [
              {
                order: 1,
                title: 'A Transição Transformar (Morph): Animação Suave sem Esforço',
                duration: 25,
                description:
                  'Mova e redimensione elementos entre slides criando uma sensação contínua de câmera em movimento.',
              },
              {
                order: 2,
                title: 'Recurso Zoom: Navegação Não Linear por Capítulos',
                duration: 20,
                description:
                  'Crie um índice interativo onde você clica e viaja até o capítulo desejado voltando ao menu inicial.',
              },
              {
                order: 3,
                title: 'Inserindo e Editando Vídeos e Áudios Direto nos Slides',
                duration: 20,
                description:
                  'Corte de trechos de vídeo, reprodução automática em tela cheia e controle de volume integrado.',
              },
            ],
          },
          {
            order: 5,
            title: 'Atividades Práticas',
            icon: '🛠️',
            badge_label: 'Módulo 5',
            description:
              'Laboratório prático: concepção, diagramação e finalização de um pitch executivo de projeto de TI com 10 slides.',
            tecnica_text:
              'Aplicação integral de storytelling, template mestre, gráficos customizados e transições elegantes.',
            mercado_text:
              'Preparação para defesas de propostas técnicas, licitações e apresentações para o comitê diretivo.',
            portfolio_text:
              'Deck executivo completo de 10 slides formatado em PPTX e PDF para distribuição.',
            lessons: [
              {
                order: 1,
                title: 'Laboratório: Construção do Pitch Executivo Passo a Passo',
                duration: 30,
                description:
                  'Do rascunho em papel à lâmina final com narrativa coesa e impacto visual imediato.',
              },
              {
                order: 2,
                title:
                  'Revisão Técnica: Otimização de Peso e Ensaios com o Treinador de Oratória IA',
                duration: 22,
                description:
                  'Comprimir mídias pesadas e praticar ritmo de fala com a ferramenta de ensaio do PowerPoint.',
              },
            ],
          },
          {
            order: 6,
            title: 'Vídeos Recomendados',
            icon: '🎬',
            badge_label: 'Módulo 6',
            description:
              'Curadoria de palestras do TED sobre comunicação, apresentações memoráveis de lançamentos da Apple e retórica.',
            tecnica_text:
              'Análise de posturas de oratória, linguagem corporal e sincronia entre fala e troca de slides.',
            mercado_text:
              'Habilidade interpessoal de liderança e convencimento em reuniões estratégicas.',
            portfolio_text:
              'Análise comentada de um dos maiores discursos de negócios da história.',
            lessons: [
              {
                order: 1,
                title: 'Como Falar em Público com Segurança: Lições dos Melhores TED Talks',
                duration: 25,
                description:
                  'Técnicas de modulação de voz, pausas dramáticas e como lidar com imprevistos de projetor.',
              },
              {
                order: 2,
                title: 'Desconstrução Visual das Apresentações da Apple',
                duration: 20,
                description:
                  'O poder do slide unitário com uma única palavra ou número em destaque e seu efeito psicológico.',
              },
            ],
          },
          {
            order: 7,
            title: 'Conclusão',
            icon: '🏆',
            badge_label: 'Módulo 7',
            description:
              'Síntese das competências de apresentações corporativas, checklist de reunião e certificação oficial.',
            tecnica_text:
              'Revisão das regras de ouro do design de apresentações e empacotamento com fontes incorporadas.',
            mercado_text:
              'Diferencial competitivo expressivo para líderes, gestores e analistas seniores.',
            portfolio_text:
              'Certificado oficial de conclusão em Microsoft PowerPoint com deck publicado.',
            lessons: [
              {
                order: 1,
                title: 'Checklist Definitivo do Apresentador de Alta Performance',
                duration: 15,
                description:
                  'Conferência de compatibilidade, incorporação de fontes (TrueType) e backup em PDF no pendrive.',
              },
              {
                order: 2,
                title: 'Encerramento e Emissão do Certificado Oficial',
                duration: 15,
                description:
                  'Conclusão do curso e emissão do certificado oficial de PowerPoint Executivo.',
              },
            ],
          },
        ],
      },
      {
        title: 'Segurança na Internet',
        slug: 'seguranca-na-internet',
        description:
          'Proteção digital para usuários e organizações: phishing, engenharia social, senhas fortes, autenticação em dois fatores (2FA), privacidade, LGPD e boas práticas no ambiente corporativo.',
        coverKeyword: 'cybersecurity internet security privacy lock data protection',
        bannerKeyword: 'abstract cyber security digital shield padlock blue banner',
        modules: [
          {
            order: 1,
            title: 'Introdução à Segurança na Internet',
            icon: '🛡️',
            badge_label: 'Módulo 1',
            description:
              'O cenário das ameaças cibernéticas atuais, conceitos de segurança da informação (Tríade CID) e responsabilidade digital.',
            tecnica_text:
              'Tríade CID (Confidencialidade, Integridade e Disponibilidade), vetores de ataque comuns e pegada digital.',
            mercado_text:
              'Conscientização em segurança da informação exigida em órgãos estratégicos de governo e empresas de tecnologia.',
            portfolio_text: 'Diagnóstico de maturidade de segurança digital pessoal e corporativa.',
            lessons: [
              {
                order: 1,
                title: 'O Panorama Atual de Ameaças Cibernéticas no Brasil e no Mundo',
                duration: 18,
                description:
                  'Por que o fator humano é o elo mais visado pelos cibercriminosos modernos.',
              },
              {
                order: 2,
                title:
                  'A Tríade Fundamental da Segurança: Confidencialidade, Integridade e Disponibilidade',
                duration: 20,
                description:
                  'Entenda os três pilares que sustentam qualquer política de segurança da informação.',
              },
              {
                order: 3,
                title: 'Pegada Digital e Exposição Excessiva nas Redes Sociais',
                duration: 18,
                description:
                  'Como informações públicas podem ser usadas contra você e sua organização em ataques direcionados.',
              },
            ],
          },
          {
            order: 2,
            title: 'Engenharia Social, Phishing e Golpes Digitais',
            icon: '🎣',
            badge_label: 'Módulo 2',
            description:
              'Identificação de e-mails fraudulentos, golpes por WhatsApp, spear phishing, links maliciosos e técnicas de persuasão.',
            tecnica_text:
              'Análise de cabeçalhos de e-mail, verificação de URLs curtas, identificação de spoofing e táticas de urgência.',
            mercado_text:
              'Primeira linha de defesa contra vazamentos de credenciais corporativas e fraudes financeiras.',
            portfolio_text:
              'Guia ilustrado de bolso: como identificar e denunciar e-mails de phishing corporativo.',
            lessons: [
              {
                order: 1,
                title: 'Como Funciona a Engenharia Social: A Psicologia do Golpe',
                duration: 20,
                description:
                  'Gatilhos de autoridade, urgência, curiosidade e medo explorados pelos criminosos.',
              },
              {
                order: 2,
                title: 'Dissecando um Ataque de Phishing: Da Mensagem ao Servidor Falso',
                duration: 22,
                description:
                  'Aprenda a inspecionar links antes de clicar, checar o domínio real e desconfiar de anexos (.exe, .scr, .zip).',
              },
              {
                order: 3,
                title: 'Golpes no WhatsApp, Clonagem de Conta e Ligações Falsas',
                duration: 20,
                description:
                  'Como blindar seus comunicadores instantâneos e agir caso receba pedidos incomuns de transferência.',
              },
            ],
          },
          {
            order: 3,
            title: 'Senhas Fortes, Gerenciadores e Autenticação em Dois Fatores (2FA)',
            icon: '🔑',
            badge_label: 'Módulo 3',
            description:
              'Criação de senhas robustas, fim da reutilização de senhas, uso de gerenciadores seguros e ativação de 2FA/MFA.',
            tecnica_text:
              'Entropia de senhas, geradores automáticos, aplicativos autenticadores (TOTP) vs. SMS inseguro e passkeys.',
            mercado_text:
              'Conformidade com os mais altos padrões de autenticação exigidos pelo SERPRO e órgãos públicos.',
            portfolio_text:
              'Configuração completa de cofre de senhas seguro e 2FA via aplicativo em todas as contas vitais.',
            lessons: [
              {
                order: 1,
                title: 'O Fim das Senhas Simples: Entropia e Ataques de Dicionário',
                duration: 20,
                description:
                  'Como computadores quebram senhas curtas em frações de segundo e por que o comprimento supera a complexidade.',
              },
              {
                order: 2,
                title: 'Gerenciadores de Senhas: Uma Única Chave Mestra para Todas as Contas',
                duration: 22,
                description:
                  'Como usar ferramentas como Bitwarden para gerar e guardar senhas únicas e criptografadas.',
              },
              {
                order: 3,
                title: 'Autenticação em Dois Fatores (2FA): A Barreira que Impede 99% dos Ataques',
                duration: 25,
                description:
                  'Por que o SMS é vulnerável (SIM swap) e como configurar aplicativos como Google Authenticator e chaves físicas FIDO2.',
              },
            ],
          },
          {
            order: 4,
            title: 'Privacidade, LGPD e Boas Práticas Corporativas',
            icon: '📜',
            badge_label: 'Módulo 4',
            description:
              'Fundamentos da Lei Geral de Proteção de Dados (LGPD), tratamento de dados sensíveis, redes Wi-Fi públicas e VPNs.',
            tecnica_text:
              'Princípios da LGPD (finalidade, necessidade e segurança), riscos de redes abertas e navegação via VPN corporativa.',
            mercado_text:
              'Atuação profissional em estrita conformidade legal na manipulação de cadastros de cidadãos.',
            portfolio_text:
              'Termo de conduta e boas práticas de proteção de dados para rotinas de escritório.',
            lessons: [
              {
                order: 1,
                title: 'A LGPD no Dia a Dia: O que Muda na Manipulação de Dados Pessoais',
                duration: 22,
                description:
                  'Entenda dados pessoais comuns vs. dados sensíveis e o cuidado com planilhas compartilhadas.',
              },
              {
                order: 2,
                title: 'Os Riscos de Redes Wi-Fi Públicas e o Uso de VPNs',
                duration: 20,
                description:
                  'Como hackers interceptam tráfego em cafeterias e aeroportos e como o túnel criptografado protege sua conexão.',
              },
              {
                order: 3,
                title: 'Políticas de Mesa Limpa, Bloqueio de Tela e Descarte Seguro de Mídias',
                duration: 18,
                description:
                  'Regras práticas de segurança física: Windows+L ao se afastar, triturar papéis e apagar dados de pen drives.',
              },
            ],
          },
          {
            order: 5,
            title: 'Atividades Práticas',
            icon: '🛠️',
            badge_label: 'Módulo 5',
            description:
              'Laboratório prático: simulação de incidente de segurança, auditoria de senhas vazadas e plano de resposta a incidentes.',
            tecnica_text:
              'Consulta a bases de dados vazados (Have I Been Pwned), verificação de permissões de aplicativos e antivírus.',
            mercado_text:
              'Capacidade de agir com rapidez e protocolo correto caso ocorra qualquer suspeita de invasão.',
            portfolio_text:
              'Relatório de auditoria de segurança pessoal com plano de mitigação implementado.',
            lessons: [
              {
                order: 1,
                title: 'Laboratório: Auditoria Pessoal de Vazamentos e Permissões',
                duration: 25,
                description:
                  'Verifique se seus e-mails constam em vazamentos históricos e revogue acessos de apps antigos.',
              },
              {
                order: 2,
                title: 'Plano de Resposta a Incidentes: Fui Vítima de um Golpe, e Agora?',
                duration: 25,
                description:
                  'Passo a passo emergencial: isolamento da máquina, troca de senhas mestras e comunicação aos canais oficiais.',
              },
            ],
          },
          {
            order: 6,
            title: 'Vídeos Recomendados',
            icon: '🎬',
            badge_label: 'Módulo 6',
            description:
              'Curadoria de investigações sobre os maiores ciberataques da história e documentários sobre espionagem digital.',
            tecnica_text:
              'Estudo do caso WannaCry, ransomware corporativo e a importância de backups off-line (3-2-1).',
            mercado_text:
              'Visão estratégica dos impactos econômicos e de reputação causados por negligência em cibersegurança.',
            portfolio_text:
              'Análise comentada sobre a evolução do ransomware e estratégias de resiliência.',
            lessons: [
              {
                order: 1,
                title: 'A Anatomia de um Grande Ataque de Ransomware',
                duration: 25,
                description:
                  'Como criminosos sequestram servidores hospitalares e governamentais e como a regra de backup 3-2-1 salva operações.',
              },
              {
                order: 2,
                title: 'A Geopolítica da Cibersegurança e Proteção de Infraestruturas Críticas',
                duration: 20,
                description:
                  'O papel de instituições como o SERPRO na custódia segura de dados estratégicos do Estado brasileiro.',
              },
            ],
          },
          {
            order: 7,
            title: 'Conclusão',
            icon: '🏆',
            badge_label: 'Módulo 7',
            description:
              'Síntese das competências em segurança na internet, compromisso ético e certificação oficial.',
            tecnica_text:
              'Consolidação da mentalidade preventiva e disseminação da cultura de segurança com colegas e familiares.',
            mercado_text:
              'Diferencial vital para qualquer profissional que lida com dados sensíveis e sistemas corporativos.',
            portfolio_text:
              'Certificado oficial de conclusão em Segurança na Internet com selo de boas práticas.',
            lessons: [
              {
                order: 1,
                title: 'Disseminando a Cultura de Segurança: Seja um Embaixador Digital',
                duration: 15,
                description:
                  'Como orientar colegas e proteger pessoas vulneráveis da sua família contra fraudes digitais.',
              },
              {
                order: 2,
                title: 'Encerramento e Emissão do Certificado Oficial',
                duration: 15,
                description:
                  'Conclusão do treinamento de segurança cibernética e emissão do certificado oficial.',
              },
            ],
          },
        ],
      },
      {
        title: 'Windows 11',
        slug: 'windows-11',
        description:
          'Domine o sistema operacional moderno da Microsoft: nova interface, multitarefa com Snap Layouts, segurança integrada, configurações avançadas e atalhos de alta produtividade.',
        coverKeyword: 'windows 11 operating system computer software modern desktop',
        bannerKeyword: 'abstract windows 11 blue wallpaper technology banner',
        modules: [
          {
            order: 1,
            title: 'Introdução ao Windows 11',
            icon: '🪟',
            badge_label: 'Módulo 1',
            description:
              'Apresentação do Windows 11, nova interface centralizada, requisitos de hardware (TPM 2.0) e navegação inicial.',
            tecnica_text:
              'Menu Iniciar repaginado, Barra de Tarefas centralizada, painel de Notificações e Configurações Rápidas.',
            mercado_text:
              'Adaptação imediata ao ambiente operacional padrão dos computadores e estações corporativas modernas.',
            portfolio_text:
              'Espaço de trabalho do Windows 11 configurado e otimizado para produtividade diária.',
            lessons: [
              {
                order: 1,
                title: 'Visão Geral do Windows 11 e Novidades Visuais',
                duration: 15,
                description:
                  'Entenda a filosofia de design Fluent, cantos arredondados, novos sons e estética minimalista do sistema.',
              },
              {
                order: 2,
                title: 'O Novo Menu Iniciar e a Barra de Tarefas Centralizada',
                duration: 18,
                description:
                  'Como fixar aplicativos essenciais, buscar documentos recentes e personalizar a barra de tarefas.',
              },
              {
                order: 3,
                title: 'A Central de Notificações, Calendário e Configurações Rápidas',
                duration: 15,
                description:
                  'Ajuste rápido de Wi-Fi, volume, Bluetooth, modo noturno e notificações com a tecla Win+A e Win+N.',
              },
            ],
          },
          {
            order: 2,
            title: 'Produtividade e Multitarefa: Snap Layouts e Múltiplas Áreas de Trabalho',
            icon: '⚡',
            badge_label: 'Módulo 2',
            description:
              'Organização de janelas com Snap Layouts, grupos de encaixe (Snap Groups) e desktops virtuais para foco.',
            tecnica_text:
              'Atalho Win+Z, divisão de tela em 2, 3 ou 4 áreas, criação de Desktops virtuais (Win+Tab) e navegação ágil.',
            mercado_text:
              'Dobro de agilidade na comparação de relatórios, digitação com fonte à vista e reuniões simultâneas.',
            portfolio_text:
              'Estruturação de duas áreas de trabalho virtuais separando rotina administrativa e projetos de TI.',
            lessons: [
              {
                order: 1,
                title: 'Dominando os Snap Layouts: Divisão de Janelas sem Esforço',
                duration: 20,
                description:
                  'Como passar o mouse sobre o botão de maximizar para organizar até 4 janelas na tela perfeitamente.',
              },
              {
                order: 2,
                title: 'Áreas de Trabalho Virtuais (Desktops): Separação Total de Contexto',
                duration: 20,
                description:
                  'Crie uma área para chamadas/e-mails e outra para produção focada sem poluição de janelas.',
              },
              {
                order: 3,
                title: 'Atalhos de Teclado Essenciais que Economizam Horas por Semana',
                duration: 20,
                description:
                  'Win+V (histórico de transferência), Win+Shift+S (captura inteligente) e Win+E (explorador).',
              },
            ],
          },
          {
            order: 3,
            title: 'O Novo Explorador de Arquivos e Armazenamento',
            icon: '📁',
            badge_label: 'Módulo 3',
            description:
              'Explorador de Arquivos com abas nativas, integração com OneDrive, busca indexada e compactação de pastas.',
            tecnica_text:
              'Navegação por abas estilo navegador, painel de detalhes, compartilhamento direto e compactação ZIP.',
            mercado_text:
              'Localização instantânea de documentos e relatórios sem perda de tempo em buscas manuais.',
            portfolio_text:
              'Biblioteca corporativa organizada com atalhos de acesso rápido e backup em nuvem sincronizado.',
            lessons: [
              {
                order: 1,
                title: 'Explorador de Arquivos com Abas: A Maior Atualização do Windows',
                duration: 20,
                description:
                  'Como usar múltiplas abas em uma única janela para transferir arquivos entre pastas com facilidade.',
              },
              {
                order: 2,
                title: 'Integração Nativa com o OneDrive e Arquivos sob Demanda',
                duration: 20,
                description:
                  'Entenda os ícones de nuvem, sincronização local e liberação de espaço em disco rígido.',
              },
              {
                order: 3,
                title: 'Pesquisa Rápida Indexada e Filtros de Arquivo Avançados',
                duration: 18,
                description:
                  'Encontre documentos pelo conteúdo interno de texto e data de modificação em segundos.',
              },
            ],
          },
          {
            order: 4,
            title: 'Configurações do Sistema, Segurança e Manutenção',
            icon: '🔒',
            badge_label: 'Módulo 4',
            description:
              'Painel de Configurações moderno, Windows Defender, Windows Update, gerenciamento de bateria e desempenho.',
            tecnica_text:
              'Windows Security nativo, isolamento de núcleo, desativação de programas na inicialização e limpeza de disco.',
            mercado_text:
              'Manutenção preventiva da máquina corporativa para garantir máxima velocidade e proteção constante.',
            portfolio_text:
              'Relatório de otimização de inicialização e diagnóstico de segurança do Windows 11 executado.',
            lessons: [
              {
                order: 1,
                title: 'O Painel de Configurações do Windows 11 e Atualizações',
                duration: 20,
                description:
                  'Como gerenciar dispositivos, áudio, contas de usuário e manter o sistema sempre atualizado.',
              },
              {
                order: 2,
                title: 'Segurança Integrada: Windows Defender e Proteção Contra Ransomware',
                duration: 22,
                description:
                  'Varredura automática contra ameaças, controle de pastas protegidas e segurança baseada em hardware.',
              },
              {
                order: 3,
                title: 'Otimização de Desempenho e Gerenciador de Tarefas Moderno',
                duration: 22,
                description:
                  'Identifique programas que pesam na inicialização e aprenda a usar o sensor de armazenamento automático.',
              },
            ],
          },
          {
            order: 5,
            title: 'Atividades Práticas',
            icon: '🛠️',
            badge_label: 'Módulo 5',
            description:
              'Laboratório prático: configuração completa de uma estação Windows 11 personalizada, segura e veloz.',
            tecnica_text:
              'Ajuste de Snap Layouts, ativação de histórico de transferência, configuração de energia e limpeza de inicialização.',
            mercado_text:
              'Capacidade de assumir qualquer computador Windows 11 corporativo e deixá-lo pronto para alta performance.',
            portfolio_text:
              'Guia de parametrização de ambiente de trabalho Windows 11 executado com sucesso.',
            lessons: [
              {
                order: 1,
                title: 'Laboratório: Parametrização Completa da Estação de Trabalho',
                duration: 25,
                description:
                  'Passo a passo dos 10 primeiros ajustes obrigatórios em qualquer computador recém-instalado.',
              },
              {
                order: 2,
                title: 'Simulação de Diagnóstico de Desaceleração do Sistema',
                duration: 20,
                description:
                  'Como usar o Gerenciador de Tarefas para identificar consumo anormal de memória ou CPU e restaurar fluidez.',
              },
            ],
          },
          {
            order: 6,
            title: 'Vídeos Recomendados',
            icon: '🎬',
            badge_label: 'Módulo 6',
            description:
              'Curadoria de palestras da Microsoft sobre o futuro do Windows com Copilot IA e integração entre nuvem e SO.',
            tecnica_text:
              'O papel do assistente Copilot integrado na barra de tarefas para automatizar comandos do sistema.',
            mercado_text:
              'Visão de futuro sobre a evolução dos sistemas operacionais híbridos impulsionados por inteligência artificial.',
            portfolio_text:
              'Síntese crítica sobre as transformações do trabalho digital com Windows e IA.',
            lessons: [
              {
                order: 1,
                title: 'Windows Copilot: A IA Generativa Integrada no Coração do Sistema',
                duration: 22,
                description:
                  'Demonstração de comandos por linguagem natural para alternar configurações e resumir documentos.',
              },
              {
                order: 2,
                title: 'Os Bastidores do Windows 11: Engenharia de Segurança e TPM 2.0',
                duration: 20,
                description:
                  'Por que o isolamento de hardware foi exigido para barrar ciberataques sofisticados modernos.',
              },
            ],
          },
          {
            order: 7,
            title: 'Conclusão',
            icon: '🏆',
            badge_label: 'Módulo 7',
            description:
              'Síntese das competências em Windows 11, checklist de produtividade e certificação oficial de proficiência.',
            tecnica_text:
              'Validação de domínio da interface moderna, atalhos de multitarefa e boas práticas de manutenção.',
            mercado_text:
              'Fluência comprovada no sistema operacional dominante no ecossistema corporativo global.',
            portfolio_text:
              'Certificado oficial de conclusão em Windows 11 com menção de excelência prática.',
            lessons: [
              {
                order: 1,
                title: 'Guia de Bolso: Os 20 Melhores Atalhos do Windows 11',
                duration: 15,
                description:
                  'Revisão dos atalhos que você usará todos os dias para trabalhar com velocidade recorde.',
              },
              {
                order: 2,
                title: 'Encerramento e Emissão do Certificado Oficial',
                duration: 15,
                description:
                  'Finalização do curso com orientações para emissão do certificado e conclusão na trilha SERPRO.',
              },
            ],
          },
        ],
      },
    ]

    // 3. Criar ou Atualizar os 11 novos cursos e seus módulos + aulas
    const resolvedCoursesMap = {}

    // A) Primeiro, localizar e preparar o Microsoft Word já existente
    let wordRec = null
    try {
      wordRec = app.findFirstRecordByFilter(
        'courses',
        'slug = "microsoft-word" || title = "Microsoft Word"',
      )
    } catch (_) {}

    if (wordRec) {
      // Garantir identidade visual da Trilha Informática (#6366f1 e Inter)
      wordRec.set('accent_color', '#6366f1')
      wordRec.set('font_family', 'Inter')
      app.save(wordRec)
      resolvedCoursesMap['Microsoft Word'] = wordRec
      console.log('0174: Curso Microsoft Word localizado e reutilizado. ID:', wordRec.id)
    }

    // B) Criar/atualizar os outros 11 cursos
    for (const cDef of newCoursesDefinitions) {
      let courseRec = null
      try {
        courseRec = app.findFirstRecordByFilter('courses', 'slug = {:slug} || title = {:title}', {
          slug: cDef.slug,
          title: cDef.title,
        })
      } catch (_) {}

      const coverUrl =
        'https://img.usecurling.com/p/1280/720?q=' +
        encodeURIComponent(cDef.coverKeyword) +
        '&sig=' +
        (Math.floor(Math.random() * 8000) + 1000)

      const bannerUrl =
        'https://img.usecurling.com/p/1200/400?q=' +
        encodeURIComponent(cDef.bannerKeyword) +
        '&sig=' +
        (Math.floor(Math.random() * 8000) + 1000)

      if (!courseRec) {
        courseRec = new Record(coursesCol)
        courseRec.set('title', cDef.title)
        courseRec.set('slug', cDef.slug)
        courseRec.set('description', cDef.description)
        courseRec.set('price', 0)
        courseRec.set('active', true)
        courseRec.set('accent_color', '#6366f1') // Trilha Informática
        courseRec.set('font_family', 'Inter')
        courseRec.set('course_cover', coverUrl)
        courseRec.set('module_banner_image', bannerUrl)
        courseRec.set('module_title_style', 'banner')
        courseRec.set('navigation_settings', {
          progression_mode: 'sequential',
          show_durations: true,
          show_next_module_button: true,
          show_progress_bar: true,
        })
        courseRec.set('layout_settings', {
          density: 'comfortable',
          sections_order: ['continue', 'modules', 'bonus', 'included'],
          show_stats: true,
        })
        courseRec.set('addons_settings', {
          enable_certificate: true,
          enable_magiccast: true,
          enable_magicvideo: true,
          enable_mindmap: true,
          enable_polls: true,
          enable_quiz: true,
        })
        app.save(courseRec)
        console.log(`0174: Curso criado: ${cDef.title} (ID: ${courseRec.id})`)
      } else {
        courseRec.set('title', cDef.title)
        courseRec.set('slug', cDef.slug)
        courseRec.set('description', cDef.description)
        courseRec.set('active', true)
        courseRec.set('accent_color', '#6366f1')
        courseRec.set('font_family', 'Inter')
        if (!courseRec.getString('course_cover')) {
          courseRec.set('course_cover', coverUrl)
        }
        if (!courseRec.getString('module_banner_image')) {
          courseRec.set('module_banner_image', bannerUrl)
        }
        if (!courseRec.getString('module_title_style')) {
          courseRec.set('module_title_style', 'banner')
        }
        app.save(courseRec)
        console.log(`0174: Curso atualizado: ${cDef.title} (ID: ${courseRec.id})`)
      }

      resolvedCoursesMap[cDef.title] = courseRec
      const effectiveCourseId = courseRec.id

      // C) Gerar Módulos e Aulas na sequência pedagógica do IA Turbo
      let globalLessonOrder = 1
      for (const mDef of cDef.modules) {
        const modSlug = cDef.slug + '-mod-' + mDef.order
        let modRec = null
        try {
          const foundMods = app.findRecordsByFilter(
            'course_modules',
            'course = {:cid} && (slug = {:slug} || title = {:title})',
            'order',
            1,
            0,
            { cid: effectiveCourseId, slug: modSlug, title: mDef.title },
          )
          if (foundMods && foundMods.length > 0) modRec = foundMods[0]
        } catch (_) {}

        if (!modRec) {
          modRec = new Record(modulesCol)
          modRec.set('course', effectiveCourseId)
          modRec.set('title', mDef.title)
          modRec.set('slug', modSlug)
          modRec.set('description', mDef.description)
          modRec.set('order', mDef.order)
          modRec.set('icon', mDef.icon)
          modRec.set('badge_label', mDef.badge_label)
          modRec.set('tecnica_text', mDef.tecnica_text)
          modRec.set('mercado_text', mDef.mercado_text)
          modRec.set('portfolio_text', mDef.portfolio_text)
          modRec.set('unlock_all_lessons', true)
          modRec.set('status', 'publicado')
          modRec.set('highlight_color', '#6366f1')
          app.save(modRec)
        } else {
          modRec.set('course', effectiveCourseId)
          modRec.set('title', mDef.title)
          modRec.set('slug', modSlug)
          modRec.set('description', mDef.description)
          modRec.set('order', mDef.order)
          modRec.set('icon', mDef.icon)
          modRec.set('badge_label', mDef.badge_label)
          modRec.set('tecnica_text', mDef.tecnica_text)
          modRec.set('mercado_text', mDef.mercado_text)
          modRec.set('portfolio_text', mDef.portfolio_text)
          modRec.set('unlock_all_lessons', true)
          modRec.set('status', 'publicado')
          modRec.set('highlight_color', '#6366f1')
          app.save(modRec)
        }

        // Aulas do módulo
        for (const lDef of mDef.lessons) {
          let lessonRec = null
          try {
            const foundLessons = app.findRecordsByFilter(
              'classroom_lessons',
              'course_id = {:cid} && module_id = {:mid} && title = {:title}',
              '-created',
              1,
              0,
              { cid: effectiveCourseId, mid: modRec.id, title: lDef.title },
            )
            if (foundLessons && foundLessons.length > 0) lessonRec = foundLessons[0]
          } catch (_) {}

          const lessonIdDaAula =
            'GT-' + cDef.slug.slice(0, 3).toUpperCase() + '-' + globalLessonOrder

          if (!lessonRec) {
            lessonRec = new Record(lessonsCol)
            lessonRec.set('course_id', effectiveCourseId)
            lessonRec.set('module_id', modRec.id)
            lessonRec.set('title', lDef.title)
            lessonRec.set('description', lDef.description)
            lessonRec.set('order', lDef.order)
            lessonRec.set('posicao', globalLessonOrder)
            lessonRec.set('id_da_aula', lessonIdDaAula)
            lessonRec.set('duration_minutes', lDef.duration)
            lessonRec.set('track', 'Informática')
            lessonRec.set('published', true)
            lessonRec.set('material_url', 'https://www.mudarcurso.com.br/planner-360.html?v=0')
            lessonRec.set('tags', [
              cDef.title,
              'Gestão em Tecnologia - SERPRO',
              'Informática',
              mDef.badge_label,
            ])
            lessonRec.set(
              'content',
              `<h2>${lDef.title}</h2><p><strong>${cDef.title} — ${mDef.title} (${mDef.badge_label})</strong></p><p>${lDef.description}</p><p>Pratique as orientações desta aula e aplique os conhecimentos no seu laboratório prático.</p>`,
            )
            lessonRec.set('lab_config', {
              enabled: true,
              title: `Laboratório Prático: ${lDef.title}`,
              description: `Exercício prático guiado de ${cDef.title}: ${lDef.title}.`,
              instructions: `1. Abra as ferramentas indicadas para a aula.\n2. Execute a prática de ${lDef.title}.\n3. Salve e documente seu resultado.`,
              estimated_minutes: 20,
            })
            lessonRec.set('quiz_config', {
              enabled: true,
              passing_score_percent: 80,
              questions: [
                {
                  id: `q_${globalLessonOrder}_1`,
                  statement: `Qual o principal objetivo prático da aula ${lDef.title} em ${cDef.title}?`,
                  options: [
                    {
                      id: 'a',
                      text: `Compreender e aplicar os procedimentos de ${lDef.title} com precisão técnica`,
                    },
                    { id: 'b', text: 'Executar tarefas sem conferência das diretrizes' },
                    { id: 'c', text: 'Pular a etapa e ir direto para o final do curso' },
                  ],
                  correct_option: 'a',
                  explanation: `A aula aborda a aplicação metodológica e padrões profissionais de ${lDef.title}.`,
                },
              ],
            })
            app.save(lessonRec)
          } else {
            lessonRec.set('course_id', effectiveCourseId)
            lessonRec.set('module_id', modRec.id)
            lessonRec.set('title', lDef.title)
            lessonRec.set('description', lDef.description)
            lessonRec.set('order', lDef.order)
            lessonRec.set('posicao', globalLessonOrder)
            lessonRec.set('duration_minutes', lDef.duration)
            lessonRec.set('track', 'Informática')
            lessonRec.set('published', true)
            app.save(lessonRec)
          }

          globalLessonOrder++
        }
      }
    }

    // 4. Montar a lista exata dos 12 cursos na ordem estrita solicitada:
    // 1) Canva
    // 2) Corel Draw X8
    // 3) Digitação Interativa
    // 4) Excel Básico e Avançado
    // 5) Illustrator 2022
    // 6) InDesign
    // 7) Introdução a Informática
    // 8) Microsoft Word
    // 9) PhotoShop CC
    // 10) Power Point
    // 11) Segurança na Internet
    // 12) Windows 11
    const orderedCourseTitles = [
      'Canva',
      'Corel Draw X8',
      'Digitação Interativa',
      'Excel Básico e Avançado',
      'Illustrator 2022',
      'InDesign',
      'Introdução a Informática',
      'Microsoft Word',
      'PhotoShop CC',
      'Power Point',
      'Segurança na Internet',
      'Windows 11',
    ]

    const nowIso = new Date().toISOString()
    const trackCoursesArray = []

    for (let i = 0; i < orderedCourseTitles.length; i++) {
      const cTitle = orderedCourseTitles[i]
      const rec = resolvedCoursesMap[cTitle]
      if (rec) {
        trackCoursesArray.push({
          id: rec.id,
          title: rec.getString('title'),
          duration_hours: 20,
          order: i + 1,
          confirmed: true,
          confirmed_at: nowIso,
        })
      }
    }

    // 5. Criar / Atualizar a Trilha "Gestão em Tecnologia - SERPRO" em learning_tracks
    const trackTitle = 'Gestão em Tecnologia - SERPRO'
    const trackDescription =
      'Formação completa de qualificação tecnológica e corporativa voltada para padrões do SERPRO. Cobre todo o ecossistema digital de produtividade, design gráfico, diagramação editorial, planilhas avançadas, digitação interativa, apresentações executivas e segurança da informação em 12 cursos práticos estruturados.'
    const targetAudience =
      'Profissionais, servidores e candidatos a carreiras de tecnologia corporativa e pública'
    const trackCategory = 'Tecnologia & Dados'
    const trackLevel = 'Completo'

    // Verificar se já existe a trilha (template oficial ou do usuário)
    let existingTrack = null
    try {
      const foundTracks = app.findRecordsByFilter(
        'learning_tracks',
        `title = "${trackTitle}"`,
        '-created',
        1,
        0,
      )
      if (foundTracks && foundTracks.length > 0) {
        existingTrack = foundTracks[0]
      }
    } catch (_) {}

    if (!existingTrack) {
      const rec = new Record(tracksCol)
      rec.set('title', trackTitle)
      rec.set('description', trackDescription)
      rec.set('target_audience', targetAudience)
      rec.set('level', trackLevel)
      rec.set('category', trackCategory)
      rec.set('is_template', true) // Template oficial disponível para todos
      rec.set('is_ai_generated', false)
      rec.set('choices_confirmed', true)
      rec.set('status', 'concluida')
      rec.set('user', adminUserId)
      rec.set('courses', trackCoursesArray)
      app.save(rec)
      console.log('0174: Trilha Gestão em Tecnologia - SERPRO criada com sucesso! ID:', rec.id)
    } else {
      existingTrack.set('title', trackTitle)
      existingTrack.set('description', trackDescription)
      existingTrack.set('target_audience', targetAudience)
      existingTrack.set('level', trackLevel)
      existingTrack.set('category', trackCategory)
      existingTrack.set('is_template', true)
      existingTrack.set('choices_confirmed', true)
      existingTrack.set('status', 'concluida')
      existingTrack.set('user', adminUserId)
      existingTrack.set('courses', trackCoursesArray)
      app.save(existingTrack)
      console.log(
        '0174: Trilha Gestão em Tecnologia - SERPRO atualizada com sucesso! ID:',
        existingTrack.id,
      )
    }
  },
  (app) => {
    // Reversão
    try {
      const track = app.findFirstRecordByFilter(
        'learning_tracks',
        'title = "Gestão em Tecnologia - SERPRO"',
      )
      if (track) app.delete(track)
    } catch (_) {}
  },
)
