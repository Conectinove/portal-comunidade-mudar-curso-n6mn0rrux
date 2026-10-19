// pocketbase/hooks/landing_pages_system.js
// Endpoints e automações para o Sistema Avançado de Landing Pages que Vendem,
// régua de follow-up de e-mails e central de SEO com IA.
// IMPORTANTE: funções auxiliares declaradas inline por rota para compatibilidade Goja VM pool.

// 1. ENDPOINT: Gerador de Palavras-Chave e Otimização SEO com IA
routerAdd(
  'POST',
  '/backend/v1/landing-pages/seo-ai',
  (e) => {
    const extractRobustJson = (rawText) => {
      if (!rawText || typeof rawText !== 'string') return null
      let text = rawText.trim()
      const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
      if (fenceMatch && fenceMatch[1]) {
        try {
          const parsed = JSON.parse(fenceMatch[1].trim())
          if (parsed && typeof parsed === 'object') return parsed
        } catch (_) {}
      }
      text = text
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim()
      try {
        const direct = JSON.parse(text)
        if (direct && typeof direct === 'object') return direct
      } catch (_) {}
      const startIdx = text.indexOf('{')
      if (startIdx !== -1) {
        let depth = 0
        let inString = false
        let escape = false
        let endIdx = -1
        for (let i = startIdx; i < text.length; i++) {
          const char = text[i]
          if (escape) {
            escape = false
            continue
          }
          if (char === '\\') {
            escape = true
            continue
          }
          if (char === '"') {
            inString = !inString
            continue
          }
          if (!inString) {
            if (char === '{') depth++
            else if (char === '}') {
              depth--
              if (depth === 0) {
                endIdx = i
                break
              }
            }
          }
        }
        if (endIdx !== -1) {
          try {
            const parsed = JSON.parse(text.substring(startIdx, endIdx + 1))
            if (parsed && typeof parsed === 'object') return parsed
          } catch (_) {}
        }
      }
      return null
    }

    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')

      const body = e.requestInfo().body || {}
      const topic = typeof body.topic === 'string' ? body.topic.trim() : ''

      if (!topic) {
        return e.badRequestError('O tema principal é obrigatório para gerar palavras-chave de SEO.')
      }

      const promptText =
        'Atue como um especialista sênior em SEO, tráfego pago e copywriting de alta conversão para cursos e infoprodutos no Brasil.\n' +
        'O tema da página de vendas/conversão é: "' +
        topic +
        '".\n\n' +
        'Gere uma análise e otimização completa de SEO para ranquear no Google e maximizar conversões:\n' +
        '1. 10 a 14 palavras-chave estratégicas (mistura de head tail, middle e long tail transacionais, focadas em intenção de compra e inscrição em cursos/certificações).\n' +
        '2. Uma sugestão de Meta Title altamente chamativa (máx 60 caracteres) com gatilhos mentais.\n' +
        '3. Uma sugestão de Meta Description persuasiva (130-155 caracteres) com chamada para ação.\n' +
        '4. Sugestão de prompt descritivo para OG Image (Open Graph).\n\n' +
        'IMPORTANTE: Responda APENAS com um objeto JSON válido, sem texto introdutório, no formato exato:\n' +
        '{\n' +
        '  "keywords": ["termo 1", "termo 2", ...],\n' +
        '  "metaTitle": "Título SEO Otimizado",\n' +
        '  "metaDescription": "Descrição concisa de alta conversão para busca...",\n' +
        '  "ogImagePrompt": "business finance certificate professional setup",\n' +
        '  "searchIntent": "transacional"\n' +
        '}'

      let aiResponseText = ''
      try {
        const conv = $ai.agent('gerador-turbo-conteudo').getOrCreateConversation({
          user_id: authUser.id,
          title: 'SEO LP: ' + topic.slice(0, 40),
        })

        const res = $ai.agent('gerador-turbo-conteudo').chat({
          user_id: authUser.id,
          conversation_id: conv.id,
          message: promptText,
        })
        aiResponseText = res.content || ''
      } catch (err) {
        console.log('Aviso agente IA turbo indisponível para SEO, usando heurística:', String(err))
      }

      let parsed = extractRobustJson(aiResponseText)

      // Fallback estruturado inteligente caso a IA externa falhe ou demore
      if (!parsed || !Array.isArray(parsed.keywords) || parsed.keywords.length === 0) {
        const clean = topic.toLowerCase()
        parsed = {
          keywords: [
            clean,
            `curso de ${clean}`,
            `curso ${clean} online com certificado`,
            `como aprender ${clean} do zero`,
            `${clean} passo a passo`,
            `certificação mec ${clean}`,
            `método prático ${clean}`,
            `ganhar dinheiro com ${clean}`,
            `mercado de trabalho ${clean}`,
            `comunidade mudar curso ${clean}`,
          ],
          metaTitle: `${topic.charAt(0).toUpperCase() + topic.slice(1)} | Curso Prático e Certificação MEC`,
          metaDescription: `Domine ${topic} com metodologia passo a passo, suporte de especialistas e certificado reconhecido pelo MEC. Inscreva-se com condições exclusivas!`,
          ogImagePrompt: `${clean} education training certificate`,
          searchIntent: 'transacional',
        }
      }

      return e.json(200, {
        success: true,
        topic,
        keywords: parsed.keywords,
        metaTitle: parsed.metaTitle || '',
        metaDescription: parsed.metaDescription || '',
        ogImagePrompt: parsed.ogImagePrompt || '',
      })
    } catch (err) {
      console.log('Erro no endpoint seo-ai:', String(err && (err.message || err)))
      return e.badRequestError('Erro ao gerar otimização de SEO com IA.')
    }
  },
  $apis.requireAuth(),
)

