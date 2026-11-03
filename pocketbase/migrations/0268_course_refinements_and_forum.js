/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    // 1. Atualizar campos da coleção 'courses'
    try {
      const courses = app.findCollectionByNameOrId('courses')
      if (courses) {
        let changed = false
        const addFieldIfMissing = (fieldObj) => {
          if (!courses.fields.getByName(fieldObj.name)) {
            courses.fields.add(fieldObj)
            changed = true
          }
        }

        addFieldIfMissing(new NumberField({ name: 'original_price', required: false }))
        addFieldIfMissing(new BoolField({ name: 'is_destaque_home', required: false }))
        addFieldIfMissing(new BoolField({ name: 'is_promocao_semana', required: false }))
        addFieldIfMissing(new TextField({ name: 'instructor_name', required: false }))
        addFieldIfMissing(new TextField({ name: 'course_level', required: false }))
        addFieldIfMissing(new NumberField({ name: 'course_duration_hours', required: false }))
        addFieldIfMissing(new TextField({ name: 'script_whatsapp', required: false }))
        addFieldIfMissing(new TextField({ name: 'proposal_template', required: false }))
        addFieldIfMissing(new TextField({ name: 'reels_script', required: false }))
        addFieldIfMissing(new TextField({ name: 'card_text', required: false }))
        addFieldIfMissing(new TextField({ name: 'short_message', required: false }))
        addFieldIfMissing(new TextField({ name: 'bio_profissional', required: false }))

        if (changed) {
          app.save(courses)
        }
      }
    } catch (err) {
      console.log('[Migration 0268] Erro ao atualizar courses:', err)
    }

    // 2. Criar coleção 'course_forum_threads'
    try {
      if (!app.findCollectionByNameOrId('course_forum_threads')) {
        const forum = new Collection({
          name: 'course_forum_threads',
          type: 'base',
          listRule: '',
          viewRule: '',
          createRule: '@request.auth.id != ""',
          updateRule: '@request.auth.id != ""',
          deleteRule: '@request.auth.id != ""',
          fields: [
            new TextField({ name: 'title', required: true }),
            new TextField({ name: 'content', required: true }),
            new TextField({ name: 'category', required: false }),
            new RelationField({
              name: 'course',
              collectionId: app.findCollectionByNameOrId('courses')?.id || 'courses',
              required: true,
              cascadeDelete: true,
            }),
            new RelationField({
              name: 'user',
              collectionId: app.findCollectionByNameOrId('users')?.id || 'users',
              required: true,
              cascadeDelete: false,
            }),
            new NumberField({ name: 'answers_count', required: false }),
            new BoolField({ name: 'is_pinned', required: false }),
            new BoolField({ name: 'is_resolved', required: false }),
          ],
        })
        app.save(forum)
      }
    } catch (err) {
      console.log('[Migration 0268] Erro ao criar course_forum_threads:', err)
    }

    // 3. Criar coleção 'course_lab_tasks'
    try {
      if (!app.findCollectionByNameOrId('course_lab_tasks')) {
        const labTasks = new Collection({
          name: 'course_lab_tasks',
          type: 'base',
          listRule: '@request.auth.id != ""',
          viewRule: '@request.auth.id != ""',
          createRule: '@request.auth.id != ""',
          updateRule: '@request.auth.id != ""',
          deleteRule: '@request.auth.id != ""',
          fields: [
            new RelationField({
              name: 'user',
              collectionId: app.findCollectionByNameOrId('users')?.id || 'users',
              required: true,
              cascadeDelete: true,
            }),
            new RelationField({
              name: 'course',
              collectionId: app.findCollectionByNameOrId('courses')?.id || 'courses',
              required: true,
              cascadeDelete: true,
            }),
            new TextField({ name: 'lesson_id', required: false }),
            new TextField({ name: 'task_key', required: true }),
            new BoolField({ name: 'completed', required: false }),
          ],
        })
        app.save(labTasks)
      }
    } catch (err) {
      console.log('[Migration 0268] Erro ao criar course_lab_tasks:', err)
    }
  },
  (app) => {
    // rollback silencioso
  },
)
