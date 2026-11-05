// pocketbase/hooks/typing_lab_ai.js
// Endpoints dedicados para IA Avançada do Typing Lab (/typing-lab)
// Restrito a admin_master (comportamento nativo do portal MudarCurso)

routerAdd(
  'POST',
  '/backend/v1/typing-lab/generate-exercise',
  (e) => {
    try {
      const user = e.auth
      if (!user) {
        return e.unauthorizedError('Autenticação necessária para acessar a IA do Typing Lab.')
      }

      // Validação estrita de admin_master
      const isAdminMaster =
        user.role === 'admin_master' ||
        user.role === 'admin' ||
        user.email === 'ronaldoconectinove@gmail.com'

      if (!isAdminMaster) {
        return e.forbiddenError('Acesso restrito ao Administrador Master.')
      }

      const body = e.requestInfo().body || {}
      const topic = typeof body.topic === 'string' ? body.topic.trim() : 'Geral'
      const difficulty = typeof body.difficulty === 'string' ? body.difficulty : 'intermediario'
      const lengthType = typeof body.length_type === 'string' ? body.length_type : 'medio'
      const customPrompt = typeof body.prompt === 'string' ? body.prompt.trim() : ''
      const focusKeys = typeof body.focus_keys === 'string' ? body.focus_keys.trim() : ''

      const wordTarget = lengthType === 'curto' ? 40 : lengthType === 'longo' ? 120 : 75

      const systemPrompt =
        'Você é o orientador pedagógico de digitação do Portal Comunidade MudarCurso.\n' +
        'Sua função é gerar textos de treino de digitação no teclado ABNT2 em Português do Brasil.\n' +
        'O texto deve ser claro, sem erros gramaticais, com pontuação natural e motivador.\n' +
        'Se foram especificadas teclas de foco ou calcanhar de aquiles, force palavras que usem essas teclas naturalmente.\n' +
        'Você DEVE responder ESTRITAMENTE em formato JSON puro, sem markdown, sem delimitadores ```json.\n' +
        'O formato JSON obrigatório:\n' +
        '{\n' +
        '  "title": "Título curto do exercício",\n' +
        '  "category": "Categoria (ex: Redação, Concursos, Informática, Teclas Guia)",\n' +
        '  "level": "iniciante | intermediario | avancado",\n' +
        '  "content": "Texto corrido de prática com cerca de ' +
        wordTarget +
        ' palavras.",\n' +
        '  "target_wpm": 45,\n' +
        '  "pedagogical_focus": "Explicação breve de qual habilidade o texto treina",\n' +
        '  "focus_keys": ["a", "s", "d"]\n' +
        '}'

      const userPrompt =
        `Gere um exercício de digitação para o nível "${difficulty}".\n` +
        `Tema ou contexto: "${topic}".\n` +
        (focusKeys ? `Priorize treino nestas teclas específicas: "${focusKeys}".\n` : '') +
        (customPrompt ? `Instrução adicional do instrutor: "${customPrompt}".\n` : '') +
        `O texto deve conter aproximadamente ${wordTarget} palavras em português formal/prático.`

      let aiResult = null

      try {
        if (typeof $ai !== 'undefined' && $ai && typeof $ai.chat === 'function') {
          const completion = $ai.chat({
            model: 'fast',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
          })

          const rawContent = completion?.choices?.[0]?.message?.content || ''
          const cleaned = rawContent
            .replace(/^```json\s*/i, '')
            .replace(/^```\s*/i, '')
            .replace(/\s*```$/i, '')
            .trim()

          aiResult = JSON.parse(cleaned)
        }
      } catch (aiErr) {
        console.log('[TypingLab AI] Falha ao chamar $ai.chat:', String(aiErr))
      }

      // Fallback pedagógico contextual caso a IA remota não responda
      if (!aiResult || !aiResult.content) {
        const fallbacks = {
          concursos: {
            title: 'Direito Constitucional — Princípios Fundamentais',
            category: 'Concursos Públicos',
            level: difficulty,
            content:
              'A República Federativa do Brasil rege-se nas suas relações internacionais pelos princípios da independência nacional, prevalência dos direitos humanos, autodeterminação dos povos e não-intervenção. A prática constante consolida o domínio técnico das normas e acelera a velocidade no teclado.',
            target_wpm: 45,
            pedagogical_focus: 'Vocabulário jurídico formal e pontuação pausada',
            focus_keys: ['c', 'p', 'd', 'r'],
          },
          informatica: {
            title: 'Sistemas Operacionais e Gestão de Arquivos',
            category: 'Informática Profissional',
            level: difficulty,
            content:
              'No ambiente corporativo moderno, a organização eficiente de pastas e atalhos de teclado garante alta produtividade diária. Praticar a digitação de termos técnicos desenvolve agilidade motora e precisão visual para programadores e analistas de dados.',
            target_wpm: 50,
            pedagogical_focus: 'Terminologia técnica de tecnologia e agilidade visual',
            focus_keys: ['t', 'e', 'c', 'l'],
          },
          padrao: {
            title: `Prática Focada — ${topic}`,
            category: 'Produtividade & Escrita',
            level: difficulty,
            content:
              'A postura adequada diante do teclado, combinada ao descanso correto dos pulsos sobre as teclas guia, permite digitar sem esforço visual contínuo. Ao manter um ritmo estável em vez de acelerar bruscamente, o índice de acerto sobe para além de noventa e cinco por cento.',
            target_wpm: 40,
            pedagogical_focus: 'Ritmo homogêneo e postura ergonômica',
            focus_keys: ['a', 's', 'd', 'f', 'j', 'k', 'l'],
          },
        }

        const chosenKey = topic.toLowerCase().includes('concurs')
          ? 'concursos'
          : topic.toLowerCase().includes('inform') || topic.toLowerCase().includes('tec')
            ? 'informatica'
            : 'padrao'

        aiResult = fallbacks[chosenKey]
      }

      return e.json(200, {
        success: true,
        data: aiResult,
        generated_at: new Date().toISOString(),
      })
    } catch (err) {
      console.log('[TypingLab AI] Erro geral ao gerar exercício:', String(err))
      return e.json(500, {
        success: false,
        error: String(err?.message || err),
      })
    }
  },
  $apis.activityLogger($app),
)

// Endpoint 2: Análise de Desempenho e Diagnóstico com Dicas Personalizadas
routerAdd(
  'POST',
  '/backend/v1/typing-lab/analyze-performance',
  (e) => {
    try {
      const user = e.auth
      if (!user) {
        return e.unauthorizedError('Autenticação necessária.')
      }

      const isAdminMaster =
        user.role === 'admin_master' ||
        user.role === 'admin' ||
        user.email === 'ronaldoconectinove@gmail.com'

      if (!isAdminMaster) {
        return e.forbiddenError('Acesso restrito ao Administrador Master.')
      }

      const body = e.requestInfo().body || {}
      const wpm = Number(body.wpm) || 0
      const accuracy = Number(body.accuracy) || 0
      const errors = Number(body.errors) || 0
      const durationSeconds = Number(body.duration_seconds) || 60
      const topMistakes = Array.isArray(body.top_mistakes) ? body.top_mistakes : []
      const lessonTitle =
        typeof body.lesson_title === 'string' ? body.lesson_title : 'Prática Livre'

      const mistakesStr = topMistakes
        .map((m) => `${m.key || m.char || '?'}: ${m.count || m.errors || 1} erro(s)`)
        .join(', ')

      const systemPrompt =
        'Você é o orientador pedagógico de digitação sênior do Portal Comunidade MudarCurso.\n' +
        'Analise os dados de desempenho de um aluno de digitação e forneça um relatório pedagógico rico, humano e acionável.\n' +
        'Responda ESTRITAMENTE em formato JSON puro, sem blocos markdown ```json.\n' +
        'Formato esperado:\n' +
        '{\n' +
        '  "summary": "Resumo executivo do desempenho em 2 frases.",\n' +
        '  "classification": "Excelente | Bom Ritmo | Requer Atenção | Crítico",\n' +
        '  "strengths": ["Ponto forte 1", "Ponto forte 2"],\n' +
        '  "weaknesses": ["Ponto a melhorar 1", "Ponto a melhorar 2"],\n' +
        '  "tips": ["Dica prática 1", "Dica prática 2", "Dica prática 3"],\n' +
        '  "recommended_drill": "Descrição de uma rotina de 5 minutos recomendada",\n' +
        '  "practice_text": "Texto curto de treino corretivo (cerca de 30 a 50 palavras) focando nas teclas problemáticas."\n' +
        '}'

      const userPrompt =
        `Dados da sessão:\n` +
        `- Lição: ${lessonTitle}\n` +
        `- Velocidade média: ${wpm} WPM\n` +
        `- Precisão: ${accuracy}%\n` +
        `- Erros totais: ${errors}\n` +
        `- Duração: ${durationSeconds} segundos\n` +
        `- Teclas com mais falhas: ${mistakesStr || 'Nenhuma tecla crítica detectada'}\n` +
        `Gere o diagnóstico pedagógico com exercício corretivo adaptativo.`

      let analysisResult = null

      try {
        if (typeof $ai !== 'undefined' && $ai && typeof $ai.chat === 'function') {
          const completion = $ai.chat({
            model: 'fast',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
          })

          const rawContent = completion?.choices?.[0]?.message?.content || ''
          const cleaned = rawContent
            .replace(/^```json\s*/i, '')
            .replace(/^```\s*/i, '')
            .replace(/\s*```$/i, '')
            .trim()

          analysisResult = JSON.parse(cleaned)
        }
      } catch (aiErr) {
        console.log('[TypingLab AI] Falha ao analisar com $ai.chat:', String(aiErr))
      }

      if (!analysisResult || !analysisResult.summary) {
        const isHighAccuracy = accuracy >= 95
        const isGoodWpm = wpm >= 40

        analysisResult = {
          summary: `Sessão concluída a ${wpm} WPM com ${accuracy}% de precisão. ${
            isHighAccuracy
              ? 'Excelente controle motriz e firmeza no teclado.'
              : 'O foco principal deve ser reduzir a pressa para estabilizar a taxa de acerto acima de 95%.'
          }`,
          classification:
            isHighAccuracy && isGoodWpm
              ? 'Excelente'
              : isHighAccuracy
                ? 'Bom Ritmo'
                : 'Requer Atenção',
          strengths: [
            isGoodWpm ? 'Boa cadência de batidas por minuto' : 'Ritmo inicial constante',
            isHighAccuracy
              ? 'Excelente memória muscular nas teclas guia'
              : 'Continuidade mantida durante o exercício',
          ],
          weaknesses: [
            accuracy < 92
              ? 'Ansiedade na digitação provocando trocas de caracteres'
              : 'Leve oscilação no ritmo',
            topMistakes.length > 0
              ? `Hesitação nas teclas: ${topMistakes
                  .slice(0, 3)
                  .map((m) => m.key || m.char)
                  .join(', ')}`
              : 'Transição entre fileiras superior e inferior',
          ],
          tips: [
            'Respire fundo e diminua a velocidade em 10% para zerar o uso de Backspace.',
            'Mantenha os dedos indicadores repousando nas teclas de referência F e J.',
            'Fixe a visão na tela e evite olhar para o teclado mecânico.',
          ],
          recommended_drill:
            'Faça 3 repetições de 60 segundos com velocidade moderada, priorizando 100% de precisão.',
          practice_text:
            'A disciplina diária de dez minutos consolida a memória muscular dos dedos. Digitar com tranquilidade sem pressionar teclas fora de hora é o verdadeiro segredo dos profissionais de alto rendimento.',
        }
      }

      return e.json(200, {
        success: true,
        data: analysisResult,
        analyzed_at: new Date().toISOString(),
      })
    } catch (err) {
      console.log('[TypingLab AI] Erro geral ao analisar desempenho:', String(err))
      return e.json(500, {
        success: false,
        error: String(err?.message || err),
      })
    }
  },
  $apis.activityLogger($app),
)

// Endpoint 3: Registro de feedback (útil / não útil) da IA
routerAdd(
  'POST',
  '/backend/v1/typing-lab/feedback',
  (e) => {
    try {
      const user = e.auth
      if (!user) {
        return e.unauthorizedError('Autenticação necessária.')
      }

      const body = e.requestInfo().body || {}
      const useful = Boolean(body.useful)
      const feature = typeof body.feature === 'string' ? body.feature : 'exercise_generator'
      const feedbackNotes = typeof body.notes === 'string' ? body.notes.trim() : ''
      const promptContext = typeof body.context === 'string' ? body.context : ''

      // Registro nos logs do sistema para aprendizado contínuo
      console.log(
        `[TypingLab AI Feedback] Usuário ${user.email} marcou ${useful ? 'ÚTIL' : 'NÃO ÚTIL'} para ${feature}. Notas: ${feedbackNotes}. Contexto: ${promptContext.slice(0, 80)}`,
      )

      return e.json(200, {
        success: true,
        message: 'Feedback registrado com sucesso.',
        useful,
        recorded_at: new Date().toISOString(),
      })
    } catch (err) {
      return e.json(500, {
        success: false,
        error: String(err?.message || err),
      })
    }
  },
  $apis.activityLogger($app),
)
