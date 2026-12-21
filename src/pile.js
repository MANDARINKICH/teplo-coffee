import url from './pour.bin?url'

export function makePile(machine) {
  const canvas = document.createElement('canvas')
  canvas.className = 'pile'
  canvas.width = 524
  canvas.height = 2161
  machine.append(canvas)
  const c = canvas.getContext('2d')
  const glass = c.createLinearGradient(10, 0, 510, 0)
  for (const [x, a] of [
    [0, 0],
    [0.055, 0.15],
    [0.095, 0.02],
    [0.13, 0.21],
    [0.18, 0.05],
    [0.3, 0],
    [0.75, 0],
    [0.83, 0.12],
    [0.9, 0],
    [0.97, 0.16],
    [1, 0],
  ])
    glass.addColorStop(x, 'rgba(255,244,226,' + a + ')')
  const shade = c.createLinearGradient(0, 40, 0, 366)
  shade.addColorStop(0, '#1d100700')
  shade.addColorStop(0.7, '#1d10072c')
  shade.addColorStop(1, '#0e0703ad')
  const images = [new URL('./bean.webp', import.meta.url), new URL('./bean2.webp', import.meta.url)].map(
    (src) => {
      const img = new Image()
      img.src = src
      return img
    },
  )
  let data,
    count,
    frames,
    last = -1
  const ready = Promise.all([
    fetch(url).then((r) => r.arrayBuffer()),
    ...images.map((i) => i.decode()),
  ]).then(([buffer]) => {
    data = new DataView(buffer)
    count = data.getUint16(0, true)
    frames = data.getUint16(2, true)
  })
  function render(progress) {
    if (!data) return
    const position = progress * (frames - 1)
    const frame = Math.floor(position),
      fraction = position - frame
    if (position === last) return
    last = position
    const offsets = []
    const start = 4 + frame * count * 8
    for (let o = start; o < start + count * 8; o += 8) if (data.getUint8(o + 7)) offsets.push(o)
    offsets.sort((a, b) => data.getUint8(a + 4) - data.getUint8(b + 4))
    c.resetTransform()
    c.clearRect(0, 0, 524, 2161)
    c.translate(0, 1792)
    c.save()
    c.beginPath()
    c.moveTo(20, -1792)
    c.lineTo(504, -1792)
    c.lineTo(504, 276)
    c.lineTo(360, 360)
    c.lineTo(164, 360)
    c.lineTo(20, 276)
    c.clip()
    for (const o of offsets) {
      // Interpolate the baked poses. Orientations wrap at +/- pi.
      const n = fraction ? o + count * 8 : o
      const z = (data.getUint8(o + 4) * (1 - fraction) + data.getUint8(n + 4) * fraction - 128) / 48
      const x = 262 + (data.getInt16(o, true) * (1 - fraction) + data.getInt16(n, true) * fraction) / 10
      const y =
        354 -
        (data.getInt16(o + 2, true) * (1 - fraction) + data.getInt16(n + 2, true) * fraction) / 10 +
        z * 6
      const tilt = (data.getUint8(o + 6) * (1 - fraction) + data.getUint8(n + 6) * fraction - 120) / 119
      const angle = (128 - data.getUint8(o + 5)) / 40
      const delta = (data.getUint8(o + 5) - data.getUint8(n + 5)) / 40
      const rotation = angle + fraction * (delta - Math.round(delta / (2 * Math.PI)) * 2 * Math.PI)
      const size = data.getUint8(o + 7) * 0.239
      const length = size * (1.46 - 0.49 * tilt * tilt)
      c.save()
      c.translate(x, y)
      c.rotate(rotation)
      c.drawImage(images[((o - start) / 8) % 2], -size / 2, -length / 2, size, length)
      c.restore()
    }
    c.globalCompositeOperation = 'source-atop'
    c.fillStyle = shade
    c.fillRect(0, 40, 524, 326)
    c.fillStyle = glass
    c.fillRect(0, 44, 524, 322)
    c.restore()
    c.beginPath()
    c.ellipse(262, 36, 244, 22, 0, 0, Math.PI)
    c.strokeStyle = '#fff9e289'
    c.lineWidth = 3
    c.stroke()
  }
  return { canvas, ready, render }
}
