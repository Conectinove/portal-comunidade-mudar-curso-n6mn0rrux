/**
 * Serviço do Servidor MCP (Autorizações).
 * Rotas autenticadas do hook mcp_server.js (PocketBase):
 *   GET  /backend/v1/mcp/tokens          — lista os tokens do admin logado
 *   POST /backend/v1/mcp/tokens          — cria (token completo aparece 1×)
 *   POST /backend/v1/mcp/tokens/{id}/revoke — revoga
 */

import pocketbase from '@/lib/pocketbase/client'

export interface McpTokenItem {
  id: string
  name: string
  token_prefix: string
  revoked: boolean
  last_used_at: string
  created: string
}

export interface McpTokenCreated extends McpTokenItem {
  token: string // valor completo — aparece UMA ÚNICA vez
}

const BASE = '/backend/v1/mcp/tokens'

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = pocketbase.authStore.token
  if (!token) throw new Error('Faça login como administrador para gerenciar tokens MCP.')

  try {
    // pb.send aponta para o baseUrl do PocketBase (backend correto — evita 405 do host estático).
    return await pocketbase.send<T>(path, {
      method,
      headers: { Authorization: token },
      ...(method !== 'GET' ? { body: (body ?? {}) as Record<string, unknown> } : {}),
    })
  } catch (err) {
    throw normalizePbError(err)
  }
}

function normalizePbError(err: unknown): Error {
  const anyErr = err as { status?: number; message?: string; response?: { message?: string } }
  const status = anyErr?.status
  const msg = anyErr?.response?.message || anyErr?.message
  if (status === 401) return new Error('Sessão expirada. Faça login novamente.')
  if (status === 403) return new Error('Apenas administradores podem gerenciar tokens MCP.')
  return new Error(msg || `Erro ${status ?? 'desconhecido'}`)
}

export const mcpTokensService = {
  list(): Promise<McpTokenItem[]> {
    return request<{ items: McpTokenItem[] }>('GET', BASE).then((r) => r.items || [])
  },

  create(name: string): Promise<McpTokenCreated> {
    return request<McpTokenCreated>('POST', BASE, { name })
  },

  revoke(id: string): Promise<{ id: string; revoked: boolean }> {
    return request<{ id: string; revoked: boolean }>('POST', `${BASE}/${id}/revoke`, {})
  },
}

/** URL pública do servidor MCP do portal — sempre a mesma base do backend PocketBase em uso. */
export const MCP_SERVER_URL = `${pocketbase.baseUrl}/backend/v1/mcp`

/** Endpoint de chat do assistente nativo do portal (Donna) — hook assistant_chat.js. */
export const ASSISTANT_CHAT_URL = `${pocketbase.baseUrl}/backend/v1/assistant/chat`

/** Metadados do conector MCP — todos derivam da MESMA MCP_SERVER_URL (nada hardcoded). */
export const MCP_SERVER_NAME = 'mudar-curso'
export const MCP_SERVER_DISPLAY_NAME = 'Mudar Curso'
export const MCP_TRANSPORT = 'http'
export const MCP_PROTOCOL_VERSION = '2025-06-18'

/** Exemplo de configuração JSON do conector (ChatGPT/Claude Desktop). */
export const MCP_CONNECTOR_EXAMPLE = {
  name: MCP_SERVER_DISPLAY_NAME,
  transport: MCP_TRANSPORT,
  url: MCP_SERVER_URL,
  description: 'Ações e dados da plataforma Mudar Curso via MCP.',
}

/** Bloco de variáveis de ambiente pronto para copiar. */
export const MCP_ENV_EXAMPLE = [
  `MCP_SERVER_URL=${MCP_SERVER_URL}`,
  `MCP_SERVER_NAME=${MCP_SERVER_NAME}`,
  `MCP_SERVER_DISPLAY_NAME="${MCP_SERVER_DISPLAY_NAME}"`,
  `MCP_TRANSPORT=${MCP_TRANSPORT}`,
  `MCP_PROTOCOL_VERSION=${MCP_PROTOCOL_VERSION}`,
].join('\n')

/** Catálogo das ferramentas expostas pelo servidor MCP (para a UI). */
export interface McpToolInfo {
  name: string
  description: string
  adminOnly?: boolean
  readOnly?: boolean
}

export const MCP_TOOLS: McpToolInfo[] = [
  {
    name: 'courses_list',
    description: 'Lista os cursos com busca por título/descrição/categoria e paginação.',
    readOnly: true,
  },
  { name: 'courses_get', description: 'Devolve um curso completo por id.', readOnly: true },
  {
    name: 'turmas_list',
    description: 'Lista as turmas (filtro por curso e status).',
    readOnly: true,
  },
  { name: 'turmas_get', description: 'Devolve uma turma completa por id.', readOnly: true },
  { name: 'lessons_list', description: 'Lista as aulas por curso e módulo.', readOnly: true },
  {
    name: 'students_list',
    description: 'Lista os alunos do portal.',
    adminOnly: true,
    readOnly: true,
  },
  {
    name: 'student_progress_get',
    description: 'Progresso e aulas concluídas de um aluno (o próprio por padrão).',
    readOnly: true,
  },
  { name: 'xp_leaderboard', description: 'Top N do ranking de XP da comunidade.', readOnly: true },
  { name: 'posts_list', description: 'Lista os posts do feed do dono do token.', readOnly: true },
  { name: 'events_list', description: 'Lista os eventos da comunidade.', readOnly: true },
  {
    name: 'notifications_list',
    description: 'Lista as notificações do dono do token.',
    readOnly: true,
  },
  {
    name: 'payments_list',
    description: 'Lista pagamentos com status e valor (sem dados sensíveis).',
    adminOnly: true,
    readOnly: true,
  },
  {
    name: 'leads_list',
    description: 'Lista os leads do CRM com status e origem.',
    adminOnly: true,
    readOnly: true,
  },
  { name: 'settings_get', description: 'Lê as configurações públicas do portal.', readOnly: true },
  { name: 'news_list', description: 'Lista as notícias publicadas no feed.', readOnly: true },
  { name: 'posts_create', description: 'Cria um post no feed em nome do dono do token.' },
  { name: 'events_create', description: 'Cria um evento na comunidade.' },
  {
    name: 'notifications_create',
    description: 'Cria uma notificação para um usuário.',
    adminOnly: true,
  },
  {
    name: 'news_create',
    description: 'Cria uma notícia (cai na fila de revisão antes de publicar).',
    adminOnly: true,
  },
  { name: 'leads_create', description: 'Cria um lead no CRM.', adminOnly: true },
  {
    name: 'leads_update',
    description: 'Atualiza status, notas ou valor de um lead.',
    adminOnly: true,
  },
  { name: 'user_settings_update', description: 'Atualiza as preferências do dono do token.' },
  { name: 'turma_enroll_create', description: 'Matricula um aluno em uma turma.', adminOnly: true },
]
