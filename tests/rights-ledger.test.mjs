/** @file 在换版、改名和跨市场时只保留可以追溯的条目。没有任何自动获得授权的状态。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { fields, readLedger, ledgerFile, status, validDate } from '../src/maker/ledger/model.ts'
import { changeScope, compare, matches, resume } from '../src/maker/ledger/compare.ts'
const stamp = (v) => ({
  bytes: Buffer.byteLength(v),
  sha256: createHash('sha256').update(v).digest('hex'),
})
const sample = () => ({
  format: 'ultra.review/1',
  project: 'pier',
  title: 'Tomorrow',
  imprint: { version: '1.0.0' },
  engine: '0.17.0',
  upload: stamp('web'),
  entries: ['art', 'chart', 'game'].map((kind, i) => ({
    kind,
    id: '1',
    label: 'line ' + i,
    credit: 'Author\r\n©',
    ...stamp('900' + i),
  })),
})
function record() {
  const b = readLedger(sample())
  b.scope = 'JP · Web'
  for (const row of b.entries) {
    for (const key of fields) row.note.details[key] = 'Checked ' + key
    row.note.state = 'recorded'
    row.note.expires = '2028-02-29'
  }
  return b
}

test('只在同一作品与相同发行物恢复已记录状态，换地区或授权过期时重新检查', async () => {
  const prev = record(),
    first = prev.entries[0]
  const wire = await ledgerFile(new File([JSON.stringify(prev)], 'work.json'))
  assert.deepEqual(wire, { book: prev, sheet: true })
  assert.equal(status(prev, first, '2028-02-29'), 'recorded')
  assert.equal(status(prev, first, '2028-03-01'), 'expired')
  const current = resume(readLedger(sample()), wire.book)
  assert.deepEqual(current, prev)
  changeScope(current, 'EU · Web')
  assert.equal(status(current, current.entries[0], '2027-01-01'), 'pending')
  assert.equal(first.note.state, 'recorded')
  for (const value of ['2027-02-29', '2028-02-30', '12/23', '2027-13-01', '2027-1-1'])
    assert.ok(!validDate(value))
  first.note.details.proof = '  '
  assert.equal(status(prev, first, '2027-02-01'), 'incomplete')
  first.note.state = 'hold'
  assert.equal(status(prev, first, '2028-03-01'), 'hold')
})
test('新增、变化、撤下、相同和未提供摘要分别比较。变化条目不沿用旧凭证', () => {
  const before = record(),
    next = sample()
  next.entries[1].credit = 'Updated'
  next.entries.shift()
  next.entries.push({ ...next.entries[0], kind: 'module' })
  const current = readLedger(next)
  const delta = compare(current, before)
  assert.deepEqual(
    delta.items.map((i) => i.kind),
    ['changed', 'same', 'added', 'removed'],
  )
  assert.ok(!delta.same)
  const copy = resume(current, before)
  assert.equal(copy.entries[0].note.details.proof, '')
  assert.equal(copy.entries[1].note.details.proof, 'Checked proof')
  assert.equal(copy.entries[1].note.state, 'pending')
  assert.equal(copy.entries[2].note.details.owner, '')
  assert.notEqual(copy.entries[1].note, before.entries[2].note)
  const no = record()
  no.entries[0].sha256 = null
  assert.equal(compare(no, before).items[0].kind, 'unknown')
  assert.equal(status(no, no.entries[0], '2027-01-01'), 'unknown')
  assert.equal(resume(no, before).entries[0].note.state, 'pending')
  const edited = record()
  edited.entries[0].sha256 = stamp('new!').sha256
  assert.equal(compare(edited, before).items[0].kind, 'changed')
  const other = record()
  other.project = 'other'
  assert.throws(() => resume(other, before), /project/)
})
test('相同材料也须跟随发布包变化复核。保留停用记录，忽略插入的多余列', () => {
  const recent = record(),
    prev = record()
  recent.upload = stamp('another')
  prev.entries[2].note.state = 'hold'
  assert.deepEqual(
    resume(recent, prev).entries.map((i) => i.note.state),
    ['pending', 'pending', 'hold'],
  )
  const x = sample()
  x.entries[0].note = prev.entries[0].note
  assert.equal(readLedger(x).entries[0].note.state, 'pending')
  assert.throws(() => readLedger({ ...x, entries: [x.entries[0], x.entries[0]] }), /id/)
  prev.entries[0].note.expires = '__proto__'
  assert.throws(() => readLedger(prev), /expires/)
})
test('用上传包而非其文件名校验。摘要缺失和摘要不匹配分开提示', async () => {
  const f = new File(['web'], 'renamed.zip')
  assert.equal(await matches(f, stamp('web')), 'match')
  assert.equal(await matches(f, stamp('bad')), 'different')
  assert.equal(await matches(f, stamp('wrong length')), 'different')
  assert.equal(await matches(f, { bytes: 3, sha256: null }), 'unknown')
  await assert.rejects(ledgerFile({ size: 13 * 1024 * 1024 }), /size/)
  await assert.rejects(ledgerFile(new File([new Uint8Array([0xc0, 0x80])], 'bad.json')))
})

import { differences } from '../src/maker/ledger/compare.ts'
import { changesCsv } from '../src/maker/ledger/report.ts'
import { language } from '../src/maker/ledger/language.ts'

test('仅改名称、同时改署名与内容、摘要不足分开提示。变动表保留两版字节数和旧版独有行', () => {
  const before = record(),
    after = record()
  after.entries[0].label = '=Buttons'
  after.entries[1].credit = 'Another author'
  Object.assign(after.entries[1], stamp('Replacement'))
  after.entries[2].sha256 = null
  const diff = compare(after, before)
  assert.deepEqual(diff.items.map(differences), [
    ['nameDiff'],
    ['creditDiff', 'contentDiff'],
    ['noDigest'],
  ])
  after.entries.pop()
  const csv = changesCsv(language('zh-CN'), after, before)
  assert.match(csv, /旧版 · 字节数/)
  assert.match(csv, /署名 · 文件内容/)
  assert.match(csv, /"'=Buttons"/)
  assert.match(csv, /移除/)
})
