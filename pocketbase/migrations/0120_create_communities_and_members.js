migrate(
  (app) => {
    // 1. Criar coleção communities se não existir
    let communitiesCol
    try {
      communitiesCol = app.findCollectionByNameOrId('communities')
    } catch (_) {
      communitiesCol = new Collection({
        name: 'communities',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: "@request.auth.id != ''",
        updateRule:
          "@request.auth.id != '' && (creator = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
        deleteRule:
          "@request.auth.id != '' && (creator = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
        fields: [
          { name: 'name', type: 'text', required: true },
          { name: 'display_name', type: 'text' },
          { name: 'slug', type: 'text', required: true },
          { name: 'description', type: 'text' },
          { name: 'theme_color', type: 'text' },
          { name: 'icon', type: 'text' },
          {
            name: 'banner',
            type: 'file',
            maxSelect: 1,
            maxSize: 5242880,
            mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
          },
          {
            name: 'avatar',
            type: 'file',
            maxSelect: 1,
            maxSize: 5242880,
            mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
          },
          {
            name: 'creator',
            type: 'relation',
            collectionId: '_pb_users_auth_',
            cascadeDelete: false,
            maxSelect: 1,
          },
          { name: 'members_count', type: 'number' },
          { name: 'is_official', type: 'bool' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_communities_slug ON communities (slug)',
          'CREATE INDEX idx_communities_creator ON communities (creator)',
        ],
      })
      app.save(communitiesCol)
    }

    // 2. Criar coleção community_members para persistir membros que entraram/saíram
    let communityMembersCol
    try {
      communityMembersCol = app.findCollectionByNameOrId('community_members')
    } catch (_) {
      communityMembersCol = new Collection({
        name: 'community_members',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != '' && user = @request.auth.id",
        updateRule: "@request.auth.id != '' && user = @request.auth.id",
        deleteRule:
          "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin_master')",
        fields: [
          {
            name: 'community',
            type: 'relation',
            required: true,
            collectionId: communitiesCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: '_pb_users_auth_',
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'role', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_comm_members_unique ON community_members (community, user)',
          'CREATE INDEX idx_comm_members_user ON community_members (user)',
          'CREATE INDEX idx_comm_members_comm ON community_members (community)',
        ],
      })
      app.save(communityMembersCol)
    }

    // 3. Adicionar campo 'community' em posts se não existir
    const postsCol = app.findCollectionByNameOrId('posts')
    if (!postsCol.fields.getByName('community')) {
      postsCol.fields.add(
        new RelationField({
          name: 'community',
          collectionId: communitiesCol.id,
          cascadeDelete: false,
          maxSelect: 1,
          required: false,
        }),
      )
      app.save(postsCol)
    }

    // 4. Garantir que a comunidade padrão r/mudarcurso exista na coleção
    try {
      app.findFirstRecordByData('communities', 'slug', 'mudarcurso')
    } catch (_) {
      const defaultComm = new Record(communitiesCol, {
        name: 'Mudar Curso Oficial',
        display_name: 'r/mudarcurso',
        slug: 'mudarcurso',
        description:
          'Comunidade Oficial de Alunos & Mestres · Metodologia Planner 360 e geração de novas oportunidades.',
        theme_color: '#8b5cf6',
        icon: 'MC',
        members_count: 1420,
        is_official: true,
      })
      app.save(defaultComm)
    }

    // 5. Garantir configuração padrão em app_settings para permitir outros usuários criarem comunidades
    const appSettingsCol = app.findCollectionByNameOrId('app_settings')
    try {
      app.findFirstRecordByData('app_settings', 'key', 'allow_users_create_communities')
    } catch (_) {
      const allowCreateSetting = new Record(appSettingsCol, {
        key: 'allow_users_create_communities',
        value_bool: false,
        value_text: 'false',
        description:
          'Permitir que outros usuários autenticados criem novas comunidades no Feed estilo Reddit',
      })
      app.save(allowCreateSetting)
    }

    // 6. Garantir configuração padrão em app_settings para logo personalizada da plataforma
    try {
      app.findFirstRecordByData('app_settings', 'key', 'portal_logo_config')
    } catch (_) {
      const logoSetting = new Record(appSettingsCol, {
        key: 'portal_logo_config',
        value_bool: true,
        value_text: JSON.stringify({
          url: '',
          alt: 'MudarCurso',
          updated_at: new Date().toISOString(),
        }),
        description:
          'Configuração da Logo oficial do Portal (upload ou URL personalizada pelo admin_master)',
      })
      app.save(logoSetting)
    }
  },
  (app) => {
    try {
      const commMembers = app.findCollectionByNameOrId('community_members')
      app.delete(commMembers)
    } catch (_) {}

    try {
      const postsCol = app.findCollectionByNameOrId('posts')
      const commField = postsCol.fields.getByName('community')
      if (commField) {
        postsCol.fields.remove(commField)
        app.save(postsCol)
      }
    } catch (_) {}

    try {
      const commCol = app.findCollectionByNameOrId('communities')
      app.delete(commCol)
    } catch (_) {}
  },
)
