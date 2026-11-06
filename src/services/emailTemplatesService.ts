import pb from '@/lib/pocketbase/client'

export interface EmailTemplateItem {
  id: string
  eventType: 'goal_created' | 'goal_near_deadline' | 'goal_achieved' | 'portal_general'
  name: string
  description: string
  subject: string
  body: string
  availableVariables: {
    tag: string
    description: string
    example: string
  }[]
}

export type EmailTemplatesConfig = Record<
  string,
  {
    subject: string
    body: string
  }
>

export const EMAIL_TEMPLATES_SETTING_KEY = 'email_templates_config'
const LOCAL_STORAGE_KEY = 'mc_email_templates_config'

export const DEFAULT_EMAIL_TEMPLATES: EmailTemplateItem[] = [
  {
    id: 'goal_created',
    eventType: 'goal_created',
    name: 'Criação de Meta de Estudos',
    description: 'Disparado assim que o aluno cadastra um novo objetivo no portal.',
    subject: 'Meta Criada: {{titulo}} 🎯',
    body: 'Olá, {{nome}}!\n\nSua nova meta de estudos "{{titulo}}" foi registrada com sucesso no Portal Comunidade MudarCurso.\n\nPrazo previsto: {{prazo}}\n\nAcompanhe seu progresso e dê os primeiros passos na sua jornada:\n{{link}}\n\nBons estudos,\nEquipe MudarCurso',
    availableVariables: [
      { tag: '{{nome}}', description: 'Nome do aluno destinatário', example: 'Maria Oliveira' },
      {
        tag: '{{titulo}}',
        description: 'Título da meta cadastrada',
        example: 'Dominar Excel Avançado',
      },
      { tag: '{{prazo}}', description: 'Data ou prazo da meta', example: '30/11/2026' },
      {
        tag: '{{link}}',
        description: 'Link de acesso ao portal do aluno',
        example: 'https://mudarcurso.com.br/aluno',
      },
    ],
  },
  {
    id: 'goal_near_deadline',
    eventType: 'goal_near_deadline',
    name: 'Lembrete de Prazo da Meta',
    description: 'Enviado quando o prazo de conclusão da meta está próximo (24h a 3 dias).',
    subject: 'Lembrete: Prazo da meta "{{titulo}}" se aproxima ⏳',
    body: 'Olá, {{nome}}!\n\nPassando para lembrar que faltam {{prazo}} para o prazo final da sua meta "{{titulo}}".\n\nNão deixe para a última hora! Dê o gás final e conclua suas atividades no portal:\n{{link}}\n\nEstamos torcendo pelo seu sucesso,\nEquipe MudarCurso',
    availableVariables: [
      { tag: '{{nome}}', description: 'Nome do aluno destinatário', example: 'Carlos Santos' },
      {
        tag: '{{titulo}}',
        description: 'Título da meta em andamento',
        example: 'Concluir Módulo de Redação',
      },
      { tag: '{{prazo}}', description: 'Tempo restante até o vencimento', example: '2 dias' },
      {
        tag: '{{link}}',
        description: 'Link de acesso direto ao portal',
        example: 'https://mudarcurso.com.br/aluno',
      },
    ],
  },
  {
    id: 'goal_achieved',
    eventType: 'goal_achieved',
    name: 'Conclusão de Meta (Parabéns)',
    description: 'Enviado para parabenizar o aluno logo após atingir 100% da meta.',
    subject: 'Parabéns! Meta Concluída: {{titulo}} 🏆',
    body: 'Sensacional, {{nome}}!\n\nVocê atingiu seu objetivo e completou a meta "{{titulo}}" com sucesso!\n\nCada passo conta para a sua transformação profissional. Continue com essa dedicação e confira novas recomendações na sua área do aluno:\n{{link}}\n\nOrgulho do seu avanço,\nEquipe MudarCurso',
    availableVariables: [
      { tag: '{{nome}}', description: 'Nome do aluno destinatário', example: 'Juliana Ferreira' },
      {
        tag: '{{titulo}}',
        description: 'Título da meta concluída',
        example: 'Digitação Rápida 60 PPM',
      },
      { tag: '{{prazo}}', description: 'Data da conclusão', example: 'Hoje' },
      {
        tag: '{{link}}',
        description: 'Link de acesso ao portal do aluno',
        example: 'https://mudarcurso.com.br/aluno',
      },
    ],
  },
  {
    id: 'portal_general',
    eventType: 'portal_general',
    name: 'Gerais e Avisos do Portal',
    description:
      'Utilizado para comunicados gerais, avisos de turmas e atualizações da comunidade.',
    subject: 'Aviso Importante: {{titulo}} 📢',
    body: 'Olá, {{nome}}!\n\nTemos novidades importantes para você no Portal Comunidade MudarCurso:\n\n{{titulo}}\n\nConfira todos os detalhes acessando o portal:\n{{link}}\n\nAtenciosamente,\nEquipe MudarCurso',
    availableVariables: [
      { tag: '{{nome}}', description: 'Nome do aluno destinatário', example: 'Aluno MudarCurso' },
      {
        tag: '{{titulo}}',
        description: 'Assunto ou manchete do comunicado',
        example: 'Nova aula ao vivo liberada',
      },
      {
        tag: '{{prazo}}',
        description: 'Data de realização ou validade',
        example: 'Quinta-feira às 19h',
      },
      { tag: '{{link}}', description: 'Link para o portal', example: 'https://mudarcurso.com.br' },
    ],
  },
]

