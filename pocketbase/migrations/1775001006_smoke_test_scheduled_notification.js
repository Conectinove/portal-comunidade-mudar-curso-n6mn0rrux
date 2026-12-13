/// <reference path="../pb_data/types.d.ts" />
/**
 * Seed de SMOKE TEST (tempo limitado) — cria 1 registro em scheduled_notifications
 * para o teste de fumaça da publicação 0.0.1143: agendado para ~2 min no futuro,
 * audience 'admins' (evita disparo para todos os membros), e-mail DESLIGADO.
 *
 * Idempotente: só cria se ainda não existir registro com o marcador [TESTE-QA].
 * A limpeza (registro + notifications geradas) é feita via painel/banco após o teste.
 */
migrate(
  (app) => {
    const MARK = '[TESTE-QA]'
    let existing = []
    try {
      existing = app.findRecordsByFilter('scheduled_notifications', "title ~ '" + MARK + "'", '-created', 1, 0)
    } catch (e) {
      existing = []
    }
    if (existing.length > 0) return

    const schedAt = new Date(Date.now() + 2 * 60 * 1000).toISOString()
    const rec = new Record($app.findCollectionByNameOrId('scheduled_notifications'))
    rec.set('title', MARK + ' Smoke test 0.0.1143')
    rec.set('message', 'Notificação de teste do despachante agendado (e-mail desligado).')
    rec.set('scheduled_at', schedAt)
    rec.set('sent', false)
    rec.set('status', 'scheduled')
    rec.set('audience', 'admins')
    rec.set('email_enabled', false)
    rec.set('created_by', 'uoljngnortvvlm8')
    $app.save(rec)
    console.log('[smoke-seed] scheduled_notifications criado, agendado p/ ' + schedAt)
  },
  (app) => {},
)
