import { initClosetUpload } from './upload.js'

const link = new URLSearchParams(location.hash.slice(1))
const token = link.get('t') || ''
const uploadOnly = link.get('upload') === '1'
const intro = document.querySelector('#closet-intro')
const closet = document.querySelector('#closet-content')
const textLink = document.querySelector('#closet-text-link')
if (/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)) {
  textLink.href = textLink.getAttribute('href').replace('?body=', '&body=')
}
const grid = document.querySelector('#grid')
const status = document.querySelector('#status')
const search = document.querySelector('#search')
const reload = document.querySelector('#reload')
// The page only loads when opened, when the user comes back to it, or when they
// press Reload, and never more than once per cooldown. Central enforces its own
// read limit; this keeps honest pages well inside it.
const RELOAD_COOLDOWN_MS = 10_000
let lastLoadAt = 0
let reloadTimer
let category = ''
const dialog = document.querySelector('#item-dialog')
let selectedItem
let mutating = false
let revision = 0
let opener
let items = []
let duplicateReviews = []
let expiresAt = 0
let expired = false
let loading = false
let expiryTimer

function expire() {
  expired = true
  items = []
  duplicateReviews = []
  document.querySelector('#reviews').replaceChildren()
  document.querySelector('#duplicate-reviews').hidden = true
  grid.replaceChildren()
  dialog.close()
  selectedItem = null
  document.querySelector('#item-photo').replaceChildren()
  document.querySelector('#item-details').replaceChildren()
  document.querySelector('#item-heading').textContent = ''
  document.querySelector('#item-title').value = ''
  search.disabled = true
  clearTimeout(reloadTimer)
  reload.disabled = true
  uploadFlow.expire()
  document.querySelector('#categories').replaceChildren()
  closet.hidden = true
  intro.hidden = false
  const heading = document.querySelector('#closet-intro-heading')
  heading.textContent = 'This closet link is unavailable'
  document.querySelector('#closet-intro-copy').textContent = 'Text Oro for a fresh link to open your closet or add photos.'
  textLink.textContent = 'Get a new link'
  heading.focus()
}

function render() {
  if (expired) return
  renderReviews()
  const query = search.value.trim().toLowerCase()
  const visible = items.filter(item => (!category || item.category === category)
    && [item.title, item.description, item.subtype, item.category, item.color, item.material, ...(item.aesthetic_tags || [])]
      .join(' ').toLowerCase().includes(query))
  grid.replaceChildren()
  const message = items.length ? `${visible.length === items.length ? items.length : `${visible.length} of ${items.length}`} items`
    : 'Add a photo here, or text one to oro, to add your first piece.'
  if (status.textContent !== message) status.textContent = message
  for (const button of document.querySelectorAll('#categories button')) {
    button.setAttribute('aria-pressed', String(button.value === category))
  }
  for (const item of visible) {
    const card = document.createElement('article')
    card.className = 'card'
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.id = item.id
    button.setAttribute('aria-label', `View ${itemTitle(item)}`)
    button.addEventListener('click', () => openItem(item, button))
    const title = document.createElement('h2')
    title.textContent = itemTitle(item)
    button.append(itemPhoto(item), title)
    card.append(button)
    grid.append(card)
  }
}

function renderReviews() {
  const container = document.querySelector('#reviews')
  const byId = new Map(items.map(item => [item.id, item]))
  duplicateReviews = duplicateReviews.map(review => ({ ...review,
    pairs: review.pairs.filter(pair => pair.every(id => byId.has(id))),
  })).filter(review => review.pairs.length)
  container.replaceChildren()
  document.querySelector('#duplicate-reviews').hidden = !duplicateReviews.length
  duplicateReviews.forEach((review, index) => {
    const group = document.createElement('section')
    group.className = 'duplicate-review'
    const header = document.createElement('header')
    const title = document.createElement('h3')
    title.textContent = `Upload ${index + 1}`
    const keep = document.createElement('button')
    keep.type = 'button'
    keep.textContent = 'All new'
    keep.addEventListener('click', () => dismissReview(review.id, keep))
    header.append(title, keep)
    group.append(header)
    const pairs = document.createElement('div')
    pairs.className = 'review-pairs'
    for (const pair of review.pairs) {
      const comparison = document.createElement('div')
      comparison.className = 'review-pair'
      for (const id of pair) {
        const item = byId.get(id)
        const card = document.createElement('article')
        const name = document.createElement('p')
        name.textContent = itemTitle(item)
        const remove = document.createElement('button')
        remove.type = 'button'
        remove.textContent = 'Delete'
        remove.setAttribute('aria-label', `Delete ${itemTitle(item)}`)
        remove.addEventListener('click', () => {
          openItem(item, remove)
          if (selectedItem === item && dialog.open) document.querySelector('#delete-item').click()
        })
        card.append(itemPhoto(item), name, remove)
        comparison.append(card)
      }
      pairs.append(comparison)
    }
    group.append(pairs)
    container.append(group)
  })
}

