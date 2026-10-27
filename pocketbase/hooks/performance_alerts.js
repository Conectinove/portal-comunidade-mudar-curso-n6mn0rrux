/**
 * Hook Servidor: Alertas de Desempenho e Guardião Operacional (PocketBase JSVM)
 * FRENTE 4:
 *   - Cron diário às 6h da manhã (0 6 * * *)
 *   - Dispara alerta quando:
 *       (a) meta do mês projetada ficar abaixo de 80% no dia 15 ou 70% no dia 20 (meta_risco)
 *       (b) taxa de evasão 30d subir mais de 5 p.p. vs. mês anterior (evasao_alta)
 *       (c) leads sem primeiro contato por mais de 24h (lead_sem_contato_24h)
 *       (d) aluno marcado em risco no relatório de evasão (aluno_em_risco)
 *   - Evita duplicar alertas no mesmo dia através de deduplication_key
 *   - Canal: Portal + WhatsApp da Donna (via dispatcher/Suri existente com comms_whatsapp_enabled)
 *   - Rotas HTTP para o painel Admin:
 *       - POST /backend/v1/performance-alerts/check (executar checagem manual ou teste de tipo)
 *       - GET /backend/v1/performance-alerts/toggles (obter toggles de configuração dos alertas)
 *       - POST /backend/v1/performance-alerts/toggles (salvar toggles de configuração)
 *
 * Regras estritas PocketBase v0.23 JSVM:
 *   - Zero funções top-level chamadas em callbacks (todas inline ou dentro do handler)
 *   - Usar e.requestInfo().body ou e.bindBody(struct) ao invés de $apis.requestInfo(e)
 *   - Sem $apis.activityLogger
 */

