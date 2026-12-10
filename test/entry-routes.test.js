import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import QRCode from 'qrcode'
import { getOroTextLink, ORO_FIRST_MESSAGE, ORO_TEXT_NUMBER } from '../src/lib/textOro.js'

const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'))

test('retired signup routes redirect to the common texting entry', () => {
  for (const source of ['/beta/:path*', '/invite', '/tester/referrals', '/getstarted', '/get-started/:path*', '/meet-oro']) {
    const rule = config.redirects.find(rule => rule.source === source)
    assert.equal(rule?.destination, '/')
    assert.equal(rule?.permanent, true)
  }
  assert.equal(config.rewrites.some(rule => /^\/(beta|invite|tester|get-started)/.test(rule.source)), false)
  assert.equal(config.rewrites.find(rule => rule.source === '/checkout')?.destination, '/checkout/index.html')
})

test('phone links contain the same greeting without invitation metadata', () => {
  for (const [agent, separator] of [['iPhone', '&'], ['Android', '?']]) {
    const link = getOroTextLink(agent, 'https://askoro.now/invite?ref=retired')
    assert.equal(link, `sms:+14155137211${separator}body=${encodeURIComponent(ORO_FIRST_MESSAGE)}`)
  }
})

test('the public closet uses the Oro number and the QR opens the same draft', async () => {
  const html = await readFile(new URL('../public/closet/index.html', import.meta.url), 'utf8')
  const link = html.match(/id="closet-text-link" href="([^"]+)"/)?.[1]
  assert.equal(decodeURIComponent(link), 'sms:' + ORO_TEXT_NUMBER + '?body=Can you send me a link to upload photos to my closet?')
  const qr = await readFile(new URL('../public/closet/text-oro-qr.svg', import.meta.url), 'utf8')
  assert.equal(qr, await QRCode.toString(link, {
    type: 'svg', errorCorrectionLevel: 'M', margin: 4,
    color: { dark: '#0B0B0B', light: '#FFFDF8' },
  }))
})
