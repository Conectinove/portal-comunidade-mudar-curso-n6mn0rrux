// pocketbase/migrations/0148_update_empreste_lucres_ab_test.js
// Garante o preenchimento explícito das variantes A e B no config da página EMPRESTE LUCRES (v2kbgrpitsxavex)
migrate(
  (app) => {
    let empreste = null
    try {
      empreste = app.findRecordById('landing_pages', 'v2kbgrpitsxavex')
    } catch (_) {
      try {
        const records = app.findRecordsByFilter(
          'landing_pages',
          "slug = 'empreste-lucres'",
          '-created',
          1,
          0,
        )
        if (records.length > 0) empreste = records[0]
      } catch (_) {}
    }

    if (!empreste) return

    // Obter configuração atual ou padrão
    const cfg = empreste.get('config') || {}
    const hero = cfg.hero || {}

    const variantA = {
      id: 'var-a',
      name: 'Variante A (Original)',
      headline: hero.headline || 'EMPRESTE LUCRES — Domine o Mercado de Crédito e Fature Alto',
      subheadline:
        hero.subheadline ||
        'Aprenda a operar no mercado financeiro com segurança e chancela do MEC. Sem precisar de capital próprio.',
      cta_text: hero.cta_text || 'QUERO COMEÇAR AGORA',
      badge: hero.badge || 'CERTIFICAÇÃO RECONHECIDA PELO MEC',
      traffic_percent: 50,
      views_count: 6,
      leads_count: 0,
    }

    const variantB = {
      id: 'var-b',
      name: 'Variante B (Renda e Faturamento)',
      headline:
        'Precisando de renda? Lucre até R$ 5.000 no mercado de crédito com o EMPRESTE LUCRES',
      subheadline:
        'Comece a operar operações de crédito sem investir seu próprio dinheiro e com certificado oficial reconhecido pelo MEC.',
      cta_text: 'QUERO FATURAR COM EMPRÉSTIMOS AGORA',
      badge: 'MÉTODO TESTADO POR +2.500 ALUNOS',
      traffic_percent: 50,
      views_count: 5,
      leads_count: 0,
    }

    cfg.ab_test = {
      enabled: true,
      variants: [variantA, variantB],
    }

    empreste.set('config', cfg)
    app.save(empreste)
    console.log('[AB Test] Variantes configuradas com sucesso em EMPRESTE LUCRES')
  },
  () => {},
)
