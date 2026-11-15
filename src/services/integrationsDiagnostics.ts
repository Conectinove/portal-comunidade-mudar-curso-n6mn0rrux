import pb from '@/lib/pocketbase/client'
import {
  getCrmWebhookConfig,
  getSuriWebhookConfig,
  getAsaasStatus,
  getAdPlatformsConfig,
  isPlaceholderValue,
  suriWebhookHasFlowPath,
  type AdPlatformsConfig,
  type AsaasStatusInfo,
  type CrmConfig,
  type SuriWebhookConfig,
} from './centralIntegracoesService'
import { listConnectors } from '@/lib/skipConnectors'

/**
 * Diagnóstico REAL das integrações do portal, lendo as configurações gravadas
 * no banco (app_settings + integrations_settings) e o estado dos conectores
 * do usuário. Estado honesto: valor placeholder ou vazio = vermelho/âmbar.
 */

export type IntegrationDiagStatus = 'ok' | 'warn' | 'error'

export interface IntegrationDiagItem {
  id: string
  name: string
  icon: string
  status: IntegrationDiagStatus
  headline: string
  details: string[]
  /** O que falta o usuário colar/configurar, quando houver. */
  pendingActions: string[]
}

export interface IntegrationDiagResult {
  items: IntegrationDiagItem[]
  okCount: number
  warnCount: number
  errorCount: number
}

// ------------------------------------------------------------ Asaas ----------

async function diagAsaas(): Promise<IntegrationDiagItem> {
  let asaas: AsaasStatusInfo | null = null
  let settings: { enablePix: boolean; enableBoleto: boolean; enableCard: boolean } = {
    enablePix: true,
    enableBoleto: true,
    enableCard: true,
  }
  try {
    asaas = await getAsaasStatus()
    settings = asaas.settings
  } catch {
    asaas = null
  }

  const details: string[] = []
  const pending: string[] = []
  let status: IntegrationDiagStatus = 'ok'

  if (!asaas || !asaas.configured) {
    status = 'error'
    details.push('Chave ASAAS_API_KEY não configurada no servidor')
    pending.push('Configure a ASAAS_API_KEY no painel de segredos (Skip Cloud)')
  } else if (!asaas.connected) {
    status = 'error'
    details.push(`Chave configurada (${asaas.masked_key}) mas conexão recusada pela API`)
    pending.push('Confira a chave Asaas no painel de integrações')
  } else {
    details.push(
      `Conectado (${asaas.environment === 'sandbox' ? 'sandbox' : 'produção'}) — chave ${asaas.masked_key}`,
    )
  }

  const toggles = [
    settings.enablePix ? 'PIX ativo' : 'PIX desativado',
    settings.enableBoleto ? 'Boleto ativo' : 'Boleto desativado',
    settings.enableCard ? 'Cartão ativo' : 'Cartão desativado',
  ]
  details.push(toggles.join(' · '))
  if (!settings.enablePix && !settings.enableBoleto && !settings.enableCard) {
    if (status === 'ok') status = 'warn'
    pending.push('Nenhum método de pagamento ativo — ative ao menos um (PIX, Boleto ou Cartão)')
  }

  return {
    id: 'asaas',
    name: 'Asaas (Pagamentos)',
    icon: 'credit-card',
    status,
    headline: status === 'ok' ? 'Pagamentos operando' : 'Cobrança pendente de configuração',
    details,
    pendingActions: pending,
  }
}

// ------------------------------------------------------------- Suri ----------

