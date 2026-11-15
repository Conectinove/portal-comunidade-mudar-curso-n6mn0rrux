import { dispatchCrmEvent } from '@/services/crmIntegrationService'

/**
 * Dispara o evento 'compartilhamento' para o CRM quando uma Sala de Aula
 * (curso/módulo) é compartilhada com alunos.
 * Mesmo padrão do evento 'post' da Central (centralPostCrmDispatch.ts):
 * - usa o dispatcher unificado (crmIntegrationService -> /backend/v1/crm/dispatch),
 *   que grava no log unificado (crm_logs);
 * - sem URL de CRM configurada, registra o evento como 'aguardando_crm';
 * - falha silenciosamente: o compartilhamento NUNCA falha por causa do CRM.
 */
export async function dispatchSalaDeAulaShareToCrm(payload: {
  courseId: string
  courseTitle: string
  link: string
  autor?: string
}): Promise<void> {
  try {
    await dispatchCrmEvent('compartilhamento', {
      id: payload.courseId,
      course_id: payload.courseId,
      titulo: payload.courseTitle || 'Sala de Aula',
      sala_titulo: payload.courseTitle || 'Sala de Aula',
      autor: payload.autor || 'Professor MudarCurso',
      link: payload.link,
      link_compartilhado: payload.link,
      origem: 'sala_de_aula',
      tipo: 'compartilhamento_sala',
      data: new Date().toISOString(),
    })
  } catch (err) {
    console.info('[SalaDeAulaCrm] Evento CRM compartilhamento registrado como aguardando_crm:', err)
    try {
      const { dispatchCrmWebhookEvent } = await import('@/services/centralIntegracoesService')
      void dispatchCrmWebhookEvent('aguardando_crm', {
        course_id: payload.courseId,
        titulo: payload.courseTitle,
        autor: payload.autor,
        link: payload.link,
        origem: 'sala_de_aula',
      })
    } catch {
      // Sem integração ativa: nenhuma ação adicional possível
    }
  }
}
