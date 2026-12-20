import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
gsap.registerPlugin(ScrollTrigger)
const $ = (q) => document.querySelector(q)
document.documentElement.classList.remove('starting')
const stage = $('.stage'),
  canvas = $('canvas'),
  ctx = canvas.getContext('2d')
const move = (el, x, y, extra = '') => {
  el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) ' + extra
}
const alpha = (el, v) => {
  el.style.opacity = v
  el.style.visibility = v > 0 ? 'visible' : 'hidden'
}
const mix = (from, to, n) => from + (to - from) * n
const limit = (x) => Math.max(0, Math.min(1, x))
const ramp = (x, a, b) => limit((x - a) / (b - a))
const ease = (x, a, b) => {
  const u = ramp(x, a, b)
  return u * u * (3 - 2 * u)
}
const path = (target, d) => target.setAttribute('d', d)
let w, h, mobile, f, k, g, scale
const state = { p: 0, entrance: 0 }
const burr = $('.burr'),
  cone = $('.cone'),
  kettle = $('.kettle'),
  grounds = $('.grounds')
function measure() {
  w = stage.clientWidth
  h = stage.clientHeight
  mobile = matchMedia('(max-aspect-ratio:4/5)').matches
  f = Math.min(w * (mobile ? 0.68 : 0.33), h * (mobile ? 0.405 : 0.47))
  k = Math.min(w * (mobile ? 0.76 : 0.47), h * (mobile ? 0.43 : 0.64))
  g = Math.min(w * 0.41, h * 0.31)
  for (const [el, width] of [
    [burr, g],
    [cone, f],
    [kettle, k],
  ])
    el.style.width = width + 'px'
  scale = Math.min(1.5, devicePixelRatio)
  canvas.width = w * scale
  canvas.height = h * scale
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  placeMenu()
}
let seed = 302
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const grinds = Array.from({ length: 470 }, () => ({
  u: rand(),
  x: rand() - 0.5,
  r: rand() * 1.9 + 0.45,
  speed: rand() * 0.45 + 0.75,
}))
function grind(p, start, end) {
  for (const dot of grinds) {
    const t = (p - 27) * 0.18 * dot.speed - dot.u
    if (t < 0 || t > 1 || end < start) continue
    ctx.fillStyle = dot.r > 1.8 ? '#381809' : '#763d19'
    const x = w / 2 + dot.x * f * (0.12 + 0.32 * t)
    ctx.fillRect(x, mix(start, end, t * t), dot.r * 1.25, dot.r * 1.65)
  }
}
const waves = [$('#flood path'), $('#crest')]
const original = $('.liquid text').cloneNode(true)
original.setAttribute('fill', '#372016')
$('.liquid').insertBefore(original, $('#water'))
const liquidText = [original, $('.liquid g[clip-path] text')]
function liquid(p, tip) {
  const visible = ease(p, 61, 66) * (1 - ease(p, 80, 85))
  for (const el of liquidText) alpha(el, visible)
  const x = w / 2,
    level = h * (1.15 - 0.33 * ease(p, 55, 64) - 0.95 * ease(p, 71, 81) + 1.2 * ease(p, 82, 92))
  const amp = h * (0.012 + 0.085 * ease(p, 68.4, 75) * (1 - ease(p, 78, 82)))
  const wave =
    'M-5 ' +
    (level + amp) +
    ' Q ' +
    w * 0.25 +
    ' ' +
    (level - amp * 2) +
    ' ' +
    x +
    ' ' +
    level +
    ' T ' +
    (w + 5) +
    ' ' +
    (level - amp) +
    ' V' +
    (h + 200) +
    ' H-5Z'
  for (const el of waves) path(el, wave)
  const ring = $('#ring'),
    pour = $('#pour')
  let splash = 0
  $('.drips')
    .querySelectorAll('use')
    .forEach((el, i) => {
      const start = 64 + i * 2.15,
        t = ramp(p, start, start + 4.4)
      const size = Math.min(1.4, w / 430) * ease(p, start - 0.75, start + 0.25)
      alpha(el, t < 1 ? 1 : 0)
      el.setAttribute(
        'transform',
        'translate(' + x + ' ' + mix(tip + size * 10, level, t * t) + ') scale(' + size + ')',
      )
      const a = ramp(p, start + 4.4, start + 6.2)
      if (a > 0 && a < 1) splash = a
    })
  ring.setAttribute('cx', x)
  ring.setAttribute('cy', level)
  ring.setAttribute('rx', w * 0.145 * splash)
  ring.setAttribute('ry', h * 0.035 * splash)
  alpha(ring, splash ? 1 - splash : 0)
  path(pour, 'M' + x + ' ' + (tip - 2) + ' V' + mix(tip, level + 3, ease(p, 71, 73)))
  pour.setAttribute('stroke-width', Math.min(14, w * 0.018) * ease(p, 70, 73) * (1 - ease(p, 77, 81)))
}
let cleared = true
function paint() {
  const p = state.p,
    x = w / 2
  if (p >= 9) $('#brew').hidden = false
  if (p >= 58) finish.hidden = false
  const warm = ease(p, 27, 42) * (1 - ease(p, 56, 68))
  stage.style.backgroundColor = 'rgba(235,198,163,' + warm + ')'
  if (p >= 9) burr.hidden = false
  const gy = h * (1.12 - 0.5 * ease(p, 12, 24) - 0.98 * ease(p, 27, 41))
  move(burr, x - g / 2, gy - g * 0.51, 'rotate(' + (p - 22) * 11 + 'deg)')
  alpha(burr, ease(p, 16, 19) * (1 - ease(p, 36, 41)))
  alpha($('#grind h2'), ease(p, 16, 22) * (1 - ease(p, 27, 35)))
  move($('#grind h2'), 0, -h * 0.4 * ease(p, 25, 36), 'translate(-50%,-50%)')
  const brewY = mobile ? 0.61 : 0.56
  const mouth =
    h *
    (1.15 - (1.15 - brewY) * ease(p, 25, 42) - (brewY - 0.03) * ease(p, 55, 66) - 0.5 * ease(p, 66, 79))
  const tip = mouth + f * 0.737
  move(cone, x - f * 0.45, mouth - f * 0.182)
  alpha(cone, ease(p, 23, 26) * (1 - ease(p, 76, 80)))
  const wet = ease(p, 45, 54)
  grounds.style.transform = 'scale(' + ease(p, 32, 41) + ')'
  grounds.style.setProperty('--wet', wet)
  alpha($('.steam'), wet * (1 - ease(p, 55, 64)))
  const pour = ease(p, 39, 47) * (1 - ease(p, 53, 60))
  const kx = x + mix(w * 0.6, k * (mobile ? 0.17 : 0.31), pour),
    ky = mouth - f * 0.15 - mix(k * 0.05, k * 0.41, pour)
  move(kettle, kx - k * 0.032, ky - k * 0.196, 'rotate(' + -21 * pour + 'deg)')
  kettle.style.transformOrigin = '3.2% 26.6%'
  alpha(kettle, pour)
  const flow = ease(p, 45, 47) * (1 - ease(p, 53, 55))
  alpha($('#water'), flow)
  for (const el of $('#water').children)
    path(el, 'M' + kx + ' ' + ky + ' Q' + (x + 2) + ' ' + ky + ' ' + x + ' ' + (mouth + 3))
  alpha($('.caption'), ease(p, 36, 43) * (1 - ease(p, 54, 60)))
  move($('.caption'), 0, h * (0.12 * (1 - ease(p, 36, 44)) - 0.13 * ease(p, 54, 60)))
  if (p > 26 && p < 43) {
    ctx.clearRect(0, 0, w, h)
    cleared = false
    grind(p, gy + g * 0.39, mouth)
  } else if (!cleared) {
    ctx.clearRect(0, 0, w, h)
    cleared = true
  }
  alpha($('.liquid'), ease(p, 42, 45) * (1 - ease(p, 91, 93)))
  if (p > 42 && p < 93) liquid(p, tip)
  bookends(p, gy)
}

