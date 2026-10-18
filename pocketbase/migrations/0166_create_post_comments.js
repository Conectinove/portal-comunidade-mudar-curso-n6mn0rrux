// pocketbase/migrations/0166_create_post_comments.js
migrate(
  (app) => {
    const postsCol = app.findCollectionByNameOrId('posts')
    const usersCol = app.findCollectionByNameOrId('users')

    if (!app.hasTable('post_comments')) {
      const postCommentsCol = new Collection({
        name: 'post_comments',
        type: 'base',
        listRule:
          "status = 'aprovado' || (@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin'))",
        viewRule:
          "status = 'aprovado' || (@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin'))",
        createRule: "@request.auth.id != '' && author = @request.auth.id",
        updateRule:
          "@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
        deleteRule:
          "@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
        fields: [
          {
            name: 'post',
            type: 'relation',
            required: true,
            collectionId: postsCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'author',
            type: 'relation',
            required: true,
            collectionId: usersCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'content',
            type: 'text',
            required: true,
            max: 2000,
          },
          {
            name: 'status',
            type: 'select',
            required: true,
            values: ['pendente', 'aprovado', 'rejeitado'],
            maxSelect: 1,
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
          'CREATE INDEX idx_post_comments_post_created ON post_comments (post, created)',
          'CREATE INDEX idx_post_comments_status ON post_comments (status)',
          'CREATE INDEX idx_post_comments_author ON post_comments (author)',
        ],
      })

      app.save(postCommentsCol)

      // Adicionar auto-relação parent (respostas a comentários de 1 nível)
      const freshCol = app.findCollectionByNameOrId('post_comments')
      freshCol.fields.add(
        new RelationField({
          name: 'parent',
          collectionId: freshCol.id,
          cascadeDelete: true,
          maxSelect: 1,
          required: false,
        }),
      )
      app.save(freshCol)
    }

    // Configuração global de moderação de comentários em app_settings (default: false = liberado direto)
    if (app.hasTable('app_settings')) {
      const appSettingsCol = app.findCollectionByNameOrId('app_settings')
      try {
        app.findFirstRecordByData('app_settings', 'key', 'moderate_comments')
      } catch (_) {
        const settingRec = new Record(appSettingsCol)
        settingRec.set('key', 'moderate_comments')
        settingRec.set('value_bool', false)
        settingRec.set(
          'description',
          'Moderar comentários antes de publicar no feed (quando ativo, novos comentários entram como pendentes)',
        )
        app.save(settingRec)
      }
    }

    // Migração transparente de comentários legados da coleção 'comments' para 'post_comments'
    if (app.hasTable('comments')) {
      try {
        app
          .db()
          .newQuery(
            "INSERT INTO post_comments (id, post, author, content, status, created, updated) SELECT id, post, author, content, 'aprovado', created, updated FROM comments WHERE id NOT IN (SELECT id FROM post_comments)",
          )
          .execute()
      } catch (err) {
        console.log('Aviso ao sincronizar comentários legados:', err)
      }
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('post_comments')
      app.delete(col)
    } catch (_) {}
  },
)