// -----------------------------------------------------------------------------
// 1. Cron diário às 6h da manhã
// -----------------------------------------------------------------------------
cronAdd('performance-alerts-daily-check', '0 6 * * *', () => {
  try {
    function getAdminUsers() {
      try {
        return $app.findRecordsByFilter('users', 'role = "admin_master"', '-created', 20, 0)
      } catch (_) {
        return []
      }
    }

    function isDedupTriggeredToday(dedupKey) {
      if (!dedupKey) return false
      try {
        const records = $app.findRecordsByFilter(
          'performance_alerts',
          'deduplication_key = "' + dedupKey + '"',
          '-created',
          1,
          0,
        )
        return records && records.length > 0
      } catch (_) {
        return false
      }
    }

    function recordAlertAndNotify(alertData) {
      try {
        const dedupKey = alertData.deduplication_key || ''
        if (dedupKey && isDedupTriggeredToday(dedupKey)) {
          return null
        }

        const col = $app.findCollectionByNameOrId('performance_alerts')
        if (!col) return null

        const rec = new Record(col)
        rec.set('alert_type', alertData.alert_type)
        rec.set('title', alertData.title)
        rec.set('message', alertData.message)
        rec.set('severity', alertData.severity || 'warning')
        rec.set('status', 'disparado')
        rec.set('channel', alertData.channel || 'portal_whatsapp')
        rec.set('deduplication_key', dedupKey)
        if (alertData.metadata) rec.set('metadata', alertData.metadata)
        rec.set('triggered_at', new Date().toISOString())
        $app.save(rec)

        // Notificar Admin Masters no Portal e via WhatsApp Donna
        const admins = getAdminUsers()
        for (const admin of admins) {
          const adminId = admin.id
          try {
            const notifCol = $app.findCollectionByNameOrId('notifications')
            if (notifCol && adminId) {
              const notif = new Record(notifCol)
              notif.set('user', adminId)
              notif.set('title', '🚨 ' + alertData.title)
              notif.set('body', alertData.message)
              notif.set('read', false)
              $app.save(notif)
            }
          } catch (_) {}
        }

        // Enviar via WhatsApp da Donna caso gate esteja habilitado
        try {
          const gateRec = $app.findFirstRecordByData(
            'app_settings',
            'key',
            'comms_whatsapp_enabled',
          )
          const isGateActive = gateRec && gateRec.getBool('value_bool')

          const integrationRec = $app.findFirstRecordByData(
            'integrations_settings',
            'provider',
            'suri_ai',
          )
          let customWebhookUrl = ''
          if (integrationRec && integrationRec.getString('extra_config')) {
            try {
              const cfg = JSON.parse(integrationRec.getString('extra_config'))
              customWebhookUrl = cfg.custom_webhook_url || ''
            } catch (_) {}
          }

          if (isGateActive && customWebhookUrl) {
            $http.send({
              url: customWebhookUrl,
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                event: 'performance_alert',
                alert_type: alertData.alert_type,
                title: alertData.title,
                message: alertData.message,
                severity: alertData.severity,
                donna_number: '5569992680811',
                timestamp: new Date().toISOString(),
              }),
              timeout: 10,
            })
          }
        } catch (waErr) {
          console.warn('[performance_alerts] Erro ao disparar webhook Donna/WhatsApp:', waErr)
        }

        return rec
      } catch (err) {
        console.error('[performance_alerts] Erro ao gravar alerta:', err)
        return null
      }
    }

    const todayDate = new Date()
    const todayStr = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`
    const currentMonthKey = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}`
    const dayOfMonth = todayDate.getDate()

    // Ler toggles de configuração
    let toggles = {
      meta_risco: true,
      evasao_alta: true,
      lead_sem_contato_24h: true,
      aluno_em_risco: true,
      ritmo_vendas_baixo: true,
      checkout_abandonado_4h: true,
      cupom_donna10_alto_uso: true,
      presenca_turma_baixa: true,
      feed_sem_posts_7d: true,
      pico_evasao_semanal: true,
      receita_semanal_zerada: true,
    }
    try {
      const toggleRec = $app.findFirstRecordByData(
        'app_settings',
        'key',
        'performance_alerts_config',
      )
      if (toggleRec && toggleRec.getString('value_text')) {
        toggles = { ...toggles, ...JSON.parse(toggleRec.getString('value_text')) }
      }
    } catch (_) {}

    // (a) META DO MÊS PROJETADA ABAIXO DO ALVO
    if (toggles.meta_risco && dayOfMonth >= 15) {
      try {
        const goalRecords = $app.findRecordsByFilter(
          'sales_goals',
          'period_key = "' + currentMonthKey + '"',
          '-created',
          1,
          0,
        )
        if (goalRecords && goalRecords.length > 0) {
          const goal = goalRecords[0]
          const targetRevenue = goal.getFloat('target_revenue') || 0

          if (targetRevenue > 0) {
            // Calcular receita confirmada até agora neste mês
            const firstDayMonthIso = new Date(
              todayDate.getFullYear(),
              todayDate.getMonth(),
              1,
            ).toISOString()
            const payments = $app.findRecordsByFilter(
              'course_payments',
              'created >= "' + firstDayMonthIso + '" && (status = "confirmed" || status = "paid")',
              '-created',
              500,
              0,
            )
            let currRevenue = 0
            for (const p of payments) {
              currRevenue += p.getFloat('amount') || 0
            }

            const daysInMonth = new Date(
              todayDate.getFullYear(),
              todayDate.getMonth() + 1,
              0,
            ).getDate()
            const daysPassed = Math.max(1, dayOfMonth)
            const dailyRate = currRevenue / daysPassed
            const projectedRevenue = dailyRate * daysInMonth
            const projectedRatio = projectedRevenue / targetRevenue

            let shouldAlert = false
            let reason = ''
            if (dayOfMonth >= 20 && projectedRatio < 0.7) {
              shouldAlert = true
              reason =
                'Projeção de receita do mês está em ' +
                Math.round(projectedRatio * 100) +
                '% (< 70% no dia ' +
                dayOfMonth +
                ').'
            } else if (dayOfMonth >= 15 && dayOfMonth < 20 && projectedRatio < 0.8) {
              shouldAlert = true
              reason =
                'Projeção de receita do mês está em ' +
                Math.round(projectedRatio * 100) +
                '% (< 80% no dia ' +
                dayOfMonth +
                ').'
            }

            if (shouldAlert) {
              recordAlertAndNotify({
                alert_type: 'meta_risco',
                title: 'Meta Mensal em Risco de Desvio',
                message:
                  reason +
                  ' Meta: R$ ' +
                  targetRevenue.toFixed(2) +
                  ' | Realizado até hoje: R$ ' +
                  currRevenue.toFixed(2) +
                  '.',
                severity: 'critical',
                deduplication_key: 'meta_risco_' + currentMonthKey + '_' + todayStr,
                metadata: {
                  targetRevenue,
                  currRevenue,
                  projectedRevenue,
                  projectedRatio,
                  dayOfMonth,
                },
              })
            }
          }
        }
      } catch (err) {
        console.warn('[performance_alerts] Falha ao verificar meta do mês:', err)
      }
    }

    // (b) TAXA DE EVASÃO 30D SUBIU MAIS DE 5 P.P. VS. MÊS ANTERIOR
    if (toggles.evasao_alta) {
      try {
        const nowMs = todayDate.getTime()
        const thirtyDaysAgoIso = new Date(nowMs - 30 * 24 * 60 * 60 * 1000).toISOString()
        const sixtyDaysAgoIso = new Date(nowMs - 60 * 24 * 60 * 60 * 1000).toISOString()

        const users = $app.findRecordsByFilter('users', 'disabled = false', '-created', 1000, 0)
        let totalCurrentBase = 0
        let currentInactive30d = 0
        let totalPreviousBase = 0
        let previousInactive30d = 0

        for (const u of users) {
          const uCreated = u.getString('created')
          const uLastSeen = u.getString('last_seen_at') || u.getString('updated') || uCreated

          // Base atual: alunos cadastrados há mais de 30 dias
          if (uCreated <= thirtyDaysAgoIso) {
            totalCurrentBase++
            if (uLastSeen < thirtyDaysAgoIso) {
              currentInactive30d++
            }
          }

          // Base anterior: alunos cadastrados há mais de 60 dias analisados na janela 30-60d
          if (uCreated <= sixtyDaysAgoIso) {
            totalPreviousBase++
            if (uLastSeen < sixtyDaysAgoIso) {
              previousInactive30d++
            }
          }
        }

        const currRate = totalCurrentBase > 0 ? (currentInactive30d / totalCurrentBase) * 100 : 0
        const prevRate = totalPreviousBase > 0 ? (previousInactive30d / totalPreviousBase) * 100 : 0
        const deltaPp = currRate - prevRate

        if (deltaPp >= 5) {
          recordAlertAndNotify({
            alert_type: 'evasao_alta',
            title: 'Alerta de Aumento Crítico na Taxa de Evasão 30d',
            message:
              'A taxa de alunos evadidos (30+ dias sem acesso) subiu ' +
              deltaPp.toFixed(1) +
              ' p.p. em relação ao período anterior (atual: ' +
              currRate.toFixed(1) +
              '%, anterior: ' +
              prevRate.toFixed(1) +
              '%).',
            severity: 'critical',
            deduplication_key: 'evasao_alta_' + todayStr,
            metadata: {
              currRate,
              prevRate,
              deltaPp,
              currentInactive30d,
              totalCurrentBase,
            },
          })
        }
      } catch (err) {
        console.warn('[performance_alerts] Falha ao verificar evasão:', err)
      }
    }

    // (c) LEADS SEM PRIMEIRO CONTATO POR MAIS DE 24H
    if (toggles.lead_sem_contato_24h) {
      try {
        const twentyFourHoursAgoIso = new Date(
          todayDate.getTime() - 24 * 60 * 60 * 1000,
        ).toISOString()
        const uncontactedLeads = $app.findRecordsByFilter(
          'crm_leads',
          'status = "novo" && created <= "' + twentyFourHoursAgoIso + '"',
          '-created',
          50,
          0,
        )

        if (uncontactedLeads && uncontactedLeads.length > 0) {
          recordAlertAndNotify({
            alert_type: 'lead_sem_contato_24h',
            title: 'Leads no CRM Sem Primeiro Contato há +24h',
            message:
              'Existem ' +
              uncontactedLeads.length +
              ' lead(s) com status "novo" aguardando primeiro contato comercial há mais de 24 horas.',
            severity: 'warning',
            deduplication_key: 'leads_uncontacted_' + todayStr,
            metadata: {
              count: uncontactedLeads.length,
              sample_names: uncontactedLeads.slice(0, 3).map((l) => l.getString('nome')),
            },
          })
        }
      } catch (err) {
        console.warn('[performance_alerts] Falha ao checar leads sem contato:', err)
      }
    }

    // (d) ALUNO MARCADO EM RISCO NO RELATÓRIO DE EVASÃO
    if (toggles.aluno_em_risco) {
      try {
        const fourteenDaysAgoIso = new Date(
          todayDate.getTime() - 14 * 24 * 60 * 60 * 1000,
        ).toISOString()
        const twentyNineDaysAgoIso = new Date(
          todayDate.getTime() - 29 * 24 * 60 * 60 * 1000,
        ).toISOString()

        const usersAtRisk = $app.findRecordsByFilter(
          'users',
          'disabled = false && role != "admin_master"',
          '-created',
          300,
          0,
        )

        let atRiskCount = 0
        const sampleAtRisk = []
        for (const u of usersAtRisk) {
          const uLastSeen =
            u.getString('last_seen_at') || u.getString('updated') || u.getString('created')
          if (uLastSeen <= fourteenDaysAgoIso && uLastSeen >= twentyNineDaysAgoIso) {
            atRiskCount++
            if (sampleAtRisk.length < 3) {
              sampleAtRisk.push(u.getString('name') || u.getString('email'))
            }
          }
        }

        if (atRiskCount > 0) {
          recordAlertAndNotify({
            alert_type: 'aluno_em_risco',
            title: 'Alunos Identificados Em Risco de Abandono (14-29d)',
            message:
              atRiskCount +
              ' aluno(s) estão entre 14 e 29 dias sem acessar a plataforma. Recomenda-se acionamento imediato via WhatsApp/Donna.',
            severity: 'warning',
            deduplication_key: 'alunos_em_risco_' + todayStr,
            metadata: {
              count: atRiskCount,
              sample: sampleAtRisk,
            },
          })
        }
      } catch (err) {
        console.warn('[performance_alerts] Falha ao checar alunos em risco:', err)
      }
    }

    // (e) RITMO DE VENDAS VS. META MENSAL (ritmo_vendas_baixo)
    if (toggles.ritmo_vendas_baixo && dayOfMonth >= 10) {
      try {
        const goalRecords = $app.findRecordsByFilter(
          'sales_goals',
          'period_key = "' + currentMonthKey + '"',
          '-created',
          1,
          0,
        )
        if (goalRecords && goalRecords.length > 0) {
          const goal = goalRecords[0]
          const targetRevenue = goal.getFloat('target_revenue') || 0

          if (targetRevenue > 0) {
            const firstDayMonthIso = new Date(
              todayDate.getFullYear(),
              todayDate.getMonth(),
              1,
            ).toISOString()
            const payments = $app.findRecordsByFilter(
              'course_payments',
              'created >= "' + firstDayMonthIso + '" && (status = "confirmed" || status = "paid")',
              '-created',
              500,
              0,
            )
            let currRevenue = 0
            for (const p of payments) {
              currRevenue += p.getFloat('amount') || 0
            }

            const daysInMonth = new Date(
              todayDate.getFullYear(),
              todayDate.getMonth() + 1,
              0,
            ).getDate()
            const daysPassed = Math.max(1, dayOfMonth)
            const dailyRate = currRevenue / daysPassed
            const projectedRevenue = dailyRate * daysInMonth
            const projectedRatio = projectedRevenue / targetRevenue

            let shouldAlert = false
            let reason = ''
            let sev = 'warning'

            if (dayOfMonth >= 20 && projectedRatio < 0.7) {
              shouldAlert = true
              sev = 'critical'
              reason =
                'Ritmo de vendas crítico: projeção mensal atingiu apenas ' +
                Math.round(projectedRatio * 100) +
                '% da meta após o dia 20 (< 70% esperado).'
            } else if (dayOfMonth >= 15 && projectedRatio < 0.8) {
              shouldAlert = true
              sev = 'critical'
              reason =
                'Ritmo de vendas abaixo do necessário: projeção em ' +
                Math.round(projectedRatio * 100) +
                '% da meta após o dia 15 (< 80% esperado).'
            } else if (dayOfMonth >= 10 && dayOfMonth < 15 && projectedRatio < 0.75) {
              shouldAlert = true
              sev = 'warning'
              reason =
                'Aviso de tendência de vendas: projeção em ' +
                Math.round(projectedRatio * 100) +
                '% da meta no dia ' +
                dayOfMonth +
                '.'
            }

            if (shouldAlert) {
              recordAlertAndNotify({
                alert_type: 'ritmo_vendas_baixo',
                title: 'Ritmo de Vendas Abaixo da Meta do Mês',
                message:
                  reason +
                  ' Faturamento realizado: R$ ' +
                  currRevenue.toFixed(2) +
                  ' | Meta: R$ ' +
                  targetRevenue.toFixed(2) +
                  ' | Projeção: R$ ' +
                  projectedRevenue.toFixed(2) +
                  '.',
                severity: sev,
                deduplication_key: 'ritmo_vendas_' + currentMonthKey + '_' + todayStr,
                metadata: {
                  targetRevenue,
                  currRevenue,
                  projectedRevenue,
                  projectedRatio,
                  dayOfMonth,
                },
              })
            }
          }
        }
      } catch (err) {
        console.warn('[performance_alerts] Falha ao verificar ritmo de vendas:', err)
      }
    }

    // (f) CHECKOUT ABANDONADO 4H+ (checkout_abandonado_4h)
    if (toggles.checkout_abandonado_4h) {
      try {
        const fourHoursAgoMs = todayDate.getTime() - 4 * 60 * 60 * 1000
        const fourHoursAgoIso = new Date(fourHoursAgoMs).toISOString()
        const fortyEightHoursAgoIso = new Date(
          todayDate.getTime() - 48 * 60 * 60 * 1000,
        ).toISOString()

        const candidates = []
        try {
          const leads = $app.findRecordsByFilter(
            'checkout_leads',
            'matriculado = false && visited_at <= "' +
              fourHoursAgoIso +
              '" && visited_at >= "' +
              fortyEightHoursAgoIso +
              '"',
            '-visited_at',
            100,
            0,
          )
          for (const cl of leads) {
            candidates.push({
              email: cl.getString('email'),
              nome: cl.getString('nome') || '',
              visited_at: cl.getString('visited_at'),
            })
          }
        } catch (_) {}

        try {
          const events = $app.findRecordsByFilter(
            'engagement_events',
            'event_type = "checkout_initiated" && created <= "' +
              fourHoursAgoIso +
              '" && created >= "' +
              fortyEightHoursAgoIso +
              '"',
            '-created',
            100,
            0,
          )
          for (const ev of events) {
            const uId = ev.getString('user')
            if (uId) {
              try {
                const u = $app.findRecordById('users', uId)
                if (u && !candidates.some((c) => c.email === u.getString('email'))) {
                  candidates.push({
                    email: u.getString('email'),
                    nome: u.getString('name') || '',
                    visited_at: ev.getString('created'),
                  })
                }
              } catch (_) {}
            }
          }
        } catch (_) {}

        const abandonedList = []
        for (const cand of candidates) {
          if (!cand.email) continue
          let hasPaid = false
          try {
            const enrolls = $app.findRecordsByFilter(
              'enrollments',
              'student_email = "' + cand.email + '" && payment_status = "paga"',
              '-created',
              1,
              0,
            )
            if (enrolls && enrolls.length > 0) hasPaid = true
          } catch (_) {}

          if (!hasPaid) {
            try {
              const uRec = $app.findFirstRecordByData('users', 'email', cand.email)
              if (uRec) {
                const pays = $app.findRecordsByFilter(
                  'course_payments',
                  'user = "' + uRec.id + '" && (status = "confirmed" || status = "paid")',
                  '-created',
                  1,
                  0,
                )
                if (pays && pays.length > 0) hasPaid = true
              }
            } catch (_) {}
          }

          if (!hasPaid) {
            abandonedList.push(cand)
          }
        }

        if (abandonedList.length > 0) {
          const sample = abandonedList
            .slice(0, 3)
            .map((a) => (a.nome ? a.nome + ' (' + a.email + ')' : a.email))
            .join(', ')

          recordAlertAndNotify({
            alert_type: 'checkout_abandonado_4h',
            title: 'Checkouts Abandonados há +4 Horas (' + abandonedList.length + ')',
            message:
              'Foram detectados ' +
              abandonedList.length +
              ' checkout(s) iniciados há mais de 4 horas sem pagamento confirmado correspondente. Alunos/leads: ' +
              sample +
              '. Sugerido reengajamento via Donna no WhatsApp.',
            severity: 'warning',
            deduplication_key: 'checkout_abandonado_4h_' + todayStr,
            metadata: {
              count: abandonedList.length,
              sample_leads: abandonedList.slice(0, 5),
            },
          })
        }
      } catch (err) {
        console.warn('[performance_alerts] Falha ao verificar checkouts abandonados:', err)
      }
    }

    // (g) USO DO CUPOM DONNA10 ACIMA DO ESPERADO (cupom_donna10_alto_uso)
    if (toggles.cupom_donna10_alto_uso) {
      try {
        let maxThreshold = 50
        try {
          const threshRec = $app.findFirstRecordByData(
            'app_settings',
            'key',
            'donna10_alert_threshold',
          )
          if (threshRec && threshRec.getInt('value_int') > 0) {
            maxThreshold = threshRec.getInt('value_int')
          }
        } catch (_) {}

        const firstDayMonthIso = new Date(
          todayDate.getFullYear(),
          todayDate.getMonth(),
          1,
        ).toISOString()

        let donna10UsesMonth = 0
        try {
          const usages = $app.findRecordsByFilter(
            'coupon_usages',
            'coupon_code = "DONNA10" && created >= "' + firstDayMonthIso + '"',
            '-created',
            500,
            0,
          )
          if (usages) donna10UsesMonth = usages.length
        } catch (_) {}

        let couponTotalUses = 0
        try {
          const cRec = $app.findFirstRecordByData('coupons', 'code', 'DONNA10')
          if (cRec) {
            couponTotalUses = cRec.getInt('used_count') || 0
          }
        } catch (_) {}

        const countToEvaluate = donna10UsesMonth > 0 ? donna10UsesMonth : couponTotalUses

        if (countToEvaluate >= maxThreshold) {
          recordAlertAndNotify({
            alert_type: 'cupom_donna10_alto_uso',
            title: 'Uso do Cupom DONNA10 Acima do Limiar (' + countToEvaluate + ' usos)',
            message:
              'O cupom exclusivo DONNA10 atingiu ' +
              countToEvaluate +
              ' usos neste mês (limiar configurado: ' +
              maxThreshold +
              '). Recomenda-se auditar possíveis vazamentos ou abusos comerciais.',
            severity: 'warning',
            deduplication_key: 'donna10_alto_uso_' + currentMonthKey + '_' + todayStr,
            metadata: {
              usesMonth: donna10UsesMonth,
              totalUses: couponTotalUses,
              threshold: maxThreshold,
              period: currentMonthKey,
            },
          })
        }
      } catch (err) {
        console.warn('[performance_alerts] Falha ao verificar uso do cupom DONNA10:', err)
      }
    }
  } catch (outerErr) {
    console.error('[performance_alerts] Erro no job diário de alertas de desempenho:', outerErr)
  }
})

