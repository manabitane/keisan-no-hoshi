import { readFile, mkdir, copyFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'

const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE ?? 'playwright',
)
const pilot = await readFile('public/art/pilot.webp', 'base64')
await mkdir('public/icons', { recursive: true })
const browser = await chromium.launch({
  channel: process.env.QA_BROWSER_CHANNEL ?? 'msedge',
  headless: true,
})
try {
  // Export only the waving frame. All launcher icons are opaque, including iOS.
  const atlas = await browser.newPage()
  const pilotIcon = await atlas.evaluate(async (encoded) => {
    const image = new Image()
    image.src = 'data:image/webp;base64,' + encoded
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = image.height
    canvas.getContext('2d').drawImage(image, 0, 0)
    return canvas.toDataURL('image/webp', .95)
  }, pilot)
  await atlas.close()
  const source = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><title>けいさんのほし</title><rect width="512" height="512" fill="#102b45"/><image href="${pilotIcon}" width="512" height="512"/></svg>\n`
  await writeFile('public/icons/keisan-no-hoshi-v3.svg', source)
  await copyFile('public/icons/keisan-no-hoshi-v3.svg', 'public/favicon.svg')
  for (const [name, size, maskable] of [
    ['keisan-no-hoshi-192-v3.png', 192, false],
    ['keisan-no-hoshi-512-v3.png', 512, false],
    ['keisan-no-hoshi-maskable-512-v3.png', 512, true],
    ['keisan-no-hoshi-apple-180-v3.png', 180, false],
  ]) {
    const page = await browser.newPage({
      viewport: { width: size, height: size },
      deviceScaleFactor: 1,
    })
    const art = maskable
      ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#102b45"/><g transform="translate(46 46) scale(.82)">${source.replace('<svg ', '<svg width="512" height="512" ')}</g></svg>`
      : source
    await page.setContent(
      `<style>body{margin:0}svg{display:block;width:100%;height:100%}</style>${art}`,
    )
    await page.waitForLoadState('load')
    await page.screenshot({ path: `public/icons/${name}` })
    await page.close()
  }
} finally {
  await browser.close()
}
