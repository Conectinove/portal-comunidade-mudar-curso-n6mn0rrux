// Importação avançada de usuários (Admin Master).
// Recebe linhas já validadas no frontend e cria cada usuário com SuperUser,
// ignorando e-mails duplicados e reportando erro linha a linha.

routerAdd(
  'POST',
  '/backend/v1/mudarcurso/users-import',
  (e) => {
    const info = e.requestInfo()
    const auth = info.auth
    if (!auth || auth.collection().name !== 'users' || auth.getString('role') !== 'admin_master') {
      throw new ForbiddenError('Somente Admin Master pode importar usuários.')
    }

    const body = info.body || {}
    const incoming = body.users
    if (!Array.isArray(incoming) || incoming.length === 0) {
      return e.json(400, { error: 'Nenhum usuário válido foi enviado.' })
    }
    if (incoming.length > 500) {
      return e.json(400, { error: 'Limite de 500 usuários por importação.' })
    }

    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
    const usersCol = $app.findCollectionByNameOrId('users')

    let created = 0
    let ignored = 0
    let errors = 0
    const issues = []

    for (let i = 0; i < incoming.length; i++) {
      const raw = incoming[i] || {}
      const name = String(raw.name || '').trim()
      const email = String(raw.email || '')
        .trim()
        .toLowerCase()
      const password = String(raw.password || '')
      const line = raw.line || i + 1

      if (!email || !EMAIL_RE.test(email)) {
        errors++
        issues.push({ line, name, email, status: 'invalid', message: 'E-mail inválido.' })
        continue
      }
      if (password.length < 8) {
        errors++
        issues.push({
          line,
          name,
          email,
          status: 'invalid',
          message: 'A senha precisa ter pelo menos 8 caracteres.',
        })
        continue
      }

      try {
        $app.findAuthRecordByEmail('users', email)
        ignored++
        issues.push({
          line,
          name,
          email,
          status: 'exists',
          message: 'E-mail já cadastrado no portal — linha ignorada.',
        })
        continue
      } catch (_) {
        // e-mail livre, pode criar
      }

      try {
        const user = new Record(usersCol)
        user.setEmail(email)
        user.setPassword(password)
        user.setVerified(true)
        user.set('name', name || email.split('@')[0])
        user.set('role', 'estudante')
        user.set('level', 1)
        user.set('xp_month', 0)
        user.set('xp_total', 0)
        user.set('streak', 0)
        $app.save(user)
        created++
      } catch (err) {
        const msg = String(err)
        const lower = msg.toLowerCase()
        if (
          lower.includes('unique') ||
          lower.includes('already exists') ||
          lower.includes('email')
        ) {
          ignored++
          issues.push({
            line,
            name,
            email,
            status: 'exists',
            message: 'E-mail já cadastrado no portal — linha ignorada.',
          })
        } else {
          errors++
          issues.push({
            line,
            name,
            email,
            status: 'error',
            message: 'Erro ao criar o usuário no servidor.',
          })
        }
        console.warn('[users-import] falha ao criar usuário ' + email + ': ' + msg)
      }
    }

    return e.json(200, { created, ignored, errors, issues })
  },
  $apis.requireAuth(),
)
