/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    // 1. achievements: permitir leitura pública para vitrine de conquistas
    try {
      const achievements = app.findCollectionByNameOrId('achievements')
      achievements.listRule = ''
      achievements.viewRule = ''
      app.save(achievements)
    } catch (e) {
      console.warn('Erro ao atualizar regras de achievements na migração 0070:', e)
    }

    // 2. badges: permitir leitura pública para vitrine de insígnias/crachás
    try {
      const badges = app.findCollectionByNameOrId('badges')
      badges.listRule = ''
      badges.viewRule = ''
      app.save(badges)
    } catch (e) {
      console.warn('Erro ao atualizar regras de badges na migração 0070:', e)
    }

    // 3. quizzes e quiz_attempts: leitura pública para pódio de simulados e mural de recordes
    try {
      const quizzes = app.findCollectionByNameOrId('quizzes')
      quizzes.listRule =
        "published = true || (@request.auth.id != '' && @request.auth.role = 'admin')"
      quizzes.viewRule =
        "published = true || (@request.auth.id != '' && @request.auth.role = 'admin')"
      app.save(quizzes)
    } catch (e) {
      console.warn('Erro ao atualizar regras de quizzes na migração 0070:', e)
    }

    try {
      const attempts = app.findCollectionByNameOrId('quiz_attempts')
      attempts.listRule = ''
      attempts.viewRule = ''
      app.save(attempts)
    } catch (e) {
      console.warn('Erro ao atualizar regras de quiz_attempts na migração 0070:', e)
    }

    // 4. Coleção signup_tracking para monitorar cadastros vindos da landing SERPRÓ / Feed / Eventos / etc.
    try {
      let tracking
      try {
        tracking = app.findCollectionByNameOrId('signup_tracking')
      } catch {
        tracking = null
      }

      if (!tracking) {
        const usersCol = app.findCollectionByNameOrId('users')
        const newTracking = new Collection({
          name: 'signup_tracking',
          type: 'base',
          listRule: "@request.auth.id != ''",
          viewRule: "@request.auth.id != ''",
          createRule: '', // permite registrar rastreamento mesmo antes ou durante criação de conta
          updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
          deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
          fields: [
            {
              name: 'user',
              type: 'relation',
              collectionId: usersCol.id,
              cascadeDelete: true,
              maxSelect: 1,
            },
            { name: 'user_email', type: 'text', max: 255 },
            { name: 'user_name', type: 'text', max: 255 },
            { name: 'source', type: 'text', required: true, max: 120 },
            { name: 'utm_source', type: 'text', max: 120 },
            { name: 'utm_campaign', type: 'text', max: 120 },
            { name: 'origin_path', type: 'text', max: 255 },
            { name: 'referrer', type: 'text', max: 500 },
            { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
            { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
          ],
          indexes: [
            'CREATE INDEX idx_signup_tracking_source ON signup_tracking (source)',
            'CREATE INDEX idx_signup_tracking_created ON signup_tracking (created DESC)',
          ],
        })
        app.save(newTracking)
      }
    } catch (e) {
      console.warn('Erro ao configurar coleção signup_tracking na migração 0070:', e)
    }
  },
  (app) => {
    try {
      const achievements = app.findCollectionByNameOrId('achievements')
      achievements.listRule = "@request.auth.id != '' && user = @request.auth.id"
      achievements.viewRule = "@request.auth.id != '' && user = @request.auth.id"
      app.save(achievements)
    } catch {
      // rollback silencioso
    }

    try {
      const badges = app.findCollectionByNameOrId('badges')
      badges.listRule = "@request.auth.id != ''"
      badges.viewRule = "@request.auth.id != ''"
      app.save(badges)
    } catch {
      // rollback silencioso
    }

    try {
      const tracking = app.findCollectionByNameOrId('signup_tracking')
      if (tracking) {
        app.delete(tracking)
      }
    } catch {
      // rollback silencioso
    }
  },
)
