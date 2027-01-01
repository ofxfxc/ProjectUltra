/** @file 游戏权属底稿重现共同模板、分项摘要、对照版本与跨作品误导入。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, rm, writeFile, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { compareGames, gameSnapshot } from '../tools/records/game/scan.mjs'
import { gameParts } from '../tools/records/game/parts.ts'
import { reviewPage } from '../tools/records/review/build.mjs'
import { catalogue } from '../tools/records/review/catalogue.ts'
import { verifyLocal, relativeFiles } from '../tools/records/review/local.ts'
import { matchesSource } from '../tools/records/review/dom.ts'
import { matching } from '../tools/records/review/filter.ts'
import { table } from '../tools/records/review/export.ts'
import { apply, empty, inspectSheet, toSheet } from '../tools/records/review/sheet.ts'
import { words } from '../tools/records/review/language.ts'
const library = 'vendor/project-ultra-1.2.0.tgz'
const hash = (text) => createHash('sha256').update(text).digest('hex')
const npm = (slug) => ({
  name: 'game-' + slug,
  version: '2.0.0',
  dependencies: { 'project-ultra': 'file:' + library },
})
const source = (slug) => ({
  format: 'ultra.pier/1',
  id: 'pier-0123456789abcdef',
  locale: 'en',
  imprint: { slug },
  lines: { en: { title: 'Moon <Lamp>', body: 'never export this dialogue' } },
  art: { sources: [{ asset: 'secret bit string' }, { asset: slug }] },
  waves: [{ speed: 1 }],
  crew: { members: [] },
})
async function pair(t) {
  const temp = await mkdtemp(join(tmpdir(), 'records-games-'))
  t.after(() => rm(temp, { recursive: true, force: true }))
  const projects = ['game', 'other'].map((s) => join(temp, s))
  for (const [n, root] of projects.entries()) {
    for (const dir of ['src', 'plugins', 'vendor']) await mkdir(join(root, dir), { recursive: true })
    const name = n ? 'second' : 'first'
    const docs = {
      'package.json': JSON.stringify(npm(name)),
      'src/draft.json': JSON.stringify(source(name), null, n ? 0 : 3),
      'src/main.ts': '// common\r\nexport {}\r\n',
      'src/extra.ts': n ? 'first' : 'second',
      [n ? 'src/previous.ts' : 'src/bonus.ts']: '// a hand-written scene',
      'plugins/001.mjs': 'throw Error("do not execute this")',
      [library]: 'static bytes',
      'CREDITS.en.txt': 'public byline',
      '.env': 'do not collect',
    }
    for (const [key, value] of Object.entries(docs)) await writeFile(join(root, key), value)
  }
  return projects
}

test('same engine export distinguishes exact, different and new scripts, plugins and serialised sections', async (t) => {
  const [game, other] = await pair(t)
  const result = await compareGames(game, other)
  assert.deepEqual(result.scripts, { equal: 1, different: 1, new: 1 })
  assert.equal(result.skipped, 1)
  assert.equal(result.control.removed[0].path, 'src/previous.ts')
  const { data, page } = await reviewPage(result)
  assert.equal(data.title, 'Moon <Lamp>')
  for (const text of [
    'never export this dialogue',
    'secret bit string',
    'a hand-written scene',
    'do not execute this',
    'public byline',
    '.env',
    game,
    other,
  ])
    assert.ok(!page.includes(text))
  assert.ok(!page.includes('Moon <Lamp>'))
  const lookup = (group, mode = 'all') =>
    matching(data, new Map(), { group, mode, day: '2027-01-01', search: '' })
  for (const [kind, path] of [
    ['Same', 'main'],
    ['Changed', 'extra'],
    ['Added', 'bonus'],
  ]) {
    assert.deepEqual(
      lookup('scripts', 'compared' + kind).map((x) => x.path),
      ['src/' + path + '.ts'],
    )
  }
  assert.equal(lookup('scripts', 'comparedSame')[0].lines, 2)
  assert.equal(lookup('illustrations', 'comparedChanged')[0].path, 'src/draft.json#/art/sources/1')
  assert.equal(
    lookup('illustrations', 'comparedSame')[0].sha256,
    hash(JSON.stringify({ asset: 'secret bit string' })),
  )
  const file = (v) => new Blob([JSON.stringify(v)])
  const pic = lookup('illustrations', 'comparedChanged')[0]
  assert.ok(await matchesSource(file(source('first')), pic))
  assert.equal(await matchesSource(file(source('second')), pic), false)
  assert.equal(await matchesSource(file({}), pic), false)
  assert.equal(await matchesSource(new Blob(['bad']), pic), false)
  assert.ok(await matchesSource(new Blob([]), { path: 'a.ts', bytes: 0, sha256: hash(''), pages: [] }))
  assert.equal(lookup('translations', 'comparedSame').length, 1)
  assert.equal(lookup('patterns')[0].path, 'src/draft.json#/waves/0')
  assert.equal(lookup('extensions').length, 1)
  assert.equal(lookup('storyFile', 'comparedChanged').length, 1)
  for (const language of ['en', 'ja', 'zh-CN']) {
    const report = table(data, new Map(), words(language))
    assert.ok(report.includes(data.gameKey))
    assert.equal(report.trimEnd().split('\r\n').length, 1 + data.files.length)
    assert.ok(!report.includes('refHash'))
  }
})

test('a different game cannot inherit a shared template’s logged work', async (t) => {
  const [game, other] = await pair(t)
  const result = await compareGames(game, other)
  const info = catalogue(result)
  const notes = apply(info, new Map(), info.files, {
    ...empty,
    status: 'hold',
    limits: 'Check print rights',
    proof: hash('evidence'),
  })
  const saved = JSON.parse(toSheet(info, notes))
  const otherGame = catalogue(await compareGames(other, game))
  assert.throws(() => inspectSheet(otherGame, saved), /otherGame/)
  assert.equal(inspectSheet(info, saved).matches, info.files.length)
  const value = source('first')
  value.art.sources[1].asset = 'new'
  await writeFile(join(game, 'src/draft.json'), JSON.stringify(value))
  const revised = catalogue(await compareGames(game, other))
  const diff = inspectSheet(revised, saved)
  assert.equal(diff.changed, 2)
  assert.equal(diff.notes.get('src/draft.json#/art/sources/1').status, 'review')
  assert.equal(diff.notes.get('src/draft.json#/art/sources/1').proof, '')
  assert.equal(diff.notes.get('src/draft.json#/art/sources/0').status, 'hold')
  for (const patch of [
    { gameKey: '' },
    { pages: [{}] },
    { files: result.files.map((f) => ({ ...f, reference: 'bad' })) },
    { programFiles: 0 },
  ])
    assert.throws(() => catalogue({ ...result, ...patch }), /invalid/)
})

test('unsupported exports, reused roots and different engine archives stop the comparison', async (t) => {
  const [game, other] = await pair(t)
  await assert.rejects(compareGames(game, game), /不同/)
  await writeFile(join(other, library), 'new bits')
  await assert.rejects(compareGames(game, other), /相同引擎包/)
  await writeFile(join(game, 'package.json'), JSON.stringify(npm('wrong-slug')))
  await assert.rejects(gameSnapshot(game), /代号/)
  await writeFile(join(game, 'package.json'), JSON.stringify(npm('first')))
  const draft = source('first')
  draft.imprint.version = '1.0.1'
  await writeFile(join(game, 'src/draft.json'), JSON.stringify(draft))
  await assert.rejects(gameSnapshot(game), /版本/)
  assert.throws(() => gameParts({ '../../invalid': true }), /分项/)
  await rm(join(game, 'src/main.ts'))
  await assert.rejects(gameSnapshot(game), /独立工程/)
})

test(
  'root and nested symbolic links never enter a game record',
  { skip: process.platform === 'win32' },
  async (t) => {
    const [game, other] = await pair(t)
    const link = join(game, 'src', 'alias')
    await symlink(other, link, 'dir')
    await assert.rejects(gameSnapshot(game), /符号链接/)
    await assert.rejects(gameSnapshot(link), /真实目录/)
  },
)

test('directory check reads exact keys, ignores other files and distinguishes missing and changed', async (t) => {
  const book = catalogue(await compareGames(...(await pair(t))))
  const main = { path: 'src/main.ts', data: new Blob(['// common\r\nexport {}\r\n']) }
  const checked = await verifyLocal(book, [
    main,
    { path: 'other/src/bonus.ts', data: new Blob(['// a hand-written scene']) },
    { path: 'src/extra.ts', data: new Blob(['third']) },
    { path: 'src/draft.json', data: new Blob(['broken']) },
    {
      path: '.env',
      get data() {
        throw Error('unlisted')
      },
    },
  ])
  assert.equal(checked.get('src/main.ts').state, 'localOk')
  assert.equal(checked.get('src/extra.ts').state, 'localChanged')
  assert.equal(checked.get('src/bonus.ts').state, 'localMissing')
  assert.equal(checked.get('src/draft.json').state, 'localChanged')
  assert.equal(checked.get('src/draft.json#/lines/en').state, 'localError')
  assert.equal(checked.size, book.files.length)
  await assert.rejects(verifyLocal(book, [main, main]), /wrongFolder/)
  await assert.rejects(
    verifyLocal(book, [{ path: 'other/src/main.ts', data: main.data }]),
    /wrongFolder/,
  )
  await assert.rejects(
    verifyLocal(book, [{ path: main.path, data: { size: 513 * 1024 * 1024 } }]),
    /largeFolder/,
  )
  const path = (webkitRelativePath) => ({ webkitRelativePath })
  assert.equal(relativeFiles([path('Local/src/file.ts')])[0].path, 'src/file.ts')
  assert.throws(() => relativeFiles([path('A/one.ts'), path('B/two.ts')]), /wrongFolder/)
  assert.throws(() => relativeFiles([path('A/../file.ts')]), /wrongFolder/)
})

test('draft verification keeps names, author credit and pixel previews local to matching components', async (t) => {
  const [game, other] = await pair(t)
  const draft = source('first')
  draft.art.sources[0] = {
    name: 'Lead sprite',
    asset: { format: 'ultra.sprite/1', pixels: 'tiny', credit: 'Team / local only' },
  }
  await writeFile(join(game, 'src/draft.json'), JSON.stringify(draft))
  const book = catalogue(await compareGames(game, other))
  const key = 'src/draft.json#/art/sources/0'
  const verify = () =>
    verifyLocal(
      book,
      [{ path: 'src/draft.json', data: new Blob([JSON.stringify(draft, null, 2)]) }],
      true,
    )
  const found = await verify()
  assert.equal(found.get('src/draft.json').state, 'localChanged')
  assert.ok(!found.has('src/main.ts'))
  assert.deepEqual(found.get(key), {
    state: 'localOk',
    preview: { name: 'Lead sprite', pixels: 'tiny', credit: 'Team / local only' },
  })
  const query = { group: 'illustrations', mode: 'localOk', search: 'sprite', day: '2027-01-01' }
  assert.deepEqual(
    matching(book, new Map(), query, undefined, found).map((r) => r.path),
    [key],
  )
  for (const text of [toSheet(book, new Map()), table(book, new Map(), words('en'))])
    for (const secret of ['Lead sprite', 'local only', 'localOk']) assert.ok(!text.includes(secret))
  draft.art.sources.shift()
  const changed = await verify()
  assert.deepEqual(changed.get(key), { state: 'localChanged' })
  assert.equal(changed.get('src/draft.json#/art/sources/1').state, 'localMissing')
  assert.deepEqual(matching(book, new Map(), query, undefined, changed), [])
})
