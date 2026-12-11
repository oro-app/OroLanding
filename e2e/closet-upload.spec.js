import { expect, test } from './fixtures.js'

const batchId = 'a2d238f2-86ff-4ffd-a74a-865fa03bfa5b'
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aSu4AAAAASUVORK5CYII=', 'base64')
const token = 'a'.repeat(43)
const sample = number => ({ name: 'photo-' + number + '.png', mimeType: 'image/png', buffer: png })

test.use({ viewport: { width: 390, height: 844 } })

test('a visit without a private link shows the closet intro and text shortcut', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  let closetRequests = 0
  await page.route('**/api/closet', route => {
    closetRequests += 1
    return route.abort()
  })
  await page.goto('/closet/index.html')
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(255, 249, 237)')
  await expect(page.getByRole('heading', { name: 'Add clothes to your closet' })).toBeVisible()
  await expect(page.getByText('Text Oro for a private upload link. Pick photos from your camera roll, and Oro will turn them into your digital closet.', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Text Oro', exact: true })).toHaveAttribute('href', /^sms:\+14155137211[?&]body=Can%20you%20send/)
  await expect(page.getByRole('img', { name: 'QR code to open a text to Oro' })).toBeVisible()
  await expect(page.getByRole('searchbox')).toHaveCount(0)
  expect(closetRequests).toBe(0)
})

test('an unavailable private link shows how to request a fresh one', async ({ page }) => {
  await page.route('**/api/closet', route => route.fulfill({ status: 401, json: {} }))
  await page.goto('/closet/index.html#t=' + token)
  await expect(page.getByRole('heading', { name: 'This closet link is unavailable' })).toBeVisible()
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(255, 249, 237)')
  await expect(page.getByRole('link', { name: 'Get a new link' })).toBeVisible()
  await expect(page.getByRole('searchbox')).toHaveCount(0)
})

test('the mobile upload link opens directly to the picker and hands off to Messages', async ({ page }) => {
  const submissions = []
  let reads = 0
  await page.route(/\/api\/closet(?:\?.*)?$/, async route => {
    const request = route.request()
    if (request.method() === 'POST') {
      expect(request.headers().authorization).toBe('Bearer ' + token)
      submissions.push(request.postDataJSON().photos.length)
      return route.fulfill({ status: 202, json: { status: 'queued', upload_id: batchId } })
    }
    expect(new URL(request.url()).searchParams.has('upload_id')).toBe(false)
    reads += 1
    return route.fulfill({ json: { items: [], expires_at: Math.floor(Date.now() / 1000) + 3600 } })
  })
  await page.goto('/closet/index.html#t=' + token + '&upload=1')
  await expect(page.getByRole('searchbox')).toHaveCount(0)
  const upload = page.getByRole('dialog', { name: 'Add pieces' })
  const [picker] = await Promise.all([
    page.waitForEvent('filechooser'),
    upload.getByRole('button', { name: 'Choose photos' }).click(),
  ])
  expect(picker.isMultiple()).toBe(true)
  await picker.setFiles(Array.from({ length: 11 }, (_, index) => sample(index)))
  await expect(upload.getByRole('listitem')).toHaveCount(10)
  await expect(upload.getByRole('alert')).toHaveText('You can submit up to 10 photos at a time.')
  await upload.getByRole('button', { name: 'Remove photo 1', exact: true }).click()
  await expect(upload.getByText('9 of 10 selected')).toBeVisible()
  await upload.locator('input[type=file]').setInputFiles(sample(12))
  await expect(upload.getByText('10 of 10 selected')).toBeVisible()
  expect(submissions).toEqual([])
  await upload.getByRole('button', { name: 'Submit', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Photos received' })).toBeVisible()
  await expect(page.getByText('Oro is adding your pieces now. You’ll see the results in Messages.')).toBeVisible()
  const [nextPicker] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: 'Submit another' }).click(),
  ])
  await nextPicker.setFiles(sample(13))
  await page.getByRole('button', { name: 'Submit', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Photos received' })).toBeVisible()
  expect(submissions).toEqual([10, 1])
  expect(reads).toBe(0)
})

test('an expired upload link offers a fresh link from Oro', async ({ page }) => {
  await page.route('**/api/closet', route => route.fulfill({ status: 401, json: {} }))
  await page.goto('/closet/index.html#t=' + token + '&upload=1')
  await page.locator('input[type=file]').setInputFiles(sample(1))
  await page.getByRole('button', { name: 'Submit', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Get a new link' })).toBeVisible()
})

test('the closet reloads only on open, on return to the tab, or from Reload after its cooldown', async ({ page }) => {
  await page.clock.install()
  let reads = 0
  await page.route(/\/api\/closet(?:\?.*)?$/, route => {
    reads += 1
    return route.fulfill({ json: { items: [], expires_at: Math.floor(Date.now() / 1000) + 3600 } })
  })
  await page.goto('/closet/index.html#t=' + token)
  const reload = page.getByRole('button', { name: 'Reload closet' })
  await expect(page.getByRole('searchbox')).toBeVisible()
  await page.getByRole('button', { name: 'Add pieces' }).click()
  await expect(page.getByRole('button', { name: 'Choose photos' })).toBeVisible()
  await page.getByRole('button', { name: 'Close upload' }).click()
  await expect.poll(() => reads).toBe(1)
  await expect(reload).toBeDisabled()

  // No timer refresh any more, and coming back inside the cooldown does nothing.
  await page.clock.runFor(9_000)
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  expect(reads).toBe(1)
  await expect(reload).toBeDisabled()

  await page.clock.runFor(1_000)
  await expect(reload).toBeEnabled()
  await reload.click()
  await expect.poll(() => reads).toBe(2)
  await expect(reload).toBeDisabled()

  await page.clock.runFor(60_000)
  expect(reads).toBe(2)
})
