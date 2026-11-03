// pocketbase/migrations/0265_add_lab_quick_start_progress.js
// Coleção lab_quick_start_progress: progresso do bloco "Início Rápido" do Typing Lab,
// por usuário e por curso (1 registro por usuário + curso + lição). Idempotente.

migrate(
  (db) => {
    if (db.findCollectionByNameOrId('lab_quick_start_progress')) return // já aplicada
    const users = db.findCollectionByNameOrId('users')
    const collection = new Collection({
      name: 'lab_quick_start_progress',
      type: 'base',
      listRule: 'user = @request.auth.id || @request.auth.role = "admin_master"',
      viewRule: 'user = @request.auth.id || @request.auth.role = "admin_master"',
      createRule: 'user = @request.auth.id',
      updateRule: 'user = @request.auth.id',
      deleteRule: 'user = @request.auth.id || @request.auth.role = "admin_master"',
      fields: [
        {
          type: 'relation',
          name: 'user',
          collectionId: users.id,
          maxSelect: 1,
          required: true,
          onDelete: 'cascade',
        },
        { type: 'text', name: 'course_id', required: true, max: 120 },
        { type: 'text', name: 'lesson_id', required: true, max: 120 },
        { type: 'bool', name: 'completed' },
        { type: 'number', name: 'score', onlyInt: true },
        { type: 'number', name: 'attempts', onlyInt: true },
        { type: 'json', name: 'answers', maxSize: 2000000 },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_lab_qsp_user_course_lesson ON lab_quick_start_progress (user, course_id, lesson_id)',
      ],
    })
    db.save(collection)
  },
  (db) => {
    const collection = db.findCollectionByNameOrId('lab_quick_start_progress')
    if (collection) db.delete(collection)
  },
)
