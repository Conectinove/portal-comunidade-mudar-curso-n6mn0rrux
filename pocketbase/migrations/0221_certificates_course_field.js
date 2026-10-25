/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  try {
    const certCol = app.findCollectionByNameOrId('certificates')
    let changed = false

    // Assegura que track não restrinja valores arbitrários de curso ou que seja opcional
    const trackField = certCol.fields.getByName('track')
    if (trackField) {
      trackField.required = false
      changed = true
    }

    const fieldNames = certCol.fields.map((f) => f.name)
    if (!fieldNames.includes('course_id')) {
      certCol.fields.add(new TextField({ name: 'course_id', required: false }))
      changed = true
    }

    if (changed) {
      app.save(certCol)
    }
  } catch (err) {
    console.log('[mig 0221] certificates update error:', err)
  }
})
