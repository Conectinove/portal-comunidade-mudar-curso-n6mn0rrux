// src/services/editorCollabService.ts
// Colaboração em tempo real no Editor Avançado usando PocketBase Realtime (subscribe).
// Permite que usuários autenticados compartilhem a mesma sala/documento,
// vejam a presença de outros editores e sincronizem alterações com estratégia LWW (last write wins).

import pb from '@/lib/pocketbase/client'

export interface CollabUserPresence {
  id: string
  name: string
  email?: string
  avatar?: string
  space?: string
  lastPing: number
}

export interface CollabSessionPayload {
  space: string
  title: string
  html?: string
  excelGrid?: Record<string, any>
  codeFiles?: { html: string; css: string; js: string }
  presentationSlides?: any[]
  authorId: string
  authorName: string
  updatedAt: string
}

export interface CollabMessageRecord {
  id: string
  document_key: string
  user_id: string
  user_name: string
  message: string
  created: string
}

export interface CollabActionRecord {
  id: string
  document_key: string
  user_id: string
  user_name: string
  action_type: string
  description: string
  created: string
}

export interface CollabSessionRecord {
  id: string
  document_key: string
  title: string
  active_space: string
  content_json: CollabSessionPayload | null
  active_editors: CollabUserPresence[] | null
  last_editor_id: string
  last_editor_name: string
  created: string
  updated: string
}

export class EditorCollabManager {
  private documentKey: string
  private currentRecordId: string | null = null
  private unsubscribeFn: (() => void) | null = null
  private pingInterval: any = null
  private localAuthorId: string
  private localAuthorName: string
  private onRemoteUpdateCallback: ((payload: CollabSessionPayload) => void) | null = null
  private onPresenceChangeCallback: ((editors: CollabUserPresence[]) => void) | null = null
  private messagesUnsubFn: (() => void) | null = null
  private actionsUnsubFn: (() => void) | null = null
  private currentSpace: string = 'word'

  constructor(documentKey: string, authorId: string, authorName: string) {
    this.documentKey = documentKey
    this.localAuthorId = authorId
    this.localAuthorName = authorName
  }

  public setOnRemoteUpdate(cb: (payload: CollabSessionPayload) => void) {
    this.onRemoteUpdateCallback = cb
  }

  public setOnPresenceChange(cb: (editors: CollabUserPresence[]) => void) {
    this.onPresenceChangeCallback = cb
  }

  /** Atualiza a presença local com o espaço ativo informado. */
  public updateLocalSpace(space: string) {
    this.currentSpace = space
  }

  /** Define o espaço ativo deste editor (exibido nos chips dos participantes). */
  public setActiveSpace(space: string) {
    this.currentSpace = space
    if (!this.currentRecordId || !pb.authStore.isValid) return
    void (async () => {
      try {
        const rec = await pb
          .collection('editor_collab_sessions')
          .getOne<CollabSessionRecord>(this.currentRecordId!, { requestKey: null })
        const currentList = Array.isArray(rec.active_editors) ? rec.active_editors : []
        const updatedList = currentList.filter(
          (u) => u.id !== this.localAuthorId && Date.now() - (u.lastPing || 0) < 45000,
        )
        updatedList.push({
          id: this.localAuthorId,
          name: this.localAuthorName,
          space,
          lastPing: Date.now(),
        })
        await pb
          .collection('editor_collab_sessions')
          .update(this.currentRecordId!, { active_editors: updatedList }, { requestKey: null })
      } catch {
        /* ignore */
      }
    })()
  }

