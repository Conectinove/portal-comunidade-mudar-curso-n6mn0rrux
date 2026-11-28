// src/components/typing/editor/lib/spaceModelPresets.ts
// Modelos avançados por curso/espaço do Editor Avançado v2.
// Quando o Admin Master escolhe um chip de espaço (Windows 11, CtLabs, Designer UIX,
// Code, Canva, …), o documento criado vem com o CONTEÚDO DO PRESET daquele modelo —
// estrutura pronta, nunca documento vazio. Chips sem preset dedicado recebem uma
// estrutura mínima real gerada a partir do nome do espaço.

export interface SpaceModelPreset {
  title: string
  html: string
}

function sectionDoc(
  title: string,
  subtitle: string,
  sections: Array<{ h: string; items: string[] }>,
): string {
  const body = sections
    .map(
      (s) =>
        `<h2 style="margin:22px 0 8px; color:#5b21b6;">${s.h}</h2>\n<ul style="margin:0 0 4px; padding-left:22px;">` +
        s.items.map((i) => `<li style="margin:4px 0;">${i}</li>`).join('') +
        `</ul>`,
    )
    .join('\n')
  return `<h1 style="text-align:center; margin:0 0 4px;">${title}</h1>
<p style="text-align:center; color:#6b7280; margin-top:0;"><em>${subtitle}</em></p>
<hr style="border:none; border-top:2px solid #a78bfa; margin:16px 0;">
${body}
<p style="margin-top:24px; color:#9ca3af; font-size:13px;">Pratique digitando cada seção por completo antes de avançar para a próxima.</p>`
}

