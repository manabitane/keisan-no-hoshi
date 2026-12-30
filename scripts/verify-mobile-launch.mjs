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
const browser = await chromium.launch({ channel: process.env.QA_BROWSER_CHANNEL ?? 'msedge', args: ['--mute-audio'] })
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
  await page.locator('.week-missions a').tap()
  await page.locator('.atlas-star').first().waitFor()
  await page.getByRole('link', { name: 'ほーむ', exact: true }).tap()
  await page.locator('.home-planet-grid').waitFor()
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
        assert.ok(name.x + name.width <= window.x + window.width + 1, 'name outside preview')
        assert.ok(name.y + name.height <= window.y + window.height + 1, 'ship name clipped')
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
  console.log('PASS UFO alignment and touch targets (320/360/390/430px portrait, 667x375 landscape)')
  const sizes = [[320,568], [360,640], [390,844], [430,932], [568,320], [667,375],
    [740,360], [844,390], [915,412], [600,800], [768,1024], [820,1180], [1024,768]]
  async function nineTimesNine(mode) {
    await page.goto(start + '#/planet/multiply')
    await page.locator('.home-command').waitFor()
    await page.goto(start + '#/learn?planet=multiply&stage=9')
    await page.locator('.learn-order-panel button').last().tap()
    await page.locator('.learn-answer-mode-panel button').nth(mode === 'input' ? 1 : 0).tap()
    await page.locator('.mode-start-actions .primary-action').tap()
    await page.locator('#question-title').waitFor()
  }
  await nineTimesNine('choice')
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    const dots = await page.locator('.visual-groups').evaluate(frame => {
      const bounds = frame.getBoundingClientRect()
      return [...frame.querySelectorAll('.dot')].filter(dot => {
        const r = dot.getBoundingClientRect()
        return r.width > 0 && r.height > 0 && r.top >= bounds.top && r.bottom <= bounds.bottom
      }).length
    })
    assert.equal(dots, 81, `Missing dots at ${width}`)
    await page.getByRole('button', { name: '数直線', exact: true }).tap()
    assert.equal(await page.locator('.line-goal').textContent(), '81')
    assert.ok(await page.locator('.visual-line').evaluate(el => el.scrollWidth <= el.clientWidth))
    await page.getByRole('button', { name: 'まとまり', exact: true }).tap()
  }
  await nineTimesNine('input')
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    await page.locator('.key-submit').scrollIntoViewIfNeeded()
    assert.ok(await page.locator('.key-submit').evaluate(el => {
      const r = el.getBoundingClientRect()
      return r.bottom <= innerHeight + 1 && el.contains(document.elementFromPoint(
        r.left + r.width / 2, r.top + r.height / 2))
    }), `Submit inaccessible at ${width}`)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  for (const number of [81, 72, 63, 54, 45]) {
    for (const digit of String(number)) {
      await page.getByRole('button', { name: digit, exact: true }).tap()
    }
    await page.locator('.key-submit').tap()
    if (number !== 45) {
      await page.locator('.key-button:enabled').first().waitFor()
      const prompt = await page.locator('#question-title').boundingBox()
      assert.ok(prompt.y >= 0 && prompt.y + prompt.height <= 844)
    }
  }
  await page.locator('.question-header span').filter({ hasText: /^5\// }).first().waitFor()
  console.log('PASS 9x9 grouping, number line, keypad reachability and consecutive input')
  await page.goto(start + '#/custom')
  await page.locator('.custom-tab').filter({ hasText: 'なかま' }).tap()
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    const grid = page.locator('.custom-item-grid')
    assert.ok((await grid.boundingBox()).height >= 160, `Inventory collapsed at ${width}`)
  }
  await page.goto(start + '#/book')
  await page.locator('.book-tabs button').nth(1).tap()
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    const fixed = await page.locator('.book-fixed-panel').boundingBox()
    assert.ok(height - fixed.height >= 160, `Book header too tall at ${width}`)
  }
  console.log('PASS space for inventory and collection items')
  await page.goto(start + '#/speed?planet=multiply')
  await page.locator('.mode-start-actions .primary-action').tap()
  await page.locator('#speed-question').waitFor()
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    const summary = page.locator('.speed-summary')
    assert.ok(await summary.evaluate(el => [...el.querySelectorAll('span,strong')].every(label => {
      const bounds = label.parentElement.getBoundingClientRect()
      const r = label.getBoundingClientRect()
      const range = document.createRange()
      range.selectNodeContents(label)
      return r.top >= bounds.top - 1 && r.bottom <= bounds.bottom + 1 &&
        label.scrollWidth <= label.clientWidth + 1 && range.getClientRects().length === 1
    })), `Timer or score clipped at ${width}`)
    const end = await page.getByRole('button', { name: 'けっかへ', exact: true }).boundingBox()
    assert.ok(end.height >= 44 && end.height <= 80, `Exit button height at ${width}: ${end.height}`)
  }
  assert.deepEqual(errors, [])
  console.log('PASS speed timer, score and finish button')
} finally {
  await browser.close()
}
