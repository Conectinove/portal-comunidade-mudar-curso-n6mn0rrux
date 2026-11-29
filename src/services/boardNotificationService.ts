// src/services/boardNotificationService.ts
// Notificações do quadro colaborativo: alerta de ALTERAÇÃO do quadro quando
// um peer grava um novo estado e você tem o quadro compartilhado com você.
// Coleção notifications (destinatário no campo `user`) via pocketbase.send padrão.
import pb from '@/lib/pocketbase/client'

export interface CreateBoardChangeNotificationArgs {
  /** Usuário destinatário (quem recebe o aviso). */
  recipientUserId: string
  /** Quem alterou o quadro (display name). */
  changedByName: string
  /** Nome/título do quadro. */
  boardName: string
}

const COLLECTION = 'notifications'

function resolveName(): string {
  const rec = pb.authStore.record as unknown as
    | { name?: string; username?: string; email?: string }
    | undefined
  return rec?.name || rec?.username || rec?.email || 'Alguém'
}

/**
 * Cria a notificação "🧩 <quem> alterou o quadro <nome>" para os destinatários.
 * Não lança: falha de notificação nunca deve derrubar o fluxo de edição.
 */
export async function notifyBoardChange(args: {
  boardName: string
  recipientUserIds: string[]
}): Promise<void> {
  const me = pb.authStore.record?.id
  if (!me || args.recipientUserIds.length === 0) return
  const changedByName = resolveName()
  const message = `🧩 ${changedByName} alterou o quadro ${args.boardName}`

  await Promise.all(
    args.recipientUserIds
      .filter((uid) => uid && uid !== me)
      .map(async (userId) => {
        try {
          await pb.collection(COLLECTION).create({
            user: userId,
            type: 'board_change',
            title: 'Quadro atualizado',
            body: message,
            link: '/typing-lab/editor-avancado',
          })
        } catch (err) {
          console.warn('[boardNotificationService] Falha ao criar notificação de alteração:', err)
        }
      }),
  )
}

export async function notifyBoardSharedWithUser(args: {
  recipientUserId: string
  boardName: string
  canEdit: boolean
}): Promise<void> {
  const me = pb.authStore.record?.id
  if (!me || !args.recipientUserId || args.recipientUserId === me) return
  const changedByName = resolveName()
  const message = `🧩 ${changedByName} compartilhou o quadro ${args.boardName} com você${args.canEdit ? ' (você pode editar)' : ' (somente leitura)'}`
  try {
    await pb.collection(COLLECTION).create({
      user: args.recipientUserId,
      type: 'board_share',
      title: 'Quadro compartilhado',
      body: message,
      link: '/typing-lab/editor-avancado',
    })
  } catch (err) {
    console.warn('[boardNotificationService] Falha ao criar notificação de share:', err)
  }
}