/** Presets dedicados: a chave é testada contra o id/label do espaço (minúsculas). */
const DEDICATED_PRESETS: Array<{ match: RegExp; preset: SpaceModelPreset }> = [
  {
    match: /windows|win\s?11/i,
    preset: {
      title: 'Guia Prático — Windows 11',
      html: sectionDoc(
        'Guia Prático — Windows 11',
        'Configurações, Terminal e Explorador de Arquivos',
        [
          {
            h: 'Configurações (Win + I)',
            items: [
              'Sistema > Tela: escala, resolução e HDR.',
              'Bluetooth e dispositivos > Impressoras e scanners.',
              'Contas > Opções de entrada: PIN, Windows Hello e chave de segurança.',
              'Privacidade e segurança > Segurança do Windows > Proteção contra vírus.',
            ],
          },
          {
            h: 'Terminal (PowerShell)',
            items: [
              'Get-ChildItem -Path C:\\Users -Recurse -Depth 1',
              'Set-ExecutionPolicy RemoteSigned -Scope CurrentUser',
              'winget install Microsoft.PowerToys --silent',
              'ipconfig /all | Select-String "IPv4"',
            ],
          },
          {
            h: 'Explorador de Arquivos',
            items: [
              'Win + E abre o Explorador; Win + D mostra a área de trabalho.',
              'Alt + Setas navega entre as pastas visitadas (Voltar e Avançar).',
              'Ctrl + Shift + N cria uma nova pasta na pasta atual.',
              'F2 renomeia o arquivo selecionado sem usar o mouse.',
            ],
          },
        ],
      ),
    },
  },
  {
    match: /ctlabs|ct\s?labs|lab/i,
    preset: {
      title: 'CtLabs — Fluxo de Prática Guiada',
      html: sectionDoc(
        'CtLabs — Fluxo de Prática Guiada',
        'Roteiro completo de uma sessão de treino',
        [
          {
            h: 'Fase 1 — Aquecimento (3 min)',
            items: [
              'Digite o alfabeto em ordem, sem olhar o teclado, mantendo o ritmo constante.',
              'Repita a linha guia "asdf jklç" dez vezes antes de iniciar.',
            ],
          },
          {
            h: 'Fase 2 — Prática dirigida (10 min)',
            items: [
              'Escolha um texto do tipo Texto Corrido no nível Intermediário.',
              'Meta da sessão: 95% de precisão antes de aumentar a velocidade.',
              'Anote as teclas com mais erros para o diagnóstico avançado.',
            ],
          },
          {
            h: 'Fase 3 — Revisão e meta',
            items: [
              'Compare PPM e precisão com a sessão anterior do painel de progresso.',
              'Defina a meta da próxima sessão com aumento máximo de 5 PPM.',
            ],
          },
        ],
      ),
    },
  },
  {
    match: /designer|uix|ui\s?x|figma/i,
    preset: {
      title: 'Designer UIX — Briefing e Atalhos',
      html: sectionDoc('Designer UIX — Briefing e Atalhos', 'Especificação rápida de interface', [
        {
          h: 'Briefing do projeto',
          items: [
            'Produto: painel administrativo com autenticação e dashboard.',
            'Público: gestores que usam o sistema diariamente em desktop.',
            'Tom visual: sóbrio, contraste AA, tipografia de 14 a 16px.',
          ],
        },
        {
          h: 'Atalhos essenciais',
          items: [
            'F — encaixa o frame na tela; Shift + 1 dá zoom total.',
            'Ctrl + D duplica a seleção no mesmo deslocamento.',
            'Ctrl + G agrupa; Ctrl + Alt + G cria um frame de agrupamento.',
          ],
        },
        {
          h: 'Checklist de entrega',
          items: [
            'Estados de hover, foco e erro definidos para cada componente.',
            'Grade de 8px aplicada nos espaçamentos principais.',
          ],
        },
      ]),
    },
  },
  {
    match: /code|código|dev|programa/i,
    preset: {
      title: 'Code — Snippet de Prática',
      html: sectionDoc(
        'Code — Snippet de Prática',
        'JavaScript moderno para digitar linha a linha',
        [
          {
            h: 'Snippet: busca com debounce',
            items: [
              'function debounce(fn, delay = 300) {',
              '  let timer = null;',
              '  return (...args) => {',
              '    clearTimeout(timer);',
              '    timer = setTimeout(() => fn(...args), delay);',
              '  };',
              '}',
              'const buscar = debounce((termo) => console.log(termo), 400);',
            ],
          },
          {
            h: 'Desafio',
            items: [
              'Digite o snippet sem corrigir com o mouse; erros contam para o diagnóstico.',
              'Repita até alcançar 98% de precisão antes de avançar de nível.',
            ],
          },
        ],
      ),
    },
  },
  {
    match: /canva/i,
    preset: {
      title: 'Canva — Fluxo de Criação Rápida',
      html: sectionDoc('Canva — Fluxo de Criação Rápida', 'Do briefing ao post publicado', [
        {
          h: 'Preparação',
          items: [
            'Defina o formato: post de feed 1080 x 1080 ou story 1080 x 1920.',
            'Escolha a paleta com no máximo três cores e um destaque.',
          ],
        },
        {
          h: 'Produção',
          items: [
            'Posicione o título em um terço superior com contraste alto.',
            'Aplique hierarquia: título, subtítulo, chamada e logo.',
          ],
        },
        {
          h: 'Revisão',
          items: [
            'Confira margens seguras e legibilidade em miniatura.',
            'Exporte em PNG para redes sociais e PDF para impressão.',
          ],
        },
      ]),
    },
  },
  {
    match: /illustrator|photoshop|after\s?effects|corel/i,
    preset: {
      title: 'Suíte Adobe & Corel — Fluxo de Trabalho',
      html: sectionDoc(
        'Suíte Adobe & Corel — Fluxo de Trabalho',
        'Roteiro padrão de produção gráfica',
        [
          {
            h: 'Illustrator',
            items: [
              'Configure o documento com sangria de 3mm e CMYK para impresso.',
              'Use curvas Bézier com o menor número possível de pontos de ancoragem.',
            ],
          },
          {
            h: 'Photoshop',
            items: [
              'Trabalhe com camadas nomeadas e ajustes não destrutivos.',
              'Máscaras de camada sempre em preto e branco, nunca borracha.',
            ],
          },
          {
            h: 'After Effects e CorelDRAW',
            items: [
              'Animate com keyframes de facilidade suave (F9) para movimentos naturais.',
              'No Corel, converta textos em curvas antes de enviar para a gráfica.',
            ],
          },
        ],
      ),
    },
  },
  {
    match: /imagem|foto|photo|gimp|pixel/i,
    preset: {
      title: 'Imagem — Roteiro de Edição e Tratamento',
      html: sectionDoc(
        'Imagem — Roteiro de Edição e Tratamento',
        'Do arquivo bruto à arte final pronta para publicar',
        [
          {
            h: 'Preparação do arquivo',
            items: [
              'Trabalhe sempre com uma cópia do original; o arquivo bruto nunca é editado.',
              'Confira resolução: 300 DPI para impresso e 72 DPI para tela.',
            ],
          },
          {
            h: 'Ajustes essenciais',
            items: [
              'Corrija exposição e contraste antes de qualquer cor ou filtro.',
              'Recorte e endireite o horizonte; aplique máscara de nitidez por último.',
            ],
          },
          {
            h: 'Exportação',
            items: [
              'PNG para arte com transparência; JPG qualidade 80 para fotografia.',
              'Nomeie o arquivo com data e versão (ex.: banner-2026-v2.png).',
            ],
          },
        ],
      ),
    },
  },
  {
    match: /espaço|espaco|criativ/i,
    preset: {
      title: 'Espaços Criativos — Roteiro de Produção',
      html: sectionDoc(
        'Espaços Criativos — Roteiro de Produção',
        'Estrutura para escrever sem travar',
        [
          {
            h: 'Aquecimento',
            items: [
              'Escreva por três minutos sobre o tema, sem revisar nada.',
              'Sublinhe a frase mais forte do bloco livre; ela será a abertura.',
            ],
          },
          {
            h: 'Estrutura',
            items: [
              'Abertura com a frase forte; desenvolvimento em três ideias; fecho com chamada.',
              'Cada parágrafo com no máximo quatro linhas para manter o ritmo.',
            ],
          },
          {
            h: 'Revisão final',
            items: [
              'Leia em voz alta para encontrar frases longas demais.',
              'Confira acentuação ABNT2 caractere por caractere no modo pontuação.',
            ],
          },
        ],
      ),
    },
  },
]

