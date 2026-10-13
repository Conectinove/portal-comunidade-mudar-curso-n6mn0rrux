// pocketbase/migrations/0141_expand_post_cover_image_limit_and_unblock_security_post.js
migrate(
  (app) => {
    // 1. Ampliar o limite de caracteres de cover_image e og_image na coleção `posts`
    // para suportar capas procedurais SVG ou data-URIs de até 500.000 caracteres
    const postsCol = app.findCollectionByNameOrId('posts')

    const coverField = postsCol.fields.getByName('cover_image')
    if (coverField) {
      coverField.max = 500000
    }
    const ogImageField = postsCol.fields.getByName('og_image')
    if (ogImageField) {
      ogImageField.max = 500000
    }
    const twitterImageField = postsCol.fields.getByName('twitter_image')
    if (twitterImageField) {
      twitterImageField.max = 500000
    }

    app.save(postsCol)

    // 2. Desbloquear o post real "Segurança digital básica" (id: r6cpfra9xf0iz6x)
    // Garantir status consistente ("publicado") e broadcast_status explicativo
    try {
      const secPost = app.findRecordById('posts', 'r6cpfra9xf0iz6x')
      if (secPost) {
        secPost.set('status', 'publicado')
        secPost.set('broadcast_status', {
          whatsapp: 'pendente',
          reason: 'Aguardando webhook customizado da Suri AI (comms_whatsapp_enabled inativo)',
          updated_at: new Date().toISOString(),
          unblocked_by_migration: '0141',
        })
        app.save(secPost)
      }
    } catch (err) {
      console.log('Aviso ao atualizar post r6cpfra9xf0iz6x na migração 0141:', err)
    }
  },
  (app) => {
    try {
      const postsCol = app.findCollectionByNameOrId('posts')
      const coverField = postsCol.fields.getByName('cover_image')
      if (coverField) {
        coverField.max = 5000
      }
      app.save(postsCol)
    } catch (_) {}
  },
)
