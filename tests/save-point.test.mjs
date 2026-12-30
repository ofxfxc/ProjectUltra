import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, I18n, topActivity } from '../src/engine/index.ts'
import { savePoint, saveHit, drawActivity, playerMessages } from '../src/player/index.ts'
import { project } from '../src/example/project.ts'

function open({ slots = 3, setup, options } = {}) {
  const game = new Game(project, undefined, new I18n('zh-CN', playerMessages, project.locales))
  const disk = new Map(),
    sounds = [],
    ends = [],
    view = {}
  if (slots)
    game.checkpoints.connect({
      slots,
      read: (i) => disk.get(i) ?? null,
      write: (i, v) => disk.set(i, v),
    })
  setup?.(game, disk)
  const c = {
    save() {},
    restore() {},
    measureText: (s) => ({ width: s.length * 10 }),
    fillText() {},
    fillRect() {},
  }
  const activity = savePoint(game, {
    id: 'pier',
    sound: (cue) => sounds.push(cue),
    end: (e) => ends.push(e),
    ...options,
    draw(ctx, p, l, next) {
      Object.assign(view, p, { layout: l })
      next()
    },
  })
  const draw = () => drawActivity(c, game.events)
  const key = (k, p) => {
    game.step(1 / 60, new Set(), new Set([k]), p)
    draw()
  }
  const tap = (x, y) => key('ok', { x, y })
  draw()
  return { activity, game, disk, sounds, ends, view, draw, key, tap }
}
const at = (r) => [r.x + r.w / 2, r.y + r.h / 2]

test('键盘确认空位与覆盖，撤销确认不扣写，提示结束后不顺手对话', () => {
  const { game, disk, view, ends, key } = open({ setup: (g) => g.checkpoints.save('menu') })
  const old = disk.get(0)
  game.world.record({ set: 'on' })
  key('ok')
  assert.equal(view.state, 'confirm')
  key('back')
  assert.equal(view.state, 'choose')
  assert.equal(disk.get(0), old)
  key('ok')
  key('down')
  assert.equal(view.state, 'choose')
  key('ok')
  assert.equal(view.state, 'saved')
  assert.equal(disk.get(0), old)
  assert.ok(JSON.parse(disk.get(1)).world.flags.includes('on'))
  key('ok')
  assert.equal(ends[0].value, 1)
  assert.equal(topActivity(game.events), undefined)
  assert.equal(game.world.dialogue, undefined)
  assert.deepEqual(game.diagnostics.issues, [])
})
test('模板改过按钮后触屏使用新矩形。留白不响应，大于三槽翻页，末页只有一格', () => {
  const { view, game, tap, disk, ends } = open({
    slots: 7,
    options: {
      layout(_, l) {
        l.rows[0] = { x: 24, y: 24, w: 50, h: 40 }
        return l
      },
    },
  })
  assert.equal(saveHit(view.layout, { x: 74, y: 25 }), undefined)
  tap(170, 152)
  assert.equal(disk.size, 0)
  tap(...at(view.layout.next))
  tap(...at(view.layout.next))
  assert.equal(view.page, 2)
  assert.equal(view.files.length, 1)
  tap(25, 25)
  assert.equal(view.state, 'saved')
  assert.ok(disk.has(6))
  assert.equal(ends.length, 0)
  tap(...at(view.layout.back))
  assert.equal(ends[0].value, 6)
  assert.deepEqual(game.diagnostics.issues, [])
})
test('恢复体力可以独立于保存。取消后不写入，无存储设备和坏档不会显示成功', () => {
  const opts = {
    setup: (g) => {
      g.party[0].hp = 1
    },
    options: { start: (a) => a.scope.emit('user:no-op', {}) },
  }
  const noStore = open({ ...opts, slots: 0 })
  noStore.key('ok')
  assert.equal(noStore.view.state, 'unavailable')
  noStore.key('back')
  assert.equal(noStore.ends[0].reason, 'cancelled')
  let game
  const s = open({
    setup: (g, disk) => {
      game = g
      g.party[0].hp = 1
      disk.set(0, 'bad data')
    },
    options: { start: () => game.award({ heal: true }) },
  })
  assert.equal(s.game.party[0].hp, s.game.party[0].maxHp)
  s.key('ok')
  assert.equal(s.view.state, 'invalid')
  s.key('back')
  assert.equal(s.disk.get(0), 'bad data')
  assert.ok(!s.sounds.includes('save'))
})
test('确认期间切换语言、改槽和二次确认。重新读档自动关闭临时界面', () => {
  const { game, disk, view, key, draw, activity } = open({ setup: (g) => g.checkpoints.save('menu') })
  key('ok')
  const title = view.title
  game.i18n.use('ja')
  draw()
  assert.notEqual(view.title, title)
  assert.equal(view.state, 'confirm')
  game.events.on('checkpoint:before', (e) => {
    e.data.slot = 2
  })
  key('ok')
  assert.equal(view.state, 'saved')
  assert.equal(view.selected, 2)
  assert.equal(disk.size, 2)
  assert.ok(game.checkpoints.load(0))
  assert.ok(activity.scope.disposed)
})
test('首次显示后有其他操作写入空槽，点击时仍不覆盖新记录', () => {
  const { game, disk, view, key } = open()
  const prior = JSON.stringify(game.save())
  disk.set(0, prior)
  game.world.record({ set: 'latest' })
  key('ok')
  assert.equal(view.state, 'occupied')
  assert.equal(disk.get(0), prior)
  key('ok')
  assert.equal(view.state, 'confirm')
  key('ok')
  assert.equal(view.state, 'saved')
  assert.notEqual(disk.get(0), prior)
})
