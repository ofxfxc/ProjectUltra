import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, PanelStack } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'

function setup(t, rows) {
  const g = new Game(project)
  t.after(() => g.dispose())
  const scope = g.scope.fork()
  const stack = new PanelStack(g, (page) => ({ title: page, items: rows(page) }), scope)
  return { g, stack, scope }
}
const row = (key, accept = () => {}) => ({ key, label: key, accept })
test('父页按编号恢复。菜单反复绘制不触发事件，嵌套退出和生命周期清理通知配对', (t) => {
  const log = []
  const rows = [row('new'), row('extras', (w) => w.open('user:extra'))]
  const { g, stack, scope } = setup(t, (page) =>
    page === 'user:start' ? rows : [row('back', (w) => w.back())],
  )
  for (const k of ['open', 'focus', 'close', 'after'])
    g.scope.on('panel:' + k, (e) => log.push(k + ' ' + e.target))
  stack.open('user:start', 'extras')
  assert.equal(stack.view().index, 1)
  assert.equal(stack.view().notice, undefined)
  assert.deepEqual(log, ['open user:start', 'focus extras'])
  assert.equal(stack.choose(), 'accepted')
  rows.reverse()
  assert.equal(stack.depth, 2)
  assert.equal(stack.choose('back'), 'accepted')
  assert.equal(stack.view().index, 0)
  assert.deepEqual(log.slice(-4), ['close user:extra', 'open user:start', 'focus extras', 'after back'])
  stack.move(-1)
  assert.equal(stack.view().index, 1)
  scope.dispose()
  stack.open('user:extra')
  assert.equal(stack.depth, 0)
  assert.equal(log.at(-1), 'close user:start')
})
test('确认前插件替换、移除、禁用和取消。按原键复查，避免执行同位置的其他命令', (t) => {
  let calls = [],
    status
  const hit = () => calls.push('wrong')
  const { g, stack } = setup(t, () => [row('load', hit), row('new', hit)])
  g.panels.patch((p, { page }) =>
    page !== 'user:file' || !status
      ? p
      : {
          ...p,
          items: [
            p.items[1],
            ...(status === 'gone'
              ? []
              : [{ ...row('load', () => calls.push('loaded')), disabled: status === 'blocked' }]),
          ],
        },
  )
  stack.open('user:file')
  g.scope.on('panel:before', (e) => e.cancel(), { once: true })
  assert.equal(stack.choose(), 'cancelled')
  for (const step of ['blocked', 'gone', 'updated']) {
    status = undefined
    g.scope.on(
      'panel:before',
      () => {
        status = step
      },
      { once: true },
    )
    assert.equal(stack.choose('load'), { blocked: 'disabled', gone: 'stale', updated: 'accepted' }[step])
  }
  assert.deepEqual(calls, ['loaded'])
  assert.equal(stack.view().index, 1)
  status = 'gone'
  assert.equal(stack.choose(), 'stale')
  assert.equal(stack.view().items[0].key, 'new')
  assert.equal(stack.choose('load'), 'stale')
  assert.deepEqual(calls, ['loaded'])
})
test('失效的导航、异步回调、递归确认和空列表可恢复', (t) => {
  let saved, busy
  const { g, stack } = setup(t, (p) =>
    p === 'user:none'
      ? []
      : [
          row('a', (n) => {
            saved = n
            busy = stack.choose()
            n.notice('ok')
          }),
          row('b', async () => {}),
          row('c', (n) => n.open('bad')),
        ],
  )
  stack.open('user:x')
  assert.equal(stack.choose(), 'accepted')
  assert.equal(busy, 'busy')
  assert.equal(stack.view().notice, 'ok')
  assert.throws(() => saved.close())
  assert.equal(stack.choose('b'), 'failed')
  assert.equal(stack.view().notice, undefined)
  assert.equal(stack.choose('c'), 'failed')
  assert.equal(g.diagnostics.issues.at(-1).code, 'panel')
  stack.open('user:none')
  stack.move(1)
  assert.equal(stack.view().index, -1)
  assert.equal(stack.choose(), 'stale')
  stack.back()
  assert.equal(stack.view().index, 2)
  stack.close()
  assert.equal(stack.view(), undefined)
})
test('before 期间离场时不接受失效的确认', (t) => {
  const { g, scope, stack } = setup(t, () => [row('a', () => assert.fail())])
  stack.open('user:start')
  g.scope.on('panel:before', () => scope.dispose())
  assert.equal(stack.choose(), 'stale')
  assert.equal(stack.page, undefined)
})
for (const at of ['open', 'focus', 'close'])
  test('插件在 ' + at + ' 时释放作用域，只发送一次关闭事件', (t) => {
    const { g, scope, stack } = setup(t, () => [row('a')])
    let count = 0
    g.scope.on('panel:close', () => {
      count++
    })
    g.scope.on('panel:' + at, () => scope.dispose())
    stack.open('user:side')
    stack.close()
    assert.equal(count, 1)
    assert.equal(stack.depth, 0)
  })

test('方向与普通确认分开传递。允许取消、重排，二次采样时已不可调的同名行不会执行', (t) => {
  const log = []
  let adjustable = true
  const { g, stack } = setup(t, () => [
    row('plain', () => log.push('plain')),
    { ...row('pace', (control) => log.push(control.step)), adjustable },
  ])
  const focus = []
  g.scope.on('panel:focus', (e) => focus.push(e.target))
  g.scope.on('panel:before', (e) => log.push('before ' + e.data.step))
  g.scope.on('panel:after', (e) => log.push('after ' + e.data.step))
  stack.open('user:score')
  assert.throws(() => stack.seek(2.5))
  assert.throws(() => stack.choose(undefined, 0))
  assert.equal(stack.choose(undefined, 1), 'stale')
  stack.seek(-1)
  stack.seek(40)
  assert.deepEqual(focus, ['plain', 'pace'])
  assert.equal(stack.choose(undefined, -1), 'accepted')
  assert.deepEqual(log, ['before -1', -1, 'after -1'])
  g.scope.on('panel:before', (e) => e.cancel(), { once: true })
  assert.equal(stack.choose(undefined, 1), 'cancelled')
  g.scope.on(
    'panel:before',
    () => {
      adjustable = false
    },
    { once: true },
  )
  assert.equal(stack.choose(undefined, 1), 'stale')
  assert.deepEqual(log.slice(3), ['before 1', 'before 1'])
  assert.equal(stack.choose(), 'accepted')
  assert.deepEqual(log.slice(-3), ['before undefined', undefined, 'after undefined'])
  stack.seek(-100)
  assert.deepEqual(focus, ['plain', 'pace', 'plain'])
})
