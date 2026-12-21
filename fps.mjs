import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
// Measures animation callback cadence and canvas updates, not display scan-out.
const browser = await chromium.launch({ channel: 'msedge' })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.on('pageerror', (err) => {
    console.error(err.message)
    process.exitCode = 1
  })
  await page.addInitScript(() => {
    const original = CanvasRenderingContext2D.prototype.clearRect
    window.framesByCanvas = { pile: 0, aroma: 0, tide: 0 }
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      const name = this.canvas.className
      if (Object.hasOwn(window.framesByCanvas, name)) window.framesByCanvas[name]++
      return original.apply(this, args)
    }
  })
  await page.goto(pathToFileURL('preview/' + (process.argv[2] || 'Тепло') + '.html').href)
  await page.evaluate(() => document.fonts.ready)
  for (const [name, start, end, duration] of [
    ['beans', 0, 0, 3200],
    ['grind', 12, 38, 2800],
    ['brew', 38, 56, 2300],
    ['wave', 56, 83, 3200],
    ['finish', 83, 100, 2200],
    ['steam', 100, 100, 1800],
    ['reverse', 100, 0, 4000],
  ]) {
    const result = await page.evaluate(
      async ({ start, end, duration }) => {
        const range = document.querySelector('#journey').offsetHeight - innerHeight
        const counts = { ...window.framesByCanvas }
        let first, last
        const intervals = []
        await new Promise((resolve) => {
          function tick(t) {
            first ??= t
            if (last !== undefined) intervals.push(t - last)
            last = t
            const u = Math.min(1, (t - first) / duration)
            if (start !== end) window.scrollTo(0, (range * (start + (end - start) * u)) / 100)
            if (u < 1) requestAnimationFrame(tick)
            else resolve()
          }
          requestAnimationFrame(tick)
        })
        const seconds = (last - first) / 1000
        intervals.sort((a, b) => a - b)
        const updates = {}
        for (const key in counts)
          if (window.framesByCanvas[key] > counts[key])
            updates[key] = Math.round((window.framesByCanvas[key] - counts[key]) / seconds)
        return {
          raf: +(intervals.length / seconds).toFixed(1),
          p95ms: Math.round(intervals[Math.floor(intervals.length * 0.95)]),
          updates,
        }
      },
      { start, end, duration },
    )
    console.log(name, JSON.stringify(result))
  }
} finally {
  await browser.close()
}
