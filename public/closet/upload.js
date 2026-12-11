const MAX_PHOTOS = 10
// Base64 adds a third to the payload, and Vercel limits the whole request to 4.5 MB.
const UPLOAD_BUDGET = 3_000_000
// The page does not poll for progress, which would load Central. Oro texts the
// results, and the closet list picks up new pieces on its next refresh.
const textReceipt = 'Oro is adding your pieces now. You’ll see the results in Messages.'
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

export function initClosetUpload({ token, uploadOnly, onExpire }) {
  const find = id => document.getElementById(id)
  const trigger = find('add-photos')
  const dialog = find('upload-dialog')
  const heading = find('upload-heading')
  const close = find('close-upload')
  const form = find('upload-form')
  const input = find('photo-input')
  const count = find('upload-count')
  const selection = find('upload-selection')
  const feedback = find('upload-feedback')
  const error = find('upload-error')
  const progress = find('upload-progress')
  const stack = find('upload-stack')
  const actions = find('upload-actions')
  const choose = find('choose-photos')
  const submit = find('upload-submit')
  const selected = []
  let phase = 'selection'
  let expired = false
  close.hidden = uploadOnly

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
    const working = phase === 'sending'
    form.toggleAttribute('data-empty', selecting && selected.length === 0)
    selection.hidden = !selecting || selected.length === 0
    selection.replaceChildren(...(selecting ? selected.map(selectedTile) : []))
    message(count, selecting && selected.length ? selected.length + ' of ' + MAX_PHOTOS + ' selected' : '')
    progress.hidden = !working
    actions.hidden = working
    close.disabled = phase === 'sending'
    submit.hidden = !selecting || !selected.length
    choose.disabled = selecting && selected.length === MAX_PHOTOS
    choose.classList.toggle('upload-primary', !selecting)
    find('choose-plus').toggleAttribute('hidden', !selecting)
    find('choose-another').toggleAttribute('hidden', selecting)
    find('choose-label').textContent = selecting
      ? selected.length ? 'Add photos' : 'Choose photos'
      : 'Submit another'
    if (selecting) heading.textContent = 'Add pieces'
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

  async function sendPhotos(event) {
    event.preventDefault()
    if (expired || phase !== 'selection' || !selected.length) return
    phase = 'sending'
    heading.textContent = 'Sending your photos'
    message(error)
    message(feedback, 'Preparing your photos…')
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
      const encoded = []
      for (const { file } of selected) {
        const photo = await shrink(file, budget)
        if (expired) return
        if (!photo) {
          return uploadFailed(file.name + ' is too large. Try fewer photos or a smaller JPG copy.')
        }
        encoded.push(await base64(photo))
        if (expired) return
      }
      message(feedback, 'Uploading your photos…')
      const response = await request('/api/closet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photos: encoded }),
      })
      if (expired) return
      if ([401, 403].includes(response.status)) return onExpire()
      if (response.status !== 202) return uploadFailed(uploadErrors[response.status] || 'Could not upload your photos. Try Submit again.')
      releasePhotos()
      photosReceived()
    } catch {
      if (!expired) uploadFailed('Could not upload your photos. Try Submit again.')
    }
  }

  function open() {
    if (expired || dialog.open) return
    dialog.showModal()
    heading.focus()
  }

  trigger.addEventListener('click', () => {
    if (!trigger.disabled) open()
  })
  close.addEventListener('click', () => dialog.close())
  dialog.addEventListener('cancel', event => {
    if (uploadOnly || phase === 'sending') event.preventDefault()
  })
  choose.addEventListener('click', () => input.click())
  input.addEventListener('change', () => {
    const files = [...input.files].filter(file => file.size > 0)
    input.value = ''
    if (!files.length || expired || phase === 'sending') return
    if (phase !== 'selection') {
      releasePhotos()
      phase = 'selection'
    }
    const available = MAX_PHOTOS - selected.length
    selected.push(...files.slice(0, available).map(file => ({ file, url: URL.createObjectURL(file) })))
    message(feedback)
    message(error, files.length > available ? 'You can submit up to ' + MAX_PHOTOS + ' photos at a time.' : '')
    render()
    if (!submit.hidden) submit.focus()
  })
  form.addEventListener('submit', sendPhotos)
  render()

  return {
    open,
    enable() { if (!expired) trigger.disabled = false },
    expire() {
      expired = true
      trigger.disabled = true
      input.value = ''
      releasePhotos()
      dialog.close()
    },
  }
}
