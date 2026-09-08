routerAdd(
  'POST',
  '/backend/v1/events/attendance',
  (e) => {
    const body = e.requestInfo().body || {}
    const userId = e.auth?.id
    if (!userId) return e.unauthorizedError('Autenticação necessária')
    if (!body.event_id) return e.badRequestError('Selecione um evento')

    const event = $app.findRecordById('events', body.event_id)
    const current = event.get('attendees') || []
    const attendees = Array.isArray(current) ? current.slice() : []
    const index = attendees.indexOf(userId)
    let attending = false
    if (index >= 0) {
      attendees.splice(index, 1)
    } else {
      attendees.push(userId)
      attending = true
    }
    event.set('attendees', attendees)
    $app.save(event)
    return e.json(200, { attending: attending, attendees: attendees })
  },
  $apis.requireAuth(),
)
