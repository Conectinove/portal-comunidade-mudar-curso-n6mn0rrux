// src/services/editorCollabService.ts
// Serviço de colaboração em tempo real, versionamento e chat do Editor Avançado (Typing Lab).
// Integra com PocketBase Realtime nas coleções:
//   - editor_collab_sessions (presença, participantes, estado do doc)
//   - editor_collab_actions (histórico de ações em tempo real)
//   - editor_collab_messages (chat em tempo real com anexos)
//   - editor_doc_versions (histórico de versões com autoria, diffs e origem)

import pb from '@/lib/pocketbase/client'

export interface CollabUserPresence {
  id: string
  name: string
  role?: 'owner' | 'guest'
  canEdit?: boolean
  color?: string
  lastActive?: number
  cursor?: { x: number; y: number }
  space?: string
  isTyping?: boolean
  typingUntil?: number
}

export interface CollabSessionPayload {
  space?: string
  title?: string
  html?: string
  excelGrid?: any
  codeFiles?: any
  presentationSlides?: any
  authorId?: string
  authorName?: string
  timestamp?: number
}

export interface CollabActionRecord {
  id: string
  session_id: string
  user_id: string
  user_name: string
  action_type: string
  details?: string
  created: string
}

export interface CollabMessageAttachment {
  name: string
  url: string
  type: string
  size?: number
}

export interface CollabMessageRecord {
  id: string
  session_id: string
  user_id: string
  user_name: string
  message: string
  attachment_name?: string
  attachment_url?: string
  attachment_type?: string
  attachment_size?: number
  reactions?: Record<string, string[]>
  reply_to_id?: string
  reply_to_user?: string
  reply_to_text?: string
  is_edited?: boolean
  edited_at?: string
  is_deleted?: boolean
  created: string
  updated?: string
}

export type DocVersionOrigin = 'manual' | 'auto' | 'restoration'

export interface DocVersionRecord {
  id: string
  session_id: string
  author_id: string
  author_name: string
  title: string
  content: string
  char_count: number
  origin: DocVersionOrigin
  created: string
  updated?: string
}

export class EditorCollabManager {
  public docKey: string
  public userId: string
  public userName: string
  public sessionId: string = ''
  private heartbeatTimer: number | null = null
  private onPresenceCallback: ((editors: CollabUserPresence[]) => void) | null = null
  private onRemoteUpdateCallback: ((payload: CollabSessionPayload) => void) | null = null
  private onTypingCallback: ((users: { id: string; name: string }[]) => void) | null = null
  private localSpace: string = 'word'
  private lastKnownVersionContent: string = ''

  constructor(docKey: string, userId: string, userName: string) {
    this.docKey = docKey
    this.userId = userId
    this.userName = userName
  }

  setOnPresenceChange(cb: (editors: CollabUserPresence[]) => void) {
    this.onPresenceCallback = cb
  }

  setOnRemoteUpdate(cb: (payload: CollabSessionPayload) => void) {
    this.onRemoteUpdateCallback = cb
  }

  setOnTypingChange(cb: (users: { id: string; name: string }[]) => void) {
    this.onTypingCallback = cb
  }

  updateLocalSpace(space: string) {
    this.localSpace = space
  }

