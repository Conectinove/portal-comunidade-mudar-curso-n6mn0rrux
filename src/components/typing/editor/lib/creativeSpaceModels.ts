// src/components/typing/editor/lib/creativeSpaceModels.ts
// Modelos prontos para os espaços criativos Imagem, Vídeo e Canva do Editor Avançado v2.0,
// no mesmo padrão dos 22 Modelos Excel (excelFullModels.ts): conteúdo real de exemplo,
// aplicável com um clique pela gaveta "Modelos" do espaço.

import type { EditorV2Template } from './editorV2Data'

export type CreativeSpaceModelSet = EditorV2Template[]

export const CREATIVE_SPACE_MODEL_SETS: Record<string, CreativeSpaceModelSet> = {
  imagem: [
    {
      id: 'img-brief-arte',
      label: 'Brief de Criação de Arte',
      icon: '🖼️',
      content: `BRIEF DE CRIAÇÃO DE ARTE

Projeto: [nome da campanha ou peça]
Formato final: [social / impresso / web] · Prazo: [data]

PÚBLICO
[Para quem é a arte e onde ela será vista.]

DIREÇÃO VISUAL
• Paleta: [cores principais]
• Tipografia: [fontes]
• Referências: [links ou nomes]

ENTREGÁVEIS
[ ] Abertura (.psd/.ai)
[ ] Versão final em PDF/PNG
[ ] Versões para redes (quadrada, stories, vertical)`,
    },
    {
      id: 'img-moodboard',
      label: 'Moodboard Visual',
      icon: '🎨',
      content: `MOODBOARD — [NOME DO PROJETO]

CONCEITO
[Palavras que resumem a atmosfera: ex. clean, acolhedor, tecnológico.]

PALETA
• Primária: [hex]
• Secundária: [hex]
• Neutras: [hex]

TIPOGRAFIA
• Títulos: [fonte]
• Texto: [fonte]

TEXTURAS E REFERÊNCIAS
• [referência 1]
• [referência 2]
• [referência 3]

EVITAR
[o que não combina com o projeto]`,
    },
    {
      id: 'img-banner-web',
      label: 'Especificação de Banner Web',
      icon: '📐',
      content: `ESPECIFICAÇÃO DE BANNER WEB

Campanha: [nome]

DIMENSÕES
• Desktop hero: 1920 × 600 px
• Mobile hero: 800 × 600 px
• Retângulo médio: 300 × 250 px

REGRAS
• Texto principal legível em 100% de zoom
• Logo com área de respiro mínima de 24 px
• Peso máximo do arquivo: 300 KB (JPG/PNG)

CTA
Texto: [ex: Comece hoje] · Link: [url]`,
    },
    {
      id: 'img-tratamento-foto',
      label: 'Roteiro de Tratamento de Imagem',
      icon: '🪄',
      content: `ROTEIRO DE TRATAMENTO DE IMAGEM

Arquivo original: [nome] · Entrega: [data]

1. AJUSTES BÁSICOS
   • Exposição: [ajuste]
   • Contraste e balanço de branco
2. RECORTE E ENQUADRAMENTO
   • Formato de entrega: [proporção]
3. TRATAMENTO
   • Remoção de elementos: [quais]
   • Suavização: [onde]
4. ACABAMENTO
   • Nitidez, grain e vignette
5. EXPORTAR
   • [uso final e resolução]`,
    },
    {
      id: 'img-grade-posts',
      label: 'Grade de Posts (Instagram)',
      icon: '📱',
      content: `GRADE DE POSTS — INSTAGRAM · [MÊS]

SEM 1
• Seg: [tema] — formato carrossel
• Qua: [tema] — formato reels capa
• Sex: [tema] — formato estático

SEM 2
• Seg: [tema]
• Qua: [tema]
• Sex: [tema]

PADRÃO VISUAL
• Cores alternadas: [padrão]
• Fonte de destaque: [fonte]
• Logo sempre no canto inferior direito`,
    },
    {
      id: 'img-checklist-arte',
      label: 'Checklist de Revisão de Arte',
      icon: '✅',
      content: `CHECKLIST DE REVISÃO DE ARTE

TEXTOS
[ ] Ortografia revisada
[ ] Nenhuma palavra cortada

IDENTIDADE
[ ] Logotipo na versão correta
[ ] Cores dentro da paleta

TÉCNICO
[ ] Resolução adequada ao meio
[ ] Margens de segurança respeitadas
[ ] Sangria de 3 mm (impresso)

APROVAÇÃO
Revisado por: [nome] · Data: [data]`,
    },
  ],
  video: [
    {
      id: 'vid-roteiro-aula',
      label: 'Roteiro de Vídeo-Aula',
      icon: '🎬',
      content: `ROTEIRO DE VÍDEO-AULA

Aula: [título] · Duração estimada: [min]

ABERTURA (0:00–0:30)
• Cumprimento e tema da aula
• O que o aluno vai conseguir fazer ao final

DESENVOLVIMENTO
• Bloco 1: [assunto] — demonstração na tela
• Bloco 2: [assunto] — exemplo prático
• Bloco 3: [assunto] — erro comum e como evitar

ENCERRAMENTO
• Resumo em 1 frase
• Próximo passo: [tarefa/aula]`,
    },
    {
      id: 'vid-storyboard',
      label: 'Storyboard de Cenas',
      icon: '🗂️',
      content: `STORYBOARD — [PROJETO]

CENA 1
Plano: [aberto/fechado/detalhe] · Ação: [o que acontece] · Áudio: [narração/música]

CENA 2
Plano: · Ação: · Áudio:

CENA 3
Plano: · Ação: · Áudio:

CENA 4
Plano: · Ação: · Áudio:

OBSERVAÇÕES
Transições: [corte/fade] ·Duração total alvo: [min]`,
    },
    {
      id: 'vid-cronograma-producao',
      label: 'Cronograma de Produção',
      icon: '📅',
      content: `CRONOGRAMA DE PRODUÇÃO DE VÍDEO

PRÉ-PRODUÇÃO
[ ] Roteiro aprovado — [data]
[ ] Locação e equipamentos — [data]

GRAVAÇÃO
[ ] Dia 1: [cenas] — [data]
[ ] Dia 2: [cenas] — [data]

PÓS-PRODUÇÃO
[ ] Edição e corte — [data]
[ ] Cor e áudio — [data]
[ ] Revisão final e entrega — [data]`,
    },
    {
      id: 'vid-roteiro-reels',
      label: 'Roteiro de Reels (60s)',
      icon: '⚡',
      content: `ROTEIRO DE REELS · 60 SEGUNDOS

GANCHO (0–3s)
"Frase que prende a atenção imediatamente."

DESENVOLVIMENTO (3–45s)
• Ponto 1: [dica] — mostra na tela
• Ponto 2: [dica] — exemplo rápido
• Ponto 3: [dica] — erro comum

CTA (45–60s)
"Chamada para ação: seguir, salvar ou comentar."

LEGENDA
[texto do post + hashtags]`,
    },
    {
      id: 'vid-checklist-gravacao',
      label: 'Checklist de Gravação',
      icon: '✅',
      content: `CHECKLIST DE GRAVAÇÃO

EQUIPAMENTO
[ ] Cartão de memória vazio e bateria cheia
[ ] Microfone testado (áudio de referência)

CENÁRIO
[ ] Iluminação testada no enquadramento
[ ] Fundo limpo e coerente com a marca

CONTEÚDO
[ ] Roteiro impresso ou no teleprompter
[ ] Tomada extra de segurança por bloco

PÓS
[ ] Backup dos arquivos em 2 locais`,
    },
    {
      id: 'vid-roteiro-tutorial',
      label: 'Roteiro de Tutorial Passo a Passo',
      icon: '🎙️',
      content: `ROTEIRO DE TUTORIAL PASSO A PASSO

Tema: [o que o aluno vai aprender]

PASSO 1 — [ação]
O que fazer: · Por que fazer: · Dica:

PASSO 2 — [ação]
O que fazer: · Por que fazer: · Dica:

PASSO 3 — [ação]
O que fazer: · Por que fazer: · Dica:

RESULTADO FINAL
[como o aluno confirma que deu certo]`,
    },
  ],
  canva: [
    {
      id: 'canva-post-instagram',
      label: 'Post de Instagram',
      icon: '📱',
      content: `POST DE INSTAGRAM — 1080 × 1080

Título: [frase curta de impacto, máx. 7 palavras]
Subtítulo: [complemento, máx. 12 palavras]

Estrutura:
• Título no terço superior
• Elemento gráfico central
• Logo e @perfil no rodapé

Legenda:
[primeira linha de gancho] + [contexto] + CTA
Hashtags: [3 a 8 hashtags do nicho]`,
    },
    {
      id: 'canva-capa-ebook',
      label: 'Capa de E-book',
      icon: '📕',
      content: `CAPA DE E-BOOK — 1600 × 2560 px

Título: [título do material]
Subtítulo: [promessa principal]
Autoria: [nome e credencial]

Elementos:
• Contraste alto entre título e fundo
• Selo ou marca no canto superior
• Série/edição no rodapé

Sinopse (contracapa):
[3 linhas resumindo o benefício do material]`,
    },
    {
      id: 'canva-slide-institucional',
      label: 'Slide Institucional',
      icon: '🖥️',
      content: `SLIDE INSTITUCIONAL — 1920 × 1080

Título: [nome da empresa/curso]
Subtítulo: [proposta de valor em 1 frase]

Blocos:
• Quem somos: [1 frase]
• O que entregamos: [3 pilares]
• Prova: [número ou depoimento]

Contato
[site] · [e-mail] · [@redes sociais]`,
    },
    {
      id: 'canva-cardapio',
      label: 'Cardápio Digital',
      icon: '🍽️',
      content: `CARDÁPIO DIGITAL — [ESTABELECIMENTO]

ENTRADAS
• [item] — [descrição curta] · R$ [valor]
• [item] — [descrição curta] · R$ [valor]

PRATOS PRINCIPAIS
• [item] — [descrição curta] · R$ [valor]
• [item] — [descrição curta] · R$ [valor]

BEBIDAS
• [item] · R$ [valor]

Combinação do dia: [promoção]`,
    },
    {
      id: 'canva-flyer-evento',
      label: 'Flyer de Evento',
      icon: '🎉',
      content: `FLYER DE EVENTO — 1080 × 1350

EVENTO: [nome]
Data: [dd/mm] · Horário: [hh às hh]
Local: [endereço ou link da transmissão]

DESTAQUES
• [atração ou benefício 1]
• [atração ou benefício 2]

INGRESSOS / INSCRIÇÃO
[valor ou "gratuito"] · [link ou contato]

Realização: [marca]`,
    },
    {
      id: 'canva-banner-curso',
      label: 'Banner de Curso',
      icon: '🎓',
      content: `BANNER DE CURSO — 1200 × 628

Curso: [nome do curso]
Promessa: [o que o aluno conquista]
Formato: [online/presencial] · Carga horária: [h]

Para quem é:
[1 frase descrevendo o público ideal]

Comece hoje:
[link de inscrição] · [prova social curta]`,
    },
  ],
}
