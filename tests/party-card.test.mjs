import test from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, partyBand } from '../src/engine/index.ts'
import {
  layers,
  styles,
  lifeText,
  partyCardLayout,
  drawBattle,
  paintPartyLife,
} from '../src/player/index.ts'

function canvas(w = 10) {
  const calls = []
  const c = new Proxy(
    {
      calls,
      measureText(text) {
        return { width: [...text].length * w }
      },
      fillRect(x, y, w, h) {
        calls.push({ color: this.fillStyle, x, y, w, h })
      },
      fillText(text, x, y) {
        calls.push({ color: this.fillStyle, x, y, text })
      },
      globalAlpha: 1,
      font: '16px serif',
    },
    { get: (o, k) => o[k] ?? (() => {}) },
  )
  return c
}

function battle(count = 3) {
  const b = new Encounter(
    { enemies: [{ id: 'kite', name: '风筝', hp: 80, acts: [] }], waves: [() => ({})] },
    Array.from({ length: count }, (_, i) => ({
      id: 'p' + i,
      name: '小客人' + i,
      hp: 120,
      attack: 11,
      skills: [],
    })),
  )
  const c = canvas(8)
  const skin = { colors: ['#0af', '#fa0', '#0f0'], background() {}, drawParty() {}, drawEnemy() {} }
  const cards = []
  layers.card.wrap(b.scope, (v, next) => {
    cards.push(v)
    next()
  })
  return {
    b,
    c,
    skin,
    draw(time) {
      c.calls.length = cards.length = 0
      drawBattle(c, b, time, skin)
      return cards
    },
  }
}
test('一至二十名队友在每一页上留出完整的姓名、数字、头像与状态条区域，最大参数不越过指令', () => {
  for (let n = 1; n <= 20; n++)
    for (let actor = -1; actor < n; actor++)
      for (let i = 0; i < n; i++) {
        const band = partyBand(i, n, actor)
        if (!band.w) continue
        for (const style of [
          {},
          { barHeight: 120, barWidth: 700, nameSize: 300, hpSize: 255, statusSize: 250 },
          { barHeight: 2, barWidth: 8, portrait: 'hidden' },
          { portrait: 'always' },
        ]) {
          const active = actor === i
          const { panel, title, bar, numbers, portrait, compact } = partyCardLayout(
            { ...band, active, picking: active },
            style,
          )
          for (const box of [bar, numbers, title, portrait].filter(Boolean)) {
            assert.ok(box.x >= band.x && box.x + box.w <= band.x + band.w && box.w >= 40)
            assert.ok(box.y >= panel.y && box.y + box.h <= (active ? 286 : 326))
          }
          if (portrait) assert.ok(portrait.x + portrait.w < title.x)
          if (compact) assert.ok(title.y + title.h <= numbers.y)
          else assert.ok(title.x + title.w <= numbers.x)
          assert.ok(numbers.y + numbers.h <= bar.y)
        }
      }
})
test('生命读数优先保留当前值，百分比准确区分 0、濒危和满血。任何时候都不省略数位', () => {
  const c = canvas()
  assert.equal(lifeText(c, 12, 82, 110).value, '12 / 82')
  assert.equal(lifeText(c, 120, 150, 70).value, '120/150')
  assert.equal(lifeText(c, 19999, 25000, 70).value, '19999')
  assert.equal(lifeText(c, 199999, 250000, 50).value, '79%')
  assert.equal(lifeText(c, 1, 10000, 50, { numbers: 'percent' }).value, '1%')
  assert.equal(lifeText(c, 0, 90, 80, { numbers: 'percent' }).value, '0%')
  assert.equal(lifeText(c, 91, 91, 80, { numbers: 'percent' }).value, '100%')
  assert.equal(lifeText(c, 99, 123, 80, { numbers: 'hidden' }), undefined)
  assert.equal(lifeText(c, 99, 123, 5), undefined)
  assert.equal(lifeText(c, 12, 24, 99, { hpSize: 260 }).size, 22)
  assert.equal(lifeText(c, 12, 24, 99, { hpSize: 260 }, true).size, 17)
  assert.equal(c.font, '16px serif')
})
test('局部样式和绘制层可独立换色、去掉头像、重新落笔。盾量封顶，低血只染当前值', () => {
  const { b, c, draw } = battle()
  b.combat.pressure(1, 90)
  b.combat.affect('party', 1, { id: 'mist', name: '雾', shield: 600, turns: 4 })
  const own = b.scope.fork()
  styles.card.patch(own, (s, v) =>
    v.unit === 'p1' ? { ...s, portrait: 'hidden', segments: 5, low: '#ffff00', shield: '#42bdba' } : s,
  )
  const ids = []
  layers.life.wrap(own, (v, next) => {
    ids.push(v.unit)
    if (v.index === 1) paintPartyLife(v)
    else next()
  })
  const [a, d] = draw(1)
  assert.deepEqual(ids, ['p0', 'p1', 'p2'])
  assert.ok(a.portrait)
  assert.equal(d.portrait, undefined)
  assert.equal(d.shield, 600)
  assert.equal(d.pose.hp, 30)
  assert.ok(c.calls.some((r) => r.text === '30' && r.color === '#ffff00'))
  assert.ok(c.calls.some((r) => r.text === ' / 120' && r.color === '#ffffff'))
  assert.deepEqual(
    c.calls.filter((r) => r.color === '#42bdba'),
    [{ x: d.bar.x, y: d.bar.y - 2, w: d.bar.w, h: 2, color: '#42bdba' }],
  )
  own.dispose()
  assert.ok(draw(2)[1].portrait)
  assert.equal(b.events.diagnostics.issues.length, 0)
})
test('六人窄卡交替显示长效果和姓名，数值一帧也不让位。失败的插件只隔离一次', () => {
  const { b, c, draw } = battle(6)
  b.combat.affect('party', 5, { id: 'hat', name: '候车中', shield: 20, turns: 1 })
  styles.card.patch(b.scope, (s) => ({ ...s, segments: -1 }))
  const life = () => c.calls.some((r) => r.x >= 700 && r.text === '/120')
  const state = () => c.calls.some((r) => r.x >= 650 && r.text === '候车中 20')
  assert.ok(draw(0)[5].compact)
  assert.ok(life() && !state())
  draw(2)
  assert.ok(life() && state())
  draw(4.2)
  assert.ok(life() && !state())
  assert.equal(b.events.diagnostics.issues.length, 1)
})
test('四人选敌和选令都保留头像。六人可强制显示，生命与姓名永远不覆盖头像', () => {
  for (const count of [4, 5, 6]) {
    for (const actor of [-1, 0, count - 1]) {
      for (let i = 0; i < count; i++) {
        const at = { ...partyBand(i, count, actor), active: i === actor, picking: i === actor }
        const base = partyCardLayout(at)
        assert.equal(Boolean(base.portrait), count === 4 || i === actor)
        const all = partyCardLayout(at, { portrait: 'always' })
        assert.ok(all.portrait)
        assert.equal(partyCardLayout(at, { portrait: 'hidden' }).portrait, undefined)
        for (const row of [all.title, all.numbers, all.bar])
          assert.ok(row.x >= all.portrait.x + all.portrait.w)
      }
    }
  }
})
