/// <reference path="../pb_data/types.d.ts" />
// 0.0.917 — Seed idempotente de portais personalizados de exemplo em português
// (coleção portal_custom_pages). No-op em banco que já tenha páginas: a condição
// de guarda é a existência de qualquer registro publicado com os slugs-âncora.
// Páginas no modo 'blocks' (o mesmo motor do hub /portais e da aba Páginas
// Personalizadas do admin) — publicadas, sem agendamento.
migrate(
  (app) => {
    let collection = null
    try {
      collection = app.findCollectionByNameOrId('portal_custom_pages')
    } catch {
      // Coleção ainda não existe nesta cópia (a 1772631000 cria na origem):
      // nada a semear aqui.
      return
    }

    const slugAnchor = 'guia-rapido-da-comunidade'
    const existing = app.findRecordsByFilter(collection.id, "slug = '" + slugAnchor + "'", '', 1, 0)
    if (existing.length > 0) {
      // Banco já foi semeado (ou o admin criou a própria âncora): no-op.
      return
    }

    const seed = [
      {
        name: 'Guia Rápido da Comunidade',
        slug: 'guia-rapido-da-comunidade',
        icon: 'Rocket',
        accent_color: '#8b5cf6',
        description: 'Tudo que você precisa saber para começar no portal em 5 minutos.',
        seo_description:
          'Guia rápido da Comunidade Mudar Curso: como navegar no feed, sala de aula, portais e Typing Lab.',
        blocks: [
          {
            id: 'guia-hero',
            type: 'heading',
            level: 1,
            text: 'Bem-vindo à Comunidade Mudar Curso!',
            align: 'center',
          },
          {
            id: 'guia-intro',
            type: 'text',
            text: 'Este guia mostra o essencial para você aproveitar o portal desde o primeiro dia. Leva menos de 5 minutos — e vale cada um deles.',
            align: 'center',
          },
          { id: 'guia-div1', type: 'divider', height: 1 },
          { id: 'guia-h1', type: 'heading', level: 2, text: '1. Feed da comunidade' },
          {
            id: 'guia-p1',
            type: 'text',
            text: 'O feed é o coração do portal: poste dúvidas, conquistas e materiais. Use os filtros por categoria e a busca para encontrar assuntos específicos sem recarregar a página.',
          },
          { id: 'guia-h2', type: 'heading', level: 2, text: '2. Sala de aula (Segundo Cérebro)' },
          {
            id: 'guia-p2',
            type: 'text',
            text: 'Na Sala de Aula você acessa seus cursos, aulas e trilhas. O Segundo Cérebro · MagicAuthor ajuda a criar aulas, resumos e exercícios com IA — inclusive conectando seus arquivos do Google Drive.',
          },
          { id: 'guia-h3', type: 'heading', level: 2, text: '3. Typing Lab' },
          {
            id: 'guia-p3',
            type: 'text',
            text: 'O Typing Lab mede sua velocidade (PPM) e precisão com treinos guiados, desafios semanais e certificado de proficiência ao atingir os critérios. Entre em /typing-lab e comece uma sessão de 1 minuto para calibrar seu nível.',
          },
          { id: 'guia-h4', type: 'heading', level: 2, text: '4. Portais' },
          {
            id: 'guia-p4',
            type: 'text',
            text: 'A aba Portais reúne páginas personalizadas, links úteis e este guia. Volte aqui sempre que se perder — ou use a Central de Gerenciamento no painel administrativo.',
          },
          { id: 'guia-div2', type: 'divider', height: 1 },
          {
            id: 'guia-cta',
            type: 'button',
            label: 'Ir para o feed da comunidade',
            url: '/comunidade/feed',
            align: 'center',
          },
        ],
      },
      {
        name: 'Manual do Aluno',
        slug: 'manual-do-aluno',
        icon: 'GraduationCap',
        accent_color: '#0ea5e9',
        description: 'Regras da casa, canais de apoio e boas práticas de estudo.',
        seo_description:
          'Manual do Aluno da Comunidade Mudar Curso: conduta, certificados, suporte e boas práticas.',
        blocks: [
          {
            id: 'manual-hero',
            type: 'heading',
            level: 1,
            text: 'Manual do Aluno',
            align: 'center',
          },
          {
            id: 'manual-intro',
            type: 'text',
            text: 'Nosso compromisso é com a sua evolução. Este manual reúne as regras da casa e os caminhos oficiais de apoio.',
            align: 'center',
          },
          { id: 'manual-div1', type: 'divider', height: 1 },
          { id: 'manual-h1', type: 'heading', level: 2, text: 'Conduta na comunidade' },
          {
            id: 'manual-p1',
            type: 'text',
            text: 'Respeite os colegas, evite spam e compartilhe conteúdo que ajude na jornada de todos. Publicações que desrespeitarem o código de conduta podem ser moderadas.',
          },
          { id: 'manual-h2', type: 'heading', level: 2, text: 'Certificados' },
          {
            id: 'manual-p2',
            type: 'text',
            text: 'Certificados de conclusão são emitidos automaticamente ao final de cada curso ou trilha. No Typing Lab, o certificado de proficiência sai ao atingir os critérios de precisão e velocidade.',
          },
          { id: 'manual-h3', type: 'heading', level: 2, text: 'Canais de apoio' },
          {
            id: 'manual-p3',
            type: 'text',
            text: 'Dúvidas de conteúdo: poste no feed com a categoria "Dúvidas". Problemas técnicos ou financeiros: use o chat de atendimento — a Donna, nossa assistente, responde em minutos e escala para a equipe quando necessário.',
          },
          { id: 'manual-h4', type: 'heading', level: 2, text: 'Boas práticas de estudo' },
          {
            id: 'manual-p4',
            type: 'text',
            text: 'Estude em blocos de 25 a 50 minutos com pausas curtas. Marque as aulas como concluídas para o progresso acompanhar você. Revise os resumos gerados pelo MagicAuthor antes das provas e simulados.',
          },
          { id: 'manual-div2', type: 'divider', height: 1 },
          {
            id: 'manual-cta',
            type: 'button',
            label: 'Abrir a sala de aula',
            url: '/comunidade/sala-de-aula',
            align: 'center',
          },
        ],
      },
      {
        name: 'Avisos Importantes',
        slug: 'avisos-importantes',
        icon: 'Bell',
        accent_color: '#f59e0b',
        description: 'Calendário oficial, manutenções e comunicados da equipe.',
        seo_description:
          'Avisos oficiais da Comunidade Mudar Curso: calendário, manutenções e comunicados importantes.',
        blocks: [
          {
            id: 'avisos-hero',
            type: 'heading',
            level: 1,
            text: 'Avisos Importantes',
            align: 'center',
          },
          {
            id: 'avisos-intro',
            type: 'text',
            text: 'Centralize aqui os comunicados oficiais da equipe. Esta página é atualizada sempre que houver algo que afete sua experiência no portal.',
            align: 'center',
          },
          { id: 'avisos-div1', type: 'divider', height: 1 },
          { id: 'avisos-h1', type: 'heading', level: 2, text: 'Calendário de aulas ao vivo' },
          {
            id: 'avisos-p1',
            type: 'text',
            text: 'As aulas ao vivo das turmas presenciais seguem o cronograma do painel de Matrículas. Fique de olho nas notificações — avisamos com 24h e 1h de antecedência.',
          },
          { id: 'avisos-h2', type: 'heading', level: 2, text: 'Manutenções programadas' },
          {
            id: 'avisos-p2',
            type: 'text',
            text: 'Nenhuma manutenção programada no momento. Em caso de instabilidade, registre no chat de atendimento para a equipe investigar.',
          },
          { id: 'avisos-h3', type: 'heading', level: 2, text: 'Comunicados recentes' },
          {
            id: 'avisos-p3',
            type: 'text',
            text: 'Novo: o Typing Lab agora tem desafios semanais e ranking geral de PPM. Convide um colega para um duelo de digitação e suba no placar!',
          },
          { id: 'avisos-div2', type: 'divider', height: 1 },
          {
            id: 'avisos-cta',
            type: 'button',
            label: 'Ver os portais disponíveis',
            url: '/portais',
            align: 'center',
          },
        ],
      },
    ]

    for (const page of seed) {
      const record = new Record(collection)
      record.set('name', page.name)
      record.set('slug', page.slug)
      record.set('mode', 'blocks')
      record.set('status', 'published')
      record.set('description', page.description)
      record.set('seo_description', page.seo_description)
      record.set('icon', page.icon)
      record.set('accent_color', page.accent_color)
      record.set('portal', 'comunidade')
      record.set('blocks', page.blocks)
      record.set('scheduled_at', '')
      record.set('source_url', '')
      record.set('raw_html', '')
      record.set('views', 0)
      record.set('unique_visitors', 0)
      app.save(record)
    }
  },
  (app) => {
    // Down: remove apenas as páginas semeadas (identificadas pelo slug-âncora
    // e seus companheiros de seed), nunca páginas criadas pelo admin.
    const slugs = ['guia-rapido-da-comunidade', 'manual-do-aluno', 'avisos-importantes']
    let collection = null
    try {
      collection = app.findCollectionByNameOrId('portal_custom_pages')
    } catch {
      return
    }
    for (const slug of slugs) {
      const records = app.findRecordsByFilter(collection.id, "slug = '" + slug + "'", '', 0, 0)
      for (const record of records) app.delete(record)
    }
  },
)
