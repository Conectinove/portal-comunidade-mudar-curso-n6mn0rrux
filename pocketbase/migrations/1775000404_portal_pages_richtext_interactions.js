/// <reference path="../pb_data/types.d.ts" />
// 1775000404 — Rich text + engajamento das páginas personalizadas:
//  - portal_custom_pages: campos rich_content (editor), likes_count, comments_count
//    e novo valor 'conteudo' no select mode
//  - page_likes / page_comments: leitura pública, escrita apenas autenticada,
//    curtida única por usuário por página (índice único)
// Padrão idempotente da 1775000403: try/catch em findCollectionByNameOrId
// (lança 'sql: no rows in result set') e atribuição direta (Collection não
// tem .set(); Record tem).
migrate(
  (app) => {
    const ADMIN_WRITE =
      "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')"
    const AUTH = "@request.auth.id != ''"
    const OWNER_OR_ADMIN =
      "@request.auth.id != '' && (@request.auth.id = user || @request.auth.role = 'admin_master' || @request.auth.role = 'admin')"

    // ---------- portal_custom_pages: novos campos + valor 'conteudo' ----------
    let pages = null
    try {
      pages = app.findCollectionByNameOrId('portal_custom_pages')
    } catch {
      pages = null
    }
    if (!pages) {
      // Robustez: 1775000403 já cria a coleção; recria com o schema completo.
      pages = new Collection({
        type: 'base',
        name: 'portal_custom_pages',
        indexes: [
          'CREATE UNIQUE INDEX idx_portal_custom_pages_slug_unique ON portal_custom_pages (slug)',
        ],
        listRule: "status = 'published' || @request.auth.id != ''",
        viewRule: "status = 'published' || @request.auth.id != ''",
        createRule: ADMIN_WRITE,
        updateRule: ADMIN_WRITE,
        deleteRule: ADMIN_WRITE,
        fields: [
          { name: 'name', type: 'text', required: true, presentable: true, max: 120 },
          { name: 'slug', type: 'text', required: true, max: 120 },
          {
            name: 'mode',
            type: 'select',
            required: true,
            maxSelect: 1,
            values: ['embed', 'external', 'html_iframe', 'blocks', 'conteudo'],
          },
          { name: 'source_url', type: 'url' },
          { name: 'raw_html', type: 'text', max: 20000 },
          { name: 'rich_content', type: 'editor' },
          { name: 'description', type: 'text', max: 600 },
          { name: 'portal', type: 'text', max: 60 },
          {
            name: 'status',
            type: 'select',
            required: true,
            maxSelect: 1,
            values: ['draft', 'published'],
          },
          { name: 'icon', type: 'text', max: 40 },
          { name: 'accent_color', type: 'text', max: 20 },
          { name: 'seo_description', type: 'text', max: 300 },
          { name: 'created_by', type: 'text', max: 40 },
          { name: 'blocks', type: 'json' },
          { name: 'scheduled_at', type: 'date' },
          { name: 'views', type: 'number', min: 0 },
          { name: 'unique_visitors', type: 'number', min: 0 },
          { name: 'likes_count', type: 'number', min: 0 },
          { name: 'comments_count', type: 'number', min: 0 },
          { name: 'last_viewed_at', type: 'date' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(pages)
    } else {
      let dirty = false
      const ensureField = (name, field) => {
        try {
          pages.fields.getByName(name)
        } catch {
          pages.fields.add(field)
          dirty = true
        }
      }
      ensureField('rich_content', { name: 'rich_content', type: 'editor' })
      ensureField('likes_count', { name: 'likes_count', type: 'number', min: 0 })
      ensureField('comments_count', { name: 'comments_count', type: 'number', min: 0 })
      if (dirty) app.save(pages)

      // Novo valor 'conteudo' no enum do select mode (Go struct: propriedade
      // Values; fallbacks para get/set e setValues por versão do JSVM).
      try {
        const modeField = pages.fields.getByName('mode')
        let values = null
        try {
          values = modeField.Values ? Array.from(modeField.Values) : null
        } catch {
          values = null
        }
        if (!values || !values.length) {
          try {
            values = modeField.get('values') || null
          } catch {
            values = null
          }
        }
        if (!values || !values.length) {
          try {
            values = modeField.getValues() || null
          } catch {
            values = null
          }
        }
        if (values && values.length) {
          const have = {}
          values.forEach((v) => {
            have[v] = true
          })
          let changed = false
          if (!have['conteudo']) {
            values.push('conteudo')
            changed = true
          }
          if (changed) {
            let ok = false
            try {
              modeField.Values = values
              ok = true
            } catch {
              try {
                modeField.set('values', values)
                ok = true
              } catch {
                try {
                  modeField.setValues(values)
                  ok = true
                } catch {
                  ok = false
                }
              }
            }
            if (ok) {
              try {
                app.save(pages)
              } catch (err) {
                console.error('[1775000404] falha ao estender enum mode:', err)
              }
            } else {
              console.error('[1775000404] não foi possível estender o enum mode')
            }
          }
        }
      } catch (err) {
        console.error('[1775000404] erro ao ler o campo mode:', err)
      }
    }

    // ---------- page_likes ----------
    let likes = null
    try {
      likes = app.findCollectionByNameOrId('page_likes')
    } catch {
      likes = null
    }
    if (!likes) {
      likes = new Collection({
        type: 'base',
        name: 'page_likes',
        // Leitura pública; curtida apenas autenticada; exclusão pelo autor/admin.
        listRule: '',
        viewRule: '',
        createRule: AUTH,
        deleteRule: OWNER_OR_ADMIN,
        indexes: [
          'CREATE UNIQUE INDEX idx_page_likes_page_user ON page_likes (page, user)',
          'CREATE INDEX idx_page_likes_user ON page_likes (user)',
        ],
        fields: [
          { name: 'page', type: 'text', required: true, max: 40, presentable: true },
          { name: 'user', type: 'text', required: true, max: 40, presentable: true },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        ],
      })
      app.save(likes)
    }

    // ---------- page_comments ----------
    let comments = null
    try {
      comments = app.findCollectionByNameOrId('page_comments')
    } catch {
      comments = null
    }
    if (!comments) {
      comments = new Collection({
        type: 'base',
        name: 'page_comments',
        // Leitura pública; comentar/editar apenas autenticado; exclusão pelo autor/admin.
        listRule: '',
        viewRule: '',
        createRule: AUTH,
        updateRule: OWNER_OR_ADMIN,
        deleteRule: OWNER_OR_ADMIN,
        indexes: [
          'CREATE INDEX idx_page_comments_page ON page_comments (page, created)',
          'CREATE INDEX idx_page_comments_user ON page_comments (user)',
        ],
        fields: [
          { name: 'page', type: 'text', required: true, max: 40, presentable: true },
          { name: 'user', type: 'text', required: true, max: 40 },
          { name: 'user_name', type: 'text', max: 120 },
          { name: 'body', type: 'text', required: true, max: 2000, presentable: true },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(comments)
    }
  },
  (app) => {
    // down: no-op — as coleções podem conter interações reais dos usuários.
  },
)
