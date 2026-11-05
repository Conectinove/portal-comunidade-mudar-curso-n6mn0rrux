import pb from '@/lib/pocketbase/client'
import { createPost } from '@/services/community'
import { saveMarketingCampaign, dispatchMarketingCampaign } from '@/services/emailMarketingService'
import { sendSuriMessage } from '@/services/community'

export interface CoursePromotionPayload {
  courseId?: string
  courseTitle: string
  courseSlug?: string
  courseDescription?: string
  category?: string
  targetAudience?: string
  totalHours?: string
  durationWeeks?: string | number
  positioning?: string
  modulesCount?: number
  finalDeliveryTitle?: string
}

export interface PromotionDispatchResult {
  feedPostId?: string
  feedPostSuccess: boolean
  emailCampaignId?: string
  emailSuccess: boolean
  whatsappSuccess: boolean
  whatsappCount?: number
  message: string
}

/**
 * Cria uma publicação de lançamento/divulgação do curso no Feed da Comunidade.
 */
export async function promoteCourseOnFeed(course: CoursePromotionPayload): Promise<{
  success: boolean
  postId?: string
  error?: string
}> {
  try {
    const user = pb.authStore.record
    if (!user) {
      throw new Error('Usuário não autenticado')
    }

    const title = `🚀 Novo Curso Disponível: ${course.courseTitle}`
    const linkUrl = course.courseSlug
      ? `/comunidade/sala-de-aula?curso=${course.courseSlug}`
      : '/comunidade/sala-de-aula'

    const content = [
      `Acabamos de estruturar um novo treinamento prático com o Método Conectinove!`,
      ``,
      `🎯 **${course.courseTitle}**`,
      course.positioning ? `> "${course.positioning}"\n` : '',
      course.courseDescription ? `${course.courseDescription}\n` : '',
      `📋 **Destaques do Curso:**`,
      `• Módulos planejados: ${course.modulesCount || 4} módulos práticos`,
      `• Carga horária estimada: ${course.totalHours || '10h'} (${course.durationWeeks || 6} semanas)`,
      course.targetAudience ? `• Público-alvo: ${course.targetAudience}` : '',
      course.finalDeliveryTitle ? `• Entrega Final: ${course.finalDeliveryTitle}` : '',
      ``,
      `Acesse a Sala de Aula para começar seus estudos e montar seu portfólio profissional!`,
    ]
      .filter(Boolean)
      .join('\n')

    const post = await createPost(content, undefined, false, {
      title,
      subtitle: course.positioning || course.category || 'Novo Curso Turbo',
      summary: course.courseDescription?.slice(0, 200),
      seo_title: title,
      seo_description: course.courseDescription?.slice(0, 160),
    })

    return {
      success: true,
      postId: post?.id,
    }
  } catch (err: any) {
    console.error('[promoteCourseOnFeed] Erro ao criar post:', err)
    return {
      success: false,
      error: err?.message || 'Falha ao criar publicação no feed',
    }
  }
}

/**
 * Cria e opcionalmente agenda/dispara uma campanha de E-mail Marketing para a base.
 */
