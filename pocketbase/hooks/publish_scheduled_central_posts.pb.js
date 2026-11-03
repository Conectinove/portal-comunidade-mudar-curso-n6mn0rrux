/// <reference path="../pb_data/types.d.ts" />

/**
 * Cron: publicar posts agendados da Central e do Feed
 * Executa a cada 2 minutos
 */
cronAdd('publish_scheduled_central_posts', '*/2 * * * *', () => {
  const nowIso = new Date().toISOString()

  // 1. Processar posts agendados na coleção central_posts
  try {
    const scheduledRecords = $app.findRecordsByFilter(
      'central_posts',
      `status = "agendado" && scheduled_at != "" && scheduled_at <= "${nowIso}"`,
      '+scheduled_at',
      50,
      0,
    )

    if (scheduledRecords && scheduledRecords.length > 0) {
      console.log(
        `[Cron] Encontrados ${scheduledRecords.length} posts da Central agendados para publicação.`,
      )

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
    }
  } catch (err) {
    console.log('[Cron] Erro no job publish_scheduled_central_posts (central_posts):', err)
  }

  // 2. Processar posts agendados na coleção posts (Feed direto)
  try {
    const scheduledFeedPosts = $app.findRecordsByFilter(
      'posts',
      `status = "agendado" && scheduled_at != "" && scheduled_at <= "${nowIso}"`,
      '+scheduled_at',
      50,
      0,
    )

    if (scheduledFeedPosts && scheduledFeedPosts.length > 0) {
      console.log(
        `[Cron] Encontrados ${scheduledFeedPosts.length} posts do Feed agendados para publicação.`,
      )

      for (let j = 0; j < scheduledFeedPosts.length; j++) {
        const feedPost = scheduledFeedPosts[j]
        try {
          feedPost.set('status', 'publicado')
          feedPost.set('hidden', false)
          feedPost.set('published_at', nowIso)
          $app.save(feedPost)
          console.log(`[Cron] Post do Feed publicado com sucesso: ${feedPost.id}`)
        } catch (feedPostErr) {
          console.log(`[Cron] Erro ao publicar post do Feed agendado ${feedPost.id}:`, feedPostErr)
        }
      }
    }
  } catch (feedErr) {
    console.log('[Cron] Erro ao buscar posts agendados do Feed:', feedErr)
  }
})
