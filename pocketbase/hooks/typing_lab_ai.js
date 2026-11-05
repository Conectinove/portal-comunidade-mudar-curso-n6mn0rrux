// pocketbase/hooks/typing_lab_ai.js
// Endpoints avançados de IA para o Typing Lab (Comunidade Mudar Curso)
// - Geração de exercícios customizados por foco/dificuldade/categoria (texto, ditado, transcrição, código, pontuação)
// - Diagnóstico pedagógico aprofundado (análise por tecla, hesitação, evolução histórica e plano de treino em fases)
// - Sugestões de conteúdo inteligente (posts para o feed, turmas de reforço, desafios temáticos)
// - Feedback e rejeição de sugestões para aprendizado contínuo

routerAdd(
  'POST',
  '/backend/v1/typing-lab/generate-exercise',
  (e) => {
    const authRecord = e.auth
    if (!authRecord || authRecord.getString('role') !== 'admin_master') {
      return e.json(403, { error: 'Acesso restrito ao Administrador Master' })
    }

    const body = e.requestInfo().body || {}
    const targetKeys = Array.isArray(body.target_keys) ? body.target_keys : []
    const difficulty = (body.difficulty || 'intermediario').toString().toLowerCase()
    const category = (body.category || 'texto').toString().toLowerCase() // texto, ditado, transcricao, codigo, pontuacao
    const theme = (body.theme || 'Geral').toString()
    const customPrompt = (body.custom_prompt || '').toString()
    const previousRejectionReason = (body.rejection_reason || '').toString()

    const systemPrompt = `Você é o Master Pedagógico de Digitação e Datilografia da Comunidade Mudar Curso.
Sua missão é gerar exercícios de digitação estruturados em português do Brasil com foco técnico e vocabulário contextualizado.
Responda ESTRITAMENTE em formato JSON válido contendo:
{
  "title": "Título conciso do exercício",
  "category": "${category}",
  "difficulty": "${difficulty}",
  "target_keys": ${JSON.stringify(targetKeys)},
  "text": "Texto completo para o aluno digitar (entre 120 e 350 caracteres, fluido, natural e rico nas teclas solicitadas)",
  "instructions": "Instruções pedagógicas de postura, ritmo ou digitação para esta lição",
  "min_wpm": 25,
  "min_accuracy": 92
}`

    let categoryDescription =
      'texto corrido tradicional de desenvolvimento profissional e tecnologia'
    if (category === 'ditado') {
      categoryDescription =
        'estilo ditado formal e dinâmico, simulando ata de reunião, atendimento ou palestra falada com pontuação cadenciada'
    } else if (category === 'transcricao') {
      categoryDescription =
        'transcrição técnica de dados cadastrais, tabelas numéricas, códigos de protocolo, valores monetários em R$ e datas formatadas'
    } else if (category === 'codigo') {
      categoryDescription =
        'código de programação realista (HTML/CSS, JavaScript, SQL ou Python) com chaves, colchetes, ponto e vírgula, operadores e indentação'
    } else if (category === 'pontuacao') {
      categoryDescription =
        'exercício focado em símbolos especiais, acentuação pesada, números ordinais, parênteses, aspas e pontuações complexas'
    }

    let userPrompt = `Gere um exercício de digitação na categoria "${category}" (${categoryDescription}), nível "${difficulty}", tema "${theme}".`
    if (targetKeys.length > 0) {
      userPrompt += ` Foque intensamente na repetição controlada das teclas: ${targetKeys.join(', ')}.`
    }
    if (customPrompt) {
      userPrompt += ` Requisitos extras do professor: ${customPrompt}.`
    }
    if (previousRejectionReason) {
      userPrompt += ` ATENÇÃO: A versão anterior foi rejeitada pelo seguinte motivo: "${previousRejectionReason}". Ajuste para corrigir completamente esse ponto.`
    }

    try {
      const aiRes = $ai.chat({
        model: 'fast',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
      })

      const rawContent =
        (aiRes.choices &&
          aiRes.choices[0] &&
          aiRes.choices[0].message &&
          aiRes.choices[0].message.content) ||
        '{}'
      let parsed
      try {
        const cleaned = rawContent
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/```\s*$/i, '')
          .trim()
        parsed = JSON.parse(cleaned)
      } catch (_parseErr) {
        parsed = {
          title: 'Exercício Prático Gerado por IA',
          category: category,
          difficulty: difficulty,
          target_keys: targetKeys,
          text: rawContent.slice(0, 300),
          instructions: 'Mantenha as mãos apoiadas corretamente na linha-guia (ASDF JKLÇ).',
          min_wpm: 25,
          min_accuracy: 90,
        }
      }

      return e.json(200, {
        success: true,
        data: parsed,
        meta: {
          category,
          difficulty,
          theme,
          targetKeys,
        },
      })
    } catch (err) {
      return e.json(500, {
        error: 'Falha na geração de exercício com IA: ' + (err.message || String(err)),
      })
    }
  },
  $apis.requireAuth(),
)

routerAdd(
  'POST',
  '/backend/v1/typing-lab/analyze-performance',
  (e) => {
    const authRecord = e.auth
    if (!authRecord) {
      return e.json(401, { error: 'Autenticação requerida' })
    }

    const body = e.requestInfo().body || {}
    const stats = body.stats || {}
    const keyDiagnostics = Array.isArray(body.key_diagnostics) ? body.key_diagnostics : []
    const hesitationPatterns = Array.isArray(body.hesitation_patterns)
      ? body.hesitation_patterns
      : []
    const sessionHistory = Array.isArray(body.session_history) ? body.session_history : []

    const systemPrompt = `Você é o Neuro-Pedagogo de Digitação da Comunidade Mudar Curso.
Analise detalhadamente o desempenho do praticante de digitação considerando métricas globais, análise individual de teclas, pausas/hesitações e evolução temporal.
Responda ESTRITAMENTE em formato JSON válido contendo:
{
  "summary": "Resumo executivo do nível técnico e maturidade motora do aluno",
  "motor_diagnosis": "Diagnóstico do ritmo e fluxo motor (digitação contínua vs truncada)",
  "strengths": ["ponto forte 1", "ponto forte 2", "ponto forte 3"],
  "weaknesses": ["calcanhar de aquiles 1", "calcanhar de aquiles 2"],
  "problematic_keys_analysis": [
    { "key": "c", "error_rate": "14%", "speed_vs_avg": "-28%", "verdict": "Dedo médio esquerdo oscilando ao descer da linha superior" }
  ],
  "hesitation_insights": "Análise das pausas longas ou quebras de cadência detectadas",
  "historical_evolution": "Avaliação comparativa entre o histórico anterior e as sessões recentes",
  "training_plan": [
    {
      "phase": "Fase 1 (Semana 1): Estabilização do Teclado Guia",
      "focus": "Precisão absoluta com ritmo constante sem olhar",
      "target_keys": ["a", "s", "d", "f", "j", "k", "l", "ç"],
      "recommended_daily_minutes": 15,
      "exercise_prompt": "digitação de palavras curtas do português com foco na linha home"
    },
    {
      "phase": "Fase 2 (Semana 2): Correção das Teclas Problemáticas",
      "focus": "Eliminação de erros de alcance e expansão vertical",
      "target_keys": ["c", "v", "b", "m", "p"],
      "recommended_daily_minutes": 20,
      "exercise_prompt": "frases ricas em consoantes problemáticas e alternância de mãos"
    },
    {
      "phase": "Fase 3 (Semana 3): Aceleração e Símbolos",
      "focus": "Fluência em números, pontuação e cadência rítmica",
      "target_keys": [".", ",", "-", "0", "1", "2"],
      "recommended_daily_minutes": 25,
      "exercise_prompt": "transcrição técnica mista de textos reais e valores numéricos"
    }
  ],
  "recommended_exercise": {
    "title": "Treino Personalizado Corretivo",
    "text": "Frase de 150 a 250 caracteres formulada especialmente para superar as falhas detectadas.",
    "target_keys": ["tecla1", "tecla2"]
  }
}`

    const userPrompt = `Analise os seguintes dados do praticante:
- WPM Médio: ${stats.wpm || 0}
- WPM Pico: ${stats.wpm_peak || 0}
- Precisão: ${stats.accuracy || 0}%
- Total de Erros: ${stats.errors || 0}
- Duração: ${stats.duration_seconds || 0} segundos
- Teclas com maior taxa de erro: ${JSON.stringify(keyDiagnostics.slice(0, 8))}
- Padrões de hesitação: ${JSON.stringify(hesitationPatterns.slice(0, 5))}
- Amostra histórica recente (${sessionHistory.length} sessões): ${JSON.stringify(sessionHistory.slice(-5))}`

    try {
      const aiRes = $ai.chat({
        model: 'fast',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.6,
      })

      const rawContent =
        (aiRes.choices &&
          aiRes.choices[0] &&
          aiRes.choices[0].message &&
          aiRes.choices[0].message.content) ||
        '{}'
      let parsed
      try {
        const cleaned = rawContent
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/```\s*$/i, '')
          .trim()
        parsed = JSON.parse(cleaned)
      } catch (_parseErr) {
        parsed = {
          summary:
            'Bom desempenho geral com necessidade de alinhamento em teclas de alcance periférico.',
          motor_diagnosis: 'Ritmo consistente, pequenas quebras em pontuação e acentuação.',
          strengths: ['Boa velocidade base', 'Cadência constante na linha-guia'],
          weaknesses: ['Hesitação em símbolos e consoantes periféricas'],
          problematic_keys_analysis: [],
          hesitation_insights:
            'Pausas detectadas antes de caracteres com tecla Shift ou acentos compostos.',
          historical_evolution: 'Evolução positiva em velocidade com estabilidade na acurácia.',
          training_plan: [],
          recommended_exercise: {
            title: 'Treino de Alinhamento e Postura',
            text: 'Pratique com regularidade mantendo a postura dos punhos relaxada e olhar firme na tela.',
            target_keys: [],
          },
        }
      }

      return e.json(200, {
        success: true,
        data: parsed,
      })
    } catch (err) {
      return e.json(500, {
        error: 'Falha na análise pedagógica com IA: ' + (err.message || String(err)),
      })
    }
  },
  $apis.requireAuth(),
)