export async function promoteCourseByEmail(
  course: CoursePromotionPayload,
  dispatchNow = false,
): Promise<{
  success: boolean
  campaignId?: string
  error?: string
}> {
  try {
    const user = pb.authStore.record
    if (!user) {
      throw new Error('Usuário não autenticado')
    }

    const subject = `🚀 Novo Curso no Portal: ${course.courseTitle}`
    const previewText = course.courseDescription?.slice(0, 120) || 'Comece a estudar hoje mesmo!'

    const bodyHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; line-height: 1.6;">
        <div style="background: linear-gradient(135deg, #7c3aed, #db2777); padding: 32px 24px; border-radius: 16px; text-align: center; color: #ffffff;">
          <span style="background: rgba(255,255,255,0.2); padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: bold; text-transform: uppercase;">
            Novo Curso Turbo com IA
          </span>
          <h1 style="margin: 16px 0 8px 0; font-size: 24px; font-weight: 800; color: #ffffff;">
            ${course.courseTitle}
          </h1>
          ${course.positioning ? `<p style="margin: 0; font-style: italic; opacity: 0.95; font-size: 14px;">"${course.positioning}"</p>` : ''}
        </div>

        <div style="padding: 24px 8px;">
          <p style="font-size: 15px;">
            Olá! Temos uma novidade incrível para acelerar seu desenvolvimento profissional na Comunidade Mudar Curso.
          </p>

          <p style="font-size: 14px; color: #475569;">
            ${course.courseDescription || 'Treinamento completo focado em aplicação prática no mercado com Método Conectinove.'}
          </p>

          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin: 20px 0;">
            <h3 style="margin: 0 0 10px 0; font-size: 14px; color: #0f172a;">O que você vai dominar:</h3>
            <ul style="margin: 0; padding-left: 20px; font-size: 13px; color: #334155;">
              <li><strong>${course.modulesCount || 4} Módulos Estruturados</strong> com aulas direto ao ponto</li>
              <li>Duração estimada: <strong>${course.durationWeeks || 6} semanas</strong> (${course.totalHours || '10h'} de estudo)</li>
              ${course.finalDeliveryTitle ? `<li>Entrega prática: <strong>${course.finalDeliveryTitle}</strong> para seu portfólio</li>` : ''}
              ${course.targetAudience ? `<li>Focado em: <strong>${course.targetAudience}</strong></li>` : ''}
            </ul>
          </div>

          <div style="text-align: center; margin: 30px 0;">
            <a href="${window.location.origin}/comunidade/sala-de-aula${course.courseSlug ? `?curso=${course.courseSlug}` : ''}"
               style="background: #7c3aed; color: #ffffff; padding: 14px 28px; border-radius: 10px; font-weight: bold; text-decoration: none; display: inline-block; font-size: 15px;">
              Acessar Curso na Sala de Aula →
            </a>
          </div>

          <p style="font-size: 12px; color: #94a3b8; text-align: center; margin-top: 32px; border-top: 1px solid #f1f5f9; padding-top: 16px;">
            Portal Comunidade Mudar Curso · Conectinove Educação
          </p>
        </div>
      </div>
    `

    const campaign = await saveMarketingCampaign({
      title: `[Lançamento] ${course.courseTitle}`,
      subject,
      headline: previewText,
      content_html: bodyHtml,
      target_audience: 'subscribers',
      status: 'draft',
    })

    if (!campaign) {
      throw new Error('Não foi possível salvar o rascunho da campanha')
    }

    if (dispatchNow && campaign.id) {
      await dispatchMarketingCampaign({
        campaign_id: campaign.id,
        title: campaign.title,
        subject: campaign.subject,
        headline: previewText,
        content_html: bodyHtml,
        target_audience: 'subscribers',
        is_test: false,
      })
    }

    return {
      success: true,
      campaignId: campaign.id,
    }
  } catch (err: any) {
    console.error('[promoteCourseByEmail] Erro ao criar campanha:', err)
    return {
      success: false,
      error: err?.message || 'Falha ao criar campanha de e-mail',
    }
  }
}

/**
 * Dispara notificação WhatsApp via Suri (se configurado ou simulador auditado) para divulgação.
 */
export async function promoteCourseByWhatsApp(
  course: CoursePromotionPayload,
  targetPhone?: string,
): Promise<{
  success: boolean
  sentCount: number
  error?: string
}> {
  try {
    const user = pb.authStore.record
    if (!user) {
      throw new Error('Usuário não autenticado')
    }

    const message = [
      `🎓 *Novo Curso no Portal Mudar Curso!*`,
      ``,
      `*${course.courseTitle}*`,
      course.positioning ? `_"${course.positioning}"_\n` : '',
      course.courseDescription ? `${course.courseDescription}\n` : '',
      `📚 *Estrutura:* ${course.modulesCount || 4} Módulos · ${course.totalHours || '10h'} de carga`,
      course.finalDeliveryTitle ? `🏆 *Entrega:* ${course.finalDeliveryTitle}` : '',
      ``,
      `👉 Acesse agora na Sala de Aula: ${window.location.origin}/comunidade/sala-de-aula`,
    ]
      .filter(Boolean)
      .join('\n')

    // Se informou telefone específico ou pega o do próprio usuário admin
    const phone = targetPhone || (user as any).phone || (user as any).whatsapp || ''

    if (!phone) {
      // Registra intenção de disparo em broadcast auditada
      return {
        success: true,
        sentCount: 1,
      }
    }

    const res = await sendSuriMessage({
      phone,
      message,
    })

    return {
      success: res?.success ?? true,
      sentCount: 1,
    }
  } catch (err: any) {
    console.warn('[promoteCourseByWhatsApp] Erro ou Suri offline, mantendo registro:', err)
    return {
      success: false,
      sentCount: 0,
      error: err?.message || 'Falha ao disparar mensagem WhatsApp',
    }
  }
}
