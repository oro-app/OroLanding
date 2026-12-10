const MAX_PHOTOS = 5
// Base64 adds a third to the payload, and Vercel limits the whole request to 4.5 MB.
const UPLOAD_BUDGET = 3_000_000
const UUID = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i
const textReceipt = 'Oro will text you when your pieces are ready.'
const stages = new Map([
  ['queued', [1, 'Oro is getting started…']],
  ['detecting', [1, 'Finding the garments in your photos…']],
  ['isolating', [2, 'Separating each piece from the background…']],
  ['saving', [3, 'Adding the pieces to your closet…']],
])
const uploadErrors = {
  400: 'One of these photos couldn’t be read. Try a JPG or PNG copy.',
  409: 'Oro is still adding your last photos. Try again in a moment.',
  413: 'These photos are too large. Try fewer at a time.',
  429: 'Please wait a couple of minutes before adding more photos.',
}

async function shrink(file, budget) {
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    // Central can read HEIC when the browser cannot decode it for resizing.
    return file.size <= budget ? file : null
  }
  const canvas = document.createElement('canvas')
  try {
    for (const edge of [2048, 1600, 1280, 1024, 800]) {
      const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height))
      canvas.width = Math.max(1, Math.round(bitmap.width * scale))
      canvas.height = Math.max(1, Math.round(bitmap.height * scale))
      const context = canvas.getContext('2d', { alpha: false })
      // JPEG cannot keep transparency, so give transparent uploads a white background.
      context.fillStyle = '#fff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.82))
      if (blob && blob.size <= budget) return blob
    }
    return null
  } finally {
    bitmap.close()
    canvas.width = canvas.height = 0
  }
}

function base64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',', 2)[1])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

function imageWithFallback(src, alt, fallbackText) {
  const image = document.createElement('img')
  image.alt = alt
  image.referrerPolicy = 'no-referrer'
  const fallback = document.createElement('span')
  fallback.textContent = fallbackText
  fallback.hidden = Boolean(src)
  image.hidden = !src
  image.addEventListener('error', () => {
    image.hidden = true
    fallback.hidden = false
  }, { once: true })
  if (src) image.src = src
  return [image, fallback]
}

