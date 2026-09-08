cronAdd('community-streak-update', '15 3 * * *', () => {
  const users = $app.findRecordsByFilter('users', "id != ''", 'created', 500, 0)
  const milestones = [3, 7, 14, 30, 100]

  for (const user of users) {
    const activity = {}
    const moods = $app.findRecordsByFilter('moods', 'user = "' + user.id + '"', '-date', 366, 0)
    const posts = $app.findRecordsByFilter(
      'posts',
      'author = "' + user.id + '"',
      '-created',
      366,
      0,
    )
    for (const mood of moods) activity[mood.getString('date').slice(0, 10)] = true
    for (const post of posts) activity[post.getString('created').slice(0, 10)] = true

    const cursor = new Date()
    cursor.setUTCHours(0, 0, 0, 0)
    const todayKey = cursor.toISOString().slice(0, 10)
    if (!activity[todayKey]) cursor.setUTCDate(cursor.getUTCDate() - 1)

    let streak = 0
    while (activity[cursor.toISOString().slice(0, 10)]) {
      streak += 1
      cursor.setUTCDate(cursor.getUTCDate() - 1)
    }

    const previous = user.getInt('streak')
    if (previous !== streak) {
      user.set('streak', streak)
      $app.save(user)
      if (milestones.indexOf(streak) >= 0 && streak > previous) {
        const notification = new Record($app.findCollectionByNameOrId('notifications'))
        notification.set('user', user.id)
        notification.set('title', 'Ofensiva de ' + streak + ' dias! 🔥')
        notification.set('body', 'Sua constância está inspirando a comunidade. Continue assim!')
        notification.set('read', false)
        $app.save(notification)
      }
    }
  }
})
