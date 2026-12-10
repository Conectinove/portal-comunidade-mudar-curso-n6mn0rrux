import React from 'react'
import { PortalConfigTab } from './PortalConfigTab'

/**
 * Aba Aparência — cores, tema e estilo do hero, persistidos em
 * app_settings key='portal_config' (appearance) via portalConfigService.
 */
export const AparenciaTab: React.FC = () => (
  <PortalConfigTab
    title="Aparência"
    description="Defina a cor de destaque, o tema de cores e o estilo do hero aplicados a todos os portais."
    fieldPathPrefix="appearance"
    selects={[
      {
        key: 'colorTheme',
        label: 'Tema de cores',
        options: [
          { value: 'padrao', label: 'Roxo Elétrico (Padrão)' },
          { value: 'azul', label: 'Azul Conexão' },
          { value: 'verde', label: 'Verde Foco & Esperança' },
          { value: 'rosa', label: 'Rosa Lançamento' },
          { value: 'ambar', label: 'Âmbar Energia' },
        ],
      },
      {
        key: 'heroStyle',
        label: 'Estilo do hero',
        options: [
          { value: 'padrao', label: 'Padrão' },
          { value: 'gradiente', label: 'Gradiente' },
          { value: 'minimalista', label: 'Minimalista' },
        ],
      },
      {
        key: 'defaultThemeMode',
        label: 'Modo de tema padrão',
        options: [
          { value: 'system', label: 'Seguir o sistema' },
          { value: 'light', label: 'Claro' },
          { value: 'dark', label: 'Escuro' },
        ],
      },
    ]}
    fields={[
      {
        key: 'accentColor',
        label: 'Cor de destaque',
        type: 'color',
        placeholder: '#6B03ED',
        hint: 'Botões, links e destaques visuais dos portais.',
      },
    ]}
  />
)

export default AparenciaTab
