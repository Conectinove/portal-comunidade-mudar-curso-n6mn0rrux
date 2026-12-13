// Serviço de chat do Assistente IA (FRENTE 2) — fala com a rota do hook
// assistente_ia_chat.pb.js, que invoca o agente nativo Skip Cloud
// "assistente-mudarcurso" (definido na migração 0231).
import pb from '@/lib/pocketbase/client'

export interface AssistenteChatResponse {
  reply: string
  thread_id: string
}

export async function sendAssistenteMessage(
  message: string,
  threadId?: string,
): Promise<AssistenteChatResponse> {
  return pb.send<AssistenteChatResponse>('/backend/v1/assistente-ia/chat', {
    method: 'POST',
    body: {
      message,
      thread_id: threadId || pb.authStore.record?.id || 'default',
    },
  })
}
