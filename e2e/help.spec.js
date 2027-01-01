import { test, expect } from './fixtures'

test('the help page lists what oro does and is linked from the footer', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('footer a[href="/help"]')).toBeVisible()

  await page.goto('/help/', { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What should I text Oro?')
  const basics = page.locator('.help-category').filter({ has: page.getByRole('heading', { level: 2, name: 'The basics' }) })
  await expect(basics.getByRole('heading', { level: 3 })).toHaveText(['Manage closet', 'Get outfit ideas'])
  for (const link of await page.locator('.help-nav a').all()) {
    await expect(link).toHaveCSS('text-decoration-line', 'underline')
    await expect(page.locator(await link.getAttribute('href'))).toHaveCount(1)
  }
})

test('mobile readers can jump to a topic and explore another conversation', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/help/')
  await page.locator('#contents').getByText('Get outfit ideas').click()
  await expect(page.locator('#outfits')).toBeInViewport()
  await expect(page.getByText('What should I wear to dinner tonight?')).toBeVisible()
  await expect(page.getByText('Compare outfits', { exact: true })).toBeHidden()
  await page.locator('#outfits').getByText('More examples').click()
  await page.getByText('Compare outfits', { exact: true }).click()
  await expect(page.getByText('Give me 3 fits for the office')).toBeVisible()
  await expect(page.locator('.help-section a[href="#contents"]')).toHaveCount(0)
})
