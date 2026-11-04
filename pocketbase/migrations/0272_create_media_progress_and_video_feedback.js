migrate(
  (app) => {
    // 1. Coleção lesson_media_progress (histórico de reprodução de áudio e mídias por usuário, aula e item)
    let mediaProgressCol
    try {
      mediaProgressCol = app.findCollectionByNameOrId('lesson_media_progress')
    } catch (e) {
      mediaProgressCol = null
    }

    if (!mediaProgressCol) {
      const col = new Collection({
        name: 'lesson_media_progress',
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
          { name: 'lesson_id', type: 'text', required: true },
          { name: 'media_id', type: 'text', required: false }, // id do item de áudio ou 'primary'
          { name: 'media_type', type: 'text', required: false }, // 'audio' | 'video'
          { name: 'current_time', type: 'number', required: false, min: 0 },
          { name: 'duration', type: 'number', required: false, min: 0 },
          { name: 'playback_rate', type: 'number', required: false },
          { name: 'volume', type: 'number', required: false },
          { name: 'completed', type: 'bool', required: false },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_lesson_media_progress_user ON lesson_media_progress (user)',
          'CREATE INDEX idx_lesson_media_progress_lesson ON lesson_media_progress (lesson_id)',
          'CREATE INDEX idx_lesson_media_progress_lookup ON lesson_media_progress (user, lesson_id, media_id)',
        ],
      })
      app.save(col)
    }

    // 2. Coleção video_feedback (avaliação de vídeo com nota de 1 a 5 estrelas, comentário opcional e timestamp)
    let videoFeedbackCol
    try {
      videoFeedbackCol = app.findCollectionByNameOrId('video_feedback')
    } catch (e) {
      videoFeedbackCol = null
    }

    if (!videoFeedbackCol) {
      const col = new Collection({
        name: 'video_feedback',
        type: 'base',
        listRule: '',
        viewRule: '',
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
          { name: 'lesson_id', type: 'text', required: true },
          { name: 'course_id', type: 'text', required: false },
          { name: 'user_name', type: 'text', required: false },
          { name: 'rating', type: 'number', required: true, min: 1, max: 5 },
          { name: 'comment', type: 'text', required: false },
          { name: 'video_timestamp', type: 'number', required: false, min: 0 },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_video_feedback_lesson ON video_feedback (lesson_id)',
          'CREATE INDEX idx_video_feedback_user ON video_feedback (user)',
          'CREATE INDEX idx_video_feedback_user_lesson ON video_feedback (user, lesson_id)',
        ],
      })
      app.save(col)
    }
  },
  (app) => {
    try {
      const p = app.findCollectionByNameOrId('lesson_media_progress')
      if (p) app.delete(p)
    } catch (e) {}
    try {
      const f = app.findCollectionByNameOrId('video_feedback')
      if (f) app.delete(f)
    } catch (e) {}
  },
)
