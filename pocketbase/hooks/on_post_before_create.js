onRecordCreate((e) => {
  const post = e.record
  try {
    // Sanitização defensiva de imagens com data-URI muito longas
    // Se exceder 400.000 caracteres, remove ou trunca com segurança para não abortar
    const cover = post.getString('cover_image')
    if (cover && cover.length > 400000) {
      console.warn(
        'Aviso: cover_image excessivamente longa (> 400k chars), ajustando para prevenir erro de validação.',
      )
      post.set('cover_image', '')
    }
    const ogImg = post.getString('og_image')
    if (ogImg && ogImg.length > 400000) {
      post.set('og_image', '')
    }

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
