/** @file 当前页草稿与浏览器副本相互独立，包括没有 storage 事件、暂存不可访问或被清空时。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DraftCache } from '../src/maker/editor/draft-cache.ts'

function sample(raw = null) {
  let value = raw,
    writes = 0
  let denied = false,
    full = false
  const store = {
    getItem: () => value,
    setItem: (_, s) => {
      if (full) throw new DOMException('full', 'QuotaExceededError')
      value = s
      writes++
    },
  }
  const make = () =>
    new DraftCache(() => {
      if (denied) throw new DOMException('private', 'SecurityError')
      return store
    })
  return {
    make,
    get: () => value,
    writes: () => writes,
    set: (s) => {
      value = s
    },
    deny: (b) => {
      denied = b
    },
    fill: (b) => {
      full = b
    },
  }
}

test('损坏的本地数据和空字符串不能被新建页静默覆盖。确认时再次核对原文', () => {
  for (const raw of ['', '{bad', '{"format":"future"}', '<b>下载后修复</b>']) {
    const port = sample(raw)
    const c = port.make()
    const page = c.initial()
    assert.deepEqual(c.issue, { kind: 'unreadable', raw })
    c.write(page)
    assert.equal(port.writes(), 0)
    const asked = c.issue
    port.set('别人的修改')
    c.write(page, asked)
    assert.equal(port.get(), '别人的修改')
    assert.deepEqual(c.issue, { kind: 'changed', raw: '别人的修改' })
    c.write(page, c.issue)
    assert.equal(c.issue, undefined)
    assert.equal(port.get(), JSON.stringify(page))
    c.write(page)
    assert.equal(port.writes(), 1)
  }
})
test('多个窗口交替写入，不等 storage 通知也保护其他页，尊重用户主动清除', () => {
  const port = sample()
  const a = port.make(),
    x = a.initial()
  a.write(x)
  const b = port.make(),
    y = b.initial()
  y.lines[y.locale].title = '另一张桌'
  b.write(y)
  x.lines[x.locale].title = '第一张桌'
  a.write(x)
  assert.equal(port.get(), JSON.stringify(y))
  assert.equal(a.issue.kind, 'changed')
  const past = a.issue
  port.set(null)
  a.inspect()
  a.write(x, past)
  assert.equal(port.get(), null)
  assert.deepEqual(a.issue, { kind: 'changed', raw: null })
  a.write(x, a.issue)
  assert.equal(port.get(), JSON.stringify(x))
  b.inspect()
  assert.equal(b.issue.raw, port.get())
})
test('受限存储、满额和重试保护原文，恢复访问后按需继续', () => {
  const port = sample('未完成')
  const c = port.make()
  port.deny(true)
  const v = c.initial()
  c.write(v)
  assert.equal(c.issue.kind, 'unavailable')
  port.deny(false)
  c.write(v)
  assert.equal(port.get(), '未完成')
  assert.equal(c.issue.kind, 'changed')
  port.fill(true)
  c.write(v, c.issue)
  assert.equal(c.issue.kind, 'full')
  assert.equal(port.get(), '未完成')
  port.fill(false)
  c.write(v)
  assert.equal(c.issue.kind, 'changed')
  c.write(v, c.issue)
  assert.equal(c.issue, undefined)
  const loaded = port.make().initial()
  assert.equal(loaded.id, v.id)
})
