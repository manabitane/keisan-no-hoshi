import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const base = new URL(process.env.QA_URL ?? 'http://127.0.0.1:4220/keisan-no-hoshi/')
assert.equal(base.pathname, '/keisan-no-hoshi/')
assert.ok(base.hostname === '127.0.0.1' || base.origin === 'https://manabitane.github.io')
const out = process.env.QA_OUTPUT_DIR ?? join(tmpdir(), 'keisan-mobile-launch')
await mkdir(out, { recursive: true })
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const browser = await chromium.launch({ channel: 'msedge', args: ['--mute-audio'] })
const fixture = process.env.QA_EXISTING_SAVE
const key = 'kukucchi-save-v1'

try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    reducedMotion: 'reduce', ...(fixture ? { storageState: fixture } : {}),
  })
  context.setDefaultTimeout(15000)
  const setup = await context.newPage()
  const errors = []
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)))
  assert.equal((await setup.goto(base.href)).status(), 200)
  const manifestPath = await setup.locator('link[rel="manifest"]').getAttribute('href')
  const manifestUrl = new URL(manifestPath, base)
  const manifest = await (await context.request.get(manifestUrl.href)).json()
  assert.ok(manifestUrl.pathname.startsWith(base.pathname))
  assert.equal(manifest.start_url, base.pathname)
  assert.equal(manifest.scope, base.pathname)
  assert.equal(manifest.id, '/math-planet/')
  assert.equal(manifest.display, 'standalone')
  for (const icon of manifest.icons) {
    const response = await context.request.get(new URL(icon.src, manifestUrl).href)
    assert.equal(response.status(), 200)
    assert.match(response.headers()['content-type'], /image\/png/)
  }
  await setup.waitForFunction(async () => {
    const registration = await navigator.serviceWorker.ready
    return registration.scope === new URL(location.pathname, location.origin).href &&
      registration.active?.state === 'activated' &&
      registration.active.scriptURL === new URL('sw.js', registration.scope).href
  })
  const start = new URL(manifest.start_url, manifestUrl).href
  let page = await context.newPage()
  await page.goto(start)
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
  await setup.close()
  const saved = () => page.evaluate(name => JSON.parse(localStorage.getItem(name)), key)
  if (fixture) {
    const previous = JSON.parse(await readFile(fixture, 'utf8')).origins
      .find(x => x.origin === base.origin).localStorage.find(x => x.name === key)
    const data = JSON.parse(previous.value)
    assert.equal(data.version, 15)
    assert.ok(data.player.exp > 0)
    assert.deepEqual(await saved(), data)
  } else {
    await page.getByRole('button', { name: 'はじめる', exact: true }).click()
    await page.getByRole('dialog').waitFor()
    await page.keyboard.press('Escape')
  }
  const beforeOffline = await saved()
  await context.setOffline(true)
  const online = page
  page = await context.newPage()
  await page.goto(start)
  await online.close()
  await page.locator('.home-planet-card.live').first().waitFor()
  assert.equal(await page.locator('.home-planet-card.live').count(), 6)
  assert.deepEqual(await saved(), beforeOffline)
  await context.setOffline(false)
  console.log('PASS manifest launch, icons, active scoped worker and offline relaunch; save unchanged')

  for (const [width, height] of [[320,568], [360,640], [390,844], [430,932], [667,375]]) {
    await page.setViewportSize({ width, height })
    for (const [route, preview] of [
      ['/planet/multiply', '.home-character-window'],
      ['/custom', '.custom-character-window'],
    ]) {
      await page.goto(start + '#' + route)
      const frame = page.locator(preview)
      await frame.waitFor()
      await frame.scrollIntoViewIfNeeded()
      const [window, ring, dome, ship] = await Promise.all(
        [frame, frame.locator('.ufo-ring'), frame.locator('.ufo-cockpit'), frame.locator('.ufo-ship')]
          .map(item => item.boundingBox()),
      )
      const center = box => box.x + box.width / 2
      assert.ok(ring.x >= window.x && ring.x + ring.width <= window.x + window.width)
      assert.ok(Math.abs(center(dome) - center(ship)) <= 1, `${route}: dome off-center`)
      assert.ok(ship.y < dome.y + dome.height, `${route}: floating disc`)
      if (route.includes('multiply') && width <= 760) {
        const name = await frame.locator('.character-window-copy').boundingBox()
        assert.ok(ring.x + ring.width <= name.x, 'ship overlaps name')
      }
      if (width === 320) await frame.screenshot({ path: join(out, `${preview.slice(1)}.png`) })
    }
    await page.goto(start + '#/rocket?planet=fraction')
    await page.getByRole('button', { name: 'すたーと！' }).click()
    await page.locator('#mini-question .fraction-expression').waitFor()
    const options = page.locator('.choice-button')
    assert.equal(await options.count(), 4)
    for (const choice of await options.all()) {
      await choice.scrollIntoViewIfNeeded()
      await choice.tap({ trial: true })
    }
    if (width === 320) await page.screenshot({ path: join(out, 'rocket-320.png'), fullPage: true })
    await page.goto(start + '#/planet/multiply')
    await page.locator('.planet-mode-card').filter({ hasText: 'あそぶ' }).first().click()
    await page.getByRole('button', { name: 'スタート！' }).click()
    await page.locator('.mini-battle-monster').waitFor()
    await page.locator('.choice-button').last().tap({ trial: true })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  assert.deepEqual(errors, [])
  console.log('PASS UFO alignment and touch targets (320/360/390/430px portrait, 667x375 landscape)')
} finally {
  await browser.close()
}
