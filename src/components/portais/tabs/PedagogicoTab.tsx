import React from 'react'
import { PortalConfigTab } from './PortalConfigTab'

/**
 * Aba Pedagógico — preferências de aprendizagem do portal, persistidas em
 * app_settings key='portal_config' (printed_materials etc.) via portalConfigService.
 */
export const PedagogicoTab: React.FC = () => (
  <PortalConfigTab
    title="Pedagógico"
    description="Dados padrão usados nos materiais impressos e certificados gerados pelo portal."
    fieldPathPrefix="printed_materials"
    fields={[
      { key: 'schoolName', label: 'Nome da escola/instituição', maxLength: 120 },
      { key: 'instructorName', label: 'Instrutor padrão', maxLength: 120 },
      { key: 'cityState', label: 'Cidade/UF padrão', maxLength: 80 },
      { key: 'contactPhone', label: 'Telefone de contato', maxLength: 40 },
      { key: 'contactEmail', label: 'E-mail de contato', maxLength: 120 },
      { key: 'courseTitle', label: 'Curso de referência', maxLength: 160 },
    ]}
  />
)

export default PedagogicoTab