  /** Inicia a sincronização e escuta em tempo real. */
  public async initSession(
    initialPayload?: Partial<CollabSessionPayload>,
  ): Promise<CollabSessionRecord | null> {
    if (!pb.authStore.isValid || !this.localAuthorId) {
      return null
    }

    try {
      // Busca se já existe sessão para este documentKey
      const res = await pb.collection('editor_collab_sessions').getList<CollabSessionRecord>(1, 1, {
        filter: `document_key = "${this.documentKey}"`,
        requestKey: null,
      })

      let record: CollabSessionRecord

      const me: CollabUserPresence = {
        id: this.localAuthorId,
        name: this.localAuthorName || 'Usuário',
        space: initialPayload?.space || 'word',
        lastPing: Date.now(),
      }

      if (res.items.length > 0) {
        record = res.items[0]
        this.currentRecordId = record.id
        // Atualiza presença
        const existingEditors = Array.isArray(record.active_editors) ? record.active_editors : []
        const cleanEditors = existingEditors.filter(
          (u) => u.id !== this.localAuthorId && Date.now() - (u.lastPing || 0) < 45000,
        )
        cleanEditors.push(me)

        await pb.collection('editor_collab_sessions').update(
          record.id,
          {
            active_editors: cleanEditors,
          },
          { requestKey: null },
        )
        this.onPresenceChangeCallback?.(cleanEditors)
      } else {
        // Cria nova sessão
        const fullPayload: CollabSessionPayload = {
          space: initialPayload?.space || 'word',
          title: initialPayload?.title || 'Documento Colaborativo',
          html: initialPayload?.html || '',
          excelGrid: initialPayload?.excelGrid,
          codeFiles: initialPayload?.codeFiles,
          presentationSlides: initialPayload?.presentationSlides,
          authorId: this.localAuthorId,
          authorName: this.localAuthorName,
          updatedAt: new Date().toISOString(),
        }

        record = await pb.collection('editor_collab_sessions').create<CollabSessionRecord>(
          {
            document_key: this.documentKey,
            title: fullPayload.title,
            active_space: fullPayload.space,
            content_json: fullPayload,
            active_editors: [me],
            last_editor_id: this.localAuthorId,
            last_editor_name: this.localAuthorName,
          },
          { requestKey: null },
        )
        this.currentRecordId = record.id
        this.onPresenceChangeCallback?.([me])
      }

      // Subscreve em tempo real
      const unsub = await pb
        .collection('editor_collab_sessions')
        .subscribe<CollabSessionRecord>(record.id, (e) => {
          if (e.action === 'update' && e.record) {
            const rec = e.record as CollabSessionRecord
            if (Array.isArray(rec.active_editors)) {
              this.onPresenceChangeCallback?.(rec.active_editors)
            }
            // Se a atualização foi feita por outro usuário, avisa o callback
            if (
              rec.last_editor_id &&
              rec.last_editor_id !== this.localAuthorId &&
              rec.content_json
            ) {
              this.onRemoteUpdateCallback?.(rec.content_json)
            }
          }
        })
      this.unsubscribeFn = unsub

      // Heartbeat a cada 20s para manter presença
      this.pingInterval = setInterval(async () => {
        if (!this.currentRecordId) return
        try {
          const rec = await pb
            .collection('editor_collab_sessions')
            .getOne<CollabSessionRecord>(this.currentRecordId, { requestKey: null })
          const currentList = Array.isArray(rec.active_editors) ? rec.active_editors : []
          const updatedList = currentList.filter(
            (u) => u.id !== this.localAuthorId && Date.now() - (u.lastPing || 0) < 45000,
          )
          updatedList.push({
            id: this.localAuthorId,
            name: this.localAuthorName,
            space: this.currentSpace,
            lastPing: Date.now(),
          })
          await pb.collection('editor_collab_sessions').update(
            this.currentRecordId,
            {
              active_editors: updatedList,
            },
            { requestKey: null },
          )
        } catch (err) {
          console.warn('[Collab] Heartbeat falhou:', err)
        }
      }, 20000)

      return record
    } catch (err) {
      console.warn('[Collab] Falha ao inicializar sessão colaborativa:', err)
      return null
    }
  }

  /** Transmite alterações locais para os outros colaboradores. */
  public async broadcastContent(
    payload: Omit<CollabSessionPayload, 'authorId' | 'authorName' | 'updatedAt'>,
  ) {
    if (!this.currentRecordId || !pb.authStore.isValid) return

    const fullPayload: CollabSessionPayload = {
      ...payload,
      authorId: this.localAuthorId,
      authorName: this.localAuthorName,
      updatedAt: new Date().toISOString(),
    }

    try {
      this.currentSpace = fullPayload.space
      await pb.collection('editor_collab_sessions').update(
        this.currentRecordId,
        {
          title: fullPayload.title,
          active_space: fullPayload.space,
          content_json: fullPayload,
          last_editor_id: this.localAuthorId,
          last_editor_name: this.localAuthorName,
        },
        { requestKey: null },
      )
    } catch (err) {
      console.warn('[Collab] Falha ao transmitir broadcast:', err)
    }
  }

  /** Registra uma ação no histórico do documento (coleção editor_collab_actions). */
  public async logAction(actionType: string, description: string) {
    if (!pb.authStore.isValid || !this.localAuthorId) return
    try {
      await pb.collection('editor_collab_actions').create(
        {
          document_key: this.documentKey,
          user_id: this.localAuthorId,
          user_name: this.localAuthorName,
          action_type: actionType,
          description,
        },
        { requestKey: null },
      )
    } catch (err) {
      console.warn('[Collab] Falha ao registrar ação no histórico:', err)
    }
  }