/** Estrutura mínima real para chips sem preset dedicado (nunca documento vazio). */
function minimalPresetFor(label: string): SpaceModelPreset {
  const safeLabel = label || 'Documento'
  return {
    title: safeLabel,
    html: sectionDoc(safeLabel, 'Estrutura inicial pronta para edição e prática', [
      {
        h: 'Objetivo deste documento',
        items: [
          `Registrar e praticar o conteúdo principal do espaço ${safeLabel}.`,
          'Substitua os itens abaixo pelo conteúdo real do seu trabalho.',
        ],
      },
      {
        h: 'Tópicos principais',
        items: ['Primeiro tópico com uma frase completa.', 'Segundo tópico com exemplo prático.'],
      },
      {
        h: 'Próximos passos',
        items: [
          'Revise a ortografia e a acentuação.',
          'Envie para a prática usando "Usar como prática".',
        ],
      },
    ]),
  }
}

/**
 * Retorna o preset de conteúdo do espaço escolhido.
 * Espaços gerenciados por workspaces próprios (Word/Excel/Code/Slides) retornam null:
 * eles já possuem estado dedicado no editor.
 */
export function getSpaceModelPreset(spaceId: string, spaceLabel: string): SpaceModelPreset | null {
  const managed = ['word', 'excel', 'code', 'powerpoint']
  if (managed.includes(spaceId)) return null
  const key = `${spaceId} ${spaceLabel}`
  const dedicated = DEDICATED_PRESETS.find((p) => p.match.test(key))
  return dedicated ? dedicated.preset : minimalPresetFor(spaceLabel)
}

// ─── Bibliotecas por espaço (galeria do Admin Master na toolbar) ─────────────

