import { test } from 'node:test'
import assert from 'node:assert/strict'
import { members, findRole } from '../src/maker/project/members.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { returnPost } from '../src/maker/examples/post.ts'
import { enlist, releaseRole, usedBy, moveRole } from '../src/maker/casting.ts'
import { changeWave } from '../src/maker/project/tactics.ts'
import { issue } from '../src/maker/files.ts'
import { fresh, preset } from '../src/maker/defaults.ts'

test('三位角色互相引用，换位、删人只影响对应的身份。复制图集不共用编辑中的连接', () => {
  const d = returnPost()
  const b = enlist(d, 'enemy-0'),
    c = enlist(d)
  assert.equal(b, 'enemy-1')
  assert.equal(c, 'enemy-2')
  assert.equal(enlist(d), undefined)
  const row = findRole(d, b)
  row.lines.en.moth = 'Second'
  assert.notEqual(d.lines.en.moth, 'Second')
  d.art.bindings['enemy/' + b].routes[0].outputs[0].signal = 'sound/jump'
  assert.equal(d.art.bindings['enemy/enemy-0'].routes[0].outputs[0].signal, 'sound/bellHigh')
  const tests = row.tactics.rules[0].tests
  tests.push({ who: c, fact: 'spared', op: 'eq', value: 1 })
  assert.equal(d.tactics.rules[0].tests.length, 1)
  assert.ok(moveRole(d, b, -1))
  assert.equal(moveRole(d, b, -1), false)
  assert.deepEqual(
    members(readDraft(d)).map((r) => r.key),
    [b, 'enemy-0', c],
  )
  assert.deepEqual(usedBy(d, c), { key: b, index: 0 })
  assert.equal(releaseRole(d, c), false)
  assert.ok(releaseRole(d, b))
  assert.equal(d.art.bindings['enemy/' + b], undefined)
  assert.ok(d.art.bindings['enemy/enemy-0'])
  assert.deepEqual(
    members(readDraft(d)).map((r) => r.key),
    ['enemy-0', c],
  )
  assert.ok(releaseRole(d, c))
  assert.equal(d.foes, undefined)
  assert.equal(d.order, undefined)
  assert.equal(releaseRole(d, 'enemy-0'), false)
  assert.deepEqual(d, returnPost('zh-CN', d.id))
})

test('队友的弹幕引用也阻止删除。插入、移除其他波次时随谱面移动', () => {
  const d = returnPost()
  const id = enlist(d, 'enemy-0')
  const role = findRole(d, id)
  delete d.tactics
  assert.equal(changeWave(d, 0), false)
  assert.equal(changeWave(d, 2), false)
  assert.ok(changeWave(d, 0, preset('dash')))
  assert.equal(role.tactics.rules[0].wave, 3)
  assert.equal(role.tactics.fallback, 1)
  assert.ok(changeWave(d, 0))
  assert.equal(role.tactics.rules[0].wave, 2)
  assert.equal(role.tactics.fallback, 0)
  while (d.waves.length < 12) assert.ok(changeWave(d, d.waves.length, preset('free')))
  assert.equal(changeWave(d, 12, preset('free')), false)
  assert.equal(readDraft(d).waves.length, 12)
})

test('拒绝失效的招式目标、重复身份、越界输入和异形顺序，未翻译的草稿定位到角色', () => {
  const d = returnPost()
  const id = enlist(d, 'enemy-0')
  const f = d.foes[0]
  for (const patch of [
    { id: 'enemy-0' },
    { id: 'enemy-01' },
    { id: 'abc' },
    { lines: {} },
    { hp: 10000 },
    { enemyVoice: -1 },
    { part: { ...f.part, shift: 8 } },
    { part: { ...f.part, delay: 5000 } },
  ])
    assert.throws(() => readDraft({ ...d, foes: [{ ...f, ...patch }] }))
  for (const order of [['enemy-0'], [id, id], [id, 'enemy-2'], null])
    assert.throws(() => readDraft({ ...d, order }), /order/)
  assert.throws(() => readDraft({ ...d, foes: [f, f] }))
  assert.throws(() => readDraft({ ...fresh(), conduct: 'random' }))
  for (const [fact, who] of [
    ['tp', id],
    ['hp', 'enemy-2'],
    ['defeated', 42],
  ]) {
    const r = readDraft(d)
    r.foes[0].tactics.rules[0].tests = [{ fact, who, op: 'eq', value: 1 }]
    assert.throws(() => readDraft(r), /who/)
  }
  f.lines.ja.moth = ''
  assert.deepEqual(issue(d), { locale: 'ja', key: 'moth', reason: 'empty', foe: id })
})

test('新角色自带独立的三语素材，复制后保留发射参数且可单独调整', () => {
  const d = fresh()
  const id = enlist(d)
  const guest = findRole(d, id)
  for (const lang of ['zh-CN', 'en', 'ja']) {
    assert.notEqual(guest.lines[lang].taunt, d.lines[lang].taunt)
    assert.notEqual(guest.lines[lang].dance, d.lines[lang].dance)
  }
  guest.part.delay = 514
  const clone = findRole(d, enlist(d, id))
  assert.deepEqual(clone.part, guest.part)
  clone.part.delay = 39
  assert.equal(guest.part.delay, 514)
  assert.equal(issue(readDraft(d)), undefined)
})
