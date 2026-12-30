import test from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, partyBand, cursorPoint } from '../src/engine/index.ts'
import {
  enemySlots,
  partyPlacement,
  enemyPlacement,
  foeAnchor,
  drawBattle,
  partyCards,
  styles,
  layers,
  menuHit,
} from '../src/player/index.ts'
import { motion } from '../src/player/effects/motion.ts'

function hero(id, reserve = false) {
  return { id, name: id, hp: 72, attack: 12, skills: [], reserve }
}
function foe(id, reserve = false) {
  return { id, name: id, hp: 30, acts: [], reserve }
}
const step = (b) => b.step(0, new Set(), new Set())
function swap(b, change) {
  const ticket = b.lineup.request(change)
  step(b)
  assert.equal(ticket.status, 'applied')
  return ticket.result
}

function stage() {
  const b = new Encounter({ enemies: [foe('a', true), foe('b')], waves: [() => ({})], tp: 46 }, [
    hero('x', true),
    hero('y'),
  ])
  const c = new Proxy(
    { font: '16px', globalAlpha: 1, measureText: (s) => ({ width: [...s].length * 11 }) },
    { get: (o, k) => o[k] ?? (() => {}) },
  )
  const skin = { colors: ['gold'], drawParty() {}, drawEnemy() {}, background() {} }
  const poses = { party: [], enemy: [], card: [], gauge: [] }
  for (const kind of Object.keys(poses))
    layers[kind].wrap(b.scope, (v, next) => {
      poses[kind].push(v)
      next()
    })
  const draw = (time) => {
    for (const list of Object.values(poses)) list.length = 0
    drawBattle(c, b, time, skin)
    return poses
  }
  return { b, draw }
}
test('一至二十名成员的面板逐像素覆盖，没有重叠，光标焦点自动翻页', () => {
  for (let count = 1; count <= 20; count++)
    for (let pick = -1; pick < count; pick++) {
      let end = 0,
        visible = 0
      for (let i = 0; i < count; i++) {
        const { x, w, first } = partyBand(i, count, pick)
        if (i === pick) assert.ok(w >= 256)
        if (!w) continue
        assert.equal(first + visible++, i)
        assert.equal(end, x)
        end = x + w
        assert.ok(w >= 102)
      }
      assert.equal(end, 768)
      assert.ok(visible <= 6)
    }
})

