import test from 'node:test'
import assert from 'node:assert/strict'
import handler from '../api/closet.js'

function response() {
  return { headers: {}, setHeader(k, v) { this.headers[k] = v },
    status(code) { this.code = code; return this }, json(body) { this.body = body; return this }, end() { return this } }
}

test('rejects unsupported methods and malformed credentials without contacting backend', async () => {
  for (const [method, authorization, expected] of [['PUT', '', 405], ['POST', '', 401], ['GET', '', 401], ['GET', 'Bearer short', 401]]) {
    const res = response()
    await handler({ method, headers: { authorization }, query: {} }, res)
    assert.equal(res.code, expected)
    assert.equal(res.headers['Cache-Control'], 'no-store')
  }
})

test('forwards only bearer header to fixed read endpoint, preserving expiry errors', async t => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.pathname, '/closet-link')
    assert.equal(url.hash, '')
    assert.equal(url.search, '')
    assert.equal(options.headers.Authorization, `Bearer ${'a'.repeat(43)}`)
    assert.equal(options.redirect, 'error')
    return { ok: false, status: 401, headers: new Headers() }
  })
  const res = response()
  await handler({ method: 'GET', headers: { authorization: `Bearer ${'a'.repeat(43)}` }, query: { user_id: 'other' } }, res)
  assert.equal(res.code, 401)
  assert.equal(res.headers['Referrer-Policy'], 'no-referrer')
})

test('backend outage returns generic error without credential', async t => {
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('secret') })
  const res = response()
  await handler({ method: 'GET', headers: { authorization: `Bearer ${'a'.repeat(43)}` } }, res)
  assert.equal(res.code, 503)
  assert.equal(JSON.stringify(res.body).includes('secret'), false)
})

test('forwards a valid upload batch ID using only the closet bearer token', async t => {
  const upload_id = '12345678-1234-1234-1234-123456789abc'
  const authorization = 'Bearer ' + 'a'.repeat(43)
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.pathname, '/closet-link/uploads/' + upload_id)
    assert.equal(url.search, '')
    assert.deepEqual(options.headers, { Authorization: authorization })
    return { ok: true, status: 200, headers: new Headers(), json: async () => ({ status: 'saving' }) }
  })
  const req = { method: 'GET', headers: { authorization }, query: { upload_id } }
  const res = response()
  await handler(req, res)
  assert.deepEqual(res.body, { status: 'saving' })
  assert.equal(res.headers['Cache-Control'], 'no-store')
  for (const query of [{ upload_id: '../items' }, { upload_id: [upload_id] }, { upload_id, item_id: upload_id }]) {
    const invalid = response()
    await handler({ ...req, query }, invalid)
    assert.equal(invalid.code, 400)
  }
  assert.equal(fetch.mock.callCount(), 1)
})

for (const method of ['PATCH', 'DELETE']) {
  test(`${method} forwards only the item ID, token, and allowed title`, async t => {
    const id = '12345678-1234-1234-1234-123456789abc'
    t.mock.method(globalThis, 'fetch', async (url, options) => {
      assert.equal(url.pathname, `/closet-link/items/${id}`)
      assert.equal(url.search, '')
      assert.equal(options.method, method)
      assert.equal(options.headers.Authorization, `Bearer ${'a'.repeat(43)}`)
      assert.equal(options.body, method === 'PATCH' ? '{"title":"New title"}' : undefined)
      return { ok: true, status: method === 'DELETE' ? 204 : 200, headers: new Headers(), json: async () => ({ id, title: 'New title' }) }
    })
    const res = response()
    await handler({ method, headers: { authorization: `Bearer ${'a'.repeat(43)}` }, query: { item_id: id, user_id: 'other' }, body: { title: ' New title ' } }, res)
    assert.equal(res.code, method === 'DELETE' ? 204 : 200)
  })
}

test('invalid IDs and title updates never reach upstream', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => { throw new Error('Unexpected fetch') })
  for (const [id, body] of [['../other', { title: 'Title' }], ['12345678-1234-1234-1234-123456789abc', { title: ' ' }], ['12345678-1234-1234-1234-123456789abc', { title: 'x'.repeat(201) }], ['12345678-1234-1234-1234-123456789abc', { title: 'Title', user_id: 'other' }]]) {
    const res = response()
    await handler({ method: 'PATCH', headers: { authorization: `Bearer ${'a'.repeat(43)}` }, query: { item_id: id }, body }, res)
    assert.equal(res.code, 400)
  }
  assert.equal(fetch.mock.callCount(), 0)
})

test('all new forwards an authenticated review dismissal and rejects mixed targets', async t => {
  const id = '12345678-1234-1234-1234-123456789abc'
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.pathname, `/closet-link/reviews/${id}`)
    assert.equal(options.method, 'DELETE')
    assert.equal(options.headers.Authorization, `Bearer ${'a'.repeat(43)}`)
    return { ok: true, status: 204, headers: new Headers() }
  })
  const req = { method: 'DELETE', headers: { authorization: `Bearer ${'a'.repeat(43)}` }, query: { review_id: id } }
  const res = response()
  await handler(req, res)
  assert.equal(res.code, 204)
  for (const update of [{ method: 'PATCH' }, { query: { review_id: '../other' } }, { query: { review_id: id, item_id: id } }]) {
    const rejected = response()
    await handler({ ...req, ...update }, rejected)
    assert.equal(rejected.code, 400)
  }
  assert.equal(fetch.mock.callCount(), 1)
})

test('POST rebuilds the photos as multipart for the upload endpoint', async t => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.pathname, '/closet-link/uploads')
    assert.equal(url.search, '')
    assert.equal(options.method, 'POST')
    assert.equal(options.headers.Authorization, `Bearer ${'a'.repeat(43)}`)
    assert.equal(options.headers['Content-Type'], undefined)
    const photos = options.body.getAll('photos')
    assert.deepEqual(await Promise.all(photos.map(photo => photo.text())), ['one', 'two'])
    assert.deepEqual(photos.map(photo => photo.type), ['image/jpeg', 'image/jpeg'])
    return { ok: true, status: 202, headers: new Headers(), json: async () => ({ status: 'queued', photos: 2 }) }
  })
  const res = response()
  const photos = ['one', 'two'].map(text => Buffer.from(text).toString('base64'))
  await handler({ method: 'POST', headers: { authorization: `Bearer ${'a'.repeat(43)}` }, query: {}, body: { photos } }, res)
  assert.equal(res.code, 202)
  assert.deepEqual(res.body, { status: 'queued', photos: 2 })
})

test('POST passes upload refusals through so the page can explain them', async t => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 409, headers: new Headers() }))
  const res = response()
  await handler({ method: 'POST', headers: { authorization: `Bearer ${'a'.repeat(43)}` }, query: {}, body: { photos: ['b25l'] } }, res)
  assert.equal(res.code, 409)
})

test('malformed uploads never reach upstream', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => { throw new Error('Unexpected fetch') })
  for (const [body, query] of [
    [{ photos: [] }, {}],
    [{ photos: Array(11).fill('b25l') }, {}],
    [{ photos: ['not base64!'] }, {}],
    [{ photos: ['b25l'], user_id: 'other' }, {}],
    ['{not json', {}],
    [{ photos: ['b25l'] }, { item_id: '12345678-1234-1234-1234-123456789abc' }],
  ]) {
    const res = response()
    await handler({ method: 'POST', headers: { authorization: `Bearer ${'a'.repeat(43)}` }, query, body }, res)
    assert.equal(res.code, 400)
  }
  assert.equal(fetch.mock.callCount(), 0)
})