// Rota para sugestões de conteúdo avançado baseadas em dados do Typing Lab
routerAdd(
  'POST',
  '/backend/v1/typing-lab/content-suggestions',
  (e) => {
    const authRecord = e.auth
    if (!authRecord || authRecord.getString('role') !== 'admin_master') {
      return e.json(403, { error: 'Acesso restrito ao Administrador Master' })
    }

    const body = e.requestInfo().body || {}
    const aggregateStats = body.aggregate_stats || {}
    const commonWeakKeys = Array.isArray(body.common_weak_keys) ? body.common_weak_keys : []
    const totalStudentsSample = body.students_sample_count || 1

    const systemPrompt = `Você é o Diretor Pedagógico e Estrategista de Comunidade do portal Comunidade Mudar Curso.
Com base nos erros frequentes e métricas coletadas no Typing Lab, sugira ações e conteúdos de alto engajamento pedagógico:
1. Temas de posts e desafios para o feed da comunidade (ex.: Desafio da Semana, Duelo de Precisão, Dicas de Postura).
2. Sugestões de novos exercícios práticos voltados para o perfil de erro do grupo.
3. Sugestões de oficinas, trilhas ou turmas de reforço temáticas (ex.: Turma de Digitação Jurídica, Oficina de Números e Símbolos).

Responda ESTRITAMENTE em formato JSON válido:
{
  "community_post_ideas": [
    {
      "title": "Título atrativo do post para o feed",
      "theme": "Desafio / Dica Técnica / Estudo de Caso",
      "target_audience": "Iniciantes / Intermediários / Geral",
      "suggested_copy": "Texto completo e engajador pronto para publicação no feed, com chamada para ação nos comentários e no Typing Lab",
      "call_to_action": "Venha testar no Typing Lab e poste seu print aqui!"
    }
  ],
  "curriculum_exercises": [
    {
      "title": "Nome da Lição Sugerida",
      "category": "texto | ditado | transcricao | codigo | pontuacao",
      "difficulty": "iniciante | intermediario | avancado",
      "rationale": "Por que esta lição sana os erros mais comuns identificados",
      "suggested_text": "Texto completo para o exercício pronto para ser importado"
    }
  ],
  "recommended_cohorts": [
    {
      "title": "Nome da Oficina / Trilha Especial",
      "focus": "Objetivo pedagógico da turma de reforço",
      "target_level": "Alunos com precisão abaixo de 90% ou PPM abaixo de 30",
      "duration": "Workshop intensivo de 3 dias (1h/dia)"
    }
  ]
}`

    const userPrompt = `Métricas globais da amostra (${totalStudentsSample} sessões/alunos avaliados):
- PPM Médio Geral: ${aggregateStats.avg_wpm || 38}
- Precisão Média Geral: ${aggregateStats.avg_accuracy || 91}%
- Teclas com maior índice de erro coletivo: ${commonWeakKeys.join(', ') || 'c, p, b, q, vírgula, acentos'}
- Dificuldades reportadas: transição entre mão esquerda/direita, perda de ritmo em números e símbolos.`

    try {
      const aiRes = $ai.chat({
        model: 'fast',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
      })

      const rawContent =
        (aiRes.choices &&
          aiRes.choices[0] &&
          aiRes.choices[0].message &&
          aiRes.choices[0].message.content) ||
        '{}'
      let parsed
      try {
        const cleaned = rawContent
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/```\s*$/i, '')
          .trim()
        parsed = JSON.parse(cleaned)
      } catch (_parseErr) {
        parsed = {
          community_post_ideas: [
            {
              title: 'Desafio Semanal: Domine a Linha Superior sem Olhar!',
              theme: 'Desafio da Semana',
              target_audience: 'Geral',
              suggested_copy:
                'Você sabia que as teclas Q, W, E, R, T, Y exigem um arco perfeito dos dedos indicador e médio? Nesta semana, lance seu treino no Typing Lab e compartilhe seu melhor WPM!',
              call_to_action:
                'Acesse o Typing Lab, conclua 3 sessões e publique seu WPM recorde nos comentários!',
            },
          ],
          curriculum_exercises: [
            {
              title: 'Treino de Alternância Rápida',
              category: 'texto',
              difficulty: 'intermediario',
              rationale: 'Foco nas transições de dedos cruzados que causam mais erros.',
              suggested_text:
                'O rápido desenvolvimento de sistemas modernos exige precisão técnica constante e disciplina motora.',
            },
          ],
          recommended_cohorts: [
            {
              title: 'Oficina Prática de Digitação Rápida e Produtividade',
              focus: 'Treino imersivo para destravar mais de 45 PPM com 95% de precisão',
              target_level:
                'Alunos buscando aprovação em concursos ou alta produtividade no trabalho',
              duration: 'Imersão de 2 semanas com suporte diário',
            },
          ],
        }
      }

      return e.json(200, {
        success: true,
        data: parsed,
      })
    } catch (err) {
      return e.json(500, {
        error: 'Falha ao gerar sugestões de conteúdo com IA: ' + (err.message || String(err)),
      })
    }
  },
  $apis.requireAuth(),
)

// Feedback avançado de IA pós-sessão de treino (disponível para TODO aluno logado)
// Análise da sessão: pontos fortes, teclas críticas que atrapalharam e micro-exercício prático imediato
routerAdd(
  'POST',
  '/backend/v1/typing-lab/session-feedback',
  (e) => {
    const authRecord = e.auth
    if (!authRecord) {
      return e.json(401, { error: 'Autenticação requerida' })
    }

    const body = e.requestInfo().body || {}
    const wpm = Number(body.wpm) || 0
    const accuracy = Number(body.accuracy) || 0
    const errorsCount = Number(body.errors_count) || 0
    const durationSeconds = Number(body.duration_seconds) || 60
    const weakKeys = Array.isArray(body.weak_keys) ? body.weak_keys.filter(Boolean) : []
    const lessonTitle = body.lesson_title || 'Treino de Digitação'
    const tone = body.tone || 'motivador' // 'motivador' | 'tecnico' | 'desafiador'

    // Fallback inteligente caso a IA externa não responda ou demore
    const topKeys = weakKeys.slice(0, 3)
    const fallbackTopKeysStr = topKeys.length > 0 ? topKeys.join(', ') : 'transições de pontuação'
    const fallbackDrill = `Treino focado em precisão para: ${fallbackTopKeysStr}. Repita com cadência calma e sem olhar para o teclado mantendo os polegares relaxados sobre a barra de espaço.`

    const systemPrompt = `Você é o Treinador Pessoal de Digitação da Comunidade Mudar Curso.
O aluno acabou de concluir uma sessão prática. Analise o desempenho fornecido e entregue:
1. "strengths": 1 a 2 frases curtas elogiando o que o aluno fez bem (ex.: boa precisão sustentada, ritmo constante, persistência).
2. "problematic_keys": Array com 2 a 3 teclas padrão que mais atrapalharam nesta sessão (ex.: ["c", "p", "vírgula"]), com uma dica de 1 frase para a digitação de cada uma.
3. "summary_advice": Orientação rápida (2 linhas) com tom ${tone}.
4. "micro_drill": Um texto de micro-exercício curto (entre 90 e 150 caracteres) contendo palavras reais com as teclas problemáticas, perfeito para o aluno praticar IMEDIATAMENTE e sanar o vício motor.

Responda ESTRITAMENTE em formato JSON:
{
  "strengths": "Texto dos pontos fortes...",
  "problematic_keys": [
    { "key": "c", "tip": "Use o dedo médio da mão esquerda sem deslocar o punho." }
  ],
  "summary_advice": "Dica executiva...",
  "micro_drill_title": "Micro-treino de Recuperação",
  "micro_drill_text": "Texto do micro exercício..."
}`

    const userPrompt = `Dados da Sessão Recém-Concluída:
- Lição: "${lessonTitle}"
- Velocidade: ${wpm} WPM (~${wpm * 5} PPM)
- Precisão: ${accuracy}%
- Erros cometidos: ${errorsCount}
- Duração: ${durationSeconds} segundos
- Teclas com mais erros registrados: ${topKeys.join(', ') || 'nenhuma tecla específica detectada'}`

    try {
      const aiRes = $ai.chat({
        model: 'fast',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.6,
      })

      const rawContent =
        (aiRes.choices &&
          aiRes.choices[0] &&
          aiRes.choices[0].message &&
          aiRes.choices[0].message.content) ||
        '{}'

      let parsed
      try {
        const cleaned = rawContent
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/```\s*$/i, '')
          .trim()
        parsed = JSON.parse(cleaned)
      } catch (_parseErr) {
        parsed = {
          strengths: `Excelente conclusão do treino com velocidade de ${wpm} WPM e precisão de ${accuracy}%. Sua dedicação em concluir a lição demonstra comprometimento motor.`,
          problematic_keys: topKeys.map((k) => ({
            key: k,
            tip: `Mantenha a ponta do dedo curvada suavemente para acionar '${k}' sem tensionar a mão.`,
          })),
          summary_advice: `Concentre-se em manter a cadência rítmica sem pressa nos trechos com as teclas desafiadoras.`,
          micro_drill_title: `Micro-treino Focado em ${topKeys.join(', ') || 'Precisão'}`,
          micro_drill_text: fallbackDrill,
        }
      }

      return e.json(200, {
        success: true,
        data: parsed,
      })
    } catch (err) {
      // Retorna fallback pedagógico gracioso sem falhar o fluxo
      return e.json(200, {
        success: true,
        data: {
          strengths: `Você concluiu a sessão com ${wpm} WPM e ${accuracy}% de precisão. O ritmo de prática diária é o fator decisivo para a automatização dos dedos.`,
          problematic_keys: topKeys.map((k) => ({
            key: k,
            tip: `Foque no retorno imediato dos dedos para as teclas guias (F e J) após digitar '${k}'.`,
          })),
          summary_advice: `Pratique este micro-exercício curto para reprogramar a memória muscular antes da próxima sessão completa.`,
          micro_drill_title: `Micro-treino de Recuperação: ${topKeys.join(', ') || 'Ritmo'}`,
          micro_drill_text: fallbackDrill,
        },
      })
    }
  },
  $apis.requireAuth(),
)

// Feedback do usuário sobre sugestões da IA (reforço / histórico de qualidade)
routerAdd(
  'POST',
  '/backend/v1/typing-lab/feedback',
  (e) => {
    const authRecord = e.auth
    if (!authRecord) {
      return e.json(401, { error: 'Autenticação requerida' })
    }

    const body = e.requestInfo().body || {}
    const suggestionType = body.suggestion_type || 'exercise' // exercise | diagnosis | content
    const rating = body.rating || 'positive' // positive | negative
    const reason = body.reason || ''
    const context = body.context || {}

    console.log(
      `[TypingLab AI Feedback] Usuário ${authRecord.id} avaliou ${suggestionType} como ${rating}. Motivo: ${reason}`,
    )

    return e.json(200, {
      success: true,
      message: 'Feedback registrado com sucesso.',
      feedback: {
        userId: authRecord.id,
        suggestionType,
        rating,
        reason,
        timestamp: new Date().toISOString(),
      },
    })
  },
  $apis.requireAuth(),
)
