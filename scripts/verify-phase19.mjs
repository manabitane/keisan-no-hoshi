import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const base = process.env.QA_BASE_URL ?? 'http://127.0.0.1:4219/math-planet/'
assert.equal(new URL(base).hostname, '127.0.0.1', 'Local test server only')
const out = process.env.QA_OUTPUT_DIR ?? join(tmpdir(), 'keisan-phase19')
await mkdir(out, { recursive: true })
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const browser = await chromium.launch({ channel: process.env.QA_BROWSER_CHANNEL ?? 'msedge', args: ['--mute-audio'] })
try {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', serviceWorkers: 'block' })
  const p = await ctx.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(base)
  await p.getByRole('button', { name: 'はじめる', exact: true }).click()
  await p.getByRole('dialog').waitFor()
  await p.keyboard.press('Escape')
  await p.getByRole('dialog').waitFor({ state: 'detached' })
  for (const [width, height] of [[320,568],[360,800],[390,844],[430,932],[768,1024],[1366,768]]) {
    await p.setViewportSize({width,height})
    assert.equal(await p.locator('.home-planet-card.live').count(), 6)
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    const header = await p.locator('.top-bar').boundingBox()
    const help = await p.getByRole('button',{name:'あそびかた'}).boundingBox()
    assert.ok(help.x >= header.x && help.x+help.width <= header.x+header.width)
    for (const card of await p.locator('.home-planet-card').all()) {
      assert.ok((await card.boundingBox()).height >= 44)
      assert.ok(await card.locator('.planet-example').isVisible())
    }
    if ([390,1366].includes(width))
      await p.screenshot({path:join(out,`home-${width}.png`)})
  }
  await p.setViewportSize({width:390,height:844})
  await p.getByRole('link',{name:/分数のほし/}).click()
  await p.locator('.planet-mode-card').filter({hasText:'あそぶ'}).click()
  await p.getByRole('button',{name:'すたーと！'}).click()
  await p.locator('#mini-question .fraction-expression').waitFor()
  assert.match(await p.locator('#mini-question [role="img"]').first().getAttribute('aria-label'), /分の/)
  console.log('PASS six widths, native dialog Escape, home to fraction rocket question')

  for (const planet of ['add','subtract','multiply','divide','decimal','fraction']) {
    for (const [label,question] of [['おぼえる','#question-title'],['あそぶ','#mini-question'],[/すぴーど|スピード/,'#speed-question']]) {
      await p.goto(base+'#/planet/'+planet)
      const menu = p.locator('.planet-mode-card').filter({has:p.locator('strong').filter({hasText:label})}).first()
      await menu.click()
      await p.getByRole('button',{name:/^(すたーと！|スタート！)$/}).click()
      await p.locator(question).waitFor()
      assert.ok((await p.locator(question).innerText()).trim().length > 0)
    }
  }
  console.log('PASS six planets × learn/play/speed launch real questions from menu links')

  await p.goto(base+'#/review?planet=add')
  await p.getByRole('button',{name:'ふくしゅうすたーと'}).click()
  const question = await p.locator('#review-question').innerText()
  const [a,b] = question.match(/\d+/g).map(Number)
  const wrong = (await p.locator('.choice-button').allTextContents()).find(v=>Number(v)!==a+b)
  await p.getByRole('button',{name:wrong,exact:true}).click()
  const next = p.getByRole('button',{name:'つぎの もんだいへ'})
  await next.waitFor()
  await p.waitForTimeout(850) // Regression: the old automatic advance fired at 700 ms.
  assert.equal(await p.locator('#review-question').innerText(),question)
  await next.click()
  await p.locator('.choice-button:enabled').first().waitFor()
  console.log('PASS wrong review answer waits for the learner')

  const xp = () => p.evaluate(()=>JSON.parse(localStorage.getItem('kukucchi-save-v1')).player.exp)
  const before = await xp()
  for (const expired of [false,true]) {
    await p.goto(base+'#/speed?planet=add')
    await p.getByRole('button',{name:'すたーと！'}).click()
    await p.locator('#speed-question').waitFor()
    if (!expired) await p.getByRole('button',{name:'けっかへ'}).click()
    else await p.evaluate(()=>{
      // Deliver an answer after the deadline but before the next repaint/timer tick.
      const late = performance.now()+120000
      const original = performance.now
      performance.now = ()=>late
      try { document.querySelector('.choice-button').click() }
      finally { performance.now = original }
    })
    await p.getByRole('heading',{name:'0/0 もん'}).waitFor()
    assert.equal(await xp(),before)
  }
  await p.goto(base+'#/speed?planet=add')
  await p.getByRole('button',{name:'すたーと！'}).click()
  const numbers = (await p.locator('#speed-question').innerText()).match(/\d+/g).map(Number)
  await p.getByRole('button',{name:String(numbers[0]+numbers[1]),exact:true}).click()
  await p.getByRole('button',{name:'けっかへ'}).click()
  await p.getByRole('heading',{name:'1/1 もん'}).waitFor()
  assert.ok(await xp() > before)
  console.log('PASS empty and late sessions earn no EXP; an on-time correct answer earns EXP')

  await p.goto(base+'#/home')
  await p.locator('.home-voyager').waitFor()
  // In the current artwork mode the hero uses a CSS background and an image.
  // Require both requests to fail so a stale URL cannot silently skip this test.
  const heroAssets = ['horizon.webp', 'voyager.webp'].map(file => new URL('art/' + file, base).href)
  for (const url of heroAssets) await p.route(url, route => route.abort())
  await Promise.all([
    ...heroAssets.map(url => p.waitForEvent('requestfailed', req => req.url() === url)),
    p.reload(),
  ])
  assert.equal(await p.locator('.home-planet-card.live').count(), 6)
  const addition = p.getByRole('link',{name:/たしざんのほし/})
  await addition.click()
  await p.locator('.planet-mode-card').filter({hasText:'おぼえる'}).first().click()
  await p.getByRole('button',{name:'すたーと！'}).click()
  await p.locator('#question-title').waitFor()
  assert.deepEqual(errors,[])
  console.log('PASS missing artwork does not block planet selection or learning')
} finally {
  await browser.close()
}
