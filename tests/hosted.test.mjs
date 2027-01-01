/** @file 模拟外部宿主的乱序、撤销、超时和断网。测试不调用任何实名或付费接口。 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { HostedSession } from '../src/player/hosted.ts'

const yes = { allow: true, validForMs: 120000 }
const no = { allow: false }
const flush = () => new Promise((resolve) => queueMicrotask(resolve))

function setup(t, overrides = {}) {
  const calls = []
  const events = []
  const stopped = new AbortController()
  let started = 0,
    disposed = 0
  const held = new Set()
  const client = {
    signal: stopped.signal,
    suspend(tag) {
      const ticket = { tag }
      held.add(ticket)
      return () => held.delete(ticket)
    },
    dispose() {
      disposed++
      held.clear()
      stopped.abort()
    },
  }
  const session = new HostedSession({
    start() {
      started++
      return client
    },
    check(signal) {
      return new Promise((ok, fail) => calls.push({ signal, ok, fail }))
    },
    ...overrides,
  })
  session.addEventListener('change', () => events.push(session.status))
  t.after(() => session.dispose())
  return { session, events, calls, client, held, count: () => [started, disposed] }
}

test('首次明确放行前不创建实例。旧请求晚到、失败、无效答复或重放旧答复都不能启动', async (t) => {
  const { session, events, calls, count } = setup(t)
  assert.equal(session.status, 'idle')
  session.check()
  session.check()
  assert.equal(calls[0].signal.aborted, true)
  calls[1].ok(no)
  calls[0].ok(yes)
  await flush()
  assert.deepEqual(events, ['checking', 'checking', 'denied'])
  for (const v of [
    true,
    false,
    null,
    {},
    'ok',
    { allow: 1 },
    { allow: true },
    { allow: true, validForMs: 0 },
    { allow: true, validForMs: 3.5 },
    { allow: true, validForMs: 2 ** 31 },
  ]) {
    session.check()
    calls.at(-1).ok(v)
    await flush()
    assert.equal(session.status, 'unavailable')
  }
  session.check()
  calls.at(-1).fail(Error('network'))
  await flush()
  assert.equal(session.status, 'unavailable')
  assert.deepEqual(count(), [0, 0])
  session.check()
  calls.at(-1).ok(yes)
  await flush()
  assert.equal(session.status, 'active')
  assert.deepEqual(count(), [1, 0])
  session.dispose()
  session.revoke()
  session.check()
  assert.deepEqual(count(), [1, 1])
  assert.equal(session.status, 'closed')
})

test('复核、手动撤销、拒绝和恢复只操作自己的暂停。登出终止未完成的请求并销毁一次', async (t) => {
  const { session, calls, count, held, client } = setup(t)
  session.check()
  calls[0].ok(yes)
  await flush()
  const dismiss = client.suspend('modal')
  session.check()
  assert.equal(held.size, 2)
  session.revoke()
  assert.equal(calls[1].signal.aborted, true)
  calls[1].ok(yes)
  await flush()
  assert.equal(session.status, 'denied')
  assert.equal(held.size, 2)
  session.check()
  calls[2].ok(no)
  await flush()
  assert.equal(held.size, 2)
  session.check()
  assert.equal(held.size, 2)
  calls[3].ok(yes)
  await flush()
  assert.deepEqual(count(), [1, 0])
  assert.equal(held.size, 1)
  dismiss()
  session.check()
  assert.equal(held.size, 1)
  session.dispose()
  session.dispose()
  assert.equal(calls[4].signal.aborted, true)
  calls[4].ok(yes)
  await flush()
  assert.deepEqual(count(), [1, 1])
  assert.equal(held.size, 0)
  assert.equal(session.status, 'closed')
})

test('超时、失效和请求耗时按真实生命周期处理。取消后返回的成功结果一并作废', async (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 20000 })
  const { session, calls, count, held } = setup(t)
  session.check()
  t.mock.timers.tick(15000)
  assert.ok(calls[0].signal.aborted)
  assert.equal(session.status, 'unavailable')
  calls[0].ok(yes)
  await flush()
  session.check()
  t.mock.timers.tick(12000)
  calls[1].ok({ allow: true, validForMs: 11000 })
  await flush()
  assert.equal(session.status, 'expired')
  assert.deepEqual(count(), [0, 0])
  session.check()
  t.mock.timers.tick(8000)
  calls[2].ok(yes)
  await flush()
  assert.equal(session.status, 'active')
  t.mock.timers.tick(111999)
  assert.equal(held.size, 0)
  t.mock.timers.tick(1)
  assert.equal(held.size, 1)
  assert.equal(session.status, 'expired')
  session.check()
  calls[3].ok(yes)
  await flush()
  assert.equal(held.size, 0)
  session.check()
  t.mock.timers.tick(16000)
  assert.equal(held.size, 1)
  assert.equal(session.status, 'unavailable')
  t.mock.timers.tick(150000)
  assert.equal(session.status, 'unavailable')
})

test('来自监听器的重入不能复活旧操作。外部卸载会终止会话', async (t) => {
  const { session, calls, client, count } = setup(t)
  session.addEventListener('change', () => session.revoke(), { once: true })
  session.check()
  assert.equal(calls.length, 0)
  session.check()
  calls[0].signal.addEventListener('abort', () => session.check())
  session.check()
  assert.equal(calls.length, 2)
  calls[1].ok(yes)
  await flush()
  assert.deepEqual(count(), [1, 0])
  client.dispose()
  assert.deepEqual(count(), [1, 1])
  assert.equal(session.status, 'closed')
  session.check()
  assert.equal(calls.length, 2)
})
test('宿主创建失败、创建时撤销、已卸载的实例和拒绝请求不会进入运行中', async (t) => {
  for (const timeoutMs of [0, 1.5, NaN, -3, 2 ** 31])
    assert.throws(() => new HostedSession({ timeoutMs }), /时限/)
  const bad = setup(t, {
    check() {
      throw Error('no')
    },
  })
  bad.session.check()
  assert.equal(bad.session.status, 'unavailable')
  const failed = setup(t, {
    start() {
      throw Error('not mounted')
    },
  })
  failed.session.check()
  failed.calls[0].ok(yes)
  await flush()
  assert.equal(failed.session.status, 'unavailable')
  const aborted = setup(t, {
    start() {
      aborted.session.revoke()
      return aborted.client
    },
  })
  aborted.session.check()
  aborted.calls[0].ok(yes)
  await flush()
  assert.deepEqual(aborted.count(), [0, 1])
  assert.equal(aborted.session.status, 'denied')
  const gone = setup(t)
  gone.client.dispose()
  gone.session.check()
  gone.calls[0].ok(yes)
  await flush()
  assert.equal(gone.session.status, 'unavailable')
})

test('外部客户端在暂停或恢复时抛错会结束会话，不在无人监管时继续运行', async (t) => {
  for (const failOn of ['suspend', 'release', 'missing']) {
    const { session, calls, client, count } = setup(t)
    session.check()
    calls[0].ok(yes)
    await flush()
    client.suspend = () => {
      if (failOn === 'suspend') throw Error('suspend')
      if (failOn === 'missing') return
      return () => {
        throw Error('restore')
      }
    }
    session.revoke()
    if (failOn === 'release') {
      session.check()
      calls[1].ok(yes)
      await flush()
    }
    assert.equal(session.status, 'closed')
    assert.deepEqual(count(), [1, 1])
  }
})
