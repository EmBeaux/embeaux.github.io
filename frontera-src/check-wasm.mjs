// Run with Node 18+ from the site checkout. No game install or browser needed.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import createIsland from '../public/frontera/island.js'

const bytes = await readFile(new URL('../public/frontera/island.wasm', import.meta.url))
const game = await createIsland({
  locateFile: () => 'data:application/wasm;base64,' + bytes.toString('base64'),
})
assert.equal(game._island_init(), 1)
assert.equal(game._height(0, 0), 6)
const types = new Set()
for (let i=0; i<10; ++i) {
  const [x,y,z,,width,depth,type,,,height] = Array.from({length:10}, (_,j) => game._house(i,j))
  assert.equal(y, game._height(x,z))
  assert(width>0 && depth>0 && height>0)
  types.add(type)
  game._resolve(x,z)
  assert(Math.hypot(game._resolved(0)-x, game._resolved(1)-z)>.35)
}
assert.deepEqual([...types].sort(), [0,1,2,3,4,5,6])

function poses(time) {
  game._sample(time)
  return Array.from({length:5}, (_,i) =>
    Array.from({length:9}, (_,j) => game._resident(i,j)))
}
const start = poses(19)
assert(start.every(row => row[5]>.5))
assert.deepEqual(start, poses(79))
const distance = Array(5).fill(0)
let previous = poses(0)
for(let i=1; i<600; ++i) {
  const current=poses(i/10)
  current.forEach((row,id)=>{
    assert(row.every(Number.isFinite))
    assert(Math.hypot(row[0], row[2]) < 29, 'Resident beyond the safe island core')
    distance[id]+=Math.hypot(row[0]-previous[id][0],row[2]-previous[id][2])
  })
  previous=current
}
assert(distance.every(m=>m>1))
console.log('Island, ten exterior colliders and five repeating schedules passed.')
