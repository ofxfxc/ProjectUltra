import test from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, cursorPoint, Pipeline, Lifetime } from '../src/engine/index.ts'

const enter = (menu) =>
  new Encounter(
    {
      enemies: [{ name: 'B', hp: 7, acts: [] }],
      menu,
      waves: [() => ({ duration: 1, box: { left: 0, top: 0, right: 60, bottom: 60 } })],
    },
    [{ name: 'A', hp: 20, attack: 5, skills: [] }],
  )
const tick = (b, ...keys) => b.step(1 / 60, new Set(), new Set(keys))

test('通用纯函数管线按优先级组合，宿主和插件都能释放，错误不覆盖前一层', () => {
  const host = new Lifetime('host'),
    plugin = new Lifetime('addon')
  const chain = new Pipeline(host, 'map', (n) => {
    if (!Number.isFinite(n)) throw Error('invalid')
  })
  chain.patch((x) => x * 2, plugin, 1)
  chain.patch((x, y) => x + y)
  chain.patch(() => NaN, plugin, 2)
  assert.equal(chain.sample(3, 2), 10)
  assert.equal(host.diagnostics.issues[0].owner, 'addon')
  plugin.dispose()
  assert.equal(chain.sample(3, 2), 5)
  const next = new Lifetime('third')
  chain.patch(() => chain.sample(0, 0), next)
  assert.equal(chain.sample(3, 2), 5)
  assert.match(host.diagnostics.issues.at(-1).message, /递归/)
  host.dispose()
  assert.equal(next.size, 0)
  assert.equal(chain.sample(3, 2), 3)
})

test('临时按钮尺寸、锚点、重叠顺序、光标和按键导航使用同一变换，释放后恢复', () => {
  const b = enter(() => ({ hint: 'initial' })),
    scope = b.scope.fork()
  const initial = b.buttons
  b.menuEffects.patch(
    (base, { actor, path }) => ({
      ...base,
      boxes: [
        { x: 38, y: 70, h: 82, w: 90, marker: { x: 12, y: 13 } },
        { x: 85, y: 90 },
      ],
      navigate: ({ cursor, count }) => (cursor + 2 + actor + path.length) % count,
    }),
    scope,
  )
  assert.equal(b.menu.hint, 'initial')
  assert.equal(b.pick(41, 140), 0)
  assert.equal(b.pick(86, 96), 1)
  assert.deepEqual(cursorPoint(b.buttons[0]), { x: 50, y: 83 })
  tick(b, 'right')
  assert.equal(b.cursor, 2)
  b.focus(0)
  scope.dispose()
  assert.deepEqual(b.buttons, initial)
  tick(b, 'right')
  assert.equal(b.cursor, 1)
})
test('菜单弹幕接触可以临时阻挡、改写伤害，并在结算后触发动作', () => {
  const b = enter()
  b.menuEffects.patch(() => ({
    boxes: [{ x: 60, y: 75, marker: { x: 8, y: 10 } }],
    hazards: [{ x: 68, y: 85, radius: 1, id: 'arrow', damage: 5 }],
  }))
  b.scope.on('menu:contact', (e) => e.cancel(), { once: true })
  b.scope.on('menu:contact', (e) => {
    e.data.damage = 2
  })
  let hit = 0
  b.scope.on(
    'menu:hurt',
    (e) => {
      hit += e.data.damage
    },
    { target: 'arrow' },
  )
  tick(b)
  assert.equal(b.combat.party[0].hp, 20)
  tick(b)
  tick(b)
  assert.equal(hit, 2)
  assert.equal(b.combat.party[0].hp, 18)
})
test('先前看到的按钮被拦截器删除时，不能误触替换项或继续打开旧子菜单', () => {
  for (const type of ['menu:before', 'menu:open']) {
    const b = enter()
    b.scope.on(
      type,
      () => {
        b.commands.patch((entries) => entries.slice(1))
      },
      { target: 'attack' },
    )
    b.choose(0)
    assert.equal(b.stage, 'command')
    assert.equal(b.options[0].key, 'act')
    assert.equal(b.combat.plans.length, 0)
    b.choose(0)
    assert.equal(b.stage, 'target')
  }
})
test('错误菜单脚本、非法尺寸、危险物和导航回调可定位且不冻结战斗', () => {
  const b = enter(() => {
    throw Error('script')
  })
  b.menuEffects.patch(() => ({ boxes: [{ w: Infinity }] }))
  b.menuEffects.patch(() => ({ hazards: [{ id: 'x', x: 3, y: 8, damage: 0 }] }))
  b.menuEffects.patch(() => ({ navigate: () => 42 }))
  tick(b, 'right')
  assert.equal(b.cursor, 1)
  assert.equal(b.events.diagnostics.issues.length, 4)
  b.choose(5)
  assert.equal(b.stage, 'log')
})