async function dismissReview(id, button) {
  if (expired || mutating) return
  if (Date.now() >= expiresAt) return expire()
  mutating = true
  revision++
  button.disabled = true
  try {
    const response = await fetch(`/api/closet?review_id=${encodeURIComponent(id)}`, {
      method: 'DELETE', headers: { Authorization: `Bearer ${token}` },
      credentials: 'omit', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(20000),
    })
    if (expired) return
    if ([401, 403].includes(response.status)) return expire()
    if (!response.ok) throw new Error()
    duplicateReviews = duplicateReviews.filter(review => review.id !== id)
    render()
    status.textContent = 'All pieces kept. Review dismissed.'
    document.querySelector('h1').focus()
  } catch {
    if (!expired) status.textContent = 'Could not dismiss this review. Please try again.'
  } finally {
    mutating = false
    button.disabled = false
  }
}

function categories() {
  const container = document.querySelector('#categories')
  const names = [...new Set(items.map(item => item.category).filter(Boolean))].sort()
  if (!names.includes(category)) category = ''
  if (JSON.stringify(names) === container.dataset.names) return
  container.dataset.names = JSON.stringify(names)
  container.replaceChildren()
  for (const name of names) {
    const button = document.createElement('button')
    button.type = 'button'
    button.value = name
    button.textContent = name
    button.addEventListener('click', () => {
      category = category === name ? '' : name
      render()
    })
    container.append(button)
  }
}

function startCooldown() {
  lastLoadAt = Date.now()
  reload.disabled = true
  clearTimeout(reloadTimer)
  reloadTimer = setTimeout(() => { if (!expired) reload.disabled = false }, RELOAD_COOLDOWN_MS)
}

function refresh() {
  if (Date.now() - lastLoadAt >= RELOAD_COOLDOWN_MS) load()
}

async function load() {
  if (expired || loading || mutating || dialog.open) return
  if (expiresAt && Date.now() >= expiresAt) return expire()
  loading = true
  startCooldown()
  const loadedRevision = revision
  try {
    const response = await fetch('/api/closet', {
      headers: { Authorization: `Bearer ${token}` }, cache: 'no-store',
      credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(20000),
    })
    if ([401, 403, 404].includes(response.status)) return expire()
    if (response.status === 429) {
      status.textContent = 'Please wait a moment, then press Reload.'
      return
    }
    if (!response.ok) throw new Error()
    const data = await response.json()
    if (expired || loadedRevision !== revision || dialog.open) return
    expiresAt = data.expires_at * 1000
    if (!Number.isFinite(expiresAt) || Date.now() >= expiresAt) return expire()
    items = data.items
    duplicateReviews = data.duplicate_reviews || []
    clearTimeout(expiryTimer)
    expiryTimer = setTimeout(expire, Math.max(0, expiresAt - Date.now()))
    uploadFlow.enable()
    categories()
    render()
  } catch {
    if (!expired) status.textContent = 'Could not load your closet. Press Reload to try again.'
  } finally {
    loading = false
  }
}

function itemTitle(item) {
  return item.title || [item.color, item.subtype || item.category].filter(Boolean).join(' ') || 'Clothing item'
}

function itemPhoto(item) {
  const photo = document.createElement('div')
  photo.className = 'photo'
  photo.textContent = 'No photo yet'
  if (item.image && /^https:\/\//.test(item.image)) {
    const img = document.createElement('img')
    img.src = item.image
    img.alt = item.description || itemTitle(item)
    img.loading = 'lazy'
    img.referrerPolicy = 'no-referrer'
    img.onerror = () => { photo.textContent = 'Photo unavailable' }
    photo.replaceChildren(img)
  }
  return photo
}

function openItem(item, button) {
  if (expired) return
  if (Date.now() >= expiresAt) return expire()
  if (mutating) {
    status.textContent = 'Please wait for your change to finish saving.'
    return
  }
  selectedItem = item
  opener = button
  document.querySelector('#item-title-display').hidden = false
  document.querySelector('#edit-item').hidden = true
  document.querySelector('#item-photo').replaceChildren(itemPhoto(item))
  document.querySelector('#item-heading').textContent = itemTitle(item)
  document.querySelector('#item-title').value = itemTitle(item)
  document.querySelector('#item-title').setCustomValidity('')
  document.querySelector('#item-status').textContent = ''
  document.querySelector('#delete-item').hidden = false
  document.querySelector('#confirm-delete').hidden = true
  const details = document.querySelector('#item-details')
  details.replaceChildren()
  for (const [label, value] of [['Description', item.description], ['Category', item.category], ['Color', item.color], ['Material', item.material], ['Fit', item.fit]]) {
    if (!value) continue
    const section = document.createElement('div')
    if (label === 'Description' || label === 'Category') section.className = 'full-width'
    const term = document.createElement('dt')
    const description = document.createElement('dd')
    term.textContent = label
    description.textContent = value
    if (label === 'Color') {
      const swatch = document.createElement('span')
      swatch.className = 'color-swatch'
      swatch.setAttribute('role', 'img')
      swatch.setAttribute('aria-label', value)
      const name = value.toLowerCase().replace(/[\s-]/g, '')
      swatch.style.backgroundColor = ({ cream: 'ivory', burgundy: 'maroon', charcoal: 'darkslategray', nude: 'tan', camel: 'tan', blush: 'pink', denim: 'steelblue' })[name] || name
      description.replaceChildren(swatch)
      description.className = 'item-color'
    }
    section.append(term, description)
    details.append(section)
  }
  dialog.showModal()
}

