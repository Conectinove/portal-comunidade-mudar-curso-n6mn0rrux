// pocketbase/hooks/mudar_import_and_review.js
// Hook de Importação e Revisão do Método MUDAR
// Cada callback do routerAdd é 100% auto-contido para compatibilidade com o pool JSVM do PocketBase.

// 1. DRY-RUN
routerAdd('POST', '/backend/v1/mudar-import/dry-run', function (e) {
  var authRecord = e.auth
  if (!authRecord) {
    return e.forbiddenError('Acesso restrito ao administrador mestre (admin_master).')
  }
  var role = authRecord.getString('role')
  var email = authRecord.getString('email')
  if (role !== 'admin_master' && email !== 'ronaldoconectinove@gmail.com') {
    return e.forbiddenError('Acesso restrito ao administrador mestre (admin_master).')
  }

  function slugify(text) {
    if (!text) return ''
    return text
      .toString()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '')
  }

  function parseCsvLines(csvText) {
    if (!csvText || typeof csvText !== 'string') return []
    var text = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
    var lines = text.split('\n')
    var result = []
    if (lines.length === 0) return result

    var firstLine = lines[0]
    var sep = ','
    var commaCount = (firstLine.match(/,/g) || []).length
    var semiCount = (firstLine.match(/;/g) || []).length
    if (semiCount > commaCount) sep = ';'

    function parseLine(line) {
      var values = []
      var cur = ''
      var inQuotes = false
      for (var i = 0; i < line.length; i++) {
        var ch = line.charAt(i)
        if (ch === '"') {
          if (inQuotes && i + 1 < line.length && line.charAt(i + 1) === '"') {
            cur += '"'
            i++
          } else {
            inQuotes = !inQuotes
          }
        } else if (ch === sep && !inQuotes) {
          values.push(cur.trim())
          cur = ''
        } else {
          cur += ch
        }
      }
      values.push(cur.trim())
      return values
    }

    var headers = parseLine(lines[0]).map(function (h) {
      return h
        .toLowerCase()
        .replace(/["\s_-]+/g, '_')
        .trim()
    })

    for (var i = 1; i < lines.length; i++) {
      var raw = lines[i].trim()
      if (!raw) continue
      var cols = parseLine(raw)
      var row = {}
      for (var j = 0; j < headers.length; j++) {
        row[headers[j]] = cols[j] || ''
      }
      result.push(row)
    }
    return result
  }

  var body = e.requestInfo().body || {}
  var jsonPayload = body.courses_json || body.json_data || null
  var csvPayload = body.activities_csv || body.csv_data || null

  // Diagnóstico das coleções MUDAR
  var cols = [
    'learning_paths',
    'learning_stages',
    'activities',
    'activity_submissions',
    'activity_events',
  ]
  var collectionsStatus = {}
  var allColsReady = true
  for (var c = 0; c < cols.length; c++) {
    var cName = cols[c]
    var exists = false
    try {
      var colRec = $app.findCollectionByNameOrId(cName)
      if (colRec && colRec.id) exists = true
    } catch (_) {
      exists = false
    }
    collectionsStatus[cName] = exists
    if (!exists) allColsReady = false
  }

  // Parse cursos
  var rawCourses = []
  if (jsonPayload) {
    if (typeof jsonPayload === 'string') {
      try {
        var parsed = JSON.parse(jsonPayload)
        if (Array.isArray(parsed)) rawCourses = parsed
        else if (Array.isArray(parsed.courses)) rawCourses = parsed.courses
        else if (Array.isArray(parsed.cursos)) rawCourses = parsed.cursos
        else if (Array.isArray(parsed.data)) rawCourses = parsed.data
      } catch (err) {
        return e.badRequestError('JSON de cursos inválido: ' + String(err))
      }
    } else if (Array.isArray(jsonPayload)) {
      rawCourses = jsonPayload
    } else if (Array.isArray(jsonPayload.courses)) {
      rawCourses = jsonPayload.courses
    } else if (Array.isArray(jsonPayload.cursos)) {
      rawCourses = jsonPayload.cursos
    }
  }

  // Parse atividades CSV
  var rawActivities = []
  if (csvPayload && typeof csvPayload === 'string') {
    rawActivities = parseCsvLines(csvPayload)
  }

  // Buscar todos os cursos existentes
  var existingCourses = []
  try {
    existingCourses = $app.findRecordsByFilter('courses', 'id != ""', 'title', 500, 0)
  } catch (err) {
    return e.badRequestError('Erro ao buscar cursos existentes: ' + String(err))
  }

  var coursesByExtKey = {}
  var coursesByTitleNorm = {}
  var coursesBySlug = {}
  var coursesById = {}

  for (var i = 0; i < existingCourses.length; i++) {
    var crs = existingCourses[i]
    var cid = crs.id
    coursesById[cid] = crs
    var extKey = crs.getString('external_source_key') || ''
    if (extKey) coursesByExtKey[extKey.toLowerCase().trim()] = crs
    var cTitle = crs.getString('title') || ''
    var titleNorm = slugify(cTitle)
    if (titleNorm) coursesByTitleNorm[titleNorm] = crs
    var cSlug = crs.getString('slug') || ''
    if (cSlug) coursesBySlug[cSlug.toLowerCase().trim()] = crs
  }

  // Análise dos cursos
  var totalCoursesReceived = rawCourses.length
  var matchedCourses = []
  var newCourses = []
  var ambiguousCourses = []
  var conflicts = []
  var seenInBatch = {}

  for (var i = 0; i < rawCourses.length; i++) {
    var item = rawCourses[i]
    var idCatalogo = String(
      item.id || item.id_catalogo || item.codigo || item.external_id || i + 1,
    ).trim()
    var expectedKey = ('mudarcurso-catalogo-' + idCatalogo).toLowerCase()
    var title = String(item.title || item.titulo || item.nome || '').trim()
    var normTitle = slugify(title)
    var itemSlug = slugify(item.slug || title)
    var price =
      typeof item.price === 'number' ? item.price : parseFloat(item.preco || item.price || 0) || 0
    var duration =
      parseInt(
        item.course_duration_hours ||
          item.duration_hours ||
          item.carga_horaria ||
          item.duracao_horas ||
          item.duracao ||
          0,
        10,
      ) || 0

    if (!title) {
      ambiguousCourses.push({
        index: i,
        id_catalogo: idCatalogo,
        reason: 'Curso sem título definido no pacote.',
      })
      continue
    }

    if (seenInBatch[expectedKey]) {
      ambiguousCourses.push({
        index: i,
        id_catalogo: idCatalogo,
        title: title,
        reason: 'ID ou código duplicado dentro do próprio arquivo recebido (' + idCatalogo + ').',
      })
      continue
    }
    seenInBatch[expectedKey] = true

    var matched = null
    var matchMethod = ''

    if (coursesByExtKey[expectedKey]) {
      matched = coursesByExtKey[expectedKey]
      matchMethod = 'external_source_key'
    } else if (coursesById[idCatalogo]) {
      matched = coursesById[idCatalogo]
      matchMethod = 'direct_id'
    } else if (normTitle && coursesByTitleNorm[normTitle]) {
      matched = coursesByTitleNorm[normTitle]
      matchMethod = 'title_slug'
    } else if (itemSlug && coursesBySlug[itemSlug]) {
      matched = coursesBySlug[itemSlug]
      matchMethod = 'slug'
    }

    if (matched) {
      var existingPrice = matched.getFloat('price') || 0
      var existingDuration = matched.getInt('course_duration_hours') || 0

      var hasConflict = false
      var conflictDetails = []

      if (price > 0 && Math.abs(price - existingPrice) > 0.01) {
        hasConflict = true
        conflictDetails.push(
          'Preço no pacote (R$ ' +
            price.toFixed(2) +
            ') difere do catálogo atual (R$ ' +
            existingPrice.toFixed(2) +
            '). Não será alterado.',
        )
      }

      if (duration > 0 && duration !== existingDuration) {
        conflictDetails.push(
          'Carga horária no pacote (' +
            duration +
            'h) difere do atual (' +
            existingDuration +
            'h).',
        )
      }

      var matchInfo = {
        id_catalogo: idCatalogo,
        title: title,
        matched_course_id: matched.id,
        matched_course_title: matched.getString('title'),
        match_method: matchMethod,
        existing_price: existingPrice,
        package_price: price,
        conflicts: conflictDetails,
      }
      matchedCourses.push(matchInfo)
      if (hasConflict) {
        conflicts.push({
          id_catalogo: idCatalogo,
          title: title,
          type: 'price_conflict',
          details: conflictDetails.join(' | '),
        })
      }
    } else {
      newCourses.push({
        id_catalogo: idCatalogo,
        title: title,
        slug: itemSlug || 'curso-' + idCatalogo,
        category: item.category || item.categoria || 'Geral',
        price: price,
        duration_hours: duration,
        status: 'draft',
        source_key: expectedKey,
      })
    }
  }

  // Análise das atividades
  var totalActivitiesReceived = rawActivities.length
  var newActivitiesCount = 0
  var existingActivitiesCount = 0
  var activitiesSample = []
  var invalidActivities = []

  var existingActivitiesMap = {}
  try {
    var actList = $app.findRecordsByFilter('activities', 'id != ""', '-created', 1000, 0)
    for (var a = 0; a < actList.length; a++) {
      var actRec = actList[a]
      var aCourse = actRec.getString('course')
      var aExtKey = actRec.getString('external_activity_key')
      if (aCourse && aExtKey) {
        existingActivitiesMap[aCourse + '::' + aExtKey.toLowerCase()] = true
      }
    }
  } catch (_) {}

  for (var j = 0; j < rawActivities.length; j++) {
    var act = rawActivities[j]
    var actKey = String(
      act.id_atividade || act.codigo || act.id || act.external_activity_key || j + 1,
    ).trim()
    var actCourseRef = String(
      act.curso_id || act.id_catalogo || act.course_id || act.curso || '',
    ).trim()
    var actType = String(act.tipo || act.type || 'pratica')
      .toLowerCase()
      .trim()
    var actTitle = String(act.titulo || act.title || '').trim()

    if (actType !== 'teorica' && actType !== 'pratica' && actType !== 'portfolio') {
      actType = 'pratica'
    }

    if (!actTitle) {
      invalidActivities.push({ index: j, reason: 'Atividade sem título na linha ' + (j + 2) })
      continue
    }

    var targetCourseId = null
    var expectedKeyFromRef = ('mudarcurso-catalogo-' + actCourseRef).toLowerCase()
    if (coursesByExtKey[expectedKeyFromRef]) {
      targetCourseId = coursesByExtKey[expectedKeyFromRef].id
    } else if (coursesById[actCourseRef]) {
      targetCourseId = coursesById[actCourseRef].id
    } else {
      for (var m = 0; m < matchedCourses.length; m++) {
        if (matchedCourses[m].id_catalogo === actCourseRef) {
          targetCourseId = matchedCourses[m].matched_course_id
          break
        }
      }
    }

    var isExisting = false
    if (targetCourseId && existingActivitiesMap[targetCourseId + '::' + actKey.toLowerCase()]) {
      isExisting = true
      existingActivitiesCount++
    } else {
      newActivitiesCount++
    }

    if (activitiesSample.length < 5) {
      activitiesSample.push({
        activity_key: actKey,
        course_ref: actCourseRef,
        title: actTitle,
        type: actType,
        is_already_in_db: isExisting,
        target_course_id: targetCourseId,
      })
    }
  }

  return e.json(200, {
    success: true,
    diagnostics: {
      collections_ready: allColsReady,
      collections: collectionsStatus,
    },
    courses_summary: {
      total_received: totalCoursesReceived,
      matched_count: matchedCourses.length,
      new_count: newCourses.length,
      ambiguous_count: ambiguousCourses.length,
      conflicts_count: conflicts.length,
    },
    activities_summary: {
      total_received: totalActivitiesReceived,
      new_count: newActivitiesCount,
      existing_count: existingActivitiesCount,
      invalid_count: invalidActivities.length,
    },
    matched_courses_sample: matchedCourses.slice(0, 10),
    new_courses_sample: newCourses.slice(0, 10),
    conflicts_sample: conflicts.slice(0, 10),
    ambiguous_sample: ambiguousCourses.slice(0, 10),
    activities_sample: activitiesSample,
    can_execute: allColsReady && (totalCoursesReceived > 0 || totalActivitiesReceived > 0),
  })
})

// 2. EXECUTE
routerAdd('POST', '/backend/v1/mudar-import/execute', function (e) {
  var authUser = e.auth
  if (!authUser) {
    return e.forbiddenError('Acesso restrito ao administrador mestre (admin_master).')
  }
  var role = authUser.getString('role')
  var email = authUser.getString('email')
  if (role !== 'admin_master' && email !== 'ronaldoconectinove@gmail.com') {
    return e.forbiddenError('Acesso restrito ao administrador mestre (admin_master).')
  }

  function slugify(text) {
    if (!text) return ''
    return text
      .toString()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '')
  }

  function parseCsvLines(csvText) {
    if (!csvText || typeof csvText !== 'string') return []
    var text = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
    var lines = text.split('\n')
    var result = []
    if (lines.length === 0) return result

    var firstLine = lines[0]
    var sep = ','
    var commaCount = (firstLine.match(/,/g) || []).length
    var semiCount = (firstLine.match(/;/g) || []).length
    if (semiCount > commaCount) sep = ';'

    function parseLine(line) {
      var values = []
      var cur = ''
      var inQuotes = false
      for (var i = 0; i < line.length; i++) {
        var ch = line.charAt(i)
        if (ch === '"') {
          if (inQuotes && i + 1 < line.length && line.charAt(i + 1) === '"') {
            cur += '"'
            i++
          } else {
            inQuotes = !inQuotes
          }
        } else if (ch === sep && !inQuotes) {
          values.push(cur.trim())
          cur = ''
        } else {
          cur += ch
        }
      }
      values.push(cur.trim())
      return values
    }

    var headers = parseLine(lines[0]).map(function (h) {
      return h
        .toLowerCase()
        .replace(/["\s_-]+/g, '_')
        .trim()
    })

    for (var i = 1; i < lines.length; i++) {
      var raw = lines[i].trim()
      if (!raw) continue
      var cols = parseLine(raw)
      var row = {}
      for (var j = 0; j < headers.length; j++) {
        row[headers[j]] = cols[j] || ''
      }
      result.push(row)
    }
    return result
  }

  function loadAuditHistory() {
    try {
      var record = $app.findFirstRecordByData('app_settings', 'key', 'mudar_import_audits_history')
      if (record) {
        var jsonText = record.getString('value_text') || '[]'
        return JSON.parse(jsonText)
      }
    } catch (_) {}
    return []
  }

  function saveAuditHistory(historyArray) {
    var historyJson = JSON.stringify(historyArray)
    var record = null
    try {
      record = $app.findFirstRecordByData('app_settings', 'key', 'mudar_import_audits_history')
    } catch (_) {}

    var col = $app.findCollectionByNameOrId('app_settings')
    if (record) {
      record.set('value_text', historyJson)
      record.set(
        'description',
        'Histórico de importações do Método MUDAR (' + historyArray.length + ' registros)',
      )
      $app.save(record)
    } else {
      var newRec = new Record(col)
      newRec.set('key', 'mudar_import_audits_history')
      newRec.set('value_text', historyJson)
      newRec.set('value_bool', true)
      newRec.set(
        'description',
        'Histórico de importações do Método MUDAR (' + historyArray.length + ' registros)',
      )
      $app.save(newRec)
    }
  }

  var authorEmail = authUser.getString('email') || 'admin_master'
  var authorId = authUser.id

  var body = e.requestInfo().body || {}
  var jsonPayload = body.courses_json || body.json_data || null
  var csvPayload = body.activities_csv || body.csv_data || null

  var rawCourses = []
  if (jsonPayload) {
    if (typeof jsonPayload === 'string') {
      try {
        var parsed = JSON.parse(jsonPayload)
        if (Array.isArray(parsed)) rawCourses = parsed
        else if (Array.isArray(parsed.courses)) rawCourses = parsed.courses
        else if (Array.isArray(parsed.cursos)) rawCourses = parsed.cursos
        else if (Array.isArray(parsed.data)) rawCourses = parsed.data
      } catch (err) {
        return e.badRequestError('JSON inválido: ' + String(err))
      }
    } else if (Array.isArray(jsonPayload)) {
      rawCourses = jsonPayload
    } else if (Array.isArray(jsonPayload.courses)) {
      rawCourses = jsonPayload.courses
    } else if (Array.isArray(jsonPayload.cursos)) {
      rawCourses = jsonPayload.cursos
    }
  }

  var rawActivities = []
  if (csvPayload && typeof csvPayload === 'string') {
    rawActivities = parseCsvLines(csvPayload)
  }

  if (rawCourses.length === 0 && rawActivities.length === 0) {
    return e.badRequestError('Nenhum dado de cursos ou atividades fornecido para importação.')
  }

  var backupRecords = []
  var existingCourses = []
  try {
    existingCourses = $app.findRecordsByFilter('courses', 'id != ""', 'title', 500, 0)
  } catch (err) {
    return e.badRequestError('Erro ao buscar cursos: ' + String(err))
  }

  var coursesByExtKey = {}
  var coursesByTitleNorm = {}
  var coursesBySlug = {}
  var coursesById = {}

  for (var i = 0; i < existingCourses.length; i++) {
    var crs = existingCourses[i]
    var cid = crs.id
    coursesById[cid] = crs
    var extKey = crs.getString('external_source_key') || ''
    if (extKey) coursesByExtKey[extKey.toLowerCase().trim()] = crs
    var cTitle = crs.getString('title') || ''
    var titleNorm = slugify(cTitle)
    if (titleNorm) coursesByTitleNorm[titleNorm] = crs
    var cSlug = crs.getString('slug') || ''
    if (cSlug) coursesBySlug[cSlug.toLowerCase().trim()] = crs
  }

  var coursesCol = $app.findCollectionByNameOrId('courses')
  var activitiesCol = $app.findCollectionByNameOrId('activities')

  var mappingCatalogToCourseId = {}
  var coursesCreatedCount = 0
  var coursesLinkedCount = 0
  var activitiesCreatedCount = 0
  var activitiesSkippedCount = 0
  var errors = []

  // Importação de cursos (IDEMPOTENTE)
  for (var i = 0; i < rawCourses.length; i++) {
    var item = rawCourses[i]
    var idCatalogo = String(
      item.id || item.id_catalogo || item.codigo || item.external_id || i + 1,
    ).trim()
    var expectedKey = ('mudarcurso-catalogo-' + idCatalogo).toLowerCase()
    var title = String(item.title || item.titulo || item.nome || '').trim()
    if (!title) {
      errors.push('Curso índice ' + i + ' ignorado: sem título.')
      continue
    }

    var normTitle = slugify(title)
    var itemSlug = slugify(item.slug || title)

    var matched = null
    if (coursesByExtKey[expectedKey]) {
      matched = coursesByExtKey[expectedKey]
    } else if (coursesById[idCatalogo]) {
      matched = coursesById[idCatalogo]
    } else if (normTitle && coursesByTitleNorm[normTitle]) {
      matched = coursesByTitleNorm[normTitle]
    } else if (itemSlug && coursesBySlug[itemSlug]) {
      matched = coursesBySlug[itemSlug]
    }

    if (matched) {
      // VINCULAÇÃO IDEMPOTENTE: NUNCA altera preço, matrículas, etc.
      mappingCatalogToCourseId[idCatalogo] = matched.id
      coursesLinkedCount++

      var currentExtKey = matched.getString('external_source_key') || ''
      if (!currentExtKey) {
        backupRecords.push({
          type: 'course_link_backup',
          id: matched.id,
          title: matched.getString('title'),
          previous_external_key: currentExtKey,
        })
        try {
          matched.set('external_source_key', expectedKey)
          $app.save(matched)
        } catch (linkErr) {
          console.warn('Aviso ao atualizar external_source_key:', linkErr)
        }
      }
    } else {
      // NOVO CURSO: Criado como RASCUNHO (is_published = false)
      try {
        var newCourseRec = new Record(coursesCol)
        newCourseRec.set('title', title)
        newCourseRec.set('description', item.description || item.descricao || '')
        newCourseRec.set(
          'slug',
          itemSlug || 'curso-' + idCatalogo + '-' + Math.floor(Math.random() * 1000),
        )
        newCourseRec.set('category', item.category || item.categoria || '')
        newCourseRec.set('accent_color', item.accent_color || '#8b5cf6')
        newCourseRec.set('font_family', item.font_family || 'Inter')
        newCourseRec.set('is_published', false) // RASCUNHO
        newCourseRec.set('active', true)
        newCourseRec.set(
          'price',
          typeof item.price === 'number'
            ? item.price
            : parseFloat(item.preco || item.price || 0) || 0,
        )
        newCourseRec.set(
          'course_duration_hours',
          parseInt(
            item.course_duration_hours || item.duration_hours || item.carga_horaria || 0,
            10,
          ) || 0,
        )
        newCourseRec.set('external_source_key', expectedKey)

        $app.save(newCourseRec)

        mappingCatalogToCourseId[idCatalogo] = newCourseRec.id
        coursesByExtKey[expectedKey] = newCourseRec
        coursesById[newCourseRec.id] = newCourseRec
        coursesCreatedCount++

        backupRecords.push({
          type: 'course_created',
          id: newCourseRec.id,
          title: title,
          key: expectedKey,
        })
      } catch (createErr) {
        errors.push('Falha ao criar curso "' + title + '": ' + String(createErr))
      }
    }
  }

  // Mapa de atividades existentes para idempotência estrita
  var existingActivitiesMap = {}
  try {
    var actList = $app.findRecordsByFilter('activities', 'id != ""', '-created', 2000, 0)
    for (var a = 0; a < actList.length; a++) {
      var actRec = actList[a]
      var aCourse = actRec.getString('course')
      var aExtKey = actRec.getString('external_activity_key')
      if (aCourse && aExtKey) {
        existingActivitiesMap[aCourse + '::' + aExtKey.toLowerCase()] = actRec.id
      }
    }
  } catch (_) {}

  // Importação de atividades (IDEMPOTENTE e SEMPRE DRAFT)
  for (var j = 0; j < rawActivities.length; j++) {
    var act = rawActivities[j]
    var actKey = String(
      act.id_atividade || act.codigo || act.id || act.external_activity_key || j + 1,
    ).trim()
    var actCourseRef = String(
      act.curso_id || act.id_catalogo || act.course_id || act.curso || '',
    ).trim()
    var actType = String(act.tipo || act.type || 'pratica')
      .toLowerCase()
      .trim()
    var actTitle = String(act.titulo || act.title || '').trim()

    if (actType !== 'teorica' && actType !== 'pratica' && actType !== 'portfolio') {
      actType = 'pratica'
    }

    if (!actTitle) continue

    var targetCourseId = mappingCatalogToCourseId[actCourseRef] || null
    if (!targetCourseId) {
      var expectedKeyFromRef = ('mudarcurso-catalogo-' + actCourseRef).toLowerCase()
      if (coursesByExtKey[expectedKeyFromRef]) {
        targetCourseId = coursesByExtKey[expectedKeyFromRef].id
      } else if (coursesById[actCourseRef]) {
        targetCourseId = coursesById[actCourseRef].id
      }
    }

    if (!targetCourseId) {
      errors.push(
        'Atividade "' +
          actTitle +
          '" ignorada: curso de referência "' +
          actCourseRef +
          '" não localizado.',
      )
      continue
    }

    var uniqueKey = targetCourseId + '::' + actKey.toLowerCase()
    if (existingActivitiesMap[uniqueKey]) {
      activitiesSkippedCount++
      continue
    }

    try {
      var newActRec = new Record(activitiesCol)
      newActRec.set('course', targetCourseId)
      newActRec.set('external_activity_key', actKey)
      newActRec.set('type', actType)
      newActRec.set('title', actTitle)
      newActRec.set('instructions', act.instrucoes || act.instructions || '')
      newActRec.set('evidencia_esperada', act.evidencia_esperada || act.evidencia || '')
      newActRec.set('rubrica', act.rubrica || '')
      newActRec.set('status', 'draft') // SEMPRE DRAFT
      newActRec.set('weight_percent', parseFloat(act.peso || act.weight_percent || 0) || 0)
      newActRec.set(
        'min_score_percent',
        parseFloat(act.nota_minima || act.min_score_percent || 70) || 70,
      )
      newActRec.set(
        'mandatory',
        act.obrigatoria === 'true' || act.obrigatoria === '1' || act.mandatory === true,
      )
      newActRec.set('allow_resubmit', true)
      newActRec.set('assessment_method', act.avaliacao || act.assessment_method || 'rubrica')

      $app.save(newActRec)

      existingActivitiesMap[uniqueKey] = newActRec.id
      activitiesCreatedCount++

      backupRecords.push({
        type: 'activity_created',
        id: newActRec.id,
        course_id: targetCourseId,
        key: actKey,
      })
    } catch (actErr) {
      errors.push('Erro ao salvar atividade "' + actTitle + '": ' + String(actErr))
    }
  }

  var executionEndTime = new Date().toISOString()

  var auditItem = {
    id: 'audit_' + new Date().getTime(),
    executed_at: executionEndTime,
    author_email: authorEmail,
    author_id: authorId,
    courses_received: rawCourses.length,
    courses_created: coursesCreatedCount,
    courses_linked: coursesLinkedCount,
    activities_received: rawActivities.length,
    activities_created: activitiesCreatedCount,
    activities_skipped: activitiesSkippedCount,
    errors_count: errors.length,
    errors: errors.slice(0, 50),
    backup_summary: {
      total_actions: backupRecords.length,
      sample: backupRecords.slice(0, 10),
    },
  }

  var currentHistory = loadAuditHistory()
  currentHistory.unshift(auditItem)
  if (currentHistory.length > 50) {
    currentHistory = currentHistory.slice(0, 50)
  }
  saveAuditHistory(currentHistory)

  return e.json(200, {
    success: true,
    message: 'Importação MUDAR executada com sucesso!',
    report: auditItem,
  })
})

// 3. HISTORY + CSV EXPORT
routerAdd('GET', '/backend/v1/mudar-import/history', function (e) {
  var authRecord = e.auth
  if (!authRecord) {
    return e.forbiddenError('Acesso restrito ao administrador mestre (admin_master).')
  }
  var role = authRecord.getString('role')
  var email = authRecord.getString('email')
  if (role !== 'admin_master' && email !== 'ronaldoconectinove@gmail.com') {
    return e.forbiddenError('Acesso restrito ao administrador mestre (admin_master).')
  }

  function loadAuditHistory() {
    try {
      var record = $app.findFirstRecordByData('app_settings', 'key', 'mudar_import_audits_history')
      if (record) {
        var jsonText = record.getString('value_text') || '[]'
        return JSON.parse(jsonText)
      }
    } catch (_) {}
    return []
  }

  var format = (e.requestInfo().query.format || '').toLowerCase().trim()
  var history = loadAuditHistory()

  if (format === 'csv') {
    var csvRows = [
      'id,executed_at,author_email,courses_received,courses_created,courses_linked,activities_received,activities_created,activities_skipped,errors_count',
    ]

    for (var i = 0; i < history.length; i++) {
      var h = history[i]
      var line = [
        '"' + (h.id || '') + '"',
        '"' + (h.executed_at || '') + '"',
        '"' + (h.author_email || '') + '"',
        h.courses_received || 0,
        h.courses_created || 0,
        h.courses_linked || 0,
        h.activities_received || 0,
        h.activities_created || 0,
        h.activities_skipped || 0,
        h.errors_count || 0,
      ].join(',')
      csvRows.push(line)
    }

    var csvOutput = csvRows.join('\r\n')
    e.response.header().set('Content-Type', 'text/csv; charset=utf-8')
    e.response
      .header()
      .set('Content-Disposition', 'attachment; filename="historico_importacao_mudar.csv"')
    return e.string(200, csvOutput)
  }

  return e.json(200, {
    success: true,
    total: history.length,
    history: history,
  })
})
