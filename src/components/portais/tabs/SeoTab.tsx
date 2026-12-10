import React from 'react'
import { PortalConfigTab } from './PortalConfigTab'

/**
 * Aba SEO — metadados do portal, persistidos em app_settings key='portal_config'
 * (seo) via portalConfigService.
 */
export const SeoTab: React.FC = () => (
  <PortalConfigTab
    title="SEO"
    description="Título, descrição e palavras-chave usados nas meta tags e na geração de sitemap."
    fieldPathPrefix="seo"
    fields={[
      {
        key: 'title',
        label: 'Título do site',
        maxLength: 60,
        hint: 'Aparece na aba do navegador e no Google.',
      },
      { key: 'description', label: 'Descrição (meta description)', maxLength: 160 },
      { key: 'keywords', label: 'Palavras-chave (separadas por vírgula)', maxLength: 200 },
      { key: 'og_image_url', label: 'URL da imagem para compartilhamento (OG)', maxLength: 300 },
      { key: 'canonical_base_url', label: 'URL base canônica', maxLength: 200 },
    ]}
    toggles={[
      {
        key: 'robots_index',
        title: 'Permitir indexação',
        desc: 'Se desativado, o portal envia robots noindex para buscadores.',
      },
      {
        key: 'sitemap_autogenerate',
        title: 'Gerar sitemap automaticamente',
        desc: 'Inclui cursos e páginas publicadas no /sitemap.',
      },
    ]}
  />
)

export default SeoTab
