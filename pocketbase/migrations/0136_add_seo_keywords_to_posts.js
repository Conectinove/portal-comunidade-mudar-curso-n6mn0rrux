migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('posts')

    if (!col.fields.getByName('keywords')) {
      col.fields.add(new TextField({ name: 'keywords' }))
    }
    if (!col.fields.getByName('meta_title')) {
      col.fields.add(new TextField({ name: 'meta_title' }))
    }
    if (!col.fields.getByName('meta_description')) {
      col.fields.add(new TextField({ name: 'meta_description' }))
    }

    app.save(col)

    // Popular posts existentes com defaults razoáveis
    // seo_title / meta_title default = title
    // seo_description / meta_description default = primeiros 160 chars de subtitle ou content
    try {
      app
        .db()
        .newQuery(`
      UPDATE posts 
      SET 
        seo_title = CASE 
          WHEN (seo_title IS NULL OR seo_title = '') AND (title IS NOT NULL AND title != '') THEN title 
          ELSE seo_title 
        END,
        meta_title = CASE 
          WHEN (meta_title IS NULL OR meta_title = '') AND (title IS NOT NULL AND title != '') THEN title 
          ELSE meta_title 
        END,
        seo_description = CASE 
          WHEN (seo_description IS NULL OR seo_description = '') AND (subtitle IS NOT NULL AND subtitle != '') THEN substr(subtitle, 1, 160)
          WHEN (seo_description IS NULL OR seo_description = '') AND (content IS NOT NULL AND content != '') THEN substr(content, 1, 160)
          ELSE seo_description
        END,
        meta_description = CASE 
          WHEN (meta_description IS NULL OR meta_description = '') AND (subtitle IS NOT NULL AND subtitle != '') THEN substr(subtitle, 1, 160)
          WHEN (meta_description IS NULL OR meta_description = '') AND (content IS NOT NULL AND content != '') THEN substr(content, 1, 160)
          ELSE meta_description
        END,
        og_title = CASE
          WHEN (og_title IS NULL OR og_title = '') AND (title IS NOT NULL AND title != '') THEN title
          ELSE og_title
        END,
        og_description = CASE
          WHEN (og_description IS NULL OR og_description = '') AND (subtitle IS NOT NULL AND subtitle != '') THEN substr(subtitle, 1, 160)
          WHEN (og_description IS NULL OR og_description = '') AND (content IS NOT NULL AND content != '') THEN substr(content, 1, 160)
          ELSE og_description
        END,
        og_image = CASE
          WHEN (og_image IS NULL OR og_image = '') AND (cover_image IS NOT NULL AND cover_image != '') THEN cover_image
          ELSE og_image
        END
      WHERE id IS NOT NULL
    `)
        .execute()
    } catch (err) {
      console.log('Aviso ao popular defaults de SEO nos posts existentes:', err)
    }
  },
  (app) => {
    const col = app.findCollectionByNameOrId('posts')
    const kw = col.fields.getByName('keywords')
    if (kw) col.fields.remove(kw)
    const mt = col.fields.getByName('meta_title')
    if (mt) col.fields.remove(mt)
    const md = col.fields.getByName('meta_description')
    if (md) col.fields.remove(md)
    app.save(col)
  },
)
