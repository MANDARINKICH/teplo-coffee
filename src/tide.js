const { sin, cos, PI, exp } = Math
const tau = 2 * PI
// Release, impact, relative volume and lateral drift. All clocks use scroll progress.
const drops = [
  [63.6, 67.55, 1, -0.005],
  [66.15, 69.78, 0.74, 0.009],
  [68.05, 71.68, 0.94, -0.008],
  [70.65, 73.64, 0.67, 0.006],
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
    const radius = unit * 8.6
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
    // Displace the actual liquid boundary: cavity, flared shoulders, then a rebound jet.
    const impacts = []
    for (const [, hit, size, dx] of drops) {
      const age = p - hit
      if (age <= 0 || age >= 2.4) continue
      const spread = 0.016 + 0.045 * age
      impacts.push({
        age,
        size,
        dx,
        spread,
        hollow: 0.049 * ease(age, 0, 0.19) * (1 - ease(age, 0.2, 0.61)),
        crown: 0.055 * ease(age, 0, 0.28) * (1 - ease(age, 0.32, 1.05)),
        jet: 0.097 * ease(age, 0.35, 0.8) * (1 - ease(age, 0.8, 1.76)),
      })
    }
    function splash(u) {
      let displacement = 0
      for (const a of impacts) {
        const d = ((u - 0.5 - a.dx) * w) / depth
        if (Math.abs(d) > 0.24) continue
        const left = (d + a.spread) / 0.014,
          right = (d - a.spread * 1.22) / 0.018
        const centre = (d - 0.007 * sin(a.age * 4)) / (0.01 + 0.009 * a.age)
        displacement +=
          depth *
          a.size *
          (a.hollow * exp((-d * d) / 0.00039) -
            a.crown * (exp(-left * left) + 0.72 * exp(-right * right)) -
            a.jet * (0.73 * exp(-centre * centre) + 0.27 * exp(-centre * centre * 0.15)))
      }
      return displacement
    }
    // Travelling ripples decay with distance and time.
    const ripple = (u) => {
      let y = 0
      for (const [, hit, size, dx] of drops) {
        const age = p - hit
        if (age <= 0 || age > 5) continue
        const d = Math.abs(u - 0.5 - dx) - age * 0.148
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
    const count = impacts.length ? Math.max(260, Math.ceil(w / 3)) : Math.ceil(w / (moving ? 10 : 5))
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
      c.textAlign = mobile ? 'center' : 'right'
      c.fillText('Капля', mobile ? x : w * 0.445, y + sin(p) * sway, mobile ? w * 0.88 : w * 0.41)
      c.fillStyle = wet ? '#f7bd83' : '#8a3c20'
      c.font = 'italic 900 ' + size * 0.94 + 'px Alegreya,Georgia'
      c.textAlign = mobile ? 'center' : 'left'
      c.fillText(
        'за  каплей',
        mobile ? x : w * 0.53,
        y + (mobile ? size * 0.91 : 0) + cos(p) * sway,
        mobile ? w * 0.91 : w * 0.42,
      )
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
    // The head accelerates before the trailing filament pinches free.
    for (const [start, hit, size, dx] of drops) {
      if (p < start - 0.75 || p > hit + 0.95) continue
      const t = ramp(p, start, hit),
        grow = ease(p, start - 0.75, start)
      const r = radius * size * grow
      if (!r) continue
      const bottom = surface(0.5 + dx)
      const y = tip + r * 2.7 + (bottom - tip - r * 2.7) * t * t
      const xx = x + w * dx * t * t
      const tail = ease(p, start + 2.18, hit + 0.95)
      const top = tip - 2 + tail * (bottom - tip + 5)
      const reach = y - top
      if (reach <= 0) continue
      const root = x + (xx - x) * tail
      const thickness = r * (0.44 + 0.09 * sin(p * 6)) * (1 - 0.64 * sin(PI * tail))
      const bulb = r * (1 - 0.68 * ease(t, 0.78, 1))
      const tint = color(c.createLinearGradient(xx - r, 0, xx + r, 0), [
        [0, '#773009'],
        [0.26, '#ce7636'],
        [0.46, '#632205'],
        [0.8, '#421603'],
        [1, '#a24b0a'],
      ])
      c.fillStyle = tint
      c.beginPath()
      c.moveTo(root - thickness, top)
      c.bezierCurveTo(
        root - thickness * 0.55,
        top + reach * 0.46,
        xx - bulb * 0.34,
        y - bulb * 2.9,
        xx - bulb * 0.86,
        y - bulb * 0.58,
      )
      c.bezierCurveTo(
        xx - bulb * 1.52,
        y + bulb * 1.76,
        xx + bulb * 1.4,
        y + bulb * 1.64,
        xx + bulb * 0.85,
        y - bulb * 0.6,
      )
      c.bezierCurveTo(
        xx + bulb * 0.45,
        y - bulb * 2.8,
        root + thickness * 0.64,
        top + reach * 0.36,
        root + thickness,
        top,
      )
      c.fill()
      c.beginPath()
      c.moveTo(root - thickness * 0.45, top + 1)
      c.quadraticCurveTo(root - thickness * 0.23, top + reach * 0.52, xx - bulb * 0.46, y)
      c.strokeStyle = '#ffcb8399'
      c.lineWidth = Math.max(0.5, r * 0.14)
      c.stroke()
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
    // Spray follows ballistic arcs and disappears into the local wave on return.
    for (const { age, size, dx } of impacts) {
      const centre = 0.5 + dx
      for (const [a, b, z] of spray) {
        const u = (age - 0.11 * b) / (1.1 + 0.83 * z)
        if (u <= 0 || u >= 1) continue
        const side = a < 0.5 ? -1 : 1
        const pos = centre + ((side * (0.014 + (0.035 + 0.096 * b) * u) * depth) / w) * size
        const y = base(pos) + ripple(pos) - depth * size * 4 * u * (1 - u) * (0.036 + 0.096 * z)
        if (y >= surface(pos)) continue
        drawDrop(
          w * pos,
          y,
          unit * (0.75 + 2.35 * b) * size * (1 - u * u),
          1.25 + 0.64 * z,
          side * (0.5 - u) * 1.48,
        )
      }
    }
  }
  return { resize, paint }
}