// 2. ENDPOINT: Agendamento ou Disparo Imediato da Régua de Follow-up
routerAdd(
  'POST',
  '/backend/v1/landing-pages/schedule-followup',
  (e) => {
    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')

      const body = e.requestInfo().body || {}
      const landingId = typeof body.landing_id === 'string' ? body.landing_id.trim() : ''
      const emails = Array.isArray(body.emails) ? body.emails : []
      const segmento = typeof body.segmento === 'string' ? body.segmento.trim() : 'Leads'

      if (!landingId) return e.badRequestError('ID da landing page é obrigatório.')
      if (emails.length === 0) return e.badRequestError('Nenhum e-mail informado na régua.')

      // Verificar se landing existe
      const landing = $app.findRecordById('landing_pages', landingId)
      if (!landing) return e.notFoundError('Landing page não encontrada.')

      // Salvar ou atualizar na coleção followup_sequences
      let seqRecord = null
      const existing = $app.findRecordsByFilter(
        'followup_sequences',
        `landing = '${landingId}'`,
        '-created',
        1,
        0,
      )

      const seqCol = $app.findCollectionByNameOrId('followup_sequences')
      if (existing.length > 0) {
        seqRecord = existing[0]
        seqRecord.set('emails', emails)
        seqRecord.set('segmento', segmento)
        seqRecord.set('ativo', true)
        $app.save(seqRecord)
      } else {
        seqRecord = new Record(seqCol, {
          landing: landingId,
          segmento: segmento,
          ativo: true,
          emails: emails,
          stats: { enviados: 0, abertos: 0, clicados: 0 },
        })
        $app.save(seqRecord)
      }

      return e.json(200, {
        success: true,
        message: `${emails.length} e-mails agendados com sucesso na régua de follow-up!`,
        sequence_id: seqRecord.id,
        scheduled_count: emails.length,
      })
    } catch (err) {
      console.log('Erro ao agendar régua de follow-up:', String(err && (err.message || err)))
      return e.badRequestError('Erro ao agendar régua de follow-up.')
    }
  },
  $apis.requireAuth(),
)

