import { test } from 'node:test'
import assert from 'node:assert/strict'
import { World, importTiled } from '../src/engine/index.ts'
const step = (w, d, ...keys) => w.step(d, new Set(keys), new Set())
const room = {
  id: 'yard',
  spawn: { x: 92, y: 96 },
  bounds: { x: 0, y: 0, w: 400, h: 150 },
  solids: [{ x: 160, y: 0, w: 10, h: 150, unless: 'open' }],
}
test('剧情门在队列全部通过后关闭，恢复存档不能把队员留在墙里', () => {
  const w = new World([room], 2)
  step(w, 1, 'right')
  assert.equal(w.hero.x, 153)
  w.record({ set: 'open' })
  step(w, 0.25, 'right')
  assert.equal(w.hero.x, 185)
  w.record({ clear: 'open' })
  assert.equal(w.room.solids.length, 0)
  assert.ok(w.restore(JSON.parse(JSON.stringify(w.save()))))
  assert.equal(w.room.solids.length, 0)
  step(w, 1, 'right')
  assert.equal(w.room.solids.length, 1)
  step(w, 1.5, 'left')
  assert.equal(w.hero.x, 177)
  assert.ok(w.restore(w.save()))
  assert.equal(w.room.solids.length, 1)
})
test('打开门会使巡逻者重新寻路，移动中的单位也可阻止关门', () => {
  const n = {
    id: 't',
    name: '',
    x: 100,
    y: 80,
    lines: [],
    patrol: { speed: 80, waypoints: [{ x: 300, y: 80 }] },
  }
  const w = new World([{ ...room, npcs: [n] }])
  step(w, 2)
  assert.equal(w.agent('t').x, 100)
  w.record({ set: 'open' })
  step(w, 0.8)
  assert.ok(Math.abs(w.agent('t').x - 164) < 1e-6)
  w.record({ clear: 'open' })
  assert.equal(w.room.solids.length, 0)
  step(w, 0.5)
  assert.equal(w.room.solids.length, 1)
})
test('Tiled 事件区域隐藏于交互列表。即使单步穿越整个窄区域，也只触发一次', () => {
  const map = importTiled(
    {
      orientation: 'orthogonal',
      width: 50,
      height: 12,
      tilewidth: 16,
      tileheight: 16,
      layers: [
        {
          type: 'objectgroup',
          offsetx: 5,
          objects: [
            { type: 'spawn', x: 60, y: 40 },
            { type: 'trigger', name: 'cross', x: 100, y: 0, width: 1, height: 140 },
            {
              type: 'solid',
              x: 128,
              y: 0,
              width: 16,
              height: 192,
              properties: [{ name: 'unless', value: 'key' }],
            },
          ],
        },
      ],
    },
    { id: 'hall', script: () => [{ auto: true, text: '', set: 'key', add: { crossings: 1 } }] },
  )
  const w = new World([map.room])
  assert.equal(w.nearby, undefined)
  step(w, 2, 'right')
  assert.equal(w.hero.x, 105)
  assert.equal(w.value('crossings'), 1)
  step(w, 0.4, 'right')
  assert.ok(w.hero.x > 145)
  assert.equal(w.value('crossings'), 1)
  step(w, 0.5, 'left')
  assert.equal(w.value('crossings'), 2)
})
