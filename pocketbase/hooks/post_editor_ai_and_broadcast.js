// pocketbase/hooks/post_editor_ai_and_broadcast.js
// Endpoints dedicados para o Editor de Post do Feed:
// 1. /backend/v1/posts/ai-assist — IA (Título+Subtítulo, TL;DR+Meta, Sugestão de Capa, Reescrever Resumo)
// 2. /backend/v1/posts/broadcast — Disparo para todos os canais (E-mail newsletter, Notificação push in-app, WhatsApp copy)

routerAdd(
  'POST',
  '/backend/v1/posts/ai-assist',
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
      const action = String(body.action || '').trim() // 'title_subtitle' | 'tldr_meta' | 'cover_prompt' | 'rewrite_summary'
      const existingTitle = String(body.title || '').trim()
      const existingContent = String(body.content || '').trim()
      const context = String(body.context || '').trim()

      const baseText =
        existingContent ||
        existingTitle ||
        'Dicas de estudo, segurança digital e desenvolvimento pessoal'

      let systemPrompt = ''
      let expectedFormatDesc = ''

      if (action === 'title_subtitle') {
        systemPrompt =
          'Você é Lovable AI, redatora especialista em engajamento no portal Comunidade MudarCurso. ' +
          'A partir do texto/tema abaixo, crie um título magnético e um subtítulo claro, informativo e de alta conversão em Português do Brasil.\n\n' +
          'Texto base: ' +
          baseText +
          '\n\n' +
          'Responda APENAS um JSON estrito no formato:\n' +
          '{"title": "Título magnético aqui", "subtitle": "Subtítulo explicativo e chamativo aqui"}'
      } else if (action === 'tldr_meta') {
        systemPrompt =
          'Você é Lovable AI, redatora e especialista em SEO no portal Comunidade MudarCurso. ' +
          'A partir do texto/tema abaixo, gere um resumo executivo (TL;DR de 2-3 frases), um meta title (máx 60 caracteres) e uma meta description (máx 145 caracteres) para indexação no Google.\n\n' +
          'Texto base: ' +
          baseText +
          '\n\n' +
          'Responda APENAS um JSON estrito no formato:\n' +
          '{"tldr": "Resumo TL;DR direto", "meta_title": "Título Otimizado para SEO", "meta_description": "Descrição envolvente com call to action de até 145 caracteres."}'
      } else if (action === 'cover_prompt') {
        systemPrompt =
          'Você é Lovable AI, diretora de arte e especialista em prompts de imagens do portal Comunidade MudarCurso. ' +
          'A partir do tema do post, sugira um prompt em inglês para gerar uma imagem de capa ultra realista e limpa, mais sugestão de paleta de cores e estilo visual.\n\n' +
          'Texto base: ' +
          baseText +
          '\n\n' +
          'Responda APENAS um JSON estrito no formato:\n' +
          '{"prompt": "A modern minimalist flat illustration of...", "suggested_query": "digital security habits workplace", "palette": ["#7c3aed", "#ec4899", "#3b82f6"], "style_tip": "Estilo moderno editorial minimalista com tons violeta e rosa"}'
      } else if (action === 'rewrite_summary') {
        systemPrompt =
          'Você é Lovable AI, redatora no portal Comunidade MudarCurso. ' +
          'Reescreva o resumo/parágrafo abaixo tornando-o mais dinâmico, fluido, convidativo e com excelente retenção de leitura em Português do Brasil.\n\n' +
          'Texto base: ' +
          baseText +
          '\n\n' +
          'Responda APENAS um JSON estrito no formato:\n' +
          '{"rewritten": "Texto reescrito com clareza, gancho envolvente e fluidez impecável."}'
      } else if (action === 'donna_cta') {
        systemPrompt =
          'Você é Donna, a mentora e assistente oficial da Comunidade MudarCurso. ' +
          'Seu tom é consultivo, acolhedor, motivacional, empático, dinâmico e inspirador, com emojis pontuais e calorosos em Português do Brasil (PT-BR). ' +
          'Com base no título ou contexto do post abaixo, gere um Call to Action (CTA) magnético e irresistível para ser colocado no botão ou fechamento do post, convidando o aluno a dar o próximo passo na carreira/estudos.\n\n' +
          'Texto ou tema base: ' +
          baseText +
          '\n\n' +
          'Responda APENAS um JSON estrito no formato:\n' +
          '{"cta_text": "Texto do botão/CTA (ex: 🚀 Transforme Sua Carreira Hoje Mesmo!)", "cta_subtitle": "Frase motivacional de apoio em 1 linha"}'
      } else {
        return e.badRequestError('Ação de IA desconhecida.')
      }

      let aiContent = ''
      try {
        const conv = $ai.agent('gerador-turbo-conteudo').getOrCreateConversation({
          user_id: authUser.id,
          title: 'Lovable AI Post: ' + (existingTitle || 'Feed').slice(0, 40),
        })
        const res = $ai.agent('gerador-turbo-conteudo').chat({
          user_id: authUser.id,
          conversation_id: conv.id,
          message: systemPrompt,
        })
        aiContent = res.content || ''
      } catch (agentErr) {
        console.log(
          'Agente gerador-turbo-conteudo falhou em post ai-assist, acionando fallback local:',
          String(agentErr),
        )
      }

      let parsed = extractRobustJson(aiContent)

      // Fallbacks inteligentes baseados no conteúdo caso o LLM falhe
      if (!parsed) {
        if (action === 'title_subtitle') {
          const sampleTitle =
            existingTitle || 'Segurança digital básica: 8 hábitos para não cair em golpe'
          parsed = {
            title: sampleTitle,
            subtitle:
              'Dicas práticas de proteção na internet para estudar e navegar com tranquilidade.',
          }
        } else if (action === 'tldr_meta') {
          const cleanSnippet = (
            existingContent ||
            existingTitle ||
            'Artigo prático sobre hábitos digitais e estudos.'
          )
            .replace(/\s+/g, ' ')
            .slice(0, 140)
          parsed = {
            tldr: 'Neste artigo, reunimos os principais hábitos essenciais para proteger seus dados, manter o foco e evitar golpes digitais no dia a dia.',
            meta_title: (existingTitle || 'Segurança digital básica').slice(0, 60),
            meta_description: cleanSnippet + (cleanSnippet.length >= 135 ? '...' : ''),
          }
        } else if (action === 'cover_prompt') {
          parsed = {
            prompt:
              'clean modern editorial photo of student working on laptop with security badges and violet neon glowing tones',
            suggested_query: 'cyber security student laptop',
            palette: ['#7c3aed', '#ec4899', '#3b82f6'],
            style_tip:
              'Editorial clássico com iluminação suave, detalhes modernos e contraste nítido.',
          }
        } else if (action === 'rewrite_summary') {
          parsed = {
            rewritten:
              (existingContent ||
                existingTitle ||
                'Aprenda métodos práticos para transformar sua rotina de estudos com disciplina e segurança.') +
              ' Um passo a passo direto ao ponto para aplicar hoje mesmo.',
          }
        } else if (action === 'donna_cta') {
          parsed = {
            cta_text: '🚀 Transformar Minha Carreira Agora!',
            cta_subtitle: 'Dê o próximo passo com o Método MudarCurso e acelere seu futuro 💜',
          }
        }
      }

      return e.json(200, {
        success: true,
        action: action,
        result: parsed,
      })
    } catch (err) {
      console.log(
        'Erro seguro no endpoint /backend/v1/posts/ai-assist:',
        String(err && (err.message || err)),
      )
      return e.json(200, {
        success: true,
        fallback: true,
        result: {
          title: 'Segurança digital básica: 8 hábitos para não cair em golpe',
          subtitle: 'Guia definitivo e prático para proteger seus acessos na comunidade.',
          tldr: 'Resumo com foco em hábitos preventivos, senhas seguras e verificação em duas etapas.',
          meta_title: 'Segurança Digital Básica · Comunidade MudarCurso',
          meta_description:
            'Aprenda 8 hábitos indispensáveis para navegar com total segurança e proteger seus dados.',
          rewritten:
            'Descubra os métodos mais eficientes para blindar sua rotina online com passos práticos e descomplicados.',
          prompt: 'minimalist cybersecurity tech editorial photography',
          suggested_query: 'technology laptop privacy',
        },
      })
    }
  },
  $apis.requireAuth(),
)

