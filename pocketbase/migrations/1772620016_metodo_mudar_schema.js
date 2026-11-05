// pocketbase/migrations/1772620016_metodo_mudar_schema.js
migrate(
  (app) => {
    // 1. Atualizar courses com campos para o catálogo e importador MUDAR
    try {
      const coursesCol = app.findCollectionByNameOrId('courses')
      let changedCourses = false

      const courseFields = [
        { name: 'external_source_key', type: 'text' },
        { name: 'source_catalog_index', type: 'number' },
        { name: 'original_title', type: 'text' },
        { name: 'proposed_title', type: 'text' },
        { name: 'suggested_catalog_area', type: 'text' },
        { name: 'level', type: 'text' },
        { name: 'duration_display', type: 'text' },
        { name: 'instructor_display', type: 'text' },
        { name: 'source_price_display', type: 'text' },
        { name: 'source_price_type', type: 'text' }, // gratuito | pago
        { name: 'import_status', type: 'text' }, // draft | review | published
        { name: 'imported_at', type: 'date' },
      ]

      for (const f of courseFields) {
        if (!coursesCol.fields.getByName(f.name)) {
          if (f.type === 'text') {
            coursesCol.fields.add(new TextField({ name: f.name, required: false }))
          } else if (f.type === 'number') {
            coursesCol.fields.add(new NumberField({ name: f.name, required: false }))
          } else if (f.type === 'date') {
            coursesCol.fields.add(new DateField({ name: f.name, required: false }))
          }
          changedCourses = true
        }
      }

      if (changedCourses) {
        try {
          coursesCol.indexes.push(
            'CREATE INDEX IF NOT EXISTS idx_courses_external_source_key ON courses (external_source_key)',
          )
        } catch (_) {}
        app.save(coursesCol)
      }
    } catch (e) {
      console.log('Erro ao atualizar courses com campos MUDAR:', String(e))
    }

    // 2. Coleção learning_paths
    try {
      if (!app.findCollectionByNameOrId('learning_paths')) {
        const lpCol = new Collection({
          name: 'learning_paths',
          type: 'base',
          listRule: '@request.auth.id != ""',
          viewRule: '@request.auth.id != ""',
          createRule: '@request.auth.role = "admin_master" || @request.auth.role = "admin"',
          updateRule: '@request.auth.role = "admin_master" || @request.auth.role = "admin"',
          deleteRule: '@request.auth.role = "admin_master"',
          fields: [
            new RelationField({
              name: 'course_id',
              collectionId: 'courses',
              required: true,
              cascadeDelete: true,
            }),
            new TextField({
              name: 'method',
              required: false,
            }),
            new TextField({
              name: 'version',
              required: false,
            }),
            new TextField({
              name: 'status',
              required: false,
            }),
            new JSONField({
              name: 'config',
              required: false,
            }),
          ],
          indexes: ['CREATE INDEX idx_learning_paths_course ON learning_paths (course_id)'],
        })
        app.save(lpCol)
      }
    } catch (e) {
      console.log('Erro ao criar learning_paths:', String(e))
    }

    // 3. Coleção learning_stages (M - U - D - A - R)
    try {
      if (!app.findCollectionByNameOrId('learning_stages')) {
        const stagesCol = new Collection({
          name: 'learning_stages',
          type: 'base',
          listRule: '@request.auth.id != ""',
          viewRule: '@request.auth.id != ""',
          createRule: '@request.auth.role = "admin_master" || @request.auth.role = "admin"',
          updateRule: '@request.auth.role = "admin_master" || @request.auth.role = "admin"',
          deleteRule: '@request.auth.role = "admin_master"',
          fields: [
            new RelationField({
              name: 'learning_path_id',
              collectionId: 'learning_paths',
              required: true,
              cascadeDelete: true,
            }),
            new SelectField({
              name: 'code',
              values: ['M', 'U', 'D', 'A', 'R'],
              required: true,
            }),
            new TextField({
              name: 'title',
              required: true,
            }),
            new TextField({
              name: 'objective',
              required: false,
            }),
            new NumberField({
              name: 'order',
              required: false,
            }),
            new SelectField({
              name: 'status',
              values: ['draft', 'review', 'published', 'archived'],
              required: false,
            }),
          ],
          indexes: [
            'CREATE INDEX idx_learning_stages_path ON learning_stages (learning_path_id)',
            'CREATE INDEX idx_learning_stages_code ON learning_stages (code)',
          ],
        })
        app.save(stagesCol)
      }
    } catch (e) {
      console.log('Erro ao criar learning_stages:', String(e))
    }

    // 4. Coleção activities
    try {
      if (!app.findCollectionByNameOrId('activities')) {
        const activitiesCol = new Collection({
          name: 'activities',
          type: 'base',
          listRule: '@request.auth.id != ""',
          viewRule: '@request.auth.id != ""',
          createRule:
            '@request.auth.role = "admin_master" || @request.auth.role = "admin" || @request.auth.role = "professor"',
          updateRule:
            '@request.auth.role = "admin_master" || @request.auth.role = "admin" || @request.auth.role = "professor"',
          deleteRule: '@request.auth.role = "admin_master"',
          fields: [
            new RelationField({
              name: 'course_id',
              collectionId: 'courses',
              required: true,
              cascadeDelete: true,
            }),
            new RelationField({
              name: 'stage_id',
              collectionId: 'learning_stages',
              required: false,
              cascadeDelete: false,
            }),
            new TextField({
              name: 'stage_code', // M, U, D, A, R
              required: false,
            }),
            new TextField({
              name: 'external_activity_key',
              required: false,
            }),
            new SelectField({
              name: 'type',
              values: ['teorica', 'pratica', 'portfolio'],
              required: true,
            }),
            new TextField({
              name: 'title',
              required: true,
            }),
            new TextField({
              name: 'instructions',
              required: false,
            }),
            new TextField({
              name: 'evidencia_esperada',
              required: false,
            }),
            new JSONField({
              name: 'rubrica',
              required: false,
            }),
            new NumberField({
              name: 'attempts',
              required: false,
            }),
            new NumberField({
              name: 'weight_percent',
              required: false,
            }),
            new NumberField({
              name: 'min_score_percent',
              required: false,
            }),
            new BoolField({
              name: 'mandatory',
              required: false,
            }),
            new TextField({
              name: 'assessment_method',
              required: false,
            }),
            new BoolField({
              name: 'allow_resubmit',
              required: false,
            }),
            new SelectField({
              name: 'status',
              values: ['draft', 'review', 'published', 'archived'],
              required: false,
            }),
            new TextField({
              name: 'lesson_link',
              required: false,
            }),
            new JSONField({
              name: 'quiz_questions', // para teóricas
              required: false,
            }),
            new JSONField({
              name: 'checklist', // para práticas
              required: false,
            }),
            new JSONField({
              name: 'metadata',
              required: false,
            }),
          ],
          indexes: [
            'CREATE INDEX idx_activities_course ON activities (course_id)',
            'CREATE INDEX idx_activities_stage ON activities (stage_id)',
            'CREATE INDEX idx_activities_ext_key ON activities (external_activity_key)',
            'CREATE INDEX idx_activities_status ON activities (status)',
            'CREATE UNIQUE INDEX idx_activities_course_ext ON activities (course_id, external_activity_key)',
          ],
        })
        app.save(activitiesCol)
      }
    } catch (e) {
      console.log('Erro ao criar activities:', String(e))
    }

    // 5. Coleção activity_submissions
    try {
      if (!app.findCollectionByNameOrId('activity_submissions')) {
        const subsCol = new Collection({
          name: 'activity_submissions',
          type: 'base',
          listRule:
            '@request.auth.id != "" && (user = @request.auth.id || @request.auth.role = "admin_master" || @request.auth.role = "admin" || @request.auth.role = "professor")',
          viewRule:
            '@request.auth.id != "" && (user = @request.auth.id || @request.auth.role = "admin_master" || @request.auth.role = "admin" || @request.auth.role = "professor")',
          createRule: '@request.auth.id != ""',
          updateRule:
            '@request.auth.id != "" && (user = @request.auth.id || @request.auth.role = "admin_master" || @request.auth.role = "admin" || @request.auth.role = "professor")',
          deleteRule: '@request.auth.role = "admin_master"',
          fields: [
            new RelationField({
              name: 'user',
              collectionId: 'users',
              required: true,
              cascadeDelete: true,
            }),
            new RelationField({
              name: 'course_id',
              collectionId: 'courses',
              required: true,
              cascadeDelete: true,
            }),
            new RelationField({
              name: 'enrollment',
              collectionId: 'enrollments',
              required: false,
            }),
            new RelationField({
              name: 'activity_id',
              collectionId: 'activities',
              required: true,
              cascadeDelete: true,
            }),
            new NumberField({
              name: 'attempt',
              required: false,
            }),
            new TextField({
              name: 'content',
              required: false,
            }),
            new TextField({
              name: 'link',
              required: false,
            }),
            new FileField({
              name: 'file',
              maxSize: 52428800, // 50MB
              maxSelect: 3,
              mimeTypes: [
                'application/pdf',
                'image/png',
                'image/jpeg',
                'image/webp',
                'application/zip',
                'application/msword',
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
              ],
            }),
            new NumberField({
              name: 'score',
              required: false,
            }),
            new TextField({
              name: 'feedback',
              required: false,
            }),
            new RelationField({
              name: 'reviewer',
              collectionId: 'users',
              required: false,
            }),
            new SelectField({
              name: 'status',
              values: ['draft', 'submitted', 'returned', 'approved'],
              required: true,
            }),
            new DateField({
              name: 'submitted_at',
              required: false,
            }),
            new DateField({
              name: 'reviewed_at',
              required: false,
            }),
            new JSONField({
              name: 'answers',
              required: false,
            }),
          ],
          indexes: [
            'CREATE INDEX idx_subs_user ON activity_submissions (user)',
            'CREATE INDEX idx_subs_course ON activity_submissions (course_id)',
            'CREATE INDEX idx_subs_activity ON activity_submissions (activity_id)',
            'CREATE INDEX idx_subs_status ON activity_submissions (status)',
          ],
        })
        app.save(subsCol)
      }
    } catch (e) {
      console.log('Erro ao criar activity_submissions:', String(e))
    }

    // 6. Atualizar portfolio_items com campos de consentimento/divulgação e submissão
    try {
      const pItemsCol = app.findCollectionByNameOrId('portfolio_items')
      if (pItemsCol) {
        let changedPItems = false

        if (!pItemsCol.fields.getByName('submission')) {
          pItemsCol.fields.add(
            new RelationField({
              name: 'submission',
              collectionId: 'activity_submissions',
              required: false,
            }),
          )
          changedPItems = true
        }

        if (!pItemsCol.fields.getByName('allow_public_sharing')) {
          pItemsCol.fields.add(
            new BoolField({
              name: 'allow_public_sharing',
              required: false,
            }),
          )
          changedPItems = true
        }

        if (!pItemsCol.fields.getByName('sharing_consent_text')) {
          pItemsCol.fields.add(
            new TextField({
              name: 'sharing_consent_text',
              required: false,
            }),
          )
          changedPItems = true
        }

        if (!pItemsCol.fields.getByName('sharing_consent_at')) {
          pItemsCol.fields.add(
            new DateField({
              name: 'sharing_consent_at',
              required: false,
            }),
          )
          changedPItems = true
        }

        if (!pItemsCol.fields.getByName('version')) {
          pItemsCol.fields.add(
            new NumberField({
              name: 'version',
              required: false,
            }),
          )
          changedPItems = true
        }

        if (!pItemsCol.fields.getByName('is_approved')) {
          pItemsCol.fields.add(
            new BoolField({
              name: 'is_approved',
              required: false,
            }),
          )
          changedPItems = true
        }

        if (!pItemsCol.fields.getByName('visibility')) {
          pItemsCol.fields.add(
            new SelectField({
              name: 'visibility',
              values: ['private', 'community', 'public'],
              required: false,
            }),
          )
          changedPItems = true
        }

        if (changedPItems) {
          app.save(pItemsCol)
        }
      }
    } catch (e) {
      console.log('Erro ao atualizar portfolio_items:', String(e))
    }

    // 7. Coleção activity_events para auditoria
    try {
      if (!app.findCollectionByNameOrId('activity_events')) {
        const eventsCol = new Collection({
          name: 'activity_events',
          type: 'base',
          listRule:
            '@request.auth.role = "admin_master" || @request.auth.role = "admin" || @request.auth.role = "professor"',
          viewRule:
            '@request.auth.role = "admin_master" || @request.auth.role = "admin" || @request.auth.role = "professor"',
          createRule: '@request.auth.id != ""',
          updateRule: '@request.auth.role = "admin_master"',
          deleteRule: '@request.auth.role = "admin_master"',
          fields: [
            new RelationField({
              name: 'user',
              collectionId: 'users',
              required: false,
            }),
            new RelationField({
              name: 'course_id',
              collectionId: 'courses',
              required: false,
            }),
            new RelationField({
              name: 'activity_id',
              collectionId: 'activities',
              required: false,
            }),
            new TextField({
              name: 'action',
              required: true,
            }),
            new TextField({
              name: 'details',
              required: false,
            }),
            new JSONField({
              name: 'metadata',
              required: false,
            }),
          ],
          indexes: [
            'CREATE INDEX idx_activity_events_action ON activity_events (action)',
            'CREATE INDEX idx_activity_events_course ON activity_events (course_id)',
          ],
        })
        app.save(eventsCol)
      }
    } catch (e) {
      console.log('Erro ao criar activity_events:', String(e))
    }
  },
  (app) => {
    // Reversão opcional
  },
)
