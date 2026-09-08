// Hook para atualizar etapas com versionamento automático de templates
// Cria nova versão em onboarding_step_versions caso título, descrição, peso ou mensagem tenham mudado
routerAdd(
  'POST',
  '/backend/v1/onboarding/steps/save',
  (e) => {
    const authRecord = e.auth
    if (!authRecord || authRecord.getString('role') !== 'admin') {
      return e.forbiddenError('Apenas administradores podem atualizar etapas de onboarding.')
    }

    const body = e.requestInfo().body || {}
    const stepId = (body.id || body.step_id || '').toString().trim()

    if (!stepId) {
      return e.badRequestError('ID da etapa é obrigatório.')
    }

    let stepRec = null
    try {
      stepRec = $app.findRecordById('onboarding_steps', stepId)
    } catch (_) {
      return e.notFoundError('Etapa não encontrada.')
    }

    const oldTitle = stepRec.getString('title')
    const oldDesc = stepRec.getString('description')
    const oldWeight = stepRec.getInt('weight')
    const oldPercentage = stepRec.getFloat('weight_percentage')
    const oldMsg = stepRec.getString('message_template')
    const oldVer = stepRec.getInt('current_version') || 1

    const newTitle = body.title !== undefined ? String(body.title).trim() : oldTitle
    const newDesc = body.description !== undefined ? String(body.description).trim() : oldDesc
    const newWeight = body.weight !== undefined ? Number(body.weight) : oldWeight
    const newPercentage =
      body.weight_percentage !== undefined ? Number(body.weight_percentage) : oldPercentage
    const newMsg =
      body.message_template !== undefined ? String(body.message_template).trim() : oldMsg
    const note = (body.change_note || 'Atualização manual no painel de templates').toString().trim()

    const chWhatsapp =
      body.channel_whatsapp !== undefined
        ? Boolean(body.channel_whatsapp)
        : stepRec.getBool('channel_whatsapp')
    const chEmail =
      body.channel_email !== undefined
        ? Boolean(body.channel_email)
        : stepRec.getBool('channel_email')
    const chSite =
      body.channel_site !== undefined ? Boolean(body.channel_site) : stepRec.getBool('channel_site')

    const hasSubstantiveChanges =
      newTitle !== oldTitle ||
      newDesc !== oldDesc ||
      newWeight !== oldWeight ||
      newPercentage !== oldPercentage ||
      newMsg !== oldMsg

    let nextVersion = oldVer
    if (hasSubstantiveChanges) {
      nextVersion = oldVer + 1
    }

    stepRec.set('title', newTitle)
    stepRec.set('description', newDesc)
    stepRec.set('weight', newWeight)
    stepRec.set('weight_percentage', newPercentage)
    stepRec.set('message_template', newMsg)
    stepRec.set('channel_whatsapp', chWhatsapp)
    stepRec.set('channel_email', chEmail)
    stepRec.set('channel_site', chSite)
    stepRec.set('current_version', nextVersion)

    $app.save(stepRec)

    // Se houve alteração relevante, cria nova versão no histórico auditável
    if (hasSubstantiveChanges) {
      const versionsCol = $app.findCollectionByNameOrId('onboarding_step_versions')
      const vRec = new Record(versionsCol)
      vRec.set('step', stepRec.id)
      vRec.set('version_number', nextVersion)
      vRec.set('title', newTitle)
      vRec.set('description', newDesc)
      vRec.set('weight', newWeight)
      vRec.set('weight_percentage', newPercentage)
      vRec.set('message_template', newMsg)
      vRec.set('channel_whatsapp', chWhatsapp)
      vRec.set('channel_email', chEmail)
      vRec.set('channel_site', chSite)
      vRec.set('change_note', note)
      $app.save(vRec)
    }

    return e.json(200, {
      success: true,
      step: stepRec,
      new_version_created: hasSubstantiveChanges,
      current_version: nextVersion,
    })
  },
  $apis.requireAuth(),
)