const menu = $('#menu'),
  journey = $('#journey'),
  finish = $('#finish')
const machine = $('.machine'),
  hello = $('#hello'),
  header = $('header')
// Share the loaded image across all three masks, including in the standalone HTML.
for (const side of ['left', 'right']) {
  const panel = machine.querySelector('.hopper').cloneNode()
  panel.className = side
  machine.append(panel)
}
const beans = [new URL('./bean.webp', import.meta.url), new URL('./bean2.webp', import.meta.url)].map(
  (url) => {
    const image = new Image()
    image.onload = () => {
      if (state.p < 18) paint()
    }
    image.src = url
    return image
  },
)
const batch = Array.from({ length: 28 }, (_, i) => ({
  x: rand() - 0.5,
  delay: i / 35,
  spin: rand() * 8,
  r: rand() * 0.05 + 0.056,
}))
function placeMenu() {
  if (!mobile) {
    if (menu.parentNode !== finish) finish.append(menu)
  } else if (menu.parentNode === finish) {
    journey.after(menu)
    menu.removeAttribute('style')
  }
}
function rain(p, x, y, width) {
  for (const [i, dot] of batch.entries()) {
    const img = beans[i % 2]
    const time = mobile ? (p - 2) * 0.18 : state.entrance * 1.25 + p * 0.098
    const t = (time - dot.delay) / 0.47
    if (t <= 0 || t >= 1 || !img.naturalWidth) continue
    const r = width * dot.r
    ctx.save()
    ctx.translate(x + dot.x * width * (1.15 - 0.38 * t), mix(-r, y + width * 0.39, t * t))
    ctx.rotate(dot.spin + t * 3)
    ctx.globalAlpha = 1 - ease(t, 0.87, 1)
    ctx.drawImage(img, -r / 2, -r * 0.63, r, r * 1.26)
    ctx.restore()
  }
}
let origin
function bookends(p, gy) {
  const reveal = mobile ? ease(p, 0, 6) : 1
  const exit = ease(p, 1, 17),
    open = ease(p, 17, 25)
  machine.classList.toggle('split', p >= 14)
  const width = mobile ? Math.min(0.48 * w, 0.25 * h) : Math.min(0.36 * w, 0.409 * h)
  const mx = mix(w * (mobile ? 0.736 : w / h < 1.2 ? 0.724 : 0.65), w / 2, exit)
  const my =
    mix((mobile ? 0.51 : 0.17) * h, h * 0.62 - width * 1.34, exit) -
    ease(p, 26, 38) * h +
    (1 - reveal) * h * 0.55
  hello.inert = exit > 0.8
  alpha(hello, 1 - exit)
  move(hello, 0, -exit * h * 0.37)
  alpha($('.hours'), mobile ? 1 - ease(p, 0, 3) : 1)
  alpha(machine, reveal * (1 - ease(p, 26, 35)))
  machine.style.width = width + 'px'
  move(machine, mx - width / 2, my)
  move($('.hopper'), 0, -open * h * 0.74)
  const distance = open * Math.min(w * 0.28, width * 0.75)
  move($('.left'), -distance, 0)
  move($('.right'), distance, 0)
  if (p < 18) {
    ctx.clearRect(0, 0, w, h)
    cleared = false
    origin = [mx, my, width]
    if (mobile || state.entrance < 1) rain(p, mx, my, width)
  }
  if (p > 16 && p < 28)
    move(
      burr,
      w / 2 - g / 2,
      mix(my + width * 1.33, gy, ease(p, 18, 24)) - g * 0.51,
      'rotate(' + (p - 22) * 11 + 'deg)',
    )
  const end = ease(p, 82, 92)
  alpha(finish, end)
  move($('.serving'), 0, h * 0.36 * (1 - end), 'translateY(-50%)')
  move($('.bun'), -w * 0.18 * (1 - ease(p, 89, 97)), 0)
  if (!mobile) {
    const sheet = ease(p, 87, 98)
    alpha(menu, sheet)
    move(menu, w * 0.63 * (1 - sheet), 0, 'translateY(-50%) rotate(' + (1.6 + 7 * (1 - sheet)) + 'deg)')
    menu.style.setProperty('--shine', mix(-100, 100, ease(p, 93, 99)) + '%')
  }
  header.classList.toggle('dark', p >= 79 && p < 85)
}
const anchors = { home: 0, grind: 24, brew: 50, drop: 72, finish: 96, menu: 100 }
function go(id) {
  const target = document.getElementById(id)
  if (!target) return
  if (Object.hasOwn(anchors, id) && !(mobile && id === 'menu')) {
    const p = anchors[id]
    scrollTo({ top: Math.round((trigger.end * p) / 100), behavior: 'instant' })
    trigger.update()
    trigger.getTween()?.progress(1)
    timeline.progress(p / 100)
  } else target.scrollIntoView({ block: 'start', behavior: 'instant' })
}
document.documentElement.classList.add('motion')
burr.hidden = true
$('#brew').hidden = true
finish.hidden = true
measure()
const timeline = gsap.to(state, { p: 100, ease: 'none', paused: true, onUpdate: paint })
const trigger = ScrollTrigger.create({
  trigger: journey,
  start: 'top top',
  end: 'bottom bottom',
  scrub: matchMedia('(pointer: coarse)').matches ? 0.32 : 0.55,
  animation: timeline,
  onRefresh() {
    measure()
    paint()
  },
})
paint()
gsap.to(state, {
  entrance: 1,
  duration: 1.55,
  ease: 'none',
  onUpdate() {
    if (!mobile && state.p < 18 && origin) {
      ctx.clearRect(0, 0, w, h)
      rain(state.p, ...origin)
    }
  },
})
let playback
const main = $('main')
function cancelPlayback() {
  if (!playback) return
  playback.kill()
  playback = null
  main.style.removeProperty('opacity')
}
function openMenu() {
  if (playback) return
  for (const image of finish.querySelectorAll('img')) image.loading = 'eager'
  const cursor = { p: 82, y: 0 }
  function seek() {
    scrollTo({ top: Math.round((trigger.end * cursor.p) / 100), behavior: 'instant' })
    trigger.update()
    trigger.getTween()?.progress(1)
    timeline.progress(cursor.p / 100)
  }
  playback = gsap.timeline({
    onComplete() {
      playback = null
      main.style.removeProperty('opacity')
      menu.focus({ preventScroll: true })
    },
  })
  playback
    .to(main, { opacity: 0, duration: 0.28, ease: 'power1.in' })
    .call(seek)
    .to(main, { opacity: 1, duration: 0.35 }, 'finale')
    .to(cursor, { p: 100, duration: 1.9, ease: 'sine.inOut', onUpdate: seek }, 'finale')
  if (mobile) {
    playback
      .call(() => {
        cursor.y = scrollY
      })
      .to(cursor, {
        y: () => scrollY + menu.getBoundingClientRect().top - h * 0.12,
        duration: 0.85,
        ease: 'power2.inOut',
        onUpdate() {
          scrollTo({ top: cursor.y, behavior: 'instant' })
        },
      })
  }
}
for (const name of ['wheel', 'touchstart', 'keydown', 'popstate', 'orientationchange']) {
  window.addEventListener(name, cancelPlayback, { passive: true })
}
if (location.hash) go(location.hash.slice(1))
for (const a of document.querySelectorAll('a[href^="#"]')) {
  a.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault()
    if (location.hash !== a.hash) history.pushState(null, '', a.hash)
    if (a.hash === '#menu') return openMenu()
    cancelPlayback()
    go(a.hash.slice(1))
    const target = $(a.hash)
    target.tabIndex = -1
    target.focus({ preventScroll: true })
  })
}
window.addEventListener('popstate', () => go(location.hash.slice(1) || 'home'))
