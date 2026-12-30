/** @file 列数、可见页、真实命中、键盘和菜单危险物共用同一分页依据。 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Encounter, cursorPoint, menuPage } from '../src/engine/index.ts'
import { menuHit } from '../src/player/index.ts'
const hero = {
  name: '星',
  hp: 100,
  attack: 5,
  skills: Array.from({ length: 7 }, (_, i) => ({ name: 'L' + i, cost: 0, effect: { damage: 3 } })),
}
const foes = Array.from({ length: 8 }, (_, i) => ({ name: '塔' + i, id: 't' + i, hp: 100, acts: [] }))
const none = new Set()
const fresh = (menu) => new Encounter({ enemies: foes, waves: [() => ({})], menu }, [hero])
const tick = (b, key) => b.step(1 / 60, none, key ? new Set([key]) : none)
const keys = (b) => b.buttons.map((x) => x.index)

test('三行单列目标和六格指令共存，键盘左右跨页，末页点选返回原始编号，读数与重绘不发事件', () => {
  const b = fresh(() => ({ columns: 1 }))
  const log = []
  b.scope.on('menu:page', (e) => {
    log.push(e.data)
    assert.equal(e.target, b.id)
  })
  tick(b)
  assert.equal(menuPage(b).size, 6)
  assert.equal(b.turnPage(1), false)
  b.choose(0)
  const first = menuPage(b)
  assert.equal(b.pageSize, 3)
  assert.equal(first.total, 3)
  assert.deepEqual(first.keys, ['enemy:0', 'enemy:1', 'enemy:2'])
  assert.ok(Object.isFrozen(first.keys))
  assert.deepEqual(keys(b), [0, 1, 2])
  assert.ok(b.buttons.every((x) => x.w > 700))
  const events = log.length
  for (let i = 0; i < 8; i++) {
    b.focus(i % 3)
    tick(b)
    assert.deepEqual(menuPage(b), first)
    assert.equal(menuHit(b, { x: 148, y: 338 }), 'next')
    assert.equal(menuHit(b, { x: 112, y: 338 }), 'previous')
  }
  assert.equal(log.length, events)
  tick(b, 'right')
  assert.equal(b.cursor, 4)
  assert.equal(b.page, 1)
  assert.equal(log.length, events + 1)
  assert.deepEqual(log.at(-1).previous, first)
  assert.deepEqual(log.at(-1).current.keys, ['enemy:3', 'enemy:4', 'enemy:5'])
  b.focus(5)
  assert.equal(b.turnPage(1), true)
  assert.equal(b.cursor, 7)
  assert.deepEqual(keys(b), [6, 7])
  assert.equal(menuHit(b, cursorPoint(b.buttons[1])), 7)
  assert.equal(menuHit(b, { x: 590, y: 357 }), 6)
  assert.equal(menuHit(b, { x: 41, y: 338 }), 'back')
  b.turnPage(1)
  assert.equal(b.cursor, 1)
  b.turnPage(-1)
  assert.equal(b.cursor, 7)
  b.choose(7)
  assert.equal(b.stage, 'timing')
  assert.equal(log.at(-1).current, undefined)
  assert.equal(menuPage(b), undefined)
  assert.deepEqual(b.events.diagnostics.issues, [])
  b.dispose()
})

test('切换分栏不更换当前指令，越页和插入封锁由统一事件报告。监听器可继续翻页', () => {
  const b = fresh()
  b.choose(2)
  const reports = []
  b.scope.on('menu:page', ({ data }) => {
    reports.push(data.current)
    if (data.current?.size === 3 && data.current.page === 1 && reports.length === 2) b.turnPage(1)
  })
  b.focus(4)
  assert.deepEqual(keys(b), [0, 1, 2, 3, 4, 5])
  const release = b.menuEffects.patch(
    (frame, { stage }) => (stage === 'detail' ? { ...frame, columns: 1 } : frame),
    b.scope,
  )
  assert.equal(b.cursor, 4)
  assert.deepEqual(keys(b), [3, 4, 5])
  assert.equal(menuHit(b, { x: 625, y: 398 }), 'next')
  tick(b)
  assert.equal(b.cursor, 6)
  assert.deepEqual(
    reports.map((row) => row.page),
    [0, 1, 2],
  )
  assert.equal(b.page, 2)
  const stop = b.menuEffects.patch((frame) => ({ ...frame, suspend: true }), b.scope)
  tick(b)
  assert.equal(reports.at(-1), undefined)
  stop()
  tick(b)
  assert.deepEqual(keys(b), [6])
  release()
  tick(b)
  assert.equal(b.page, 1)
  assert.equal(reports.at(-1).size, 6)
  assert.equal(reports.at(-1).total, 2)
  assert.equal(b.cursor, 6)
  assert.deepEqual(b.events.diagnostics.issues, [])
  b.dispose()
})

test('一次重排造成的光标跳跃不会扫中间的危险物，连续移动的危险物照常命中', () => {
  let columns = 2,
    x = 44
  const b = fresh(({ stage }) =>
    stage === 'target' ? { columns, hazards: [{ id: 'star', x, y: 386, radius: 2, damage: 4 }] } : {},
  )
  b.choose(0)
  b.focus(1)
  tick(b)
  const left = cursorPoint(b.buttons[1])
  columns = 1
  tick(b)
  const right = cursorPoint(b.buttons[1])
  assert.ok(left.x < 44 && right.x > 44)
  assert.equal(right.y, 386)
  assert.equal(b.combat.party[0].hp, 100)
  x = 80
  tick(b)
  assert.equal(b.combat.party[0].hp, 96)
  b.dispose()
})

test('无效列数会回退。作者采样时读基础页码不引发递归或重复执行规则', () => {
  let reads = 0
  const b = fresh(({ battle, stage }) => {
    reads++
    return stage === 'target' ? { columns: battle.page ? 1 : 2 } : {}
  })
  b.choose(0)
  b.focus(7)
  reads = 0
  assert.equal(b.page, 2)
  assert.equal(reads, 1)
  assert.equal(b.buttons.at(-1).index, 7)
  assert.deepEqual(b.events.diagnostics.issues, [])
  b.menuEffects.patch(() => ({ columns: 4 }), b.scope)
  assert.equal(b.pageSize, 3)
  assert.ok(b.events.diagnostics.issues.length)
  b.dispose()
})
