// Photos arrive as base64 JSON, already shrunk by the page, because Vercel
// rejects request bodies over 4.5 MB. The backend takes multipart.
const MAX_PHOTOS = 10
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/
const UUID = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i

function uploadForm(data) {
  if (typeof data === 'string') {
    try { data = JSON.parse(data) } catch { return null }
  }
  const photos = data?.photos
  if (!Array.isArray(photos) || photos.length < 1 || photos.length > MAX_PHOTOS
    || Object.keys(data).some(key => key !== 'photos')
    || photos.some(photo => typeof photo !== 'string' || !BASE64.test(photo))) return null
  const form = new FormData()
  photos.forEach((photo, index) => {
    form.append('photos', new Blob([Buffer.from(photo, 'base64')], { type: 'image/jpeg' }), `photo-${index + 1}.jpg`)
  })
  return form
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Referrer-Policy', 'no-referrer')
  if (!['GET', 'POST', 'PATCH', 'DELETE'].includes(req.method)) {
    res.setHeader('Allow', 'GET, POST, PATCH, DELETE')
    return res.status(405).json({ error: 'Method not allowed' })
  }
  const authorization = req.headers.authorization
  if (typeof authorization !== 'string' || !/^Bearer [A-Za-z0-9_-]{43}$/.test(authorization)) {
    return res.status(401).json({ error: 'Closet link unavailable or expired' })
  }
  let body
  let path = '/closet-link'
  if (req.method === 'POST') {
    if (Object.keys(req.query || {}).length) return res.status(400).json({ error: 'Invalid upload' })
    body = uploadForm(req.body)
    if (!body) return res.status(400).json({ error: `Add 1 to ${MAX_PHOTOS} photos` })
    path += '/uploads'
  } else if (req.method === 'GET' && req.query?.upload_id !== undefined) {
    const id = req.query.upload_id
    if (typeof id !== 'string' || !UUID.test(id) || Object.keys(req.query).length !== 1) {
      return res.status(400).json({ error: 'Invalid upload' })
    }
    path += `/uploads/${id}`
  } else if (req.method !== 'GET') {
    const review = req.query?.review_id !== undefined
    if (review && (req.method !== 'DELETE' || req.query?.item_id !== undefined)) return res.status(400).json({ error: 'Invalid review' })
    const id = review ? req.query.review_id : req.query?.item_id
    if (typeof id !== 'string' || !UUID.test(id)) {
      return res.status(400).json({ error: 'Invalid item' })
    }
    path += `/${review ? 'reviews' : 'items'}/${id}`
    if (req.method === 'PATCH') {
      let data = req.body
      if (typeof data === 'string') {
        try { data = JSON.parse(data) } catch { return res.status(400).json({ error: 'Invalid title' }) }
      }
      if (!data || typeof data.title !== 'string' || !data.title.trim() || data.title.trim().length > 200
        || Object.keys(data).some(key => key !== 'title')) {
        return res.status(400).json({ error: 'Enter a title of 1 to 200 characters' })
      }
      body = JSON.stringify({ title: data.title.trim() })
    }
  }
  try {
    const base = new URL(process.env.ORO_API_URL || 'https://api.buildingoro.ca')
    if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash) throw new Error()
    const upstream = await fetch(new URL(path, base), {
      method: req.method, body,
      // fetch sets the multipart boundary itself for FormData.
      headers: { Authorization: authorization, ...(typeof body === 'string' ? { 'Content-Type': 'application/json' } : {}) }, redirect: 'error',
      signal: AbortSignal.timeout(20000), cache: 'no-store',
    })
    if (upstream.headers.has('Retry-After')) res.setHeader('Retry-After', upstream.headers.get('Retry-After'))
    if (!upstream.ok) return res.status(upstream.status).json({ error: 'Closet unavailable' })
    if (upstream.status === 204) return res.status(204).end()
    return res.status(upstream.status).json(await upstream.json())
  } catch {
    return res.status(503).json({ error: 'Closet unavailable' })
  }
}
