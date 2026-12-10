import React from 'react'
import { PortalConfigTab } from './PortalConfigTab'

/**
 * Aba Compliance — avisos legais e privacidade, persistidos em
 * app_settings key='portal_config' (compliance) via portalConfigService.
 */
export const ComplianceTab: React.FC = () => (
  <PortalConfigTab
    title="Compliance"
    description="Avisos legais e privacidade exibidos nos portais e páginas públicas."
    fieldPathPrefix="compliance"
    fields={[
      { key: 'lgpd_url', label: 'URL da política de privacidade (LGPD)', maxLength: 300 },
      { key: 'terms_url', label: 'URL dos termos de uso', maxLength: 300 },
      { key: 'cookies_banner_text', label: 'Texto do banner de cookies', maxLength: 240 },
    ]}
    toggles={[
      {
        key: 'show_cookies_banner',
        title: 'Exibir banner de cookies',
        desc: 'Mostra o aviso de cookies na primeira visita de cada usuário.',
      },
      {
        key: 'require_age_confirmation',
        title: 'Exigir confirmação de idade',
        desc: 'Bloqueia o cadastro até o usuário confirmar ser maior de 18 anos.',
      },
      {
        key: 'show_newsletter_optin',
        title: 'Opt-in de newsletter no cadastro',
        desc: 'Exibe caixa de aceite de comunicações por e-mail no formulário de cadastro.',
      },
    ]}
  />
)

export default ComplianceTab
