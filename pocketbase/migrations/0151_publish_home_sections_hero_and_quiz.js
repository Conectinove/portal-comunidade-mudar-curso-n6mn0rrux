migrate((app) => {
  // Atualizar status das seções 14 ("Hero principal" / "Mude de curso. Mude de vida.")
  // e 26 ("Teste vocacional" / "Teste Vocacional (CTA) bento") para 'Publicada'
  // na configuração de seções da home pública (chave 'home_sections_config' em app_settings).
  // Idempotente: se já estiverem 'Publicada', não altera nada nem causa erros.

  let existingSectionsRec = null
  try {
    existingSectionsRec = app.findFirstRecordByFilter(
      'app_settings',
      "key = 'home_sections_config'",
    )
  } catch (err) {
    existingSectionsRec = null
  }

  if (existingSectionsRec && existingSectionsRec.get('value_text')) {
    try {
      let sectionsList = JSON.parse(existingSectionsRec.get('value_text'))
      if (Array.isArray(sectionsList)) {
        let changed = false

        sectionsList = sectionsList.map((sec) => {
          // 1. Seção 26 / Teste vocacional (CTA para /quiz-carreira)
          // Na migração 0149 e no catálogo nativo:
          // id 'sec-teste-vocacional', 'sec-teste-vocacional-bento'
          // num 26, num 23 ou num 5, com url '/quiz-carreira' ou título contendo 'Teste vocacional'
          const isSecTesteVocacional =
            sec.id === 'sec-teste-vocacional' ||
            sec.id === 'sec-teste-vocacional-bento' ||
            (sec.num === 26 &&
              (sec.url === '/quiz-carreira' ||
                (sec.title && sec.title.toLowerCase().includes('teste vocacional')))) ||
            (sec.order === 26 &&
              (sec.url === '/quiz-carreira' ||
                (sec.title && sec.title.toLowerCase().includes('teste vocacional')))) ||
            (sec.title && sec.title.toLowerCase().includes('teste vocacional'))

          // 2. Seção 14 / Hero principal ("Mude de curso. Mude de vida.", variante "Editorial minimalista")
          // Na migração 0149 e no catálogo nativo:
          // id 'sec-hero-principal', 'sec-hero-marca', 'sec-hero'
          // num 1, 14 ou 22, com description 'Mude de curso. Mude de vida.' ou título 'Hero principal' / 'Hero Principal (Marca)'
          const isSecHero =
            sec.id === 'sec-hero' ||
            sec.id === 'sec-hero-principal' ||
            sec.id === 'sec-hero-marca' ||
            (sec.num === 14 && sec.title && sec.title.toLowerCase().includes('hero')) ||
            (sec.order === 14 && sec.title && sec.title.toLowerCase().includes('hero')) ||
            (sec.description && sec.description.includes('Mude de curso. Mude de vida.'))

          if (isSecTesteVocacional || isSecHero) {
            if (sec.status !== 'Publicada') {
              sec.status = 'Publicada'
              changed = true
            }
          }

          return sec
        })

        if (changed) {
          existingSectionsRec.set('value_text', JSON.stringify(sectionsList))
          app.save(existingSectionsRec)
        }
      }
    } catch (parseErr) {
      console.warn('Erro ao parsear home_sections_config:', parseErr)
    }
  }
})
