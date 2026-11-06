import pb from '@/lib/pocketbase/client'

export type EmailEventType =
  | 'goal_created'
  | 'goal_near_deadline'
  | 'goal_achieved'
  | 'portal_general'
  | 'lesson_completed'
  | 'submission_feedback'
  | 'community_event'
  | 'achievement_unlocked'
  | string

export interface EmailTemplateItem {
  id: string
  eventType: EmailEventType
  name: string
  description: string
  subject: string
  body: string
  whatsappDefaultText: string
  availableVariables: {
    tag: string
    description: string
    example: string
  }[]
}

/**
 * Constrói a tag HTML <img> do pixel de rastreamento de abertura de e-mail.
 */
export function buildEmailOpenTrackingPixel(logId?: string): string {
  if (!logId) return ''
  const baseUrl =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://mudarcurso.com.br'
  const pixelUrl = `${baseUrl}/backend/v1/email-open/${encodeURIComponent(logId)}`
  return `<img src="${pixelUrl}" width="1" height="1" alt="" style="display:none !important;width:1px !important;height:1px !important;border:0 !important;outline:none !important;visibility:hidden !important;opacity:0 !important;margin:0 !important;padding:0 !important;" />`
}

/**
 * Injeta o pixel de rastreamento no corpo HTML do e-mail.
 */
export function injectEmailOpenTrackingPixel(htmlBody: string, logId?: string): string {
  if (!logId || !htmlBody) return htmlBody || ''
  const pixel = buildEmailOpenTrackingPixel(logId)
  if (!pixel) return htmlBody
  if (htmlBody.includes('/backend/v1/email-open/')) {
    return htmlBody
  }
  if (htmlBody.includes('</body>')) {
    return htmlBody.replace('</body>', `${pixel}</body>`)
  }
  return `${htmlBody}\n${pixel}`
}

