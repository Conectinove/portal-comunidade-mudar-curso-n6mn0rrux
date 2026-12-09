// Hook: lista os autores distintos (professores) dos materiais de apoio.
// users não é legível no frontend (list/view vazios), então o nome é resolvido
// aqui no backend e devolvido como {id, name}.
// Rota: GET /backend/v1/material-authors (autenticado)
routerAdd('GET', '/backend/v1/material-authors', (e) => {
  try {
    const info = $apis.requestInfo(e)
    if (!info.auth || !info.auth.id) {
      return e.json(401, { error: 'Autenticação necessária.' })
    }

    let materials = []
    try {
      materials = $app.findRecordsByFilter('study_materials', "uploaded_by != ''", '', 5000, 0)
    } catch (err) {
      return e.json(200, { authors: [] })
    }

    const seen = {}
    const authors = []
    for (let i = 0; i < materials.length; i++) {
      let uid = ''
      try {
        uid = materials[i].getString('uploaded_by')
      } catch (_) {
        continue
      }
      if (!uid || seen[uid]) continue
      seen[uid] = true

      let name = 'Professor'
      try {
        const u = $app.findRecordById('users', uid)
        name = u.getString('name') || u.getString('username') || 'Professor'
      } catch (_) {
        name = 'Professor'
      }
      authors.push({ id: uid, name: name })
    }

    authors.sort(function (a, b) {
      return a.name.localeCompare(b.name)
    })

    return e.json(200, { authors: authors })
  } catch (err) {
    return e.json(500, { error: 'Erro ao listar professores dos materiais.' })
  }
})
