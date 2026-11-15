// Validação de formato dos IDs das plataformas de anúncios (frente 3).
// Cada plataforma tem seu próprio formato + onde obter o ID.

export interface AdIdValidation {
  valid: boolean
  /** Aviso inline mostrado quando o formato está errado. */
  message: string
  /** Tooltip: onde obter o ID desta plataforma. */
  whereToGet: string
}

const Validators: Record<
  string,
  { test: (v: string) => boolean; message: string; whereToGet: string }
> = {
  google: {
    test: (v) => /^(AW|G)-\d{5,}$/i.test(v.trim()),
    message: 'Formato inválido: use AW-XXXXXXXXX (conversão) ou G-XXXXXXXXX (tag).',
    whereToGet: 'Google Ads > Ferramentas e configurações > Medição > Conversões (tag do Google).',
  },
  meta: {
    test: (v) => /^\d{15,16}$/.test(v.trim()),
    message: 'Formato inválido: o Pixel ID da Meta é numérico, com 15 a 16 dígitos.',
    whereToGet: 'Meta: Gerenciador de Eventos > Fontes de dados > Pixel.',
  },
  tiktok: {
    test: (v) => /^C[A-Z0-9]{8,}$/i.test(v.trim()),
    message: 'Formato inválido: o Pixel Code do TikTok começa com a letra C (ex.: C8XXXXXXXXXX).',
    whereToGet: 'TikTok Ads > Gerenciador > Eventos > Pixel.',
  },
  linkedin: {
    test: (v) => /^\d{6,}$/.test(v.trim()),
    message: 'Formato inválido: o Partner ID do LinkedIn contém apenas números.',
    whereToGet: 'LinkedIn: Campaign Manager > Insight Tag.',
  },
}

export function validateAdId(
  platform: keyof typeof Validators | string,
  value: string | undefined,
): AdIdValidation {
  const rule = Validators[platform]
  if (!rule) return { valid: true, message: '', whereToGet: '' }
  const v = (value || '').trim()
  if (!v) return { valid: true, message: '', whereToGet: rule.whereToGet }
  return rule.test(v)
    ? { valid: true, message: '', whereToGet: rule.whereToGet }
    : { valid: false, message: rule.message, whereToGet: rule.whereToGet }
}