export type EmailTemplatesConfig = Record<
  string,
  {
    subject: string
    body: string
    whatsapp_text?: string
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
    whatsappDefaultText:
      '🎯 Olá, {{nome}}! Sua meta "{{titulo}}" foi criada com sucesso! Prazo: {{prazo}}. Bons estudos: {{link}}',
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
    whatsappDefaultText:
      '⏳ Atenção, {{nome}}! Faltam {{prazo}} para o prazo da meta "{{titulo}}". Dê o gás final no portal: {{link}}',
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
    whatsappDefaultText:
      '🏆 Parabéns, {{nome}}! Meta "{{titulo}}" concluída com sucesso! Continue avançando: {{link}}',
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
    whatsappDefaultText:
      '📢 Olá, {{nome}}! Comunicado do Portal: {{titulo}}. Confira os detalhes: {{link}}',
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
  {
    id: 'lesson_completed',
    eventType: 'lesson_completed',
    name: 'Conclusão de Aula',
    description: 'Enviado ao aluno logo após finalizar uma aula na Sala de Aula.',
    subject: 'Aula Concluída: {{titulo}} 🎓 (+{{xp}} XP)',
    body: 'Parabéns, {{nome}}!\n\nVocê acabou de concluir a aula "{{titulo}}" do curso "{{curso}}".\n\nVocê acumulou +{{xp}} XP na sua jornada!\n\nContinue no ritmo e acesse a próxima aula:\n{{link}}\n\nOrgulho da sua dedicação,\nEquipe MudarCurso',
    whatsappDefaultText:
      '🎓 Parabéns, {{nome}}! Aula "{{titulo}}" finalizada (+{{xp}} XP). Próxima etapa no portal: {{link}}',
    availableVariables: [
      { tag: '{{nome}}', description: 'Nome do aluno destinatário', example: 'Lucas Silva' },
      {
        tag: '{{titulo}}',
        description: 'Título da aula concluída',
        example: 'Funções PROCV e SE no Excel',
      },
      {
        tag: '{{curso}}',
        description: 'Nome do curso ou trilha',
        example: 'Informática Essencial',
      },
      { tag: '{{xp}}', description: 'Pontos de XP ganhos na aula', example: '20' },
      {
        tag: '{{link}}',
        description: 'Link para continuar os estudos',
        example: 'https://mudarcurso.com.br/sala-de-aula',
      },
    ],
  },
  {
    id: 'submission_feedback',
    eventType: 'submission_feedback',
    name: 'Feedback de Submissão',
    description: 'Notificação enviada ao aluno quando o professor avalia uma atividade prática.',
    subject: 'Feedback da Atividade: {{titulo}} 📝 Nota: {{nota}}',
    body: 'Olá, {{nome}}!\n\nO professor acabou de avaliar sua entrega da atividade "{{titulo}}".\n\nSua nota: {{nota}}\n\nComentários do professor:\n"{{feedback}}"\n\nVeja todos os detalhes e orientações no portal:\n{{link}}\n\nBons estudos,\nCoordenação Pedagógica MudarCurso',
    whatsappDefaultText:
      '📝 Olá, {{nome}}! Sua atividade "{{titulo}}" foi corrigida. Nota: {{nota}}. Parecer: "{{feedback}}". Acesse: {{link}}',
    availableVariables: [
      { tag: '{{nome}}', description: 'Nome do aluno destinatário', example: 'Aline Souza' },
      {
        tag: '{{titulo}}',
        description: 'Título da atividade ou redação',
        example: 'Redação Dissertativa Tema 03',
      },
      { tag: '{{nota}}', description: 'Nota ou pontuação atribuída', example: '95/100' },
      {
        tag: '{{feedback}}',
        description: 'Comentário ou parecer pedagógico',
        example: 'Excelente argumentação e coesão textual!',
      },
      {
        tag: '{{link}}',
        description: 'Link para ver a atividade corrigida',
        example: 'https://mudarcurso.com.br/aluno',
      },
    ],
  },
  {
    id: 'community_event',
    eventType: 'community_event',
    name: 'Evento da Comunidade',
    description: 'Aviso de novo webinar, encontro ao vivo ou mentoria agendada.',
    subject: 'Novo Encontro Confirmado: {{titulo}} 📅',
    body: 'Olá, {{nome}}!\n\nUm novo evento exclusivo da Comunidade MudarCurso foi agendado para você:\n\n📌 {{titulo}}\n🕒 Data e horário: {{data}}\n\nGaranta sua presença e prepare suas dúvidas:\n{{link}}\n\nTe esperamos lá,\nComunidade MudarCurso',
    whatsappDefaultText:
      '📅 Olá, {{nome}}! Novo evento agendado: {{titulo}} em {{data}}. Participe ao vivo: {{link}}',
    availableVariables: [
      { tag: '{{nome}}', description: 'Nome do membro da comunidade', example: 'Roberto Mendes' },
      {
        tag: '{{titulo}}',
        description: 'Nome do evento ou webinar',
        example: 'Mentoria Ao Vivo de Redação',
      },
      { tag: '{{data}}', description: 'Data e horário do evento', example: '12/12 às 19:30' },
      {
        tag: '{{link}}',
        description: 'Link da sala do evento',
        example: 'https://mudarcurso.com.br/comunidade/eventos',
      },
    ],
  },
  {
    id: 'achievement_unlocked',
    eventType: 'achievement_unlocked',
    name: 'Conquistas e Medalhas',
    description: 'Enviado quando o aluno desbloqueia um novo crachá ou marco de gamificação.',
    subject: 'Nova Conquista Desbloqueada: {{titulo}} 🎖️',
    body: 'Incrível, {{nome}}!\n\nVocê conquistou o badge "{{titulo}}" e garantiu +{{xp}} XP no ranking da comunidade!\n\nVeja sua medalha no seu perfil e continue subindo no ranking:\n{{link}}\n\nParabéns pela conquista,\nEquipe MudarCurso',
    whatsappDefaultText:
      '🎖️ Sensacional, {{nome}}! Você desbloqueou a conquista "{{titulo}}" (+{{xp}} XP). Confira no seu perfil: {{link}}',
    availableVariables: [
      { tag: '{{nome}}', description: 'Nome do aluno', example: 'Fernanda Lima' },
      {
        tag: '{{titulo}}',
        description: 'Nome do crachá / conquista',
        example: 'Mestre da Digitação',
      },
      { tag: '{{xp}}', description: 'Quantidade de XP adicionada', example: '50' },
      {
        tag: '{{link}}',
        description: 'Link do perfil do aluno',
        example: 'https://mudarcurso.com.br/comunidade/conquistas',
      },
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
    [key: string]: string | number | undefined
  },
): string {
  let result = text
  const values: Record<string, string> = {
    nome: variables.nome ? String(variables.nome) : 'Aluno',
    titulo: variables.titulo ? String(variables.titulo) : 'Atividade de Estudos',
    prazo: variables.prazo ? String(variables.prazo) : 'Em breve',
    curso: variables.curso !== undefined ? String(variables.curso) : 'Curso MudarCurso',
    xp: variables.xp !== undefined ? String(variables.xp) : '20',
    nota: variables.nota !== undefined ? String(variables.nota) : '100',
    feedback:
      variables.feedback !== undefined ? String(variables.feedback) : 'Parabéns pelo progresso!',
    data: variables.data !== undefined ? String(variables.data) : 'Em breve',
    link:
      variables.link !== undefined
        ? String(variables.link)
        : typeof window !== 'undefined'
          ? `${window.location.origin}/aluno`
          : 'https://mudarcurso.com.br/aluno',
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
      result = result.replace(regex, String(val))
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
  eventType: EmailEventType,
  variables: {
    nome?: string
    titulo?: string
    prazo?: string
    link?: string
    curso?: string
    xp?: string | number
    nota?: string | number
    feedback?: string
    data?: string
    [key: string]: string | number | undefined
  },
): Promise<{ subject: string; body: string; whatsappText: string; isCustom: boolean }> {
  const configs = await getEmailTemplatesConfig()
  const custom = configs[eventType]
  const defaultTemplate = DEFAULT_EMAIL_TEMPLATES.find((t) => t.eventType === eventType)

  const subjectTemplate = custom?.subject || defaultTemplate?.subject || 'Notificação MudarCurso'
  const bodyTemplate = custom?.body || defaultTemplate?.body || ''
  const whatsappTemplate =
    custom?.whatsapp_text ||
    defaultTemplate?.whatsappDefaultText ||
    'Olá, {{nome}}! Você recebeu uma notificação do Portal MudarCurso: {{titulo}} ({{link}})'

  const renderedSubject = interpolateVariables(subjectTemplate, variables)
  let renderedBody = interpolateVariables(bodyTemplate, variables)

  // Injeção opcional do pixel se logId estiver presente nas variáveis
  if (variables.logId || (variables as any).log_id) {
    const rawId = String(variables.logId || (variables as any).log_id)
    renderedBody = injectEmailOpenTrackingPixel(renderedBody, rawId)
  }

  return {
    subject: renderedSubject,
    body: renderedBody,
    whatsappText: interpolateVariables(whatsappTemplate, variables),
    isCustom: Boolean(custom?.subject || custom?.body || custom?.whatsapp_text),
  }
}

/**
 * Renderiza texto curto específico para canais de mensagens curtas (WhatsApp/SMS)
 */
export async function renderWhatsAppForEvent(
  eventType: EmailEventType,
  variables: {
    nome?: string
    titulo?: string
    prazo?: string
    link?: string
    curso?: string
    xp?: string | number
    nota?: string | number
    feedback?: string
    data?: string
    [key: string]: string | number | undefined
  },
): Promise<{ text: string; isCustom: boolean }> {
  const configs = await getEmailTemplatesConfig()
  const custom = configs[eventType]
  const defaultTemplate = DEFAULT_EMAIL_TEMPLATES.find((t) => t.eventType === eventType)

  const whatsappTemplate =
    custom?.whatsapp_text ||
    defaultTemplate?.whatsappDefaultText ||
    'Olá, {{nome}}! Você recebeu uma notificação do Portal MudarCurso: {{titulo}} ({{link}})'

  return {
    text: interpolateVariables(whatsappTemplate, variables),
    isCustom: Boolean(custom?.whatsapp_text),
  }
}