// 3. ENDPOINT PÚBLICO: Captura de Lead na Landing Page (/lp/:slug)
routerAdd('POST', '/backend/v1/landing-pages/capture-lead', (e) => {
  try {
    const body = e.requestInfo().body || {}
    const slug = typeof body.slug === 'string' ? body.slug.trim() : ''
    const nome = typeof body.nome === 'string' ? body.nome.trim() : ''
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const whatsapp = typeof body.whatsapp === 'string' ? body.whatsapp.trim() : ''
    const utmSource = typeof body.utm_source === 'string' ? body.utm_source.trim() : ''
    const utmMedium = typeof body.utm_medium === 'string' ? body.utm_medium.trim() : ''
    const utmCampaign = typeof body.utm_campaign === 'string' ? body.utm_campaign.trim() : ''

    if (!slug) return e.badRequestError('Slug da landing page é obrigatório.')
    if (!nome) return e.badRequestError('Nome é obrigatório.')
    if (!email || email.indexOf('@') === -1)
      return e.badRequestError('E-mail válido é obrigatório.')

    // Buscar landing por slug
    const landings = $app.findRecordsByFilter(
      'landing_pages',
      `slug = '${slug.replace(/'/g, '')}'`,
      '-created',
      1,
      0,
    )
    if (landings.length === 0) return e.notFoundError('Landing page não encontrada.')
    const landing = landings[0]

    // Gravar lead
    const leadsCol = $app.findCollectionByNameOrId('landing_leads')
    const newLead = new Record(leadsCol, {
      landing: landing.id,
      nome: nome,
      email: email,
      whatsapp: whatsapp,
      origem: `/lp/${slug}`,
      utm_source: utmSource,
      utm_medium: utmMedium,
      utm_campaign: utmCampaign,
      metadata: {
        captured_at: new Date().toISOString(),
        landing_name: landing.getString('nome'),
        ip:
          (e.requestInfo().headers &&
            (e.requestInfo().headers['x-forwarded-for'] || e.requestInfo().headers['x-real-ip'])) ||
          '',
        user_agent: (e.requestInfo().headers && e.requestInfo().headers['user-agent']) || '',
      },
    })
    $app.save(newLead)

    // Incrementar contador de leads da landing
    try {
      const currentCount = landing.getInt('leads_count') || 0
      landing.set('leads_count', currentCount + 1)
      $app.save(landing)
    } catch (_) {}

    // Se o lead veio com variant_id e a landing tiver teste A/B ativo, computa no config da landing
    const variantId = typeof body.variant_id === 'string' ? body.variant_id.trim() : ''
    if (variantId) {
      try {
        const curConfig = landing.get('config') || {}
        if (
          curConfig.ab_test &&
          curConfig.ab_test.enabled &&
          Array.isArray(curConfig.ab_test.variants)
        ) {
          curConfig.ab_test.variants = curConfig.ab_test.variants.map((v) => {
            if (v.id === variantId) {
              return {
                ...v,
                leads_count: (v.leads_count || 0) + 1,
              }
            }
            return v
          })
          landing.set('config', curConfig)
          $app.save(landing)
        }
      } catch (abLeadErr) {
        console.log('Aviso ao atribuir lead à variante A/B:', String(abLeadErr))
      }
    }

    // Disparar e-mail de Boas-Vindas D+0 se a régua estiver configurada
    try {
      const sequences = $app.findRecordsByFilter(
        'followup_sequences',
        `landing = '${landing.id}' && ativo = true`,
        '-created',
        1,
        0,
      )
      if (sequences.length > 0) {
        const emailsList = sequences[0].get('emails') || []
        const d0Email = Array.isArray(emailsList)
          ? emailsList.find((item) => item.delay_days === 0)
          : null

        if (d0Email && d0Email.assunto && d0Email.corpo) {
          const mail = new MailerMessage()
          mail.from = {
            address: 'nao-responda@mudarcurso.com.br',
            name: 'Comunidade MudarCurso',
          }
          mail.to = [{ address: email, name: nome }]
          mail.subject = d0Email.assunto.replace('{nome}', nome)

          const htmlBody =
            '<div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e1b4b; background-color: #faf5ff; border-radius: 16px; border: 1px solid #e9d5ff;">' +
            '<div style="text-align: center; margin-bottom: 20px;">' +
            '<h2 style="color: #6b21a8; margin: 0; font-size: 22px;">' +
            landing.getString('nome') +
            '</h2>' +
            '<p style="color: #7e22ce; font-size: 13px; margin-top: 4px;">Comunidade MudarCurso Oficial</p>' +
            '</div>' +
            '<div style="background: #ffffff; padding: 20px; border-radius: 12px; border: 1px solid #f3e8ff;">' +
            '<p style="font-size: 15px; line-height: 1.6; white-space: pre-wrap;">' +
            d0Email.corpo.replace('{nome}', nome) +
            '</p>' +
            (d0Email.cta_text && d0Email.cta_url
              ? '<div style="text-align: center; margin: 28px 0 10px;">' +
                '<a href="' +
                d0Email.cta_url +
                '" style="background: linear-gradient(135deg, #8b5cf6, #6d28d9); color: #ffffff; font-weight: bold; text-decoration: none; padding: 14px 28px; border-radius: 9999px; display: inline-block; box-shadow: 0 4px 12px rgba(139, 92, 246, 0.4); font-size: 14px;">' +
                d0Email.cta_text +
                '</a>' +
                '</div>'
              : '') +
            '</div>' +
            '<p style="font-size: 11px; text-align: center; color: #a855f7; margin-top: 18px;">Enviado com carinho pela equipe MudarCurso · © ' +
            new Date().getFullYear() +
            '</p>' +
            '</div>'

          mail.html = htmlBody
          $app.newMailClient().send(mail)

          // Atualizar stats de enviados
          try {
            const currentStats = sequences[0].get('stats') || {}
            currentStats.enviados = (currentStats.enviados || 0) + 1
            sequences[0].set('stats', currentStats)
            $app.save(sequences[0])
          } catch (_) {}
        }
      }
    } catch (mailErr) {
      console.log('Aviso ao enviar e-mail D+0 do lead:', String(mailErr))
    }

    return e.json(200, {
      success: true,
      message: 'Lead cadastrado com sucesso!',
      lead_id: newLead.id,
    })
  } catch (err) {
    console.log('Erro ao capturar lead:', String(err && (err.message || err)))
    return e.badRequestError('Erro ao registrar lead da página.')
  }
})

