routerAdd('GET', '/backend/v1/asaas/installments/{installmentId}/payment-book', (e) => {
  const installmentId = (
    e.request.pathValue('installmentId') ||
    e.requestInfo()?.pathParams?.installmentId ||
    ''
  ).trim()
  if (!installmentId)
    return e.badRequestError('ID do parcelamento é obrigatório e não pode ser vazio.')

  let asaasApiKey = ($os.getenv('ASAAS_API_KEY') || $os.getenv('ASAAS_TOKEN') || '').trim()
  let asaasEnv = ($os.getenv('ASAAS_ENV') || 'production').trim()
  let asaasBaseUrl =
    asaasEnv === 'sandbox' ? 'https://sandbox.asaas.com/api/v3' : 'https://api.asaas.com/v3'

  try {
    const records = $app.findRecordsByFilter('asaas_config', "id != ''", 'key', 10, 0)
    for (const rec of records) {
      const k = rec.getString('key')
      const v = rec.getString('value')
      if (k === 'api_key' && (!asaasApiKey || asaasApiKey.length < 10)) asaasApiKey = v.trim()
      if (k === 'environment') asaasEnv = v.trim()
      if (k === 'api_base_url') asaasBaseUrl = v.trim()
    }
  } catch (_) {}

  if (!asaasApiKey) {
    return e.badRequestError('API Asaas não configurada.')
  }

  // Chamar Asaas GET /v3/installments/{id}/paymentBook
  try {
    const bookRes = $http.send({
      url: asaasBaseUrl + '/installments/' + installmentId + '/paymentBook',
      method: 'GET',
      headers: {
        access_token: asaasApiKey,
        accept: 'application/pdf',
      },
      timeout: 30,
    })

    if (bookRes.statusCode >= 200 && bookRes.statusCode < 300) {
      // Se retornou binário do PDF ou redirect
      const pdfBase64 = bookRes.body ? $security.md5(bookRes.body) : ''
      return e.blob(200, 'application/pdf', bookRes.rawBody || bookRes.body)
    } else {
      // Se não retornou binário direto, tentar via redirect/invoiceUrl das parcelas
      return e.redirect(
        302,
        asaasBaseUrl.replace('/api/v3', '') + '/v3/installments/' + installmentId + '/paymentBook',
      )
    }
  } catch (err) {
    return e.badRequestError('Erro ao buscar carnê do parcelamento: ' + err)
  }
})
