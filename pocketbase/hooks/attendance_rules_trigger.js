// pocketbase/hooks/attendance_rules_trigger.js
// Execução e gatilhos automáticos para a Régua de Atendimento da MudarCurso

// Hook disparado após criação de lead na newsletter / popup
onRecordAfterCreateSuccess((e) => {
  try {
    const rec = e.record
    const nome = rec.getString('name') || 'Visitante'
    const email = rec.getString('email') || ''
    const whatsapp = rec.getString('whatsapp') || ''
    const area = rec.getString('area_interesse') || ''

    let rules = []
    try {
      if (area) {
        rules = $app.findRecordsByFilter(
          'attendance_rules',
          "ativo = true && gatilho_tipo = 'lead_captado' && segmento_alvo ~ '" + area + "'",
          '-created',
          5,
          0,
        )
      }
      if (!rules || rules.length === 0) {
        rules = $app.findRecordsByFilter(
          'attendance_rules',
          "ativo = true && gatilho_tipo = 'lead_captado'",
          '-created',
          5,
          0,
        )
      }
    } catch (_) {}

    if (rules && rules.length > 0) {
      for (const rule of rules) {
        const etapas = rule.get('etapas') || []
        if (!Array.isArray(etapas) || etapas.length === 0) continue

        for (const etapa of etapas) {
          if ((etapa.delay_minutos || 0) === 0) {
            const canal = etapa.canal || 'whatsapp'
            const textoCustomizado = (etapa.texto || '').replace(/{nome}/g, nome)
            let dispatchedOk = false
            let providerResponse = {}

            if (canal === 'email' && email && email.indexOf('@') !== -1) {
              try {
                const mail = new MailerMessage()
                mail.from = {
                  address: 'atendimento@mudarcurso.com.br',
                  name: 'Comunidade MudarCurso',
                }
                mail.to = [{ address: email, name: nome }]
                mail.subject = etapa.titulo || 'Mensagem da MudarCurso'
                mail.html =
                  '<div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e1b4b; background-color: #faf5ff; border-radius: 16px; border: 1px solid #e9d5ff;">' +
                  '<div style="text-align: center; margin-bottom: 20px;">' +
                  '<h2 style="color: #6b21a8; margin: 0; font-size: 22px;">Comunidade MudarCurso</h2>' +
                  '<p style="color: #7e22ce; font-size: 13px; margin-top: 4px;">' +
                  rule.getString('nome') +
                  '</p></div>' +
                  '<div style="background: #ffffff; padding: 20px; border-radius: 12px; border: 1px solid #f3e8ff;">' +
                  '<p style="font-size: 15px; line-height: 1.6; white-space: pre-wrap;">' +
                  textoCustomizado +
                  '</p>' +
                  (etapa.cta_texto
                    ? '<div style="text-align: center; margin: 24px 0 10px;"><a href="https://www.mudarcurso.com.br" style="background: linear-gradient(135deg, #8b5cf6, #6d28d9); color: #ffffff; font-weight: bold; text-decoration: none; padding: 12px 26px; border-radius: 9999px; display: inline-block; font-size: 14px;">' +
                      etapa.cta_texto +
                      '</a></div>'
                    : '') +
                  '</div></div>'

                $app.newMailClient().send(mail)
                dispatchedOk = true
                providerResponse = { provider: 'pocketbase_mail', status: 'sent' }
              } catch (mailErr) {
                providerResponse = { error: String(mailErr) }
              }
            }

            if (canal === 'whatsapp' && whatsapp) {
              try {
                const waCol = $app.findCollectionByNameOrId('whatsapp_messages')
                const waRecord = new Record(waCol, {
                  provider: 'suri_ai',
                  direction: 'outbound',
                  sender: 'sistema-regua',
                  recipient: whatsapp,
                  text: textoCustomizado,
                  channel: 'regua_atendimento',
                  event_type: 'regua_etapa_' + (etapa.ordem || 1),
                  status: 'queued',
                  raw_payload: {
                    regua_id: rule.id,
                    regua_nome: rule.getString('nome'),
                    etapa_ordem: etapa.ordem,
                    etapa_titulo: etapa.titulo,
                    nome_destinatario: nome,
                    telefone_destinatario: whatsapp,
                  },
                })
                $app.save(waRecord)
                dispatchedOk = true
                providerResponse = {
                  provider: 'suri_ai_queue',
                  status: 'queued',
                  message_id: waRecord.id,
                }
              } catch (_) {}
            }

            try {
              const logsCol = $app.findCollectionByNameOrId('attendance_rule_logs')
              const logRec = new Record(logsCol, {
                regua: rule.id,
                etapa_ordem: etapa.ordem || 1,
                etapa_titulo: etapa.titulo || 'Etapa',
                canal: canal,
                destinatario_nome: nome,
                destinatario_contato: email || whatsapp,
                status: dispatchedOk ? 'enviado' : 'falha',
                mensagem_snapshot: textoCustomizado,
                resposta_provedor: providerResponse,
              })
              $app.save(logRec)

              if (dispatchedOk) {
                const count = rule.getInt('mensagens_enviadas') || 0
                rule.set('mensagens_enviadas', count + 1)
                $app.save(rule)
              }
            } catch (_) {}
          }
        }
      }
    }
  } catch (err) {
    console.log('[attendance_rules_trigger] Erro no hook newsletter_leads:', String(err))
  } finally {
    e.next()
  }
}, 'newsletter_leads')

