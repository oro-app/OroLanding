import { deploymentOnly, test, expect } from './fixtures'

test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148' })

test('creator links tag the visit and keep the normal Messages draft', async ({ page }) => {
  deploymentOnly()
  const hero = page.locator('.halo-cta--hero')
  await page.goto('/')
  await expect(hero).toHaveAttribute('href', /^sms:\+14155137211&body=/)
  const normalLink = await hero.getAttribute('href')
  expect(decodeURIComponent(normalLink.split('body=')[1])).toBe("hey oro, let's get started!")

  for (const creator of ['mikayla', 'rehan', 'rohan']) {
    for (const suffix of ['', '/']) {
      await page.goto('/r/' + creator + suffix)
      const url = new URL(page.url())
      expect(url.pathname).toBe('/')
      expect(url.searchParams.get('utm_source')).toBe(creator)
      expect(url.searchParams.get('utm_medium')).toBe('creator')
      expect(url.searchParams.get('utm_campaign')).toBe('creator_pilot')
      await expect(hero).toHaveAttribute('href', normalLink)
    }
  }
})