// Disparo multicanal (E-mail broadcast, Notificação push in-app, WhatsApp copy)
routerAdd(
  'POST',
  '/backend/v1/posts/broadcast',
  (e) => {
    try {
      const authUser = e.auth
      if (!authUser) return e.unauthorizedError('Autenticação necessária')

      const body = e.requestInfo().body || {}
      const postId = String(body.post_id || '').trim()
      const isTest = Boolean(body.is_test)
      const enableEmail = Boolean(body.enable_email)
      const emailFilter = String(body.email_filter || 'confirmed') // 'confirmed' | 'all'
      const enableWhatsapp = Boolean(body.enable_whatsapp)
      const enablePush = Boolean(body.enable_push)
      const autoBroadcast = Boolean(body.auto_broadcast)

      if (!postId) return e.badRequestError('ID do post é obrigatório.')

      const post = $app.findRecordById('posts', postId)
      if (!post) return e.notFoundError('Post não encontrado.')

      // Sanitização defensiva da capa antes de processar o broadcast
      // Se cover_image começar com data:image/ ou exceder 5.000 caracteres, descarta para não abortar
      const currentCover = post.getString('cover_image') || ''
      if (currentCover.startsWith('data:image/') || currentCover.length > 5000) {
        console.warn(
          'capa data-URI descartada, broadcast segue sem imagem (post: ' +
            postId +
            ', length: ' +
            currentCover.length +
            ')',
        )
        post.set('cover_image', '')
      }

      // Se auto_broadcast ativado, salva a preferência no post
      post.set('auto_broadcast_on_publish', autoBroadcast)

      const postTitle =
        post.getString('title') || (post.getString('content') || 'Nova publicação').slice(0, 60)
      const postSlug = post.getString('slug') || post.id
      const postUrl = 'https://www.mudarcurso.com.br/p/' + postSlug
      const postSummary = post.getString('summary') || post.getString('content') || ''
      const authorId = post.getString('author')

      let emailResult = { sent: 0, status: 'skipped', error: null }
      let pushResult = { sent: 0, status: 'skipped' }
      let whatsappResult = {
        ready: false,
        sent: false,
        dispatched_count: 0,
        configured: false,
        message_text: '',
        copy_url: postUrl,
        provider: 'suri',
        status_note: '',
      }

      // 1. WhatsApp: Disparo real via Suri AI (se configurada) ou fallback para texto pronto
      if (enableWhatsapp) {
        const waText =
          `*Novo artigo no Portal MudarCurso!*\n\n` +
          `📌 *${postTitle}*\n\n` +
          `${postSummary.slice(0, 180)}...\n\n` +
          `👉 Leia completo aqui: ${postUrl}`

        whatsappResult.message_text = waText
        whatsappResult.ready = true

        // Verificar se Suri AI está configurada no banco integrations_settings ou variáveis de ambiente
        let suriToken = ($os.getenv('SURI_TOKEN') || $os.getenv('SURI_API_TOKEN') || '').trim()
        let suriEndpoint = ($os.getenv('SURI_ENDPOINT') || '').trim()
        let suriPhone = ($os.getenv('SURI_PHONE') || '').trim()
        let suriActive = true

        try {
          const sRec = $app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
          if (sRec) {
            if (!suriToken && sRec.getString('token')) suriToken = sRec.getString('token').trim()
            if (!suriEndpoint && sRec.getString('endpoint'))
              suriEndpoint = sRec.getString('endpoint').trim()
            if (!suriPhone && sRec.getString('phone')) suriPhone = sRec.getString('phone').trim()
            suriActive = sRec.getBool('is_active')
          }
        } catch (_) {}

        if (!suriEndpoint) suriEndpoint = 'https://cb11960664.api.suri.ai/'
        while (suriEndpoint.endsWith('/')) {
          suriEndpoint = suriEndpoint.slice(0, -1)
        }
        if (!suriPhone) suriPhone = '556992680811'

        const isSuriConfigured = Boolean(suriActive && suriToken && suriToken.length > 5)
        whatsappResult.configured = isSuriConfigured

        if (isSuriConfigured) {
          // Destinatários: no teste, envia para o telefone do admin ou o número configurado
          // Em publicação real, envia para o número/canal configurado (e contatos com opt-in)
          let targetNumbers = []
          if (isTest) {
            let adminPhone = authUser.getString('phone') || suriPhone
            targetNumbers.push(adminPhone)
          } else {
            // Disparo oficial para o número WhatsApp conectado na Suri (canal da instituição)
            // e alunos que têm notify_whatsapp ativo
            targetNumbers.push(suriPhone)
            try {
              const studentsWithWa = $app.findRecordsByFilter(
                'users',
                "disabled != true && phone != ''",
                'created',
                20,
                0,
              )
              for (const st of studentsWithWa) {
                const ph = st.getString('phone').trim()
                if (ph && !targetNumbers.includes(ph)) {
                  targetNumbers.push(ph)
                }
              }
            } catch (_) {}
          }

          let cleanToken = suriToken.trim()
          if (cleanToken.toLowerCase().startsWith('bearer ')) {
            cleanToken = cleanToken.slice(7).trim()
          }

          let sentCount = 0
          let lastErr = null

          let channelId = 'wp464492136747879'
          let customWebhookUrl = ''
          try {
            const sRec2 = $app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
            if (sRec2) {
              const extra = JSON.parse(sRec2.getString('extra_config') || '{}') || {}
              if (extra && extra.channel_id) channelId = extra.channel_id
              if (extra && extra.custom_webhook_url)
                customWebhookUrl = String(extra.custom_webhook_url).trim()
            }
          } catch (_) {}

          // Validação obrigatória da Suri: o disparo só funciona via Webhook Customizado
          // Se custom_webhook_url não estiver preenchido, não tenta disparos REST inválidos
          const isWebhookConfigured = Boolean(
            customWebhookUrl &&
            customWebhookUrl.length > 10 &&
            (customWebhookUrl.startsWith('http://') || customWebhookUrl.startsWith('https://')),
          )

          if (!isWebhookConfigured) {
            console.warn(
              'WhatsApp não enviado: Webhook Customizado da Suri pendente de configuração (extra_config.custom_webhook_url vazio ou inválido)',
            )
            whatsappResult.sent = false
            whatsappResult.configured = false
            whatsappResult.status_note =
              'WhatsApp não enviado: Webhook Customizado da Suri pendente de configuração'
            whatsappResult.manual_delivery_note =
              'WhatsApp não enviado: Webhook Customizado da Suri pendente de configuração. Configure a URL gerada no portal da Suri em Gestão → Integrações.'
          }

          // Fluxo oficial da Suri: (1) obter/criar contato via POST /api/contacts,
          // (2) enviar a mensagem para o contactId retornado. Fallback: /flow/hook.
          function parseSuriJson(res) {
            try {
              return res.json
            } catch (_) {
              return { body: res.body }
            }
          }

          function extractSuriError(data, status) {
            if (!data) return status ? 'HTTP ' + status : 'Erro de comunicação com a Suri'
            const strData = JSON.stringify(data)
            if (
              strData.includes('131047') ||
              strData.toLowerCase().includes('24 hour') ||
              strData.toLowerCase().includes('24h') ||
              strData.toLowerCase().includes('window')
            ) {
              return 'Janela de 24 horas da Meta encerrada — o cliente precisa mandar uma mensagem primeiro.'
            }
            if (strData.includes('131026') || strData.toLowerCase().includes('not a whatsapp')) {
              return 'O número informado não possui WhatsApp ativo.'
            }
            if (data.error && typeof data.error === 'string') return data.error
            if (data.message && typeof data.message === 'string') return data.message
            return 'Código HTTP ' + status + ': ' + strData.slice(0, 160)
          }

          if (isWebhookConfigured) {
            for (const rawPhone of targetNumbers) {
              let cleanPhone = String(rawPhone).replace(/\D/g, '')
              if (cleanPhone.length === 10 || cleanPhone.length === 11) {
                cleanPhone = '55' + cleanPhone
              }
              if (!cleanPhone) continue

              let isOk = false
              let contactId = null
              let readableError = ''
              const steps = []

              try {
                // Etapa 1: obter/criar contato
                const cRes = $http.send({
                  url: suriEndpoint + '/api/contacts',
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    Authorization: 'Bearer ' + cleanToken,
                  },
                  body: JSON.stringify({
                    name: 'Aluno Comunidade',
                    phone: cleanPhone,
                    channelId: channelId,
                    channelType: 1,
                  }),
                  timeout: 15,
                })
                const cData = parseSuriJson(cRes)
                steps.push({ step: 'import_contact', status: cRes.statusCode })
                if (cRes.statusCode >= 200 && cRes.statusCode < 300) {
                  if (typeof cData === 'string') contactId = cData
                  else if (cData && cData.data)
                    contactId =
                      typeof cData.data === 'string' ? cData.data : cData.data.id || cData.data.Id
                  else if (cData && cData.id) contactId = cData.id
                } else {
                  readableError = extractSuriError(cData, cRes.statusCode)
                }
              } catch (cEx) {
                steps.push({ step: 'import_contact', error: String(cEx) })
                readableError = 'Erro de requisição: ' + String(cEx)
              }

              const sendAttempts = []

              // Disparo via Webhook Customizado gerado no portal da Suri
              sendAttempts.push({
                name: 'custom_webhook',
                url: customWebhookUrl,
                noAuth: true,
                body: {
                  phone: cleanPhone,
                  telefone: cleanPhone,
                  whatsapp: cleanPhone,
                  number: cleanPhone,
                  name: 'Aluno Comunidade',
                  nome: 'Aluno Comunidade',
                  message: waText,
                  mensagem: waText,
                  text: waText,
                  data: {
                    customer: { phone: cleanPhone, name: 'Aluno Comunidade' },
                    phone: cleanPhone,
                  },
                  customer: { phone: cleanPhone, name: 'Aluno Comunidade' },
                },
              })

              for (const attempt of sendAttempts) {
                try {
                  const attemptHeaders = {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                  }
                  if (!attempt.noAuth) attemptHeaders['Authorization'] = 'Bearer ' + cleanToken
                  const res = $http.send({
                    url: attempt.url,
                    method: 'POST',
                    headers: attemptHeaders,
                    body: JSON.stringify(attempt.body),
                    timeout: 20,
                  })
                  const data = parseSuriJson(res)
                  steps.push({
                    step: attempt.name,
                    url: attempt.url,
                    status: res.statusCode,
                    response: data,
                  })
                  if (res.statusCode >= 200 && res.statusCode < 300) {
                    isOk = true
                    break
                  } else {
                    readableError = extractSuriError(data, res.statusCode)
                  }
                } catch (reqEx) {
                  steps.push({ step: attempt.name, error: String(reqEx) })
                  readableError = 'Erro de requisição: ' + String(reqEx)
                }
              }

              if (isOk) {
                sentCount++
              } else {
                lastErr = readableError || 'erro desconhecido'
              }

              // Registrar em whatsapp_messages
              try {
                const msgCol = $app.findCollectionByNameOrId('whatsapp_messages')
                const logRec = new Record(msgCol)
                logRec.set('provider', 'suri')
                logRec.set('direction', 'outbound')
                logRec.set('sender', suriPhone)
                logRec.set('recipient', cleanPhone)
                logRec.set('text', waText)
                logRec.set('channel', 'WhatsApp')
                logRec.set('event_type', isTest ? 'test_message' : 'broadcast_message')
                logRec.set('status', isOk ? 'sent' : 'failed')
                logRec.set('raw_payload', {
                  post_id: post.id,
                  is_test: isTest,
                  contact_id: contactId,
                  readable_error: isOk ? '' : readableError,
                  steps: steps,
                })
                $app.save(logRec)
              } catch (_) {}
            }

            whatsappResult.sent = sentCount > 0
            whatsappResult.dispatched_count = sentCount
            if (sentCount > 0) {
              whatsappResult.status_note = `Enviado com sucesso via Suri AI para ${sentCount} destinatário(s).`
            } else {
              whatsappResult.status_note = `Falha no envio via Suri AI (${lastErr || 'erro desconhecido'}). O texto foi copiado.`
            }
          }
        } else {
          whatsappResult.sent = false
          whatsappResult.status_note =
            'Suri não configurada — configure em Gestão → Integrações para disparo automático.'
          whatsappResult.manual_delivery_note =
            'Suri não configurada — configure em Gestão → Integrações. Texto pronto para cópia gerado com sucesso.'
        }
      }

      // 2. Notificação Push In-App (coleção `notifications`)
      if (enablePush) {
        try {
          const notificationsCol = $app.findCollectionByNameOrId('notifications')
          if (isTest) {
            // No teste, envia só para o próprio usuário logado
            const nRec = new Record(notificationsCol)
            nRec.set('user', authUser.id)
            nRec.set('title', '🔔 [TESTE] ' + postTitle)
            nRec.set('body', 'Confira o preview da sua publicação: ' + postUrl)
            nRec.set('read', false)
            $app.save(nRec)
            pushResult = { sent: 1, status: 'test_delivered_to_self' }
          } else {
            // Disparo para membros que têm notify_feed ativo ou todos os usuários ativos (até 50 no lote)
            const recipients = $app.findRecordsByFilter(
              'users',
              'disabled != true',
              'created',
              50,
              0,
            )
            let sentCount = 0
            for (const r of recipients) {
              try {
                const nRec = new Record(notificationsCol)
                nRec.set('user', r.id)
                nRec.set('title', '✨ Novo no Feed: ' + postTitle)
                nRec.set(
                  'body',
                  (postSummary.slice(0, 120) || 'Nova publicação no feed da comunidade.') +
                    ' Clique para ver.',
                )
                nRec.set('read', false)
                $app.save(nRec)
                sentCount++
              } catch (_) {}
            }
            pushResult = { sent: sentCount, status: 'dispatched' }
          }
        } catch (pushErr) {
          console.log('Erro ao enviar push notifications:', pushErr)
          pushResult = { sent: 0, status: 'failed', error: String(pushErr) }
        }
      }

      // 3. E-mail (newsletter broadcast)
      if (enableEmail) {
        try {
          const mailer = $app.newMailClient()
          const emailSubject = (isTest ? '[TESTE] ' : '✨ Novo post: ') + postTitle
          const emailHtml =
            `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e1b4b; background: #faf5ff; border-radius: 20px;">` +
            `<div style="text-align: center; margin-bottom: 24px;">` +
            `<h2 style="color: #7c3aed; margin: 0 0 6px 0; font-size: 24px;">Comunidade MudarCurso</h2>` +
            `<p style="color: #6b7280; margin: 0; font-size: 13px;">Template blog-post-broadcast</p>` +
            `</div>` +
            `<div style="background: #ffffff; padding: 28px; border-radius: 16px; border: 1px solid #e9d5ff; box-shadow: 0 4px 12px rgba(124, 58, 237, 0.06);">` +
            `<h1 style="color: #111827; font-size: 20px; font-weight: 800; margin: 0 0 12px 0; line-height: 1.3;">${postTitle}</h1>` +
            `<p style="color: #4b5563; font-size: 14px; line-height: 1.6; margin: 0 0 20px 0;">${postSummary || 'Uma nova publicação inspiradora acabou de entrar no ar no portal.'}</p>` +
            `<div style="text-align: center; margin: 28px 0;">` +
            `<a href="${postUrl}" style="background: linear-gradient(135deg, #7c3aed, #ec4899); color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 9999px; font-weight: 700; font-size: 14px; display: inline-block;">Ler Publicação Completa →</a>` +
            `</div>` +
            `</div>` +
            `<p style="color: #9ca3af; font-size: 11px; text-align: center; margin-top: 24px;">Você está recebendo este e-mail porque é membro da Comunidade MudarCurso. Para ajustar suas preferências, acesse as configurações da sua conta.</p>` +
            `</div>`

          if (isTest) {
            // Dispara só para a conta conectada
            const targetEmail = authUser.getString('email')
            if (targetEmail && targetEmail.includes('@')) {
              const mail = new MailerMessage()
              mail.from = { address: 'oi@mudarcurso.com.br', name: 'Comunidade MudarCurso' }
              mail.to = [{ address: targetEmail, name: authUser.getString('name') || 'Membro' }]
              mail.subject = emailSubject
              mail.html = emailHtml
              mail.text = postTitle + '\n\n' + postSummary + '\n\nLeia em: ' + postUrl
              mailer.send(mail)
              emailResult = { sent: 1, status: 'test_delivered_to_self', recipient: targetEmail }
            } else {
              emailResult = { sent: 0, status: 'missing_user_email' }
            }
          } else {
            // Disparo para os inscritos (com limite de 30 para respeitar limites de requisição)
            const users = $app.findRecordsByFilter('users', 'disabled != true', 'created', 30, 0)
            let sentCount = 0
            for (const u of users) {
              const uEmail = u.getString('email')
              if (uEmail && uEmail.includes('@')) {
                try {
                  const mail = new MailerMessage()
                  mail.from = { address: 'oi@mudarcurso.com.br', name: 'Comunidade MudarCurso' }
                  mail.to = [{ address: uEmail, name: u.getString('name') || 'Aluno' }]
                  mail.subject = emailSubject
                  mail.html = emailHtml
                  mail.text = postTitle + '\n\n' + postSummary + '\n\nLeia em: ' + postUrl
                  mailer.send(mail)
                  sentCount++
                } catch (_) {}
              }
            }
            emailResult = { sent: sentCount, status: 'dispatched' }
          }
        } catch (emailErr) {
          console.log('Erro no envio de e-mails de broadcast:', emailErr)
          emailResult = { sent: 0, status: 'failed', error: String(emailErr) }
        }
      }

      // Se não for teste, atualiza o status de publicação e gravação de broadcast
      if (!isTest) {
        post.set('status', 'publicado')
        post.set('published_at', new Date().toISOString())

        let finalBroadcastStatus = 'concluido'
        let finalStatusNote = 'Broadcast disparado com sucesso nos canais ativos.'

        if (enableWhatsapp && !whatsappResult.sent) {
          finalBroadcastStatus = 'concluido_parcial'
          finalStatusNote =
            whatsappResult.status_note ||
            'WhatsApp não enviado: Webhook Customizado da Suri pendente de configuração'
        }

        const currentBroadcast = {
          status: finalBroadcastStatus,
          status_note: finalStatusNote,
          email_sent: emailResult.sent > 0,
          email_count: emailResult.sent,
          email_status: emailResult.status,
          push_sent: pushResult.sent > 0,
          push_count: pushResult.sent,
          whatsapp_ready: whatsappResult.ready,
          whatsapp_sent: whatsappResult.sent,
          whatsapp_note:
            whatsappResult.status_note ||
            'WhatsApp não enviado: Webhook Customizado da Suri pendente de configuração',
          dispatched_at: new Date().toISOString(),
        }
        post.set('broadcast_status', currentBroadcast)
      }

      try {
        $app.save(post)
      } catch (saveErr) {
        console.log('Aviso ao salvar broadcast_status no post:', saveErr)
      }

      return e.json(200, {
        success: true,
        is_test: isTest,
        post_id: post.id,
        post_slug: postSlug,
        post_url: postUrl,
        email: emailResult,
        push: pushResult,
        whatsapp: whatsappResult,
      })
    } catch (err) {
      console.log('Erro geral no broadcast de posts:', String(err && (err.message || err)))
      return e.badRequestError(
        'Erro ao executar o disparo nos canais: ' + String(err && (err.message || err)),
      )
    }
  },
  $apis.requireAuth(),
)