// Hook disparado após captura de lead em landing_leads
onRecordAfterCreateSuccess((e) => {
  try {
    const rec = e.record
    const nome = rec.getString('nome') || 'Visitante'
    const email = rec.getString('email') || ''
    const whatsapp = rec.getString('whatsapp') || ''
    const tag = rec.getString('utm_campaign') || ''

    let rules = []
    try {
      if (tag) {
        rules = $app.findRecordsByFilter(
          'attendance_rules',
          "ativo = true && gatilho_tipo = 'lead_captado' && segmento_alvo ~ '" + tag + "'",
          '-created',
          5,
          0,
        )
      }
      if (!rules || rules.length === 0) {
        rules = $app.findRecordsByFilter(
          'attendance_rules',
          "ativo = true && gatilho_tipo = 'lead_captado'",
          '-created',
          5,
          0,
        )
      }
    } catch (_) {}

    if (rules && rules.length > 0) {
      for (const rule of rules) {
        const etapas = rule.get('etapas') || []
        if (!Array.isArray(etapas) || etapas.length === 0) continue

        for (const etapa of etapas) {
          if ((etapa.delay_minutos || 0) === 0) {
            const canal = etapa.canal || 'whatsapp'
            const textoCustomizado = (etapa.texto || '').replace(/{nome}/g, nome)
            let dispatchedOk = false
            let providerResponse = {}

            if (canal === 'email' && email && email.indexOf('@') !== -1) {
              try {
                const mail = new MailerMessage()
                mail.from = {
                  address: 'atendimento@mudarcurso.com.br',
                  name: 'Comunidade MudarCurso',
                }
                mail.to = [{ address: email, name: nome }]
                mail.subject = etapa.titulo || 'Mensagem da MudarCurso'
                mail.html =
                  '<div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e1b4b; background-color: #faf5ff; border-radius: 16px; border: 1px solid #e9d5ff;">' +
                  '<div style="text-align: center; margin-bottom: 20px;">' +
                  '<h2 style="color: #6b21a8; margin: 0; font-size: 22px;">Comunidade MudarCurso</h2>' +
                  '<p style="color: #7e22ce; font-size: 13px; margin-top: 4px;">' +
                  rule.getString('nome') +
                  '</p></div>' +
                  '<div style="background: #ffffff; padding: 20px; border-radius: 12px; border: 1px solid #f3e8ff;">' +
                  '<p style="font-size: 15px; line-height: 1.6; white-space: pre-wrap;">' +
                  textoCustomizado +
                  '</p>' +
                  (etapa.cta_texto
                    ? '<div style="text-align: center; margin: 24px 0 10px;"><a href="https://www.mudarcurso.com.br" style="background: linear-gradient(135deg, #8b5cf6, #6d28d9); color: #ffffff; font-weight: bold; text-decoration: none; padding: 12px 26px; border-radius: 9999px; display: inline-block; font-size: 14px;">' +
                      etapa.cta_texto +
                      '</a></div>'
                    : '') +
                  '</div></div>'

                $app.newMailClient().send(mail)
                dispatchedOk = true
                providerResponse = { provider: 'pocketbase_mail', status: 'sent' }
              } catch (mailErr) {
                providerResponse = { error: String(mailErr) }
              }
            }

            if (canal === 'whatsapp' && whatsapp) {
              try {
                const waCol = $app.findCollectionByNameOrId('whatsapp_messages')
                const waRecord = new Record(waCol, {
                  provider: 'suri_ai',
                  direction: 'outbound',
                  sender: 'sistema-regua',
                  recipient: whatsapp,
                  text: textoCustomizado,
                  channel: 'regua_atendimento',
                  event_type: 'regua_etapa_' + (etapa.ordem || 1),
                  status: 'queued',
                  raw_payload: {
                    regua_id: rule.id,
                    regua_nome: rule.getString('nome'),
                    etapa_ordem: etapa.ordem,
                    etapa_titulo: etapa.titulo,
                    nome_destinatario: nome,
                    telefone_destinatario: whatsapp,
                  },
                })
                $app.save(waRecord)
                dispatchedOk = true
                providerResponse = {
                  provider: 'suri_ai_queue',
                  status: 'queued',
                  message_id: waRecord.id,
                }
              } catch (_) {}
            }

            try {
              const logsCol = $app.findCollectionByNameOrId('attendance_rule_logs')
              const logRec = new Record(logsCol, {
                regua: rule.id,
                etapa_ordem: etapa.ordem || 1,
                etapa_titulo: etapa.titulo || 'Etapa',
                canal: canal,
                destinatario_nome: nome,
                destinatario_contato: email || whatsapp,
                status: dispatchedOk ? 'enviado' : 'falha',
                mensagem_snapshot: textoCustomizado,
                resposta_provedor: providerResponse,
              })
              $app.save(logRec)

              if (dispatchedOk) {
                const count = rule.getInt('mensagens_enviadas') || 0
                rule.set('mensagens_enviadas', count + 1)
                $app.save(rule)
              }
            } catch (_) {}
          }
        }
      }
    }
  } catch (err) {
    console.log('[attendance_rules_trigger] Erro no hook landing_leads:', String(err))
  } finally {
    e.next()
  }
}, 'landing_leads')

