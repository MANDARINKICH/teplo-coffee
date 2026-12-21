// The nozzle, the stream and the impact share the same two anchor points.
export function makeBrew({ $, ease, mix, move, alpha, kettle }) {
  const grounds = $('.grounds'),
    bloom = $('.bloom'),
    water = $('#water'),
    caption = $('.caption'),
    timer = $('.timer'),
    section = $('#brew')
  const canvas = document.createElement('canvas')
  canvas.width = 360
  canvas.height = 292
  $('.steam').append(canvas)
  const c = canvas.getContext('2d')
  c.scale(0.5, 0.5)
  let hasVapor = false
  const mist = document.createElement('canvas')
  mist.width = mist.height = 96
  const m = mist.getContext('2d')
  const fade = m.createRadialGradient(48, 48, 0, 48, 48, 48)
  fade.addColorStop(0, '#fffaf0')
  fade.addColorStop(0.42, '#fff7dd80')
  fade.addColorStop(1, '#fff7dd00')
  m.fillStyle = fade
  m.fillRect(0, 0, 96, 96)
  function vapor(p, wet, force, dx, dy) {
    if (hasVapor) c.clearRect(0, 0, 720, 584)
    hasVapor = !!wet
    if (!wet) return
    // Soft billows rise from four independent columns above the coffee.
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 24; j++) {
        const u = (j / 24 + p * 0.085 + i * 0.19) % 1
        const a = i * 4.4 + p * 0.76 - u * 9
        const x = 360 + (i - 1.5) * 59 + Math.sin(a) * (9 + u * 52) - u * 44 + Math.cos(a * 2.7) * 11
        const y = 522 - u * 460
        const r = 28 + u * 78
        c.globalAlpha = wet * 0.0715 * Math.sin(Math.PI * u) ** 0.7 * (1 + 0.43 * Math.cos(a * 1.7))
        c.drawImage(mist, x - r, y - r * 1.4, r * 1.7, r * 3.2)
      }
    }
    c.globalAlpha = 1
    if (!force) return
    const x = 360 + dx * 600,
      y = 522 + dy * 600
    for (let i = 0; i < 3; i++) {
      const u = (p * 1.25 + i / 3) % 1
      c.beginPath()
      c.ellipse(x, y, 5 + u * 57, 2 + u * 13, 0, 0, Math.PI * 2)
      c.strokeStyle = 'rgba(255,230,179,' + (1 - u) * force * 0.75 + ')'
      c.lineWidth = 1.6
      c.stroke()
    }
    for (let i = 0; i < 32; i++) {
      const u = (p * 1.5 + i * 0.618) % 1
      const vx = Math.sin(i * 37) * 66
      const height = 12 + (i % 7) * 4
      c.beginPath()
      c.arc(x + vx * u, y - 4 * height * u * (1 - u), 0.8 + (i % 3) * 0.65, 0, Math.PI * 2)
      c.fillStyle = 'rgba(255,246,211,' + force * (1 - u) + ')'
      c.fill()
    }
  }
  const strips = [
    [-1, 1],
    [-0.81, 0.79],
    [-0.7, -0.36],
    [0.05, 0.48],
    [0.52, 0.8],
  ]
  function stream(p, x, y, tx, ty, r, head, tail) {
    const point = (u, side) => {
      const bend = 0.34 * u + 0.66 * u * u
      const a = x + (tx - x) * (1.56 * u - 0.56 * u * u)
      const b = mix(y, ty, bend)
      const theta = Math.atan2((ty - y) * (0.34 + 1.32 * u), (tx - x) * (1.56 - 1.12 * u))
      const thickness =
        r * (1 - 0.37 * u + 0.07 * Math.sin(28 * u - p * 8) + 0.045 * Math.sin(u * 67 - p * 12))
      const ripple = r * u * 0.095 * Math.sin(21 * u - p * 5)
      return (
        (a + Math.sin(theta) * thickness * side + ripple).toFixed(2) +
        ' ' +
        (b - Math.cos(theta) * thickness * side).toFixed(2)
      )
    }
    for (let i = 0; i < 5; i++) {
      const [l, h] = strips[i]
      let d = 'M'
      for (let j = 0; j <= 32; j++) d += point(mix(tail, head, j / 32), l) + ' '
      for (let j = 32; j >= 0; j--) d += point(mix(tail, head, j / 32), h) + ' '
      water.children[i].setAttribute('d', d + 'Z')
    }
    const glints = water.lastElementChild
    let d = 'M'
    for (let j = 0; j <= 32; j++) d += point(mix(tail, head, j / 32), -0.09) + ' '
    glints.setAttribute('d', d)
    glints.setAttribute('stroke-width', r * 0.23)
    glints.setAttribute('stroke-dashoffset', -p * 109)
  }
  let active = true
  return function brew(p, w, h, f, k, mobile, mouth) {
    if (!active && (p < 23 || p > 75)) return
    active = p >= 23 && p <= 75
    const text = ease(p, 37, 43) * (1 - ease(p, 54, 60))
    alpha(caption, text)
    move(caption, 0, h * (0.12 * (1 - ease(p, 36, 44)) - 0.13 * ease(p, 54, 60)))
    alpha(timer, text)
    timer.style.setProperty('--time', 360 * ease(p, 46, 55) + 'deg')
    const arrive = ease(p, 39, 45) * (1 - ease(p, 55, 61))
    const tilt = ease(p, 41, 46) * (1 - ease(p, 54, 57))
    const phase = (p - 46) * 1.32
    const dx = 0.08 * Math.sin(phase),
      dy = 0.022 * Math.cos(phase)
    const kx = w / 2 + mix(w * 0.62, f * (mobile ? 0.12 : 0.246) + dx * f * 0.52, arrive)
    const ky = mouth - k * (mobile ? 0.41 : 0.39) + Math.cos(phase) * k * 0.021
    move(kettle, kx - k * 0.015, ky - k * (109 / 661), 'rotate(' + -21 * tilt + 'deg)')
    kettle.style.transformOrigin = '1.5% 25.6%'
    alpha(kettle, arrive)
    const head = ease(p, 45, 46),
      tail = ease(p, 54, 55)
    const force = ease(p, 45.92, 46.25) * (1 - tail)
    const wet = ease(p, 45.85, 51.8)
    const fullness = ease(p, 29, 40.5)
    grounds.style.transform = 'scale(' + fullness + ',' + fullness * (1 + 0.07 * wet) + ')'
    bloom.style.setProperty('--wet', -16 + wet * 149 + '%')
    alpha(bloom, ease(p, 45.85, 46.6))
    section.style.setProperty('--soak', wet * 0.57)
    alpha(water, head > tail ? 1 : 0)
    if (head > tail)
      stream(
        p,
        kx,
        ky,
        w / 2 + dx * f,
        mouth + dy * f,
        Math.min(7, k * 0.014) * (1 + 0.09 * Math.sin(phase * 2)),
        head,
        tail,
      )
    vapor(p, ease(p, 46, 49) * (1 - ease(p, 56, 62)), force, dx, dy)
  }
}
