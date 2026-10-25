/// <reference path="../pb_data/types.d.ts" />

/**
 * Cron: publicar posts agendados da Central e espelhar no Feed
 * Executa a cada 2 minutos
 */
cronAdd('publish_scheduled_central_posts', '*/2 * * * *', () => {
  try {
    const nowIso = new Date().toISOString()
    const scheduledRecords = $app.findRecordsByFilter(
      'central_posts',
      `status = "agendado" && scheduled_at != "" && scheduled_at <= "${nowIso}"`,
      '+scheduled_at',
      50,
      0,
    )

    if (!scheduledRecords || scheduledRecords.length === 0) {
      return
    }

    console.log(`[Cron] Encontrados ${scheduledRecords.length} posts agendados para publicação.`)

    for (let i = 0; i < scheduledRecords.length; i++) {
      const post = scheduledRecords[i]
      try {
        post.set('status', 'publicado')
        post.set('published_at', nowIso)
        $app.save(post)

        // Sincronizar espelho no feed
        const authorId = post.get('author') || ''
        const postTitle = post.get('title') || 'Publicação da Central'
        const postSubtitle = post.get('subtitle') || ''
        const postText =
          post.get('content_text') ||
          post.get('preview_text') ||
          'Confira o artigo completo publicado na Central de Notícias e Comunicação!'
        const publicUrl = `/comunidade/central/posts/${post.id}/visualizar`
        const feedContent = `${postSubtitle ? `*${postSubtitle}*\n\n` : ''}${postText}\n\n👉 [Ler publicação completa online](${publicUrl})`

        const feedCol = $app.findCollectionByNameOrId('posts')
        let feedPostId = post.get('feed_post_id') || ''

        if (feedPostId) {
          try {
            const feedRecord = $app.findRecordById('posts', feedPostId)
            if (feedRecord) {
              feedRecord.set('title', postTitle)
              feedRecord.set('subtitle', postSubtitle)
              feedRecord.set('content', feedContent)
              feedRecord.set('status', 'publicado')
              feedRecord.set('hidden', false)
              feedRecord.set('published_at', nowIso)
              $app.save(feedRecord)
            }
          } catch (e) {
            feedPostId = ''
          }
        }

        if (!feedPostId && authorId) {
          try {
            const newRecord = new Record(feedCol)
            newRecord.set('title', postTitle)
            newRecord.set('subtitle', postSubtitle)
            newRecord.set('content', feedContent)
            newRecord.set('author', authorId)
            newRecord.set('status', 'publicado')
            newRecord.set('hidden', false)
            newRecord.set('post_type', 'regular')
            newRecord.set('slug', `central-${post.id}`)
            newRecord.set('published_at', nowIso)
            $app.save(newRecord)

            post.set('feed_post_id', newRecord.id)
            $app.save(post)
          } catch (createErr) {
            console.log(`[Cron] Erro ao criar post no feed para post ${post.id}:`, createErr)
          }
        }
      } catch (postErr) {
        console.log(`[Cron] Erro ao processar post agendado ${post.id}:`, postErr)
      }
    }
  } catch (err) {
    console.log('[Cron] Erro no job publish_scheduled_central_posts:', err)
  }
})
