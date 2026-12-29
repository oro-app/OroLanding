import { test, expect } from './fixtures'

test('the help page lists what oro does and is linked from the footer', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('footer a[href="/help"]')).toBeVisible()

  await page.goto('/help/', { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Everything you can text Oro.')
  for (const link of await page.locator('.help-nav a').all()) {
    await expect(page.locator(await link.getAttribute('href'))).toHaveCount(1)
  }
})
