import { chromium } from 'playwright'
import { AxeBuilder } from '@axe-core/playwright'
import { preview } from 'vite'
import { pathToFileURL } from 'node:url'
import { writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
const server = await preview({
  base: '/teplo/',
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
})
const browser = await chromium.launch({ channel: 'msedge' })
const base = 'http://127.0.0.1:4173/teplo/'
const errors = []
async function trace(page) {
  const session = await page.context().newCDPSession(page)
  const events = []
  session.on('Tracing.dataCollected', ({ value }) => events.push(...value))
  await session.send('Tracing.start', {
    categories: 'devtools.timeline,blink.user_timing',
    transferMode: 'ReportEvents',
  })
  const frames = await page.evaluate(async () => {
    const end =
      document.querySelector('#journey').offsetHeight - document.querySelector('.stage').offsetHeight
    const times = []
    for (const dir of [1, -1]) {
      const start = performance.now()
      let step
      do {
        const time = await new Promise((r) => requestAnimationFrame(r))
        times.push(time)
        step = Math.min(1, Math.max(0, (time - start) / 2700))
        scrollTo(0, end * (dir === 1 ? step : 1 - step))
      } while (step < 1)
    }
    return times.slice(1).map((t, i) => t - times[i])
  })
  await page.waitForTimeout(680)
  await page.locator('.cta').click()
  await page.waitForFunction(() => document.activeElement.id === 'menu')
  const finished = new Promise((resolve) => session.once('Tracing.tracingComplete', resolve))
  await session.send('Tracing.end')
  await finished
  writeFileSync('preview/scroll-trace.json.gz', gzipSync(JSON.stringify({ traceEvents: events })))
  const intervals = frames.sort((a, b) => a - b)
  const stats = {
    frames: frames.length,
    median: intervals[Math.floor(frames.length * 0.5)],
    p95: intervals[Math.floor(frames.length * 0.95)],
    longFrames: frames.filter((t) => t > 50).length,
  }
  writeFileSync('preview/scroll.json', JSON.stringify(stats))
  console.log('Scroll profile (ms)', stats)
}
try {
  for (const [type, url] of [
    ['offline', pathToFileURL('preview/Тепло.html').href],
    ['pages', base],
  ]) {
    const context = await browser.newContext({
      reducedMotion: 'reduce',
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    })
    const page = await context.newPage()
    page.setDefaultTimeout(7500)
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    await page.goto(url)
    await page.waitForTimeout(350)
    assert.equal(await page.locator('#toggle').count(), 0)
    assert(await page.locator('html.motion').count())
    assert(await page.locator('.machine').isHidden())
    assert(await page.locator('.burr').isHidden())
    assert(await page.locator('.cone').isHidden())
    assert.equal(await page.locator('a.more').count(), 0)
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
      await page.waitForTimeout(520)
      for (const p of [0, 24, 32, 49, 67, 75, 100, 49, 0]) {
        await page.evaluate(
          (p) =>
            scrollTo(
              0,
              ((document.querySelector('#journey').offsetHeight -
                document.querySelector('.stage').offsetHeight) *
                p) /
                100,
            ),
          p,
        )
        await page.waitForTimeout(680)
        const el =
          p === 0
            ? '#hello'
            : p === 24 || p === 32
              ? '.burr'
              : p === 49
                ? '.cone'
                : p === 100
                  ? '#finish'
                  : '.liquid'
        await page.locator(el).waitFor({ state: 'visible' })
        if (p === 24) {
          for (const side of ['left', 'right']) {
            const panel = page.locator('.machine .' + side)
            await panel.waitFor({ state: 'visible' })
            assert(await panel.evaluate((img) => img.complete && img.naturalWidth > 0))
          }
        }
        if (type === 'pages')
          await page.screenshot({ path: 'preview/' + width + '-' + p + '.jpg', quality: 90 })
      }
      await page.locator('.cta').click()
      await page.waitForFunction(() => {
        const opacity = Number(document.querySelector('#finish').style.opacity)
        return opacity > 0 && opacity < 1
      })
      assert(await page.locator('.cone').isHidden())
      await page.waitForFunction(() => document.activeElement.id === 'menu')
      const rect = await page.locator('#menu').boundingBox()
      assert(
        rect && rect.y >= -1 && rect.y < 500 && rect.x >= -1 && rect.x + rect.width <= width + 1,
        JSON.stringify(rect),
      )
      assert(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth))
      await page.locator('header .brand').click()
      console.log(type, width, 'ok')
    }
    if (type === 'pages') {
      await trace(page)
      for (const id of ['menu', 'find', 'home']) {
        await page.locator('header a[href="#' + id + '"]').click()
        if (id === 'menu') await page.waitForFunction(() => document.activeElement.id === 'menu')
        await page.waitForTimeout(350)
        const result = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze()
        for (const issue of result.violations)
          errors.push([id, issue.id, issue.nodes.map((n) => n.target)])
      }
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await page.reload()
      assert(await page.locator('html.motion').count())
    }
    await context.close()
  }
  const noJS = await browser.newPage({ javaScriptEnabled: false })
  await noJS.goto(base)
  assert(await noJS.locator('h1').isVisible())
  await noJS.locator('.cta').click()
  assert(await noJS.locator('#menu').isVisible())
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
