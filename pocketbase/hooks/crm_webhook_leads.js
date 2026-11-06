/**
 * Webhook de Leads do CRM
 * Rota: POST /backend/v1/crm/leads
 *
 * 1. Valida payload (nome, e-mail, telefone, origem/campanha opcionais)
 * 2. Grava o lead na coleção crm_leads (idempotente por email + campanha)
 * 3. Dispara e-mail de aviso caso crm_leads_email esteja configurado em app_settings
 * 4. Grava tentativa no log unificado (notification_logs)
 * 5. Responde 200 com resumo em português
 */

routerAdd('POST', '/backend/v1/crm/leads', (e) => {
  let rawBody = {}
  try {
    rawBody = e.requestInfo().body || {}
  } catch (_) {
    rawBody = {}
  }

  const nome = String(rawBody.nome || rawBody.name || rawBody.contact_name || '').trim()
  const email = String(rawBody.email || rawBody.contact_email || '')
    .trim()
    .toLowerCase()
  const telefone = String(rawBody.telefone || rawBody.phone || rawBody.whatsapp || '').trim()
  const cursoInteresse = String(
    rawBody.curso_interesse || rawBody.curso || rawBody.course || '',
  ).trim()
  const origemParam = String(
    rawBody.origem || rawBody.origem_canal || rawBody.source || rawBody.utm_source || 'Outro',
  ).trim()
  const campanha = String(rawBody.campanha || rawBody.campaign || rawBody.utm_campaign || '').trim()
  const notasAdicionais = String(
    rawBody.notas || rawBody.message || rawBody.observacoes || '',
  ).trim()

  // Validação mínima de payload
  if (!email && !telefone && !nome) {
    return e.json(400, {
      sucesso: false,
      mensagem: 'Payload inválido: informe ao menos nome, e-mail ou telefone do lead.',
    })
  }

  // Mapear origem para enum permitido em crm_leads:
  // Meta Ads | Google Ads | Indicação | Orgânico | WhatsApp | Polo Presencial | Outro
  let origemValida = 'Outro'
  const origLower = origemParam.toLowerCase()
  if (
    origLower.includes('meta') ||
    origLower.includes('facebook') ||
    origLower.includes('instagram')
  ) {
    origemValida = 'Meta Ads'
  } else if (origLower.includes('google')) {
    origemValida = 'Google Ads'
  } else if (
    origLower.includes('indica') ||
    origLower.includes('amigo') ||
    origLower.includes('referral')
  ) {
    origemValida = 'Indicação'
  } else if (
    origLower.includes('organico') ||
    origLower.includes('orgânico') ||
    origLower.includes('seo')
  ) {
    origemValida = 'Orgânico'
  } else if (origLower.includes('whats') || origLower.includes('zap') || origLower.includes('wa')) {
    origemValida = 'WhatsApp'
  } else if (
    origLower.includes('presencial') ||
    origLower.includes('polo') ||
    origLower.includes('balcao')
  ) {
    origemValida = 'Polo Presencial'
  }

  const nowIso = new Date().toISOString()
  let leadRecord = null
  let isDuplicate = false

  try {
    // 1. Idempotência: verificar se já existe lead com este e-mail
    if (email) {
      try {
        const filter = "email = '" + email.replace(/'/g, "\\'") + "'"
        const existingLeads = $app.findRecordsByFilter('crm_leads', filter, '-created', 5)
        if (existingLeads && existingLeads.length > 0) {
          if (campanha) {
            // Verificar se já possui nota ou registro com a mesma campanha
            for (let i = 0; i < existingLeads.length; i++) {
              const rec = existingLeads[i]
              const recNotas = String(rec.get('notas') || '')
              if (recNotas.toLowerCase().includes(campanha.toLowerCase())) {
                leadRecord = rec
                isDuplicate = true
                break
              }
            }
          }
          if (!leadRecord && existingLeads.length > 0) {
            // Se já tem cadastro com mesmo e-mail nas últimas 24 horas, considerar duplicata
            const first = existingLeads[0]
            const createdStr = String(first.get('created') || '')
            if (createdStr) {
              const createdDate = new Date(createdStr).getTime()
              const diffHours = (Date.now() - createdDate) / (1000 * 60 * 60)
              if (diffHours < 24) {
                leadRecord = first
                isDuplicate = true
              }
            }
          }
        }
      } catch (findErr) {
        console.warn('[crm_webhook_leads] Aviso ao verificar duplicatas:', findErr)
      }
    }

    if (!isDuplicate) {
      const crmCol = $app.findCollectionByNameOrId('crm_leads')
      const newRec = new Record(crmCol)
      newRec.set('nome', nome || 'Lead Sem Nome')
      if (email) newRec.set('email', email)
      if (telefone) newRec.set('telefone', telefone)
      if (cursoInteresse) newRec.set('curso_interesse', cursoInteresse)
      newRec.set('origem_canal', origemValida)
      newRec.set('status', 'novo')
      newRec.set('score', 60)
      newRec.set('score_tier', 'Morno')
      newRec.set('funnel_stage', 'Captura Webhook')

      const compNotas = []
      if (campanha) compNotas.push('Campanha: ' + campanha)
      if (origemParam && origemParam !== origemValida)
        compNotas.push('Origem detalhada: ' + origemParam)
      if (notasAdicionais) compNotas.push('Notas: ' + notasAdicionais)
      compNotas.push('Recebido via Webhook CRM em ' + nowIso)
      newRec.set('notas', compNotas.join(' | '))

      newRec.set('history', [
        {
          timestamp: nowIso,
          action: 'lead_recebido_webhook',
          description: 'Lead recebido via integração de webhook CRM',
          payload: {
            origem: origemParam,
            campanha: campanha,
            canal: origemValida,
          },
        },
      ])

      $app.save(newRec)
      leadRecord = newRec
    }
  } catch (saveErr) {
    console.error('[crm_webhook_leads] Erro ao gravar lead em crm_leads:', saveErr)
    return e.json(500, {
      sucesso: false,
      mensagem: 'Erro interno ao salvar lead no banco de dados.',
      erro: String(saveErr),
    })
  }

  // 2. Disparo de E-mail de Aviso & Gravação de Log Unificado em notification_logs
  let leadNotificationEmail = ''
  try {
    const settingsRec = $app.findFirstRecordByFilter('app_settings', "key = 'crm_leads_email'")
    if (settingsRec) {
      leadNotificationEmail = String(settingsRec.get('value_text') || '').trim()
    }
  } catch (_) {
    // Tenta fallback para admin_master_email se crm_leads_email não existir
    try {
      const adminRec = $app.findFirstRecordByFilter('app_settings', "key = 'admin_master_email'")
      if (adminRec) {
        leadNotificationEmail = String(adminRec.get('value_text') || '').trim()
      }
    } catch (_) {}
  }

  const maskedEmail = leadNotificationEmail
    ? leadNotificationEmail.replace(/^(.)(.*)(@.*)$/, (_, a, b, c) => a + '***' + c)
    : 'não configurado'

  const leadMasked = email
    ? email.replace(/^(.)(.*)(@.*)$/, (_, a, b, c) => a + '***' + c)
    : telefone
      ? telefone.slice(0, 4) + '****'
      : nome || 'lead'

  // Se não houver e-mail de leads configurado: gravar log unificado como 'skipped'
  if (!leadNotificationEmail) {
    try {
      const notifCol = $app.findCollectionByNameOrId('notification_logs')
      if (notifCol) {
        const notifLog = new Record(notifCol)
        notifLog.set('channel', 'email')
        notifLog.set('event_type', 'lead')
        notifLog.set('status', 'skipped')
        notifLog.set('title', 'Novo Lead recebido via CRM Webhook')
        notifLog.set('recipient_masked', 'nenhum')
        notifLog.set(
          'message_snippet',
          'Aviso ignorado: nenhum "E-mail para leads" configurado na Central de Integrações.',
        )
        notifLog.set('metadata', {
          lead_id: leadRecord ? leadRecord.id : null,
          lead_nome: nome,
          lead_email: email,
          campanha: campanha,
          motivo: 'email_leads_vazio',
        })
        $app.save(notifLog)
      }
    } catch (logErr) {
      console.warn('[crm_webhook_leads] Falha ao gravar log skipped em notification_logs:', logErr)
    }
  } else {
    // E-mail configurado: enviar e-mail pelo mail client
    let emailStatus = 'success'
    let emailErrorMsg = ''
    try {
      const mailClient = $app.newMailClient()
      const mailMsg = new MailerMessage()

      let senderAddr = 'noreply@mudarcurso.com.br'
      try {
        const adminEmail = $app.settings().meta.senderAddress
        if (adminEmail) senderAddr = adminEmail
      } catch (_) {}

      mailMsg.from = { address: senderAddr, name: 'Portal MudarCurso' }
      mailMsg.to = [{ address: leadNotificationEmail, name: 'Equipe Comercial MudarCurso' }]
      mailMsg.subject =
        '🎯 Novo Lead Recebido: ' +
        (nome || 'Lead Webhook') +
        (campanha ? ' [' + campanha + ']' : '')

      const htmlBody =
        '<!DOCTYPE html><html><body style="font-family: sans-serif; background-color: #f7f4fc; padding: 20px; color: #1e1b4b;">' +
        '<div style="max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 16px; padding: 24px; border: 1px solid #ede8f7;">' +
        '<h2 style="color: #6B03ED; margin-top: 0;">🎯 Novo Lead Capturado via Webhook</h2>' +
        '<p>Um novo lead acabou de chegar através da integração do CRM:</p>' +
        '<table style="width: 100%; border-collapse: collapse; margin: 16px 0;">' +
        '<tr><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Nome:</td><td style="padding: 8px; border-bottom: 1px solid #eee;">' +
        (nome || 'Não informado') +
        '</td></tr>' +
        '<tr><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">E-mail:</td><td style="padding: 8px; border-bottom: 1px solid #eee;">' +
        (email || 'Não informado') +
        '</td></tr>' +
        '<tr><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Telefone / WhatsApp:</td><td style="padding: 8px; border-bottom: 1px solid #eee;">' +
        (telefone || 'Não informado') +
        '</td></tr>' +
        '<tr><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Canal / Origem:</td><td style="padding: 8px; border-bottom: 1px solid #eee;">' +
        origemValida +
        (origemParam && origemParam !== origemValida ? ' (' + origemParam + ')' : '') +
        '</td></tr>' +
        '<tr><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Campanha:</td><td style="padding: 8px; border-bottom: 1px solid #eee;">' +
        (campanha || 'Direta / Geral') +
        '</td></tr>' +
        (cursoInteresse
          ? '<tr><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Curso de Interesse:</td><td style="padding: 8px; border-bottom: 1px solid #eee;">' +
            cursoInteresse +
            '</td></tr>'
          : '') +
        (notasAdicionais
          ? '<tr><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Observações:</td><td style="padding: 8px; border-bottom: 1px solid #eee;">' +
            notasAdicionais +
            '</td></tr>'
          : '') +
        '</table>' +
        '<p style="font-size: 13px; color: #6b7280; margin-top: 24px;">Lead registrado no CRM do Portal MudarCurso. Para gerenciar os atendimentos, acesse a Central de Gestão.</p>' +
        '</div></body></html>'

      mailMsg.html = htmlBody
      mailClient.send(mailMsg)
    } catch (sendErr) {
      console.warn('[crm_webhook_leads] Falha ao enviar e-mail de aviso do lead:', sendErr)
      emailStatus = 'error'
      emailErrorMsg = String(sendErr)
    }

    // Gravação no log unificado (notification_logs)
    try {
      const notifCol = $app.findCollectionByNameOrId('notification_logs')
      if (notifCol) {
        const notifLog = new Record(notifCol)
        notifLog.set('channel', 'email')
        notifLog.set('event_type', 'lead')
        notifLog.set('status', emailStatus)
        notifLog.set('title', 'Aviso de Lead recebido via CRM Webhook: ' + (nome || leadMasked))
        notifLog.set('recipient_masked', maskedEmail)
        notifLog.set(
          'message_snippet',
          'Lead ' +
            (nome || leadMasked) +
            ' capturado pela campanha ' +
            (campanha || origemValida) +
            '.',
        )
        if (emailErrorMsg) {
          notifLog.set('error_message', emailErrorMsg)
        }
        notifLog.set('metadata', {
          lead_id: leadRecord ? leadRecord.id : null,
          lead_nome: nome,
          lead_email: email,
          campanha: campanha,
          canal: origemValida,
          destinatario: leadNotificationEmail,
        })
        $app.save(notifLog)
      }
    } catch (logErr) {
      console.warn('[crm_webhook_leads] Falha ao gravar log em notification_logs:', logErr)
    }
  }

  // 3. Resposta 200 detalhada em português
  return e.json(200, {
    sucesso: true,
    mensagem: isDuplicate
      ? 'Lead já existente identificado e mantido com sucesso (idempotente).'
      : 'Lead recebido e cadastrado com sucesso no CRM.',
    lead: {
      id: leadRecord ? leadRecord.id : null,
      nome: nome || 'Lead Sem Nome',
      email: email,
      origem_canal: origemValida,
      campanha: campanha || null,
      duplicata: isDuplicate,
    },
    aviso_email: {
      destinatario_configurado: Boolean(leadNotificationEmail),
      destinatario_mascarado: maskedEmail,
    },
  })
})
