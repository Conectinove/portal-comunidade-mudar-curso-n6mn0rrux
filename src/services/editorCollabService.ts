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
  lastPing?: number
  role?: 'owner' | 'editor' | 'viewer'
  canEdit?: boolean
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

export interface CollabMessageAttachment {
  url: string
  name: string
  type: string
  size?: number
}

export interface CollabMessageRecord {
  id: string
  document_key: string
  user_id: string
  user_name: string
  message: string
  attachment_url?: string
  attachment_name?: string
  attachment_type?: string
  attachment_size?: number
  created: string
}

export interface DocVersionRecord {
  id: string
  document_key: string
  version_title: string
  author_id: string
  author_name: string
  space_id?: string
  content_html: string
  content_text?: string
  chars_count?: number
  words_count?: number
  is_restoration?: boolean
  restored_from_id?: string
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

      // Dono é quem criou a sessão originalmente (last_editor_id inicial ou primeiro editor)
      const isFirstEver = res.items.length === 0

      const me: CollabUserPresence = {
        id: this.localAuthorId,
        name: this.localAuthorName || 'Usuário',
        space: initialPayload?.space || 'word',
        lastPing: Date.now(),
        role: isFirstEver ? 'owner' : 'editor',
        canEdit: true,
      }

      if (res.items.length > 0) {
        record = res.items[0]
        this.currentRecordId = record.id
        // Preserva role e canEdit se já existia na sessão
        const existingEditors = Array.isArray(record.active_editors) ? record.active_editors : []
        const prevMe = existingEditors.find((u) => u.id === this.localAuthorId)
        if (prevMe) {
          me.role = prevMe.role || 'editor'
          me.canEdit = prevMe.canEdit !== undefined ? prevMe.canEdit : true
        } else if (record.last_editor_id === this.localAuthorId) {
          me.role = 'owner'
          me.canEdit = true
        } else {
          // Convidado padrão: entra como viewer caso haja restrição ou editor padrão
          me.role = 'editor'
          me.canEdit = true
        }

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

  /** Envia uma mensagem no chat da colaboração com suporte opcional a anexo. */
  public async sendMessage(
    message: string,
    attachment?: CollabMessageAttachment,
  ): Promise<CollabMessageRecord | null> {
    if (!pb.authStore.isValid || !this.localAuthorId) return null
    const text = message.trim().slice(0, 2000)
    if (!text && !attachment) return null

    try {
      const payload: Record<string, any> = {
        document_key: this.documentKey,
        user_id: this.localAuthorId,
        user_name: this.localAuthorName,
        message: text || (attachment ? `📎 Anexo: ${attachment.name}` : ''),
      }

      if (attachment) {
        payload.attachment_url = attachment.url
        payload.attachment_name = attachment.name
        payload.attachment_type = attachment.type
        payload.attachment_size = attachment.size || 0
      }

      return await pb
        .collection('editor_collab_messages')
        .create<CollabMessageRecord>(payload, { requestKey: null })
    } catch (err) {
      console.warn('[Collab] Falha ao enviar mensagem do chat:', err)
      return null
    }
  }

  /** Atualiza permissão de edição de um usuário na sessão (apenas dono/editor). */
  public async updateUserPermission(targetUserId: string, canEdit: boolean): Promise<boolean> {
    if (!this.currentRecordId || !pb.authStore.isValid) return false
    try {
      const rec = await pb
        .collection('editor_collab_sessions')
        .getOne<CollabSessionRecord>(this.currentRecordId, { requestKey: null })
      const currentList = Array.isArray(rec.active_editors) ? rec.active_editors : []
      const updatedList = currentList.map((u) => {
        if (u.id === targetUserId) {
          return {
            ...u,
            canEdit,
            role: canEdit ? ('editor' as const) : ('viewer' as const),
          }
        }
        return u
      })

      await pb
        .collection('editor_collab_sessions')
        .update(this.currentRecordId, { active_editors: updatedList }, { requestKey: null })
      return true
    } catch (err) {
      console.warn('[Collab] Falha ao atualizar permissão:', err)
      return false
    }
  }

  /** Cria uma versão snapshot do documento atual (coleção editor_doc_versions). */
  public async createVersionSnapshot(params: {
    title: string
    contentHtml: string
    contentText?: string
    spaceId?: string
    isRestoration?: boolean
    restoredFromId?: string
  }): Promise<DocVersionRecord | null> {
    if (!pb.authStore.isValid || !this.localAuthorId) return null
    try {
      const text = params.contentText || ''
      const words = text ? text.trim().split(/\s+/).filter(Boolean).length : 0
      const chars = text ? text.length : 0

      return await pb.collection('editor_doc_versions').create<DocVersionRecord>(
        {
          document_key: this.documentKey,
          version_title: params.title.trim() || 'Versão do documento',
          author_id: this.localAuthorId,
          author_name: this.localAuthorName,
          space_id: params.spaceId || this.currentSpace,
          content_html: params.contentHtml,
          content_text: text,
          chars_count: chars,
          words_count: words,
          is_restoration: Boolean(params.isRestoration),
          restored_from_id: params.restoredFromId || '',
        },
        { requestKey: null },
      )
    } catch (err) {
      console.warn('[Collab] Falha ao criar versão:', err)
      return null
    }
  }

  /** Lista versões salvas do documento atual (mais recentes primeiro). */
  public async loadVersions(limit = 40): Promise<DocVersionRecord[]> {
    try {
      const res = await pb.collection('editor_doc_versions').getList<DocVersionRecord>(1, limit, {
        filter: `document_key = "${this.documentKey}"`,
        sort: '-created',
        requestKey: null,
      })
      return res.items
    } catch (err) {
      console.warn('[Collab] Falha ao listar versões:', err)
      return []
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
  public async subscribeToMessages(cb: (record: CollabMessageRecord) => void): Promise<() => void> {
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
