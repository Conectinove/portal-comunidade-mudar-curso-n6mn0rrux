/**
 * Cliente do proxy MCP do ConectInove (backend pocketbase/hooks/mcp_conectinove.js).
 * A URL do servidor MCP (credencial ia=) vive só no backend — o frontend nunca a vê.
 */

import pb from '@/lib/pocketbase/client'

export type McpToolParam = {
  name: string
  type: string
  description: string
  required: boolean
  enumValues?: string[]
}

export type McpTool = {
  name: string
  title: string
  description: string
  writable: boolean
  params: McpToolParam[]
}

/** As 16 tools conhecidas do servidor MCP do ConectInove (fallback se tools/list falhar). */
export const MCP_TOOLS_FALLBACK: McpTool[] = [
  {
    name: 'healthcheck_status',
    title: 'Healthcheck / Status',
    description: 'Verifica o estado do servidor MCP (issuer, ambiente e disponibilidade).',
    writable: false,
    params: [],
  },
  {
    name: 'status',
    title: 'Status do servidor',
    description: 'Alias de healthcheck: issuer, ambiente e estado geral.',
    writable: false,
    params: [],
  },
  {
    name: 'listar_cursos',
    title: 'Listar cursos',
    description: 'Lista todos os cursos do portal ConectInove.',
    writable: false,
    params: [],
  },
  {
    name: 'buscar_curso',
    title: 'Buscar curso',
    description: 'Busca um curso específico por id ou termo.',
    writable: false,
    params: [
      {
        name: 'id',
        type: 'string',
        description: 'Identificador ou termo de busca do curso',
        required: true,
      },
    ],
  },
  {
    name: 'listar_turmas',
    title: 'Listar turmas',
    description: 'Lista as turmas abertas dos cursos.',
    writable: false,
    params: [],
  },
  {
    name: 'consultar_certificado',
    title: 'Consultar certificado',
    description: 'Consulta um certificado emitido pelo portal.',
    writable: false,
    params: [
      { name: 'codigo', type: 'string', description: 'Código do certificado', required: true },
    ],
  },
  {
    name: 'gerar_trilha_estudo',
    title: 'Gerar trilha de estudo',
    description: 'Gera uma trilha de estudo personalizada para um objetivo.',
    writable: false,
    params: [
      {
        name: 'objetivo',
        type: 'string',
        description: 'Objetivo de aprendizagem do aluno',
        required: true,
      },
    ],
  },
  {
    name: 'search_courses',
    title: 'Search courses',
    description: 'Busca cursos por palavra-chave (inglês).',
    writable: false,
    params: [{ name: 'query', type: 'string', description: 'Termo de busca', required: true }],
  },
  {
    name: 'get_course',
    title: 'Get course',
    description: 'Detalhes de um curso pelo id (inglês).',
    writable: false,
    params: [{ name: 'course_id', type: 'string', description: 'Id do curso', required: true }],
  },
  {
    name: 'list_blog_posts',
    title: 'Listar posts do blog',
    description: 'Lista os artigos publicados no blog.',
    writable: false,
    params: [],
  },
  {
    name: 'listar_alunos',
    title: 'Listar alunos',
    description: 'Lista os alunos cadastrados.',
    writable: false,
    params: [],
  },
  {
    name: 'buscar_aluno',
    title: 'Buscar aluno',
    description: 'Busca um aluno por nome, e-mail ou telefone.',
    writable: false,
    params: [
      {
        name: 'termo',
        type: 'string',
        description: 'Nome, e-mail ou telefone do aluno',
        required: true,
      },
    ],
  },
  {
    name: 'consultar_matricula',
    title: 'Consultar matrícula',
    description: 'Consulta a matrícula de um aluno em um curso.',
    writable: false,
    params: [
      { name: 'aluno_id', type: 'string', description: 'Id do aluno', required: true },
      { name: 'curso_id', type: 'string', description: 'Id do curso', required: false },
    ],
  },
  {
    name: 'consultar_pagamentos',
    title: 'Consultar pagamentos',
    description: 'Consulta pagamentos de um aluno ou matrícula.',
    writable: false,
    params: [
      { name: 'aluno_id', type: 'string', description: 'Id do aluno', required: false },
      { name: 'matricula_id', type: 'string', description: 'Id da matrícula', required: false },
    ],
  },
  {
    name: 'criar_lead',
    title: 'Criar lead',
    description: 'Cria um novo lead no portal ConectInove.',
    writable: true,
    params: [
      { name: 'nome', type: 'string', description: 'Nome do lead', required: true },
      { name: 'email', type: 'string', description: 'E-mail do lead', required: true },
      { name: 'telefone', type: 'string', description: 'Telefone/WhatsApp', required: true },
      {
        name: 'curso_interesse',
        type: 'string',
        description: 'Curso de interesse',
        required: false,
      },
    ],
  },
  {
    name: 'atualizar_lead',
    title: 'Atualizar lead',
    description: 'Atualiza dados de um lead existente.',
    writable: true,
    params: [
      { name: 'lead_id', type: 'string', description: 'Id do lead', required: true },
      { name: 'nome', type: 'string', description: 'Nome do lead', required: false },
      { name: 'email', type: 'string', description: 'E-mail do lead', required: false },
      { name: 'telefone', type: 'string', description: 'Telefone/WhatsApp', required: false },
      { name: 'status', type: 'string', description: 'Novo status do lead', required: false },
    ],
  },
  {
    name: 'registrar_interesse_whatsapp',
    title: 'Registrar interesse WhatsApp',
    description: 'Registra o interesse de um contato via WhatsApp como lead.',
    writable: true,
    params: [
      { name: 'nome', type: 'string', description: 'Nome do contato', required: true },
      { name: 'telefone', type: 'string', description: 'Telefone/WhatsApp', required: true },
      {
        name: 'curso_interesse',
        type: 'string',
        description: 'Curso de interesse',
        required: false,
      },
    ],
  },
]