/**
 * Aplica interpolação de variáveis no texto com fallback
 */
export function interpolateVariables(
  text: string,
  variables: {
    nome?: string
    titulo?: string
    prazo?: string
    link?: string
    [key: string]: string | undefined
  },
): string {
  let result = text
  const values: Record<string, string> = {
    nome: variables.nome || 'Aluno',
    titulo: variables.titulo || 'Meta de Estudos',
    prazo: variables.prazo || 'Em breve',
    link:
      variables.link ||
      (typeof window !== 'undefined'
        ? `${window.location.origin}/aluno`
        : 'https://mudarcurso.com.br/aluno'),
  }

  // Interpola {{chave}} e {{ chave }}
  Object.entries(values).forEach(([k, val]) => {
    const regex = new RegExp(`{{\\s*${k}\\s*}}`, 'gi')
    result = result.replace(regex, val)
  })

  // Também suporta outras chaves passadas
  Object.entries(variables).forEach(([k, val]) => {
    if (val !== undefined && !values[k]) {
      const regex = new RegExp(`{{\\s*${k}\\s*}}`, 'gi')
      result = result.replace(regex, val)
    }
  })

  return result
}

/**
 * Lê os templates salvos em app_settings (chave email_templates_config) com fallback local
 */
export async function getEmailTemplatesConfig(): Promise<EmailTemplatesConfig> {
  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem(`key = "${EMAIL_TEMPLATES_SETTING_KEY}"`, { requestKey: null })

    if (record && record.value_text) {
      const parsed = JSON.parse(record.value_text)
      if (typeof window !== 'undefined') {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(parsed))
      }
      return parsed
    }
  } catch (err: any) {
    if (err?.status !== 404) {
      console.warn('[emailTemplatesService] Erro ao carregar templates do backend:', err)
    }
  }

  // Fallback para localStorage
  if (typeof window !== 'undefined') {
    try {
      const cached = localStorage.getItem(LOCAL_STORAGE_KEY)
      if (cached) {
        return JSON.parse(cached)
      }
    } catch {
      /* intentionally ignored */
    }
  }

  // Fallback: objeto vazio (usa padrões do DEFAULT_EMAIL_TEMPLATES)
  return {}
}

/**
 * Salva a configuração de templates em app_settings
 */
export async function saveEmailTemplatesConfig(
  newTemplates: EmailTemplatesConfig,
): Promise<{ success: boolean; persistedInCloud: boolean }> {
  // Salva no localStorage imediatamente
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newTemplates))
    } catch {
      /* intentionally ignored */
    }
  }

  const jsonString = JSON.stringify(newTemplates)

  try {
    let existingRecord: any = null
    try {
      existingRecord = await pb
        .collection('app_settings')
        .getFirstListItem(`key = "${EMAIL_TEMPLATES_SETTING_KEY}"`, { requestKey: null })
    } catch (err: any) {
      if (err?.status !== 404) throw err
    }

    if (existingRecord) {
      await pb.collection('app_settings').update(existingRecord.id, {
        value_text: jsonString,
        description: 'Templates customizados de e-mail por evento com variáveis de substituição',
      })
    } else {
      await pb.collection('app_settings').create({
        key: EMAIL_TEMPLATES_SETTING_KEY,
        value_text: jsonString,
        description: 'Templates customizados de e-mail por evento com variáveis de substituição',
      })
    }

    return { success: true, persistedInCloud: true }
  } catch (err: any) {
    console.error('[emailTemplatesService] Falha ao persistir em app_settings:', err)
    return { success: true, persistedInCloud: false }
  }
}

/**
 * Renderiza o e-mail final para um tipo de evento aplicando o template configurado ou o padrão
 */
export async function renderEmailForEvent(
  eventType: 'goal_created' | 'goal_near_deadline' | 'goal_achieved' | 'portal_general',
  variables: {
    nome?: string
    titulo?: string
    prazo?: string
    link?: string
    [key: string]: string | undefined
  },
): Promise<{ subject: string; body: string; isCustom: boolean }> {
  const configs = await getEmailTemplatesConfig()
  const custom = configs[eventType]
  const defaultTemplate = DEFAULT_EMAIL_TEMPLATES.find((t) => t.eventType === eventType)

  const subjectTemplate = custom?.subject || defaultTemplate?.subject || 'Notificação MudarCurso'
  const bodyTemplate = custom?.body || defaultTemplate?.body || ''

  return {
    subject: interpolateVariables(subjectTemplate, variables),
    body: interpolateVariables(bodyTemplate, variables),
    isCustom: Boolean(custom?.subject || custom?.body),
  }
}
