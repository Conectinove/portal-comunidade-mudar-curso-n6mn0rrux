// src/components/typing/editor/lib/editorV2Data.ts
// Dados estáticos do Editor Avançado v2.0: espaços de trabalho, modelos e símbolos.

export interface WorkspaceSpace {
  id: string
  label: string
  emoji: string
  color: string
  accentColor: string
  fontFamily: string
}

/** Ordem fiel à captura 2 do Editor Avançado v2.0 */
export const WORKSPACE_SPACES: WorkspaceSpace[] = [
  {
    id: 'ctlabs',
    label: 'CtLabs',
    emoji: '🚀',
    color: 'bg-gradient-to-r from-violet-600 to-pink-500',
    accentColor: 'text-white',
    fontFamily: 'Arial',
  },
  {
    id: 'designer-uix',
    label: 'Designer UIX',
    emoji: '🎨',
    color: 'bg-pink-100 dark:bg-pink-950/40',
    accentColor: 'text-pink-700 dark:text-pink-300',
    fontFamily: 'Arial',
  },
  {
    id: 'windows11',
    label: 'Windows 11',
    emoji: '🖥️',
    color: 'bg-sky-100 dark:bg-sky-950/40',
    accentColor: 'text-sky-700 dark:text-sky-300',
    fontFamily: 'Consolas',
  },
  {
    id: 'espacos',
    label: 'Espaços',
    emoji: '🧩',
    color: 'bg-amber-100 dark:bg-amber-950/40',
    accentColor: 'text-amber-700 dark:text-amber-300',
    fontFamily: 'Arial',
  },
  {
    id: 'word',
    label: 'Word',
    emoji: '📄',
    color: 'bg-blue-100 dark:bg-blue-950/40',
    accentColor: 'text-blue-700 dark:text-blue-300',
    fontFamily: 'Arial',
  },
  {
    id: 'excel',
    label: 'Excel',
    emoji: '📊',
    color: 'bg-emerald-100 dark:bg-emerald-950/40',
    accentColor: 'text-emerald-700 dark:text-emerald-300',
    fontFamily: 'Consolas',
  },
  {
    id: 'code',
    label: 'Code',
    emoji: '💻',
    color: 'bg-purple-100 dark:bg-purple-950/40',
    accentColor: 'text-purple-700 dark:text-purple-300',
    fontFamily: 'Consolas',
  },
  {
    id: 'powerpoint',
    label: 'Apresentações',
    emoji: '📊',
    color: 'bg-orange-100 dark:bg-orange-950/40',
    accentColor: 'text-orange-700 dark:text-orange-300',
    fontFamily: 'Arial',
  },
  {
    id: 'imagem',
    label: 'Imagem',
    emoji: '🖼️',
    color: 'bg-rose-100 dark:bg-rose-950/40',
    accentColor: 'text-rose-700 dark:text-rose-300',
    fontFamily: 'Arial',
  },
  {
    id: 'video',
    label: 'Vídeo',
    emoji: '🎬',
    color: 'bg-red-100 dark:bg-red-950/40',
    accentColor: 'text-red-700 dark:text-red-300',
    fontFamily: 'Arial',
  },
  {
    id: 'canva',
    label: 'Canva',
    emoji: '🌈',
    color: 'bg-cyan-100 dark:bg-cyan-950/40',
    accentColor: 'text-cyan-700 dark:text-cyan-300',
    fontFamily: 'Arial',
  },
  {
    id: 'illustrator',
    label: 'Illustrator',
    emoji: '✏️',
    color: 'bg-orange-100 dark:bg-orange-950/40',
    accentColor: 'text-orange-700 dark:text-orange-300',
    fontFamily: 'Arial',
  },
  {
    id: 'photoshop',
    label: 'Photoshop',
    emoji: '🖌️',
    color: 'bg-blue-100 dark:bg-blue-950/40',
    accentColor: 'text-blue-700 dark:text-blue-300',
    fontFamily: 'Arial',
  },
  {
    id: 'after-effects',
    label: 'After Effects',
    emoji: '✨',
    color: 'bg-violet-100 dark:bg-violet-950/40',
    accentColor: 'text-violet-700 dark:text-violet-300',
    fontFamily: 'Arial',
  },
  {
    id: 'coreldraw',
    label: 'CorelDRAW',
    emoji: '🌿',
    color: 'bg-green-100 dark:bg-green-950/40',
    accentColor: 'text-green-700 dark:text-green-300',
    fontFamily: 'Arial',
  },
]

