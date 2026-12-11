// Tipos + helpers de layout customizado do certificado (compartilhados admin/aluno/público).
export interface CertificateCustomLayout {
  primary_color?: string
  secondary_color?: string
  logo_url?: string
  signature_text?: string
  title_text?: string
  border_style?: 'classica' | 'moderna' | 'minimalista'
}

export const DEFAULT_CERTIFICATE_LAYOUT: Required<CertificateCustomLayout> = {
  primary_color: '#7c3aed',
  secondary_color: '#a78bfa',
  logo_url: '',
  signature_text: 'Coordenação Pedagógica — Portal Comunidade MudarCurso',
  title_text: 'Certificado de Conclusão de Curso',
  border_style: 'classica',
}

/** Normaliza qualquer objeto vindo do banco/rota num layout completo e seguro. */
export function normalizeCertificateLayout(raw: unknown): Required<CertificateCustomLayout> {
  const out: Required<CertificateCustomLayout> = { ...DEFAULT_CERTIFICATE_LAYOUT }
  if (!raw || typeof raw !== 'object') return out
  const obj = raw as Record<string, unknown>
  const isHex = (v: unknown): v is string =>
    typeof v === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(v.trim())
  if (isHex(obj.primary_color)) out.primary_color = obj.primary_color.trim()
  if (isHex(obj.secondary_color)) out.secondary_color = obj.secondary_color.trim()
  if (typeof obj.logo_url === 'string') out.logo_url = obj.logo_url.trim()
  if (typeof obj.signature_text === 'string') out.signature_text = obj.signature_text.trim()
  if (typeof obj.title_text === 'string') out.title_text = obj.title_text.trim()
  if (
    obj.border_style === 'classica' ||
    obj.border_style === 'moderna' ||
    obj.border_style === 'minimalista'
  ) {
    out.border_style = obj.border_style
  }
  return out
}

/** Classes de borda por estilo — usadas no preview e no render público. */
export function certificateBorderClass(style: CertificateCustomLayout['border_style']): string {
  switch (style) {
    case 'moderna':
      return 'rounded-2xl border-4 p-1'
    case 'minimalista':
      return 'rounded-lg border border-gray-200'
    default:
      return 'rounded-md border-8'
  }
}