async function diagSuri(): Promise<IntegrationDiagItem> {
  let suri: SuriWebhookConfig
  try {
    suri = await getSuriWebhookConfig()
  } catch {
    suri = {
      custom_webhook_url: '',
      status: 'aguardando_webhook',
      gate_enabled: false,
      token_valid: false,
    }
  }

  const details: string[] = []
  const pending: string[] = []
  let status: IntegrationDiagStatus = 'ok'

  const url = (suri.custom_webhook_url || '').trim()
  if (!url) {
    status = 'error'
    details.push('extra_config.custom_webhook_url vazio — nenhum webhook gravado')
    pending.push('Grave a URL do Webhook Customizado nas configurações da Suri')
  } else if (!suriWebhookHasFlowPath(url)) {
    status = 'error'
    details.push('custom_webhook_url contém só a URL base da Suri, não um webhook de fluxo')
    pending.push(
      'Crie o Webhook Customizado no portal da Suri (Fluxos→Webhooks) e cole a URL do fluxo',
    )
  } else {
    details.push('Webhook de fluxo gravado e válido (contém path de fluxo)')
  }

  if (suri.gate_enabled) {
    details.push('Gate comms_whatsapp_enabled ativo')
  } else {
    if (status === 'ok') status = 'warn'
    details.push('Gate comms_whatsapp_enabled desativado — disparos bloqueados')
    pending.push('Ative comms_whatsapp_enabled nas configurações do WhatsApp')
  }

  return {
    id: 'suri',
    name: 'Suri AI — WhatsApp',
    icon: 'message-square',
    status,
    headline:
      status === 'ok' ? 'Disparos prontos' : 'Aguardando Webhook Customizado no portal da Suri',
    details,
    pendingActions: pending,
  }
}

// -------------------------------------------------------------- CRM ----------

async function diagCrm(): Promise<IntegrationDiagItem> {
  let crm: CrmConfig
  try {
    crm = await getCrmWebhookConfig()
  } catch {
    crm = { webhook_url: '', active: false }
  }

  const url = (crm.webhook_url || '').trim()
  const details: string[] = []
  const pending: string[] = []
  let status: IntegrationDiagStatus = 'ok'

  if (!url) {
    status = 'error'
    details.push('Nenhuma URL de CRM gravada em app_settings (crm_webhook_url)')
    pending.push('Cole a URL do Webhook do CRM na Central de Integrações')
  } else if (isPlaceholderValue(url)) {
    status = 'error'
    details.push('URL gravada é um valor de exemplo (placeholder) — nunca deve aparecer verde')
    pending.push('Substitua a URL de exemplo pela URL real do CRM')
  } else {
    details.push('URL real do CRM gravada e ativa')
  }

  return {
    id: 'crm',
    name: 'CRM (Webhook de eventos)',
    icon: 'target',
    status,
    headline: status === 'ok' ? 'Eventos fluindo para o CRM' : 'CRM sem URL real configurada',
    details,
    pendingActions: pending,
  }
}

// ------------------------------------------- Plataformas de anúncios ----------

const AD_PLATFORM_VALIDATORS: {
  key: keyof AdPlatformsConfig
  label: string
  test: (v: string) => boolean
}[] = [
  { key: 'meta_pixel_id', label: 'Meta Pixel', test: (v) => /^\d{10,20}$/.test(v) },
  { key: 'tiktok_pixel_id', label: 'TikTok Pixel', test: (v) => /^[A-Za-z0-9]{6,30}$/.test(v) },
  {
    key: 'microsoft_clarity_id',
    label: 'Microsoft Clarity',
    test: (v) => /^[a-z0-9]{8,20}$/i.test(v),
  },
  {
    key: 'google_ads_conversion_id',
    label: 'Google Ads (AW-…)',
    test: (v) => /^AW-\d{8,12}$/.test(v),
  },
  { key: 'ga_measurement_id', label: 'GA4 (G-…)', test: (v) => /^G-[A-Z0-9]{6,12}$/i.test(v) },
  {
    key: 'linkedin_insight_tag',
    label: 'LinkedIn Insight',
    test: (v) => /^\d{6,12}$/.test(v),
  },
  { key: 'pinterest_tag_id', label: 'Pinterest Tag', test: (v) => /^\d{6,20}$/.test(v) },
  { key: 'taboola_pixel_id', label: 'Taboola Pixel', test: (v) => /^[A-Za-z0-9]{6,30}$/.test(v) },
]