/** Mapas mentais prontos para colar no documento — pedidos para o espaço "Espaços". */
export const MIND_MAP_LIBRARY: SpaceModelPreset[] = [
  {
    title: 'Mapa Mental — Ideia Central',
    html: mindMapDoc('IDEIA CENTRAL', [
      {
        h: '🎯 Ramo 1 — Contexto',
        color: '#7c3aed',
        items: ['Onde a ideia nasceu', 'Quem ela serve', 'Qual problema resolve'],
      },
      {
        h: '🧩 Ramo 2 — Estrutura',
        color: '#2563eb',
        items: ['Partes principais', 'Dependências', 'Sequência de execução'],
      },
      {
        h: '🚀 Ramo 3 — Ação',
        color: '#059669',
        items: ['Primeiro passo concreto', 'Prazo e responsável', 'Como medir o resultado'],
      },
    ]),
  },
  {
    title: 'Mapa Mental — Estudo de Aula',
    html: mindMapDoc('TEMA DA AULA', [
      {
        h: '📘 Conceitos',
        color: '#7c3aed',
        items: ['Definição em uma frase', 'Termos-chave para memorizar'],
      },
      {
        h: '💡 Exemplos',
        color: '#d97706',
        items: ['Exemplo do dia a dia', 'Exemplo prático do exercício'],
      },
      {
        h: '❓ Dúvidas',
        color: '#dc2626',
        items: ['O que ainda não ficou claro', 'Pergunta para levar ao professor'],
      },
      {
        h: '✅ Próximos passos',
        color: '#059669',
        items: ['Revisar em 24 horas', 'Aplicar em um exercício novo'],
      },
    ]),
  },
  {
    title: 'Mapa Mental — Projeto Criativo',
    html: mindMapDoc('PROJETO CRIATIVO', [
      {
        h: '🎨 Visual',
        color: '#7c3aed',
        items: ['Paleta (máx. 3 cores)', 'Tipografia e tom visual'],
      },
      {
        h: '🗂️ Entregas',
        color: '#2563eb',
        items: ['Versão 1 — rascunho', 'Versão 2 — refinada', 'Arte final exportada'],
      },
      {
        h: '📣 Publicação',
        color: '#059669',
        items: ['Canal de publicação', 'Legenda e hashtags', 'Data de postagem'],
      },
    ]),
  },
  {
    title: 'Mapa Mental — Mapa de Decisão',
    html: mindMapDoc('DECISÃO', [
      {
        h: '👍 Prós',
        color: '#059669',
        items: ['Benefícios imediatos', 'Ganhos no longo prazo'],
      },
      {
        h: '👎 Contras',
        color: '#dc2626',
        items: ['Custos e riscos', 'O que pode dar errado'],
      },
      {
        h: '🔀 Alternativas',
        color: '#d97706',
        items: ['Plano B viável', 'O que dá para adiar'],
      },
      {
        h: '⚖️ Critério de escolha',
        color: '#7c3aed',
        items: ['O que pesa mais na decisão', 'Prazo para decidir'],
      },
    ]),
  },
  {
    title: 'Mapa Mental — Ciclo de Estudos',
    html: mindMapDoc('CICLO DE ESTUDOS', [
      {
        h: '🔁 Revisão 24h',
        color: '#7c3aed',
        items: ['Reler o resumo do dia', 'Refazer 2 exercícios'],
      },
      {
        h: '📆 Revisão 7 dias',
        color: '#2563eb',
        items: ['Flashcards do tema', 'Explicar em voz alta'],
      },
      {
        h: '✍️ Prática',
        color: '#d97706',
        items: ['Questões novas do tema', 'Simulado curto'],
      },
      {
        h: '📊 Avaliação',
        color: '#059669',
        items: ['Pontos fortes', 'Tema para reforçar na próxima rodada'],
      },
    ]),
  },
  {
    title: 'Mapa Mental — Linha do Tempo',
    html: mindMapDoc('LINHA DO TEMPO', [
      {
        h: '1️⃣ Semana 1',
        color: '#7c3aed',
        items: ['Marco inicial do plano', 'Entrega parcial 1'],
      },
      {
        h: '2️⃣ Semana 2',
        color: '#2563eb',
        items: ['Desenvolvimento principal', 'Checkpoint de revisão'],
      },
      {
        h: '3️⃣ Semana 3',
        color: '#d97706',
        items: ['Ajustes finais', 'Validação com o público'],
      },
      {
        h: '🏁 Entrega',
        color: '#059669',
        items: ['Versão final', 'Divulgação do resultado'],
      },
    ]),
  },
  {
    title: 'Mapa Mental — Aula Invertida',
    html: mindMapDoc('AULA INVERTIDA', [
      {
        h: '🏠 Antes (em casa)',
        color: '#7c3aed',
        items: ['Assistir ao vídeo da aula', 'Anotar as dúvidas'],
      },
      {
        h: '🏫 Durante (sala)',
        color: '#2563eb',
        items: ['Discutir as dúvidas', 'Exercício guiado em dupla'],
      },
      {
        h: '🎯 Depois (fixação)',
        color: '#059669',
        items: ['Lista de fixação', 'Aplicar no projeto real'],
      },
      {
        h: '📝 Avaliação',
        color: '#dc2626',
        items: ['Quiz rápido do tema', 'Retomada na próxima aula'],
      },
    ]),
  },
  {
    title: 'Mapa Mental — Metas (OKR)',
    html: mindMapDoc('OBJETIVO DO TRIMESTRE', [
      {
        h: '🎯 KR1',
        color: '#7c3aed',
        items: ['Meta mensurável', 'Indicador de acompanhamento'],
      },
      {
        h: '📈 KR2',
        color: '#2563eb',
        items: ['Meta mensurável', 'Data limite'],
      },
      {
        h: '🚀 KR3',
        color: '#059669',
        items: ['Meta mensurável', 'Responsável pela entrega'],
      },
      {
        h: '🛠️ Iniciativas',
        color: '#d97706',
        items: ['Ação desta semana', 'Apoio necessário'],
      },
    ]),
  },
]