test('后备不占站位。先画一帧，再追加成员和敌人，TP 不重播，原 HUD 与伤害轨迹使用稳定下标', () => {
  const { b, draw } = stage()
  assert.deepEqual(enemySlots(b), [1])
  assert.equal(b.combat.actor, 1)
  assert.equal(enemyPlacement(b, 1).scale, 1)
  assert.equal(enemyPlacement(b, 1).x, foeAnchor(1, 0).x)
  const { party, card, enemy, gauge } = draw(10)
  const ids = (v) => v.map((x) => x.index)
  for (const view of [party, card, enemy]) assert.deepEqual(ids(view), [1])
  assert.equal(gauge[0].opening, 0)
  draw(10.5)
  assert.equal(gauge[0].opening, 1)
  swap(b, { party: { add: [hero('z')] }, enemy: { add: [foe('c')] } })
  draw(11)
  for (const view of [party, card, enemy]) assert.deepEqual(ids(view), [1, 2])
  assert.equal(gauge[0].opening, 1)
  assert.equal(gauge[0].amount, 46)
  assert.equal(card[1].x, 384)
  assert.equal(motion(b, 11).foes[2].value, 30)
  assert.equal(motion(b, 11).heroes[2].value, 72)
  assert.equal(enemy[1].x, foeAnchor(2, 1, 0, 1).x)
  draw(12)
  assert.equal(enemy[1].x, foeAnchor(2, 1).x)
  swap(b, { enemy: { withdraw: ['b'] }, party: { withdraw: ['y'] } })
  draw(13)
  for (const view of [party, card, enemy]) assert.deepEqual(ids(view), [2])
  assert.equal(card[0].x, 0)
  assert.equal(card[0].w, 768)
  swap(b, { enemy: { enter: ['b'] }, party: { enter: ['y'] } })
  draw(14)
  assert.equal(motion(b, 14).enemySince[1], 14)
  assert.equal(gauge[0].opening, 1)
  assert.deepEqual(b.events.diagnostics.issues, [])
})
test('选令者可在第六人以后。队员卡、按钮和触控点共享位置。选敌忽略候场', () => {
  const { b, draw } = stage()
  swap(b, { party: { add: Array.from({ length: 8 }, (_, i) => hero('p' + i)) } })
  for (let i = 1; i <= 9; i++) {
    assert.equal(b.combat.actor, i)
    const cards = partyCards(b)
    assert.deepEqual(
      draw(i).card.map((v) => v.index),
      cards.map((v) => v.index),
    )
    const { x, w } = cards.find((v) => v.index === i)
    for (const button of b.buttons) {
      assert.ok(button.x >= x && button.x + button.w <= x + w)
      assert.equal(menuHit(b, cursorPoint(button)), button.index)
    }
    b.choose(0)
    assert.deepEqual(
      b.options.map((o) => o.id),
      [1],
    )
    b.back()
    b.choose(5)
  }
  assert.deepEqual(b.events.diagnostics.issues, [])
})
test('队友阵型支持独立修饰、诊断和撤销。立绘中心同样交给受击层', () => {
  const { b, draw } = stage()
  const temp = b.scope.fork()
  const start = partyPlacement(b, 1)
  let positions
  layers.impact.wrap(temp, (v) => {
    positions = v.heroes
  })
  styles.party.patch(temp, (p, { slot, index, count }) => ({
    ...p,
    x: 120 + index * 12 + slot * 7,
    y: 100 + count,
    scale: 0.75,
  }))
  styles.party.patch(temp, (p) => ({ ...p, scale: NaN }))
  const { party } = draw(0)
  assert.deepEqual(partyPlacement(b, 1), { x: 132, y: 101, scale: 0.75 })
  assert.equal(party[0].scale, 0.75)
  assert.equal(positions[1].x, party[0].x)
  assert.equal(positions[1].y, 101 - 24)
  assert.equal(b.events.diagnostics.issues[0].site, 'style.party')
  temp.dispose()
  assert.deepEqual(partyPlacement(b, 1), start)
})

test('换位从实际画面续接，可中断、瞬移或倒带。目标坐标不受绘制次数影响', () => {
  const { b, draw } = stage()
  const at = (time) => {
    const row = draw(time).enemy.find((e) => e.index === 1)
    return [row.x, row.y, row.scale]
  }
  draw(0)
  const home = at(1)
  swap(b, { enemy: { enter: ['a'] } })
  const final = enemyPlacement(b, 1)
  assert.deepEqual(at(2), home)
  const mid = at(2.12)
  assert.deepEqual(at(2.12), mid)
  assert.ok(mid[0] > final.x && mid[0] < home[0])
  assert.ok(mid[1] < final.y && mid[1] > home[1])
  assert.ok(Math.abs(mid[2] - (final.scale + 1) / 2) < 1e-8)
  swap(b, { enemy: { withdraw: ['a'] } })
  assert.deepEqual(at(2.13), mid)
  assert.deepEqual(at(2.4), home)
  swap(b, { enemy: { enter: ['a'] } })
  assert.deepEqual(at(3), home)
  assert.deepEqual(at(1), [final.x, final.y, final.scale])
  styles.formation.patch(b.scope, (p) => ({ ...p, reflow: 0 }))
  swap(b, { enemy: { withdraw: ['a'] } })
  assert.deepEqual(at(1.02), home)
  assert.deepEqual(b.events.diagnostics.issues, [])
})
