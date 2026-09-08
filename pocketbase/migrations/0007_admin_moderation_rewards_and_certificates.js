migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users')
    const userCollectionId = users.id

    // 1. users: adicionar campo disabled (booleano) para permitir desativação de conta se necessário
    if (!users.fields.getByName('disabled')) {
      users.fields.add(
        new BoolField({
          name: 'disabled',
          required: false,
        }),
      )
    }
    // Permitir que admins atualizem qualquer usuário (ex: role, disabled)
    users.updateRule =
      "@request.auth.id != '' && (id = @request.auth.id || @request.auth.role = 'admin')"
    app.save(users)

    // 2. posts: adicionar campo 'status' (publicado | pendente | reprovado), default 'publicado'
    const posts = app.findCollectionByNameOrId('posts')
    if (!posts.fields.getByName('status')) {
      posts.fields.add(
        new SelectField({
          name: 'status',
          required: false,
          values: ['publicado', 'pendente', 'reprovado'],
          maxSelect: 1,
        }),
      )
    }

    // Definir posts existentes como 'publicado'
    try {
      app
        .db()
        .newQuery("UPDATE posts SET status = 'publicado' WHERE status IS NULL OR status = ''")
        .execute()
    } catch (_) {}

    // RLS de posts:
    // list/view: qualquer autenticado vê posts publicados; ou o próprio autor vê o seu; ou admin vê todos
    posts.listRule =
      "@request.auth.id != '' && (status = 'publicado' || author = @request.auth.id || @request.auth.role = 'admin')"
    posts.viewRule =
      "@request.auth.id != '' && (status = 'publicado' || author = @request.auth.id || @request.auth.role = 'admin')"
    // update: autor pode editar o seu; ou admin pode editar qualquer um (para aprovar/reprovar)
    posts.updateRule =
      "@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin')"
    // delete: autor pode deletar o seu ou admin pode deletar
    posts.deleteRule =
      "@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin')"

    posts.addIndex('idx_posts_status', false, 'status', '')
    app.save(posts)

    // 3. rewards: adicionar campos 'stock' (number) e 'active' (bool)
    const rewards = app.findCollectionByNameOrId('rewards')
    if (!rewards.fields.getByName('stock')) {
      rewards.fields.add(
        new NumberField({
          name: 'stock',
          onlyInt: true,
          min: 0,
        }),
      )
    }
    if (!rewards.fields.getByName('active')) {
      rewards.fields.add(
        new BoolField({
          name: 'active',
          required: false,
        }),
      )
    }

    // Definir recompensas existentes com estoque 100 e active = true
    try {
      app.db().newQuery('UPDATE rewards SET stock = 100, active = 1 WHERE stock IS NULL').execute()
    } catch (_) {}

    // RLS de rewards: admin pode criar, editar, deletar. Todos autenticados leem
    rewards.listRule = "@request.auth.id != ''"
    rewards.viewRule = "@request.auth.id != ''"
    rewards.createRule = "@request.auth.id != '' && @request.auth.role = 'admin'"
    rewards.updateRule = "@request.auth.id != '' && @request.auth.role = 'admin'"
    rewards.deleteRule = "@request.auth.id != '' && @request.auth.role = 'admin'"
    app.save(rewards)

    // 4. redemptions: adicionar campo 'status' (pendente | concluido), default 'pendente'
    const redemptions = app.findCollectionByNameOrId('redemptions')
    if (!redemptions.fields.getByName('status')) {
      redemptions.fields.add(
        new SelectField({
          name: 'status',
          required: false,
          values: ['pendente', 'concluido'],
          maxSelect: 1,
        }),
      )
    }

    try {
      app
        .db()
        .newQuery("UPDATE redemptions SET status = 'pendente' WHERE status IS NULL OR status = ''")
        .execute()
    } catch (_) {}

    // RLS redemptions: usuário vê os seus, admin vê todos; admin pode atualizar status para entregue/concluído
    redemptions.listRule =
      "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin')"
    redemptions.viewRule =
      "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin')"
    redemptions.updateRule = "@request.auth.id != '' && @request.auth.role = 'admin'"
    app.save(redemptions)

    // 5. certificates: nova coleção para registros de certificados de conclusão de trilha
    let certificates
    try {
      certificates = app.findCollectionByNameOrId('certificates')
    } catch (_) {
      certificates = new Collection({
        name: 'certificates',
        type: 'base',
        listRule:
          "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin')",
        viewRule:
          "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin')",
        createRule:
          "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin')",
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: userCollectionId,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'track',
            type: 'select',
            required: true,
            values: ['Português', 'Matemática', 'Redação', 'Informática', 'Metodologia & Rotina'],
            maxSelect: 1,
          },
          { name: 'user_name', type: 'text', required: true, max: 200 },
          { name: 'duration_hours', type: 'number', onlyInt: false, min: 0 },
          { name: 'issued_at', type: 'date', required: true },
          { name: 'code', type: 'text', required: true, max: 80 },
          { name: 'lessons_count', type: 'number', onlyInt: true, min: 1 },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_certificates_user_track ON certificates (user, track)',
          'CREATE UNIQUE INDEX idx_certificates_code ON certificates (code)',
        ],
      })
      app.save(certificates)
    }

    // 6. app_settings: coleção para configurações globais do portal (ex: moderar_posts)
    let appSettings
    try {
      appSettings = app.findCollectionByNameOrId('app_settings')
    } catch (_) {
      appSettings = new Collection({
        name: 'app_settings',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        fields: [
          { name: 'key', type: 'text', required: true, max: 100 },
          { name: 'value_bool', type: 'bool' },
          { name: 'value_text', type: 'text', max: 500 },
          { name: 'description', type: 'text', max: 500 },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_app_settings_key ON app_settings (key)'],
      })
      app.save(appSettings)

      // Seed configuração inicial: moderar posts
      const defaultMod = new Record(appSettings)
      defaultMod.set('key', 'moderate_posts')
      defaultMod.set('value_bool', false)
      defaultMod.set(
        'description',
        'Moderar posts antes de publicar (quando ativo, novos posts entram como pendentes)',
      )
      app.save(defaultMod)
    }
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('certificates'))
    } catch (_) {}
    try {
      app.delete(app.findCollectionByNameOrId('app_settings'))
    } catch (_) {}

    try {
      const redemptions = app.findCollectionByNameOrId('redemptions')
      if (redemptions.fields.getByName('status')) {
        redemptions.fields.removeByName('status')
      }
      app.save(redemptions)
    } catch (_) {}

    try {
      const rewards = app.findCollectionByNameOrId('rewards')
      if (rewards.fields.getByName('stock')) {
        rewards.fields.removeByName('stock')
      }
      if (rewards.fields.getByName('active')) {
        rewards.fields.removeByName('active')
      }
      app.save(rewards)
    } catch (_) {}

    try {
      const posts = app.findCollectionByNameOrId('posts')
      if (posts.fields.getByName('status')) {
        posts.fields.removeByName('status')
      }
      app.save(posts)
    } catch (_) {}
  },
)