function mindMapDoc(
  central: string,
  branches: Array<{ h: string; color: string; items: string[] }>,
): string {
  const cards = branches
    .map(
      (b) =>
        `<div style="flex:1 1 240px; min-width:220px; border:2px solid ${b.color}55; border-top:6px solid ${b.color}; border-radius:14px; padding:12px 14px; background:#fafaff;">` +
        `<p style="margin:0 0 8px; font-weight:800; color:${b.color};">${b.h}</p>` +
        `<ul style="margin:0; padding-left:18px;">` +
        b.items.map((i) => `<li style="margin:4px 0;">${i}</li>`).join('') +
        `</ul></div>`,
    )
    .join('\n')
  return `<div style="text-align:center; margin:20px 0 24px;">
 <span style="display:inline-block; padding:16px 34px; border-radius:9999px; background:#7c3aed; color:#ffffff; font-size:22px; font-weight:800; letter-spacing:0.5px; box-shadow:0 8px 20px #7c3aed44;">${central}</span>
</div>
<div style="display:flex; flex-wrap:wrap; gap:14px; justify-content:center;">
${cards}
</div>
<p style="margin-top:22px; color:#9ca3af; font-size:13px; text-align:center;">Mapa mental pronto para editar: troque os ramos, cores e itens conforme o seu conteúdo.</p>`
}

export interface SpaceModelGroup {
  label: string
  presets: SpaceModelPreset[]
}

/**
 * Galerias de modelos aplicáveis ao espaço atual, usadas pela barra de ferramentas.
 * Espaços gerenciados (Word/Excel/Code/Slides) retornam []: já possuem galeria própria
 * (WORD_FULL_MODELS, EXCEL_FULL_MODELS, CODE_TEMPLATES, PRESENTATION_MODELS).
 */
export function listSpaceModelGroups(spaceId: string, spaceLabel: string): SpaceModelGroup[] {
  const managed = ['word', 'excel', 'code', 'powerpoint']
  if (managed.includes(spaceId)) return []
  const key = `${spaceId} ${spaceLabel}`
  const dedicated = DEDICATED_PRESETS.filter((p) => p.match.test(key)).map((p) => p.preset)
  const groups: SpaceModelGroup[] = []
  if (dedicated.length > 0) {
    groups.push({ label: `Modelos ${spaceLabel || 'do espaço'}`, presets: dedicated })
  }
  if (/espaço|espaco|criativ|mapa/i.test(key)) {
    groups.push({ label: 'Mapas Mentais', presets: MIND_MAP_LIBRARY })
  } else {
    groups.push({ label: 'Mapas Mentais (todos os espaços)', presets: MIND_MAP_LIBRARY })
  }
  return groups
}
