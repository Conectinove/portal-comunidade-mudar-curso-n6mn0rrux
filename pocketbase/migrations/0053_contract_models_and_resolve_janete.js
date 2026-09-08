migrate(
  (app) => {
    // 1. Atualizar o contrato da Janete Muller Henz (CTR-202608-N4UCS1)
    // Definir login, senha provisória, ead_url e alterar status para 'assinado'
    try {
      const contract = app.findFirstRecordByData(
        'student_contracts',
        'contract_number',
        'CTR-202608-N4UCS1',
      )

      const studentLogin = 'janete.henz'
      // Senha gerada forte
      const studentPassword = 'Mdc@Janete2026'
      const eadUrl = 'http://ead.conectinove.com.br'

      contract.set('student_login', studentLogin)
      contract.set('student_password', studentPassword)
      contract.set('ead_url', eadUrl)
      contract.set('status', 'assinado')

      const contentBox = `<pre style="font-family: inherit; white-space: pre-wrap;">Número do contrato: CTR-202608-N4UCS1\n\nLogin do aluno: ${studentLogin}\nSenha do aluno: ${studentPassword}\n\n${eadUrl}</pre>`
      contract.set('contract_html', contentBox)

      // Garantir que a Janete tenha também um usuário no auth correspondente se desejado
      let janeteUser = null
      try {
        janeteUser = app.findAuthRecordByEmail('users', 'janete.henz@mudarcurso.com.br')
      } catch (_) {
        try {
          const usersCol = app.findCollectionByNameOrId('users')
          janeteUser = new Record(usersCol)
          janeteUser.setEmail('janete.henz@mudarcurso.com.br')
          janeteUser.setPassword(studentPassword)
          janeteUser.setVerified(true)
          janeteUser.set('name', 'Janete Muller Henz')
          janeteUser.set('role', 'member')
          janeteUser.set('phone', '(69) 98412-9320')
          app.save(janeteUser)
        } catch (_) {}
      }

      if (janeteUser) {
        contract.set('user', janeteUser.id)
      }

      app.save(contract)
      console.log('Contrato CTR-202608-N4UCS1 da Janete atualizado com sucesso para assinado.')
    } catch (err) {
      console.warn('Erro ao atualizar contrato da Janete na migração 0053:', err)
    }

    // 2. Criar coleção 'contract_models' para suportar modelos de contratos profissionais da Conectinove
    let contractModelsCol = null
    try {
      contractModelsCol = app.findCollectionByNameOrId('contract_models')
    } catch (_) {
      contractModelsCol = new Collection({
        name: 'contract_models',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.email = 'ronaldoconectinove@gmail.com')",
        updateRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.email = 'ronaldoconectinove@gmail.com')",
        deleteRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.email = 'ronaldoconectinove@gmail.com')",
        fields: [
          { name: 'title', type: 'text', required: true, max: 200 },
          { name: 'slug', type: 'text', required: true, max: 100 },
          { name: 'category', type: 'text', max: 80 },
          { name: 'description', type: 'text', max: 500 },
          { name: 'badge_tag', type: 'text', max: 50 },
          { name: 'content', type: 'editor', required: true },
          { name: 'active', type: 'bool' },
          { name: 'order', type: 'number' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_contract_models_slug ON contract_models (slug)'],
      })
      app.save(contractModelsCol)
    }

    // 3. Semear os 3 modelos de contrato reais e completos da Conectinove
    const modelsData = [
      {
        title: 'Contrato de Matrícula — Curso Presencial',
        slug: 'presencial-regular',
        category: 'Presencial',
        badge_tag: 'Ativo',
        order: 1,
        active: true,
        description:
          'Instrumento completo de prestação de serviços educacionais presenciais em polo da Conectinove. Contempla obrigações escolares, regras de faltas e reposições, frequência mínima de 75%, conduta em laboratório e rescisão contratual.',
        content: `<h2>CONTRATO DE PRESTAÇÃO DE SERVIÇOS EDUCACIONAIS — ENSINO PRESENCIAL</h2>
<p><strong>Nº DO CONTRATO:</strong> {{numero_contrato}} &nbsp;|&nbsp; <strong>CÓDIGO DE AUTENTICIDADE:</strong> {{codigo_assinatura}}</p>

<p><strong>CONTRATADA:</strong> <strong>CONECTINOVE EDUCAÇÃO E TECNOLOGIA LTDA</strong>, pessoa jurídica de direito privado, mantenedora do Polo de Ensino Presencial e do portal <strong>mudarcurso.com.br</strong>, sediada no município de Rolim de Moura/RO.</p>

<p><strong>CONTRATANTE (ALUNO OU RESPONSÁVEL LEGAL):</strong><br />
Nome: <strong>{{nome_aluno}}</strong><br />
CPF: <strong>{{cpf_aluno}}</strong><br />
E-mail: <strong>{{email_aluno}}</strong> &nbsp;|&nbsp; Telefone/WhatsApp: <strong>{{telefone_aluno}}</strong></p>

<hr />

<h3>CLÁUSULA 1ª — DO OBJETO E DA METODOLOGIA</h3>
<p>O presente instrumento tem por objeto a prestação de serviços educacionais presenciais no curso <strong>{{nome_curso}}</strong>, a ser ministrado na turma <strong>{{turma}}</strong> nas dependências da CONECTINOVE, com carga horária, plano pedagógico e cronograma estabelecidos pela coordenação pedagógica.</p>
<p><strong>Parágrafo Único:</strong> O aluno terá acesso complementar aos materiais didáticos digitais no ambiente <strong>{{ead_url}}</strong> através do login <strong>{{login_aluno}}</strong>.</p>

<h3>CLÁUSULA 2ª — DAS OBRIGAÇÕES DA CONECTINOVE</h3>
<p>A CONECTINOVE compromete-se a: (a) disponibilizar corpo docente qualificado; (b) assegurar infraestrutura física e tecnológica condizente com o programa pedagógico; (c) emitir o respectivo Certificado de Conclusão ao aluno que obtiver aproveitamento satisfatório e frequência mínima de 75% (setenta e cinco por cento) das aulas presenciais ministradas.</p>

<h3>CLÁUSULA 3ª — DAS OBRIGAÇÕES, FREQUÊNCIA E REPOSIÇÃO DE AULAS</h3>
<p>O(A) CONTRATANTE compromete-se a: (a) comparecer pontualmente às aulas nos horários fixados para a turma <strong>{{turma}}</strong>; (b) zelar pelas instalações físicas e equipamentos de informática colocados à sua disposição; (c) manter conduta ética e respeitosa com professores e colegas.</p>
<p><strong>Parágrafo 1º:</strong> A ausência justificada por atestado médico dará direito a reposição de conteúdos em horários de reforço ou atividades complementares no ambiente virtual.</p>
<p><strong>Parágrafo 2º:</strong> Faltas injustificadas superiores a 25% da carga horária importarão na perda do direito ao certificado sem prejuízo das mensalidades devidas.</p>

<h3>CLÁUSULA 4ª — DO INVESTIMENTO, FORMAS DE PAGAMENTO E INADIMPLÊNCIA</h3>
<p>Pela prestação dos serviços objeto deste contrato, o(a) CONTRATANTE pagará o valor total de <strong>R$ {{valor_total}}</strong>, com desconto promocional concedido de <strong>R$ {{desconto}}</strong>, perfazendo o valor líquido final de <strong>R$ {{valor_final}}</strong>, parcelado em <strong>{{parcelamento}}</strong> na modalidade <strong>{{forma_pagamento}}</strong>.</p>
<p><strong>Parágrafo 1º:</strong> O atraso no pagamento de qualquer parcela sujeitará o(a) CONTRATANTE à multa moratória de 2% (dois por cento) sobre o valor da parcela acrescida de juros de 1% (um por cento) ao mês e correção monetária.</p>
<p><strong>Parágrafo 2º:</strong> A inadimplência superior a 30 (trinta) dias facultará à CONECTINOVE o envio de notificações de cobrança via e-mail e WhatsApp, bem como a suspensão do acesso a novas etapas pedagógicas após regular notificação prévia.</p>

<h3>CLÁUSULA 5ª — DA DESISTÊNCIA, CANCELAMENTO E REEMBOLSO</h3>
<p>O(A) CONTRATANTE poderá solicitar a desistência da matrícula com antecedência mínima de 7 (sete) dias úteis do início das aulas, hipótese em que haverá retenção de 10% (dez por cento) sobre os valores pagos a título de taxa administrativa de matrícula. Após o início das aulas presenciais, o cancelamento implicará no acerto proporcional das aulas ministradas acrescido de multa compensatória de 15% sobre o saldo remanescente do contrato.</p>

<h3>CLÁUSULA 6ª — DA PROTEÇÃO DE DADOS (LGPD)</h3>
<p>Em conformidade com a Lei Federal nº 13.709/2018 (Lei Geral de Proteção de Dados Pessoais - LGPD), a CONECTINOVE coleta e trata os dados pessoais do(a) CONTRATANTE estritamente para fins de execução deste contrato educacional, emissão de certificações oficiais, cobrança financeira e comunicações acadêmicas institucionais, mantendo sigilo e segurança adequados.</p>

<h3>CLÁUSULA 7ª — DO FORO DE ELEIÇÃO</h3>
<p>Para dirimir quaisquer controvérsias oriundas do presente contrato, as partes elegem o Foro da Comarca de <strong>Rolim de Moura, Estado de Rondônia</strong>, com expressa renúncia a qualquer outro, por mais privilegiado que seja.</p>

<p>E, por estarem assim justos e contratados, assinam eletronicamente o presente instrumento sob fé pública e validação digital com numeração MDC-AAAAM-XXXXXX.</p>`,
      },
      {
        title: 'Contrato — Curso EAD / Semipresencial',
        slug: 'ead-semipresencial',
        category: 'EAD / Híbrido',
        badge_tag: 'Pronto',
        order: 2,
        active: true,
        description:
          'Contrato para formações a distância e semipresenciais. Regulamenta acesso à plataforma virtual da Conectinove, prazos de validade do login, emissão de credenciais, tutoria remota, encontros de dúvidas e requisitos técnicos de conectividade.',
        content: `<h2>CONTRATO DE PRESTAÇÃO DE SERVIÇOS EDUCACIONAIS — ENSINO EAD / SEMIPRESENCIAL</h2>
<p><strong>Nº DO CONTRATO:</strong> {{numero_contrato}} &nbsp;|&nbsp; <strong>CÓDIGO DE AUTENTICIDADE:</strong> {{codigo_assinatura}}</p>

<p><strong>CONTRATADA:</strong> <strong>CONECTINOVE EDUCAÇÃO E TECNOLOGIA LTDA</strong>, mantenedora do ambiente virtual de aprendizagem <strong>{{ead_url}}</strong> e portal <strong>mudarcurso.com.br</strong>, sediada em Rolim de Moura/RO.</p>

<p><strong>CONTRATANTE (ALUNO):</strong><br />
Nome: <strong>{{nome_aluno}}</strong><br />
CPF: <strong>{{cpf_aluno}}</strong> &nbsp;|&nbsp; E-mail: <strong>{{email_aluno}}</strong> &nbsp;|&nbsp; WhatsApp: <strong>{{telefone_aluno}}</strong></p>

<hr />

<h3>CLÁUSULA 1ª — DO ACESSO À PLATAFORMA VIRTUAL E SUPORTE</h3>
<p>A CONECTINOVE concede ao(à) CONTRATANTE licença individual e intransferível de acesso ao conteúdo pedagógico do curso <strong>{{nome_curso}}</strong>, disponibilizado no portal <strong>{{ead_url}}</strong>.</p>
<p><strong>Parágrafo 1º — Credenciais:</strong> O acesso é liberado mediante o Login de Aluno <strong>{{login_aluno}}</strong> e senha provisória informada, cabendo ao aluno a guarda confidencial de suas credenciais, vedado o compartilhamento com terceiros.</p>
<p><strong>Parágrafo 2º — Prazo de Acesso:</strong> O prazo de acesso aos módulos, videoaulas e materiais de apoio vigorará pelo período de 12 (doze) meses a contar da data de confirmação da matrícula.</p>

<h3>CLÁUSULA 2ª — DA METODOLOGIA E ENCONTROS SÍNCRONOS / PLANNER 360</h3>
<p>A formação compreende videoaulas sob demanda, materiais em formato digital, simulados de fixação e encontros periódicos ao vivo de mentoria e resolução de dúvidas, organizados na turma <strong>{{turma}}</strong> conforme cronograma divulgado na plataforma.</p>

<h3>CLÁUSULA 3ª — DO VALOR E CONDIÇÕES COMERCIAIS</h3>
<p>O investimento ajustado para a realização do curso é de <strong>R$ {{valor_total}}</strong>, com abatimento promocional concedido no valor de <strong>R$ {{desconto}}</strong>, fixando-se o valor final em <strong>R$ {{valor_final}}</strong>, a ser liquidado em <strong>{{parcelamento}}</strong> via <strong>{{forma_pagamento}}</strong>.</p>
<p>O não pagamento pontual sujeitará à incidência de multa de 2% e juros legais de 1% ao mês, podendo o acesso à plataforma ser suspenso após decorridos 15 (quinze) dias do vencimento sem a devida quitação.</p>

<h3>CLÁUSULA 4ª — DIREITO DE ARREPENDIMENTO E RESCISÃO</h3>
<p>Nos termos do artigo 49 do Código de Defesa do Consumidor, o(a) CONTRATANTE poderá exercer o direito de arrependimento no prazo de até 7 (sete) dias corridos a contar da contratação/liberação de acesso, com restituição integral dos valores eventualmente pagos.</p>

<h3>CLÁUSULA 5ª — CERTIFICAÇÃO DIGITAL E VALIDAÇÃO PÚBLICA</h3>
<p>Após a conclusão de todas as etapas obrigatórias e obtenção de nota igual ou superior a 70% nos testes de avaliação, será expedido Certificado Digital com QR Code e código alfanumérico com autenticidade verificável publicamente pelo portal mudarcurso.com.br.</p>

<h3>CLÁUSULA 6ª — LGPD E FORO</h3>
<p>Os dados cadastrais e o histórico de aprendizagem são tratados em estrita observância à LGPD (Lei 13.709/2018). As partes elegem o Foro da Comarca de Rolim de Moura/RO para quaisquer litígios decorrentes deste contrato.</p>`,
      },
      {
        title: 'Contrato — Curso Livre / Certificação Profissional',
        slug: 'curso-livre-certificacao',
        category: 'Certificação Rápida',
        badge_tag: 'Pronto',
        order: 3,
        active: true,
        description:
          'Modelo voltado a cursos livres, capacitações profissionais rápidas e programas intensivos de qualificação. Destaca conteúdo programático, critérios de avaliação, emissão e validação pública de certificado registrado pela Conectinove.',
        content: `<h2>CONTRATO DE PRESTAÇÃO DE SERVIÇOS EDUCACIONAIS — CURSO LIVRE & CERTIFICAÇÃO</h2>
<p><strong>Nº DO CONTRATO:</strong> {{numero_contrato}} &nbsp;|&nbsp; <strong>CÓDIGO DE AUTENTICIDADE:</strong> {{codigo_assinatura}}</p>

<p><strong>ENTIDADE DE ENSINO:</strong> <strong>CONECTINOVE EDUCAÇÃO E TECNOLOGIA LTDA</strong>, mantenedora do programa de certificações profissionais livres e da plataforma <strong>mudarcurso.com.br</strong>, sediada em Rolim de Moura - RO.</p>

<p><strong>ALUNO(A) QUALIFICADO(A):</strong><br />
Nome: <strong>{{nome_aluno}}</strong> &nbsp;|&nbsp; CPF: <strong>{{cpf_aluno}}</strong><br />
E-mail: <strong>{{email_aluno}}</strong> &nbsp;|&nbsp; Contato: <strong>{{telefone_aluno}}</strong></p>

<hr />

<h3>CLÁUSULA 1ª — NATUREZA DO CURSO E VALIDADE LEGAL</h3>
<p>O presente contrato regula a prestação de serviços educacionais no âmbito de Curso Livre de qualificação e certificação profissional no curso <strong>{{nome_curso}}</strong>, em consonância com a Lei nº 9.394/1996 (LDB - Diretrizes e Bases da Educação Nacional) e Decreto Presidencial nº 5.154/2004.</p>

<h3>CLÁUSULA 2ª — CONTEÚDO PROGRAMÁTICO E MATERIAIS DE AULAS</h3>
<p>O conteúdo é estruturado em módulos temáticos, apostilas digitais e atividades práticas supervisionadas, com cronograma estabelecido para a turma <strong>{{turma}}</strong> e acesso ao ambiente <strong>{{ead_url}}</strong> (Login: <strong>{{login_aluno}}</strong>).</p>

<h3>CLÁUSULA 3ª — DOS VALORES E QUITAÇÃO</h3>
<p>O valor avençado é de <strong>R$ {{valor_total}}</strong>, sendo concedido desconto promocional no importe de <strong>R$ {{desconto}}</strong>, resultando no valor líquido de <strong>R$ {{valor_final}}</strong>, solvível em <strong>{{parcelamento}}</strong> na modalidade <strong>{{forma_pagamento}}</strong>.</p>
<p>A emissão do certificado final está condicionada à quitação integral de todas as obrigações financeiras assumidas neste termo.</p>

<h3>CLÁUSULA 4ª — CERTIFICAÇÃO PROFISSIONAL E CHAVE DE VALIDAÇÃO</h3>
<p>Cumpridos os requisitos pedagógicos mínimos (frequência de 75% e rendimento de 70%), a CONECTINOVE emitirá o <em>Certificado de Qualificação Profissional</em> dotado de assinatura digital da Direção Geral (MDC-AAAAM-XXXXXX), chancelado por QR Code e consulta pública na web.</p>

<h3>CLÁUSULA 5ª — LGPD, CONDUTA E FORO</h3>
<p>A instituição assegura a confidencialidade das informações nos termos da Lei 13.709/2018 (LGPD). As partes elegem expressamente o Foro da Comarca de Rolim de Moura/RO para dirimir dúvidas ou litígios decorrentes deste instrumento contratual.</p>`,
      },
    ]

    for (const m of modelsData) {
      try {
        let rec = null
        try {
          rec = app.findFirstRecordByData('contract_models', 'slug', m.slug)
        } catch (_) {}

        if (!rec) {
          rec = new Record(contractModelsCol)
        }
        rec.set('title', m.title)
        rec.set('slug', m.slug)
        rec.set('category', m.category)
        rec.set('badge_tag', m.badge_tag)
        rec.set('order', m.order)
        rec.set('active', m.active)
        rec.set('description', m.description)
        rec.set('content', m.content)
        app.save(rec)
      } catch (mErr) {
        console.warn('Erro ao salvar modelo ' + m.slug + ':', mErr)
      }
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('contract_models')
      app.delete(col)
    } catch (_) {}
  },
)
