migrate(
  (app) => {
    // 1. Criar coleção course_forum_threads se não existir
    let forumThreadsCol
    try {
      forumThreadsCol = app.findCollectionByNameOrId('course_forum_threads')
    } catch (e) {
      forumThreadsCol = null
    }

    if (!forumThreadsCol) {
      const col = new Collection({
        name: 'course_forum_threads',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          {
            name: 'course',
            type: 'relation',
            required: true,
            collectionId: app.findCollectionByNameOrId('courses').id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'author',
            type: 'relation',
            required: true,
            collectionId: '_pb_users_auth_',
            cascadeDelete: false,
            maxSelect: 1,
          },
          { name: 'title', type: 'text', required: true },
          { name: 'content', type: 'text', required: true },
          {
            name: 'category',
            type: 'select',
            required: true,
            maxSelect: 1,
            values: ['Geral', 'Dúvidas', 'Dicas', 'Grupo de Estudo'],
          },
          { name: 'likes_count', type: 'number' },
          { name: 'replies_count', type: 'number' },
          { name: 'pinned', type: 'bool' },
          { name: 'locked', type: 'bool' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(col)
    }

    // 2. Criar coleção course_lab_tasks se não existir
    let labTasksCol
    try {
      labTasksCol = app.findCollectionByNameOrId('course_lab_tasks')
    } catch (e) {
      labTasksCol = null
    }

    if (!labTasksCol) {
      const col2 = new Collection({
        name: 'course_lab_tasks',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: '_pb_users_auth_',
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'course',
            type: 'relation',
            required: true,
            collectionId: app.findCollectionByNameOrId('courses').id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'lesson_id', type: 'text', required: true },
          { name: 'completed_task_keys', type: 'json' },
          { name: 'notes', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(col2)
    }
  },
  (app) => {
    try {
      const c1 = app.findCollectionByNameOrId('course_forum_threads')
      if (c1) app.delete(c1)
    } catch (e) {}
    try {
      const c2 = app.findCollectionByNameOrId('course_lab_tasks')
      if (c2) app.delete(c2)
    } catch (e) {}
  },
)
