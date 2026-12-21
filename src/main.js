import { startSteam } from './steam.js'
import { makeTide } from './tide.js'
import { makeBrew } from './brew.js'
import { makeGrinder } from './grinder.js'
import { makePile } from './pile.js'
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
let w, h, mobile, f, k, scale
const state = { p: 0, entrance: 0 }
const cone = $('.cone'),
  kettle = $('.kettle')
const brew = makeBrew({ $, ease, mix, move, alpha, kettle })
const tide = makeTide($('.tide'), ease, ramp)
function measure() {
  w = stage.clientWidth
  h = stage.clientHeight
  mobile = matchMedia('(max-aspect-ratio:4/5)').matches
  f = Math.min(w * (mobile ? 0.78 : 0.36), h * (mobile ? 0.42 : 0.53))
  k = Math.min(w * (mobile ? 0.68 : 0.39), h * (mobile ? 0.4 : 0.485))
  for (const [el, width] of [
    [cone, f],
    [kettle, k],
  ])
    el.style.width = width + 'px'
  scale = Math.min(1.5, devicePixelRatio)
  // Grounds only travel in a narrow strip under the axle.
  const strip = Math.min(w, Math.ceil(f * 1.1))
  canvas.style.width = strip + 'px'
  canvas.style.left = (w - strip) / 2 + 'px'
  canvas.width = strip * scale
  canvas.height = h * scale
  ctx.setTransform(scale, 0, 0, scale, ((strip - w) * scale) / 2, 0)
  tide.resize(w, h, scale)
  previousProgress = -1
  placeMenu()
}
const warmth = document.createElement('div')
warmth.className = 'warmth'
stage.prepend(warmth)
let previousProgress = -1
function paint() {
  const p = state.p,
    x = w / 2
  if (previousProgress === p) return
  const prev = previousProgress
  previousProgress = p
  if (p >= 9 && $('#brew').hidden) {
    $('#brew').hidden = false
    for (const image of $('#brew').querySelectorAll('img')) image.loading = 'eager'
  }
  if (p >= 58 && finish.hidden) {
    finish.hidden = false
    for (const image of finish.querySelectorAll('img')) image.loading = 'eager'
  }
  const warm = ease(p, 26, 30) * (1 - 0.47 * ease(p, 56, 67)) * (1 - ease(p, 81, 91))
  warmth.style.opacity = warm
  const brewY = mobile ? 0.63 : 0.55
  const mouth =
    h *
    (1.15 - (1.15 - brewY) * ease(p, 25, 42) - (brewY - 0.03) * ease(p, 55, 66) - 0.5 * ease(p, 66, 79))
  const zoom = 1 + 0.22 * ease(p, 58, 68)
  const tip = mouth + f * 0.716
  move(cone, x - f * 0.455, mouth - f * 0.153, 'scale(' + zoom + ')')
  alpha(cone, ease(p, 23, 26) * (1 - ease(p, 76, 80)))
  brew(p, w, h, f, k, mobile, mouth)
  alpha($('.liquid'), ease(p, 42, 45) * (1 - ease(p, 91, 93)))
  tide.paint(p, tip, mobile)
  bookends(p, mouth, prev)
}

const menu = $('#menu'),
  journey = $('#journey'),
  finish = $('#finish')
const machine = $('.machine'),
  hello = $('#hello'),
  header = $('header')
const pile = makePile(machine)
const grinder = makeGrinder({ machine, ctx, pile, move, alpha, mix, ease })
function placeMenu() {
  if (!mobile) {
    if (menu.parentNode !== finish) finish.append(menu)
  } else if (menu.parentNode === finish) {
    journey.after(menu)
    menu.removeAttribute('style')
  }
}
function drawBeans() {
  if (state.p < 25)
    pile.render(
      mobile ? ease(state.p, 4, 17) : mix(0.127, 1, Math.max(state.entrance, ease(state.p, 0, 14))),
    )
}
const cup = $('.cup'),
  bun = $('.bun'),
  heading = $('.serving h2')
const showSteam = startSteam($('.aroma'))
function bookends(p, mouth, prev) {
  const exit = ease(p, mobile ? 0 : 3, mobile ? 9 : 15)
  hello.inert = exit > 0.8
  alpha(hello, 1 - exit)
  move(hello, 0, -exit * h * 0.25)
  grinder(p, w, h, mobile, mouth, f)
  drawBeans()
  header.classList.toggle('dark', p >= 78.9 && p < 84.9)
  if (p < 82 && prev >= 0 && prev < 82) return
  const end = ease(p, 83, 91)
  const placed = ease(p, 84, 94)
  const pastry = ease(p, 86, 96.5)
  alpha(finish, end > 0 ? 1 : 0)
  alpha(cup, end)
  finish.style.setProperty('--served', end)
  showSteam(p > 84)
  alpha(heading, ease(p, 86, 91))
  move(heading, 0, h * 0.078 * (1 - placed))
  move(cup, -w * 0.048 * (1 - placed), h * 0.16 * (1 - placed), 'scale(' + (0.93 + 0.07 * placed) + ')')
  alpha(bun, ease(p, 86, 92))
  move(bun, w * 0.073 * (1 - pastry), h * 0.145 * (1 - pastry), 'rotate(' + 6 * (1 - pastry) + 'deg)')
  if (!mobile) {
    const sheet = ease(p, 86, 98)
    alpha(menu, ease(p, 86, 93))
    move(
      menu,
      w * 0.23 * (1 - sheet),
      h * 0.06 * (1 - sheet),
      'translateY(-50%) rotate(' + (1.35 + 5 * (1 - sheet)) + 'deg)',
    )
    menu.style.setProperty('--shine', mix(-100, 100, ease(p, 92, 99)) + '%')
  }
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
pile.ready.then(() => {
  drawBeans()
  gsap.to(state, {
    entrance: 1,
    duration: 4.25,
    ease: 'none',
    onUpdate() {
      if (!mobile) drawBeans()
    },
  })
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
    // ScrollTrigger has already sampled the rounded scroll position.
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
    .to(cursor, { p: 100, duration: 2.45, ease: 'sine.inOut', onUpdate: seek }, 'finale')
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
