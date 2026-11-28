// Migração idempotente: gestão de conteúdo de digitação do /typing-lab.
// Cria a coleção typing_texts (título, conteúdo, dificuldade, idioma/tema, ativo, ordem)
// e semeia textos de exemplo em pt-BR APENAS se a coleção nascer vazia.
migrate(
  (app) => {
    let collection
    try {
      collection = app.findCollectionByNameOrId('typing_texts')
    } catch (e) {
      collection = new Collection({
        name: 'typing_texts',
        type: 'base',
        listRule: '@request.auth.id != ""',
        viewRule: '@request.auth.id != ""',
        createRule: '@request.auth.id != ""',
        updateRule: '@request.auth.id != ""',
        deleteRule: '@request.auth.id != ""',
        fields: [
          new Field({ type: 'text', name: 'title', required: true, max: 200 }),
          new Field({ type: 'text', name: 'content', required: true, max: 20000 }),
          new Field({
            type: 'select',
            name: 'difficulty',
            values: ['iniciante', 'intermediario', 'avancado'],
            maxSelect: 1,
          }),
          new Field({ type: 'text', name: 'language', max: 20 }),
          new Field({ type: 'text', name: 'topic', max: 120 }),
          new Field({ type: 'bool', name: 'active' }),
          new Field({ type: 'number', name: 'order' }),
        ],
      })
      app.save(collection)
      collection = app.findCollectionByNameOrId('typing_texts')
    }

    // Seed inicial (somente se vazio — nunca sobrescreve dados reais)
    try {
      let hasRecords = true
      try {
        app.findFirstRecordByFilter(collection, 'id != ""')
      } catch (e) {
        hasRecords = false
      }
      if (hasRecords) return

      const seeds = [
        {
          title: 'Manifesto MudarCurso',
          difficulty: 'iniciante',
          language: 'pt-BR',
          topic: 'Textos Inspirados',
          order: 1,
          content:
            'Transformar paixao em negocio vivo. Menos promessa, mais pratica. Valor que aparece no mundo e volta como renda. Cada linha digitada aqui e um passo a mais na direcao do seu proprio caminho. Digite com calma, mantenha a postura ereta e deixe o ritmo crescer naturalmente.',
        },
        {
          title: 'Linha Guia ASDF JKLÇ',
          difficulty: 'iniciante',
          language: 'pt-BR',
          topic: 'Fundamentos ABNT2',
          order: 2,
          content:
            'asdf jklç asdf jklç sad flk dad jak fla sad jak flk asd asd jkl jkl casa sola sala falta dados dados flores flores salta pasta massa lata colar daso falha',
        },
        {
          title: 'Dicas de Ergonomia e Postura',
          difficulty: 'intermediario',
          language: 'pt-BR',
          topic: 'Boas Práticas',
          order: 3,
          content:
            'Mantenha os pulsos levemente apoiados e os cotovelos em angulo de noventa graus. Os dedos devem descansar na linha guia e retornar a ela apos cada toque. Olhe para a tela, nao para o teclado. Pausas curtas a cada vinte minutos preservam a concentracao e evitam fadiga muscular.',
        },
        {
          title: 'Contrato de Prestacao de Servicos (Trecho)',
          difficulty: 'avancado',
          language: 'pt-BR',
          topic: 'Normas & Contratos',
          order: 4,
          content:
            'CLASULA 1 - DO OBJETO. O presente contrato tem por objeto a prestacao de servicos educacionais na modalidade de ensino a distancia, contemplando acesso a plataforma, materiais didaticos e acompanhamento pedagogico. CLAUSULA 2 - DA VIGENCIA. O contrato permanece vigente por doze meses, contados da data de assinatura eletronica, prorrogaveis mediante acordo entre as partes.',
        },
        {
          title: 'Números e Símbolos ABNT2',
          difficulty: 'intermediario',
          language: 'pt-BR',
          topic: 'Fundamentos ABNT2',
          order: 5,
          content:
            '1234 5678 9012 3456 7890 10% 20% 30% 40% 50% (1) (2) (3) [a] [b] {c} R$ 1.250,00 R$ 89,90 data: 12/03/2026 e-mail: contato@mudarcurso.com.br',
        },
      ]

      for (const seed of seeds) {
        const rec = new Record(collection)
        rec.set('title', seed.title)
        rec.set('content', seed.content)
        rec.set('difficulty', seed.difficulty)
        rec.set('language', seed.language)
        rec.set('topic', seed.topic)
        rec.set('active', true)
        rec.set('order', seed.order)
        app.save(rec)
      }
      console.log('[mig] typing_texts semeada com', seeds.length, 'textos de exemplo')
    } catch (err) {
      console.warn('[mig] falha no seed de typing_texts:', err)
    }
  },
  (app) => {
    // down idempotente: remove a coleção inteira
    try {
      const col = app.findCollectionByNameOrId('typing_texts')
      app.delete(col)
    } catch (err) {
      /* ignora */
    }
  },
)
