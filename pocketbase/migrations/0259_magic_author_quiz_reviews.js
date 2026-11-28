/// <reference path="../pb_data/types.d.ts" />
// Avaliações de quizzes gerados pelo Assistente Pedagógico (Segundo Cérebro).
// Idempotente: só cria a coleção se ela ainda não existir.
migrate(
  (app) => {
    // findCollectionByNameOrId LANÇA "sql: no rows in result set" quando não existe
    try {
      app.findCollectionByNameOrId('magic_author_quiz_reviews')
      return
    } catch (_) {}

    const reviews = new Collection({
      type: 'base',
      name: 'magic_author_quiz_reviews',
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule: '@request.auth.id != "" && user = @request.auth.id',
      updateRule: 'user = @request.auth.id',
      deleteRule: 'user = @request.auth.id',
      fields: [
        {
          name: 'user',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: 'lesson_id', type: 'text', required: false },
        { name: 'lesson_title', type: 'text', required: false },
        { name: 'quiz_key', type: 'text', required: true },
        { name: 'quiz_title', type: 'text', required: false },
        { name: 'rating', type: 'number', required: true, min: 1, max: 5 },
        { name: 'comment', type: 'text', required: false },
      ],
    })
    reviews.addIndex('idx_quiz_reviews_user', false, 'user')
    reviews.addIndex('idx_quiz_reviews_quiz_key', false, 'quiz_key')
    app.save(reviews)
  },
  (app) => {
    try {
      const c = app.findCollectionByNameOrId('magic_author_quiz_reviews')
      app.delete(c)
    } catch (_) {}
  },
)
