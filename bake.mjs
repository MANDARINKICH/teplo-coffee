import { World, Body, Sphere, Plane, Vec3, SAPBroadphase } from 'cannon-es'
import { writeFileSync } from 'node:fs'
// Units are 1/100 of a hopper artwork pixel. Y is vertical, Z points toward the viewer.
const world = new World({ gravity: new Vec3(0, -54, 0), allowSleep: true })
world.broadphase = new SAPBroadphase(world)
world.defaultContactMaterial.friction = 0.46
world.defaultContactMaterial.restitution = 0.115
world.solver.iterations = 8
function plane(x, y, z, n) {
  const b = new Body({ mass: 0, shape: new Plane(), position: new Vec3(x, y, z) })
  b.quaternion.setFromVectors(new Vec3(0, 0, 1), n.unit())
  world.addBody(b)
}
plane(0, 0, 0, new Vec3(0, 1, 0))
for (let i = 0; i < 16; i++) {
  const a = (i * Math.PI) / 8,
    x = Math.cos(a),
    z = Math.sin(a)
  plane(2.28 * x, 0, 2.28 * z, new Vec3(-x, 0, -z))
  plane(0.87 * x, 0, 0.87 * z, new Vec3(-x * 0.53, 1, -z * 0.53))
}
let seed = 341
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const beans = [],
  count = 418,
  frames = 225
const out = Buffer.alloc(4 + frames * count * 8)
out.writeUInt16LE(count)
out.writeUInt16LE(frames, 2)
function release(i) {
  const a = i * 2.39996,
    r = 0.94 * Math.sqrt(rand())
  const b = new Body({
    mass: 0.35,
    position: new Vec3(r * Math.cos(a), 20.85 + 0.2 * rand(), r * Math.sin(a)),
    sleepSpeedLimit: 0.26,
    sleepTimeLimit: 0.23,
    linearDamping: 0.09,
    angularDamping: 0.25,
  })
  const radius = 0.145 + rand() * 0.028
  for (const sign of [-1, 1]) b.addShape(new Sphere(radius), new Vec3(0, sign * radius * 0.48, 0))
  b.velocity.set((rand() - 0.5) * 2.1, -4 - rand() * 2, (rand() - 0.5) * 1.6)
  b.angularVelocity.set((rand() - 0.5) * 19, (rand() - 0.5) * 16, (rand() - 0.5) * 23)
  b.quaternion.setFromEuler(rand() * 6, rand() * 6, rand() * 6)
  world.addBody(b)
  beans.push(b)
}
for (let frame = 0; frame < frames; frame++) {
  for (let sub = 0; sub < 3; sub++) {
    const tick = frame * 3 + sub
    if (tick < 414 || [430, 446, 459, 476].includes(tick)) release(beans.length)
    world.step(1 / 144)
  }
  beans.forEach((b, i) => {
    const o = 4 + (frame * count + i) * 8,
      { x, y, z } = b.position,
      q = b.quaternion
    out.writeInt16LE(Math.round(1000 * x), o)
    out.writeInt16LE(Math.round(1000 * y), o + 2)
    out[o + 4] = Math.round(128 + z * 48)
    const u = q.vmult(new Vec3(0, 1, 0))
    out[o + 5] = Math.round(128 + Math.atan2(-u.x, u.y) * 40)
    out[o + 6] = Math.round(120 + u.z * 119)
    out[o + 7] = Math.round(b.shapes[0].radius * 1000)
  })
}
console.log(
  beans.length,
  Math.max(...beans.map((b) => b.position.y)),
  beans.filter((b) => b.sleepState === 2).length,
)
writeFileSync('src/pour.bin', out)
