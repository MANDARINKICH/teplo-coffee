import bean from './bean.webp'
// Grain clusters share a small atlas. A fixed seed keeps the stream reversible.
export function makeDust(ctx, ease) {
  const seedImage = new Image()
  seedImage.src = bean
  let seed = 673
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const textures = Array.from({ length: 16 }, (_, i) => {
    const img = document.createElement('canvas')
    img.width = img.height = 64
    const c = img.getContext('2d')
    for (let j = 0; j < (i < 12 ? 135 : 19); j++) {
      const r = random() ** 0.78 * 29,
        a = random() * Math.PI * 2
      const x = 30 + r * Math.cos(a),
        y = 30 + r * Math.sin(a)
      const width = 1 + random() ** 2 * 5
      c.fillStyle = ['#331608', '#723619', '#49210d', '#260e05', '#914d23', '#b97840'][
        Math.floor(random() * 6)
      ]
      c.fillRect(x, y, width, width * 0.8)
    }
    return img
  })
  const clumps = Array.from({ length: 1820 }, (_, i) => ({
    start: 21 + random() * 15.4,
    duration: 3.85 + random() * 0.52,
    side: i % 2 ? 1 : -1,
    vx: (random() + random() - 1) * (i % 5 ? 0.104 : 0.45),
    phase: random() * 6.28,
    texture: textures[i % 5 ? i % 12 : 12 + (i % 4)],
    radius: 0.032 + random() * 0.058,
  }))
  let dirty = false
  return function dust(p, w, h, s, cy, mouth, f, open) {
    if (dirty) ctx.clearRect(0, 0, w, h)
    dirty = false
    if (p < 17 || p > 42) return
    dirty = true
    const center = w / 2
    const feed = ease(p, 17, 22) * (1 - ease(p, 32, 36))
    if (feed && seedImage.naturalWidth) {
      for (let i = 0; i < 32; i++) {
        const t = (p * 0.62 + i * 0.618) % 1
        const r = s * (0.038 + (0.026 * (i % 4)) / 3) * (1 - 0.68 * t * t)
        ctx.save()
        ctx.globalAlpha = feed * Math.sin(Math.PI * t) ** 0.4
        ctx.translate(
          center + s * Math.sin(i * 13.99 + t * 3) * (0.115 - 0.038 * t),
          cy + s * (-0.49 + 0.37 * t * t),
        )
        ctx.rotate(i + p * (i % 2 ? 2 : -2))
        ctx.drawImage(seedImage, -r * 0.5, -r * 0.65, r, r * 1.3)
        ctx.restore()
      }
    }
    const y0 = cy + s * (0.585 + 0.084 * open)
    for (const a of clumps) {
      const t = (p - a.start) / a.duration
      if (t < 0 || t > 1) continue
      const fall = 0.23 * t + 0.77 * t * t
      const y = y0 + (mouth + f * 0.037 - y0) * fall
      if (y < -40 || y > h + 40) continue
      const braid = a.side * Math.sin(a.start * 1.95 + t * 0.88) * (0.013 + 0.16 * t)
      const drift = a.vx * (0.12 + t) + braid + Math.cos(a.phase + t * 7) * 0.016
      const x = center + drift * Math.min(s, f * 0.78) * (1 - 0.32 * ease(t, 0.81, 1))
      const r = a.radius * s * (0.76 + fall * 0.44)
      ctx.globalAlpha = 0.94 * ease(t, 0, 0.045) * (1 - ease(t, 0.97, 1))
      ctx.drawImage(a.texture, x - r * 0.5, y - r * 0.55, r, r * 1.46)
    }
    ctx.globalAlpha = 1
  }
}