// Endpoint manual de teste e disparo de régua
routerAdd('POST', '/backend/v1/attendance-rules/{id}/test-send', (e) => {
  try {
    const ruleId = e.request.pathValue('id')
    const body = e.requestInfo().body || {}
    const rule = $app.findRecordById('attendance_rules', ruleId)

    const nome = body.nome || 'Lead Teste'
    const email = body.email || ''
    const whatsapp = body.whatsapp || ''

    const etapas = rule.get('etapas') || []
    let sentCount = 0

    if (etapas.length > 0) {
      const etapa = etapas[0]
      const canal = etapa.canal || 'whatsapp'
      const textoCustomizado = (etapa.texto || '').replace(/{nome}/g, nome)
      let dispatchedOk = false
      let providerResponse = {}

      if (canal === 'email' && email && email.indexOf('@') !== -1) {
        try {
          const mail = new MailerMessage()
          mail.from = {
            address: 'atendimento@mudarcurso.com.br',
            name: 'Comunidade MudarCurso',
          }
          mail.to = [{ address: email, name: nome }]
          mail.subject = etapa.titulo || 'Mensagem da MudarCurso'
          mail.html =
            '<div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e1b4b; background-color: #faf5ff; border-radius: 16px;">' +
            '<h3>Comunidade MudarCurso</h3><p>' +
            textoCustomizado +
            '</p></div>'

          $app.newMailClient().send(mail)
          dispatchedOk = true
          providerResponse = { provider: 'pocketbase_mail', status: 'sent' }
        } catch (mailErr) {
          providerResponse = { error: String(mailErr) }
        }
      }

      if (canal === 'whatsapp' && whatsapp) {
        try {
          const waCol = $app.findCollectionByNameOrId('whatsapp_messages')
          const waRecord = new Record(waCol, {
            provider: 'suri_ai',
            direction: 'outbound',
            sender: 'sistema-regua',
            recipient: whatsapp,
            text: textoCustomizado,
            channel: 'regua_atendimento',
            event_type: 'regua_teste',
            status: 'queued',
            raw_payload: {
              regua_id: rule.id,
              regua_nome: rule.getString('nome'),
              etapa_ordem: etapa.ordem,
              nome_destinatario: nome,
            },
          })
          $app.save(waRecord)
          dispatchedOk = true
          providerResponse = { provider: 'suri_ai_queue', status: 'queued', id: waRecord.id }
        } catch (_) {}
      }

      try {
        const logsCol = $app.findCollectionByNameOrId('attendance_rule_logs')
        const logRec = new Record(logsCol, {
          regua: rule.id,
          etapa_ordem: etapa.ordem || 1,
          etapa_titulo: etapa.titulo || 'Etapa de Teste',
          canal: canal,
          destinatario_nome: nome,
          destinatario_contato: email || whatsapp,
          status: dispatchedOk ? 'enviado' : 'falha',
          mensagem_snapshot: textoCustomizado,
          resposta_provedor: providerResponse,
        })
        $app.save(logRec)

        const count = rule.getInt('mensagens_enviadas') || 0
        rule.set('mensagens_enviadas', count + 1)
        $app.save(rule)
        sentCount = 1
      } catch (_) {}
    }

    return e.json(200, {
      success: true,
      message: 'Etapa teste disparada com sucesso!',
      regua: rule.getString('nome'),
      sent: sentCount,
    })
  } catch (err) {
    return e.badRequestError('Erro ao testar envio da régua: ' + String(err))
  }
})
