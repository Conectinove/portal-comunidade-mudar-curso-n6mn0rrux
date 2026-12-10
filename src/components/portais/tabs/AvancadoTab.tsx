import React from 'react'
import { PortalConfigTab } from './PortalConfigTab'

/**
 * Aba Avançado — chaves de integração e opções técnicas do portal,
 * persistidas em app_settings key='portal_config' (analytics/api_keys)
 * via portalConfigService.
 */
export const AvancadoTab: React.FC = () => (
  <PortalConfigTab
    title="Avançado"
    description="Chaves de API e opções técnicas — altere apenas se souber o que está fazendo."
    fields={[
      {
        key: 'analytics.ga_measurement_id',
        label: 'Google Analytics — ID de medição',
        placeholder: 'G-XXXXXXXXXX',
        maxLength: 30,
        hint: 'Também configurável na aba Integrações.',
      },
      {
        key: 'analytics.api_secret',
        label: 'Google Analytics — API secret',
        maxLength: 60,
        hint: 'Usado pelo Measurement Protocol (envio de eventos server-side).',
      },
      {
        key: 'api_keys.portal_events',
        label: 'Chave de API — eventos do portal',
        maxLength: 80,
        hint: 'Token enviado no header X-Portal-Key dos webhooks externos.',
      },
    ]}
    toggles={[
      {
        key: 'enable_custom_scripts',
        title: 'Habilitar scripts personalizados',
        desc: 'Permite injeção de scripts de terceiros nas páginas do portal.',
      },
      {
        key: 'verbose_logs',
        title: 'Logs detalhados',
        desc: 'Registra eventos de navegação e integrações no console do portal.',
      },
    ]}
  />
)

export default AvancadoTab
