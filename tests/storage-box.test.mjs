import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, I18n, topActivity } from '../src/engine/index.ts'
import {
  savePoint,
  saveHit,
  storageBox,
  storageHit,
  drawActivity,
  playerMessages,
} from '../src/player/index.ts'
import { project } from '../src/example/project.ts'

const fresh = (access = 'point') =>
  new Game(
    {
      ...project,
      shops: undefined,
      rooms: [
        {
          id: 'dock',
          spawn: { x: 80, y: 80 },
          npcs: [
            {
              id: 'box',
              name: '寄存员',
              x: 124,
              y: 80,
              lines: [{ text: '分批取回。', reward: { item: 1, count: 28 } }],
            },
          ],
        },
      ],
      inventory: { pocket: 28, storage: 20, access },
      items: [
        ...Array.from({ length: 12 }, (_, i) => ({
          name: '零件' + i,
          count: 2,
          heal: 8,
          pocketOnly: i === 11,
        })),
        { name: '车票', kind: 'key', count: 1, heal: 0 },
      ],
    },
    undefined,
    new I18n('zh-CN', playerMessages),
  )
const at = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 })
function stage(game, extra = {}) {
  let page, layout
  const labels = [],
    ctx = {
      save() {},
      restore() {},
      measureText: (s) => ({ width: s.length * 10 }),
      fillRect() {},
      fillText(s) {
        labels.push(s)
      },
    }
  const draw = () => {
    labels.length = 0
    drawActivity(ctx, game.events)
  }
  const key = (k, p) => {
    game.step(1 / 60, new Set(), new Set([k]), p)
    draw()
  }
  const opts = {
    id: 'dock',
    sound: false,
    ...extra,
    draw(c, v, l, next) {
      page = v
      layout = l
      next()
    },
  }
  const open = () => {
    const a = storageBox(game, opts)
    draw()
    return a
  }
  return {
    get page() {
      return page
    },
    get layout() {
      return layout
    },
    key,
    tap: (r) => key('ok', at(r)),
    draw,
    labels,
    open,
    opts,
  }
}
test('键盘和触摸共同翻页。改变某一行坐标后原位置不再响应，隐藏、限制和重要物品均不误扣', () => {
  const g = fresh(),
    s = stage(g, {
      filter: (r) => r.item !== 3,
      block: (r) => (r.item === 9 ? '合作伙伴的物品' : undefined),
      layout: (_, l) => {
        l.tracks[0].rows[0].x += 40
        return l
      },
    })
  const a = s.open()
  assert.ok(a.active)
  assert.equal(s.page.columns[0].rows.length, 11)
  assert.equal(s.page.columns[0].pages, 3)
  assert.equal(storageHit(s.layout, { x: 73, y: 152 }), undefined)
  s.key('ok', { x: 70, y: 152 })
  assert.equal(g.stock.stored(0), 0)
  s.tap(s.layout.tracks[0].rows[0])
  assert.equal(g.stock.stored(0), 1)
  s.tap(s.layout.tracks[0].next)
  assert.equal(s.page.columns[0].index, 5)
  s.tap(s.layout.tracks[0].rows[3])
  assert.equal(g.stock.stored(9), 0)
  assert.equal(s.page.notice, '合作伙伴的物品')
  s.key('next')
  s.key('ok')
  assert.equal(g.stock.stored(11), 0)
  assert.equal(s.page.notice, '@storage.personal')
  s.key('right')
  s.key('ok')
  assert.equal(g.stock.stored(0), 0)
  s.key('left')
  assert.equal(s.page.columns[0].index, 10)
  s.tap(s.layout.back)
  assert.equal(topActivity(g.events), undefined)
  assert.ok(!g.diagnostics.issues.length)
})
test('同一个来源和物品可改件数、取消、回查。按键期间修改库存不改成转移相邻物品', () => {
  const g = fresh(),
    s = stage(g),
    seen = []
  s.open()
  g.scope.on('storage:result', (e) => seen.push([e.data.item, e.data.amount, e.data.success]))
  const modify = g.scope.on('storage:before', (e) => {
    e.data.amount = 2
  })
  s.key('ok')
  assert.equal(g.stock.stored(0), 2)
  modify()
  const stop = g.scope.on('storage:before', (e) => e.cancel())
  s.key('ok')
  assert.equal(g.stock.stored(1), 0)
  stop()
  const off = g.scope.on('storage:before', (e) => g.stock.give(e.data.item, 2))
  s.key('ok')
  off()
  assert.equal(g.stock.count(1), 0)
  assert.equal(g.stock.stored(2), 0)
  assert.deepEqual(seen, [
    [0, 2, true],
    [1, 1, false],
    [1, 1, false],
  ])
  assert.ok(g.stock.give(2, 2))
  s.key('ok')
  assert.equal(g.stock.stored(3), 0)
  s.key('ok')
  assert.equal(g.stock.stored(3), 1)
})
test('领取和存取同种物品按来源分别结算，补领窗口无法取回普通寄存物', () => {
  const g = fresh(),
    s = stage(g, { claimsOnly: true })
  assert.ok(g.stock.deposit(1, 2))
  s.key('ok')
  s.key('ok')
  assert.equal(g.stock.pending(1), 4)
  assert.equal(g.stock.stored(1), 20)
  s.open()
  assert.equal(s.page.current, 1)
  assert.deepEqual(
    s.page.columns[1].rows.map((r) => r.key),
    ['pending/1'],
  )
  s.key('ok')
  assert.equal(s.page.notice, '@storage.handFull')
  g.stock.give(3)
  s.key('ok')
  assert.equal(g.stock.pending(1), 3)
  assert.equal(g.stock.stored(1), 20)
})
test('寄存作为存档点子活动，退出后保存，读取恢复寄存数。确认覆盖时不能误开，关闭父级清理整栈', () => {
  const g = fresh(),
    s = stage(g),
    disk = new Map()
  g.checkpoints.connect({ slots: 4, read: (i) => disk.get(i) ?? null, write: (i, v) => disk.set(i, v) })
  const a = savePoint(g, s.opts)
  s.draw()
  assert.equal(saveHit(s.layout, at(s.layout.storage)), 'storage')
  s.key('down')
  s.key('menu')
  assert.equal(topActivity(g.events)?.id, 'storage/dock')
  s.key('ok')
  s.key('back')
  assert.equal(s.page.selected, 1)
  s.key('ok')
  assert.equal(g.checkpoints.read(1).campaign.storage[0], 1)
  s.key('ok')
  assert.ok(!a.active)
  const b = savePoint(g, s.opts)
  s.key('down')
  s.key('ok')
  assert.equal(s.page.state, 'confirm')
  s.key('menu')
  assert.ok(b.active)
  s.key('back')
  s.tap(s.layout.storage)
  const child = topActivity(g.events)
  assert.notEqual(child, b)
  b.cancel()
  assert.equal(topActivity(g.events), undefined)
  assert.ok(child.scope.disposed)
})
test('自定义入口、局部覆盖与错误隔离。异常画笔结束当前活动，不会改动物品', () => {
  const g = fresh('custom'),
    s = stage(g)
  const a = savePoint(g, s.opts)
  s.draw()
  assert.equal(s.layout.storage, undefined)
  a.cancel()
  const b = savePoint(g, { ...s.opts, storage: true })
  s.draw()
  assert.ok(s.layout.storage)
  b.cancel()
  const bad = storageBox(g, {
    id: 'bad',
    sound: false,
    draw() {
      throw Error('test')
    },
  })
  s.draw()
  assert.ok(bad.scope.disposed)
  assert.ok(g.diagnostics.issues.length)
  assert.equal(g.stock.count(1), 2)
})
