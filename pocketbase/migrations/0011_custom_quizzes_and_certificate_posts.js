migrate(
  (app) => {
    // 1. Atualizar valores da trilha na coleção 'quizzes' para incluir "Geral"
    try {
      const quizzesCol = app.findCollectionByNameOrId('quizzes')
      const trackField = quizzesCol.fields.getByName('track')
      if (trackField) {
        trackField.values = [
          'Português',
          'Matemática',
          'Redação',
          'Informática',
          'Metodologia & Rotina',
          'Geral',
        ]
      }
      app.save(quizzesCol)
    } catch (e) {
      console.log('Aviso ao atualizar valores de track em quizzes:', e)
    }

    // 2. Ajustar RLS de 'quiz_attempts' para permitir ranking público entre membros autenticados
    try {
      const attemptsCol = app.findCollectionByNameOrId('quiz_attempts')
      attemptsCol.listRule = "@request.auth.id != ''"
      attemptsCol.viewRule = "@request.auth.id != ''"
      app.save(attemptsCol)
    } catch (e) {
      console.log('Aviso ao ajustar RLS de quiz_attempts:', e)
    }

    // 3. Estender coleção 'posts' com post_type, certificate e certificate_code
    try {
      const postsCol = app.findCollectionByNameOrId('posts')
      const certCol = app.findCollectionByNameOrId('certificates')

      if (!postsCol.fields.getByName('post_type')) {
        postsCol.fields.add(
          new SelectField({
            name: 'post_type',
            values: ['regular', 'certificate'],
            maxSelect: 1,
            required: false,
          }),
        )
      }

      if (!postsCol.fields.getByName('certificate')) {
        postsCol.fields.add(
          new RelationField({
            name: 'certificate',
            collectionId: certCol.id,
            maxSelect: 1,
            required: false,
            cascadeDelete: false,
          }),
        )
      }

      if (!postsCol.fields.getByName('certificate_code')) {
        postsCol.fields.add(
          new TextField({
            name: 'certificate_code',
            max: 50,
            required: false,
          }),
        )
      }

      if (!postsCol.fields.getByName('certificate_track')) {
        postsCol.fields.add(
          new TextField({
            name: 'certificate_track',
            max: 100,
            required: false,
          }),
        )
      }

      postsCol.addIndex('idx_posts_post_type', false, 'post_type', '')
      app.save(postsCol)
    } catch (e) {
      console.log('Aviso ao estender coleção posts:', e)
    }
  },
  (app) => {
    try {
      const postsCol = app.findCollectionByNameOrId('posts')
      postsCol.removeIndex('idx_posts_post_type')
      const typeF = postsCol.fields.getByName('post_type')
      if (typeF) postsCol.fields.remove(typeF)
      const certF = postsCol.fields.getByName('certificate')
      if (certF) postsCol.fields.remove(certF)
      const codeF = postsCol.fields.getByName('certificate_code')
      if (codeF) postsCol.fields.remove(codeF)
      const trackF = postsCol.fields.getByName('certificate_track')
      if (trackF) postsCol.fields.remove(trackF)
      app.save(postsCol)
    } catch (_) {}

    try {
      const attemptsCol = app.findCollectionByNameOrId('quiz_attempts')
      attemptsCol.listRule =
        "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin')"
      attemptsCol.viewRule =
        "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin')"
      app.save(attemptsCol)
    } catch (_) {}

    try {
      const quizzesCol = app.findCollectionByNameOrId('quizzes')
      const trackField = quizzesCol.fields.getByName('track')
      if (trackField) {
        trackField.values = [
          'Português',
          'Matemática',
          'Redação',
          'Informática',
          'Metodologia & Rotina',
        ]
      }
      app.save(quizzesCol)
    } catch (_) {}
  },
)
