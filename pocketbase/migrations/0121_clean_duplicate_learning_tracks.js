// 0121_clean_duplicate_learning_tracks.js
// Remove trilhas duplicadas órfãs, mantendo a mais completa (mais cursos) ou mais recente por usuário + título normalizado

migrate(
  (app) => {
    try {
      const records = app.findRecordsByFilter('learning_tracks', 'id != ""', 'created', 500, 0)
      if (!records || records.length === 0) return

      // Agrupar por user (ou 'template') + title normalizado
      const groups = {}

      for (let i = 0; i < records.length; i++) {
        const rec = records[i]
        const user = String(
          rec.getString('user') || (rec.getBool('is_template') ? '__template__' : 'anon'),
        ).trim()
        const rawTitle = String(rec.getString('title') || '')
          .toLowerCase()
          .trim()
        if (!rawTitle) continue

        const key = `${user}:::${rawTitle}`
        if (!groups[key]) {
          groups[key] = []
        }
        groups[key].push(rec)
      }

      // Para cada grupo com mais de 1 registro, eleger o melhor e excluir os demais
      let deletedCount = 0
      for (const key in groups) {
        const list = groups[key]
        if (list.length <= 1) continue

        // Ordenar pela contagem de cursos (decrescente) e depois por created/id
        list.sort((a, b) => {
          let aCoursesLen = 0
          let bCoursesLen = 0
          try {
            const ac = a.get('courses')
            if (Array.isArray(ac)) aCoursesLen = ac.length
          } catch (_) {}
          try {
            const bc = b.get('courses')
            if (Array.isArray(bc)) bCoursesLen = bc.length
          } catch (_) {}

          if (bCoursesLen !== aCoursesLen) {
            return bCoursesLen - aCoursesLen // mais cursos primeiro
          }

          const aCreated = a.getString('created') || a.id
          const bCreated = b.getString('created') || b.id
          return bCreated.localeCompare(aCreated) // mais recente primeiro
        })

        // list[0] é o que mantemos; o resto excluímos
        for (let j = 1; j < list.length; j++) {
          try {
            app.delete(list[j])
            deletedCount++
          } catch (delErr) {
            console.warn('Erro ao remover trilha duplicada:', list[j].id, delErr)
          }
        }
      }

      console.log(
        `0121_clean_duplicate_learning_tracks: ${deletedCount} trilhas duplicadas removidas com sucesso.`,
      )
    } catch (err) {
      console.warn('0121_clean_duplicate_learning_tracks falhou suavemente:', err)
    }
  },
  () => {
    // Reversão segura no-op
  },
)