  /**
   * Inicializa ou junta-se a uma sessão ativa de colaboração.
   */
  async initSession(initialPayload: CollabSessionPayload): Promise<any> {
    if (!pb.authStore.isValid) return null

    try {
      this.lastKnownVersionContent = initialPayload.html || ''
      const existing = await pb
        .collection('editor_collab_sessions')
        .getList(1, 1, {
          filter: `document_key = "${this.docKey}" && status = "active"`,
          sort: '-created',
        })
        .catch(() => null)

      let record: any = null

      if (existing && existing.items.length > 0) {
        record = existing.items[0]
        this.sessionId = record.id

        const participants: CollabUserPresence[] = Array.isArray(record.participants)
          ? record.participants
          : []
        const exists = participants.some((p) => p.id === this.userId)
        if (!exists) {
          participants.push({
            id: this.userId,
            name: this.userName,
            role: record.owner_id === this.userId ? 'owner' : 'guest',
            canEdit: record.guest_can_edit !== false,
            lastActive: Date.now(),
            space: this.localSpace,
          })
          await pb
            .collection('editor_collab_sessions')
            .update(this.sessionId, {
              participants,
            })
            .catch(() => null)
        }
      } else {
        record = await pb.collection('editor_collab_sessions').create({
          document_key: this.docKey,
          owner_id: this.userId,
          status: 'active',
          guest_can_edit: true,
          participants: [
            {
              id: this.userId,
              name: this.userName,
              role: 'owner',
              canEdit: true,
              lastActive: Date.now(),
              space: this.localSpace,
            },
          ],
        })
        this.sessionId = record.id
      }

      this.startHeartbeat()
      await this.subscribeToSession()
      return record
    } catch (err) {
      console.warn('[Collab] Falha ao inicializar sessão:', err)
      return null
    }
  }

