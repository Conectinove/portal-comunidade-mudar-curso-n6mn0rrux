// src/types/attendanceRules.ts

export type AttendanceChannelType = 'whatsapp' | 'email' | 'in_app' | 'multicanal'

export type AttendanceTriggerType =
  | 'tag_adicionada'
  | 'lead_captado'
  | 'carrinho_abandonado'
  | 'falta_registrada'
  | 'matricula_concluida'
  | 'tempo_inativo'
  | 'manual'

export interface AttendanceRuleStep {
  ordem: number
  titulo: string
  canal: 'whatsapp' | 'email' | 'in_app'
  delay_minutos: number // 0 = imediato, 60 = 1 hora, 1440 = 1 dia
  texto: string
  cta_texto?: string
  cta_url?: string
}

export interface AttendanceRuleRecord {
  id: string
  nome: string
  descricao?: string
  canal_principal: AttendanceChannelType
  gatilho_tipo: AttendanceTriggerType
  gatilho_rotulo?: string
  segmento_alvo?: string
  tags?: string[]
  etapas?: AttendanceRuleStep[]
  ativo: boolean
  mensagens_enviadas?: number
  conversoes_count?: number
  receita_gerada?: number
  criado_por?: string
  created: string
  updated: string
}

export interface AttendanceRuleLogRecord {
  id: string
  regua: string
  etapa_ordem: number
  etapa_titulo?: string
  canal: 'whatsapp' | 'email' | 'in_app'
  destinatario_nome?: string
  destinatario_contato?: string
  status: 'enviado' | 'falha' | 'aguardando' | 'convertido'
  mensagem_snapshot?: string
  resposta_provedor?: Record<string, unknown>
  created: string
  updated: string
}
