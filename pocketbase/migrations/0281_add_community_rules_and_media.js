/// <reference path="../types.d.ts" />

migrate(
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('communities')

      // 1. Campo rules (json)
      if (!col.fields.getByName('rules')) {
        col.fields.add(
          new JSONField({
            name: 'rules',
            required: false,
          }),
        )
      }

      // 2. Campo icon_url (text) para avatar externo ou persistido
      if (!col.fields.getByName('icon_url')) {
        col.fields.add(
          new TextField({
            name: 'icon_url',
            required: false,
          }),
        )
      }

      // 3. Campo cover_url (text) para banner externo ou gradiente
      if (!col.fields.getByName('cover_url')) {
        col.fields.add(
          new TextField({
            name: 'cover_url',
            required: false,
          }),
        )
      }

      app.save(col)

      // Atualizar comunidade principal com regras padrão se não tiver
      try {
        const defaultRules = [
          {
            id: 'rule-1',
            title: 'Respeito mútuo e empatia',
            description:
              'Mantenha um ambiente saudável, construtivo e acolhedor para todos os estudantes e profissionais.',
          },
          {
            id: 'rule-2',
            title: 'Conteúdo focado em educação e carreira',
            description:
              'Publicações devem agregar valor aos estudos, mercado de trabalho, IA aplicada, redação e concursos.',
          },
          {
            id: 'rule-3',
            title: 'Sem spam ou autopromoção descontextualizada',
            description:
              'Links comerciais não autorizados ou autopromoção repetitiva serão moderados pela equipe.',
          },
          {
            id: 'rule-4',
            title: 'Uso ético de Inteligência Artificial',
            description:
              'Incentivamos o uso de IA como ferramenta de aprendizado. Sempre revise o conteúdo antes de publicar.',
          },
          {
            id: 'rule-5',
            title: 'Sem discurso de ódio ou assédio',
            description:
              'Tolerância zero para qualquer forma de preconceito, assédio, discriminação ou violência verbal.',
          },
        ]

        const defaultComm = app.findFirstRecordByFilter(
          'communities',
          'slug = "mudarcurso" || is_official = true',
        )
        if (defaultComm && !defaultComm.get('rules')) {
          defaultComm.set('rules', defaultRules)
          app.save(defaultComm)
        }
      } catch (_) {}
    } catch (e) {
      console.log('Erro na migracao 0281_add_community_rules_and_media:', e)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('communities')
      if (col.fields.getByName('rules')) col.fields.removeByName('rules')
      if (col.fields.getByName('icon_url')) col.fields.removeByName('icon_url')
      if (col.fields.getByName('cover_url')) col.fields.removeByName('cover_url')
      app.save(col)
    } catch (_) {}
  },
)