  /**
   * Heartbeat periódico para atualizar presença e status de digitação.
   */
  private startHeartbeat() {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer)
    this.heartbeatTimer = window.setInterval(() => {
      void this.touchPresence()
    }, 12000)
  }

  private async touchPresence() {
    if (!this.sessionId || !pb.authStore.isValid) return
    try {
      const rec = await pb.collection('editor_collab_sessions').getOne(this.sessionId)
      let list: CollabUserPresence[] = Array.isArray(rec.participants) ? rec.participants : []
      const now = Date.now()
      // Filtra inativos há mais de 45 segundos
      list = list.filter((p) => !p.lastActive || now - p.lastActive < 45000)
      const myIdx = list.findIndex((p) => p.id === this.userId)
      if (myIdx >= 0) {
        list[myIdx].lastActive = now
        list[myIdx].space = this.localSpace
      } else {
        list.push({
          id: this.userId,
          name: this.userName,
          role: rec.owner_id === this.userId ? 'owner' : 'guest',
          canEdit: rec.guest_can_edit !== false,
          lastActive: now,
          space: this.localSpace,
        })
      }
      await pb.collection('editor_collab_sessions').update(this.sessionId, { participants: list })
    } catch {
      /* ignore */
    }
  }

  /**
   * Informa aos demais participantes que o usuário local está digitando no chat.
   */
  async notifyTyping(isTyping: boolean = true) {
    if (!this.sessionId || !pb.authStore.isValid) return
    try {
      const rec = await pb.collection('editor_collab_sessions').getOne(this.sessionId)
      const list: CollabUserPresence[] = Array.isArray(rec.participants) ? rec.participants : []
      const now = Date.now()
      const myIdx = list.findIndex((p) => p.id === this.userId)
      if (myIdx >= 0) {
        list[myIdx].isTyping = isTyping
        list[myIdx].typingUntil = isTyping ? now + 4000 : 0
        await pb.collection('editor_collab_sessions').update(this.sessionId, { participants: list })
      }
    } catch {
      /* ignore */
    }
  }

  /**
   * Assina a sessão de colaboração no Realtime.
   */
  private async subscribeToSession() {
    if (!this.sessionId) return
    try {
      await pb.collection('editor_collab_sessions').subscribe(this.sessionId, (e) => {
        if (e.action === 'update' && e.record) {
          const participants: CollabUserPresence[] = Array.isArray(e.record.participants)
            ? e.record.participants
            : []
          this.onPresenceCallback?.(participants)

          // Extrai participantes que estão digitando no momento
          const now = Date.now()
          const typingUsers = participants
            .filter((p) => p.id !== this.userId && p.isTyping && (p.typingUntil || 0) > now)
            .map((p) => ({ id: p.id, name: p.name }))
          this.onTypingCallback?.(typingUsers)

          // Se houver payload de atualização remota emitida por outro editor
          const payload = e.record.last_update_payload
          if (payload && payload.authorId && payload.authorId !== this.userId) {
            this.onRemoteUpdateCallback?.(payload)
          }
        }
      })
    } catch (err) {
      console.warn('[Collab] Erro ao assinar sessão:', err)
    }
  }

  /**
   * Transmite alterações de conteúdo para outros participantes da sessão.
   */
  async broadcastContent(payload: CollabSessionPayload) {
    if (!this.sessionId || !pb.authStore.isValid) return
    try {
      this.lastKnownVersionContent = payload.html || this.lastKnownVersionContent
      await pb.collection('editor_collab_sessions').update(this.sessionId, {
        last_update_payload: {
          ...payload,
          authorId: this.userId,
          authorName: this.userName,
          timestamp: Date.now(),
        },
      })
    } catch (err) {
      console.warn('[Collab] Falha ao transmitir conteúdo:', err)
    }
  }

  /**
   * Registra ação de auditoria da colaboração.
   */
  async logAction(actionType: string, details?: string): Promise<CollabActionRecord | null> {
    if (!this.sessionId || !pb.authStore.isValid) return null
    try {
      const rec = await pb.collection('editor_collab_actions').create({
        session_id: this.sessionId,
        user_id: this.userId,
        user_name: this.userName,
        action_type: actionType,
        details: details || '',
      })
      return rec as unknown as CollabActionRecord
    } catch (err) {
      console.warn('[Collab] Falha ao registrar ação:', err)
      return null
    }
  }

  /**
   * Carrega ações recentes da sessão.
   */
  async loadRecentActions(limit: number = 30): Promise<CollabActionRecord[]> {
    if (!this.sessionId || !pb.authStore.isValid) return []
    try {
      const list = await pb.collection('editor_collab_actions').getList(1, limit, {
        filter: `session_id = "${this.sessionId}"`,
        sort: '-created',
      })
      return list.items as unknown as CollabActionRecord[]
    } catch {
      return []
    }
  }

  /**
   * Assina ações da sessão em tempo real.
   */
  async subscribeToActions(cb: (action: CollabActionRecord) => void): Promise<() => void> {
    if (!this.sessionId) return () => {}
    try {
      const unsub = await pb.collection('editor_collab_actions').subscribe('*', (e) => {
        if (e.action === 'create' && e.record && e.record.session_id === this.sessionId) {
          cb(e.record as unknown as CollabActionRecord)
        }
      })
      return unsub
    } catch {
      return () => {}
    }
  }

  /**
   * Envia uma mensagem para o chat da colaboração com suporte a anexo opcional.
   */
  async sendMessage(
    text: string,
    attachment?: CollabMessageAttachment,
    replyTo?: { id: string; user: string; text: string },
  ): Promise<CollabMessageRecord | null> {
    if (!this.sessionId || !pb.authStore.isValid) return null
    try {
      const data: Record<string, any> = {
        session_id: this.sessionId,
        user_id: this.userId,
        user_name: this.userName,
        message: text || '',
        reactions: {},
        is_edited: false,
        is_deleted: false,
      }
      if (attachment) {
        data.attachment_name = attachment.name
        data.attachment_url = attachment.url
        data.attachment_type = attachment.type
        data.attachment_size = attachment.size || 0
      }
      if (replyTo) {
        data.reply_to_id = replyTo.id
        data.reply_to_user = replyTo.user
        data.reply_to_text = replyTo.text.slice(0, 160)
      }
      const rec = await pb.collection('editor_collab_messages').create(data)
      // Cancela indicador de digitação após envio
      void this.notifyTyping(false)
      return rec as unknown as CollabMessageRecord
    } catch (err) {
      console.warn('[Collab] Erro ao enviar mensagem de chat:', err)
      return null
    }
  }

  /**
   * Alterna reação por emoji em uma mensagem (adiciona se não tiver, remove se tiver).
   */
  async reactToMessage(messageId: string, emoji: string): Promise<CollabMessageRecord | null> {
    if (!pb.authStore.isValid || !messageId || !emoji) return null
    try {
      const rec = await pb.collection('editor_collab_messages').getOne(messageId)
      const rawReactions = rec.reactions && typeof rec.reactions === 'object' ? rec.reactions : {}
      const reactions: Record<string, string[]> = { ...rawReactions }
      const currentList: string[] = Array.isArray(reactions[emoji]) ? [...reactions[emoji]] : []
      const idx = currentList.indexOf(this.userId)
      if (idx >= 0) {
        currentList.splice(idx, 1)
      } else {
        currentList.push(this.userId)
      }

      if (currentList.length === 0) {
        delete reactions[emoji]
      } else {
        reactions[emoji] = currentList
      }

      const updated = await pb.collection('editor_collab_messages').update(messageId, {
        reactions,
      })
      return updated as unknown as CollabMessageRecord
    } catch (err) {
      console.warn('[Collab] Erro ao alternar reação:', err)
      return null
    }
  }

  async toggleReaction(messageId: string, emoji: string): Promise<boolean> {
    if (!pb.authStore.isValid || !messageId || !emoji) return false
    try {
      const rec = await pb.collection('editor_collab_messages').getOne(messageId)
      const rawReactions = rec.reactions && typeof rec.reactions === 'object' ? rec.reactions : {}
      const reactions: Record<string, string[]> = { ...rawReactions }
      const currentList: string[] = Array.isArray(reactions[emoji]) ? [...reactions[emoji]] : []
      const idx = currentList.indexOf(this.userId)
      if (idx >= 0) {
        currentList.splice(idx, 1)
      } else {
        currentList.push(this.userId)
      }

      if (currentList.length === 0) {
        delete reactions[emoji]
      } else {
        reactions[emoji] = currentList
      }

      await pb.collection('editor_collab_messages').update(messageId, {
        reactions,
      })
      return true
    } catch (err) {
      console.warn('[Collab] Erro ao alternar reação:', err)
      return false
    }
  }

  /**
   * Edita o conteúdo de texto da mensagem.
   */
  async editMessage(messageId: string, newText: string): Promise<boolean> {
    if (!pb.authStore.isValid || !messageId || !newText.trim()) return false
    try {
      await pb.collection('editor_collab_messages').update(messageId, {
        message: newText.trim(),
        is_edited: true,
        edited_at: new Date().toISOString(),
      })
      return true
    } catch (err) {
      console.warn('[Collab] Erro ao editar mensagem:', err)
      return false
    }
  }

  /**
   * Exclui suavemente (soft delete) a mensagem.
   */
  async deleteMessage(messageId: string): Promise<boolean> {
    if (!pb.authStore.isValid || !messageId) return false
    try {
      await pb.collection('editor_collab_messages').update(messageId, {
        is_deleted: true,
        message: 'Esta mensagem foi apagada.',
        attachment_name: '',
        attachment_url: '',
        attachment_type: '',
        attachment_size: 0,
      })
      return true
    } catch (err) {
      console.warn('[Collab] Erro ao excluir mensagem:', err)
      return false
    }
  }

  /**
   * Carrega mensagens recentes do chat.
   */
  async loadRecentMessages(limit: number = 50): Promise<CollabMessageRecord[]> {
    if (!this.sessionId || !pb.authStore.isValid) return []
    try {
      const list = await pb.collection('editor_collab_messages').getList(1, limit, {
        filter: `session_id = "${this.sessionId}"`,
        sort: 'created',
      })
      return list.items as unknown as CollabMessageRecord[]
    } catch {
      return []
    }
  }

  /**
   * Assina mensagens do chat em tempo real com auto-reconectar (create, update, delete).
   */
  async subscribeToMessages(
    cb: (action: 'create' | 'update' | 'delete', msg: CollabMessageRecord) => void,
  ): Promise<() => void> {
    if (!this.sessionId) return () => {}
    try {
      const unsub = await pb.collection('editor_collab_messages').subscribe('*', (e) => {
        if (e.record && e.record.session_id === this.sessionId) {
          const action = (e.action as 'create' | 'update' | 'delete') || 'create'
          cb(action, e.record as unknown as CollabMessageRecord)
        }
      })
      return unsub
    } catch {
      return () => {}
    }
  }

  /**
   * Atualiza permissão de edição para um convidado na sessão.
   */
  async updateUserPermission(targetUserId: string, canEdit: boolean): Promise<boolean> {
    if (!this.sessionId || !pb.authStore.isValid) return false
    try {
      const rec = await pb.collection('editor_collab_sessions').getOne(this.sessionId)
      const list: CollabUserPresence[] = Array.isArray(rec.participants) ? rec.participants : []
      const idx = list.findIndex((p) => p.id === targetUserId)
      if (idx >= 0) {
        list[idx].canEdit = canEdit
        await pb.collection('editor_collab_sessions').update(this.sessionId, { participants: list })
      }
      return true
    } catch (err) {
      console.warn('[Collab] Falha ao atualizar permissão:', err)
      return false
    }
  }

  // ═════════════════════════════════════════════════════════════════════════════
  // VERSIONAMENTO DE DOCUMENTOS (editor_doc_versions)
  // ═════════════════════════════════════════════════════════════════════════════

  /**
   * Salva uma nova versão no histórico com origem e cálculo de caracteres.
   */
  async saveVersion(
    title: string,
    content: string,
    origin: DocVersionOrigin = 'manual',
  ): Promise<DocVersionRecord | null> {
    if (!pb.authStore.isValid) return null
    try {
      const charCount = (content || '').length
      const rec = await pb.collection('editor_doc_versions').create({
        session_id: this.sessionId || this.docKey,
        author_id: this.userId,
        author_name: this.userName,
        title: title || 'Versão do Documento',
        content: content || '',
        char_count: charCount,
        origin: origin,
      })
      this.lastKnownVersionContent = content
      return rec as unknown as DocVersionRecord
    } catch (err) {
      console.warn('[Collab] Erro ao salvar versão de documento:', err)
      return null
    }
  }

  /**
   * Lista as versões registradas ordenadas pela mais recente.
   */
  async listVersions(limit: number = 50): Promise<DocVersionRecord[]> {
    if (!pb.authStore.isValid) return []
    try {
      const sessionKey = this.sessionId || this.docKey
      const res = await pb.collection('editor_doc_versions').getList(1, limit, {
        filter: `session_id = "${sessionKey}" || session_id = "${this.docKey}"`,
        sort: '-created',
      })
      return res.items as unknown as DocVersionRecord[]
    } catch (err) {
      console.warn('[Collab] Erro ao listar versões:', err)
      return []
    }
  }

  /**
   * Restaura uma versão do documento, registrando o evento como nova versão com origin='restoration'.
   */
  async restoreVersion(version: DocVersionRecord): Promise<DocVersionRecord | null> {
    if (!pb.authStore.isValid) return null
    try {
      const restoreTitle = `Restauração: ${version.title || 'Versão'} (${new Date(version.created).toLocaleDateString('pt-BR')})`
      const restored = await this.saveVersion(restoreTitle, version.content, 'restoration')
      await this.logAction('version_restore', `restaurou para versão "${version.title}"`)
      return restored
    } catch (err) {
      console.warn('[Collab] Falha ao restaurar versão:', err)
      throw err
    }
  }

  /**
   * Encerra a participação local na sessão.
   */
  async destroy() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer)
      this.heartbeatTimer = null
    }

    if (this.sessionId && pb.authStore.isValid) {
      try {
        await pb
          .collection('editor_collab_sessions')
          .unsubscribe(this.sessionId)
          .catch(() => {})
        const rec = await pb.collection('editor_collab_sessions').getOne(this.sessionId)
        const participants: CollabUserPresence[] = Array.isArray(rec.participants)
          ? rec.participants.filter((p) => p.id !== this.userId)
          : []
        await pb.collection('editor_collab_sessions').update(this.sessionId, { participants })
      } catch {
        /* ignore */
      }
    }
  }
}
