/// <reference path="../pb_data/types.d.ts" />
/**
 * Migração 1775001008 — semente da prova E2E das notificações agendadas.
 *
 * Cria UM registro agendado para ~10 min após o apply, usado para provar o
 * fluxo completo: cron `entregar_notificacoes_agendadas` (a cada 5 min) →
 * registro na coleção `notifications` (sino) → status 'sent' + sent_at.
 *
 * Idempotente: só insere se nenhum registro com este marker existir, então a
 * repetição (replay em cópia do projeto) não duplica nem reagenda nada — em um
 * banco já rodado ela é no-op e a prova fica para o painel da /gestao.
 */
migrate(
  (app) => {
    let existing
    try {
      existing = app.findRecordsByFilter(
        'scheduled_notifications',
        "title = 'Teste de fumaça — prova E2E das notificações agendadas'",
        '-created',
        1,
        0,
      )
    } catch (e) {
      existing = []
    }
    if (existing.length > 0) return

    let adminId = ''
    try {
      const admins = app.findRecordsByFilter(
        'users',
        "role = 'admin_master' && verified = true",
        '-created',
        1,
        0,
      )
      if (admins.length > 0) adminId = admins[0].id
    } catch (e) {}

    const target = new Date(Date.now() + 10 * 60 * 1000).toISOString()
    const rec = new Record(app.findCollectionByNameOrId('scheduled_notifications'))
    rec.set('title', 'Teste de fumaça — prova E2E das notificações agendadas')
    rec.set('message', 'Se você leu isso no sino, o fluxo de notificações agendadas funciona.')
    rec.set('scheduled_at', target)
    rec.set('sent', false)
    rec.set('status', 'scheduled')
    rec.set('audience', 'admins')
    rec.set('email_enabled', false)
    if (adminId) rec.set('created_by', adminId)
    $app.save(rec)
  },
  (app) => {},
)