export const EDITOR_FONT_FAMILIES = [
  { value: 'Arial', label: 'Arial' },
  { value: 'Arial Black', label: 'Arial Black' },
  { value: 'Calibri', label: 'Calibri' },
  { value: 'Cambria', label: 'Cambria' },
  { value: 'Consolas', label: 'Consolas' },
  { value: 'Courier New', label: 'Courier New' },
  { value: 'Georgia', label: 'Georgia' },
  { value: 'Inter', label: 'Inter' },
  { value: 'Lato', label: 'Lato' },
  { value: 'Montserrat', label: 'Montserrat' },
  { value: 'Poppins', label: 'Poppins' },
  { value: 'Quicksand', label: 'Quicksand' },
  { value: 'Times New Roman', label: 'Times New Roman' },
  { value: 'Trebuchet MS', label: 'Trebuchet MS' },
  { value: 'Verdana', label: 'Verdana' },
]

export const EDITOR_FONT_SIZES = [
  '12px',
  '14px',
  '16px',
  '18px',
  '20px',
  '24px',
  '28px',
  '32px',
  '36px',
  '48px',
  '64px',
]

/** Símbolos do painel Ω (omega). Um clique insere o símbolo no cursor. */
export const SYMBOL_PALETTE: { group: string; symbols: string[] }[] = [
  { group: 'Gerais', symbols: ['©', '®', '™', '§', '¶', '†', '‡', '•', '·', '°', 'µ', 'Ω'] },
  { group: 'Setas', symbols: ['→', '←', '↑', '↓', '↔', '↕', '⇒', '⇐', '⇔', '➔', '➜', '➤'] },
  {
    group: 'Matemática',
    symbols: [
      '±',
      '×',
      '÷',
      '≠',
      '≈',
      '≤',
      '≥',
      '√',
      '∑',
      '∏',
      '∞',
      '∫',
      'π',
      'α',
      'β',
      'δ',
      'σ',
      'ω',
    ],
  },
  { group: 'Moedas', symbols: ['$', '€', '£', '¥', '₩', '₽', '₹', '₿'] },
  { group: 'Tipografia', symbols: ['«', '»', '‘', '’', '“', '”', '„', '…', '–', '—', '¬', '¦'] },
  { group: 'Checkbox', symbols: ['☐', '☑', '☒', '✓', '✗', '★', '☆', '♥', '♦', '♠', '♣', '⚡'] },
]

/** Modelos de documento do menu "Modelos" (fiel à captura 2). */
export interface EditorV2Template {
  id: string
  label: string
  icon: string
  content: string
}

export const CURRICULO_MODEL: EditorV2Template = {
  id: 'tpl-curriculo',
  label: 'Currículo Profissional',
  icon: '👤',
  content: `[SEU NOME COMPLETO]

📧 email@exemplo.com | 📱 (00) 00000-0000 | 📍 Cidade/UF

═══════════════════════════════════════════════════════════════

OBJETIVO PROFISSIONAL
[Resuma em 2 a 3 linhas o cargo desejado e o que você oferece à empresa.]

═══════════════════════════════════════════════════════════════

EXPERIÊNCIA PROFISSIONAL

[Empresa] — [Cargo] | [Período]
• [Responsabilidade ou conquista relevante, com números quando possível]
• [Projeto ou resultado que demonstre impacto no negócio]
• [Ferramentas e competências aplicadas no dia a dia]

[Empresa] — [Cargo] | [Período]
• [Responsabilidade diária principal do cargo]
• [Realização mensurável que valorize o resultado]

══════════════════════════════════════════════ entre 3 e 5 habilidades.]`,
}

