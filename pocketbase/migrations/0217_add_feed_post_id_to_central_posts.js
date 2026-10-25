migrate(
  (app) => {
    const centralPosts = app.findCollectionByNameOrId('central_posts')
    if (!centralPosts.fields.getByName('feed_post_id')) {
      centralPosts.fields.add(
        new TextField({
          name: 'feed_post_id',
          required: false,
        }),
      )
      app.save(centralPosts)
    }
  },
  (app) => {
    const centralPosts = app.findCollectionByNameOrId('central_posts')
    const field = centralPosts.fields.getByName('feed_post_id')
    if (field) {
      centralPosts.fields.remove(field)
      app.save(centralPosts)
    }
  },
)