// 4. CRON RECORRENTE: Processamento da Régua de Follow-up (D+2, D+4...)
// Executa a cada 6 horas para checar leads que completaram o intervalo
cronAdd('landing-followup-sequences-runner', '0 */6 * * *', () => {
  try {
    console.log('Iniciando processamento de réguas de follow-up de landing pages...')
    const sequences = $app.findRecordsByFilter(
      'followup_sequences',
      'ativo = true',
      '-created',
      100,
      0,
    )

    for (const seq of sequences) {
      const landingId = seq.getString('landing')
      const emails = seq.get('emails') || []
      if (!Array.isArray(emails) || emails.length === 0) continue

      // Buscar landing
      let landing = null
      try {
        landing = $app.findRecordById('landing_pages', landingId)
      } catch (_) {
        continue
      }

      // Buscar leads desta landing
      const leads = $app.findRecordsByFilter(
        'landing_leads',
        `landing = '${landingId}'`,
        '-created',
        200,
        0,
      )

      const now = Date.now()
      for (const lead of leads) {
        const createdTime = new Date(lead.getString('created')).getTime()
        const daysSinceLead = Math.floor((now - createdTime) / (24 * 60 * 60 * 1000))
        const leadMeta = lead.get('metadata') || {}
        const sentEmails = leadMeta.sent_followups || []

        for (const emailDef of emails) {
          const delay = emailDef.delay_days || 0
          if (delay === 0) continue // D+0 já é enviado na captura imediata

          // Se atingiu o delay e ainda não recebeu esse e-mail
          if (daysSinceLead >= delay && sentEmails.indexOf(delay) === -1) {
            try {
              const leadEmail = lead.getString('email')
              const leadName = lead.getString('nome') || 'Aluno'
              const mail = new MailerMessage()
              mail.from = {
                address: 'nao-responda@mudarcurso.com.br',
                name: 'Comunidade MudarCurso',
              }
              mail.to = [{ address: leadEmail, name: leadName }]
              mail.subject = (emailDef.assunto || '').replace('{nome}', leadName)

              const htmlBody =
                '<div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e1b4b; background-color: #faf5ff; border-radius: 16px; border: 1px solid #e9d5ff;">' +
                '<div style="text-align: center; margin-bottom: 20px;">' +
                '<h2 style="color: #6b21a8; margin: 0; font-size: 22px;">' +
                landing.getString('nome') +
                '</h2>' +
                '</div>' +
                '<div style="background: #ffffff; padding: 20px; border-radius: 12px; border: 1px solid #f3e8ff;">' +
                '<p style="font-size: 15px; line-height: 1.6; white-space: pre-wrap;">' +
                (emailDef.corpo || '').replace('{nome}', leadName) +
                '</p>' +
                (emailDef.cta_text && emailDef.cta_url
                  ? '<div style="text-align: center; margin: 28px 0 10px;">' +
                    '<a href="' +
                    emailDef.cta_url +
                    '" style="background: linear-gradient(135deg, #8b5cf6, #6d28d9); color: #ffffff; font-weight: bold; text-decoration: none; padding: 14px 28px; border-radius: 9999px; display: inline-block; box-shadow: 0 4px 12px rgba(139, 92, 246, 0.4); font-size: 14px;">' +
                    emailDef.cta_text +
                    '</a>' +
                    '</div>'
                  : '') +
                '</div>' +
                '</div>'

              mail.html = htmlBody
              $app.newMailClient().send(mail)

              sentEmails.push(delay)
              leadMeta.sent_followups = sentEmails
              lead.set('metadata', leadMeta)
              $app.save(lead)

              const currentStats = seq.get('stats') || {}
              currentStats.enviados = (currentStats.enviados || 0) + 1
              seq.set('stats', currentStats)
              $app.save(seq)
            } catch (sendErr) {
              console.log('Falha ao enviar follow-up:', String(sendErr))
            }
          }
        }
      }
    }
  } catch (globalErr) {
    console.log('Erro geral no cron landing-followup-sequences-runner:', String(globalErr))
  }
})

