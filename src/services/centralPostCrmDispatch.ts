import { dispatchCrmEvent } from '@/services/crmIntegrationService'

/**
 * Dispara o evento 'post' para o CRM quando um post da Central é publicado.
 * Usa o dispatcher unificado (notificationDispatcherService -> dispatchCrmEvent),
 * que respeita a URL do CRM salva nas configurações (crm_integrations + crm_webhook_url),
 * grava no log unificado (crm_logs) e sincroniza os pixels de marketing.
 * Falha silenciosamente para nunca bloquear a publicação do post.
 */
export async function dispatchCentralPostToCrm(post: {
  id: string
  title: string
  author_name?: string
  slug?: string
  status?: string
  published_at?: string
  feed_post_id?: string
}): Promise<void> {
  try {
    const publicUrl = `${window.location.origin}/comunidade/central/posts/${post.id}/visualizar`
    await dispatchCrmEvent('post', {
      id: post.id,
      post_id: post.id,
      titulo: post.title || 'Publicação da Central',
      post_titulo: post.title || 'Publicação da Central',
      autor: post.author_name || 'Equipe Editorial',
      link: publicUrl,
      slug: post.slug || '',
      origem: 'central_editorial',
      status: post.status || 'publicado',
      published_at: post.published_at || new Date().toISOString(),
      feed_post_id: post.feed_post_id || '',
      data: new Date().toISOString(),
    })
  } catch (err) {
    // Sem URL de CRM configurada ou dispatcher indisponível: registra e não falha a publicação
    console.info('[CentralPostCrm] Evento CRM post registrado como aguardando_crm:', err)
    try {
      const { dispatchCrmWebhookEvent } = await import('@/services/centralIntegracoesService')
      void dispatchCrmWebhookEvent('aguardando_crm', {
        post_id: post.id,
        titulo: post.title,
        autor: post.author_name,
        origem: 'central_editorial',
      })
    } catch {
      // Sem integração ativa: nenhuma ação adicional possível
    }
  }
}
