import pb from '@/lib/pocketbase/client'

export interface CreateCreativeLeadInput {
  nome: string
  whatsapp: string
  email?: string
  material_interesse?: string
  origem?: string
  utm_source?: string
  utm_medium?: string
  utm_campaign?: string
}

export interface CreativeLeadRecord {
  id: string
  nome: string
  whatsapp: string
  email?: string
  material_interesse?: string
  origem?: string
  utm_source?: string
  utm_medium?: string
  utm_campaign?: string
  created: string
  updated?: string
}

export interface CreateCompanyRegistrationInput {
  tipo: 'empresa' | 'oportunidade' | 'embaixador' | 'parceria_institucional'
  nome_contato: string
  email: string
  telefone: string
  empresa_ou_instituicao?: string
  cargo?: string
  cidade_uf?: string
  detalhes?: string
}

export async function listCreativeLeads(): Promise<CreativeLeadRecord[]> {
  try {
    const records = await pb.collection('creative_leads').getFullList<CreativeLeadRecord>({
      sort: '-created',
    })
    return records
  } catch (error) {
    console.error('Erro ao listar creative leads:', error)
    return []
  }
}

export async function submitCreativeLead(data: CreateCreativeLeadInput) {
  try {
    const record = await pb.collection('creative_leads').create({
      ...data,
      origem: data.origem || 'landing_carreiras_criativas',
    })
    if (typeof window !== 'undefined') {
      import('./googleAdsService')
        .then((m) =>
          m.googleAdsService.trackCreativeLeadConversion(
            record.id,
            data.material_interesse || data.origem,
          ),
        )
        .catch(() => {})

      import('./facebookAdsService')
        .then((m) =>
          m.facebookAdsService.trackLead({
            leadId: record.id,
            email: data.email?.toLowerCase(),
            phone: data.whatsapp,
            track: data.material_interesse || data.origem || 'Carreiras Criativas',
          }),
        )
        .catch(() => {})
    }
    return record
  } catch (error) {
    console.error('Erro ao salvar creative lead:', error)
    throw error
  }
}

export async function submitCompanyRegistration(data: CreateCompanyRegistrationInput) {
  try {
    const record = await pb.collection('company_registrations').create({
      ...data,
      status: 'novo',
    })
    if (typeof window !== 'undefined') {
      import('./googleAdsService')
        .then((m) =>
          m.googleAdsService.trackCompanyRegistrationConversion(data.empresa_ou_instituicao),
        )
        .catch(() => {})

      import('./facebookAdsService')
        .then((m) =>
          m.facebookAdsService.trackCompanyRegistration({
            companyName: data.empresa_ou_instituicao,
            email: data.email?.toLowerCase(),
            phone: data.telefone,
          }),
        )
        .catch(() => {})
    }
    return record
  } catch (error) {
    console.error('Erro ao salvar cadastro de empresa/parceria:', error)
    throw error
  }
}
