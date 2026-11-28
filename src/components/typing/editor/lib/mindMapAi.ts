// src/components/typing/editor/lib/mindMapAi.ts
// Geração de MAPA MENTAL com IA — POST /backend/v1/typing-lab/canvas/generate
// com type=mindmap (hook lab_canvas_ai.js). Converte a resposta JSON (nós +
// conexões) no formato mindMapDoc dos presets (SpaceModelPreset), pronto para
// ser aplicado pelo onApplyModel da SpaceToolsBar.
//
// Padrão de resposta: pb.send resolve para o CORPO JSON DIRETO (não res.data);
// aceitamos também o formato embrulhado { data: … } por robustez (padrão
// gravado em labCanvasState.ts linha ~230).

import pb from '@/lib/pocketbase/client'

export interface MindMapNode {
  id?: string
  label: string
  branch?: string
  color?: string
  children?: string[]
}

export interface MindMapAiResponse {
  type: 'mindmap'
  central?: string
  nodes?: MindMapNode[]
}

export interface MindMapAiRequest {
  topic: string
  /** Nível/curso opcional para contextualizar a IA (ex.: "Windows 11", "Informática básica"). */
  level?: string
}

const BRANCH_COLORS = [
  '#7c3aed',
  '#2563eb',
  '#059669',
  '#d97706',
  '#dc2626',
  '#0891b2',
  '#7c3aed',
  '#2563eb',
]

/** Converte a resposta da IA no HTML do preset (mesmo visual da galeria). */
export function mindMapResponseToPresetHtml(res: MindMapAiResponse): string {
  const central = (res.central || 'MAPA MENTAL').toString().slice(0, 80)
  const nodes = (Array.isArray(res.nodes) ? res.nodes : []).filter(
    (n) => n && typeof n.label === 'string' && n.label.trim(),
  )

  const cards = nodes
    .map((n, i) => {
      const color = /^#[0-9a-fA-F]{3,8}$/.test(n.color || '')
        ? (n.color as string)
        : BRANCH_COLORS[i % BRANCH_COLORS.length]
      const branch = (n.branch || n.label).toString().slice(0, 60)
      const children = (Array.isArray(n.children) ? n.children : [])
        .filter((c) => typeof c === 'string' && c.trim())
        .slice(0, 8)
      const items = children.length > 0 ? children : ['(detalhe a ser desenvolvido)']
      return (
        `<div style="flex:1 1 240px; min-width:220px; border:2px solid ${color}55; border-top:6px solid ${color}; border-radius:14px; padding:12px 14px; background:#fafaff;">` +
        `<p style="margin:0 0 8px; font-weight:800; color:${color};">${branch}</p>` +
        `<ul style="margin:0; padding-left:18px;">` +
        items.map((i) => `<li style="margin:4px 0;">${escapeHtml(String(i))}</li>`).join('') +
        `</ul></div>`
      )
    })
    .join('\n')

  return `<div style="text-align:center; margin:20px 0 24px;">
 <span style="display:inline-block; padding:16px 34px; border-radius:9999px; background:#7c3aed; color:#ffffff; font-size:22px; font-weight:800; letter-spacing:0.5px; box-shadow:0 8px 20px #7c3aed44;">${escapeHtml(central)}</span>
</div>
<div style="display:flex; flex-wrap:wrap; gap:14px; justify-content:center;">
${cards}
</div>
<p style="margin-top:22px; color:#9ca3af; font-size:13px; text-align:center;">Mapa mental gerado por IA a partir do tema "${escapeHtml(central)}". Revise e edite os ramos conforme necessário.</p>`
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Chama o hook lab_canvas_ai.js com type=mindmap e devolve o preset pronto. */
export async function generateMindMapAi(
  req: MindMapAiRequest,
): Promise<{ title: string; html: string }> {
  const topic = req.topic.trim()
  if (topic.length < 2) {
    throw new Error('Informe o tema do mapa mental (mínimo 2 caracteres).')
  }

  // pb.send resolve para o corpo JSON já parseado — aceitamos { data: … } por robustez.
  const res = (await pb.send('/backend/v1/typing-lab/canvas/generate', {
    method: 'POST',
    body: JSON.stringify({
      type: 'mindmap',
      prompt: topic,
      level: req.level || '',
    }),
  })) as MindMapAiResponse & { data?: MindMapAiResponse }

  const data = res && (res.type === 'mindmap' || Array.isArray(res.nodes)) ? res : res?.data
  if (!data || !Array.isArray(data.nodes) || data.nodes.length === 0) {
    throw new Error('A IA não conseguiu gerar um mapa mental válido. Tente outro tema.')
  }

  return {
    title: `Mapa Mental — ${topic.slice(0, 60)}`,
    html: mindMapResponseToPresetHtml(data),
  }
}
