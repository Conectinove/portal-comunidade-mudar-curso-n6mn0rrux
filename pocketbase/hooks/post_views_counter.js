// Incremento público/autenticado atômico de visualizações de post
routerAdd('POST', '/backend/v1/posts/{id}/view', (e) => {
  try {
    const postId = e.request.pathValue('id')
    if (!postId) {
      return e.badRequestError('ID do post inválido')
    }

    const record = $app.findRecordById('posts', postId)
    if (!record) {
      return e.notFoundError('Post não encontrado')
    }

    const currentViews = record.getInt('views_count') || 0
    const newViews = currentViews + 1
    record.set('views_count', newViews)
    $app.save(record)

    return e.json(200, {
      success: true,
      id: postId,
      views_count: newViews,
    })
  } catch (err) {
    return e.json(500, {
      success: false,
      error: String(err?.message || err),
    })
  }
})
