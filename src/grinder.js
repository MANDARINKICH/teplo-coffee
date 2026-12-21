import { makeDust } from './dust.js'
export function makeGrinder({ machine, ctx, pile, move, alpha, mix, ease }) {
  const parts = Object.fromEntries(
    [...machine.querySelectorAll('.part')].map((el) => [el.classList[1], el]),
  )
  const hopper = machine.querySelector('.hopper'),
    copy = document.querySelector('#grind'),
    roast = document.querySelector('.roast'),
    header = document.querySelector('header')
  const dust = makeDust(ctx, ease)
  let active = true
  return function scene(p, w, h, mobile, mouth, f) {
    if (!active && p > 43) return
    active = p <= 43
    const arrive = mobile ? ease(p, 1, 9) : 1
    const open = ease(p, 16, 24),
      lift = ease(p, 12, 24),
      leave = ease(p, 28, 40)
    const unit = mobile ? Math.min(w * 0.44, h * 0.27) : Math.min(w * 0.253, h * 0.38)
    const size = unit * (1 + open * (mobile ? 0 : 0.14))
    const cy = h * (mix(mobile ? 0.65 : 0.635, 0.435, lift) + 1 - arrive - 0.92 * leave)
    const top = cy - size * 1.24
    alpha(roast, 1 - ease(p, 30, 41))
    header.classList.toggle('coffee', p < 36)
    alpha(machine, arrive * (1 - ease(p, 36, 40)))
    machine.style.setProperty('--shadow', 1 - open)
    machine.style.width = unit + 'px'
    machine.style.transformOrigin = '0 0'
    move(machine, (w - size) / 2, top, 'scale(' + size / unit + ')')
    const rise = -unit * 0.22 * open
    move(hopper, 0, rise)
    move(pile.canvas, 0, rise)
    alpha(copy, ease(p, 14, 20) * (1 - ease(p, 28, 32)))
    move(copy, 0, h * (0.075 * (1 - lift) - 0.55 * leave))
    // Positions relative to the drive axle, in units of one hopper width.
    function place(name, x, y, width, height, angle = 0, extra = '') {
      const el = parts[name]
      el.style.width = width * 100 + '%'
      el.style.height = height * 51.171875 + '%'
      move(
        el,
        unit * (0.5 + x - width / 2),
        unit * (1.24 + y - height / 2),
        'perspective(900px) rotate(' + angle + 'deg) ' + extra,
      )
    }
    const release = ease(p, 13, 19)
    const spread = Math.min((w * 0.326) / size, mobile ? 0.87 : 1.04)
    const spin = Math.max(0, p - 17) * ease(p, 17, 23)
    place('neck', 0, -0.35 - 0.19 * open, 0.58, 0.24)
    place('chute', 0, 0.431 + 0.084 * open, 0.355, 0.355)
    place('ring', 0, 0, 0.739, 0.739, -12 * open)
    place('rotor', 0, 0, 0.463, 0.463, spin * 81)
    for (const side of [-1, 1]) {
      const left = side < 0
      const slide = ease(p, left ? 16 : 16.55, left ? 23.5 : 24)
      const x = mix(0.196, spread, slide)
      const tilt = side * slide
      place(
        left ? 'springA' : 'springB',
        side * 0.19,
        -0.34 - 0.055 * open,
        0.063,
        0.176 + open * 0.114,
        0,
      )
      place(
        left ? 'west' : 'east',
        side * x,
        slide * (left ? 0.01 : -0.03),
        0.416,
        0.813,
        tilt * 7,
        'rotateY(' + tilt * 42 + 'deg)',
      )
      for (let i = 0; i < 2; i++) {
        const loosen = ease(p, 12 + i + side * 0.35, 17 + i)
        const offset = mix(0.328, Math.min(spread + 0.34, (w * 0.435) / size), loosen)
        const bolt = (left ? ['boltA', 'boltB'] : ['boltC', 'boltD'])[i]
        alpha(
          parts[bolt],
          ease(cy + (i ? 1 : -1) * size * (0.294 + 0.058 * loosen), h * 0.095, h * 0.19),
        )
        place(
          bolt,
          side * offset,
          (i ? 1 : -1) * (0.294 + 0.058 * loosen),
          0.088 + 0.133 * loosen,
          0.036 + 0.052 * loosen,
          (left ? 0 : 180) + side * (i ? 16 : -28) * loosen,
          'rotateX(' + loosen * 360 + 'deg)',
        )
      }
    }
    const vanish = ease(p, 19, 25)
    place(
      'dial',
      -release * spread * 0.97,
      -release * 0.54 - vanish * 0.48,
      0.603,
      0.603,
      -release * 133 - vanish * 85,
      'rotateY(' +
        release * 48 +
        'deg) scale(' +
        (1 + 0.15 * Math.sin(release * Math.PI) - 0.34 * release) +
        ')',
    )
    alpha(parts.dial, 1 - vanish)
    dust(p, w, h, size, cy, mouth, f, open)
  }
}
