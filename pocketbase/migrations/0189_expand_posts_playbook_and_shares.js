migrate(
  (app) => {
    // 1. Atualizar post_type em 'posts' para incluir 'playbook'
    try {
      const postsCol = app.findCollectionByNameOrId('posts')
      const postTypeField = postsCol.fields.getByName('post_type')
      if (postTypeField && postTypeField.values) {
        if (!postTypeField.values.includes('playbook')) {
          postTypeField.values = [...postTypeField.values, 'playbook']
        }
      }

      if (!postsCol.fields.getByName('playbook_summary')) {
        postsCol.fields.add(
          new JSONField({
            name: 'playbook_summary',
            required: false,
            maxSize: 10240,
          }),
        )
      }

      app.save(postsCol)
    } catch (err) {
      console.log('0189 posts update notice:', err)
    }

    // 2. Estender student_playbooks com community_shares_count
    try {
      const playbookCol = app.findCollectionByNameOrId('student_playbooks')
      if (!playbookCol.fields.getByName('community_shares_count')) {
        playbookCol.fields.add(
          new NumberField({
            name: 'community_shares_count',
            required: false,
            min: 0,
          }),
        )
      }
      if (!playbookCol.fields.getByName('last_shared_at')) {
        playbookCol.fields.add(
          new DateField({
            name: 'last_shared_at',
            required: false,
          }),
        )
      }
      app.save(playbookCol)
    } catch (err) {
      console.log('0189 student_playbooks update notice:', err)
    }
  },
  (app) => {
    try {
      const playbookCol = app.findCollectionByNameOrId('student_playbooks')
      const sharesF = playbookCol.fields.getByName('community_shares_count')
      if (sharesF) playbookCol.fields.remove(sharesF)
      const lastSharedF = playbookCol.fields.getByName('last_shared_at')
      if (lastSharedF) playbookCol.fields.remove(lastSharedF)
      app.save(playbookCol)
    } catch (_) {}

    try {
      const postsCol = app.findCollectionByNameOrId('posts')
      const ps = postsCol.fields.getByName('playbook_summary')
      if (ps) postsCol.fields.remove(ps)
      const postTypeField = postsCol.fields.getByName('post_type')
      if (postTypeField && postTypeField.values) {
        postTypeField.values = postTypeField.values.filter((v) => v !== 'playbook')
      }
      app.save(postsCol)
    } catch (_) {}
  },
)
