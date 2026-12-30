import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const base = new URL(process.env.QA_URL ?? 'http://127.0.0.1:4220/keisan-no-hoshi/')
assert.equal(base.hostname, '127.0.0.1')
const out = process.env.QA_OUTPUT_DIR ?? join(tmpdir(), 'keisan-growth')
await mkdir(out, { recursive: true })
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const browser = await chromium.launch({ channel: process.env.QA_BROWSER_CHANNEL ?? 'msedge', args: ['--mute-audio'] })

try {
  const page = await browser.newPage({
    isMobile: true, hasTouch: true, reducedMotion: 'reduce', viewport: { width: 390, height: 844 },
  })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(15000)
  const button = name => page.getByRole('button', { name, exact: true })
  const data = () => page.evaluate(() => JSON.parse(localStorage.getItem('kukucchi-save-v1')))
  await page.goto(base.href)
  await button('はじめる').tap()
  await button('スキップ').tap()
  await page.locator('.week-missions a').tap()
  await page.locator('.atlas-tools').waitFor()
  assert.equal(await page.locator('.atlas-tools button:disabled').count(), 3)
  assert.equal(await page.locator('.atlas-star.lit,.atlas-star.strong').count(), 0)
  await page.getByRole('link', { name: 'ほーむ', exact: true }).tap()
  await page.getByRole('link', { name: /たしざんのほし/ }).tap()
  await page.locator('.short-practice').tap()
  const goals = ['3もん とこう', '2かい あそぼう', null, 'つばさ', 'あわせて 15もん']
  for (const [index, goal] of goals.entries()) {
    for (let i = 0; i < 3; i++) {
      await page.locator('.choice-button:enabled').first().waitFor()
      const prompt = await page.locator('#review-question').innerText()
      const [, left, right] = prompt.match(/(\d+)\s*\+\s*(\d+)/)
      await button(String(Number(left) + Number(right))).tap()
    }
    await page.locator('.result-hero').waitFor()
    const award = page.locator('.growth-celebration')
    if (goal) assert.ok((await award.innerText()).includes(goal))
    else assert.equal(await award.count(), 0)
    if (goal === 'つばさ') {
      await award.screenshot({ path: join(out, 'new-wings.png') })
    }
    if (index < goals.length - 1) await page.getByRole('link', { name: 'もう一回', exact: true }).tap()
  }
  const before = await data()
  assert.equal(before.version, 15)
  assert.equal(before.progress.history.length, 5)
  await page.locator('.growth-celebration a').tap()
  await page.locator('.atlas-star').first().waitFor()
  assert.equal(await page.locator('.ship-upgrades').getAttribute('data-stage'), '1')
  assert.equal(await page.locator('.atlas-tools button:enabled').count(), 1)
  await page.locator('.atlas-tools button:enabled').tap()
  await page.locator('.atlas-practice[href$="area=add-within-10"]').waitFor()
  await page.reload()
  await page.locator('.ship-upgrades[data-stage="1"]').waitFor()
  await page.getByRole('link', { name: 'ほーむ', exact: true }).tap()
  await page.locator('.week-missions').waitFor()
  assert.equal(await page.locator('.week-missions .achieved').count(), 3)
  await page.goto(base.href + '#/settings')
  await page.getByText('せんせい・ほごしゃ', { exact: true }).tap()
  assert.equal(await page.locator('.family-recap').count(), 0)
  await page.getByLabel('せんせいコード').fill('9631')
  await button('ひらく').tap()
  await button('今月').tap()
  await page.locator('.family-month').waitFor()
  assert.match(await page.locator('.family-recap').innerText(), /15問のうち 15問正解/)
  await button('先月').tap()
  await page.getByText(/この期間の練習は/).waitFor()
  assert.deepEqual((await data()).progress, before.progress)
  assert.deepEqual(errors, [])
  console.log('PASS 15 answers, 3 weekly goals, ship unlock, reload, monthly report and saved progress')
} finally {
  await browser.close()
}
