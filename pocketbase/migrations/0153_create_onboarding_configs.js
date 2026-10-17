migrate(
  (app) => {
    // Criar coleção onboarding_configs para suporte a onboarding por curso, pacote (trilha), módulo e promoção (cupom/checkout)
    const collection = new Collection({
      name: 'onboarding_configs',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        {
          name: 'scope_type',
          type: 'select',
          required: true,
          values: ['course', 'package', 'module', 'promotion'],
          maxSelect: 1,
        },
        { name: 'scope_id', type: 'text', required: true },
        { name: 'title', type: 'text', required: true },
        { name: 'subtitle', type: 'text' },
        { name: 'welcome_message', type: 'text' },
        { name: 'checklist_items', type: 'json' },
        { name: 'promo_badge', type: 'text' },
        { name: 'promo_banner_text', type: 'text' },
        { name: 'promo_cta_text', type: 'text' },
        { name: 'promo_cta_url', type: 'text' },
        { name: 'active', type: 'bool' },
        {
          name: 'created_by',
          type: 'relation',
          collectionId: '_pb_users_auth_',
          cascadeDelete: false,
          maxSelect: 1,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_onboarding_scope ON onboarding_configs (scope_type, scope_id)',
        'CREATE INDEX idx_onboarding_active ON onboarding_configs (active)',
      ],
    })

    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('onboarding_configs')
    if (collection) {
      app.delete(collection)
    }
  },
)
