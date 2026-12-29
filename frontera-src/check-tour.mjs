// Sample the actual guide, camera and native collision data without a GPU.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Scene } from 'three'
import createIsland from '../public/frontera/island.js'

const bytes = await readFile(new URL('../public/frontera/island.wasm', import.meta.url))
const game = await createIsland({locateFile: () => 'data:application/wasm;base64,' + bytes.toString('base64')})
assert.equal(game._island_init(), 1)
const houses = Array.from({ length: 10 }, (_, i) => ({
  doorX: game._house(i, 7), doorZ: game._house(i, 8), yaw: game._house(i, 3)
}))
const motion = {matches: false}
globalThis.matchMedia = () => motion
const {createVisit} = await import('../frontera/tour.js')
const expected = ['hermes', 'software-factory', 'bastion-one', 'frontera']

for (const [width, height, reduce] of [[1152,700,false],[390,844,false],[390,844,true]]) {
  globalThis.innerWidth = width
  globalThis.innerHeight = height
  motion.matches = reduce
  const scene = new Scene()
  let state
  const opened = []
  const visit = createVisit(scene, game, houses, {
    publish: s => { state = s },
    open: slug => opened.push(slug)
  })
  const guide = scene.getObjectByName('Matthew')
  let pose
  for (let frame=0; frame<3000; frame++) {
    const previous = pose
    pose = visit.update(1/60, 0, 0)
    if (state.phase === 'greeting' && reduce) {
      visit.action('next')
      continue
    }
    if (state.phase === 'walking' || state.phase === 'stop') {
      for (const {x,z} of [pose, guide.position]) {
        game._resolve(x,z)
        assert(Math.hypot(game._resolved(0)-x, game._resolved(1)-z)<.05, 'Path through a house')
        const safe = visit.collide(x,z)
        assert(Math.hypot(safe.x-x, safe.z-z)<.05, 'Path through an exhibit')
      }
      const dx = pose.x-guide.position.x, dz = pose.z-guide.position.z
      assert(Math.hypot(dx,dz)>1.8, 'Guide too close')
      assert(Math.cos(Math.atan2(dx,dz)-pose.yaw)>Math.cos(width===390?.42:.73), 'Guide outside frame')
      if (!reduce) assert(Math.cos(previous.yaw-pose.yaw)>Math.cos(2.5/60), 'Camera turns too quickly')
    }
    if (state.phase === 'stop') {
      assert.equal(state.near, expected[opened.length])
      visit.action('interact')
      visit.action('next')
      if (state.phase === 'free') break
    }
  }
  assert.deepEqual(opened, expected)
  assert.equal(state.phase, 'free')
  visit.action('resume')
  assert.equal(state.phase, 'greeting')
  console.log(width, height, reduce ? 'reduced' : 'animated', 'four exhibits, clearance, framing and restart passed.')
}