// Os demais modelos usam placeholders entre colchetes, editáveis como texto real.
export const EDITOR_V2_TEMPLATES: EditorV2Template[] = [
  CURRICULO_MODEL,
  {
    id: 'tpl-carta',
    label: 'Carta Comercial',
    icon: '📨',
    content: `[Cidade/UF], [data por extenso]

À [Nome da Empresa]
A/C: [Nome do Contato]

Assunto: [Assunto da carta]

Prezado(a) [Nome do Destinatário],

[Parágrafo de abertura: contextualize o motivo do contato.]

[Parágrafo de desenvolvimento: apresente proposta, argumento ou informação.]

[Parágrafo de encerramento: reforce o contato e agradeça.]

Atenciosamente,

[Seu Nome Completo]
[Cargo] — [Empresa]
📧 [e-mail] | 📱 [(00) 00000-0000]`,
  },
  {
    id: 'tpl-ata',
    label: 'Ata de Reunião',
    icon: '📝',
    content: `ATA DE REUNIÃO Nº [000/AAAA]

Data: [00/00/0000] · Horário: [00h00] · Local: [Local ou link da reunião]

PARTICIPANTES
[Nome 1 — Cargo]
[Nome 2 — Cargo]

PAUTA
1. [Item 1 discutido]
2. [Item 2 discutido]

DELIBERAÇÕES
• [Decisão tomada e responsável]
• [Prazo combinado]

A ata foi lavrada e aprovada por todos os presentes.

[Nome do responsável pela ata]`,
  },
  {
    id: 'tpl-relatorio',
    label: 'Relatório Técnico',
    icon: '📑',
    content: `RELATÓRIO TÉCNICO

Título: [Assunto do relatório]
Autor: [Seu Nome] · Data: [00/00/0000]

1. OBJETIVO
[Descreva o objetivo do documento.]

2. METODOLOGIA
[Explique como o trabalho foi conduzido.]

3. RESULTADOS
[Apresente os dados e evidências coletadas.]

4. CONCLUSÃO E RECOMENDAÇÕES
[Feche com o aprendizado e os próximos passos.]`,
  },
  {
    id: 'tpl-contrato',
    label: 'Contrato de Prestação de Serviços',
    icon: '📄',
    content: `CONTRATO DE PRESTAÇÃO DE SERVIÇOS

CONTRATANTE: [Nome/Razão Social], inscrito(a) no CPF/CNPJ nº [00.000.000/0000-00].
CONTRATADO: [Nome/Razão Social], inscrito(a) no CPF/CNPJ nº [00.000.000/0000-00].

CLÁUSULA 1ª — OBJETO
[Descreva o serviço prestado.]

CLÁUSULA 2ª — REMUNERAÇÃO
[Valor] ([valor por extenso]), pagos via [forma de pagamento].

CLÁUSULA 3ª — PRAZO
O serviço terá início em [data] e término em [data].

[São Paulo], [data].

_______________________          _______________________
[Contratante]                    [Contratado]`,
  },
  {
    id: 'tpl-oficio',
    label: 'Ofício Formal',
    icon: '🏛️',
    content: `OFÍCIO Nº [000/AAAA] — [Órgão/Empresa]

Ao([à]) [Nome do Destinatário]
[Cargo do Destinatário]
[Órgão/Instituição]

Assunto: [Assunto do ofício]

Senhor(a) [Sobrenome],

[Parágrafo 1: apresentação e motivo do ofício.]

[Parágrafo 2: detalhamento do pedido ou comunicação.]

[Parágrafo 3: encaminhamento e disposição para esclarecimentos.]

Respeitosamente,

[Seu Nome Completo]
[Cargo]`,
  },
  {
    id: 'tpl-memo',
    label: 'Memorando Interno',
    icon: '📋',
    content: `MEMORANDO INTERNO Nº [000/AAAA]

Para: [Setor ou pessoa destinatária]
De: [Setor ou pessoa remetente]
Data: [00/00/0000]
Assunto: [Assunto em uma linha]

[Mensagem objetiva em parágrafos curtos. Explique o que precisa ser feito, por quem e até quando.]

[Setor remetente]`,
  },
  {
    id: 'tpl-declaracao',
    label: 'Declaração',
    icon: '📜',
    content: `DECLARAÇÃO

Declaramos para os devidos fins que [Nome Completo], inscrito(a) no CPF nº [000.000.000-00], [declaração do fato em uma ou duas linhas].

Por ser expressão de verdade, damos fé.

[Cidade/UF], [00/00/0000].

[Órgão/Empresa]
[Responsável — Cargo]`,
  },
  {
    id: 'tpl-proposta',
    label: 'Proposta Comercial',
    icon: '💼',
    content: `PROPOSTA COMERCIAL Nº [000/AAAA]

Cliente: [Nome do Cliente] · Data: [00/00/0000] · Validade: [00 dias]

1. CONTEXTO
[Necessidade do cliente em duas ou três linhas.]

2. ESCOPO
• [Entrega 1]
• [Entrega 2]
• [Entrega 3]

3. INVESTIMENTO
[Valor] — [condições de pagamento]

4. PRAZOS
Início: [data] · Entrega: [data]

[Seu Nome] — [Empresa]
📧 [e-mail] | 📱 [(00) 00000-0000]`,
  },
  {
    id: 'tpl-plano',
    label: 'Plano de Negócios',
    icon: '📈',
    content: `PLANO DE NEGÓCIOS — [Nome do Empreendimento]

1. SUMÁRIO EXECUTIVO
[O negócio em até 5 linhas.]

2. MERCADO
[Público-alvo, concorrência e diferencial.]

3. PRODUTOS E SERVIÇOS
[O que será vendido e a quem.]

4. MARKETING E VENDAS
[Canais, preço e estratégia de aquisição.]

5. FINANCEIRO
Investimento inicial: [valor]
Faturamento projetado (12 meses): [valor]
Ponto de equilíbrio: [mês estimado]`,
  },
  {
    id: 'tpl-termo',
    label: 'Termo de Responsabilidade',
    icon: '⚖️',
    content: `TERMO DE RESPONSABILIDADE

Eu, [Nome Completo], inscrito(a) no CPF nº [000.000.000-00], DECLARO que:

• [Compromisso assumido 1];
• [Compromisso assumido 2];
• [Compromisso assumido 3].

Estou ciente de que [consequência em caso de descumprimento].

[Cidade/UF], [data].

_______________________
[Assinatura do responsável]`,
  },
  {
    id: 'tpl-newsletter',
    label: 'Newsletter / E-mail Marketing',
    icon: '📬',
    content: `ASSUNTO: [Título que abre o e-mail]

Olá, [Primeiro Nome]! 👋

[Gancho inicial em uma linha.]

[Bloco principal: notícia, oferta ou conteúdo da semana.]

👉 [Chamada para ação principal]

[Despedida curta.]

[Marca/Emissor]
Você recebe este e-mail porque assinou [lista]. Cancelar inscrição: [link]`,
  },
  {
    id: 'tpl-manual',
    label: 'Manual de Procedimentos',
    icon: '📚',
    content: `MANUAL DE PROCEDIMENTOS — [Setor/Processo]

1. PROPÓSITO
[Para que serve este manual.]

2. PASSO A PASSO
2.1 [Ação inicial]
2.2 [Ação seguinte]
2.3 [Ação de encerramento]

3. ALERTAS
• [Risco ou cuidado 1]
• [Risco ou cuidado 2]

4. RESPONSÁVEL
[Cargo/setor responsável e canal de dúvidas.]`,
  },
  {
    id: 'tpl-aula',
    label: 'Plano de Aula',
    icon: '🎓',
    content: `PLANO DE AULA — [Tema da aula]

Turma: [turma] · Duração: [00 min] · Nível: [básico/intermediário/avançado]

OBJETIVOS
• [Objetivo de aprendizagem 1]
• [Objetivo de aprendizagem 2]

RECURSOS
[Material, equipamento ou plataforma necessários.]

ROTEIRO
1. Abertura — [Atividade de aquecimento]
2. Desenvolvimento — [Conteúdo principal]
3. Prática guiada — [Exercício]
4. Encerramento — [Síntese e tarefa de casa]

AVALIAÇÃO
[Critério e instrumento de avaliação.]`,
  },
  {
    id: 'tpl-recibo',
    label: 'Recibo de Pagamento',
    icon: '🧾',
    content: `RECIBO Nº [0000/AAAA]

Recebemos de [Nome do Pagador], CPF/CNPJ nº [00.000.000/0000-00], a quantia de R$ [0.000,00] ([valor por extenso]), referente a [descrição do serviço ou produto].

[Cidade/UF], [00/00/0000].

_______________________
[Nome do Emitente]
[CPF/CNPJ do emitente]`,
  },
  {
    id: 'tpl-regimento',
    label: 'Regulamento Interno',
    icon: '📗',
    content: `REGULAMENTO INTERNO — [Nome da Organização]

CAPÍTULO I — DISPOSIÇÕES GERAIS
Art. 1º [Objetivo do regulamento.]

CAPÍTULO II — DOS DIREITOS
Art. 2º [Direito 1.]
Art. 3º [Direito 2.]

CAPÍTULO III — DOS DEVERES
Art. 4º [Dever 1.]
Art. 5º [Dever 2.]

CAPÍTULO IV — DISPOSIÇÕES FINAIS
Art. 6º [Vigência e casos omissos.]`,
  },
  {
    id: 'tpl-briefing',
    label: 'Briefing de Projeto',
    icon: '🎯',
    content: `BRIEFING DE PROJETO — [Nome do Projeto]

Cliente: [cliente] · Solicitante: [nome] · Data: [00/00/0000]

1. OBJETIVO DO PROJETO
[Resultado esperado em uma frase.]

2. PÚBLICO
[Para quem o projeto se destina.]

3. ENTREGAS
• [Entrega 1]
• [Entrega 2]

4. CRONOGRAMA
[Marco 1 — data]
[Marco 2 — data]

5. APROVAÇÕES
Responsável: [nome] · Prazo de resposta: [prazo]`,
  },
  {
    id: 'tpl-checklist',
    label: 'Checklist de Entrega',
    icon: '✅',
    content: `CHECKLIST DE ENTREGA — [Projeto/Serviço]

Antes da entrega:
☐ [Item verificado 1]
☐ [Item verificado 2]
☐ [Item verificado 3]

Documentação:
☐ [Documento 1]
☐ [Documento 2]

Aprovação final:
☐ Cliente aprovou: [ ] Sim   [ ] Não
☐ Responsável: [nome] · Data: [00/00/0000]`,
  },
  {
    id: 'tpl-ordem',
    label: 'Ordem de Serviço',
    icon: '🔧',
    content: `ORDEM DE SERVIÇO Nº [0000/AAAA]

Cliente: [Nome do Cliente] · Abertura: [00/00/0000]

DESCRIÇÃO DO SERVIÇO
[O que será executado.]

MATERIAIS E PEÇAS
• [Item — quantidade — valor]

EXECUÇÃO
Técnico responsável: [nome]
Prazo: [data] · Prioridade: [baixa/média/alta]

Encerramento do cliente: _______________________
[Assinatura]`,
  },
  {
    id: 'tpl-plano-aula-2',
    label: 'Plano de Aula (Semanal)',
    icon: '🗓️',
    content: `PLANO DE AULA SEMANAL — [Turma]

SEGUNDA — [Tema] · [Atividade principal]
TERÇA — [Tema] · [Atividade principal]
QUARTA — [Tema] · [Atividade principal]
QUINTA — [Tema] · [Atividade principal]
SEXTA — [Revisão/Avaliação] · [Atividade]

OBSERVAÇÕES
[Ajustes, feriados e avisos à turma.]`,
  },
]
