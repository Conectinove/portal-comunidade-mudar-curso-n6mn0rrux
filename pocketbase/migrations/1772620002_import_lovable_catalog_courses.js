/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('courses')

    // Cursos extraídos do catálogo Lovable / MudarCurso (link: https://preview--mudarcurso.mudarcurso-com-br.lovable.app/catalogo-de-cursos)
    const coursesToImport = [
      {
        title: '(EJA) - Fundamental',
        slug: 'eja-fundamental',
        description:
          'Conclua o Ensino Fundamental com acompanhamento pedagógico e metodologia acelerada focada em jovens e adultos. Conteúdo direto ao ponto com certificado.',
        price: 799.99,
        original_price: 959.99,
        course_level: 'Iniciante',
        course_duration_hours: 1200,
        accent_color: '#0ea5e9',
        font_family: 'Montserrat',
        course_cover: 'https://img.usecurling.com/p/1280/720?q=education%20study%20books%20diploma',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=classroom%20adult%20education%20learning%20banner',
        is_published: true,
        active: true,
        is_destaque_home: true,
        instructor_name: 'Donna Simpática',
        rating: 4.9,
      },
      {
        title: '(EJA) - Médio',
        slug: 'eja-medio',
        description:
          'Tá na hora de terminar o Ensino Médio e começar uma nova história. Conquiste seu certificado com flexibilidade de horários e metodologia prática.',
        price: 999.99,
        original_price: 1499.99,
        course_level: 'Iniciante',
        course_duration_hours: 1341,
        accent_color: '#0ea5e9',
        font_family: 'Montserrat',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=high%20school%20diploma%20graduation%20student',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=high%20school%20learning%20books%20banner',
        is_published: true,
        active: true,
        is_destaque_home: true,
        instructor_name: 'Donna Simpática',
        rating: 4.9,
      },
      {
        title: '30 Dias de Histórias Infantis em Vídeo',
        slug: '30-dias-de-historias-infantis-em-video',
        description:
          'Para famílias e educadores que amam transformar a hora de dormir em uma aventura mágica com 30 vídeos narrados e atividades de reflexão.',
        price: 0,
        original_price: 197.0,
        course_level: 'Iniciante',
        course_duration_hours: 30,
        accent_color: '#8b5cf6',
        font_family: 'Quicksand',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=children%20storytelling%20fairy%20tale%20books',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=kids%20fantasy%20illustration%20stars%20banner',
        is_published: true,
        active: true,
        is_destaque_home: false,
        instructor_name: 'Donna Simpática',
        rating: 4.8,
      },
      {
        title: 'Access 2016',
        slug: 'access-2016',
        description:
          'Aprenda bancos de dados relacionais, criação de tabelas, consultas SQL visuais, formulários interativos e relatórios automatizados no Microsoft Access 2016.',
        price: 599.99,
        original_price: 799.99,
        course_level: 'Iniciante',
        course_duration_hours: 20,
        accent_color: '#6366f1',
        font_family: 'Inter',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=database%20sql%20access%20data%20tables',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=technology%20database%20server%20banner',
        is_published: true,
        active: true,
        is_destaque_home: false,
        instructor_name: 'Donna Simpática',
        rating: 4.7,
      },
      {
        title: 'After Effects',
        slug: 'after-effects',
        description:
          'Aprenda After Effects de forma prática e se torne referência em motion graphics, animações de títulos, vinhetas e efeitos especiais profissionais.',
        price: 699.99,
        original_price: 899.99,
        course_level: 'Iniciante',
        course_duration_hours: 15,
        accent_color: '#ec4899',
        font_family: 'Poppins',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=motion%20graphics%20video%20editing%20effects',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=creative%20motion%20design%20banner',
        is_published: true,
        active: true,
        is_destaque_home: true,
        instructor_name: 'Donna Simpática',
        rating: 4.9,
      },
      {
        title: 'Agente Comunitário de Saúde',
        slug: 'agente-comunitario-de-saude',
        description:
          'Torne-se um Agente Comunitário de Saúde: aprenda as rotinas do SUS, visitas domiciliares, prevenção de doenças e promoção de bem-estar na comunidade.',
        price: 0,
        original_price: 497.0,
        course_level: 'Iniciante',
        course_duration_hours: 80,
        accent_color: '#0ea5e9',
        font_family: 'Montserrat',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=community%20health%20nurse%20healthcare%20visit',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=healthcare%20community%20support%20banner',
        is_published: true,
        active: true,
        is_destaque_home: false,
        instructor_name: 'Equipe de Saúde MudarCurso',
        rating: 4.8,
      },
      {
        title: "Arsenal do Recomeço: O Guia Definitivo de Modelos para Dominar o 'Novo'",
        slug: 'templates-arsenal-do-recomeco-o-guia-definitivo-de-modelos-para-dominar-o-novo',
        description:
          'Transforme a incerteza da mudança em um plano de ação estruturado com este arquivo de modelos prontos para transição de carreiras, projetos e novos hábitos.',
        price: 0,
        original_price: 297.0,
        course_level: 'Iniciante',
        course_duration_hours: 10,
        accent_color: '#8b5cf6',
        font_family: 'Quicksand',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=personal%20growth%20career%20transition%20planning',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=life%20planning%20journal%20routine%20banner',
        is_published: true,
        active: true,
        is_destaque_home: false,
        instructor_name: 'MudarCurso Lab',
        rating: 4.9,
      },
      {
        title: 'Auxiliar de Veterinário',
        slug: 'auxiliar-de-veterinario',
        description:
          'Entre na área pet, um dos mercados mais aquecidos: cuidados básicos com cães e gatos, primeiros socorros, rotinas de clínicas veterinárias e medicação assistida.',
        price: 0,
        original_price: 497.0,
        course_level: 'Iniciante',
        course_duration_hours: 130,
        accent_color: '#0ea5e9',
        font_family: 'Montserrat',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=veterinary%20clinic%20dog%20puppy%20care',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=veterinary%20pet%20care%20banner',
        is_published: true,
        active: true,
        is_destaque_home: true,
        instructor_name: 'Equipe Vet MudarCurso',
        rating: 4.85,
      },
      {
        title: 'Bolo Caseiro Lucrativo',
        slug: 'bolo-caseiro',
        description:
          'Seu forno pode ser sua maior fonte de renda: receitas testadas de bolos caseiros, massas fofinhas, coberturas irresistíveis, precificação e vendas por encomenda.',
        price: 759.99,
        original_price: 999.99,
        course_level: 'Iniciante',
        course_duration_hours: 30,
        accent_color: '#f59e0b',
        font_family: 'Lato',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=homemade%20cake%20baking%20pastry%20kitchen',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=bakery%20cake%20pastry%20banner',
        is_published: true,
        active: true,
        is_destaque_home: false,
        instructor_name: 'Donna Simpática',
        rating: 4.9,
      },
      {
        title: 'Cold Mail Pro: Modelos de E-mail de Alta Conversão',
        slug: 'templates-cold-mail-pro-o-arquivo-secreto-de-modelos-de-e-mail-de-alta-conversao',
        description:
          'Coleção de templates validados para prospecção outbound, parcerias B2B e vendas consultivas com alta taxa de abertura e resposta positiva.',
        price: 545.0,
        original_price: 894.0,
        course_level: 'Iniciante',
        course_duration_hours: 12,
        accent_color: '#ec4899',
        font_family: 'Poppins',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=email%20marketing%20business%20inbox%20sales',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=email%20outreach%20campaign%20banner',
        is_published: true,
        active: true,
        is_destaque_home: false,
        instructor_name: 'MudarCurso Growth',
        rating: 4.75,
      },
      {
        title: 'Curso de Illustrator: Design Gráfico do Zero ao Pro',
        slug: 'dominando-o-illustrator',
        description:
          'Vetorização profissional, criação de logotipos, ilustrações publicitárias e peças gráficas de alto padrão com Adobe Illustrator.',
        price: 990.0,
        original_price: 999.0,
        course_level: 'Iniciante',
        course_duration_hours: 48,
        accent_color: '#ec4899',
        font_family: 'Poppins',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=vector%20graphics%20illustrator%20graphic%20design',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=digital%20illustration%20vector%20banner',
        is_published: true,
        active: true,
        is_destaque_home: false,
        instructor_name: 'Donna Criativa',
        rating: 4.8,
      },
      {
        title: 'Do Zero ao Lucro: Manual Prático de Planejamento de Negócios',
        slug: 'workbook-do-zero-ao-lucro-o-manual-pratico-de-planejamento-de-negocios',
        description:
          'Transforme sua ideia em uma operação lucrativa com guia passo a passo: modelo de negócios Canvas, validação com clientes, custos e metas de receita.',
        price: 0,
        original_price: 397.0,
        course_level: 'Iniciante',
        course_duration_hours: 15,
        accent_color: '#8b5cf6',
        font_family: 'Quicksand',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=business%20plan%20startup%20strategy%20finance',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=business%20strategy%20growth%20banner',
        is_published: true,
        active: true,
        is_destaque_home: false,
        instructor_name: 'MudarCurso Negócios',
        rating: 4.9,
      },
      {
        title: 'Domine a Informática: Formação Essencial com Certificado',
        slug: 'informatica-essencial',
        description:
          'Aprenda os fundamentos da computação: navegação profissional, segurança de dados, suíte de escritório e rotinas digitais indispensáveis para o mercado.',
        price: 299.99,
        original_price: 499.99,
        course_level: 'Iniciante',
        course_duration_hours: 40,
        accent_color: '#6366f1',
        font_family: 'Inter',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=computer%20learning%20laptop%20office%20skills',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=modern%20computer%20workspace%20banner',
        is_published: true,
        active: true,
        is_destaque_home: true,
        instructor_name: 'Prof. SERPRÓ',
        rating: 4.9,
      },
      {
        title: 'Domine o Excel e Aumente sua Produtividade no Trabalho',
        slug: 'excel-produtividade-trabalho',
        description:
          'Dê seus primeiros passos no Excel e aprenda a criar planilhas inteligentes do zero, automatizando tarefas manuais em processos ágeis e organizados.',
        price: 22.0,
        original_price: 999.0,
        course_level: 'Iniciante',
        course_duration_hours: 12,
        accent_color: '#6366f1',
        font_family: 'Inter',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=spreadsheet%20excel%20charts%20data%20analysis',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=financial%20spreadsheet%20analytics%20banner',
        is_published: true,
        active: true,
        is_destaque_home: true,
        instructor_name: 'Donna Simpática',
        rating: 4.95,
      },
      {
        title: 'Domine Python do Zero: Guia Prático para Profissionais',
        slug: 'python-para-profissionais-gratis',
        description:
          'Curso completo de Python com foco em scripts de automação, manipulação de dados com Pandas e integração com ferramentas do dia a dia corporativo.',
        price: 0,
        original_price: 597.0,
        course_level: 'Iniciante',
        course_duration_hours: 35,
        accent_color: '#6366f1',
        font_family: 'Inter',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=python%20programming%20code%20developer%20screen',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=programming%20syntax%20code%20banner',
        is_published: true,
        active: true,
        is_destaque_home: true,
        instructor_name: 'Dev SERPRÓ',
        rating: 4.85,
      },
      {
        title: 'Domínio Digital: Do Zero ao Profissional',
        slug: 'dom-nio-digital-do-zero-ao-profissional',
        description:
          'Formação completa em habilidades digitais contemporâneas: fluência em ferramentas na nuvem, produtividade com inteligência artificial e comunicação assertiva.',
        price: 299.99,
        original_price: 499.99,
        course_level: 'Iniciante',
        course_duration_hours: 40,
        accent_color: '#6366f1',
        font_family: 'Inter',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=digital%20transformation%20tablet%20work%20skills',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=technology%20digital%20cloud%20banner',
        is_published: true,
        active: true,
        is_destaque_home: false,
        instructor_name: 'Donna Simpática',
        rating: 4.8,
      },
      {
        title: 'EducaPlay KIDS: 200+ Jogos Pedagógicos',
        slug: 'educaplay-kids',
        description:
          'Banco prático com mais de 200 dinâmicas e jogos lúdicos prontos para imprimir e aplicar em sala de aula ou em casa com foco no desenvolvimento infantil.',
        price: 0,
        original_price: 247.0,
        course_level: 'Iniciante',
        course_duration_hours: 200,
        accent_color: '#8b5cf6',
        font_family: 'Quicksand',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=pedagogy%20educational%20games%20children%20fun',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=colorful%20kids%20education%20shapes%20banner',
        is_published: true,
        active: true,
        is_destaque_home: false,
        instructor_name: 'Donna Simpática',
        rating: 4.9,
      },
      {
        title: 'Excel Estratégico para o Mercado de Trabalho',
        slug: 'excel-estrategico-mercado-trabalho',
        description:
          'Focado em resolver problemas corporativos reais: estruturação de bancos de dados, funções lógicas, procx, tabelas dinâmicas e dashboards decisórios.',
        price: 299.99,
        original_price: 499.99,
        course_level: 'Iniciante',
        course_duration_hours: 14,
        accent_color: '#6366f1',
        font_family: 'Inter',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=business%20dashboard%20excel%20metrics%20report',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=data%20charts%20spreadsheet%20banner',
        is_published: true,
        active: true,
        is_destaque_home: false,
        instructor_name: 'Especialista em BI MudarCurso',
        rating: 4.85,
      },
      {
        title: 'Freelancer Consistente: Carteira de Clientes e Renda',
        slug: 'freelancer-consistente',
        description:
          'Aprenda rotina de prospecção, precificação de serviços, contratos de prestação de serviços e retenção de clientes recorrentes.',
        price: 297.0,
        original_price: 497.0,
        course_level: 'Iniciante',
        course_duration_hours: 18,
        accent_color: '#ec4899',
        font_family: 'Poppins',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=freelancer%20working%20laptop%20coffee%20desk',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=remote%20work%20freelance%20workspace%20banner',
        is_published: true,
        active: true,
        is_destaque_home: false,
        instructor_name: 'MudarCurso Carreiras',
        rating: 4.8,
      },
      {
        title: 'Gestão Celular: Liderança e Grupos Pequenos',
        slug: 'gestao-celular',
        description:
          'Fundamentos essenciais para liderar pequenos grupos com propósito e eficiência, multiplicando líderes e construindo forte engajamento.',
        price: 199.0,
        original_price: 349.0,
        course_level: 'Iniciante',
        course_duration_hours: 16,
        accent_color: '#8b5cf6',
        font_family: 'Quicksand',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=leadership%20team%20meeting%20discussion%20group',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=community%20leadership%20together%20banner',
        is_published: true,
        active: true,
        is_destaque_home: false,
        instructor_name: 'Prof. Liderança',
        rating: 4.75,
      },
      {
        title: 'HTML e CSS: Criação de Sites Modernos',
        slug: 'html-e-css',
        description:
          'Aprenda HTML semântico e CSS moderno (Flexbox, Grid e responsividade) do zero, desenvolvendo páginas reais que funcionam em qualquer tela.',
        price: 899.99,
        original_price: 1099.99,
        course_level: 'Iniciante',
        course_duration_hours: 120,
        accent_color: '#6366f1',
        font_family: 'Inter',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=html%20css%20code%20web%20design%20developer',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=frontend%20coding%20web%20banner',
        is_published: true,
        active: true,
        is_destaque_home: false,
        instructor_name: 'Dev SERPRÓ',
        rating: 4.85,
      },
      {
        title: 'Informática Essencial - SERPRÓ',
        slug: 'informatica-essencial-serpro',
        description:
          'Use o computador com total autonomia no padrão corporativo: Windows, organização de pastas, internet segura, Word, Excel e PowerPoint com certificado SERPRÓ.',
        price: 1399.99,
        original_price: 1799.99,
        course_level: 'Iniciante',
        course_duration_hours: 156,
        accent_color: '#6366f1',
        font_family: 'Inter',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=desktop%20computer%20office%20typing%20student',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=corporate%20training%20serpro%20banner',
        is_published: true,
        active: true,
        is_destaque_home: true,
        instructor_name: 'Coordenação SERPRÓ',
        rating: 4.95,
      },
      {
        title: 'MagicAuthor — Introdução à Autoria com IA',
        slug: 'magicauthor-introducao',
        description:
          'Aprenda a criar cursos, planos de aula, apostilas e quizzes interativos em minutos com o motor de inteligência artificial generativa MagicAuthor.',
        price: 0,
        original_price: 197.0,
        course_level: 'Iniciante',
        course_duration_hours: 5,
        accent_color: '#6366f1',
        font_family: 'Inter',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=artificial%20intelligence%20writing%20author%20magic',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=creative%20artificial%20intelligence%20banner',
        is_published: true,
        active: true,
        is_destaque_home: false,
        instructor_name: 'IA MudarCurso',
        rating: 4.9,
      },
      {
        title: 'Maquiagem Profissional: Domine as Bases e Fature com Beleza',
        slug: 'maquiagem-profissional-donnastylo',
        description:
          'Dê seus primeiros passos no universo da beleza com DonnaStylo: preparação de pele, contorno, técnicas de esfumado, biossegurança e atendimento a clientes.',
        price: 497.0,
        original_price: 1499.0,
        course_level: 'Iniciante',
        course_duration_hours: 45,
        accent_color: '#ec4899',
        font_family: 'Poppins',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=makeup%20cosmetics%20beauty%20salon%20brushes',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=beauty%20makeup%20fashion%20banner',
        is_published: true,
        active: true,
        is_destaque_home: true,
        instructor_name: 'DonnaStylo',
        rating: 4.9,
      },
      {
        title: 'Marketing Digital Estratégico',
        slug: 'marketing-digital-estrategico',
        description:
          'Descubra como estruturar campanhas de tráfego pago, funis de conteúdo no Instagram e WhatsApp, automações e copy de vendas para gerar faturamento contínuo.',
        price: 197.0,
        original_price: 297.0,
        course_level: 'Iniciante',
        course_duration_hours: 40,
        accent_color: '#ec4899',
        font_family: 'Poppins',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=digital%20marketing%20strategy%20smartphone%20analytics',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=digital%20marketing%20campaign%20banner',
        is_published: true,
        active: true,
        is_destaque_home: true,
        instructor_name: 'Donna Simpática',
        rating: 4.85,
      },
      {
        title: 'Mudar Academy: A Nova Era da Carreira Profissional',
        slug: 'mudar-academy-a-nova-era-da-carreira-profissional',
        description:
          'Trilha mestre de posicionamento de carreira, portfólio de alta conversão, negociação salarial e transição guiada para áreas de alta demanda no mercado digital.',
        price: 299.99,
        original_price: 499.99,
        course_level: 'Iniciante',
        course_duration_hours: 40,
        accent_color: '#8b5cf6',
        font_family: 'Quicksand',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=career%20growth%20professional%20handshake%20success',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=career%20development%20mentorship%20banner',
        is_published: true,
        active: true,
        is_destaque_home: false,
        instructor_name: 'Donna Simpática',
        rating: 4.9,
      },
      {
        title: 'Negócios Criativos Viva: Do Talento ao Negócio',
        slug: 'negocios-criativos-viva',
        description:
          'Transforme seu talento autoral em um negócio viável e estruturado: esteira de produtos, identidade visual, precificação justa e captação de clientes.',
        price: 297.9,
        original_price: 497.0,
        course_level: 'Iniciante',
        course_duration_hours: 24,
        accent_color: '#8b5cf6',
        font_family: 'Quicksand',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=creative%20business%20handmade%20artist%20studio',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=creative%20entrepreneurship%20banner',
        is_published: true,
        active: true,
        is_destaque_home: false,
        instructor_name: 'MudarCurso Criativos',
        rating: 4.8,
      },
      {
        title: 'NR-1: Disposições Gerais e Gerenciamento de Riscos',
        slug: 'nr-1',
        description:
          'Aprenda os direitos e deveres dos trabalhadores e empregadores, identificação de riscos ocupacionais, PGR (Programa de Gerenciamento de Riscos) e diretrizes da NR-1.',
        price: 0,
        original_price: 299.99,
        course_level: 'Iniciante',
        course_duration_hours: 10,
        accent_color: '#0ea5e9',
        font_family: 'Montserrat',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=construction%20worker%20helmet%20safety%20industrial',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=occupational%20safety%20industry%20banner',
        is_published: true,
        active: true,
        is_destaque_home: false,
        instructor_name: 'Eng. de Segurança do Trabalho',
        rating: 4.85,
      },
      {
        title: 'Educação Física Aplicada e Treinamento Funcional',
        slug: 'educacao-fisica',
        description:
          'Aprenda os princípios do movimento humano, prescrição de exercícios funcionais, postura e rotinas saudáveis para atuar em academias, estúdios ou consultorias.',
        price: 299.99,
        original_price: 499.99,
        course_level: 'Iniciante',
        course_duration_hours: 40,
        accent_color: '#0ea5e9',
        font_family: 'Montserrat',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=fitness%20personal%20trainer%20workout%20gym',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=fitness%20healthy%20sports%20banner',
        is_published: true,
        active: true,
        is_destaque_home: false,
        instructor_name: 'Donna Saúde',
        rating: 4.8,
      },
      {
        title: 'AutoCAD 2D e 3D Profissional',
        slug: 'autocad-2d-e-3d',
        description:
          'Desenhe o próprio futuro dominando plantas baixas, cortes, fachadas, blocos dinâmicos e modelagem tridimensional no AutoCAD.',
        price: 497.0,
        original_price: 999.99,
        course_level: 'Iniciante',
        course_duration_hours: 50,
        accent_color: '#6366f1',
        font_family: 'Inter',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=autocad%20blueprint%20architecture%20drafting',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=architectural%20blueprint%20cad%20banner',
        is_published: true,
        active: true,
        is_destaque_home: true,
        instructor_name: 'Donna Simpática',
        rating: 4.9,
      },
      {
        title: 'Análises Clínicas e Rotinas Laboratoriais',
        slug: 'analises-clinicas',
        description:
          'Aprenda procedimentos de coleta biológica, preparo de amostras, biossegurança, controle de qualidade e operação de equipamentos em laboratório clínico.',
        price: 497.0,
        original_price: 899.99,
        course_level: 'Iniciante',
        course_duration_hours: 60,
        accent_color: '#0ea5e9',
        font_family: 'Montserrat',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=clinical%20laboratory%20microscope%20blood%20test',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=medical%20laboratory%20research%20banner',
        is_published: true,
        active: true,
        is_destaque_home: false,
        instructor_name: 'Donna Simpática',
        rating: 4.85,
      },
      {
        title: 'Espanhol para Negócios e Viagens',
        slug: 'espanhol',
        description:
          'Comunicação direta e vocabulário prático em língua espanhola para atendimento ao cliente, entrevistas de emprego, viagens e relações comerciais na América Latina.',
        price: 299.99,
        original_price: 499.99,
        course_level: 'Iniciante',
        course_duration_hours: 40,
        accent_color: '#f59e0b',
        font_family: 'Lato',
        course_cover:
          'https://img.usecurling.com/p/1280/720?q=spanish%20language%20learning%20spain%20books',
        module_banner_image:
          'https://img.usecurling.com/p/1200/400?q=language%20learning%20communication%20banner',
        is_published: true,
        active: true,
        is_destaque_home: false,
        instructor_name: 'Donna Simpática',
        rating: 4.8,
      },
    ]

    for (const item of coursesToImport) {
      try {
        // Busca idempotente: verifica se já existe registro com mesmo slug ou mesmo título
        let existing = null
        try {
          existing = app.findFirstRecordByFilter(
            'courses',
            `slug = '${item.slug}' || title = '${item.title.replace(/'/g, "\\'")}'`,
          )
        } catch {
          existing = null
        }

        if (!existing) {
          const record = new Record(collection)
          record.set('title', item.title)
          record.set('slug', item.slug)
          record.set('description', item.description)
          record.set('price', item.price)
          record.set('original_price', item.original_price)
          record.set('course_level', item.course_level)
          record.set('course_duration_hours', item.course_duration_hours)
          record.set('accent_color', item.accent_color)
          record.set('font_family', item.font_family)
          record.set('course_cover', item.course_cover)
          record.set('module_banner_image', item.module_banner_image)
          record.set('is_published', item.is_published)
          record.set('active', item.active)
          record.set('is_destaque_home', item.is_destaque_home)
          record.set('instructor_name', item.instructor_name)
          record.set('rating', item.rating)
          record.set('addons_settings', {
            enable_certificate: true,
            enable_quiz: true,
            enable_mindmap: true,
            enable_magicvideo: true,
            enable_magiccast: true,
            enable_polls: true,
          })
          app.save(record)
        }
      } catch (err) {
        console.log('Erro ao importar curso ' + item.slug + ': ' + err)
      }
    }
  },
  (app) => {
    // Rollback opcional
  },
)
