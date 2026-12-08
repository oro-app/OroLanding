import { createRequire } from 'node:module'
import QRCode from 'qrcode'
import { test, expect } from './fixtures'

const { PNG } = createRequire(import.meta.resolve('qrcode'))('pngjs')
const imagePixels = (dataUrl) => PNG.sync.read(Buffer.from(dataUrl.split(',')[1], 'base64')).data

const creators = ['mikayla', 'rehan', 'rohan']
const number = '+14155137211'
const greeting = "hey oro, let's get started!"
const starterText = (creator) => `${greeting} ref ${creator.toUpperCase()}`

test.describe('creator text signup on iPhone', () => {
  test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148' })

  for (const creator of creators) {
    test(`${creator} referral travels in every signup CTA and the copy fallback`, async ({ page }) => {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', {
          value: { writeText: async (text) => { window.copiedStarterText = text } },
        })
      })

      await page.goto(`/r/${creator}`)
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,follow')
      const href = `sms:${number}&body=${encodeURIComponent(starterText(creator))}`
      for (const place of ['header', 'hero', 'floating', 'closer']) {
        await expect(page.locator(`.halo-cta--${place}`)).toHaveAttribute('href', href)
      }
      await page.getByText('can’t open messages?', { exact: true }).click()
      await expect(page.getByText(starterText(creator), { exact: true })).toBeVisible()
      await page.getByRole('button', { name: 'copy starter text' }).click()
      await expect(page.getByRole('status')).toHaveText('copied')
      expect(await page.evaluate(() => window.copiedStarterText)).toBe(starterText(creator))
    })
  }
})

test('desktop QR carries the referrer to the scanning phone', async ({ page, baseURL }) => {
  await page.goto('/r/rehan?utm_medium=creator')
  await page.locator('.halo-cta--hero').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  const expectedQr = await QRCode.toDataURL(new URL('/r/rehan', baseURL).href, {
    color: { dark: '#0B0B0B', light: '#FFFDF8' },
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 360,
  })
  const qr = dialog.getByRole('img', { name: 'QR code to start a text with oro' })
  await expect(qr).toBeVisible()
  expect(imagePixels(await qr.getAttribute('src')).equals(imagePixels(expectedQr))).toBe(true)
  await expect(dialog.locator('a[href^="sms:"]')).toHaveAttribute('href', new RegExp(encodeURIComponent(starterText('rehan')) + '$'))
})

test('ordinary and unknown referral URLs start a normal text', async ({ page }) => {
  for (const path of ['/?ref=mikayla', '/r/unknown']) {
    await page.goto(path)
    const href = await page.locator('.halo-cta--hero').getAttribute('href')
    expect(decodeURIComponent(href.split('body=')[1])).toBe(greeting)
    await expect(page.getByText('can’t open messages?', { exact: true })).toHaveCount(0)
  }
})
