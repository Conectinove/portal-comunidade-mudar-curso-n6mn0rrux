/**
 * Utilitário centralizado para disparo de conversões de Certificados.
 *
 * Dispara:
 * 1) Google Ads conversion via gtag:
 *    Se Google Ads estiver configurado e habilitado (AW-XXXXXXXX), dispara `conversion` com `send_to: AW-XXXX/label`.
 *    Se não houver label customizado, usa o label padrão ou dispara sem quebrar.
 * 2) Facebook / Meta Pixel:
 *    Se `window.fbq` existir, dispara `fbq('trackCustom', 'CertificateIssued', ...)` e `fbq('track', 'CompleteRegistration', ...)`.
 * 3) Google Analytics (GA4) / GTM dataLayer:
 *    Se `window.gtag` existir, dispara evento `certificate_issued`.
 *
 * Tratamento estrito: Se nada estiver configurado, NÃO gera erro no console e não faz requisição de rede desnecessária.
 * Idempotente por sessão/código para evitar múltiplos disparos repetidos para o mesmo certificado.
 */
import { googleAdsService } from './googleAdsService'

interface TrackCertificateConversionParams {
  certificateCode: string
  courseId?: string
  courseTitle?: string
  durationHours?: number
  studentName?: string
}

const trackedCertificatesInSession = new Set<string>()

export function trackCertificateConversion(params: TrackCertificateConversionParams): void {
  if (typeof window === 'undefined') return

  const code = params.certificateCode?.trim()
  if (!code) return

  // Previne disparos repetidos na mesma sessão
  if (trackedCertificatesInSession.has(code)) {
    return
  }
  trackedCertificatesInSession.add(code)

  // 1. Multi-Platform Conversion Tracking (Google Ads, Facebook, TikTok, LinkedIn)
  try {
    import('./multiPlatformAdsService')
      .then((m) =>
        m.multiPlatformAdsService.trackCertificateIssued({
          courseTitle: params.courseTitle,
          certificateCode: code,
          studentName: params.studentName,
        }),
      )
      .catch(() => {})

    googleAdsService.trackCertificateIssuedConversion({
      courseId: params.courseId,
      courseTitle: params.courseTitle,
      certificateCode: code,
      durationHours: params.durationHours,
    })
  } catch {
    /* intentionally ignored */
  }
  // 2. Meta Pixel (Facebook Ads)
  try {
    const win = window as any
    if (typeof win.fbq === 'function') {
      win.fbq('trackCustom', 'CertificateIssued', {
        content_name: params.courseTitle || 'Certificado MudarCurso',
        content_category: 'CourseCertificate',
        content_ids: [params.courseId || 'course'],
        certificate_code: code,
        duration_hours: params.durationHours || 0,
      })
    }
  } catch (err) {
    console.debug('[certificateConversionTracking] Meta Pixel tracker silencioso:', err)
  }

  // 3. GA4 custom event
  try {
    const win = window as any
    if (typeof win.gtag === 'function') {
      win.gtag('event', 'certificate_issued', {
        event_category: 'engagement',
        event_label: params.courseTitle || code,
        certificate_code: code,
        course_id: params.courseId,
      })
    }
  } catch (err) {
    console.debug('[certificateConversionTracking] GA4 tracker silencioso:', err)
  }
}
