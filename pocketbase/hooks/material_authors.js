// Hook: lista os autores distintos (professores) dos materiais de apoio.
// users não é legível no frontend (list/view vazios), então o nome é resolvido
// aqui no backend e devolvido como {id, name}.
// Rota: GET /backend/v1/material-authors (autenticado)
// Regras JSVM v0.23+: usar e.requestInfo() (nunca $apis.requestInfo); helpers
// do topo do arquivo não são visíveis dentro do callback — lógica duplicada aqui.
routerAdd('GET', '/backend/v1/material-authors', (e) => {
  try {
    const info = e.requestInfo()
    const auth = info.auth
    if (!auth || !auth.id) {
      return e.json(401, { error: 'Autenticação necessária.' })
    }

    // findCollectionByNameOrId LANÇA quando a coleção não existe — try/catch
    let materials = []
    try {
      const col = $app.findCollectionByNameOrId('study_materials')
      materials = $app.findRecordsByFilter(col.name, "uploaded_by != ''", '-created', 5000, 0)
    } catch (err) {
      console.log('material-authors fetch error: ' + err)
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
      return String(a.name).localeCompare(String(b.name))
    })

    return e.json(200, { authors: authors })
  } catch (err) {
    console.log('material-authors error: ' + err)
    return e.json(500, { error: 'Erro ao listar professores dos materiais.' })
  }
})
