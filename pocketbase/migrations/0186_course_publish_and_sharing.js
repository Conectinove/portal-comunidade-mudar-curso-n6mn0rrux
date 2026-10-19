// Migração 0186 — Fluxo de publicação e compartilhamento avançado de cursos
// 1. Campo is_published (bool) em courses: controla o status "Publicado" do modal
//    Compartilhar Curso. Cursos criados antes da migração ficam publicados para
//    preservar o comportamento atual da Sala de Aula; cursos novos nascem rascunho.
// 2. published_at (date) em courses: registra quando o admin finalizou a edição.
// 3. Coleção course_share_events: trilha simples de compartilhamentos por canal.
migrate(
  (app) => {
    const courses = app.findCollectionByNameOrId('courses')

    if (!courses.fields.getByName('is_published')) {
      courses.fields.add(
        new BoolField({
          name: 'is_published',
          required: false,
        }),
      )
    }

    if (!courses.fields.getByName('published_at')) {
      courses.fields.add(
        new DateField({
          name: 'published_at',
          required: false,
        }),
      )
    }

    app.save(courses)

    // Backfill idempotente via query SQL direta (evita erro "no rows in result set" de findRecordsByFilter)
    try {
      app
        .db()
        .newQuery(
          'UPDATE courses SET is_published = 1 WHERE is_published IS NULL OR is_published = 0',
        )
        .execute()
    } catch (e) {
      console.log('courses backfill notice:', e)
    }

    let shareEvents = null
    try {
      shareEvents = app.findCollectionByNameOrId('course_share_events')
    } catch (_) {
      shareEvents = null
    }

    if (!shareEvents) {
      const col = new Collection({
        name: 'course_share_events',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: null,
        deleteRule: null,
        fields: [
          {
            name: 'course',
            type: 'relation',
            required: true,
            collectionId: courses.id,
            maxSelect: 1,
            cascadeDelete: true,
          },
          {
            name: 'shared_by',
            type: 'relation',
            required: false,
            collectionId: '_pb_users_auth_',
            maxSelect: 1,
            cascadeDelete: false,
          },
          {
            name: 'channel',
            type: 'select',
            required: true,
            values: [
              'copiar_link',
              'whatsapp',
              'telegram',
              'linkedin',
              'email',
              'incorporar',
              'qr_code',
            ],
            maxSelect: 1,
          },
          {
            name: 'share_url',
            type: 'text',
            required: false,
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
          'CREATE INDEX idx_course_share_events_course ON course_share_events (course)',
          'CREATE INDEX idx_course_share_events_shared_by ON course_share_events (shared_by)',
        ],
      })
      app.save(col)
    }
  },
  (app) => {
    try {
      const shareEvents = app.findCollectionByNameOrId('course_share_events')
      if (shareEvents) app.delete(shareEvents)
    } catch (_) {}

    try {
      const courses = app.findCollectionByNameOrId('courses')
      if (courses.fields.getByName('is_published')) {
        courses.fields.removeByName('is_published')
      }
      if (courses.fields.getByName('published_at')) {
        courses.fields.removeByName('published_at')
      }
      app.save(courses)
    } catch (_) {}
  },
)
