const { sin, cos, PI, exp } = Math
const tau = 2 * PI
// Pressure pulses drive small travelling ripples while the flow stays connected.
const pulses = [
  [65.2, 1],
  [66.5, 0.36],
  [68.2, 0.51],
  [69.7, 0.43],
  [71.4, 0.48],
  [73, 0.35],
  [74.8, 0.47],
]
function color(gradient, stops) {
  stops.forEach(([at, tint]) => gradient.addColorStop(at, tint))
  return gradient
}
function bead(c, x, y, r, stretch = 1, angle = 0) {
  if (r < 0.25) return
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(r, r * stretch)
  c.fillStyle = color(c.createRadialGradient(-0.2, -0.32, 0.08, 0, 0, 1), [
    [0, '#682809'],
    [0.56, '#290d04'],
    [0.8, '#481605'],
    [0.94, '#ae5015'],
    [1, '#371703'],
  ])
  c.beginPath()
  c.arc(0, 0, 1, 0, tau)
  c.fill()
  c.fillStyle = '#ffedcd'
  c.beginPath()
  c.ellipse(-0.41, -0.49, 0.12, 0.32, 0.72, 0, tau)
  c.fill()
  c.beginPath()
  c.arc(0.12, 0.06, 0.74, 0.18, 1.52)
  c.strokeStyle = '#ffb95a'
  c.lineWidth = 0.075
  c.stroke()
  c.restore()
}
function foamSprite() {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 48
  const a = sprite.getContext('2d')
  a.fillStyle = color(a.createRadialGradient(24, 24, 3, 24, 24, 23), [
    [0, '#250a0370'],
    [0.66, '#47150391'],
    [0.82, '#e794418c'],
    [0.94, '#fff2bda6'],
    [1, '#632a06a3'],
  ])
  a.beginPath()
  a.arc(24, 24, 23, 0, tau)
  a.fill()
  a.fillStyle = '#fff0ce'
  a.beginPath()
  a.ellipse(14, 12, 7, 3, -0.56, 0, tau)
  a.fill()
  return sprite
}
export function makeTide(canvas, ease, ramp) {
  const c = canvas.getContext('2d')
  let w,
    h,
    unit,
    dirty = false,
    seed = 1826
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const sprite = foamSprite()
  const drop = document.createElement('canvas')
  drop.width = drop.height = 96
  bead(drop.getContext('2d'), 48, 48, 47)
  function drawDrop(x, y, r, stretch = 1, angle = 0) {
    if (r < 0.25) return
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.drawImage(drop, -r, -r * stretch, 2 * r, 2 * r * stretch)
    c.restore()
  }
  const foam = Array.from({ length: 400 }, () => [rand(), rand(), rand(), rand()])
  const spray = Array.from({ length: 17 }, () => [rand(), rand(), rand()])
  let falling = false
  let fullScale,
    moving = false,
    restore
  function resize(width, height, scale) {
    clearTimeout(restore)
    moving = false
    falling = false
    canvas.style.transform = ''
    fullScale = scale
    w = width
    h = height
    unit = Math.min(w * 0.00132, h * 0.00124)
    setScale(scale)
  }
  function setScale(scale) {
    canvas.width = w * scale
    canvas.height = h * scale
    c.setTransform(scale, 0, 0, scale, 0, 0)
  }
  function paint(p, tip, mobile, settled = false) {
    // Once the last splash and lettering have gone, move the whole sheet
    // below the cup using the compositor. Keep it reversible on scroll-up.
    const crestVisible = 84.75
    if (p >= crestVisible && p < 92) {
      clearTimeout(restore)
      canvas.style.transform =
        'translate3d(0,' + (ease(p, 82, 91.7) - ease(crestVisible, 82, 91.7)) * h * 1.39 + 'px,0)'
      if (falling) return
      falling = true
      p = crestVisible
      settled = true
    } else if (falling) {
      falling = false
      canvas.style.transform = ''
    }
    if (!settled) {
      clearTimeout(restore)
      if (p > 56 && p < 92) {
        if (!moving) {
          moving = true
          setScale(Math.min(fullScale, Math.sqrt(480000 / (w * h))))
        }
        restore = setTimeout(() => {
          moving = false
          setScale(fullScale)
          paint(p, tip, mobile, true)
        }, 120)
      }
    }
    if (dirty) c.clearRect(0, 0, w, h)
    dirty = p > 56 && p < 92
    if (!dirty) return
    const x = w / 2
    const rise = ease(p, 69.3, 81),
      out = ease(p, 82, 91.7)
    const level = h * (1.12 - 0.29 * ease(p, 56, 64) - 1.04 * rise + 1.39 * out)
    const surge = ease(p, 68, 73) * (1 - ease(p, 80, 86))
    if (level > h * 1.04) return
    const depth = Math.min(h, w * 0.94)
    const force = ease(p, 65.15, 65.55) * (1 - ease(p, 74.55, 75.2))
    const driftX = unit * (4 * sin(p * 2.9) + 1.2 * sin(p * 6.8))
    const contact = 0.5 + driftX / w
    const base = (u, l = 0) => {
      const a = tau * u
      return (
        level +
        depth *
          ((0.012 + 0.073 * surge) * sin(a * 1.14 - p * 0.74 + l * 0.37) +
            (0.006 + 0.026 * surge) * sin(a * 2.35 + p * 0.85 + l * 0.48) +
            0.004 * sin(a * 5 - p * 1.7 + l) +
            0.0015 * sin(a * 13 + p * 2.18))
      )
    }
    // The inflow depresses the surface; the displaced liquid rises on either side.
    function splash(u) {
      const d = ((u - contact) * w) / depth
      if (Math.abs(d) > 0.17) return 0
      const shoulder = 0.035 + 0.006 * sin(p * 6.2)
      const cavity = 0.024 + 0.005 * cos(8 * p)
      const rebound = ease(p, 74.8, 75.14) * (1 - ease(p, 75.14, 75.84))
      return (
        depth *
        (force *
          (cavity * exp((-d * d) / 0.00048) -
            0.019 * exp(-(((d + shoulder) / 0.024) ** 2)) -
            0.014 * exp(-(((d - shoulder) / 0.027) ** 2)) +
            0.004 * sin(213 * d + p * 9) * exp((-d * d) / 0.005)) -
          0.022 * rebound * exp((-d * d) / 0.00056))
      )
    }
    // Travelling ripples decay with distance and time.
    const ripple = (u) => {
      let y = 0
      for (const [hit, size] of pulses) {
        const age = p - hit
        if (age <= 0 || age > 5) continue
        const d = Math.abs(u - 0.5) - age * 0.148
        y -=
          depth *
          0.028 *
          size *
          sin(Math.min(1, age * 3) * 1.57) *
          exp(-age * 0.64 - 170 * d * d) *
          cos(34 * d)
      }
      return y
    }
    // Compute the travelling ripples once per sample, shared by every layer.
    const count = force ? Math.max(260, Math.ceil(w / 3)) : Math.ceil(w / (moving ? 10 : 5))
    const heights = new Float32Array(count + 1),
      ripples = new Float32Array(count + 1)
    for (let j = 0; j <= count; j++) {
      ripples[j] = ripple(j / count) + splash(j / count)
      heights[j] = base(j / count) + ripples[j]
    }
    function surface(u) {
      const i = Math.max(0, Math.min(count - 1, Math.floor(u * count)))
      return heights[i] + (heights[i + 1] - heights[i]) * (u * count - i)
    }
    function profile(layer, offset, rough = 0, close = true) {
      const line = new Path2D()
      for (let j = 0; j <= count; j++) {
        const u = j / count
        const y =
          (layer ? base(u, layer) + ripples[j] : heights[j]) +
          offset +
          rough * sin(u * 197 + p) * cos(u * 53 - p)
        const boundary = layer > 0 ? Math.max(y, heights[j]) : y
        if (!j) line.moveTo(0, boundary)
        else line.lineTo(u * w, boundary)
      }
      if (!close) return line
      line.lineTo(w, h + 10)
      line.lineTo(0, h + 10)
      line.closePath()
      return line
    }
    const main = profile(0, 0)
    const visible = ease(p, 61, 65) * (1 - ease(p, 79, 83))
    const drift = ease(p, 63, 79)
    function title(wet, shift = 0, offset = 0) {
      if (!visible) return
      c.save()
      c.globalAlpha = visible
      const size = mobile ? Math.min(w * 0.185, h * 0.126) : Math.min(w * 0.116, h * 0.19)
      const y = h * ((mobile ? 0.56 : 0.66) - 0.105 * drift)
      const sway = surge * unit * 4
      c.translate(shift, offset)
      c.fillStyle = wet ? '#fff1d7' : '#361c12'
      c.font = '900 ' + size + 'px Alegreya,Georgia'
      c.letterSpacing = -size * 0.017 + 'px'
      c.textAlign = 'right'
      c.fillText('Тонкой', w * 0.46, y + sin(p) * sway, w * 0.42)
      c.fillStyle = wet ? '#f7bd83' : '#8a3c20'
      c.font = 'italic 900 ' + size * 0.94 + 'px Alegreya,Georgia'
      c.textAlign = 'left'
      c.fillText('струёй', w * 0.54, y + cos(p) * sway, w * 0.42)
      c.restore()
    }
    title(false)
    const edge = depth * (0.018 + 0.021 * surge)
    for (const [l, offset, tint] of [
      [-1, -edge, '#9a4c243a'],
      [-0.48, -edge * 0.51, '#863510a6'],
    ]) {
      c.fillStyle = tint
      c.fill(profile(l, offset))
    }
    // A single tapered ribbon, sampled in time of flight. Both sides and
    // the specular streaks follow the same accelerating flow.
    const bottom = surface(contact)
    const flight = ramp(p, 63.4, 65.2)
    const cutoff = ramp(p, 73.75, 74.98)
    if (flight > cutoff && bottom > tip) {
      const steps = 54
      const points = []
      for (let i = 0; i <= steps; i++) {
        const t = cutoff + ((flight - cutoff) * i) / steps
        const fall = t * (0.48 + 0.52 * t)
        const phase = p * 6.7 - t * 14
        const y = tip - 2 + fall * (bottom - tip + 7)
        const mid =
          x + driftX * fall + unit * sin(PI * fall) * (1.13 * sin(phase) + 0.68 * sin(phase * 2.4))
        const width =
          unit *
          (9 - 4.4 * t) *
          (1 + 0.115 * sin(phase) + 0.053 * cos(phase * 2.31)) *
          (1 - ease(p - t * 1.23, 73.12, 73.75))
        points.push({ mid, y, width, phase })
      }
      function strip(l, r, tint) {
        c.beginPath()
        for (let i = 0; i <= steps; i++) {
          const a = points[i]
          c.lineTo(a.mid + a.width * l, a.y)
        }
        for (let i = steps; i >= 0; i--) {
          const a = points[i]
          c.lineTo(a.mid + a.width * r, a.y)
        }
        c.closePath()
        c.fillStyle = tint
        c.fill()
      }
      strip(-1, 1, '#682608')
      strip(-0.87, 0.76, '#a44b14')
      strip(-0.42, 0.84, '#491400')
      strip(0.56, 0.8, '#88300d')
      strip(-0.8, -0.63, '#ffb666')
      strip(0.87, 0.97, '#f9a44d')
      for (const side of [-0.61, 0.56]) {
        for (let i = 1; i <= steps; i++) {
          const a = points[i - 1],
            b = points[i]
          const shine = sin(a.phase + side * 3)
          if (shine < 0) continue
          c.beginPath()
          c.moveTo(a.mid + a.width * (side + 0.12 * cos(a.phase)), a.y)
          c.lineTo(b.mid + b.width * (side + 0.12 * cos(b.phase)), b.y)
          c.strokeStyle = 'rgba(255,230,173,' + shine * 0.79 + ')'
          c.lineWidth = Math.max(0.65, a.width * 0.22)
          c.stroke()
        }
      }
    }
    c.save()
    c.fillStyle = color(c.createLinearGradient(0, level - edge * 2, 0, level + depth * 0.83), [
      [0, '#b65518'],
      [0.14, '#71320d'],
      [0.31, '#461905'],
      [0.69, '#270e06'],
      [1, '#170906'],
    ])
    c.fill(main)
    for (const [l, off, tint] of [
      [0.25, 0.25, '#4e170c4a'],
      [1, 1.1, '#ffb65814'],
      [2, 2.1, '#270e065a'],
      [3.3, 3.8, '#15070437'],
    ]) {
      c.fillStyle = tint
      c.fill(profile(l, off * edge, unit * 1.5))
    }
    // Light transmitted through the curved lip falls off below the surface.
    for (let i = 0; i < 5; i++) {
      c.strokeStyle = ['#ffbb597a', '#ffd89847', '#dc63042a', '#db5e1417', '#2f0e0522'][i]
      c.lineWidth = Math.max(1, edge * 0.16)
      c.stroke(profile(0, edge * (0.09 + i * 0.15), i * 0.25, false))
    }
    const light = color(
      c.createRadialGradient(w * (0.32 + 0.17 * sin(p * 0.28)), level, 0, w * 0.45, level, w * 0.69),
      [
        [0, '#ffa54d35'],
        [0.58, '#be451614'],
        [1, '#16060388'],
      ],
    )
    c.fillStyle = light
    c.fill(main)
    for (let i = 0; i < foam.length; i++) {
      const [a, b, z, q] = foam[i]
      const u = (a + 0.012 * sin(p * 0.55 + q * 12) + 1) % 1
      const deep = z < 0.28
      const distance = deep
        ? ((b + 20 - p * 0.027) % 1) * h
        : edge * b * b * (0.35 + 0.32 * sin(u * 27 + p))
      const r = unit * (1.1 + q ** 5 * (deep ? 12 : 7)) * (mobile ? 1.32 : 1)
      c.globalAlpha = deep ? 0.22 + 0.11 * sin(p + q * 10) : 0.75
      c.drawImage(sprite, u * w - r, surface(u) + distance - r, r * 2, r * 2)
    }
    c.globalAlpha = 1
    // Elliptical reflections just under the moving meniscus.
    for (let j = 0; j < 90; j++) {
      const [a, b, z, q] = foam[j]
      const u = (a + 0.018 * cos(p + z * 4) + 1) % 1
      const y = surface(u) + edge * b * b
      const slope = Math.atan2(surface(u + 0.003) - surface(u - 0.003), 0.006 * w)
      c.fillStyle = 'rgba(255,221,157,' + 0.46 * q * q + ')'
      c.beginPath()
      c.ellipse(u * w, y, (2 + z * 13) * unit, unit * (0.25 + b), slope, 0, tau)
      c.fill()
    }
    c.clip(main)
    // Entrained air descends below the impact, rolls outward and rises.
    const fizz = ease(p, 65.2, 65.75) * (1 - ease(p, 74.9, 76.9))
    if (fizz) {
      for (let i = 0; i < 148; i++) {
        const [a, b, z, q] = foam[i]
        const t = (a + p * (0.34 + 0.16 * b)) % 1
        const spread = (0.009 + 0.096 * t) * depth
        const px = w * contact + spread * ((b - 0.5) * 2 + 0.22 * sin(t * 9 + z * 13))
        const py = surface(px / w) + depth * (0.005 + (0.035 + 0.128 * z) * sin(PI * t))
        const r = unit * (0.9 + 3.4 * q * q)
        c.globalAlpha = fizz * (0.3 + 0.68 * q)
        c.drawImage(sprite, px - r, py - r, r * 2, r * 2)
      }
      c.globalAlpha = 1
    }
    title(true)
    c.restore()
    // A narrow refracted band follows the same surface as the colour boundary.
    c.save()
    const band = profile(0, -3 * unit)
    band.addPath(profile(0, 9 * unit))
    c.clip(band, 'evenodd')
    title(true, unit * 7 * sin(p * 2), -4 * unit)
    c.restore()
    for (const [off, tint, line] of [
      [0, '#ffd191', 1.8],
      [3, '#ffcf803f', 3],
      [7, '#ffcd812f', 1],
    ]) {
      c.strokeStyle = tint
      c.lineWidth = line * unit
      const rim = off ? profile(0, off * unit, off * 0.24) : main
      c.save()
      c.beginPath()
      c.rect(1, 0, w - 2, h)
      c.clip()
      c.stroke(rim)
      c.restore()
    }
    if (force) {
      c.globalAlpha = force
      for (const [a, b, z] of spray) {
        const t = (p * (0.73 + b * 0.54) + a) % 1
        const pos = contact + ((a < 0.5 ? -1 : 1) * (0.018 + 0.057 * t * b) * depth) / w
        const y = surface(pos) - depth * (0.016 + 0.037 * z) * 4 * t * (1 - t)
        drawDrop(w * pos, y, unit * (0.5 + b * 1.4) * sin(PI * t), 1.2)
      }
      c.globalAlpha = 1
    }
  }
  return { resize, paint }
}
