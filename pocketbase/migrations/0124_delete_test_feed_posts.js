// pocketbase/migrations/0124_delete_test_feed_posts.js
migrate(
  (app) => {
    // IDs dos 4 posts de teste a serem deletados permanentemente
    // 1. un4hfbndf4ve5uo (Mudar Curso)
    // 2. xovgj2pk3v7vej6 (dfsdfsf)
    // 3. w5ts8jckuu3d8f3 (Hojve)
    // 4. zdddvkun0gfec5o (45345345)
    const targetPostIds = [
      'un4hfbndf4ve5uo',
      'xovgj2pk3v7vej6',
      'w5ts8jckuu3d8f3',
      'zdddvkun0gfec5o',
    ]

    // 1. Remover dependências em post_likes (se houver)
    if (app.hasTable('post_likes')) {
      app
        .db()
        .newQuery(
          "DELETE FROM post_likes WHERE post IN ('un4hfbndf4ve5uo', 'xovgj2pk3v7vej6', 'w5ts8jckuu3d8f3', 'zdddvkun0gfec5o')",
        )
        .execute()
    }

    // 2. Remover dependências em comments (se houver)
    if (app.hasTable('comments')) {
      app
        .db()
        .newQuery(
          "DELETE FROM comments WHERE post IN ('un4hfbndf4ve5uo', 'xovgj2pk3v7vej6', 'w5ts8jckuu3d8f3', 'zdddvkun0gfec5o')",
        )
        .execute()
    }

    // 3. Remover os 4 posts permanentemente da tabela posts
    if (app.hasTable('posts')) {
      app
        .db()
        .newQuery(
          "DELETE FROM posts WHERE id IN ('un4hfbndf4ve5uo', 'xovgj2pk3v7vej6', 'w5ts8jckuu3d8f3', 'zdddvkun0gfec5o')",
        )
        .execute()
    }
  },
  (app) => {
    // Deleção pontual permanente de dados de teste: down() no-op idempotente
  },
)