// -----------------------------------------------------------------------------
// (h) PRESENÇA DA TURMA ABAIXO DO LIMIAR NA ÚLTIMA AULA (presenca_turma_baixa)
// -----------------------------------------------------------------------------
if (toggles.presenca_turma_baixa) {
  try {
    let minPresencePct = 70
    try {
      const pctRec = $app.findFirstRecordByData('app_settings', 'key', 'presenca_alert_threshold')
      if (pctRec && pctRec.getInt('value_int') > 0) {
        minPresencePct = pctRec.getInt('value_int')
      }
    } catch (_) {}

    // Agrupar registros de presença por turma usando a data mais recente de cada
    const attendanceRecords = $app.findRecordsByFilter(
      'attendance_records',
      'status != ""',
      '-date',
      500,
      0,
    )
    const classesMap = {}
    for (const att of attendanceRecords) {
      const classId = att.getString('class')
      if (!classId) continue
      if (!classesMap[classId]) {
        classesMap[classId] = { lastDate: att.getString('date'), total: 0, present: 0 }
      }
      const cd = att.getString('date')
      if (cd >= classesMap[classId].lastDate) {
        if (cd === classesMap[classId].lastDate) {
          classesMap[classId].total++
          const st = att.getString('status')
          if (st === 'present' || st === 'late') classesMap[classId].present++
        } else {
          classesMap[classId].lastDate = cd
          classesMap[classId].total = 1
          const st = att.getString('status')
          classesMap[classId].present = st === 'present' || st === 'late' ? 1 : 0
        }
      }
    }

    for (const classId of Object.keys(classesMap)) {
      const info = classesMap[classId]
      if (!info.total || info.total < 3) continue
      const pct = Math.round((info.present / info.total) * 100)
      if (pct < minPresencePct) {
        let className = 'Turma ' + classId
        try {
          const classRec = $app.findRecordById('course_classes', classId)
          if (classRec && classRec.getString('name')) {
            className = classRec.getString('name')
          }
        } catch (_) {}

        recordAlertAndNotify({
          alert_type: 'presenca_turma_baixa',
          title: 'Presença da Turma Abaixo do Limiar (' + pct + '%)',
          message:
            'A turma "' +
            className +
            '" registrou ' +
            pct +
            '% de presença na última aula (' +
            info.present +
            '/' +
            info.total +
            '), abaixo do limiar de ' +
            minPresencePct +
            '%.',
          severity: 'warning',
          deduplication_key: 'presenca_turma_baixa_' + classId + '_' + info.lastDate,
          metadata: {
            classId,
            className,
            presentPct: pct,
            present: info.present,
            total: info.total,
            date: info.lastDate,
          },
        })
        break // um alerta por dia cobre a turma mais crítica
      }
    }
  } catch (err) {
    console.warn('[performance_alerts] Falha ao checar presença das turmas:', err)
  }
}

