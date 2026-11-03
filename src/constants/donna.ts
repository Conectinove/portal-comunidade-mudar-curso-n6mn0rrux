/**
 * Constantes globais do Assistente Virtual Donna Simpática e canais oficiais
 */

/**
 * Número oficial de WhatsApp da Donna Simpática (MudarCurso / Conectinove)
 * Formato internacional sem caracteres especiais (DDI + DDD + Número)
 */
export const DONNA_WHATSAPP_NUMBER = '5569992680811'

/**
 * Número com formatação amigável para exibição
 */
export const DONNA_WHATSAPP_DISPLAY = '+55 (69) 99268-0811'

/**
 * Link direto wa.me para abertura rápida de conversa
 */
export const DONNA_WHATSAPP_URL = `https://wa.me/${DONNA_WHATSAPP_NUMBER}`

/**
 * Objeto de compatibilidade para canais e comunicação oficial da Donna
 */
export const DONNA_COMMUNICATION = {
  phone: DONNA_WHATSAPP_NUMBER,
  phoneDisplay: DONNA_WHATSAPP_DISPLAY,
  whatsappUrl: DONNA_WHATSAPP_URL,
}