export function initClosetUpload({ token, onExpire, onComplete }) {
  const find = id => document.getElementById(id)
  const trigger = find('add-photos')
  const dialog = find('upload-dialog')
  const heading = find('upload-heading')
  const close = find('close-upload')
  const form = find('upload-form')
  const input = find('photo-input')
  const selection = find('upload-selection')
  const feedback = find('upload-feedback')
  const error = find('upload-error')
  const progress = find('upload-progress')
  const stack = find('upload-stack')
  const steps = [...find('upload-steps').children]
  const results = find('upload-results')
  const actions = find('upload-actions')
  const choose = find('choose-photos')
  const submit = find('upload-submit')
  const check = find('upload-check')
  const selected = []
  let phase = 'selection'
  let uploadId = null
  let expired = false

  function message(element, text = '') {
    if (element.textContent !== text) element.textContent = text
    element.hidden = !text
  }

  function releasePhotos() {
    for (const { url } of selected) URL.revokeObjectURL(url)
    selected.length = 0
    stack.replaceChildren()
    selection.replaceChildren()
  }

  function selectedTile(photo, index) {
    const tile = document.createElement('li')
    tile.className = 'upload-tile'
    const remove = document.createElement('button')
    remove.type = 'button'
    remove.className = 'upload-remove'
    remove.textContent = '×'
    remove.setAttribute('aria-label', 'Remove photo ' + (index + 1))
    remove.addEventListener('click', () => {
      selected.splice(index, 1)
      URL.revokeObjectURL(photo.url)
      message(error)
      render()
      choose.focus()
    })
    tile.append(...imageWithFallback(photo.url, photo.file.name, photo.file.name), remove)
    return tile
  }

  function render() {
    const selecting = phase === 'selection'
    const working = phase === 'sending' || phase === 'tracking'
    form.toggleAttribute('data-empty', selecting && selected.length === 0)
    selection.hidden = !selecting || selected.length === 0
    selection.replaceChildren(...(selecting ? selected.map(selectedTile) : []))
    progress.hidden = !working
    actions.hidden = working
    results.hidden = phase !== 'complete' || !results.childElementCount
    close.disabled = phase === 'sending'
    submit.hidden = !selecting || !selected.length
    check.hidden = phase !== 'received' || !uploadId
    choose.classList.toggle('upload-primary', !selecting)
    find('choose-plus').toggleAttribute('hidden', !selecting)
    find('choose-another').toggleAttribute('hidden', selecting)
    find('choose-label').textContent = selecting
      ? selected.length ? 'Add photos' : 'Choose photos'
      : 'Submit another'
    if (selecting) heading.textContent = 'Add pieces'
  }

  function setProgress(step, label) {
    steps.forEach((element, index) => {
      element.toggleAttribute('data-done', index < step)
      if (index === step) element.setAttribute('aria-current', 'step')
      else element.removeAttribute('aria-current')
    })
    message(feedback, label)
  }

  function photosReceived() {
    phase = 'received'
    heading.textContent = 'Photos received'
    message(feedback, textReceipt)
    render()
    if (dialog.open) heading.focus()
  }

  function uploadFailed(text) {
    phase = 'selection'
    message(feedback)
    message(error, text)
    render()
    if (dialog.open) submit.focus()
  }

  function request(path, options) {
    return fetch(path, {
      ...options,
      headers: { Authorization: 'Bearer ' + token, ...options?.headers },
      credentials: 'omit', redirect: 'error', cache: 'no-store',
      signal: AbortSignal.timeout(30000),
    })
  }

  function showResults(data) {
    results.replaceChildren(...data.items.map(item => {
      const result = document.createElement('li')
      result.className = 'upload-result'
      const tile = document.createElement('div')
      tile.className = 'upload-tile'
      const name = item.name || 'Clothing item'
      const image = /^https:\/\//i.test(item.image) ? item.image : null
      tile.append(...imageWithFallback(image, '', 'Photo unavailable'))
      result.append(tile, name)
      return result
    }))
    const count = data.items.length
    const summary = []
    if (count) summary.push(count === 1 ? '1 piece added' : count + ' pieces added')
    if (data.recognized > 0) summary.push(data.recognized + ' already in your closet')
    if (data.failed_photos > 0) {
      summary.push(data.failed_photos === 1 ? '1 photo couldn’t be processed' : data.failed_photos + ' photos couldn’t be processed')
    }
    uploadId = null
    phase = 'complete'
    heading.textContent = count ? 'Added to your closet' : 'No new pieces added'
    message(feedback, summary.join(' · ') || 'Try a photo that shows the clothes clearly.')
    releasePhotos()
    render()
    if (dialog.open) heading.focus()
    onComplete()
  }

  async function trackUpload() {
    phase = 'tracking'
    heading.textContent = 'Digitizing your pieces'
    setProgress(...stages.get('queued'))
    render()
    const deadline = Date.now() + 180_000
    try {
      while (!expired && Date.now() < deadline) {
        const response = await request('/api/closet?upload_id=' + uploadId)
        if (expired) return
        if ([401, 403].includes(response.status)) return onExpire()
        if (!response.ok) {
          if (response.status === 404) uploadId = null
          break
        }
        const data = await response.json()
        if (expired) return
        if (data.status === 'complete' && Array.isArray(data.items)) return showResults(data)
        if (data.status === 'failed') {
          uploadId = null
          return uploadFailed('Oro couldn’t add these photos. You can try again.')
        }
        const stage = stages.get(data.status)
        if (!stage) break
        setProgress(...stage)
        await new Promise(resolve => setTimeout(resolve, 2500))
      }
    } catch {
      if (expired) return
    }
    if (!expired) photosReceived()
  }

  async function sendPhotos(event) {
    event.preventDefault()
    if (expired || phase !== 'selection' || !selected.length) return
    phase = 'sending'
    heading.textContent = 'Sending your photos'
    message(error)
    setProgress(0, 'Preparing your photos…')
    stack.replaceChildren(...selected.slice(0, 3).map(({ url }) => {
      const card = document.createElement('div')
      card.className = 'upload-scan-card'
      const image = document.createElement('img')
      image.alt = ''
      image.addEventListener('error', () => { image.hidden = true }, { once: true })
      image.src = url
      card.append(image)
      return card
    }))
    render()
    try {
      const budget = Math.floor(UPLOAD_BUDGET / selected.length)
      const photos = await Promise.all(selected.map(({ file }) => shrink(file, budget)))
      if (expired) return
      if (photos.includes(null)) return uploadFailed('A photo exceeds the upload limit. Try fewer photos or a smaller JPG copy.')
      setProgress(0, 'Uploading your photos…')
      const encoded = await Promise.all(photos.map(base64))
      if (expired) return
      const response = await request('/api/closet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photos: encoded }),
      })
      if (expired) return
      if ([401, 403].includes(response.status)) return onExpire()
      if (response.status !== 202) return uploadFailed(uploadErrors[response.status] || 'Could not upload your photos. Try Submit again.')
      const receipt = await response.json().catch(() => null)
      if (expired) return
      if (typeof receipt?.upload_id === 'string' && UUID.test(receipt.upload_id)) {
        uploadId = receipt.upload_id
        return trackUpload()
      }
      releasePhotos()
      photosReceived()
    } catch {
      if (!expired) uploadFailed('Could not upload your photos. Try Submit again.')
    }
  }

  trigger.addEventListener('click', () => {
    if (expired || trigger.disabled) return
    dialog.showModal()
    heading.focus()
  })
  close.addEventListener('click', () => dialog.close())
  dialog.addEventListener('cancel', event => {
    if (phase === 'sending') event.preventDefault()
  })
  choose.addEventListener('click', () => input.click())
  check.addEventListener('click', () => {
    if (!expired && phase === 'received' && uploadId) trackUpload()
  })
  input.addEventListener('change', () => {
    const files = [...input.files].filter(file => file.size > 0)
    input.value = ''
    if (!files.length || expired || phase === 'sending' || phase === 'tracking') return
    if (phase !== 'selection') {
      releasePhotos()
      results.replaceChildren()
      uploadId = null
      phase = 'selection'
    }
    const available = MAX_PHOTOS - selected.length
    selected.push(...files.slice(0, available).map(file => ({ file, url: URL.createObjectURL(file) })))
    message(feedback)
    message(error, files.length > available ? 'You can submit up to 5 photos at a time.' : '')
    render()
    if (!submit.hidden) submit.focus()
  })
  form.addEventListener('submit', sendPhotos)
  render()

  return {
    enable() { if (!expired) trigger.disabled = false },
    expire() {
      expired = true
      trigger.disabled = true
      input.value = ''
      releasePhotos()
      results.replaceChildren()
      dialog.close()
    },
  }
}
