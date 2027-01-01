/** @file 墙面门铃使用实际交互中心，接触、按键、移动代理和脚本分别验证。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { World, objectBody, interactionPoint, importTiled } from '../src/engine/index.ts'
const npc = { id: 'desk', x: 140, y: 94, name: '墙上的门铃', lines: [{ text: '叮' }] }
const room = { id: 'room', spawn: { x: 140, y: 145 }, solids: [{ x: 38, y: 30, w: 209, h: 70 }] }
const walk = (w, t, ...keys) => w.step(t, new Set(keys), new Set())
const wWith = (props) => new World([{ ...room, npcs: [{ ...npc, ...props }] }])
test('移出墙面后按键可用，光标距离按交互点计，图像与占地不动', () => {
  const w = wWith({ useOffset: { x: 0, y: 30 }, interaction: { reach: 23 } })
  assert.deepEqual(interactionPoint(w.nearby), { x: 140, y: 124 })
  assert.deepEqual(objectBody(w.nearby), objectBody(npc))
  assert.equal(w.focus.distance, 21)
  assert.equal(w.nearby.y, 94)
  w.step(0, new Set(), new Set(['ok']))
  assert.equal(w.dialogue.text, '叮')
  assert.equal(wWith({}).nearby, undefined)
  assert.equal(wWith({ useOffset: { x: 0, y: 6 } }).nearby, undefined)
  assert.equal(wWith({ useOffset: { x: 0, y: 30 }, interaction: { reach: 20 } }).nearby, undefined)
})
test('接触按偏移后的圆弧检测，墙仍能拦住手动与自动交互', () => {
  const w = wWith({ passable: true, useOffset: { x: 0, y: 26 }, touch: 4 })
  walk(w, 0.5, 'up')
  assert.equal(w.dialogue.text, '叮')
  assert.ok(w.hero.y > 114)
  const hidden = wWith({ passable: true, useOffset: { x: 0, y: 4 }, touch: 14 })
  walk(hidden, 0.5, 'up')
  assert.equal(hidden.dialogue, undefined)
  assert.equal(hidden.nearby, undefined)
  assert.ok(hidden.interact('desk'))
})
test('移动对象高速掠过时检查整段，物件脚底与交互点可以在两条平行路线上', () => {
  const a = new World([
    {
      id: 'r',
      spawn: { x: 178, y: 164 },
      npcs: [
        {
          ...npc,
          x: 56,
          y: 114,
          passable: true,
          patrol: { speed: 245, waypoints: [{ x: 308, y: 114 }] },
          touch: 8,
          useOffset: { x: 0, y: 50 },
        },
      ],
    },
  ])
  walk(a, 0.92)
  assert.equal(a.dialogue.text, '叮')
  assert.equal(a.agent('desk').y, 114)
})
test('Tiled 的对象组偏移只应用一次，偏移量可只写一个分量', () => {
  const fixture = {
    orientation: 'orthogonal',
    tilewidth: 16,
    tileheight: 16,
    width: 30,
    height: 18,
    layers: [
      {
        type: 'objectgroup',
        offsetx: 20,
        objects: [
          { class: 'spawn', x: 60, y: 72 },
          {
            class: 'npc',
            x: 122,
            y: 72,
            name: 'door',
            properties: [
              { name: 'interactX', value: -44 },
              { name: 'interactRange', value: 21 },
              { name: 'script', value: 'ring' },
            ],
          },
        ],
      },
    ],
  }
  const project = () => importTiled(fixture, { id: 'r', script: () => npc.lines })
  const map = project().room
  assert.deepEqual(map.npcs[0].useOffset, { x: -44, y: 0 })
  assert.equal(new World([map]).focus.distance, 18)
  fixture.layers[0].objects[1].properties[0].value = '12'
  assert.throws(project, /interactX/)
})
test('静态和动态模板都拒绝非有限坐标，不在房间里留下半个对象', () => {
  const w = new World([room])
  for (const useOffset of [null, {}, [], { x: 0, y: NaN }, { x: Infinity, y: 0 }]) {
    assert.throws(() => wWith({ useOffset }), /交互/)
    const key = 'bad' + String(useOffset?.x)
    const drop = w.registerPrefab(key, { name: '门牌', lines: [], useOffset })
    assert.equal(w.place({ id: 'placed', prefab: key, x: 140, y: 115 }), false)
    drop()
    assert.equal(w.npcs.length, 0)
  }
})
