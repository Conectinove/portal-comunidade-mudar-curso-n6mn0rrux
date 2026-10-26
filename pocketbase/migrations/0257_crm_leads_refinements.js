/// <reference path="../pb_data/types.d.ts" />

/**
 * Migração 0257: Adicionar campos de score, estágio do funil, último contato
 * e histórico detalhado em 'crm_leads' de forma idempotente para o CRM funcional.
 */
migrate(
  (app) => {
    const crmLeadsCol = app.findCollectionByNameOrId('crm_leads')
    if (!crmLeadsCol) return

    let modified = false

    // 1. score (number)
    if (!crmLeadsCol.fields.getByName('score')) {
      crmLeadsCol.fields.add(
        new NumberField({
          name: 'score',
          min: 0,
          max: 100,
        }),
      )
      modified = true
    }

    // 2. score_tier (text)
    if (!crmLeadsCol.fields.getByName('score_tier')) {
      crmLeadsCol.fields.add(
        new TextField({
          name: 'score_tier',
        }),
      )
      modified = true
    }

    // 3. funnel_stage (text)
    if (!crmLeadsCol.fields.getByName('funnel_stage')) {
      crmLeadsCol.fields.add(
        new TextField({
          name: 'funnel_stage',
        }),
      )
      modified = true
    }

    // 4. last_contact_at (date)
    if (!crmLeadsCol.fields.getByName('last_contact_at')) {
      crmLeadsCol.fields.add(
        new DateField({
          name: 'last_contact_at',
        }),
      )
      modified = true
    }

    // 5. history (json)
    if (!crmLeadsCol.fields.getByName('history')) {
      crmLeadsCol.fields.add(
        new JSONField({
          name: 'history',
        }),
      )
      modified = true
    }

    if (modified) {
      app.save(crmLeadsCol)
    }
  },
  (app) => {
    const crmLeadsCol = app.findCollectionByNameOrId('crm_leads')
    if (!crmLeadsCol) return

    const fieldsToRemove = ['score', 'score_tier', 'funnel_stage', 'last_contact_at', 'history']
    for (const f of fieldsToRemove) {
      try {
        crmLeadsCol.fields.removeByName(f)
      } catch (e) {}
    }
    app.save(crmLeadsCol)
  },
)