document.querySelector('#close-item').addEventListener('click', () => dialog.close())
let pressedBackdrop = false
function outsideDialog(event) {
  const bounds = dialog.getBoundingClientRect()
  return event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right
    || event.clientY < bounds.top || event.clientY > bounds.bottom)
}
dialog.addEventListener('pointerdown', event => { pressedBackdrop = outsideDialog(event) })
dialog.addEventListener('click', event => {
  if (pressedBackdrop && outsideDialog(event)) dialog.close()
  pressedBackdrop = false
})
dialog.addEventListener('close', () => {
  if (expired) document.querySelector('h1').focus()
  else if (opener?.isConnected) opener.focus()
  else (Array.from(grid.querySelectorAll('button')).find(button => button.dataset.id === selectedItem?.id)
    || document.querySelector('h1')).focus()
})
document.querySelector('#delete-item').addEventListener('click', () => {
  document.querySelector('#delete-item').hidden = true
  document.querySelector('#confirm-delete').hidden = false
  document.querySelector('#confirm-delete').focus()
})
document.querySelector('#item-title').addEventListener('input', event => event.target.setCustomValidity(''))

function editTitle(editing) {
  document.querySelector('#item-title-display').hidden = editing
  document.querySelector('#edit-item').hidden = !editing
  const input = document.querySelector('#item-title')
  input.value = itemTitle(selectedItem)
  input.setCustomValidity('')
  if (editing) {
    input.focus()
    input.select()
  } else if (dialog.open) document.querySelector('#edit-title').focus()
}

document.querySelector('#edit-title').addEventListener('click', () => editTitle(true))
document.querySelector('#edit-item').addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    event.preventDefault()
    if (!mutating) editTitle(false)
  }
})
document.querySelector('#edit-item').addEventListener('submit', event => {
  event.preventDefault()
  const input = document.querySelector('#item-title')
  if (!input.value.trim()) {
    input.setCustomValidity('Enter a title.')
    input.reportValidity()
    return
  }
  mutate('PATCH', { title: input.value.trim() })
})
document.querySelector('#confirm-delete').addEventListener('click', () => mutate('DELETE'))

async function mutate(method, body) {
  if (expired || mutating) return
  if (Date.now() >= expiresAt) return expire()
  const item = selectedItem
  mutating = true
  revision++
  for (const control of dialog.querySelectorAll('button:not(#close-item), input')) control.disabled = true
  document.querySelector('#item-status').textContent = method === 'DELETE' ? 'Deleting item...' : 'Saving title...'
  try {
    const response = await fetch(`/api/closet?item_id=${encodeURIComponent(item.id)}`, {
      method, headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
      credentials: 'omit', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(20000),
    })
    if (expired) return
    if ([401, 403].includes(response.status)) return expire()
    if (response.status === 404) {
      items = items.filter(candidate => candidate.id !== item.id)
      render()
      dialog.close()
      status.textContent = 'This item is no longer available.'
      return
    }
    if (!response.ok) throw new Error()
    if (expired) return
    if (method === 'DELETE') {
      items = items.filter(candidate => candidate.id !== item.id)
      categories()
      render()
      dialog.close()
      status.textContent = 'Item deleted.'
    } else {
      const data = await response.json()
      if (expired) return
      item.title = data.title
      items = items.map(candidate => candidate.id === item.id ? { ...candidate, title: data.title } : candidate)
      render()
      if (selectedItem === item) {
        document.querySelector('#item-heading').textContent = itemTitle(item)
        document.querySelector('#item-title').value = itemTitle(item)
        document.querySelector('#item-status').textContent = 'Title saved.'
        editTitle(false)
      }
    }
  } catch {
    if (!expired) document.querySelector('#item-status').textContent = 'Could not save this change. Please try again.'
  } finally {
    mutating = false
    for (const control of dialog.querySelectorAll('button, input')) control.disabled = false
    if (dialog.open && document.querySelector('#edit-item').hidden && method === 'PATCH') {
      document.querySelector('#edit-title').focus()
    }
  }
}

const uploadFlow = initClosetUpload({ token, uploadOnly, onExpire: expire })
if (/^[A-Za-z0-9_-]{43}$/.test(token)) {
  intro.hidden = true
  if (uploadOnly) {
    uploadFlow.open()
  } else {
    closet.hidden = false
    search.addEventListener('input', render)
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refresh()
    })
    window.addEventListener('pageshow', refresh)
    reload.addEventListener('click', refresh)
    load()
  }
} else if (link.has('t')) {
  expire()
}
window.addEventListener('hashchange', () => {
  const next = new URLSearchParams(location.hash.slice(1))
  if (next.get('t') !== link.get('t') || next.get('upload') !== link.get('upload')) location.reload()
})
