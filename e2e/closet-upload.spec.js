import { expect, test } from './fixtures.js'

const batchId = 'a2d238f2-86ff-4ffd-a74a-865fa03bfa5b'
const pieceId = 'ed85905e-5026-4f93-92d8-22248ba04945'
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

for (const tracked of [true, false]) {
  test(tracked ? 'mobile closet upload reveals saved batch pieces' : 'mobile closet upload accepts an older Central receipt', async ({ page }) => {
    const submissions = []
    let polls = 0
    await page.route('https://images.example/jacket.png', route => route.fulfill({ contentType: 'image/png', body: png }))
    await page.route(/\/api\/closet(?:\?.*)?$/, async route => {
      const request = route.request()
      if (request.method() === 'POST') {
        submissions.push(request.postDataJSON().photos.length)
        const receipt = { status: 'queued' }
        if (tracked) receipt.upload_id = batchId
        return route.fulfill({ status: 202, json: receipt })
      }
      if (new URL(request.url()).searchParams.has('upload_id')) {
        expect(new URL(request.url()).searchParams.get('upload_id')).toBe(batchId)
        polls += 1
        const json = polls === 1 ? { status: 'saving' } : {
          status: 'complete',
          items: [{ id: pieceId, name: 'Jacket', image: 'https://images.example/jacket.png' }],
        }
        return route.fulfill({ json })
      }
      return route.fulfill({ json: { items: [], expires_at: Math.floor(Date.now() / 1000) + 3600 } })
    })
    await page.goto('/closet/index.html#t=' + token)
    await page.getByRole('button', { name: 'Add pieces' }).click()
    await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
    const upload = page.getByRole('dialog', { name: 'Add pieces' })
    await expect(upload.getByRole('button', { name: 'Choose photos' })).toBeVisible()
    await upload.locator('input[type=file]').setInputFiles(Array.from({ length: 6 }, (_, index) => sample(index)))
    await expect(upload.getByRole('listitem')).toHaveCount(5)
    await expect(upload.getByRole('alert')).toHaveText('You can submit up to 5 photos at a time.')
    await upload.getByRole('button', { name: 'Remove photo 1' }).click()
    expect(submissions).toEqual([])
    await upload.getByRole('button', { name: 'Submit', exact: true }).click()
    if (tracked) {
      await expect(page.getByRole('heading', { name: 'Digitizing your pieces' })).toBeVisible()
      await expect(page.getByRole('list', { name: 'Digitized garments' })).toContainText('Jacket')
    } else {
      await expect(page.getByRole('heading', { name: 'Photos received' })).toBeVisible()
      await expect(page.getByText('Oro will text you when your pieces are ready.')).toBeVisible()
      expect(polls).toBe(0)
    }
    expect(submissions).toEqual([4])
    await expect(page.getByRole('button', { name: 'Submit another' })).toBeVisible()
    await page.getByRole('button', { name: 'Close upload' }).click()
    await expect(page.getByRole('searchbox')).toBeVisible()
  })
}