// -----------------------------------------------------------------------------
// (i) NENHUM POST NOVO NO FEED HÁ 7+ DIAS (feed_sem_posts_7d)
// -----------------------------------------------------------------------------
if (toggles.feed_sem_posts_7d) {
  try {
    const sevenDaysAgoIso = new Date(todayDate.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()
    const recentPosts = $app.findRecordsByFilter(
      'posts',
      'created >= "' + sevenDaysAgoIso + '"',
      '-created',
      1,
      0,
    )
    if (!recentPosts || recentPosts.length === 0) {
      let lastPostTitle = ''
      try {
        const lastPost = $app.findRecordsByFilter('posts', '', '-created', 1, 0)
        if (lastPost && lastPost.length > 0) {
          lastPostTitle = lastPost[0].getString('title') || ''
        }
      } catch (_) {}

      recordAlertAndNotify({
        alert_type: 'feed_sem_posts_7d',
        title: 'Comunidade Parada: Nenhum Post Novo há 7+ Dias',
        message:
          'O feed da comunidade não recebe publicações há mais de 7 dias' +
          (lastPostTitle ? ' (último post: "' + lastPostTitle + '")' : '') +
          '. Publique um conteúdo novo para reativar o engajamento dos alunos.',
        severity: 'warning',
        deduplication_key: 'feed_sem_posts_7d_' + todayStr,
        metadata: {
          lastPostTitle,
          threshold_days: 7,
        },
      })
    }
  } catch (err) {
    console.warn('[performance_alerts] Falha ao checar atividade do feed:', err)
  }
}

// -----------------------------------------------------------------------------
// (j) PICO DE EVASÃO: N+ ALUNOS ENTRARAM EM RISCO NA SEMANA (pico_evasao_semanal)
// -----------------------------------------------------------------------------
if (toggles.pico_evasao_semanal) {
  try {
    let riskThreshold = 5
    try {
      const riskRec = $app.findFirstRecordByData('app_settings', 'key', 'evasao_alert_threshold')
      if (riskRec && riskRec.getInt('value_int') > 0) {
        riskThreshold = riskRec.getInt('value_int')
      }
    } catch (_) {}

    const sevenDaysAgoIso = new Date(todayDate.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()
    const fourteenDaysAgoIso = new Date(
      todayDate.getTime() - 14 * 24 * 60 * 60 * 1000,
    ).toISOString()
    const usersAll = $app.findRecordsByFilter(
      'users',
      'disabled = false && role != "admin_master"',
      '-created',
      500,
      0,
    )
    let newAtRisk = 0
    const sampleRisk = []
    for (const u of usersAll) {
      const uCreated = u.getString('created')
      if (uCreated > sevenDaysAgoIso) continue // novatos ainda não contam como evasão
      const uLastSeen = u.getString('last_seen_at') || u.getString('updated') || uCreated
      if (uLastSeen <= fourteenDaysAgoIso && uLastSeen > sevenDaysAgoIso) {
        newAtRisk++
        if (sampleRisk.length < 3) {
          sampleRisk.push(u.getString('name') || u.getString('email'))
        }
      }
    }
    if (newAtRisk >= riskThreshold) {
      recordAlertAndNotify({
        alert_type: 'pico_evasao_semanal',
        title: 'Pico de Evasão: ' + newAtRisk + ' Alunos Entraram em Risco na Semana',
        message:
          'Nesta semana ' +
          newAtRisk +
          ' aluno(s) cruzaram a marca de 14 dias sem acessar a plataforma (limiar: ' +
          riskThreshold +
          '). Sugestão: rodar campanha de reengajamento via Donna no WhatsApp.',
        severity: 'critical',
        deduplication_key: 'pico_evasao_semanal_' + todayStr,
        metadata: {
          newAtRisk,
          threshold: riskThreshold,
          sample: sampleRisk,
        },
      })
    }
  } catch (err) {
    console.warn('[performance_alerts] Falha ao checar pico de evasão semanal:', err)
  }
}

// -----------------------------------------------------------------------------
// (k) RECEITA SEMANAL ZERADA (receita_semanal_zerada)
// -----------------------------------------------------------------------------
if (toggles.receita_semanal_zerada) {
  try {
    const sevenDaysAgoIso = new Date(todayDate.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()
    const weeklyPayments = $app.findRecordsByFilter(
      'course_payments',
      'created >= "' + sevenDaysAgoIso + '" && (status = "confirmed" || status = "paid")',
      '-created',
      1,
      0,
    )
    if (!weeklyPayments || weeklyPayments.length === 0) {
      recordAlertAndNotify({
        alert_type: 'receita_semanal_zerada',
        title: 'Receita Semanal Zerada (7 dias sem pagamento confirmado)',
        message:
          'Nenhum pagamento foi confirmado nos últimos 7 dias. Verifique o gateway Asaas, campanhas ativas e o funil de checkout.',
        severity: 'critical',
        deduplication_key: 'receita_semanal_zerada_' + todayStr,
        metadata: {
          threshold_days: 7,
        },
      })
    }
  } catch (err) {
    console.warn('[performance_alerts] Falha ao checar receita semanal:', err)
  }
}

// -----------------------------------------------------------------------------
// 2. Rota POST /backend/v1/performance-alerts/check (disparo manual / teste)
// -----------------------------------------------------------------------------
routerAdd('POST', '/backend/v1/performance-alerts/check', (e) => {
  function getAdminUsers() {
    try {
      return $app.findRecordsByFilter('users', 'role = "admin_master"', '-created', 20, 0)
    } catch (_) {
      return []
    }
  }

  try {
    const reqInfo = e.requestInfo()
    const data = reqInfo && reqInfo.body ? reqInfo.body : {}
    const testType = data.test_type || ''
    const forceTest = !!data.force_test

    const todayDate = new Date()
    const todayStr = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`
    const testDedupSuffix = forceTest ? '_test_' + Date.now() : '_' + todayStr

    let title = ''
    let message = ''
    let severity = 'warning'
    let alertType = testType || 'custom'

    if (testType === 'meta_risco') {
      alertType = 'meta_risco'
      title = 'Alerta de Teste: Meta Mensal em Risco'
      message = 'Disparo de validação: Projeção de receita do mês abaixo de 80% no dia corrente.'
      severity = 'critical'
    } else if (testType === 'evasao_alta') {
      alertType = 'evasao_alta'
      title = 'Alerta de Teste: Taxa de Evasão Alta'
      message = 'Disparo de validação: Taxa de evasão 30d registrou aumento superior a 5 p.p.'
      severity = 'critical'
    } else if (testType === 'lead_sem_contato_24h') {
      alertType = 'lead_sem_contato_24h'
      title = 'Alerta de Teste: Leads sem Contato 24h'
      message = 'Disparo de validação: Há leads comerciais aguardando resposta da equipe comercial.'
      severity = 'warning'
    } else if (testType === 'aluno_em_risco') {
      alertType = 'aluno_em_risco'
      title = 'Alerta de Teste: Aluno em Risco de Evasão'
      message =
        'Disparo de validação: Aluno identificado com mais de 14 dias sem acesso à plataforma.'
      severity = 'warning'
    } else if (testType === 'ritmo_vendas_baixo') {
      alertType = 'ritmo_vendas_baixo'
      title = 'Alerta de Teste: Ritmo de Vendas Abaixo da Meta'
      message =
        'Disparo de validação: Ritmo de vendas diário acumulado inferior ao projetado para a meta mensal.'
      severity = 'critical'
    } else if (testType === 'checkout_abandonado_4h') {
      alertType = 'checkout_abandonado_4h'
      title = 'Alerta de Teste: Checkout Abandonado há 4h+'
      message =
        'Disparo de validação: 3 checkouts iniciados há mais de 4 horas sem confirmação de pagamento detectados.'
      severity = 'warning'
    } else if (testType === 'cupom_donna10_alto_uso') {
      alertType = 'cupom_donna10_alto_uso'
      title = 'Alerta de Teste: Uso do Cupom DONNA10 Acima do Esperado'
      message =
        'Disparo de validação: Utilização do cupom DONNA10 ultrapassou o limiar de 50 usos no mês corrente.'
      severity = 'warning'
    } else if (testType === 'presenca_turma_baixa') {
      alertType = 'presenca_turma_baixa'
      title = 'Alerta de Teste: Presença da Turma Abaixo de 70%'
      message =
        'Disparo de validação: A turma registrou taxa de presença inferior ao limiar mínimo configurado na última aula realizada.'
      severity = 'warning'
    } else if (testType === 'feed_sem_posts_7d') {
      alertType = 'feed_sem_posts_7d'
      title = 'Alerta de Teste: Comunidade Parada (7d sem posts)'
      message =
        'Disparo de validação: O feed da comunidade não recebeu nenhuma publicação nos últimos 7 dias.'
      severity = 'warning'
    } else if (testType === 'pico_evasao_semanal') {
      alertType = 'pico_evasao_semanal'
      title = 'Alerta de Teste: Pico de Evasão Semanal'
      message =
        'Disparo de validação: Mais de 5 alunos entraram em risco de evasão (+14 dias sem acesso) nesta semana.'
      severity = 'critical'
    } else if (testType === 'receita_semanal_zerada') {
      alertType = 'receita_semanal_zerada'
      title = 'Alerta de Teste: Receita Semanal Zerada'
      message =
        'Disparo de validação: Nenhum pagamento de curso ou matrícula foi confirmado nos últimos 7 dias.'
      severity = 'critical'
    } else {
      title = data.title || 'Alerta Operacional do Portal'
      message = data.message || 'Verificação de desempenho realizada com sucesso.'
      severity = data.severity || 'info'
    }

    const col = $app.findCollectionByNameOrId('performance_alerts')
    if (!col) {
      return e.json(500, { success: false, error: 'Coleção performance_alerts não encontrada' })
    }

    const rec = new Record(col)
    rec.set('alert_type', alertType)
    rec.set('title', title)
    rec.set('message', message)
    rec.set('severity', severity)
    rec.set('status', 'disparado')
    rec.set('channel', 'portal_whatsapp')
    rec.set('deduplication_key', alertType + testDedupSuffix)
    rec.set('metadata', {
      manual_trigger: true,
      test: forceTest,
      timestamp: new Date().toISOString(),
    })
    rec.set('triggered_at', new Date().toISOString())
    $app.save(rec)

    // Grava notificação in-app para Admin Masters
    const admins = getAdminUsers()
    for (const admin of admins) {
      try {
        const notifCol = $app.findCollectionByNameOrId('notifications')
        if (notifCol && admin.id) {
          const notif = new Record(notifCol)
          notif.set('user', admin.id)
          notif.set('title', '🚨 ' + title)
          notif.set('body', message)
          notif.set('read', false)
          $app.save(notif)
        }
      } catch (_) {}
    }

    // Envia via webhook se configurado
    let waStatus = 'skipped'
    try {
      const gateRec = $app.findFirstRecordByData('app_settings', 'key', 'comms_whatsapp_enabled')
      const isGateActive = gateRec && gateRec.getBool('value_bool')

      const integrationRec = $app.findFirstRecordByData(
        'integrations_settings',
        'provider',
        'suri_ai',
      )
      let customWebhookUrl = ''
      if (integrationRec && integrationRec.getString('extra_config')) {
        const cfg = JSON.parse(integrationRec.getString('extra_config'))
        customWebhookUrl = cfg.custom_webhook_url || ''
      }

      if (isGateActive && customWebhookUrl) {
        const res = $http.send({
          url: customWebhookUrl,
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event: 'performance_alert_test',
            alert_type: alertType,
            title: title,
            message: message,
            severity: severity,
            donna_number: '5569992680811',
            timestamp: new Date().toISOString(),
          }),
          timeout: 10,
        })
        waStatus =
          res.statusCode >= 200 && res.statusCode < 400 ? 'sent' : 'error_' + res.statusCode
      }
    } catch (err) {
      waStatus = 'error: ' + String(err)
    }

    return e.json(200, {
      success: true,
      alert_id: rec.id,
      alert_type: alertType,
      title: title,
      whatsapp_status: waStatus,
    })
  } catch (err) {
    console.error('[performance_alerts] Erro no endpoint check:', err)
    return e.json(500, { success: false, error: String(err) })
  }
})

// -----------------------------------------------------------------------------
// 3. Rota GET /backend/v1/performance-alerts/toggles
// -----------------------------------------------------------------------------
routerAdd('GET', '/backend/v1/performance-alerts/toggles', (e) => {
  try {
    const defaultToggles = {
      meta_risco: true,
      evasao_alta: true,
      lead_sem_contato_24h: true,
      aluno_em_risco: true,
      ritmo_vendas_baixo: true,
      checkout_abandonado_4h: true,
      cupom_donna10_alto_uso: true,
      presenca_turma_baixa: true,
      feed_sem_posts_7d: true,
      pico_evasao_semanal: true,
      receita_semanal_zerada: true,
    }

    let toggles = { ...defaultToggles }
    try {
      const rec = $app.findFirstRecordByData('app_settings', 'key', 'performance_alerts_config')
      if (rec && rec.getString('value_text')) {
        toggles = { ...defaultToggles, ...JSON.parse(rec.getString('value_text')) }
      }
    } catch (_) {}

    return e.json(200, { success: true, toggles })
  } catch (err) {
    return e.json(500, { success: false, error: String(err) })
  }
})

// -----------------------------------------------------------------------------
// 4. Rota POST /backend/v1/performance-alerts/toggles
// -----------------------------------------------------------------------------
routerAdd('POST', '/backend/v1/performance-alerts/toggles', (e) => {
  try {
    const reqInfo = e.requestInfo()
    const body = reqInfo && reqInfo.body ? reqInfo.body : {}
    const toggles = {
      meta_risco: body.meta_risco !== false,
      evasao_alta: body.evasao_alta !== false,
      lead_sem_contato_24h: body.lead_sem_contato_24h !== false,
      aluno_em_risco: body.aluno_em_risco !== false,
      ritmo_vendas_baixo: body.ritmo_vendas_baixo !== false,
      checkout_abandonado_4h: body.checkout_abandonado_4h !== false,
      cupom_donna10_alto_uso: body.cupom_donna10_alto_uso !== false,
      presenca_turma_baixa: body.presenca_turma_baixa !== false,
      feed_sem_posts_7d: body.feed_sem_posts_7d !== false,
      pico_evasao_semanal: body.pico_evasao_semanal !== false,
      receita_semanal_zerada: body.receita_semanal_zerada !== false,
    }

    let rec = null
    try {
      rec = $app.findFirstRecordByData('app_settings', 'key', 'performance_alerts_config')
    } catch (_) {}

    if (rec) {
      rec.set('value_text', JSON.stringify(toggles))
      rec.set('value_bool', true)
      $app.save(rec)
    } else {
      const col = $app.findCollectionByNameOrId('app_settings')
      if (col) {
        const newRec = new Record(col)
        newRec.set('key', 'performance_alerts_config')
        newRec.set('value_text', JSON.stringify(toggles))
        newRec.set('value_bool', true)
        newRec.set('description', 'Toggles de ativação de alertas operacionais de desempenho')
        $app.save(newRec)
      }
    }

    return e.json(200, { success: true, toggles })
  } catch (err) {
    return e.json(500, { success: false, error: String(err) })
  }
})