  /** Envia uma mensagem no chat da colaboração (coleção editor_collab_messages). */
  public async sendMessage(message: string): Promise<CollabMessageRecord | null> {
    if (!pb.authStore.isValid || !this.localAuthorId || !message.trim()) return null
    try {
      return await pb.collection('editor_collab_messages').create<CollabMessageRecord>(
        {
          document_key: this.documentKey,
          user_id: this.localAuthorId,
          user_name: this.localAuthorName,
          message: message.trim().slice(0, 2000),
        },
        { requestKey: null },
      )
    } catch (err) {
      console.warn('[Collab] Falha ao enviar mensagem do chat:', err)
      return null
    }
  }

  /** Carrega as últimas mensagens do chat do documento (mais recentes por último). */
  public async loadRecentMessages(limit = 50): Promise<CollabMessageRecord[]> {
    try {
      const res = await pb
        .collection('editor_collab_messages')
        .getList<CollabMessageRecord>(1, limit, {
          filter: `document_key = "${this.documentKey}"`,
          sort: '-created',
          requestKey: null,
        })
      return res.items.reverse()
    } catch (err) {
      console.warn('[Collab] Falha ao carregar chat:', err)
      return []
    }
  }

  /** Assina novas mensagens do chat em tempo real. Retorna a função de cancelamento. */
  public async subscribeToMessages(
    cb: (record: CollabMessageRecord) => void,
  ): Promise<() => void> {
    try {
      return await pb.collection('editor_collab_messages').subscribe<CollabMessageRecord>(
        '*',
        (e) => {
          if (e.action === 'create' && e.record) {
            const rec = e.record as unknown as CollabMessageRecord
            if (rec.document_key === this.documentKey) cb(rec)
          }
        },
        { filter: `document_key = "${this.documentKey}"` },
      )
    } catch (err) {
      console.warn('[Collab] Falha ao assinar chat:', err)
      return () => {}
    }
  }

  /** Carrega as últimas ações do documento (mais recentes primeiro). */
  public async loadRecentActions(limit = 30): Promise<CollabActionRecord[]> {
    try {
      const res = await pb
        .collection('editor_collab_actions')
        .getList<CollabActionRecord>(1, limit, {
          filter: `document_key = "${this.documentKey}"`,
          sort: '-created',
          requestKey: null,
        })
      return res.items
    } catch (err) {
      console.warn('[Collab] Falha ao carregar histórico:', err)
      return []
    }
  }

  /** Assina novas ações do documento em tempo real. Retorna a função de cancelamento. */
  public async subscribeToActions(cb: (record: CollabActionRecord) => void): Promise<() => void> {
    try {
      return await pb.collection('editor_collab_actions').subscribe<CollabActionRecord>(
        '*',
        (e) => {
          if ((e.action === 'create' || e.action === 'update') && e.record) {
            const rec = e.record as unknown as CollabActionRecord
            if (rec.document_key === this.documentKey) cb(rec)
          }
        },
        { filter: `document_key = "${this.documentKey}"` },
      )
    } catch (err) {
      console.warn('[Collab] Falha ao assinar histórico:', err)
      return () => {}
    }
  }

  /** Desconecta da sessão e remove presença */
  public async destroy() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval)
      this.pingInterval = null
    }
    if (this.unsubscribeFn) {
      try {
        this.unsubscribeFn()
      } catch {
        /* ignore */
      }
      this.unsubscribeFn = null
    }
    if (this.messagesUnsubFn) {
      try {
        this.messagesUnsubFn()
      } catch {
        /* ignore */
      }
      this.messagesUnsubFn = null
    }
    if (this.actionsUnsubFn) {
      try {
        this.actionsUnsubFn()
      } catch {
        /* ignore */
      }
      this.actionsUnsubFn = null
    }
    if (this.currentRecordId && pb.authStore.isValid) {
      try {
        const rec = await pb
          .collection('editor_collab_sessions')
          .getOne<CollabSessionRecord>(this.currentRecordId, { requestKey: null })
        const currentList = Array.isArray(rec.active_editors) ? rec.active_editors : []
        const clean = currentList.filter((u) => u.id !== this.localAuthorId)
        await pb.collection('editor_collab_sessions').update(
          this.currentRecordId,
          {
            active_editors: clean,
          },
          { requestKey: null },
        )
      } catch {
        /* ignore */
      }
    }
  }
}
