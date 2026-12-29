// Sample the actual guide, camera and native collision data without a GPU.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PerspectiveCamera, Scene, Vector2 } from 'three'
import stations from '../frontera/stations.js'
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
const expected = ['bio', 'hermes', 'software-factory', 'bastion-one', 'frontera']
assert.deepEqual(stations.map(s=>s.key), expected)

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
  const book = scene.getObjectByName('Exhibit bio')
  assert(book, 'Missing biography exhibit')
  const stopsAt = []
  let pose
  for (let frame=0; frame<60*40; frame++) {
    const previous = pose
    pose = visit.update(1/60, 0, 0)
    if (state.phase === 'greeting' && reduce) {
      visit.action('next')
      continue
    }
    if (state.phase === 'walking' || state.phase === 'stop') {
      for (const {x,z} of [pose, guide.position]) {
        assert(Math.abs(z-15.5)>=1.36 || Math.abs(Math.abs(x)-2.91)>=1.56, 'Path through an entrance pier')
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
      assert.equal(state.index, opened.length)
      if (state.index === 0) {
        const angle = Math.atan2(pose.x-book.position.x, pose.z-book.position.z)
        assert(Math.cos(angle-pose.yaw) > Math.cos(.24), 'Book outside central frame')
        assert(Math.cos(angle-book.rotation.y) > Math.cos(.28), 'Book turned away from visitor')
      }
      stopsAt.push((frame/60).toFixed(2))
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
  visit.action('next')
  visit.action('skip')
  assert.equal(state.near, 'bio')
  const camera = new PerspectiveCamera(60, width / height, .1, 50)
  const eye = visit.update(1/60, 0, 0)
  camera.position.set(eye.x,game._height(eye.x,eye.z)+1.62,eye.z)
  camera.lookAt(book.position.x,book.position.y+1.48,book.position.z)
  camera.updateMatrixWorld()
  scene.updateMatrixWorld()
  visit.tap(camera,new Vector2(0,1))
  assert.equal(opened.length,expected.length,'Empty sky should not open anything')
  visit.tap(camera,new Vector2(0,0))
  assert.equal(opened.length,expected.length+1)
  assert.equal(opened.at(-1),'bio')
  visit.manual()
  visit.update(1/60, book.position.x+1.2, book.position.z+1.2)
  assert.equal(state.phase, 'free')
  assert.equal(state.near, 'bio')
  visit.action('interact')
  assert.equal(opened.at(-1), 'bio')
  console.log(width, height, reduce ? 'reduced' : 'animated', 'five exhibits, clearance, framing and restart passed at', stopsAt.join(', '), 's')
}