async function diagAdPlatforms(): Promise<IntegrationDiagItem> {
  let cfg: AdPlatformsConfig
  try {
    cfg = await getAdPlatformsConfig()
  } catch {
    cfg = {
      meta_pixel_id: '',
      tiktok_pixel_id: '',
      microsoft_clarity_id: '',
      google_ads_conversion_id: '',
      ga_measurement_id: '',
    }
  }

  const details: string[] = []
  const pending: string[] = []
  let filled = 0

  for (const def of AD_PLATFORM_VALIDATORS) {
    const raw = String(cfg[def.key] || '').trim()
    if (!raw) continue
    if (!def.test(raw)) {
      details.push(`${def.label}: formato inválido ("${raw}")`)
      pending.push(`Corrija o formato do ${def.label}`)
    } else {
      filled += 1
      details.push(`${def.label}: OK`)
    }
  }

  let status: IntegrationDiagStatus = 'ok'
  if (filled === 0) {
    status = 'error'
    pending.push('Preencha ao menos um ID de plataforma (Meta Pixel, GA4, Google Ads…)')
  } else if (pending.length > 0) {
    status = 'warn'
  }
  details.unshift(`${filled} de ${AD_PLATFORM_VALIDATORS.length} IDs válidos`)

  return {
    id: 'ad-platforms',
    name: 'Plataformas de Anúncios',
    icon: 'trending-up',
    status,
    headline: `${filled}/${AD_PLATFORM_VALIDATORS.length} IDs de rastreio válidos`,
    details,
    pendingActions: pending,
  }
}

// ------------------------------------------ Google Drive / Segundo Cérebro ----

async function diagDrive(): Promise<IntegrationDiagItem> {
  const details: string[] = []
  const pending: string[] = []
  let status: IntegrationDiagStatus = 'ok'
  let connected = false

  try {
    const connectors = await listConnectors()
    const drive = connectors.find((c) => c.toolkit === 'googledrive')
    connected = drive?.status === 'connected'
    const others = connectors.filter((c) => c.toolkit !== 'googledrive' && c.status === 'connected')
    if (others.length > 0) {
      details.push(`Outras contas conectadas: ${others.map((c) => c.toolkit).join(', ')}`)
    }
  } catch (err) {
    details.push('Não foi possível consultar os conectores do usuário')
    pending.push('Abra a busca do Segundo Cérebro e conecte sua conta')
  }

  if (connected) {
    details.push('Google Drive conectado — a busca do Segundo Cérebro lê os arquivos do usuário')
  } else {
    status = 'warn'
    details.push('Google Drive não conectado por este usuário')
    pending.push('Conecte o Google Drive no painel da busca do Segundo Cérebro')
  }

  return {
    id: 'drive-brain',
    name: 'Google Drive / Segundo Cérebro',
    icon: 'hard-drive',
    status,
    headline: connected
      ? 'Drive conectado à busca'
      : 'Busca do Segundo Cérebro sem Drive conectado',
    details,
    pendingActions: pending,
  }
}

/** Executa todos os diagnósticos de uma vez. */
export async function diagnoseAllIntegrations(): Promise<IntegrationDiagResult> {
  const [asaas, suri, crm, ads, drive] = await Promise.allSettled([
    diagAsaas(),
    diagSuri(),
    diagCrm(),
    diagAdPlatforms(),
    diagDrive(),
  ])

  const items: IntegrationDiagItem[] = []
  for (const r of [asaas, suri, crm, ads, drive]) {
    if (r.status === 'fulfilled') {
      items.push(r.value)
    } else {
      items.push({
        id: 'desconhecido',
        name: 'Integração',
        icon: 'alert-circle',
        status: 'error',
        headline: 'Falha ao diagnosticar',
        details: [String(r.reason || 'erro desconhecido')],
        pendingActions: [],
      })
    }
  }

  return {
    items,
    okCount: items.filter((i) => i.status === 'ok').length,
    warnCount: items.filter((i) => i.status === 'warn').length,
    errorCount: items.filter((i) => i.status === 'error').length,
  }
}

/** Helper usado pelo painel: id do usuário logado (ou ''). */
export function currentUserId(): string {
  return pb.authStore.model?.id || ''
}
