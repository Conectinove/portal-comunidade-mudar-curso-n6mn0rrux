onRecordCreate((e) => {
  if (e.record.getInt('level') < 1) e.record.set('level', 1)
  if (e.record.getInt('xp_month') < 0) e.record.set('xp_month', 0)
  if (e.record.getInt('xp_total') < 0) e.record.set('xp_total', 0)
  if (e.record.getInt('streak') < 0) e.record.set('streak', 0)
  e.next()
}, 'users')
