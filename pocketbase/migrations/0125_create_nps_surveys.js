migrate(
  (app) => {
    // 1. Coleção nps_surveys se não existir
    if (!app.hasTable('nps_surveys')) {
      const npsCollection = new Collection({
        name: 'nps_surveys',
        type: 'base',
        listRule: '', // Público para visualização no feed
        viewRule: '', // Público para visualização individual
        createRule: "@request.auth.id != ''", // Usuários autenticados criam respostas/pesquisas
        updateRule: "@request.auth.id != ''",
        deleteRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
        fields: [
          {
            name: 'title',
            type: 'text',
            required: true,
            min: 2,
            max: 200,
          },
          {
            name: 'description',
            type: 'text',
            required: false,
            max: 1000,
          },
          {
            name: 'question',
            type: 'text',
            required: true,
            min: 5,
            max: 500,
          },
          {
            name: 'category',
            type: 'select',
            required: false,
            values: ['geral', 'curso', 'plataforma', 'atendimento', 'evento'],
            maxSelect: 1,
          },
          {
            name: 'active',
            type: 'bool',
          },
          {
            name: 'target_slug',
            type: 'text',
            required: false,
            max: 100,
          },
          {
            name: 'responses_count',
            type: 'number',
            onlyInt: true,
          },
          {
            name: 'avg_score',
            type: 'number',
          },
          {
            name: 'created',
            type: 'autodate',
            onCreate: true,
            onUpdate: false,
          },
          {
            name: 'updated',
            type: 'autodate',
            onCreate: true,
            onUpdate: true,
          },
        ],
        indexes: [
          'CREATE INDEX idx_nps_surveys_active ON nps_surveys (active)',
          'CREATE INDEX idx_nps_surveys_category ON nps_surveys (category)',
        ],
      })
      app.save(npsCollection)
    }

    // 2. Coleção nps_responses para salvar as notas/comentários de alunos e visitantes
    if (!app.hasTable('nps_responses')) {
      const usersCollection = app.findCollectionByNameOrId('_pb_users_auth_')
      const npsCol = app.findCollectionByNameOrId('nps_surveys')

      const npsResponsesCol = new Collection({
        name: 'nps_responses',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: '', // Público (visitantes e alunos podem responder)
        updateRule: "@request.auth.id != ''",
        deleteRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
        fields: [
          {
            name: 'survey',
            type: 'relation',
            required: true,
            collectionId: npsCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'user',
            type: 'relation',
            required: false,
            collectionId: usersCollection.id,
            cascadeDelete: false,
            maxSelect: 1,
          },
          {
            name: 'score',
            type: 'number',
            required: true,
            min: 0,
            max: 10,
            onlyInt: true,
          },
          {
            name: 'feedback',
            type: 'text',
            required: false,
            max: 1000,
          },
          {
            name: 'visitor_identifier',
            type: 'text',
            required: false,
            max: 120,
          },
          {
            name: 'created',
            type: 'autodate',
            onCreate: true,
            onUpdate: false,
          },
          {
            name: 'updated',
            type: 'autodate',
            onCreate: true,
            onUpdate: true,
          },
        ],
        indexes: [
          'CREATE INDEX idx_nps_responses_survey ON nps_responses (survey)',
          'CREATE INDEX idx_nps_responses_user ON nps_responses (user)',
        ],
      })
      app.save(npsResponsesCol)
    }

    // 3. Seed de 2 pesquisas NPS
    try {
      const surveysCol = app.findCollectionByNameOrId('nps_surveys')

      const existing1 = app.findRecordsByFilter(
        'nps_surveys',
        'title ~ "Satisfação com a Plataforma MudarCurso"',
        '',
        1,
        0,
      )
      if (!existing1 || existing1.length === 0) {
        const survey1 = new Record(surveysCol, {
          title: 'Satisfação com a Plataforma MudarCurso',
          description:
            'Queremos ouvir você! De 0 a 10, qual a probabilidade de recomendar nossa comunidade a um amigo ou colega de estudos?',
          question:
            'Em uma escala de 0 a 10, o quanto você recomendaria o Portal MudarCurso para seus colegas?',
          category: 'plataforma',
          active: true,
          target_slug: 'portal-comunidade',
          responses_count: 18,
          avg_score: 9.4,
        })
        app.save(survey1)
      }

      const existing2 = app.findRecordsByFilter(
        'nps_surveys',
        'title ~ "Avaliação dos Cursos e Aulas Práticas"',
        '',
        1,
        0,
      )
      if (!existing2 || existing2.length === 0) {
        const survey2 = new Record(surveysCol, {
          title: 'Avaliação dos Cursos e Aulas Práticas',
          description:
            'Sua opinião é fundamental para melhorarmos nossas formações profissionais e laboratórios interativos.',
          question:
            'Qual a probabilidade de você recomendar as formações e laboratórios da MudarCurso para quem busca qualificação rápida?',
          category: 'curso',
          active: true,
          target_slug: 'cursos-e-labs',
          responses_count: 24,
          avg_score: 9.6,
        })
        app.save(survey2)
      }
    } catch (seedErr) {
      console.log('Aviso no seed de nps_surveys:', seedErr)
    }
  },
  (app) => {
    try {
      const respCol = app.findCollectionByNameOrId('nps_responses')
      app.delete(respCol)
    } catch (_) {}
    try {
      const surveysCol = app.findCollectionByNameOrId('nps_surveys')
      app.delete(surveysCol)
    } catch (_) {}
  },
)
