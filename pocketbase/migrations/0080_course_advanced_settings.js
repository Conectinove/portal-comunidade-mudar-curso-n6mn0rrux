migrate(
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('courses')

      // Visual fields
      if (!col.fields.getByName('course_cover')) {
        col.fields.add(new TextField({ name: 'course_cover' }))
      }
      if (!col.fields.getByName('accent_color')) {
        col.fields.add(new TextField({ name: 'accent_color' }))
      }
      if (!col.fields.getByName('font_family')) {
        col.fields.add(new TextField({ name: 'font_family' }))
      }
      if (!col.fields.getByName('page_bg_color')) {
        col.fields.add(new TextField({ name: 'page_bg_color' }))
      }
      if (!col.fields.getByName('page_bg_image')) {
        col.fields.add(new TextField({ name: 'page_bg_image' }))
      }
      if (!col.fields.getByName('page_text_color')) {
        col.fields.add(new TextField({ name: 'page_text_color' }))
      }
      if (!col.fields.getByName('module_title_style')) {
        col.fields.add(new TextField({ name: 'module_title_style' }))
      }
      if (!col.fields.getByName('module_banner_image')) {
        col.fields.add(new TextField({ name: 'module_banner_image' }))
      }

      // Navigation, Layout and Add-ons settings stored in JSON fields or text fields
      if (!col.fields.getByName('navigation_settings')) {
        col.fields.add(new JSONField({ name: 'navigation_settings', maxSize: 524288 }))
      }
      if (!col.fields.getByName('layout_settings')) {
        col.fields.add(new JSONField({ name: 'layout_settings', maxSize: 524288 }))
      }
      if (!col.fields.getByName('addons_settings')) {
        col.fields.add(new JSONField({ name: 'addons_settings', maxSize: 524288 }))
      }

      app.save(col)

      // Atualizar o curso padrão de Informática com defaults sensatos
      try {
        const infoCourse = app.findFirstRecordByData('courses', 'slug', 'domine-informatica')
        if (infoCourse) {
          if (!infoCourse.getString('accent_color')) {
            infoCourse.set('accent_color', '#ec4899')
          }
          if (!infoCourse.getString('font_family')) {
            infoCourse.set('font_family', 'Quicksand')
          }
          if (!infoCourse.getString('module_title_style')) {
            infoCourse.set('module_title_style', 'banner')
          }
          if (!infoCourse.getString('course_cover')) {
            infoCourse.set(
              'course_cover',
              'https://img.usecurling.com/p/1280/720?q=computer%20keyboard%20workspace',
            )
          }
          if (!infoCourse.getString('module_banner_image')) {
            infoCourse.set(
              'module_banner_image',
              'https://img.usecurling.com/p/1200/400?q=abstract%20gradient%20mesh',
            )
          }
          if (!infoCourse.getString('page_bg_color')) {
            infoCourse.set('page_bg_color', '#ffffff')
          }
          if (!infoCourse.getString('page_text_color')) {
            infoCourse.set('page_text_color', '#0f172a')
          }
          infoCourse.set('navigation_settings', {
            progression_mode: 'sequential', // 'free' | 'sequential'
            show_durations: true,
            show_progress_bar: true,
            show_next_module_button: true,
          })
          infoCourse.set('layout_settings', {
            density: 'comfortable', // 'comfortable' | 'compact'
            sections_order: ['continue', 'modules', 'bonus', 'included'],
            show_stats: true,
          })
          infoCourse.set('addons_settings', {
            enable_mindmap: true,
            enable_magiccast: true,
            enable_magicvideo: true,
            enable_polls: true,
            enable_quiz: true,
            enable_certificate: true,
          })
          app.save(infoCourse)
        }
      } catch (seedErr) {
        console.log('Notice: domine-informatica course update in 0080:', seedErr)
      }
    } catch (err) {
      console.log('Migration 0080 error:', err)
      throw err
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('courses')
      const fieldsToRemove = [
        'course_cover',
        'accent_color',
        'font_family',
        'page_bg_color',
        'page_bg_image',
        'page_text_color',
        'module_title_style',
        'module_banner_image',
        'navigation_settings',
        'layout_settings',
        'addons_settings',
      ]
      fieldsToRemove.forEach((f) => {
        try {
          col.fields.removeByName(f)
        } catch (_) {}
      })
      app.save(col)
    } catch (_) {}
  },
)