const MCP_TOOLS_READONLY = new Set(MCP_TOOLS_FALLBACK.filter((t) => !t.writable).map((t) => t.name))

/** Busca as tools reais do servidor MCP via tools/list; cai no fallback offline em caso de falha. */
export async function listMcpTools(): Promise<{ ok: boolean; tools: McpTool[]; message?: string }> {
  try {
    const res = await pb.send<{ sucesso: boolean; tools?: any[]; mensagem?: string }>(
      '/backend/v1/mcp_proxy/tools_list',
      { method: 'POST' },
    )
    if (res?.sucesso && Array.isArray(res.tools) && res.tools.length > 0) {
      const tools: McpTool[] = res.tools
        .filter((t) => t && typeof t.name === 'string')
        .map((t) => {
          const schema = t.inputSchema || {}
          const props = schema.properties || {}
          const required: string[] = Array.isArray(schema.required) ? schema.required : []
          const params: McpToolParam[] = Object.keys(props).map((p) => ({
            name: p,
            type: String(props[p]?.type || 'string'),
            description: String(props[p]?.description || ''),
            required: required.includes(p),
            enumValues: Array.isArray(props[p]?.enum) ? props[p].enum.map(String) : undefined,
          }))
          return {
            name: t.name,
            title: String(t.title || t.name),
            description: String(t.description || ''),
            writable: !MCP_TOOLS_READONLY.has(t.name),
            params,
          }
        })
      return { ok: true, tools }
    }
    return {
      ok: false,
      tools: MCP_TOOLS_FALLBACK,
      message:
        res?.mensagem || 'Servidor MCP não respondeu ao tools/list; exibindo catálogo local.',
    }
  } catch (err: any) {
    return {
      ok: false,
      tools: MCP_TOOLS_FALLBACK,
      message: err?.message || 'Falha ao contatar o proxy MCP; exibindo catálogo local.',
    }
  }
}

export type McpCallResponse = {
  sucesso: boolean
  tool?: string
  data?: unknown
  mensagem?: string
  lead_gravado?: { gravado: boolean; lead_id: string | null; duplicado: boolean }
}

/** Executa uma tool MCP pelo proxy do backend. */
export async function callMcpTool(
  toolName: string,
  args: Record<string, string>,
): Promise<McpCallResponse> {
  try {
    const res = await pb.send<McpCallResponse>(
      `/backend/v1/mcp_proxy/${encodeURIComponent(toolName)}`,
      {
        method: 'POST',
        body: { arguments: args },
      },
    )
    return res || { sucesso: false, mensagem: 'Resposta vazia do servidor.' }
  } catch (err: any) {
    return {
      sucesso: false,
      mensagem: err?.message || 'Falha na chamada ao proxy MCP.',
    }
  }
}
