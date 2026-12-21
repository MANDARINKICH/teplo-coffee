// The cup is stationary after landing. Only the small vapour layer keeps moving.
export function startSteam(canvas) {
  const ctx = canvas.getContext('2d')
  canvas.width = canvas.height = 210
  ctx.scale(0.5, 0.5)
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 96
  const s = sprite.getContext('2d')
  const g = s.createRadialGradient(48, 48, 0, 48, 48, 48)
  g.addColorStop(0, '#fffdf4')
  g.addColorStop(0.38, '#fff8df88')
  g.addColorStop(1, '#fff9ec00')
  s.fillStyle = g
  s.fillRect(0, 0, 96, 96)
  let enabled = false,
    visible = false,
    request = 0
  function paint(now) {
    request = requestAnimationFrame(paint)
    ctx.clearRect(0, 0, 420, 420)
    const time = now / 1000
    for (let plume = 0; plume < 4; plume++) {
      for (let i = 0; i < 26; i++) {
        const u = (i / 26 + time * (0.17 + 0.009 * plume)) % 1
        const a = plume * 2.7 + time * 0.87 - u * 8
        const x = 210 + (plume - 1.5) * 50 + Math.sin(a) * (6 + u * 52) + Math.cos(a * 2.13) * 9 + u * 24
        const y = 408 - u * 370
        const r = 15 + u * 44
        ctx.globalAlpha = 0.098 * Math.sin(Math.PI * u) ** 0.77 * (1 + 0.36 * Math.cos(a * 1.73))
        ctx.drawImage(sprite, x - r, y - r * 1.8, r * 2, r * 3.6)
      }
    }
  }
  function update() {
    cancelAnimationFrame(request)
    if (enabled && visible && !document.hidden) request = requestAnimationFrame(paint)
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    update()
  }).observe(canvas)
  document.addEventListener('visibilitychange', update)
  return (next) => {
    if (enabled === next) return
    enabled = next
    update()
  }
}
