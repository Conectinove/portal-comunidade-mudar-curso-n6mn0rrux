migrate(
  (app) => {
    const collection = new Collection({
      name: 'feed_news',
      type: 'base',
      listRule: '', // leitura pública para alimentar o Feed e Notícias
      viewRule: '', // leitura pública
      createRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor')",
      updateRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor')",
      deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'summary', type: 'text', required: true },
        { name: 'content', type: 'editor' },
        {
          name: 'category',
          type: 'select',
          values: [
            'Carreiras',
            'Mercado de Trabalho',
            'Concursos',
            'Emprego & Vagas',
            'Tecnologia & IA',
            'Educação Profissional',
          ],
          maxSelect: 1,
          required: true,
        },
        { name: 'source_label', type: 'text' }, // ex: "Gerado por IA · Editorial MudarCurso"
        { name: 'tags', type: 'json' }, // ex: ["carreira", "tecnologia", "brasil"]
        { name: 'reading_time_minutes', type: 'number' },
        { name: 'upvotes_count', type: 'number' },
        { name: 'pinned', type: 'bool' },
        { name: 'published_at', type: 'date' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_feed_news_category ON feed_news (category)',
        'CREATE INDEX idx_feed_news_published ON feed_news (published_at DESC)',
        'CREATE INDEX idx_feed_news_pinned ON feed_news (pinned)',
      ],
    })
    app.save(collection)

    // Seed inicial com notícias/pautas editoriais de alto valor sobre carreiras e mercado no Brasil
    const seedItems = [
      {
        title: 'Setor de Tecnologia e Dados lidera abertura de vagas qualificadas no Brasil',
        summary:
          'Levantamentos do mercado profissional apontam que habilidades em automação, inteligência artificial e análise de dados continuam sendo as mais requisitadas por empresas nacionais.',
        content:
          '<p>Com a contínua digitalização dos setores de serviços e indústria no Brasil, profissionais que combinam visão de negócios com proficiência em ferramentas analíticas (como Excel avançado, Python e BI) encontram as melhores oportunidades salariais e modelos híbridos de contratação.</p><p>Especialistas em recrutamento recomendam a construção precoce de portfólio prático com cases reais para se destacar nos processos seletivos.</p>',
        category: 'Carreiras',
        source_label: 'Gerado por IA · Editorial MudarCurso',
        tags: ['carreiras', 'tecnologia', 'dados', 'brasil'],
        reading_time_minutes: 3,
        upvotes_count: 42,
        pinned: true,
        published_at: new Date(Date.now() - 3600 * 1000 * 2).toISOString(),
      },
      {
        title: 'Concursos públicos em 2026: foco em gestão, fiscalização e tecnologia pública',
        summary:
          'Editais federais e estaduais reforçam a cobrança de conhecimentos em transformação digital, conformidade e informática prática para novas carreiras públicas.',
        content:
          '<p>A preparação para os grandes certames deste ano exige um ciclo de estudos estruturado com resolução intensiva de questões e simulados cronometrados. Disciplinas como redação oficial e segurança da informação tornaram-se decisivas para a aprovação.</p>',
        category: 'Concursos',
        source_label: 'Gerado por IA · Editorial MudarCurso',
        tags: ['concursos', 'estudos', 'serviço público'],
        reading_time_minutes: 4,
        upvotes_count: 38,
        pinned: false,
        published_at: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
      },
      {
        title: 'Transição de carreira aos 30 e 40 anos: método e microcompetências reduzem riscos',
        summary:
          'Profissionais de áreas tradicionais aproveitam competências transferíveis de comunicação e liderança para ingressar em tecnologia, design e marketing digital.',
        content:
          '<p>Estudos recentes sobre empregabilidade revelam que mudar de área não exige começar do zero absoluto: a experiência prévia somada a certificações focadas de curta duração acelera a recolocação com remunerações competitivas.</p>',
        category: 'Mercado de Trabalho',
        source_label: 'Gerado por IA · Editorial MudarCurso',
        tags: ['transição', 'empregabilidade', 'soft skills'],
        reading_time_minutes: 3,
        upvotes_count: 55,
        pinned: false,
        published_at: new Date(Date.now() - 3600 * 1000 * 9).toISOString(),
      },
      {
        title:
          'Trabalho remoto e modelos híbridos: o que as empresas brasileiras priorizam na contratação',
        summary:
          'Comunicação assíncrona clara, autonomia e domínio de plataformas de colaboração são agora tão valorizadas quanto habilidades estritamente técnicas.',
        content:
          '<p>Gestores de Recursos Humanos destacam que candidatos capazes de documentar processos, liderar entregas pontuais e manter comunicação fluida no trabalho remoto saem na frente em contratações de abrangência nacional.</p>',
        category: 'Emprego & Vagas',
        source_label: 'Gerado por IA · Editorial MudarCurso',
        tags: ['trabalho remoto', 'produtividade', 'híbrido'],
        reading_time_minutes: 2,
        upvotes_count: 29,
        pinned: false,
        published_at: new Date(Date.now() - 3600 * 1000 * 14).toISOString(),
      },
      {
        title: 'IA no cotidiano profissional: ferramentas que aumentam a produtividade individual',
        summary:
          'Profissionais que utilizam assistentes de escrita, automação de planilhas e copilotos de código reportam ganhos expressivos de produtividade em suas rotinas.',
        content:
          '<p>A adoção estratégica de ferramentas baseadas em IA não substitui o senso crítico nem a tomada de decisão humana, mas atua como multiplicador de capacidade em tarefas repetitivas e análise preliminar de dados.</p>',
        category: 'Tecnologia & IA',
        source_label: 'Gerado por IA · Editorial MudarCurso',
        tags: ['inteligência artificial', 'produtividade', 'ferramentas'],
        reading_time_minutes: 4,
        upvotes_count: 67,
        pinned: false,
        published_at: new Date(Date.now() - 3600 * 1000 * 20).toISOString(),
      },
      {
        title:
          "A importância do portfólio prático para superar a barreira da 'falta de experiência'",
        summary:
          'Recrutadores dão cada vez mais peso para artefatos comprovados — relatórios, códigos, campanhas e simulações — em vez de currículos estritamente teóricos.',
        content:
          '<p>Criar projetos aplicados durante os estudos e disponibilizá-los em um perfil profissional público é hoje uma das táticas mais recomendadas para quem busca a primeira oportunidade ou promoção interna.</p>',
        category: 'Educação Profissional',
        source_label: 'Gerado por IA · Editorial MudarCurso',
        tags: ['portfólio', 'primeiro emprego', 'capacitação'],
        reading_time_minutes: 3,
        upvotes_count: 48,
        pinned: false,
        published_at: new Date(Date.now() - 3600 * 1000 * 26).toISOString(),
      },
    ]

    for (const item of seedItems) {
      try {
        const record = new Record(collection)
        record.set('title', item.title)
        record.set('summary', item.summary)
        record.set('content', item.content)
        record.set('category', item.category)
        record.set('source_label', item.source_label)
        record.set('tags', item.tags)
        record.set('reading_time_minutes', item.reading_time_minutes)
        record.set('upvotes_count', item.upvotes_count)
        record.set('pinned', item.pinned)
        record.set('published_at', item.published_at)
        app.save(record)
      } catch (err) {
        console.log('Aviso ao semear notícia inicial:', err)
      }
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('feed_news')
      if (col) app.delete(col)
    } catch (_) {}
  },
)
