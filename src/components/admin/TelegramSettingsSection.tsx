// Frente 3 — Aba "Telegram" no admin /gestao.
// Usa os hooks backend (telegram_notify.js, já deployados):
//   GET  /backend/v1/telegram-config  → { configured, token_masked, chat_id }
//   POST /backend/v1/telegram-config  → body { token, chat_id }
//   POST /backend/v1/telegram-test    → envia mensagem de teste
// A config vive na coleção app_settings (key='telegram_config') — nenhuma
// coleção nova. Todas as chamadas via pb.send() (fetch relativo falha com 405).
import { useEffect, useState } from 'react'
import { CheckCircle2, Loader2, Send, XCircle } from 'lucide-react'
import { toast } from 'sonner'

import pb from '@/lib/pocketbase/client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Surface } from '@/components/community/CommunityUI'

interface TelegramConfigPayload {
  configured?: boolean
  token_masked?: string
  chat_id?: string
}

interface TelegramTestPayload {
  ok?: boolean
  message?: string
  error?: string
}

export function TelegramSettingsSection() {
  const [chatId, setChatId] = useState('')
  const [token, setToken] = useState('')
  const [tokenMasked, setTokenMasked] = useState('')
  const [configured, setConfigured] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null)

  // Carrega a config salva (useEffect antes de qualquer retorno condicional)
  useEffect(() => {
    void (async () => {
      try {
        const res = await pb.send<TelegramConfigPayload>('/backend/v1/telegram-config', {
          method: 'GET',
        })
        setChatId(res?.chat_id || '')
        setTokenMasked(res?.token_masked || '')
        setConfigured(Boolean(res?.configured))
      } catch {
        toast.error('Não foi possível carregar a configuração do Telegram.')
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const handleSave = async () => {
    if (!token.trim()) {
      toast.error('Informe o token do bot (BotFather) para salvar.')
      return
    }
    setSaving(true)
    setTestResult(null)
    try {
      const res = await pb.send<TelegramConfigPayload & { ok?: boolean; error?: string }>(
        '/backend/v1/telegram-config',
        { method: 'POST', body: { token: token.trim(), chat_id: chatId.trim() } },
      )
      setTokenMasked(res?.token_masked || '')
      setChatId(res?.chat_id || chatId.trim())
      setConfigured(Boolean(res?.configured))
      setToken('')
      toast.success('Configuração do Telegram salva!')
    } catch (err) {
      const msg =
        (err as { response?: { message?: string } })?.response?.message ||
        'Erro ao salvar a configuração do Telegram.'
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const handleTest = async () => {
    setTesting(true)
    setTestResult(null)
    try {
      const res = await pb.send<TelegramTestPayload>('/backend/v1/telegram-test', {
        method: 'POST',
        body: {},
      })
      if (res?.ok) {
        setTestResult({ ok: true, text: res.message || 'Mensagem de teste enviada com sucesso!' })
        toast.success(res.message || 'Mensagem de teste enviada com sucesso!')
      } else {
        setTestResult({ ok: false, text: res?.error || 'O Telegram recusou o envio.' })
      }
    } catch (err) {
      const msg =
        (err as { response?: { message?: string } })?.response?.message ||
        'Falha ao enviar a mensagem de teste.'
      setTestResult({ ok: false, text: msg })
    } finally {
      setTesting(false)
    }
  }

  return (
    <Surface className="p-5 space-y-5 border-violet-100 dark:border-white/10">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-black text-foreground">
            <Send className="h-4 w-4 text-sky-500" />
            Notificações via Telegram
          </h2>
          <p className="mt-1 text-xs text-muted-foreground max-w-xl">
            Configure o bot (token do BotFather) e o chat_id que receberá as notificações do portal.
            A configuração fica salva nas configurações do app (app_settings).
          </p>
        </div>
        {configured && (
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-black text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
            Configurado {tokenMasked ? `· ${tokenMasked}` : ''}
          </span>
        )}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-4 text-xs font-bold text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-violet-500" />
          Carregando configuração…
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="telegram-chat-id" className="text-xs font-extrabold">
                Chat ID
              </Label>
              <Input
                id="telegram-chat-id"
                value={chatId}
                onChange={(e) => setChatId(e.target.value)}
                placeholder="Ex.: 123456789 ou -1001234567890"
                autoComplete="off"
              />
              <p className="text-[11px] text-muted-foreground">
                ID do chat/grupo que recebe as mensagens (negativo para grupos).
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="telegram-token" className="text-xs font-extrabold">
                Token do bot {tokenMasked && <span className="font-bold">({tokenMasked})</span>}
              </Label>
              <Input
                id="telegram-token"
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder={
                  configured ? 'Deixe vazio para manter o token salvo' : '123456:ABC-DEF…'
                }
                autoComplete="new-password"
              />
              <p className="text-[11px] text-muted-foreground">
                Gerado pelo @BotFather no Telegram. Fica salvo de forma privada nas configurações.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              onClick={handleSave}
              disabled={saving}
              className="rounded-full bg-gradient-to-r from-violet-600 to-purple-600 text-white text-xs font-black shadow-sm"
            >
              {saving ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
              Salvar configuração
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleTest}
              disabled={testing}
              className="rounded-full text-xs font-bold border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40"
            >
              {testing ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="mr-1.5 h-3.5 w-3.5" />
              )}
              Testar envio
            </Button>
          </div>

          {testResult && (
            <div
              role="status"
              className={
                testResult.ok
                  ? 'flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/30 p-3 text-xs font-bold text-emerald-800 dark:text-emerald-300'
                  : 'flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50/70 dark:border-red-900 dark:bg-red-950/30 p-3 text-xs font-bold text-red-800 dark:text-red-300'
              }
            >
              {testResult.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{testResult.text}</span>
            </div>
          )}
        </div>
      )}
    </Surface>
  )
}
