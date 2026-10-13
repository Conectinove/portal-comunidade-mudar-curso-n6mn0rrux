// src/services/attendanceRules.ts
import pb from '@/lib/pocketbase/client'
import type { AttendanceRuleRecord, AttendanceRuleLogRecord } from '@/types/attendanceRules'

/**
 * Listar todas as réguas de atendimento ordenadas por criação desc
 */
export async function listAttendanceRules(): Promise<AttendanceRuleRecord[]> {
  try {
    return await pb.collection('attendance_rules').getFullList<AttendanceRuleRecord>({
      sort: '-created',
      requestKey: null,
    })
  } catch (err) {
    console.error('Erro ao listar réguas de atendimento:', err)
    return []
  }
}

/**
 * Buscar régua por ID
 */
export async function getAttendanceRule(id: string): Promise<AttendanceRuleRecord | null> {
  try {
    return await pb.collection('attendance_rules').getOne<AttendanceRuleRecord>(id, {
      requestKey: null,
    })
  } catch (err) {
    console.error('Erro ao buscar régua:', err)
    return null
  }
}

/**
 * Criar nova régua
 */
export async function createAttendanceRule(
  data: Partial<AttendanceRuleRecord>,
): Promise<AttendanceRuleRecord> {
  const currentUserId = pb.authStore.record?.id
  const payload = {
    nome: data.nome?.trim() || 'Nova Régua de Atendimento',
    descricao: data.descricao?.trim() || '',
    canal_principal: data.canal_principal || 'whatsapp',
    gatilho_tipo: data.gatilho_tipo || 'tag_adicionada',
    gatilho_rotulo: data.gatilho_rotulo?.trim() || 'Tag Adicionada',
    segmento_alvo: data.segmento_alvo?.trim() || 'Geral',
    tags: Array.isArray(data.tags) ? data.tags : [],
    etapas: Array.isArray(data.etapas) ? data.etapas : [],
    ativo: data.ativo ?? true,
    mensagens_enviadas: data.mensagens_enviadas || 0,
    conversoes_count: data.conversoes_count || 0,
    receita_gerada: data.receita_gerada || 0,
    criado_por: currentUserId || null,
  }

  return await pb.collection('attendance_rules').create<AttendanceRuleRecord>(payload)
}

/**
 * Atualizar régua
 */
export async function updateAttendanceRule(
  id: string,
  data: Partial<AttendanceRuleRecord>,
): Promise<AttendanceRuleRecord> {
  return await pb.collection('attendance_rules').update<AttendanceRuleRecord>(id, data)
}

/**
 * Alternar status ativo/inativo
 */
export async function toggleAttendanceRuleActive(
  id: string,
  ativo: boolean,
): Promise<AttendanceRuleRecord> {
  return await pb.collection('attendance_rules').update<AttendanceRuleRecord>(id, { ativo })
}

/**
 * Duplicar uma régua de atendimento
 */
export async function duplicateAttendanceRule(
  original: AttendanceRuleRecord,
): Promise<AttendanceRuleRecord> {
  const payload: Partial<AttendanceRuleRecord> = {
    nome: `${original.nome} (Cópia)`,
    descricao: original.descricao,
    canal_principal: original.canal_principal,
    gatilho_tipo: original.gatilho_tipo,
    gatilho_rotulo: original.gatilho_rotulo,
    segmento_alvo: original.segmento_alvo,
    tags: original.tags ? [...original.tags] : [],
    etapas: original.etapas ? JSON.parse(JSON.stringify(original.etapas)) : [],
    ativo: false, // Inicia inativa para revisão
    mensagens_enviadas: 0,
    conversoes_count: 0,
    receita_gerada: 0,
  }
  return await createAttendanceRule(payload)
}

/**
 * Excluir régua
 */
export async function deleteAttendanceRule(id: string): Promise<boolean> {
  try {
    await pb.collection('attendance_rules').delete(id)
    return true
  } catch (err) {
    console.error('Erro ao excluir régua:', err)
    return false
  }
}

/**
 * Disparar etapa de teste via endpoint backend dedicado
 */
export async function testSendAttendanceRule(
  ruleId: string,
  data: { nome?: string; email?: string; whatsapp?: string },
): Promise<{ success: boolean; message: string; regua?: string }> {
  try {
    const res = await fetch(
      `${import.meta.env.VITE_POCKETBASE_URL}/backend/v1/attendance-rules/${ruleId}/test-send`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      },
    )
    if (!res.ok) {
      throw new Error(`Falha HTTP ${res.status}`)
    }
    return (await res.json()) as { success: boolean; message: string; regua?: string }
  } catch (err) {
    console.warn('Erro ao disparar teste de régua:', err)
    return { success: false, message: 'Falha na comunicação com o backend.' }
  }
}

/**
 * Listar logs recentes de execução de réguas
 */
export async function listAttendanceRuleLogs(limit = 50): Promise<AttendanceRuleLogRecord[]> {
  try {
    return await pb
      .collection('attendance_rule_logs')
      .getList<AttendanceRuleLogRecord>(1, limit, {
        sort: '-created',
        requestKey: null,
      })
      .then((res) => res.items)
  } catch (err) {
    console.warn('Erro ao buscar logs de réguas:', err)
    return []
  }
}