// 5. ENDPOINT PÚBLICO: sitemap.xml com páginas de vendas publicadas e cursos
routerAdd('GET', '/backend/v1/sitemap.xml', (e) => {
  try {
    const domain = 'https://www.mudarcurso.com.br'
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n'
    xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'

    // Páginas institucionais fixas e hubs da comunidade
    const staticRoutes = [
      { loc: '/', priority: '1.0', changefreq: 'daily' },
      { loc: '/comunidade', priority: '0.95', changefreq: 'daily' },
      { loc: '/comunidade/feed', priority: '0.9', changefreq: 'always' },
      { loc: '/comunidade/sala-de-aula', priority: '0.85', changefreq: 'daily' },
      { loc: '/comunidade/ranking', priority: '0.8', changefreq: 'daily' },
      { loc: '/comunidade/carreiras', priority: '0.8', changefreq: 'weekly' },
      { loc: '/comunidade/series', priority: '0.8', changefreq: 'weekly' },
      { loc: '/catalogo', priority: '0.9', changefreq: 'daily' },
      { loc: '/quiz-carreira', priority: '0.7', changefreq: 'monthly' },
      { loc: '/validar', priority: '0.6', changefreq: 'monthly' },
      { loc: '/typing-lab', priority: '0.6', changefreq: 'monthly' },
    ]
    for (const r of staticRoutes) {
      xml += '  <url>\n'
      xml += '    <loc>' + domain + r.loc + '</loc>\n'
      xml += '    <changefreq>' + r.changefreq + '</changefreq>\n'
      xml += '    <priority>' + r.priority + '</priority>\n'
      xml += '  </url>\n'
    }

    // Cursos reais ativos da coleção courses (/cursos/:slug)
    try {
      const courses = $app.findRecordsByFilter('courses', 'active = true', 'title', 500, 0)

      for (const c of courses) {
        const rawSlug = (c.getString('slug') || '').trim()
        if (!rawSlug) continue
        const cleanSlug = rawSlug.indexOf('/') === 0 ? rawSlug.substring(1) : rawSlug

        const updated = c.getString('updated') || ''
        const lastMod = updated ? updated.split('T')[0] || updated.split(' ')[0] : ''

        xml += '  <url>\n'
        xml += '    <loc>' + domain + '/cursos/' + cleanSlug + '</loc>\n'
        if (lastMod) {
          xml += '    <lastmod>' + lastMod + '</lastmod>\n'
        }
        xml += '    <changefreq>weekly</changefreq>\n'
        xml += '    <priority>0.8</priority>\n'
        xml += '  </url>\n'
      }
    } catch (courseErr) {
      console.log('Aviso ao consultar cursos para sitemap:', String(courseErr))
    }

    // Landing pages publicadas (apenas com robots indexável)
    try {
      const landings = $app.findRecordsByFilter(
        'landing_pages',
        "status = 'publicada'",
        '-updated',
        500,
        0,
      )

      for (const lp of landings) {
        const slug = lp.getString('slug')
        const robots = lp.getString('robots') || ''
        if (robots.indexOf('noindex') !== -1) continue

        const updated = lp.getString('updated') || new Date().toISOString()
        const lastMod = updated.split('T')[0] || updated.split(' ')[0]

        xml += '  <url>\n'
        xml += '    <loc>' + domain + '/lp/' + slug + '</loc>\n'
        xml += '    <lastmod>' + lastMod + '</lastmod>\n'
        xml += '    <changefreq>weekly</changefreq>\n'
        xml += '    <priority>0.9</priority>\n'
        xml += '  </url>\n'
      }
    } catch (lpErr) {
      console.log('Aviso ao consultar landing pages para sitemap:', String(lpErr))
    }

    xml += '</urlset>'

    return e.string(200, xml, 'application/xml; charset=utf-8')
  } catch (err) {
    console.log('Erro ao gerar sitemap:', String(err && (err.message || err)))
    return e.badRequestError('Erro ao gerar sitemap.')
  }
})
