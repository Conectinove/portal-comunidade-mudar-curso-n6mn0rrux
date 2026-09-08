onRecordCreate((e) => {
  const post = e.record
  try {
    // Se o status já foi definido (ex: via admin), mantém
    const currentStatus = post.getString('status')
    if (currentStatus) {
      e.next()
      return
    }

    // Verificar se moderação está ativa nas configurações globais
    let requireApproval = false
    try {
      const setting = $app.findFirstRecordByData('app_settings', 'key', 'moderate_posts')
      if (setting && setting.getBool('value_bool') === true) {
        requireApproval = true
      }
    } catch (_) {}

    // Se o criador do post for admin, publica direto
    try {
      const authorId = post.getString('author')
      if (authorId) {
        const author = $app.findRecordById('users', authorId)
        if (author.getString('role') === 'admin') {
          requireApproval = false
        }
      }
    } catch (_) {}

    post.set('status', requireApproval ? 'pendente' : 'publicado')
  } catch (err) {
    console.error('Falha no hook de status inicial do post:', err)
  }
  e.next()
}, 'posts')
