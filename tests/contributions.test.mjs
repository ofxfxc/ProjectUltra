/** @file 文件级贡献核对、抽样页码、旧表迁移、导出和语言覆盖率。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { catalogue } from '../tools/records/review/catalogue.ts'
import {
  empty,
  noteFor,
  apply,
  toSheet,
  inspectSheet,
  states,
  involvement,
  sources,
  fields,
} from '../tools/records/review/sheet.ts'
import { matching, totals, groupOf } from '../tools/records/review/filter.ts'
import { table } from '../tools/records/review/export.ts'
import { terms, words, languages } from '../tools/records/review/language.ts'
import { reviewPage } from '../tools/records/review/build.mjs'

const hash = 'e'.repeat(64)
const path = 'src/engine/team.ts'
const item = { path, sha256: hash, bytes: 42, lines: 9 }
const raw = {
  title: 'Test',
  version: '0.19.0',
  revision: null,
  programFiles: 2,
  files: [item, { ...item, path: 'src/player/style.ts' }, { path: 'LICENSE', bytes: 11, sha256: hash }],
  entries: [{ module: 'engine' }],
  pages: [{ parts: [{ path, from: 3, to: 8 }] }],
}
const book = catalogue(raw)
const info = {
  ...empty,
  status: 'logged',
  origin: 'licensed',
  ai: 'assisted',
  owner: '=A5',
  evidence: 'permit',
  rights: 'print only',
  limits: 'tree sketch',
  contribution: 'hand lettering',
  proof: hash,
  until: '2028-02-29',
}

test('invalid path, scope, page, count and fingerprint are rejected before a form is made', () => {
  assert.deepEqual(
    book.files.map((x) => x.pages),
    [[1], [], []],
  )
  for (const patch of [
    { version: '1.0' },
    { scope: 'editor' },
    { programFiles: 1 },
    { revision: { head: 'bad' } },
    { files: [item, item] },
    { files: [{ ...item, sha256: 'not a digest' }, raw.files[1]] },
    ...[
      '../local',
      'src/engine/g\n.ts',
      'src\\engine\\main.ts',
      'C:/folder/vars',
      'src/maker/title.ts',
    ].map((path) => ({ files: [{ ...item, path }, raw.files[1]] })),
    { pages: [{ parts: [{ path, from: 6, to: 11 }] }] },
  ])
    assert.throws(() => catalogue({ ...raw, ...patch }), /invalid/)
})

test('the offline page escapes script boundaries and omits incoming extra fields', async () => {
  const input = '</script><script>globalThis.example=1</script>'
  const { page } = await reviewPage({
    ...raw,
    title: input,
    private: 'sensitive-doc',
    files: raw.files.map((value) => ({ ...value, body: 'private-body' })),
  })
  assert.doesNotMatch(page, /sensitive-doc|private-body/)
  assert.ok(!page.includes(input))
  assert.equal(JSON.parse(page.match(/id="catalogue">([^<]*)<\/script>/)[1]).title, input)
  assert.match(page, /connect-src 'none'/)
})

test('logged entries require concrete evidence and scope and a valid calendar date', () => {
  assert.deepEqual(noteFor(info), info)
  for (const part of [
    { ai: 'unknown' },
    { origin: 'unknown' },
    { evidence: ' ' },
    { contribution: '' },
    { limits: '' },
    { until: '2027-02-29' },
    { status: 'cleared' },
    { proof: 'doc' },
  ])
    assert.throws(() => noteFor({ ...info, ...part }))
  for (const status of ['hold', 'exclude']) assert.throws(() => noteFor({ ...empty, status }), /reason/)
})

test('the same path and digest restore a note, changes clear its state and digest even under the same filename', () => {
  const before = apply(book, new Map(), book.files, info)
  const source = JSON.parse(toSheet(book, before))
  assert.deepEqual(inspectSheet(book, source).notes, before)
  source.files[0].sha256 = 'b'.repeat(64)
  source.files[1].path = 'src/engine/old.ts'
  const result = inspectSheet(book, source)
  assert.deepEqual([result.matches, result.changed, result.added], [1, 1, 1])
  assert.deepEqual(result.removed, ['src/engine/old.ts'])
  assert.deepEqual(result.notes.get(path), { ...info, status: 'review', proof: '' })
  assert.ok(!result.notes.has(book.files[1].path))
  assert.deepEqual(result.notes.get('LICENSE'), info)
  assert.equal(before.get(path).status, 'logged')
  assert.equal(result.kinds.get(path), 'changed')
  assert.throws(() => inspectSheet(book, { ...source, scope: 'editor' }), /otherScope/)
  assert.throws(
    () => inspectSheet(book, { ...source, files: [source.files[0], source.files[0]] }),
    /invalid/,
  )
})

test('the review horizon, search, groups and all-file CSV use the same input', () => {
  const notes = apply(book, new Map(), [book.files[0]], info)
  const day = '2028-02-29'
  const filter = { day, group: 'all', search: '', mode: 'due' }
  assert.equal(matching(book, notes, filter).length, 1)
  assert.equal(matching(book, notes, { ...filter, day: '2028-02-28' }).length, 0)
  assert.equal(matching(book, notes, { ...filter, mode: 'sampled', search: 'Permit' }).length, 1)
  assert.equal(matching(book, notes, { ...filter, mode: 'all', group: 'support' })[0].path, 'LICENSE')
  assert.equal(groupOf({ ...item, path: 'src/maker/project/anim/frame.ts' }), 'maker/project/anim')
  assert.deepEqual(totals(book, notes, day), {
    total: 3,
    remaining: 2,
    logged: 1,
    exclude: 0,
    hold: 0,
    due: 1,
  })
  const csv = table(book, notes, words('en'))
  assert.match(csv, /"'=A5"/)
  assert.equal(csv.trimEnd().split('\r\n').length, 4)
  assert.equal(apply(book, notes, book.files, empty).size, 0)
})

test('every status, choice and author field is labelled in all languages', () => {
  for (const k of [...states, ...involvement, ...sources, ...fields]) {
    assert.equal(terms[k].length, languages.length)
    for (const l of languages) assert.ok(words(l)(k).trim().length > 0)
  }
})
