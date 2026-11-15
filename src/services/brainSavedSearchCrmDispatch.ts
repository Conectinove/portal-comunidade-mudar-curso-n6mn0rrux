import { dispatchCrmEvent } from '@/services/crmIntegrationService'

/**
 * Dispara o evento 'busca' para o CRM quando o usuário salva uma busca
 * favorita no Segundo Cérebro (MagicAuthor). Mesmo padrão do
 * centralPostCrmDispatch.ts (posts e compartilhamentos): dispatcher unificado,
 * fire-and-forget — sem URL de CRM configurada o dispatcher registra
 * 'aguardando_crm' no log unificado (crm_logs) e NUNCA quebra o salvamento.
 */
export async function dispatchBrainSavedSearchToCrm(payload: {
  name: string
  query: string
  source?: string | null
  period?: string
  sort?: string
}): Promise<void> {
  const term = (payload.query || payload.name || 'Busca do Segundo Cérebro').trim()
  try {
    await dispatchCrmEvent('busca', {
      id: `busca:${payload.name}:${Date.now()}`,
      titulo: term,
      busca_termo: term,
      busca_nome: payload.name || '',
      busca_fonte: payload.source || '',
      busca_periodo: payload.period || '',
      busca_ordenacao: payload.sort || '',
      origem: 'segundo_cerebro_busca',
      link: `${window.location.origin}/comunidade`,
      data: new Date().toISOString(),
    })
  } catch (err) {
    // Sem URL de CRM configurada ou dispatcher indisponível: registra e não falha o salvamento
    console.info('[BrainSavedSearchCrm] Evento CRM busca registrado como aguardando_crm:', err)
    try {
      const { dispatchCrmWebhookEvent } = await import('@/services/centralIntegracoesService')
      void dispatchCrmWebhookEvent('aguardando_crm', {
        evento: 'busca',
        busca_termo: term,
        busca_nome: payload.name || '',
        origem: 'segundo_cerebro_busca',
      })
    } catch {
      // Sem integração ativa: nenhuma ação adicional possível
    }
  }
}
