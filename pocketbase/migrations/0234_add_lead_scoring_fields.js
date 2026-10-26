migrate(
  (app) => {
    // 1. Campos score e score_tier em creative_leads
    try {
      const cl = app.findCollectionByNameOrId('creative_leads')
      let changedCl = false
      if (!cl.fields.getByName('score')) {
        cl.fields.add(new NumberField({ name: 'score' }))
        changedCl = true
      }
      if (!cl.fields.getByName('score_tier')) {
        cl.fields.add(new TextField({ name: 'score_tier' }))
        changedCl = true
      }
      if (changedCl) {
        app.save(cl)
      }
    } catch (errCl) {
      console.warn('Erro ao adicionar campos score em creative_leads:', errCl)
    }

    // 2. Campos score e score_tier em company_registrations
    try {
      const cr = app.findCollectionByNameOrId('company_registrations')
      let changedCr = false
      if (!cr.fields.getByName('score')) {
        cr.fields.add(new NumberField({ name: 'score' }))
        changedCr = true
      }
      if (!cr.fields.getByName('score_tier')) {
        cr.fields.add(new TextField({ name: 'score_tier' }))
        changedCr = true
      }
      if (changedCr) {
        app.save(cr)
      }
    } catch (errCr) {
      console.warn('Erro ao adicionar campos score em company_registrations:', errCr)
    }

    // 3. Recomputar scores existentes (backfill idempotente)
    function calcLeadScore(source, isB2b) {
      let score = 15 // base de entrada / cadastro
      const src = String(source || '').toLowerCase()
      if (
        src.includes('google') ||
        src.includes('meta') ||
        src.includes('instagram') ||
        src.includes('ads')
      ) {
        score += 20 // Origem paga
      } else if (src.includes('whatsapp') || src.includes('zap')) {
        score += 15
      } else if (src.includes('linkedin') || src.includes('youtube')) {
        score += 10
      }
      if (isB2b) {
        score += 20 // B2B empresa/parceria
      }
      if (score > 100) score = 100
      let tier = 'Frio'
      if (score >= 90) tier = 'Muito Quente'
      else if (score >= 70) tier = 'Quente'
      else if (score >= 40) tier = 'Morno'
      return { score, tier }
    }

    try {
      const clRecords = app.findRecordsByFilter('creative_leads', 'id != ""', '-created', 1000, 0)
      for (const rec of clRecords) {
        const { score, tier } = calcLeadScore(
          rec.getString('utm_source') || rec.getString('origem'),
          false,
        )
        rec.set('score', score)
        rec.set('score_tier', tier)
        app.save(rec)
      }
    } catch (e1) {
      console.warn('Erro no backfill de creative_leads:', e1)
    }

    try {
      const crRecords = app.findRecordsByFilter(
        'company_registrations',
        'id != ""',
        '-created',
        1000,
        0,
      )
      for (const rec of crRecords) {
        const { score, tier } = calcLeadScore(rec.getString('detalhes'), true)
        rec.set('score', score)
        rec.set('score_tier', tier)
        app.save(rec)
      }
    } catch (e2) {
      console.warn('Erro no backfill de company_registrations:', e2)
    }
  },
  (app) => {
    try {
      const cl = app.findCollectionByNameOrId('creative_leads')
      const f1 = cl.fields.getByName('score')
      if (f1) cl.fields.remove(f1)
      const f2 = cl.fields.getByName('score_tier')
      if (f2) cl.fields.remove(f2)
      app.save(cl)
    } catch {}

    try {
      const cr = app.findCollectionByNameOrId('company_registrations')
      const f1 = cr.fields.getByName('score')
      if (f1) cr.fields.remove(f1)
      const f2 = cr.fields.getByName('score_tier')
      if (f2) cr.fields.remove(f2)
      app.save(cr)
    } catch {}
  },
)
